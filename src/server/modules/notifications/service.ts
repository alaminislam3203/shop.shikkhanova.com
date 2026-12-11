import axios from 'axios';
import { LessThan } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import {
  Notification,
  NotificationChannel,
  NotificationType,
  User,
} from '@/server/entities';
import { NotFound, InternalError } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
} from '@/server/mailer/brandLayout';
import { findCustomers } from '../users/service';

export interface BroadcastEmailInput {
  subject: string;
  body: string;
  html?: string;
  customerIds?: number[];
}

export interface BroadcastSmsInput {
  message: string;
}

function getSmsConfig() {
  const apiUrl = process.env.SMS_API_URL;
  const apiKey = process.env.SMS_API_KEY;
  const senderId = process.env.SMS_SENDER_ID ?? 'ECOMM';
  if (!apiUrl || !apiKey) {
    throw InternalError('SMS provider is not configured');
  }
  return { apiUrl, apiKey, senderId };
}

async function dispatchSms(
  config: { apiUrl: string; apiKey: string; senderId: string },
  to: string,
  message: string,
) {
  await axios.post(
    config.apiUrl,
    { to, message, senderId: config.senderId },
    { headers: { Authorization: `Bearer ${config.apiKey}` } },
  );
}

function buildSummary(
  channel: 'email' | 'sms',
  recipients: User[],
  results: PromiseSettledResult<unknown>[],
) {
  const failed: Array<{ userId: number; contact?: string; reason: string }> = [];
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      failed.push({
        userId: recipients[index].id,
        contact:
          channel === 'email'
            ? recipients[index].email
            : recipients[index].phone,
        reason: result.reason?.message ?? 'Unknown error',
      });
    }
  });

  return {
    channel,
    totalRecipients: recipients.length,
    delivered: recipients.length - failed.length,
    failed: failed.length,
    failedRecipients: failed,
  };
}

export async function sendEmailToCustomers(
  companyId: string,
  dto: BroadcastEmailInput,
) {
  const recipients = (
    await findCustomers(companyId, { ids: dto.customerIds })
  ).filter((u) => !!u.email);

  if (!recipients.length) {
    throw NotFound('No customers with a valid email address were found');
  }

  const results = await Promise.allSettled(
    recipients.map((user) => {
      const personalizedBody = dto.body.replace(
        /{{\s*name\s*}}/gi,
        user.name ?? 'there',
      );
      const personalizedBody = dto.body.replace(
        /{{\s*name\s*}}/gi,
        user.name ?? 'there',
      );
      const html =
        dto.html ||
        renderBrandCardEmail({
          title: dto.subject,
          badgeText: 'Official Update',
          bodyHtml: `<div style="font-size:14.5px;color:#334155;line-height:1.7;white-space:pre-line;">${escapeHtml(personalizedBody)}</div>`,
          ctaPrimary: {
            label: 'শপ ভিজিট করুন',
            url: getSiteUrl(),
          },
        });
      return sendMail({
        to: user.email,
        subject: dto.subject,
        text: personalizedBody,
        html,
      });
    }),
  );

  return buildSummary('email', recipients, results);
}

export async function sendSmsToCustomers(
  companyId: string,
  dto: BroadcastSmsInput,
) {
  const recipients = (await findCustomers(companyId)).filter((u) => !!u.phone);
  if (!recipients.length) {
    throw NotFound('No customers with a phone number were found');
  }
  const config = getSmsConfig();
  const results = await Promise.allSettled(
    recipients.map((user) =>
      dispatchSms(config, user.phone as string, dto.message),
    ),
  );
  return buildSummary('sms', recipients, results);
}

export async function getNotificationsByCompanyAndType(
  companyId: string,
  type?: NotificationType,
) {
  const repo = await getRepo(Notification);
  const where: any = { companyId };
  if (type) where.type = type;
  return repo.find({ where, order: { createdAt: 'DESC' } });
}

export async function getNotificationsByCompany(companyId: string) {
  const repo = await getRepo(Notification);
  return repo.find({ where: { companyId }, order: { createdAt: 'DESC' } });
}

export async function markAsRead(id: number, companyId: string) {
  const repo = await getRepo(Notification);
  const notification = await repo.findOne({ where: { id, companyId } });
  if (!notification) return null;
  notification.isRead = true;
  await repo.save(notification);
  return notification;
}

export async function markAllAsRead(companyId: string) {
  const repo = await getRepo(Notification);
  await repo.update({ companyId, isRead: false }, { isRead: true });
  return { success: true };
}

export async function deleteNotificationsOlderThan24Hours(): Promise<number> {
  const repo = await getRepo(Notification);
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const result = await repo.delete({ createdAt: LessThan(cutoff) });
  return result.affected ?? 0;
}

export async function saveNotificationRecord(data: {
  companyId: string;
  type: NotificationType;
  channel: NotificationChannel;
  recipient: string;
  message: string;
  status: string;
  subject?: string;
  orderId?: number;
  metadata?: Record<string, any>;
}) {
  try {
    const repo = await getRepo(Notification);
    await repo.save(repo.create(data));
  } catch (error) {
    console.error('Failed to save notification record:', error);
  }
}
