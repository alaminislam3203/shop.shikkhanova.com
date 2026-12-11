export const EmailTemplates = {
  getWelcomeEmailTemplate(user: any, password: string): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    const loginUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Welcome to ${companyName}</title></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;border:1px solid #e2e8f0;">
    <h2 style="margin-top:0;">Welcome to ${companyName}!</h2>
    <p>Hi ${user?.name || user?.email}, your account has been created.</p>
    <p><strong>Email:</strong> ${user?.email}<br/><strong>Password:</strong> ${password}</p>
    <p><a href="${loginUrl}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;border-radius:6px;">Sign In</a></p>
  </div>
</body>
</html>`;
  },

  getUserUpdateTemplate(user: any, newPassword?: string): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Account Updated - ${companyName}</title></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;border:1px solid #e2e8f0;">
    <h2 style="margin-top:0;">Password Updated</h2>
    <p>Hi ${user?.name || user?.email}, your password has been updated successfully.</p>
    ${newPassword ? `<p><strong>New Password:</strong> ${newPassword}</p>` : ''}
  </div>
</body>
</html>`;
  },

  getPasswordResetTemplate(user: any, resetLink: string): string {
    return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Password Reset Request</title></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;border:1px solid #e2e8f0;">
    <h2 style="margin-top:0;">Reset Your Password</h2>
    <p>Hi ${user?.name || user?.email}, click the button below to reset your password (expires in 1 hour):</p>
    <p><a href="${resetLink}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;border-radius:6px;">Reset Password</a></p>
  </div>
</body>
</html>`;
  },

  getInvoicePaidStoreReadyTemplate(
    user: any,
    tempPassword: string,
    subdomainUrl: string,
  ): string {
    const companyName = user?.companyName || 'Shikkha Nova Shop';
    return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Your Store is Ready - ${companyName}</title></head>
<body style="font-family:sans-serif;background:#f8fafc;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;border:1px solid #e2e8f0;">
    <h2 style="margin-top:0;">Your Store is Ready!</h2>
    <p>Hi ${user?.name || user?.email}, your payment has been verified and your store is live.</p>
    <p><strong>Store URL:</strong> <a href="${subdomainUrl}">${subdomainUrl}</a><br/>
    <strong>Email:</strong> ${user?.email}<br/>
    <strong>Temporary Password:</strong> ${tempPassword}</p>
  </div>
</body>
</html>`;
  },
};
