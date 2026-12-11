import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
} from '@/server/mailer/brandLayout';

export function generateOrderPlacedEmail(
  customerName: string,
  orderId: number,
  totalAmount: number,
  productList: string,
  storeName: string,
) {
  const amount = Number(totalAmount || 0);
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(customerName || 'সম্মানিত ক্রেতা');
  const safeStore = storeName || 'Shikkha Nova Shop';

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 22px;font-size:14px;color:#334155;line-height:1.7;">
      <strong>${escapeHtml(safeStore)}</strong> থেকে অর্ডার করার জন্য আপনাকে আন্তরিক ধন্যবাদ! আপনার অর্ডার <strong>#${orderId}</strong> সফলভাবে গ্রহণ করা হয়েছে এবং প্রক্রিয়াকরণের জন্য কিউতে রয়েছে।
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;margin-bottom:18px;">
      <tr>
        <td style="background:linear-gradient(135deg,#051e36 0%,#0F2C59 100%);padding:14px 20px;">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td style="font-size:12px;font-weight:800;color:#ffffff;letter-spacing:1.2px;text-transform:uppercase;">
                অর্ডার সামারি
              </td>
              <td align="right" style="font-size:13px;font-weight:800;color:#facc15;font-family:'Courier New',Courier,monospace;">
                #${orderId}
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="background-color:#ffffff;padding:18px 20px;">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#64748b;border-bottom:1px dashed #e2e8f0;">অর্ডার আইডি</td>
              <td align="right" style="padding:8px 0;font-size:13px;font-weight:700;color:#0A1E3C;font-family:'Courier New',Courier,monospace;border-bottom:1px dashed #e2e8f0;">#${orderId}</td>
            </tr>
            <tr>
              <td style="padding:10px 0;font-size:13px;color:#64748b;vertical-align:top;border-bottom:1px dashed #e2e8f0;">পণ্যসমূহ</td>
              <td align="right" style="padding:10px 0;font-size:13px;font-weight:600;color:#1e293b;border-bottom:1px dashed #e2e8f0;line-height:1.5;">${productList}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;font-size:14px;font-weight:700;color:#0A1E3C;">সর্বমোট মূল্য</td>
              <td align="right" style="padding:12px 0 0;font-size:18px;font-weight:800;color:#C8102E;font-family:'Courier New',Courier,monospace;">৳${amount.toFixed(2)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <p style="margin:0;font-size:13px;color:#64748b;line-height:1.6;background-color:#f8fafc;border-left:4px solid #0F2C59;padding:12px 16px;border-radius:8px;">
      অর্ডারের অবস্থা পরিবর্তন হওয়ার সাথে সাথেই আপনাকে ইমেইলের মাধ্যমে জানানো হবে।
    </p>
  `;

  return renderBrandCardEmail({
    title: 'অর্ডার সফলভাবে গৃহীত হয়েছে!',
    badgeText: 'Order Received ✓',
    badgeBg: '#ecfdf5',
    badgeBorder: '#a7f3d0',
    badgeColor: '#059669',
    subtitle: `${safeStore} — আপনার অর্ডারটি এখন প্রক্রিয়াধীন রয়েছে।`,
    bodyHtml,
    ctaPrimary: {
      label: 'অর্ডার স্ট্যাটাস দেখুন',
      url: `${siteUrl}/my-account/orders`,
    },
    ctaSecondary: {
      label: 'অর্ডার ট্র্যাক করুন',
      url: `${siteUrl}/order-tracking`,
    },
    storeName: safeStore,
  });
}

export function generateOrderProcessingEmail(
  customerName: string,
  orderId: number,
  storeName: string,
  trackingUrl?: string,
  trackingId?: string,
) {
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(customerName || 'সম্মানিত ক্রেতা');
  const safeStore = storeName || 'Shikkha Nova Shop';

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
      সুখবর! আপনার অর্ডার <strong>#${orderId}</strong> এখন প্যাকেজিং ও ডেলিভারির জন্য প্রস্তুত করা হচ্ছে।
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
      <tr>
        <td style="font-size:13px;color:#475569;line-height:1.7;">
          <div><strong>অর্ডার আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${orderId}</span></div>
          ${
            trackingId
              ? `<div><strong>ট্র্যাকিং আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">${escapeHtml(trackingId)}</span></div>`
              : ''
          }
          <div><strong>বর্তমান অবস্থা:</strong> <span style="color:#b45309;font-weight:700;">প্রক্রিয়াধীন (Processing)</span></div>
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'আপনার অর্ডার প্রস্তুত করা হচ্ছে',
    badgeText: 'Order Processing',
    badgeBg: '#fffbeb',
    badgeBorder: '#fde68a',
    badgeColor: '#b45309',
    subtitle: `${safeStore} — আপনার পণ্য দ্রুত ডেলিভারির জন্য প্যাক করা হচ্ছে।`,
    bodyHtml,
    ctaPrimary: trackingUrl
      ? {
          label: `অর্ডার ট্র্যাক করুন${trackingId ? ` (#${trackingId})` : ''}`,
          url: trackingUrl,
        }
      : {
          label: 'অর্ডার দেখুন',
          url: `${siteUrl}/my-account/orders`,
        },
    storeName: safeStore,
  });
}

export function generateOrderShippedEmail(
  customerName: string,
  orderId: number,
  trackingId?: string,
  provider?: string,
  storeName?: string,
) {
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(customerName || 'সম্মানিত ক্রেতা');
  const safeStore = storeName || 'Shikkha Nova Shop';

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
      আপনার অর্ডার <strong>#${orderId}</strong> কুরিয়ারে হস্তান্তর করা হয়েছে এবং খুব শীঘ্রই আপনার ঠিকানায় পৌঁছে যাবে!
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
      <tr>
        <td style="font-size:13px;color:#475569;line-height:1.8;">
          <div><strong>অর্ডার আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${orderId}</span></div>
          ${
            trackingId
              ? `<div><strong>ট্র্যাকিং আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:800;">${escapeHtml(trackingId)}</span></div>`
              : ''
          }
          ${
            provider
              ? `<div><strong>কুরিয়ার সার্ভিস:</strong> ${escapeHtml(provider)}</div>`
              : ''
          }
          <div><strong>অবস্থা:</strong> <span style="color:#0F2C59;font-weight:700;">ডেলিভারির পথে (Shipped)</span></div>
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'আপনার অর্ডার ডেলিভারির পথে!',
    badgeText: 'Order Shipped',
    badgeBg: '#f0f4fa',
    badgeBorder: '#bdd0eb',
    badgeColor: '#0F2C59',
    subtitle: `${safeStore} — কুরিয়ার পার্টনারের মাধ্যমে আপনার অর্ডার পাঠানো হয়েছে।`,
    bodyHtml,
    ctaPrimary: {
      label: 'অর্ডার ট্র্যাক করুন',
      url: `${siteUrl}/order-tracking`,
    },
    ctaSecondary: {
      label: 'আমার অর্ডারসমূহ',
      url: `${siteUrl}/my-account/orders`,
    },
    storeName: safeStore,
  });
}

export function generateOrderDeliveredEmail(
  customerName: string,
  orderId: number,
  storeName: string,
) {
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(customerName || 'সম্মানিত ক্রেতা');
  const safeStore = storeName || 'Shikkha Nova Shop';

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${safeName}</strong>,
    </p>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
      আপনার অর্ডার <strong>#${orderId}</strong> সফলভাবে ডেলিভারি সম্পন্ন হয়েছে! <strong>${escapeHtml(safeStore)}</strong>-এর সাথে কেনাকাটা করার জন্য আন্তরিক ধন্যবাদ।
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:16px;padding:18px 20px;">
      <tr>
        <td style="font-size:13.5px;color:#065f46;line-height:1.65;">
          পণ্যটি হাতে পেয়ে কেমন লাগল তা আমাদের রিভিউ দিয়ে জানাতে পারেন। আপনার মূল্যবান মতামত আমাদের সেবা আরও উন্নত করতে সাহায্য করে।
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'অর্ডার ডেলিভারি সম্পন্ন হয়েছে!',
    badgeText: 'Order Delivered ✓',
    badgeBg: '#ecfdf5',
    badgeBorder: '#a7f3d0',
    badgeColor: '#059669',
    subtitle: `${safeStore} — আবারও কেনাকাটার আমন্ত্রণ রইল।`,
    bodyHtml,
    ctaPrimary: {
      label: 'রিভিউ দিন ও অর্ডার দেখুন',
      url: `${siteUrl}/my-account/orders`,
      bg: 'linear-gradient(135deg,#059669 0%,#0d9488 100%)',
    },
    ctaSecondary: {
      label: 'আরও পণ্য দেখুন',
      url: `${siteUrl}/products`,
    },
    storeName: safeStore,
  });
}
