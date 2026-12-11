import path from 'path';
import fs from 'fs';

export const getSiteUrl = (): string => {
  const envUrl =
    process.env.STOREFRONT_URL ||
    process.env.FRONTEND_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL;
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl.replace(/\/$/, '');
  }
  return 'https://shop.shikkhanova.com';
};

export const BRAND_NAME = 'Shikkha Nova Shop';
export const BRAND_NAME_BN = 'শিক্ষানোভা শপ (Shikkha Nova Shop)';
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_EMAIL ||
  process.env.ADMIN_EMAIL ||
  process.env.SMTP_USER ||
  'shikkhanova@gmail.com';
export const SUPPORT_PHONE = process.env.NEXT_PUBLIC_PHONE || '01712592519';

export interface EmailAttachment {
  filename: string;
  path: string;
  cid: string;
  contentDisposition: 'inline';
}

function resolveLogoFilePath(): string | null {
  try {
    const candidates = [
      path.join(process.cwd(), 'public', 'images', 'logo.png'),
      path.join(process.cwd(), 'public', 'logo.png'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  } catch {
    // ignore fs errors
  }
  return null;
}

export function getBrandEmailAttachments(): EmailAttachment[] {
  const logoPath = resolveLogoFilePath();
  if (!logoPath) return [];
  return [
    {
      filename: 'logo.png',
      path: logoPath,
      cid: 'shikkha_shop_logo',
      contentDisposition: 'inline',
    },
  ];
}

export function getBrandImageUrls(useCid = true) {
  const siteUrl = getSiteUrl();
  const hasLogoFile = Boolean(resolveLogoFilePath());
  return {
    logoSrc:
      useCid && hasLogoFile
        ? 'cid:shikkha_shop_logo'
        : `${siteUrl}/images/logo.png`,
    siteUrl,
  };
}

export function escapeHtml(value: unknown = ''): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Universal White-Background Brand Shell matching Shikkha Nova's official email design:
 * - #f8fafc outer background, 620px white rounded-24px card
 * - 6px top accent bar: #051e36 -> #0F2C59 -> #C8102E
 * - Centered logo, pill badge, #0A1E3C title, subtitle
 * - Clean #f8fafc footer with small logo, copyright, shop.shikkhanova.com, and support email
 */
export function renderBrandCardEmail({
  title = 'শিক্ষানোভা শপ আপডেট',
  badgeText = 'Official Notification',
  badgeBg = '#f0f4fa',
  badgeBorder = '#bdd0eb',
  badgeColor = '#0F2C59',
  subtitle = '',
  bodyHtml = '',
  ctaPrimary = null,
  ctaSecondary = null,
  storeName = BRAND_NAME_BN,
  useCid = true,
}: {
  title?: string;
  badgeText?: string;
  badgeBg?: string;
  badgeBorder?: string;
  badgeColor?: string;
  subtitle?: string;
  bodyHtml?: string;
  ctaPrimary?: { label: string; url: string; bg?: string } | null;
  ctaSecondary?: { label: string; url: string } | null;
  storeName?: string;
  useCid?: boolean;
}) {
  const { logoSrc, siteUrl } = getBrandImageUrls(useCid);
  const year = new Date().getFullYear();
  const safeStore = escapeHtml(storeName || BRAND_NAME_BN);

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(title)} — ${BRAND_NAME}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;padding:36px 14px;">
    <tr>
      <td align="center">
        <table width="620" cellpadding="0" cellspacing="0" role="presentation" style="max-width:620px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:24px;overflow:hidden;box-shadow:0 16px 40px rgba(10,30,60,0.08);">

          <!-- Top Shikkha Nova Brand Accent Bar -->
          <tr>
            <td style="height:6px;background:linear-gradient(90deg,#051e36 0%,#0F2C59 52%,#C8102E 100%);"></td>
          </tr>

          <!-- White Header with logo.png -->
          <tr>
            <td align="center" style="background-color:#ffffff;padding:34px 36px 24px;border-bottom:1px solid #f1f5f9;">
              <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto 18px;">
                <tr>
                  <td align="center" valign="middle">
                    <img
                      src="${logoSrc}"
                      height="42"
                      alt="${BRAND_NAME}"
                      style="display:block;height:42px;width:auto;max-width:230px;object-fit:contain;border:0;"
                    />
                  </td>
                </tr>
              </table>

              <div style="display:inline-block;background-color:${badgeBg};border:1px solid ${badgeBorder};border-radius:999px;padding:6px 16px;margin-bottom:12px;">
                <span style="font-size:11px;font-weight:800;color:${badgeColor};letter-spacing:1.6px;text-transform:uppercase;">
                  ${escapeHtml(badgeText)}
                </span>
              </div>

              <h1 style="margin:0 0 8px;font-size:24px;font-weight:800;color:#0A1E3C;letter-spacing:-0.3px;line-height:1.3;">
                ${escapeHtml(title)}
              </h1>
              ${
                subtitle
                  ? `<p style="margin:0;font-size:14px;color:#64748b;max-width:480px;line-height:1.6;">${escapeHtml(subtitle)}</p>`
                  : ''
              }
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="background-color:#ffffff;padding:30px 36px 26px;">
              ${bodyHtml}

              ${
                ctaPrimary || ctaSecondary
                  ? `<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-top:24px;">
                      <tr>
                        <td align="center">
                          ${
                            ctaPrimary
                              ? `<a href="${ctaPrimary.url}" target="_blank" style="display:inline-block;background:${
                                  ctaPrimary.bg ||
                                  'linear-gradient(135deg,#051e36 0%,#0F2C59 100%)'
                                };color:#ffffff;font-size:13.5px;font-weight:800;text-decoration:none;padding:13px 26px;border-radius:12px;margin:4px 6px;box-shadow:0 8px 20px rgba(15,44,89,0.22);">
                                  ${escapeHtml(ctaPrimary.label)}
                                </a>`
                              : ''
                          }
                          ${
                            ctaSecondary
                              ? `<a href="${ctaSecondary.url}" target="_blank" style="display:inline-block;background-color:#f8fafc;color:#0A1E3C;border:1px solid #cbd5e1;font-size:13.5px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:12px;margin:4px 6px;">
                                  ${escapeHtml(ctaSecondary.label)}
                                </a>`
                              : ''
                          }
                        </td>
                      </tr>
                    </table>`
                  : ''
              }
            </td>
          </tr>

          <!-- Clean White Footer with logo.png -->
          <tr>
            <td align="center" style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:24px 32px;">
              <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto 10px;">
                <tr>
                  <td align="center" valign="middle">
                    <img
                      src="${logoSrc}"
                      height="24"
                      alt="${BRAND_NAME}"
                      style="display:block;height:24px;width:auto;object-fit:contain;border:0;"
                    />
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 4px;font-size:12px;color:#475569;font-weight:600;">
                © ${year} ${safeStore}. সর্বস্বত্ব সংরক্ষিত।
              </p>
              <p style="margin:0;font-size:11.5px;color:#64748b;">
                <a href="${siteUrl}" style="color:#0F2C59;text-decoration:none;font-weight:700;">shop.shikkhanova.com</a> • <a href="mailto:${SUPPORT_EMAIL}" style="color:#C8102E;text-decoration:none;font-weight:600;">${SUPPORT_EMAIL}</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
