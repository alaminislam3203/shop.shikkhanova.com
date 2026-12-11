import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
} from '@/server/mailer/brandLayout';

export const EmailTemplates = {
  getWelcomeEmailTemplate(user: any, password: string): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    const loginUrl = `${getSiteUrl()}/admin/login`;
    const safeName = escapeHtml(user?.name || user?.email || 'ব্যবহারকারী');
    const safeEmail = escapeHtml(user?.email || '');

    const bodyHtml = `
      <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
        প্রিয় <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
        <strong>${escapeHtml(companyName)}</strong>-এ আপনাকে স্বাগতম! আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে। নিচের লগইন তথ্য ব্যবহার করে ড্যাশবোর্ডে প্রবেশ করুন:
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
        <tr>
          <td style="font-size:13px;color:#475569;line-height:1.8;">
            <div><strong>ইমেইল:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">${safeEmail}</span></div>
            <div><strong>পাসওয়ার্ড:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">${escapeHtml(password)}</span></div>
          </td>
        </tr>
      </table>
    `;

    return renderBrandCardEmail({
      title: `${companyName}-এ স্বাগতম!`,
      badgeText: 'Account Active',
      badgeBg: '#ecfdf5',
      badgeBorder: '#a7f3d0',
      badgeColor: '#059669',
      subtitle: 'আপনার স্টোর ও অ্যাডমিন অ্যাকাউন্ট ব্যবহারের জন্য প্রস্তুত।',
      bodyHtml,
      ctaPrimary: {
        label: 'সাইন ইন করুন',
        url: loginUrl,
      },
      storeName: companyName,
    });
  },

  getUserUpdateTemplate(user: any, newPassword?: string): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    const safeName = escapeHtml(user?.name || user?.email || 'ব্যবহারকারী');

    const bodyHtml = `
      <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
        প্রিয় <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 18px;font-size:14px;color:#334155;line-height:1.7;">
        আপনার অ্যাকাউন্টের পাসওয়ার্ড সফলভাবে আপডেট করা হয়েছে।
      </p>
      ${
        newPassword
          ? `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
              <tr>
                <td style="font-size:13px;color:#475569;">
                  <strong>নতুন পাসওয়ার্ড:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">${escapeHtml(newPassword)}</span>
                </td>
              </tr>
            </table>`
          : ''
      }
    `;

    return renderBrandCardEmail({
      title: 'পাসওয়ার্ড আপডেট হয়েছে',
      badgeText: 'Security Update',
      badgeBg: '#ecfdf5',
      badgeBorder: '#a7f3d0',
      badgeColor: '#059669',
      subtitle: 'আপনার অ্যাকাউন্ট সংক্রান্ত সাম্প্রতিক নিরাপত্তা আপডেট।',
      bodyHtml,
      ctaPrimary: {
        label: 'ড্যাশবোর্ডে লগইন করুন',
        url: `${getSiteUrl()}/admin/login`,
      },
      storeName: companyName,
    });
  },

  getPasswordResetTemplate(user: any, resetLink: string): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    const safeName = escapeHtml(user?.name || user?.email || 'ব্যবহারকারী');

    const bodyHtml = `
      <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
        প্রিয় <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
        আপনার অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার জন্য নিচের বাটনে ক্লিক করুন। নিরাপত্তার স্বার্থে এই লিংকটি <strong>১ ঘণ্টা</strong> পর মেয়াদোত্তীর্ণ হবে।
      </p>
      <p style="margin:0;font-size:13px;color:#64748b;line-height:1.6;background-color:#fef2f2;border-left:4px solid #C8102E;padding:12px 16px;border-radius:8px;">
        আপনি যদি এই অনুরোধ না করে থাকেন, তবে অনুগ্রহ করে এই ইমেইলটি এড়িয়ে যান।
      </p>
    `;

    return renderBrandCardEmail({
      title: 'পাসওয়ার্ড রিসেট অনুরোধ',
      badgeText: 'Account Security',
      badgeBg: '#f0f4fa',
      badgeBorder: '#bdd0eb',
      badgeColor: '#0F2C59',
      subtitle: 'নতুন পাসওয়ার্ড সেট করতে নিচের বাটন ব্যবহার করুন।',
      bodyHtml,
      ctaPrimary: {
        label: 'পাসওয়ার্ড রিসেট করুন',
        url: resetLink,
      },
      storeName: companyName,
    });
  },

  getInvoicePaidStoreReadyTemplate(
    user: any,
    tempPassword: string,
    subdomainUrl: string,
  ): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    const safeName = escapeHtml(user?.name || user?.email || 'ব্যবহারকারী');

    const bodyHtml = `
      <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
        প্রিয় <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
        আপনার পেমেন্ট সফলভাবে যাচাই করা হয়েছে এবং আপনার স্টোর এখন সম্পূর্ণ লাইভ!
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;">
        <tr>
          <td style="font-size:13px;color:#475569;line-height:1.8;">
            <div><strong>স্টোর URL:</strong> <a href="${subdomainUrl}" style="color:#0F2C59;font-weight:700;">${escapeHtml(subdomainUrl)}</a></div>
            <div><strong>ইমেইল:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">${escapeHtml(user?.email || '')}</span></div>
            <div><strong>টেম্পোরারি পাসওয়ার্ড:</strong> <span style="font-family:'Courier New',Courier,monospace;color:#C8102E;font-weight:700;">${escapeHtml(tempPassword)}</span></div>
          </td>
        </tr>
      </table>
    `;

    return renderBrandCardEmail({
      title: 'আপনার স্টোর এখন লাইভ!',
      badgeText: 'Store Ready ✓',
      badgeBg: '#ecfdf5',
      badgeBorder: '#a7f3d0',
      badgeColor: '#059669',
      subtitle: `${companyName} — পেমেন্ট ভেরিফিকেশন সম্পন্ন হয়েছে।`,
      bodyHtml,
      ctaPrimary: {
        label: 'স্টোর ভিজিট করুন',
        url: subdomainUrl,
        bg: 'linear-gradient(135deg,#059669 0%,#0d9488 100%)',
      },
      storeName: companyName,
    });
  },
};
