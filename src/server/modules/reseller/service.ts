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
        html: `<p>Hi ${reseller.name || 'there'},</p><p>A new commission payment request has been generated.</p><ul><li>Payout ID: ${saved.id}</li><li>Amount: ${amount}</li><li>Requested at: ${requestedAt}</li></ul><p><a href="${loginUrl}">${loginUrl}</a></p>`,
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
        html: `<p>Payout #${saved.id} (${saved.invoiceNumber}) for ${reseller?.name ?? 'Reseller'} (${Number(saved.amount).toFixed(2)}) marked as paid.</p>`,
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
        html: `<p>Hi ${reseller.name || 'there'}, your payout #${saved.id} (${saved.invoiceNumber}) of ${Number(saved.amount).toFixed(2)} has been marked as paid.</p>`,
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
