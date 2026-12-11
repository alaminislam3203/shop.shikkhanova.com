const baseStyles = {
  wrapper:
    'margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #ffffff; color: #212121;',
  outerTable:
    'background: radial-gradient(circle at top, #f5f5f5, #000000 55%); padding: 24px 0;',
  container:
    'background-color: #ffffff; border-radius: 18px; overflow: hidden; width: 100%; border: 1px solid #dddddd;',
  header: 'padding: 22px 26px 18px; background: #f97316; color: #f5f5f5;',
  content: 'padding: 24px 26px 26px;',
  card: 'background-color: #ffffff; border-radius: 14px; border: 1px solid #444444;',
  footer:
    'background-color: #000000; padding: 14px 26px 20px; text-align: center; border-top: 1px solid #444444;',
};

export function generateOrderPlacedEmail(
  customerName: string,
  orderId: number,
  totalAmount: number,
  productList: string,
  storeName: string,
) {
  const amount = Number(totalAmount);
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Order Received</title></head>
<body style="${baseStyles.wrapper}">
  <table width="100%" cellpadding="0" cellspacing="0" style="${baseStyles.outerTable}">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" style="${baseStyles.container}">
        <tr>
          <td style="${baseStyles.header}">
            <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.14em; color: #f5f5f5; opacity: 0.9;">
              ${storeName} · Order update
            </div>
            <h1 style="margin: 6px 0 0; color: #ffffff; font-size: 22px; font-weight: 600;">ORDER RECEIVED ✓</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #fde8d8;">
              Thank you for shopping with us. Your order is now in queue.
            </p>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.content}">
            <p style="margin: 0 0 14px; font-size: 14px; color: #000000; line-height: 1.7;">
              Hi ${customerName}, we have received your order <strong>#${orderId}</strong>. You will get updates as soon as the status changes.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="${baseStyles.card} margin-bottom: 16px;">
              <tr>
                <td style="padding: 18px 20px 16px;">
                  <h2 style="margin: 0 0 10px; font-size: 15px; color: #f97316;">Order Summary</h2>
                  <table width="100%" cellpadding="8" cellspacing="0">
                    <tr>
                      <td style="font-size: 13px; color: #cccccc; padding: 6px 0;">Order ID:</td>
                      <td style="font-size: 13px; color: #cccccc; font-weight: 500; text-align: right; padding: 6px 0;">#${orderId}</td>
                    </tr>
                    <tr>
                      <td style="font-size: 13px; color: #cccccc; padding: 6px 0; vertical-align: top;">Items:</td>
                      <td style="font-size: 13px; color: #cccccc; font-weight: 500; text-align: right; padding: 6px 0;">${productList}</td>
                    </tr>
                    <tr>
                      <td style="font-size: 13px; color: #cccccc; padding: 10px 0 0; border-top: 1px solid #444444;">Total:</td>
                      <td style="font-size: 14px; color: #f97316; font-weight: 700; text-align: right; padding: 10px 0 0; border-top: 1px solid #444444;">${amount.toFixed(2)} BDT</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.footer}">
            <p style="margin: 0; font-size: 12px; color: #aaaaaa;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function generateOrderProcessingEmail(
  customerName: string,
  orderId: number,
  storeName: string,
  trackingUrl?: string,
  trackingId?: string,
) {
  const trackingCta = trackingUrl
    ? `<table cellpadding="0" cellspacing="0" style="margin-top: 16px;">
        <tr><td>
          <a href="${trackingUrl}" style="display: inline-block; padding: 10px 18px; border-radius: 999px; background: #f97316; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none;">
            Track your order${trackingId ? ` (#${trackingId})` : ''}
          </a>
        </td></tr>
      </table>`
    : '';
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Order Processing</title></head>
<body style="${baseStyles.wrapper}">
  <table width="100%" cellpadding="0" cellspacing="0" style="${baseStyles.outerTable}">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" style="${baseStyles.container}">
        <tr>
          <td style="${baseStyles.header}">
            <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.14em; color: #f5f5f5; opacity: 0.9;">${storeName} · Order update</div>
            <h1 style="margin: 6px 0 0; color: #ffffff; font-size: 22px; font-weight: 600;">ORDER BEING PROCESSED</h1>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.content}">
            <p style="margin: 0 0 14px; font-size: 14px; color: #000000; line-height: 1.7;">
              Hi ${customerName}, great news! Your order <strong>#${orderId}</strong> is now being prepared for shipment.
            </p>
            ${trackingCta}
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.footer}">
            <p style="margin: 0; font-size: 12px; color: #aaaaaa;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function generateOrderShippedEmail(
  customerName: string,
  orderId: number,
  trackingId?: string,
  provider?: string,
  storeName?: string,
) {
  const trackingInfo = trackingId
    ? `<tr>
        <td style="font-size: 13px; color: #cccccc; padding: 6px 0;">Tracking ID:</td>
        <td style="font-size: 13px; color: #cccccc; font-weight: 500; text-align: right; padding: 6px 0;">${trackingId}${provider ? ` (${provider})` : ''}</td>
      </tr>`
    : '';
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Order Shipped</title></head>
<body style="${baseStyles.wrapper}">
  <table width="100%" cellpadding="0" cellspacing="0" style="${baseStyles.outerTable}">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" style="${baseStyles.container}">
        <tr>
          <td style="${baseStyles.header}">
            <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.14em; color: #f5f5f5; opacity: 0.9;">${storeName || ''} · Order update</div>
            <h1 style="margin: 6px 0 0; color: #ffffff; font-size: 22px; font-weight: 600;">YOUR ORDER IS ON THE WAY</h1>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.content}">
            <p style="margin: 0 0 14px; font-size: 14px; color: #000000; line-height: 1.7;">
              Hi ${customerName}, your order <strong>#${orderId}</strong> has been shipped and is on its way to you.
            </p>
            <table width="100%" cellpadding="8" cellspacing="0">${trackingInfo}</table>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.footer}">
            <p style="margin: 0; font-size: 12px; color: #aaaaaa;">© ${new Date().getFullYear()} ${storeName || ''}. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function generateOrderDeliveredEmail(
  customerName: string,
  orderId: number,
  storeName: string,
) {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Order Delivered</title></head>
<body style="${baseStyles.wrapper}">
  <table width="100%" cellpadding="0" cellspacing="0" style="${baseStyles.outerTable}">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" style="${baseStyles.container}">
        <tr>
          <td style="${baseStyles.header}">
            <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.14em; color: #f5f5f5; opacity: 0.9;">${storeName} · Order update</div>
            <h1 style="margin: 6px 0 0; color: #ffffff; font-size: 22px; font-weight: 600;">ORDER DELIVERED ✓</h1>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.content}">
            <p style="margin: 0 0 14px; font-size: 14px; color: #000000; line-height: 1.7;">
              Hi ${customerName}, your order <strong>#${orderId}</strong> has been delivered successfully.
            </p>
          </td>
        </tr>
        <tr>
          <td style="${baseStyles.footer}">
            <p style="margin: 0; font-size: 12px; color: #aaaaaa;">© ${new Date().getFullYear()} ${storeName}. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
