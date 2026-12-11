import { getRepo } from '@/server/db/data-source';
import {
  AmountType,
  Invoice,
  InvoiceStatus,
  SystemUser,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import {
  provisionSubdomainInRailway,
  sendInvoicePaidStoreReadyEmail,
} from '../systemuser/service';
import {
  generateBankPaymentAdminNotification,
  generateNewInvoiceAdminNotification,
  generatePaymentConfirmationEmail,
  generatePaymentRejectionEmail,
} from './templates';

export enum BankPaymentStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

function getBkashConfig() {
  const baseURL =
    process.env.BKASH_BASE_URL || 'https://checkout.sandbox.bka.sh/v1.2.0-beta';
  return {
    appKey: process.env.BKASH_APP_KEY || '',
    appSecret: process.env.BKASH_APP_SECRET || '',
    username: process.env.BKASH_USERNAME || '',
    password: process.env.BKASH_PASSWORD || '',
    grantTokenURL: `${baseURL}/checkout/token/grant`,
    createPaymentURL: `${baseURL}/checkout/payment/create`,
    executePaymentURL: `${baseURL}/checkout/payment/execute`,
  };
}

async function generateInvoiceNumber(): Promise<string> {
  const invoiceRepo = await getRepo(Invoice);
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  const lastInvoice = await invoiceRepo
    .createQueryBuilder('invoice')
    .where('invoice.invoiceNumber LIKE :prefix', {
      prefix: `INV-${year}${month}%`,
    })
    .orderBy('invoice.id', 'DESC')
    .getOne();

  let sequence = 1;
  if (lastInvoice) {
    const lastSequence = parseInt(lastInvoice.invoiceNumber.split('-')[2], 10);
    if (Number.isFinite(lastSequence)) sequence = lastSequence + 1;
  }
  return `INV-${year}${month}-${String(sequence).padStart(5, '0')}`;
}

function generateTransactionId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  const randomChars = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN${timestamp}${random}${randomChars}`;
}

async function handleInvoicePaid(invoice: Invoice): Promise<void> {
  try {
    const invoiceRepo = await getRepo(Invoice);
    const sysRepo = await getRepo(SystemUser);
    const fullInvoice = (await invoiceRepo.findOne({
      where: { id: invoice.id },
      relations: ['customer'],
    })) as (Invoice & { customer: SystemUser }) | null;

    if (!fullInvoice?.customer) return;
    const customer = fullInvoice.customer;
    if (customer.subdomain) return;

    const baseSource =
      customer.companyName?.trim() ||
      customer.companyId?.trim() ||
      customer.email?.split('@')[0] ||
      `store-${customer.id}`;

    let slug = baseSource
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) slug = `store-${customer.id}`;

    let uniqueSlug = slug;
    let counter = 1;
    while (true) {
      const existing = await sysRepo.findOne({
        where: { subdomain: uniqueSlug },
      });
      if (!existing) break;
      counter += 1;
      uniqueSlug = `${slug}-${counter}`;
    }

    customer.subdomain = uniqueSlug;
    customer.subdomainEnabled =
      customer.subdomainEnabled !== undefined ? customer.subdomainEnabled : true;
    await sysRepo.save(customer);

    provisionSubdomainInRailway(customer.id).catch((err) =>
      console.error('Failed to provision subdomain in Railway:', err),
    );
    sendInvoicePaidStoreReadyEmail(customer.id).catch((err) =>
      console.error('Failed to send invoice-paid store-ready email:', err),
    );
  } catch (error) {
    console.error(
      'Failed to handle post-payment tenant/subdomain provisioning:',
      error,
    );
  }
}

export async function createInvoice(dto: {
  customerId: number;
  totalAmount: number;
  paidAmount?: number;
  amountType?: AmountType;
  packageId?: number;
  status?: InvoiceStatus;
}): Promise<Invoice> {
  const sysRepo = await getRepo(SystemUser);
  const invoiceRepo = await getRepo(Invoice);

  const customer = await sysRepo.findOne({ where: { id: dto.customerId } });
  if (!customer) {
    throw NotFound(`Customer with ID ${dto.customerId} not found`);
  }

  const invoiceNumber = await generateInvoiceNumber();
  const transactionId = generateTransactionId();
  const paidAmount = parseFloat(String(dto.paidAmount || 0));
  const dueAmount = parseFloat(String(dto.totalAmount)) - paidAmount;

  let status = dto.status || InvoiceStatus.PENDING;
  if (paidAmount >= dto.totalAmount) status = InvoiceStatus.PAID;

  const invoice = invoiceRepo.create({
    ...dto,
    invoiceNumber,
    transactionId,
    dueAmount,
    status,
  });

  const savedInvoice = await invoiceRepo.save(invoice);
  if (savedInvoice.status === InvoiceStatus.PAID) {
    await handleInvoicePaid(savedInvoice);
  }

  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'shikkhanova@gmail.com';
    const emailHtml = generateNewInvoiceAdminNotification(
      customer.name,
      customer.email,
      savedInvoice.invoiceNumber,
      savedInvoice.transactionId,
      savedInvoice.totalAmount,
      savedInvoice.amountType,
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customer.companyName || '',
    );
    await sendMail({
      to: adminEmail,
      subject: `New Invoice Created - ${savedInvoice.invoiceNumber}`,
      html: emailHtml,
    });
  } catch (err) {
    console.error('Failed to send admin notification email:', err);
  }

  return savedInvoice;
}

export async function findAllInvoices(): Promise<Invoice[]> {
  const repo = await getRepo(Invoice);
  return repo.find({ relations: ['customer'], order: { createdAt: 'DESC' } });
}

export async function findOneInvoice(id: number): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = (await repo.findOne({
    where: { id },
    relations: ['customer'],
  })) as Invoice & { customer: SystemUser };
  if (!invoice) throw NotFound(`Invoice with ID ${id} not found`);
  return invoice;
}

export async function findInvoicesByCustomer(
  customerId: number,
): Promise<Invoice[]> {
  const repo = await getRepo(Invoice);
  return repo.find({
    where: { customerId },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
  });
}

export async function findInvoiceByNumber(
  invoiceNumber: string,
): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = await repo.findOne({
    where: { invoiceNumber },
    relations: ['customer'],
  });
  if (!invoice) {
    throw NotFound(`Invoice with number ${invoiceNumber} not found`);
  }
  return invoice;
}

export async function updateInvoice(
  id: number,
  dto: Record<string, any>,
): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const sysRepo = await getRepo(SystemUser);
  const invoice = await findOneInvoice(id);

  if (dto.customerId && dto.customerId !== invoice.customerId) {
    const customer = await sysRepo.findOne({ where: { id: dto.customerId } });
    if (!customer) {
      throw NotFound(`Customer with ID ${dto.customerId} not found`);
    }
  }

  const totalAmount = parseFloat(String(dto.totalAmount ?? invoice.totalAmount));
  const paidAmount = parseFloat(String(dto.paidAmount ?? invoice.paidAmount));
  const dueAmount = totalAmount - paidAmount;

  let status = dto.status || invoice.status;
  if (paidAmount >= totalAmount && status === InvoiceStatus.PENDING) {
    status = InvoiceStatus.PAID;
  }

  Object.assign(invoice, { ...dto, dueAmount, status });
  return repo.save(invoice);
}

export async function getBkashToken(): Promise<string> {
  const cfg = getBkashConfig();
  try {
    const response = await fetch(cfg.grantTokenURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        username: cfg.username,
        password: cfg.password,
      },
      body: JSON.stringify({ app_key: cfg.appKey, app_secret: cfg.appSecret }),
    });
    const data = await response.json();
    if (!data.id_token) throw BadRequest('Failed to get bKash token');
    return data.id_token;
  } catch {
    throw BadRequest('Failed to authenticate with bKash');
  }
}

export async function initiateBkashPayment(dto: {
  invoiceId: number;
  callbackURL?: string;
}) {
  const invoice = await findOneInvoice(dto.invoiceId);
  if (invoice.status === InvoiceStatus.PAID) {
    throw BadRequest('Invoice is already paid');
  }
  if (invoice.status === InvoiceStatus.CANCELLED) {
    throw BadRequest('Invoice is cancelled');
  }

  const cfg = getBkashConfig();
  const token = await getBkashToken();
  const callbackURL =
    dto.callbackURL ||
    `${process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:3000'}/api/backend/invoice/payment/bkash/callback`;

  try {
    const response = await fetch(cfg.createPaymentURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: token,
        'x-app-key': cfg.appKey,
      },
      body: JSON.stringify({
        mode: '0011',
        payerReference: invoice.invoiceNumber,
        callbackURL,
        amount: invoice.dueAmount.toString(),
        currency: 'BDT',
        intent: 'sale',
        merchantInvoiceNumber: invoice.invoiceNumber,
      }),
    });
    const data = await response.json();
    if (!data.paymentID || !data.bkashURL) {
      throw BadRequest('Failed to create bKash payment');
    }

    const repo = await getRepo(Invoice);
    invoice.bkashPaymentID = data.paymentID;
    await repo.save(invoice);

    return {
      success: true,
      invoice,
      paymentID: data.paymentID,
      bkashURL: data.bkashURL,
      message: 'bKash payment initiated successfully',
    };
  } catch {
    throw BadRequest('Failed to initiate bKash payment');
  }
}

export async function executeBkashPayment(paymentID: string): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = await repo.findOne({
    where: { bkashPaymentID: paymentID },
    relations: ['customer'],
  });
  if (!invoice) throw NotFound('Invoice not found for this payment');

  const cfg = getBkashConfig();
  const token = await getBkashToken();

  try {
    const response = await fetch(cfg.executePaymentURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: token,
        'x-app-key': cfg.appKey,
      },
      body: JSON.stringify({ paymentID }),
    });
    const data = await response.json();
    if (data.transactionStatus !== 'Completed') {
      invoice.status = InvoiceStatus.FAILED;
      await repo.save(invoice);
      throw BadRequest('bKash payment failed or incomplete');
    }

    const paidAmount = parseFloat(data.amount) || 0;
    const newTotalPaidAmount =
      parseFloat(String(invoice.paidAmount)) + paidAmount;
    const dueAmount =
      parseFloat(String(invoice.totalAmount)) - newTotalPaidAmount;

    invoice.paidAmount = newTotalPaidAmount;
    invoice.dueAmount = dueAmount < 0 ? 0 : dueAmount;
    invoice.status =
      newTotalPaidAmount >= invoice.totalAmount
        ? InvoiceStatus.PAID
        : InvoiceStatus.PENDING;
    invoice.bkashTrxID = data.trxID;

    const savedInvoice = await repo.save(invoice);
    if (savedInvoice.status === InvoiceStatus.PAID) {
      await handleInvoicePaid(savedInvoice);
    }
    return savedInvoice;
  } catch {
    invoice.status = InvoiceStatus.FAILED;
    await repo.save(invoice);
    throw BadRequest('Failed to execute bKash payment');
  }
}

export async function processBkashCallback(dto: {
  paymentID: string;
  status: string;
}): Promise<Invoice> {
  if (dto.status === 'success') {
    return executeBkashPayment(dto.paymentID);
  }
  const repo = await getRepo(Invoice);
  const invoice = await repo.findOne({
    where: { bkashPaymentID: dto.paymentID },
  });
  if (invoice) {
    invoice.status = InvoiceStatus.FAILED;
    await repo.save(invoice);
  }
  throw BadRequest('bKash payment was not successful');
}

export async function processBankPayment(dto: {
  invoiceId: number;
  bankName: string;
  accLastDigit: string;
  status?: BankPaymentStatus;
}): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = await findOneInvoice(dto.invoiceId);
  if (invoice.status === InvoiceStatus.PAID) {
    throw BadRequest('Invoice is already fully paid');
  }
  if (invoice.status === InvoiceStatus.CANCELLED) {
    throw BadRequest('Cannot process payment for cancelled invoice');
  }
  if (invoice.totalAmount <= 0) {
    throw BadRequest('Amount must be greater than 0');
  }

  invoice.bankPayment = {
    bankName: dto.bankName,
    amount: invoice.totalAmount,
    accLastDigit: dto.accLastDigit,
    status: dto.status || BankPaymentStatus.PENDING,
  };

  if (dto.status === BankPaymentStatus.VERIFIED) {
    const newTotalPaidAmount =
      parseFloat(String(invoice.paidAmount)) +
      parseFloat(String(invoice.totalAmount));
    const dueAmount =
      parseFloat(String(invoice.totalAmount)) - newTotalPaidAmount;
    invoice.paidAmount = newTotalPaidAmount;
    invoice.dueAmount = dueAmount < 0 ? 0 : dueAmount;
    invoice.status =
      newTotalPaidAmount >= invoice.totalAmount
        ? InvoiceStatus.PAID
        : InvoiceStatus.PENDING;
  }

  const savedInvoice = await repo.save(invoice);
  if (savedInvoice.status === InvoiceStatus.PAID) {
    await handleInvoicePaid(savedInvoice);
  }

  try {
    const customer = invoice.customer;
    const adminEmail = process.env.ADMIN_EMAIL || 'shikkhanova@gmail.com';
    const emailHtml = generateBankPaymentAdminNotification(
      customer.name,
      customer.email,
      invoice.invoiceNumber,
      invoice.transactionId,
      invoice.totalAmount,
      dto.bankName,
      invoice.totalAmount,
      dto.accLastDigit,
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customer.companyName || '',
    );
    await sendMail({
      to: adminEmail,
      subject: `Bank Payment Submitted - ${invoice.invoiceNumber}`,
      html: emailHtml,
    });
  } catch (err) {
    console.error('Failed to send admin notification email:', err);
  }

  return savedInvoice;
}

export async function verifyBankPayment(invoiceId: number): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = await findOneInvoice(invoiceId);
  if (!invoice.bankPayment) {
    throw BadRequest('No bank payment found for this invoice');
  }
  if (invoice.bankPayment.status === BankPaymentStatus.VERIFIED) {
    throw BadRequest('Bank payment already verified');
  }

  invoice.bankPayment.status = BankPaymentStatus.VERIFIED;
  const paymentAmount = parseFloat(String(invoice.bankPayment.amount)) || 0;
  const newTotalPaidAmount =
    parseFloat(String(invoice.paidAmount)) + paymentAmount;
  const dueAmount =
    parseFloat(String(invoice.totalAmount)) - newTotalPaidAmount;

  invoice.paidAmount = newTotalPaidAmount;
  invoice.dueAmount = dueAmount < 0 ? 0 : dueAmount;
  invoice.status =
    newTotalPaidAmount >= invoice.totalAmount
      ? InvoiceStatus.PAID
      : InvoiceStatus.PENDING;

  const updatedInvoice = await repo.save(invoice);
  if (updatedInvoice.status === InvoiceStatus.PAID) {
    await handleInvoicePaid(updatedInvoice);
  }

  try {
    const customer = invoice.customer;
    const emailHtml = generatePaymentConfirmationEmail(
      customer.name,
      invoice.invoiceNumber,
      invoice.totalAmount,
      paymentAmount,
      invoice.bankPayment.bankName || 'Bank Transfer',
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      customer.companyName || '',
    );
    await sendMail({
      to: customer.email,
      subject: `Payment Confirmed - Invoice ${invoice.invoiceNumber}`,
      html: emailHtml,
    });
  } catch (err) {
    console.error('Failed to send payment confirmation email:', err);
  }

  return updatedInvoice;
}

export async function rejectBankPayment(
  invoiceId: number,
  reason?: string,
): Promise<Invoice> {
  const repo = await getRepo(Invoice);
  const invoice = await findOneInvoice(invoiceId);
  if (!invoice.bankPayment) {
    throw BadRequest('No bank payment found for this invoice');
  }
  invoice.bankPayment.status = BankPaymentStatus.REJECTED;
  const updatedInvoice = await repo.save(invoice);

  try {
    const customer = invoice.customer;
    const emailHtml = generatePaymentRejectionEmail(
      customer.name,
      invoice.invoiceNumber,
      invoice.bankPayment.bankName || 'Bank Transfer',
      invoice.bankPayment.amount || 0,
      reason,
      customer.companyName || '',
    );
    await sendMail({
      to: customer.email,
      subject: `Payment Update Required - Invoice ${invoice.invoiceNumber}`,
      html: emailHtml,
    });
  } catch (err) {
    console.error('Failed to send payment rejection email:', err);
  }

  return updatedInvoice;
}

export async function removeInvoice(id: number): Promise<void> {
  const repo = await getRepo(Invoice);
  await findOneInvoice(id);
  await repo.softDelete(id);
}
