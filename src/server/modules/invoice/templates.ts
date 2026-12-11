export const generatePaymentConfirmationEmail = (
  customerName: string,
  invoiceNumber: string,
  totalAmount: number,
  paidAmount: number,
  bankName: string,
  paymentDate: string,
  companyName: string,
) => {
  const totalAmountNum = Number(totalAmount);
  const paidAmountNum = Number(paidAmount);
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Payment Confirmation - ${companyName}</title></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#ffffff;color:#212121;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid #dddddd;">
        <tr><td style="background:#f97316;padding:22px 26px;color:#ffffff;">
          <h1 style="margin:0;font-size:22px;">PAYMENT CONFIRMED ✓</h1>
        </td></tr>
        <tr><td style="padding:24px 26px;">
          <p>Dear <strong>${customerName}</strong>, your payment for invoice <strong>${invoiceNumber}</strong> has been verified.</p>
          <p>Method: Bank Transfer (${bankName})<br/>Paid: ${paidAmountNum.toFixed(2)} BDT / Total: ${totalAmountNum.toFixed(2)} BDT<br/>Date: ${paymentDate}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

export const generatePaymentRejectionEmail = (
  customerName: string,
  invoiceNumber: string,
  bankName: string,
  amount: number,
  reason?: string,
  companyName?: string,
) => {
  const amountNum = Number(amount);
  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Payment Update - ${companyName || ''}</title></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#ffffff;color:#212121;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid #dddddd;">
        <tr><td style="background:#f97316;padding:22px 26px;color:#ffffff;">
          <h1 style="margin:0;font-size:22px;">PAYMENT UPDATE REQUIRED</h1>
        </td></tr>
        <tr><td style="padding:24px 26px;">
          <p>Dear <strong>${customerName}</strong>, we could not verify your payment for invoice <strong>${invoiceNumber}</strong>.</p>
          <p>Bank: ${bankName}<br/>Amount: ${amountNum.toFixed(2)} BDT</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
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
) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>New Invoice Created - ${companyName}</title></head>
<body style="font-family:sans-serif;">
  <h2>${companyName} - New Invoice</h2>
  <p>Invoice: <strong>${invoiceNumber}</strong> | TXN: ${transactionId}</p>
  <p>Amount: ${Number(totalAmount).toFixed(2)} BDT (${amountType}) | Date: ${createdDate}</p>
  <p>Customer: ${customerName} (${customerEmail})</p>
</body>
</html>`;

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
) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Bank Payment Submitted - ${companyName}</title></head>
<body style="font-family:sans-serif;">
  <h2>${companyName} - Bank Payment Verification</h2>
  <p>Invoice: <strong>${invoiceNumber}</strong> | TXN: ${transactionId}</p>
  <p>Bank: ${bankName} (****${accLastDigit}) | Amount: ${Number(paymentAmount).toFixed(2)} BDT / ${Number(totalAmount).toFixed(2)} BDT</p>
  <p>Customer: ${customerName} (${customerEmail}) | Submitted: ${submittedDate}</p>
</body>
</html>`;
