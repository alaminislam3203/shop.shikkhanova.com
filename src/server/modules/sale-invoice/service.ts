import { getRepo } from '@/server/db/data-source';
import {
  SaleInvoice,
  SaleInvoiceItem,
  SaleInvoiceStatus,
  SystemUser,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';
import { getMailer } from '@/server/mailer/mailer';

export async function createSaleInvoice(
  dto: Record<string, any>,
  companyId: string,
): Promise<SaleInvoice> {
  const repo = await getRepo(SaleInvoice);
  const itemRepo = await getRepo(SaleInvoiceItem);
  const { items, ...invoiceData } = dto;

  const saleInvoice = repo.create({
    ...invoiceData,
    companyId,
    invoiceDate: new Date(invoiceData.invoiceDate),
    dueDate: invoiceData.dueDate ? new Date(invoiceData.dueDate) : undefined,
  } as Partial<SaleInvoice>);
  const saved = await repo.save(saleInvoice);

  if (Array.isArray(items) && items.length > 0) {
    const invoiceItems = items.map((item: any) =>
      itemRepo.create({
        invoiceId: saved.id,
        name: item.name,
        productId: item.productId,
        itemType: item.itemType,
        quantity: item.quantity,
        unit: item.unit ?? 'Pcs',
        rate: item.rate,
        discount: item.discount ?? 0,
        tax: item.tax ?? 0,
        amount: item.amount,
      }),
    );
    await itemRepo.save(invoiceItems);
  }

  return findOneSaleInvoice(saved.id, companyId);
}

export async function findAllSaleInvoices(
  companyId: string,
): Promise<SaleInvoice[]> {
  const repo = await getRepo(SaleInvoice);
  return repo.find({
    where: { companyId },
    relations: ['customer', 'items', 'items.product'],
    order: { createdAt: 'DESC' },
  });
}

export async function findOneSaleInvoice(
  id: number,
  companyId: string,
): Promise<SaleInvoice> {
  const repo = await getRepo(SaleInvoice);
  const invoice = await repo.findOne({
    where: { id, companyId },
    relations: ['customer', 'items', 'items.product'],
  });
  if (!invoice) throw NotFound(`Invoice with ID ${id} not found`);
  return invoice;
}

export async function updateSaleInvoice(
  id: number,
  companyId: string,
  updateDto: Record<string, any>,
): Promise<SaleInvoice> {
  const repo = await getRepo(SaleInvoice);
  const invoice = await findOneSaleInvoice(id, companyId);
  Object.assign(invoice, updateDto);
  await repo.save(invoice);
  return findOneSaleInvoice(id, companyId);
}

export async function removeSaleInvoice(
  id: number,
  companyId: string,
): Promise<void> {
  const repo = await getRepo(SaleInvoice);
  const invoice = await findOneSaleInvoice(id, companyId);
  await repo.softRemove(invoice);
}

export async function revertSaleInvoice(
  id: number,
  companyId: string,
): Promise<SaleInvoice> {
  const repo = await getRepo(SaleInvoice);
  const invoice = await findOneSaleInvoice(id, companyId);
  if (invoice.status === SaleInvoiceStatus.CANCELLED) {
    throw BadRequest('Invoice is already cancelled');
  }
  invoice.status = SaleInvoiceStatus.CANCELLED;
  await repo.save(invoice);
  return findOneSaleInvoice(id, companyId);
}

export async function sendSaleInvoiceEmail(
  id: number,
  companyId: string,
  pdfBase64: string,
): Promise<{ success: boolean; message: string }> {
  const invoice = await findOneSaleInvoice(id, companyId);
  const customerEmail = invoice.customer?.email;
  if (!customerEmail) throw BadRequest('Customer has no email address');

  const fromAddress =
    process.env.SMTP_FROM ?? process.env.SMTP_USER ?? 'squadlog.studio@gmail.com';

  let companyName = '';
  try {
    const sysRepo = await getRepo(SystemUser);
    const tenant = await sysRepo.findOne({ where: { companyId } });
    if (tenant?.companyName) companyName = tenant.companyName;
  } catch {
    companyName = '';
  }

  const subject =
    companyName && companyName.trim().length > 0
      ? `Invoice #${invoice.invoiceNumber} from ${companyName}`
      : `Invoice #${invoice.invoiceNumber}`;

  const html = `
    <p>Dear ${invoice.customer?.name || 'Customer'},</p>
    <p>Please find your invoice #${invoice.invoiceNumber} attached as a PDF.</p>
    <p>Total Amount: ${invoice.totalAmount} ${invoice.currency || 'BDT'}</p>
    <p>Thank you for your business.</p>
  `;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    await getMailer().sendMail({
      from: fromAddress,
      to: customerEmail,
      subject,
      html,
      attachments: [
        {
          filename: `invoice-${invoice.invoiceNumber}.pdf`,
          content: Buffer.from(pdfBase64, 'base64'),
        },
      ],
    });
  }

  return { success: true, message: `Invoice sent to ${customerEmail}` };
}
