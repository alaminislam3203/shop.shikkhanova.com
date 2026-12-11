import nodemailer, { Transporter } from 'nodemailer';
import { BRAND_NAME_BN, getBrandEmailAttachments } from './brandLayout';

const globalForMailer = globalThis as unknown as {
  __shikkhaNovaMailer?: Transporter;
};

export function getMailer(): Transporter {
  if (globalForMailer.__shikkhaNovaMailer) {
    return globalForMailer.__shikkhaNovaMailer;
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE) === 'true'
      : port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
    tls: {
      rejectUnauthorized: false,
    },
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 30000,
  });

  globalForMailer.__shikkhaNovaMailer = transporter;
  return transporter;
}

export async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[Mailer] SMTP credentials not configured, skipping email.');
    return null;
  }
  const transporter = getMailer();
  const rawFrom = process.env.SMTP_FROM || process.env.SMTP_USER || '';
  const from = rawFrom.includes('<')
    ? rawFrom
    : `"${BRAND_NAME_BN}" <${rawFrom}>`;
  const attachments = options.html.includes('cid:shikkha_shop_logo')
    ? getBrandEmailAttachments()
    : undefined;

  return transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    ...(attachments && attachments.length > 0 ? { attachments } : {}),
  });
}
