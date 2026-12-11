import { findOrderByTrackingId } from '../orders/service';

export interface TrackingItem {
  messageEn: string;
  messageBn: string;
  status: string;
  groupedStatus: string;
  action: string;
  time: string;
  reason?: string;
  previousStatus?: string;
}

export interface UnifiedTrackingResponse {
  isError: boolean;
  courier: string;
  tracking_id: string;
  status: string;
  tracking: TrackingItem[];
  raw?: Record<string, unknown>;
}

const STATUS_BN: Record<string, string> = {
  'in transit': 'পথ অতিক্রমণ করছে',
  'in-transit': 'পথ অতিক্রমণ করছে',
  delivered: 'ডেলিভারি সম্পন্ন',
  'out for delivery': 'ডেলিভারির জন্য বের হয়েছে',
  'out-for-delivery': 'ডেলিভারির জন্য বের হয়েছে',
  'picked up': 'কুরিয়ার দ্বারা সংগ্রহ করা হয়েছে',
  'picked-up': 'কুরিয়ার দ্বারা সংগ্রহ করা হয়েছে',
  received: 'প্রাপ্ত',
  processing: 'প্রক্রিয়াধীন',
  pending: 'অপেক্ষমাণ',
  paid: 'পেইড',
  shipped: 'পাঠানো হয়েছে',
  cancelled: 'বাতিল',
  refunded: 'রিফান্ড',
  returned: 'ফেরত',
  'not found': 'পাওয়া যায়নি',
  error: 'ত্রুটি',
};

function translateToBangla(msg: string): string {
  const key = (msg || '').toLowerCase().trim();
  return STATUS_BN[key] ?? msg;
}

function toTrackingItems(items: Array<Record<string, any>>): TrackingItem[] {
  return items.map((h) => {
    const msgEn = h.messageEn ?? h.message_en ?? h.message ?? '';
    const msgBnRaw = h.messageBn ?? h.message_bn ?? h.message ?? '';
    const msgBn =
      msgBnRaw && msgBnRaw !== msgEn
        ? msgBnRaw
        : translateToBangla(msgEn || msgBnRaw);
    return {
      messageEn: msgEn,
      messageBn: msgBn,
      status: h.status ?? 'unknown',
      groupedStatus: h.groupedStatus ?? h.status ?? 'unknown',
      action: h.action ?? h.status ?? 'unknown',
      time: h.time ?? new Date().toISOString(),
      reason: h.reason,
    };
  });
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function trackRedX(
  trackingId: string,
): Promise<UnifiedTrackingResponse | null> {
  try {
    const res = await fetch(
      `https://api.redx.com.bd/v1/logistics/global-tracking/${encodeURIComponent(trackingId)}`,
    );
    if (!res.ok) return null;
    const json = await res.json();
    const data = json?.data ?? json;
    if (!data || json?.isError === true) return null;

    const rawTracking =
      json?.tracking ??
      data?.tracking ??
      data?.tracking_history ??
      data?.history ??
      data?.events ??
      [];
    const tracking = toTrackingItems(rawTracking);
    const latest = tracking[0];
    const status =
      latest?.status ?? data?.status ?? data?.current_status ?? 'unknown';

    return {
      isError: false,
      courier: 'RedX',
      tracking_id: trackingId,
      status: String(status).replace(/-/g, ' '),
      tracking,
      raw: data,
    };
  } catch {
    return null;
  }
}

async function trackSteadfast(
  trackingId: string,
): Promise<UnifiedTrackingResponse | null> {
  try {
    const res = await fetch(
      `https://www.steadfast.com.bd/track/consignment/${encodeURIComponent(trackingId)}`,
    );
    const text = await res.text();

    try {
      const json = JSON.parse(text) as {
        status?: number;
        message?: string;
        result?: unknown[];
        trackings?: unknown[];
      };
      if (
        json.status === 0 ||
        (json.message && /consignment not found/i.test(json.message))
      ) {
        return null;
      }
      if (
        Array.isArray(json.result) &&
        json.result.length === 0 &&
        Array.isArray(json.trackings) &&
        json.trackings.length === 0
      ) {
        return null;
      }
    } catch {
      // HTML response
    }

    if (!text.includes('Consignment') && !text.includes('consignment')) {
      return null;
    }

    let status = 'In Transit';
    const tracking: TrackingItem[] = [];
    const rowMatches = text.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];

    if (rowMatches.length >= 2) {
      const tds = rowMatches[1].match(/<td[^>]*>[\s\S]*?<\/td>/gi) || [];
      if (tds[2]) {
        const s = stripTags(tds[2]);
        if (s) status = s;
      }
    }

    for (const row of rowMatches) {
      const tds = row.match(/<td[^>]*>[\s\S]*?<\/td>/gi) || [];
      if (tds.length >= 2) {
        const msg = stripTags(tds[1]);
        const time = tds[2] ? stripTags(tds[2]) : new Date().toISOString();
        if (msg) {
          tracking.push({
            messageEn: msg,
            messageBn: translateToBangla(msg),
            status,
            groupedStatus: status,
            action: status,
            time: time || new Date().toISOString(),
          });
        }
      }
    }

    if (tracking.length === 0) {
      tracking.push({
        messageEn: status,
        messageBn: translateToBangla(status),
        status,
        groupedStatus: status,
        action: status,
        time: new Date().toISOString(),
      });
    }

    return {
      isError: false,
      courier: 'Steadfast',
      tracking_id: trackingId,
      status: status || 'In Transit',
      tracking,
      raw: { html: text.slice(0, 500) },
    };
  } catch {
    return null;
  }
}

async function trackPathao(
  trackingId: string,
): Promise<UnifiedTrackingResponse | null> {
  const token = process.env.PATHAO_TOKEN || process.env.PATHAO_ACCESS_TOKEN;
  if (!token) return null;

  try {
    const res = await fetch('https://merchant.pathao.com/api/v1/user/tracking', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tracking_id: trackingId }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const rawTracking =
      data?.data?.tracking ??
      data?.tracking ??
      data?.tracking_history ??
      data?.history ??
      [];
    const tracking = toTrackingItems(rawTracking);
    const latest = tracking[0];
    const status =
      latest?.status ?? data?.data?.status ?? data?.status ?? 'unknown';

    return {
      isError: false,
      courier: 'Pathao',
      tracking_id: trackingId,
      status: String(status).replace(/-/g, ' '),
      tracking: tracking.length
        ? tracking
        : [
            {
              messageEn: status,
              messageBn: status,
              status,
              groupedStatus: status,
              action: status,
              time: new Date().toISOString(),
            },
          ],
      raw: (data ?? {}) as Record<string, unknown>,
    };
  } catch {
    return null;
  }
}

async function trackOurOwn(
  trackingId: string,
): Promise<UnifiedTrackingResponse | null> {
  try {
    const data = await findOrderByTrackingId(trackingId);
    if (!data) return null;

    const statusMessages: Record<string, { en: string; bn: string }> = {
      pending: {
        en: 'Order received and awaiting confirmation',
        bn: 'অর্ডার প্রাপ্ত এবং নিশ্চিতকরণের অপেক্ষায়',
      },
      processing: {
        en: 'Order is being prepared for shipment',
        bn: 'অর্ডার শিপমেন্টের জন্য প্রস্তুত করা হচ্ছে',
      },
      paid: {
        en: 'Payment received. Order is being processed',
        bn: 'পেমেন্ট প্রাপ্ত। অর্ডার প্রক্রিয়াধীন',
      },
      shipped: {
        en: 'Order has been shipped and is on its way',
        bn: 'অর্ডার পাঠানো হয়েছে এবং পথে আছে',
      },
      delivered: {
        en: 'Order has been delivered successfully',
        bn: 'অর্ডার সফলভাবে ডেলিভারি হয়েছে',
      },
      cancelled: {
        en: 'This order has been cancelled',
        bn: 'এই অর্ডার বাতিল করা হয়েছে',
      },
      refunded: {
        en: 'This order has been refunded',
        bn: 'এই অর্ডার রিফান্ড করা হয়েছে',
      },
    };

    const tracking: TrackingItem[] = [];
    if (data.statusHistory?.length) {
      for (const h of data.statusHistory) {
        const s = (h.newStatus || '').toLowerCase();
        const msg = statusMessages[s] ?? { en: h.newStatus, bn: h.newStatus };
        tracking.push({
          messageEn: msg.en,
          messageBn: msg.bn,
          status: h.newStatus,
          groupedStatus: h.newStatus,
          action: h.newStatus,
          time: h.createdAt
            ? new Date(h.createdAt).toISOString()
            : new Date().toISOString(),
          reason: h.comment,
          previousStatus: h.previousStatus,
        });
      }
    } else {
      const s = (data.status || '').toLowerCase();
      const msg = statusMessages[s] ?? { en: data.message, bn: data.message };
      tracking.push({
        messageEn: msg.en,
        messageBn: msg.bn,
        status: data.status,
        groupedStatus: data.status,
        action: data.status,
        time: data.updatedAt
          ? new Date(data.updatedAt).toISOString()
          : new Date().toISOString(),
      });
    }

    if (data.items?.length) {
      const itemsMsg = data.items
        .map((it) => `${it.name} x ${it.quantity}`)
        .join(', ');
      tracking.push({
        messageEn: `Items: ${itemsMsg}`,
        messageBn: `আইটেম: ${itemsMsg}`,
        status: data.status,
        groupedStatus: data.status,
        action: 'items',
        time: data.updatedAt
          ? new Date(data.updatedAt).toISOString()
          : new Date().toISOString(),
      });
    }

    return {
      isError: false,
      courier: 'Store',
      tracking_id: data.trackingId || trackingId,
      status: data.status || 'Unknown',
      tracking,
      raw: data as unknown as Record<string, unknown>,
    };
  } catch {
    return null;
  }
}

export async function trackAnywhere(
  trackingId: string,
): Promise<UnifiedTrackingResponse> {
  const trimmed = (trackingId || '').trim();
  if (!trimmed) {
    return {
      isError: true,
      courier: 'Unknown',
      tracking_id: '',
      status: 'Error',
      tracking: [
        {
          messageEn: 'Tracking number is required',
          messageBn: 'ট্র্যাকিং নম্বর প্রয়োজন',
          status: 'error',
          groupedStatus: 'error',
          action: 'error',
          time: new Date().toISOString(),
        },
      ],
    };
  }

  const result =
    (await trackRedX(trimmed)) ||
    (await trackSteadfast(trimmed)) ||
    (await trackPathao(trimmed)) ||
    (await trackOurOwn(trimmed));

  if (result) return result;

  return {
    isError: true,
    courier: 'Unknown',
    tracking_id: trimmed,
    status: 'Not Found',
    tracking: [
      {
        messageEn: 'Tracking ID not found in any courier',
        messageBn: 'কোন কুরিয়ারে ট্র্যাকিং আইডি পাওয়া যায়নি',
        status: 'not-found',
        groupedStatus: 'not-found',
        action: 'not-found',
        time: new Date().toISOString(),
      },
    ],
  };
}
