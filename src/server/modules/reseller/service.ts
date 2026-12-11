import { MoreThanOrEqual } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import {
  ProductEntity,
  ResellerPayout,
  ResellerPayoutStatus,
  SystemUser,
  SystemUserRole,
} from '@/server/entities';
import { BadRequest } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
} from '@/server/mailer/brandLayout';

export interface RequestPayoutInput {
  paymentDetails: string;
  commissionRate?: number;
}

export async function getResellerSummary(resellerId: number, companyId: string) {
  const productRepo = await getRepo(ProductEntity);
  const systemUserRepo = await getRepo(SystemUser);
  const payoutRepo = await getRepo(ResellerPayout);

  const totalProducts = await productRepo.count({
    where: { resellerId, companyId },
  });

  const salesAgg = await productRepo
    .createQueryBuilder('product')
    .select('COALESCE(SUM(product.sold), 0)', 'totalSoldQty')
    .addSelect('COALESCE(SUM(product.totalIncome), 0)', 'totalRevenue')
    .where('product.resellerId = :resellerId', { resellerId })
    .andWhere('product.companyId = :companyId', { companyId })
    .getRawOne<{ totalSoldQty: string; totalRevenue: string }>();

  const totalSoldQty = Number(salesAgg?.totalSoldQty ?? 0);
  const totalRevenue = Number(salesAgg?.totalRevenue ?? 0);

  const reseller = await systemUserRepo.findOne({ where: { id: resellerId } });
  const commissionRate =
    reseller?.resellerCommissionRate != null
      ? Number(reseller.resellerCommissionRate)
      : 0;
  const totalCommission = (totalRevenue * commissionRate) / 100;

  const paidPayouts = await payoutRepo
    .createQueryBuilder('payout')
    .select('COALESCE(SUM(payout.amount), 0)', 'paid')
    .where('payout.resellerId = :resellerId', { resellerId })
    .andWhere('payout.companyId = :companyId', { companyId })
    .andWhere('payout.status = :status', { status: ResellerPayoutStatus.PAID })
    .getRawOne<{ paid: string }>();

  const totalPaid = Number(paidPayouts?.paid ?? 0);
  const pendingPayoutAmount = Math.max(totalCommission - totalPaid, 0);

  return {
    totalProducts,
    totalSoldQty,
    totalEarning: totalRevenue,
    commissionRate,
    totalCommission,
    pendingPayoutAmount,
  };
}

export async function listResellerPayouts(
  resellerId: number,
  companyId: string,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  return payoutRepo.find({
    where: { resellerId, companyId },
    order: { createdAt: 'DESC' },
  });
}

export async function requestResellerPayout(
  resellerId: number,
  companyId: string,
  dto: RequestPayoutInput,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recent = await payoutRepo.findOne({
    where: {
      resellerId,
      companyId,
      createdAt: MoreThanOrEqual(sevenDaysAgo),
    },
    order: { createdAt: 'DESC' },
  });
  if (recent) {
    throw BadRequest('Payment request allowed once every 7 days.');
  }

  const summary = await getResellerSummary(resellerId, companyId);
  if (summary.pendingPayoutAmount <= 0) {
    throw BadRequest('No payable amount available.');
  }

  const payout = payoutRepo.create({
    resellerId,
    companyId,
    amount: summary.pendingPayoutAmount,
    status: ResellerPayoutStatus.PENDING,
    paymentDetails: (dto.paymentDetails || '').trim(),
  });
  return payoutRepo.save(payout);
}

export async function adminCreatePayout(
  resellerId: number,
  companyId: string,
  dto: RequestPayoutInput,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  const systemUserRepo = await getRepo(SystemUser);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recent = await payoutRepo.findOne({
    where: {
      resellerId,
      companyId,
      createdAt: MoreThanOrEqual(sevenDaysAgo),
    },
    order: { createdAt: 'DESC' },
  });
  if (recent) {
    throw BadRequest(
      'Commission request allowed once every 7 days for this reseller.',
    );
  }

  const summary = await getResellerSummary(resellerId, companyId);
  const effectiveRate =
    dto.commissionRate != null
      ? Number(dto.commissionRate)
      : summary.commissionRate;
  const calculatedAmount = (summary.totalEarning * effectiveRate) / 100;
  if (calculatedAmount <= 0) {
    throw BadRequest('No commission due for this reseller.');
  }

  const payout = payoutRepo.create({
    resellerId,
    companyId,
    amount: calculatedAmount,
    status: ResellerPayoutStatus.PENDING,
    paymentDetails: (dto.paymentDetails || '').trim(),
  });
  const saved = await payoutRepo.save(payout);

  try {
    const reseller = await systemUserRepo.findOne({ where: { id: resellerId } });
    if (reseller?.email) {
      const loginUrl =
        process.env.RESELLER_LOGIN_URL || 'http://localhost:3000';
      const amount = Number(saved.amount).toFixed(2);
      const requestedAt = saved.createdAt
        ? saved.createdAt.toISOString().slice(0, 19).replace('T', ' ')
        : '';
      await sendMail({
        to: reseller.email,
        subject: 'New commission payment request for your reseller account',
        html: renderBrandCardEmail({
          title: 'নতুন রিসেলার পেআউট অনুরোধ',
          badgeText: 'Reseller Payout',
          badgeBg: '#f0f4fa',
          badgeBorder: '#bdd0eb',
          badgeColor: '#0F2C59',
          bodyHtml: `
            <p style="margin:0 0 12px;font-size:15px;color:#0f172a;">প্রিয় <strong>${escapeHtml(reseller.name || 'রিসেলার')}</strong>,</p>
            <p style="margin:0 0 18px;font-size:14px;color:#334155;">আপনার রিসেলার অ্যাকাউন্টের জন্য একটি নতুন কমিশন পেমেন্ট রিকোয়েস্ট তৈরি হয়েছে।</p>
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
              <tr><td style="font-size:13px;color:#475569;line-height:1.8;">
                <div><strong>পেআউট আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${saved.id}</span></div>
                <div><strong>পরিমাণ:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">৳${amount}</span></div>
                <div><strong>সময়:</strong> ${escapeHtml(requestedAt)}</div>
              </td></tr>
            </table>
          `,
          ctaPrimary: { label: 'ড্যাশবোর্ডে যান', url: loginUrl },
        }),
      });
    }
  } catch (error) {
    console.error('Failed to send reseller commission request email:', error);
  }

  return saved;
}

export async function resellerMarkPayoutPaid(
  payoutId: number,
  resellerId: number,
  companyId: string,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  const systemUserRepo = await getRepo(SystemUser);
  const payout = await payoutRepo.findOne({
    where: { id: payoutId, resellerId, companyId },
  });
  if (!payout) throw BadRequest('Payout not found');
  if (payout.status === ResellerPayoutStatus.PAID) {
    throw BadRequest('Payout already marked as paid');
  }

  payout.status = ResellerPayoutStatus.PAID;
  payout.paidAt = new Date();
  if (!payout.invoiceNumber) {
    const d = new Date();
    payout.invoiceNumber = `RP-INV-${payout.companyId}-${payout.id}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  }
  const saved = await payoutRepo.save(payout);

  try {
    const reseller = await systemUserRepo.findOne({ where: { id: resellerId } });
    const adminEmail =
      process.env.RESELLER_ADMIN_EMAIL ||
      process.env.ADMIN_EMAIL ||
      'shikkhanova@gmail.com';
    if (adminEmail) {
      await sendMail({
        to: adminEmail,
        subject: 'Reseller commission payout marked as paid',
        html: renderBrandCardEmail({
          title: 'রিসেলার পেআউট পরিশোধিত চিহ্নিত হয়েছে',
          badgeText: 'Admin Alert',
          badgeBg: '#ecfdf5',
          badgeBorder: '#a7f3d0',
          badgeColor: '#059669',
          bodyHtml: `
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
              <tr><td style="font-size:13px;color:#334155;line-height:1.8;">
                <div><strong>পেআউট:</strong> #${saved.id} (${escapeHtml(saved.invoiceNumber)})</div>
                <div><strong>রিসেলার:</strong> ${escapeHtml(reseller?.name ?? 'Reseller')}</div>
                <div><strong>পরিমাণ:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#059669;font-weight:700;">৳${Number(saved.amount).toFixed(2)}</span></div>
              </td></tr>
            </table>
          `,
          ctaPrimary: { label: 'অ্যাডমিন প্যানেল', url: `${getSiteUrl()}/admin` },
        }),
      });
    }
  } catch (error) {
    console.error('Failed to send admin notification for reseller payout:', error);
  }

  return saved;
}

export async function adminListPayouts(companyId?: string) {
  const payoutRepo = await getRepo(ResellerPayout);
  const qb = payoutRepo
    .createQueryBuilder('payout')
    .orderBy('payout.createdAt', 'DESC');
  if (companyId) qb.where('payout.companyId = :companyId', { companyId });
  return qb.getMany();
}

export async function markPayoutPaid(id: number) {
  const payoutRepo = await getRepo(ResellerPayout);
  const systemUserRepo = await getRepo(SystemUser);
  const payout = await payoutRepo.findOne({ where: { id } });
  if (!payout) throw BadRequest('Payout not found');

  payout.status = ResellerPayoutStatus.PAID;
  payout.paidAt = new Date();
  if (!payout.invoiceNumber) {
    const d = new Date();
    payout.invoiceNumber = `RP-INV-${payout.companyId}-${id}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  }
  const saved = await payoutRepo.save(payout);

  try {
    const reseller = await systemUserRepo.findOne({
      where: { id: saved.resellerId },
    });
    if (reseller?.email) {
      await sendMail({
        to: reseller.email,
        subject: 'Your reseller payout has been paid',
        html: renderBrandCardEmail({
          title: 'আপনার রিসেলার পেআউট পরিশোধিত হয়েছে!',
          badgeText: 'Payout Paid ✓',
          badgeBg: '#ecfdf5',
          badgeBorder: '#a7f3d0',
          badgeColor: '#059669',
          bodyHtml: `
            <p style="margin:0 0 12px;font-size:15px;color:#0f172a;">প্রিয় <strong>${escapeHtml(reseller.name || 'রিসেলার')}</strong>,</p>
            <p style="margin:0 0 18px;font-size:14px;color:#334155;">আপনার পেআউট <strong>#${saved.id}</strong> (${escapeHtml(saved.invoiceNumber)}) বাবদ <strong>৳${Number(saved.amount).toFixed(2)}</strong> সফলভাবে পরিশোধিত হয়েছে।</p>
          `,
          ctaPrimary: {
            label: 'অ্যাকাউন্ট দেখুন',
            url: `${getSiteUrl()}/admin`,
            bg: 'linear-gradient(135deg,#059669 0%,#0d9488 100%)',
          },
        }),
      });
    }
  } catch (error) {
    console.error('Failed to send reseller payout email:', error);
  }

  return saved;
}

export async function getPayoutInvoice(
  payoutId: number,
  resellerId: number,
  companyId: string,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  const systemUserRepo = await getRepo(SystemUser);
  const payout = await payoutRepo.findOne({
    where: { id: payoutId, resellerId, companyId },
  });
  if (!payout) throw BadRequest('Payout not found');
  if (payout.status !== ResellerPayoutStatus.PAID) {
    throw BadRequest('Invoice is available only for paid payouts');
  }
  const reseller = await systemUserRepo.findOne({ where: { id: resellerId } });
  return {
    invoiceNumber: payout.invoiceNumber ?? `RP-INV-${payout.id}`,
    resellerName: reseller?.name ?? 'Reseller',
    resellerEmail: reseller?.email ?? '',
    companyName: reseller?.companyName ?? '',
    amount: Number(payout.amount),
    paidAt: payout.paidAt,
    requestedAt: payout.createdAt,
    payoutId: payout.id,
  };
}

export async function adminGetPayoutInvoice(
  payoutId: number,
  companyId: string,
) {
  const payoutRepo = await getRepo(ResellerPayout);
  const systemUserRepo = await getRepo(SystemUser);
  const payout = await payoutRepo.findOne({
    where: { id: payoutId, companyId },
  });
  if (!payout) throw BadRequest('Payout not found');
  if (payout.status !== ResellerPayoutStatus.PAID) {
    throw BadRequest('Invoice is available only for paid payouts');
  }
  const reseller = await systemUserRepo.findOne({
    where: { id: payout.resellerId },
  });
  return {
    invoiceNumber: payout.invoiceNumber ?? `RP-INV-${payout.id}`,
    resellerName: reseller?.name ?? 'Reseller',
    resellerEmail: reseller?.email ?? '',
    companyName: reseller?.companyName ?? '',
    amount: Number(payout.amount),
    paidAt: payout.paidAt,
    requestedAt: payout.createdAt,
    payoutId: payout.id,
  };
}

export async function adminResellersList(companyId?: string) {
  const systemUserRepo = await getRepo(SystemUser);
  const qb = systemUserRepo
    .createQueryBuilder('u')
    .where('u.role = :role', { role: SystemUserRole.RESELLER })
    .orderBy('u.name', 'ASC');
  if (companyId) qb.andWhere('u.companyId = :companyId', { companyId });
  const resellers = await qb.getMany();

  return Promise.all(
    resellers.map(async (u) => {
      const summary = await getResellerSummary(u.id, u.companyId);
      const payouts = await listResellerPayouts(u.id, u.companyId);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone ?? null,
        companyId: u.companyId,
        companyName: u.companyName ?? null,
        isActive: u.isActive,
        createdAt: u.createdAt,
        totalProducts: summary.totalProducts,
        totalSoldQty: summary.totalSoldQty,
        totalEarning: summary.totalEarning,
        commissionRate: summary.commissionRate,
        totalCommission: summary.totalCommission,
        pendingPayoutAmount: summary.pendingPayoutAmount,
        payouts,
      };
    }),
  );
}

export async function approveReseller(id: number) {
  const systemUserRepo = await getRepo(SystemUser);
  const reseller = await systemUserRepo.findOne({
    where: { id, role: SystemUserRole.RESELLER },
  });
  if (!reseller) throw BadRequest('Reseller not found');
  if (!reseller.isActive) reseller.isActive = true;
  const saved = await systemUserRepo.save(reseller);

  try {
    const loginUrl = process.env.RESELLER_LOGIN_URL || 'http://localhost:3000';
    await sendMail({
      to: saved.email,
      subject: 'Your reseller account is approved',
      html: `<p>Hi ${saved.name || 'there'},</p><p>Your reseller account has been <strong>approved</strong>.</p><p>Email: ${saved.email}<br/>Login URL: <a href="${loginUrl}">${loginUrl}</a></p>`,
    });
  } catch (error) {
    console.error('Failed to send reseller approval email:', error);
  }
  return saved;
}

export async function deleteReseller(id: number) {
  const systemUserRepo = await getRepo(SystemUser);
  const reseller = await systemUserRepo.findOne({
    where: { id, role: SystemUserRole.RESELLER },
  });
  if (!reseller) throw BadRequest('Reseller not found');
  await systemUserRepo.softRemove(reseller);
  return { id };
}
