import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
} from '@/server/mailer/brandLayout';

export const generatePaymentConfirmationEmail = (
  customerName: string,
  invoiceNumber: string,
  totalAmount: number,
  paidAmount: number,
  bankName: string,
  paymentDate: string,
  companyName: string,
) => {
  const totalAmountNum = Number(totalAmount || 0);
  const paidAmountNum = Number(paidAmount || 0);
  const safeStore = companyName || 'Shikkha Nova Shop';
  const siteUrl = getSiteUrl();

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
      ইনভয়েস <strong>#${escapeHtml(invoiceNumber)}</strong>-এর বিপরীতে আপনার পেমেন্ট সফলভাবে যাচাই ও নিশ্চিত করা হয়েছে।
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background:linear-gradient(135deg,#051e36 0%,#0F2C59 100%);padding:14px 20px;">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td style="font-size:12px;font-weight:800;color:#ffffff;letter-spacing:1.2px;text-transform:uppercase;">
                ডিজিটাল পেমেন্ট রসিদ
              </td>
              <td align="right" style="font-size:13px;font-weight:800;color:#facc15;font-family:'Courier New',Courier,monospace;">
                #${escapeHtml(invoiceNumber)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="background-color:#ffffff;padding:18px 20px;">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#64748b;border-bottom:1px dashed #e2e8f0;">পেমেন্ট মাধ্যম</td>
              <td align="right" style="padding:8px 0;font-size:13px;font-weight:700;color:#0A1E3C;border-bottom:1px dashed #e2e8f0;">ব্যাংক ট্রান্সফার (${escapeHtml(bankName)})</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#64748b;border-bottom:1px dashed #e2e8f0;">তারিখ</td>
              <td align="right" style="padding:8px 0;font-size:13px;font-weight:600;color:#1e293b;border-bottom:1px dashed #e2e8f0;">${escapeHtml(paymentDate)}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#64748b;border-bottom:1px dashed #e2e8f0;">মোট বিল</td>
              <td align="right" style="padding:8px 0;font-size:13px;font-weight:700;color:#1e293b;font-family:'Courier New',Courier,monospace;border-bottom:1px dashed #e2e8f0;">৳${totalAmountNum.toFixed(2)}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;font-size:14px;font-weight:700;color:#059669;">পরিশোধিত পরিমাণ</td>
              <td align="right" style="padding:12px 0 0;font-size:18px;font-weight:800;color:#059669;font-family:'Courier New',Courier,monospace;">৳${paidAmountNum.toFixed(2)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'পেমেন্ট সফলভাবে নিশ্চিত হয়েছে!',
    badgeText: 'Payment Confirmed ✓',
    badgeBg: '#ecfdf5',
    badgeBorder: '#a7f3d0',
    badgeColor: '#059669',
    subtitle: `${safeStore} — অফিশিয়াল পেমেন্ট রসিদ।`,
    bodyHtml,
    ctaPrimary: {
      label: 'অ্যাকাউন্টে দেখুন',
      url: `${siteUrl}/my-account`,
      bg: 'linear-gradient(135deg,#059669 0%,#0d9488 100%)',
    },
    storeName: safeStore,
  });
};

export const generatePaymentRejectionEmail = (
  customerName: string,
  invoiceNumber: string,
  bankName: string,
  amount: number,
  reason?: string,
  companyName?: string,
) => {
  const amountNum = Number(amount || 0);
  const safeStore = companyName || 'Shikkha Nova Shop';
  const siteUrl = getSiteUrl();

  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
      প্রিয় <strong>${escapeHtml(customerName)}</strong>,
    </p>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
      দুঃখিত, ইনভয়েস <strong>#${escapeHtml(invoiceNumber)}</strong>-এর বিপরীতে আপনার পেমেন্টটি যাচাই করা সম্ভব হয়নি।
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;margin-bottom:16px;">
      <tr>
        <td style="font-size:13px;color:#475569;line-height:1.8;">
          <div><strong>ইনভয়েস:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${escapeHtml(invoiceNumber)}</span></div>
          <div><strong>ব্যাংক:</strong> ${escapeHtml(bankName)}</div>
          <div><strong>পরিমাণ:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">৳${amountNum.toFixed(2)}</span></div>
        </td>
      </tr>
    </table>

    ${
      reason
        ? `<p style="margin:0;font-size:13px;color:#64748b;line-height:1.6;background-color:#fef2f2;border-left:4px solid #C8102E;padding:12px 16px;border-radius:8px;">
            <strong>কারণ:</strong> ${escapeHtml(reason)}
          </p>`
        : ''
    }
  `;

  return renderBrandCardEmail({
    title: 'পেমেন্ট তথ্য সংশোধন প্রয়োজন',
    badgeText: 'Payment Update Required',
    badgeBg: '#fef2f2',
    badgeBorder: '#fecaca',
    badgeColor: '#C8102E',
    subtitle: `${safeStore} — অনুগ্রহ করে সঠিক তথ্যসহ পুনরায় জমা দিন।`,
    bodyHtml,
    ctaPrimary: {
      label: 'সাপোর্টে যোগাযোগ করুন',
      url: `${siteUrl}/contact-us`,
      bg: 'linear-gradient(135deg,#C8102E 0%,#9e0b22 100%)',
    },
    storeName: safeStore,
  });
};

export const generateNewInvoiceAdminNotification = (
  customerName: string,
  customerEmail: string,
  invoiceNumber: string,
  transactionId: string,
  totalAmount: number,
  amountType: string,
  createdDate: string,
  companyName: string,
) => {
  const safeStore = companyName || 'Shikkha Nova Shop';
  const siteUrl = getSiteUrl();

  const bodyHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
      <tr>
        <td style="font-size:13px;color:#334155;line-height:1.8;">
          <div><strong>ইনভয়েস নম্বর:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${escapeHtml(invoiceNumber)}</span></div>
          <div><strong>ট্রানজেকশন আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;">${escapeHtml(transactionId)}</span></div>
          <div><strong>পরিমাণ:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">৳${Number(totalAmount || 0).toFixed(2)}</span> (${escapeHtml(amountType)})</div>
          <div><strong>গ্রাহক:</strong> ${escapeHtml(customerName)} (${escapeHtml(customerEmail)})</div>
          <div><strong>তারিখ:</strong> ${escapeHtml(createdDate)}</div>
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'নতুন ইনভয়েস তৈরি হয়েছে',
    badgeText: 'Admin Alert',
    badgeBg: '#fef2f2',
    badgeBorder: '#fecaca',
    badgeColor: '#C8102E',
    subtitle: `${safeStore} — অ্যাডমিন নোটিফিকেশন।`,
    bodyHtml,
    ctaPrimary: {
      label: 'অ্যাডমিন প্যানেল দেখুন',
      url: `${siteUrl}/admin/invoices`,
      bg: 'linear-gradient(135deg,#051e36 0%,#C8102E 100%)',
    },
    storeName: safeStore,
  });
};

export const generateBankPaymentAdminNotification = (
  customerName: string,
  customerEmail: string,
  invoiceNumber: string,
  transactionId: string,
  totalAmount: number,
  bankName: string,
  paymentAmount: number,
  accLastDigit: string,
  submittedDate: string,
  companyName: string,
) => {
  const safeStore = companyName || 'Shikkha Nova Shop';
  const siteUrl = getSiteUrl();

  const bodyHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
      <tr>
        <td style="font-size:13px;color:#334155;line-height:1.8;">
          <div><strong>ইনভয়েস নম্বর:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">#${escapeHtml(invoiceNumber)}</span></div>
          <div><strong>ট্রানজেকশন আইডি:</strong> <span style="font-family:'Courier New',Courier,monospace;">${escapeHtml(transactionId)}</span></div>
          <div><strong>ব্যাংক:</strong> ${escapeHtml(bankName)} (****${escapeHtml(accLastDigit)})</div>
          <div><strong>জমাকৃত পরিমাণ:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">৳${Number(paymentAmount || 0).toFixed(2)}</span> / ৳${Number(totalAmount || 0).toFixed(2)}</div>
          <div><strong>গ্রাহক:</strong> ${escapeHtml(customerName)} (${escapeHtml(customerEmail)})</div>
          <div><strong>জমার সময়:</strong> ${escapeHtml(submittedDate)}</div>
        </td>
      </tr>
    </table>
  `;

  return renderBrandCardEmail({
    title: 'ব্যাংক পেমেন্ট ভেরিফিকেশন অনুরোধ',
    badgeText: 'Admin Verification',
    badgeBg: '#fffbeb',
    badgeBorder: '#fde68a',
    badgeColor: '#b45309',
    subtitle: `${safeStore} — নতুন ব্যাংক ট্রান্সফার যাচাইয়ের জন্য অপেক্ষমাণ।`,
    bodyHtml,
    ctaPrimary: {
      label: 'পেমেন্ট যাচাই করুন',
      url: `${siteUrl}/admin/invoices`,
      bg: 'linear-gradient(135deg,#051e36 0%,#C8102E 100%)',
    },
    storeName: safeStore,
  });
};
