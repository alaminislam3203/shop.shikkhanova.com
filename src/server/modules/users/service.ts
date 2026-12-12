import crypto from 'crypto';
import { QueryFailedError } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import {
  Notification,
  NotificationChannel,
  NotificationType,
  Order,
  User,
} from '@/server/entities';
import { signJwt } from '@/server/auth/jwt';
import { BadRequest, InternalError, NotFound } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import {
  escapeHtml,
  getSiteUrl,
  renderBrandCardEmail,
  renderOtpSecurityEmail,
} from '@/server/mailer/brandLayout';

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  division?: string;
  district?: string;
  upazila?: string;
  thana?: string;
  postcode?: string;
  dhakaArea?: string;
  address?: string;
  password?: string;
  avatar?: string;
  role?: 'customer' | 'admin';
  isActive?: boolean;
}

export type UpdateUserInput = Partial<CreateUserInput>;

export interface UserFilters {
  isBanned?: boolean;
  isActive?: boolean;
  successfulOrders?: 'has' | 'none';
  cancelledOrders?: 'has' | 'none';
}

function hashUserPassword(password: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

async function saveNewCustomerNotification(
  companyId: string,
  customerName: string,
  customerEmail?: string,
) {
  try {
    const notifRepo = await getRepo(Notification);
    const notification = notifRepo.create({
      companyId,
      type: NotificationType.NEW_CUSTOMER,
      channel: NotificationChannel.EMAIL,
      recipient: 'store',
      subject: 'New Customer Registered',
      message: `New customer ${customerName}${customerEmail ? ` (${customerEmail})` : ''} has registered.`,
      status: 'sent',
    });
    await notifRepo.save(notification);
  } catch (e) {
    console.error('Failed to save new customer notification:', e);
  }
}

async function saveCustomerUpdatedNotification(
  companyId: string,
  customerName: string,
  customerId: number,
) {
  try {
    const notifRepo = await getRepo(Notification);
    const notification = notifRepo.create({
      companyId,
      type: NotificationType.CUSTOMER_UPDATED,
      channel: NotificationChannel.EMAIL,
      recipient: 'store',
      subject: 'Customer Profile Updated',
      message: `Customer ${customerName} (ID: ${customerId}) has updated their profile.`,
      status: 'sent',
      metadata: { customerId },
    });
    await notifRepo.save(notification);
  } catch (e) {
    console.error('Failed to save customer updated notification:', e);
  }
}

export async function createUser(
  createUserDto: CreateUserInput,
  companyId: string,
): Promise<User> {
  try {
    if (!companyId) {
      throw BadRequest('CompanyId is required');
    }

    const repo = await getRepo(User);
    const existing = await repo.findOne({
      where: { email: createUserDto.email, companyId },
    });
    if (existing) throw BadRequest('Email already exists');

    const userData: Partial<User> = {
      name: createUserDto.name,
      email: createUserDto.email,
      phone: createUserDto.phone,
      division: createUserDto.division,
      district: createUserDto.district,
      upazila: createUserDto.upazila,
      postcode: createUserDto.postcode,
      dhakaArea: createUserDto.dhakaArea,
      address: createUserDto.address,
      avatar: createUserDto.avatar,
      role: createUserDto.role ?? 'customer',
      isActive: createUserDto.isActive ?? true,
      companyId,
    };

    if (createUserDto.password) {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashUserPassword(createUserDto.password, salt);
      userData.passwordSalt = salt;
      userData.passwordHash = hash;
    }

    const user = repo.create(userData);
    const saved = await repo.save(user);

    if (saved.role === 'customer') {
      await saveNewCustomerNotification(
        companyId,
        saved.name ?? 'Unknown',
        saved.email ?? undefined,
      );
    }

    return saved;
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'statusCode' in error &&
      (error as any).statusCode === 400
    ) {
      throw error;
    }

    if (error instanceof QueryFailedError) {
      const pgError = error as any;
      const errorCode = pgError.code;
      const message = pgError.detail || pgError.message || '';

      if (
        errorCode === '23505' ||
        String(message).toLowerCase().includes('unique') ||
        String(message).toLowerCase().includes('duplicate')
      ) {
        throw BadRequest('Email already exists');
      }
    }

    console.error('Error creating user:', error);
    throw InternalError(
      `Failed to register user: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export async function findAllUsers(
  companyId: string,
  filters?: UserFilters,
): Promise<User[]> {
  const repo = await getRepo(User);
  const qb = repo
    .createQueryBuilder('user')
    .where('user.companyId = :companyId', { companyId })
    .orderBy('user.id', 'DESC');

  if (filters?.isBanned !== undefined) {
    qb.andWhere('user.isBanned = :isBanned', { isBanned: filters.isBanned });
  }
  if (filters?.isActive !== undefined) {
    qb.andWhere('user.isActive = :isActive', { isActive: filters.isActive });
  }
  if (filters?.successfulOrders === 'has') {
    qb.andWhere('user.successfulOrdersCount > 0');
  } else if (filters?.successfulOrders === 'none') {
    qb.andWhere('user.successfulOrdersCount = 0');
  }
  if (filters?.cancelledOrders === 'has') {
    qb.andWhere('user.cancelledOrdersCount > 0');
  } else if (filters?.cancelledOrders === 'none') {
    qb.andWhere('user.cancelledOrdersCount = 0');
  }

  return qb.getMany();
}

export async function findOneUser(id: number, companyId: string): Promise<User> {
  const repo = await getRepo(User);
  const user = await repo.findOne({ where: { id, companyId } });
  if (!user) throw NotFound('User not found');
  return user;
}

export async function updateUser(
  id: number,
  updateUserDto: UpdateUserInput,
  companyId: string,
): Promise<User> {
  const repo = await getRepo(User);
  const user = await findOneUser(id, companyId);
  const dto: UpdateUserInput = updateUserDto ?? {};

  if (dto.email && dto.email !== user.email) {
    const exists = await repo.findOne({
      where: { email: dto.email, companyId },
    });
    if (exists) throw BadRequest('Email already exists');
  }

  if (dto.name !== undefined) user.name = dto.name;
  if (dto.email !== undefined) user.email = dto.email;
  if (dto.phone !== undefined) user.phone = dto.phone;
  if (dto.address !== undefined) user.address = dto.address;
  if (dto.division !== undefined) user.division = dto.division;
  if (dto.district !== undefined) user.district = dto.district;
  if (dto.upazila !== undefined) user.upazila = dto.upazila;
  if (dto.thana !== undefined) user.thana = dto.thana;
  if (dto.postcode !== undefined) user.postcode = dto.postcode;
  if (dto.dhakaArea !== undefined) user.dhakaArea = dto.dhakaArea;
  if (dto.avatar !== undefined) user.avatar = dto.avatar;
  if (dto.role !== undefined) user.role = dto.role;
  if (dto.isActive !== undefined) user.isActive = dto.isActive;

  const saved = await repo.save(user);

  if (saved.role === 'customer') {
    await saveCustomerUpdatedNotification(
      companyId,
      saved.name ?? 'Unknown',
      saved.id,
    );
  }

  return saved;
}

export async function banUser(
  id: number,
  companyId: string,
  reason?: string,
): Promise<User> {
  const repo = await getRepo(User);
  const user = await findOneUser(id, companyId);
  if (user.isBanned) throw BadRequest('User already banned');

  user.isBanned = true;
  user.bannedAt = new Date();
  user.banReason = reason ?? null;

  return repo.save(user);
}

export async function unbanUser(id: number, companyId: string): Promise<User> {
  const repo = await getRepo(User);
  const user = await findOneUser(id, companyId);
  if (!user.isBanned) throw BadRequest('User is not banned');

  user.isBanned = false;
  user.bannedAt = null;
  user.banReason = null;

  return repo.save(user);
}

export async function removeUser(id: number, companyId: string): Promise<void> {
  const repo = await getRepo(User);
  await findOneUser(id, companyId);
  const result = await repo.softDelete(id);
  if (!result.affected) throw NotFound('User not found');
}

export async function findUserByEmail(
  email: string,
  companyId: string,
): Promise<User> {
  const repo = await getRepo(User);
  const user = await repo.findOne({ where: { email, companyId } });
  if (!user) throw NotFound('User not found');
  return user;
}

export async function findUsersByName(
  name: string,
  companyId: string,
): Promise<User[]> {
  const repo = await getRepo(User);
  return repo.find({ where: { name, companyId } });
}

export async function findUserByPhone(
  phone: string,
  companyId: string,
): Promise<User> {
  const repo = await getRepo(User);
  const user = await repo.findOne({ where: { phone, companyId } });
  if (!user) throw NotFound('User not found');
  return user;
}

export async function findCustomers(
  companyId: string,
  filter?: { ids?: number[]; includeInactive?: boolean },
): Promise<User[]> {
  const repo = await getRepo(User);
  const qb = repo
    .createQueryBuilder('user')
    .where('user.role = :role', { role: 'customer' })
    .andWhere('user.companyId = :companyId', { companyId });

  if (!filter?.includeInactive) {
    qb.andWhere('user.isActive = :active', { active: true });
  }

  if (filter?.ids?.length) {
    const ids = Array.from(new Set(filter.ids));
    qb.andWhere('user.id IN (:...ids)', { ids });
  }

  return qb.orderBy('user.id', 'DESC').getMany();
}

export async function loginUser(
  email: string,
  password: string,
  companyId: string,
) {
  const repo = await getRepo(User);
  const user = await repo.findOne({
    where: { email, companyId },
  });
  if (!user) throw NotFound('Invalid credentials');

  if (!user.passwordHash || !user.passwordSalt) {
    throw BadRequest('Password not set for this user');
  }

  const hash = hashUserPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) {
    throw NotFound('Invalid credentials');
  }

  if (!user.isActive) throw BadRequest('User account is inactive');
  if (user.isBanned) throw BadRequest('User account is banned');

  const payload = {
    sub: user.id,
    userId: user.id,
    email: user.email,
    name: user.name,
    companyId: user.companyId,
    role: user.role,
  };

  const accessToken = signJwt(payload);

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user as any;
  return { accessToken, user: safe };
}

export async function loginOrCreateGoogleUser(input: {
  email: string;
  name?: string;
  avatar?: string;
  companyId: string;
}) {
  const email = input.email.trim().toLowerCase();
  const companyId = (input.companyId || '').trim();
  if (!email) throw BadRequest('Email is required');
  if (!companyId) throw BadRequest('CompanyId is required');

  const repo = await getRepo(User);
  let user = await repo
    .createQueryBuilder('user')
    .where('LOWER(user.email) = :email', { email })
    .andWhere('user.companyId = :companyId', { companyId })
    .getOne();

  if (user) {
    if (!user.isActive || user.isBanned) {
      throw BadRequest('AccountSuspended');
    }

    let changed = false;
    if (!user.name && input.name) {
      user.name = input.name.trim();
      changed = true;
    }
    if (!user.avatar && input.avatar) {
      user.avatar = input.avatar;
      changed = true;
    }
    if (changed) {
      user = await repo.save(user);
    }
  } else {
    const salt = crypto.randomBytes(16).toString('hex');
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const hash = hashUserPassword(randomPassword, salt);

    const created = repo.create({
      name: input.name?.trim() || email.split('@')[0],
      email,
      avatar: input.avatar,
      role: 'customer',
      isActive: true,
      companyId,
      passwordSalt: salt,
      passwordHash: hash,
    });
    user = await repo.save(created);
    await saveNewCustomerNotification(
      companyId,
      user.name ?? 'Unknown',
      user.email ?? undefined,
    );
  }

  const payload = {
    sub: user.id,
    userId: user.id,
    email: user.email,
    name: user.name,
    companyId: user.companyId,
    role: user.role,
  };

  const accessToken = signJwt(payload);
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user as any;
  return { accessToken, user: safe };
}

export async function requestPasswordReset(email: string, companyId: string) {
  if (!companyId) {
    throw BadRequest('CompanyId is required');
  }
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw BadRequest('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা প্রদান করুন।');
  }

  const repo = await getRepo(User);
  const user = await repo
    .createQueryBuilder('user')
    .where('LOWER(user.email) = LOWER(:email)', { email: cleanEmail })
    .andWhere('user.companyId = :companyId', { companyId })
    .getOne();

  if (!user) {
    throw NotFound('এই ইমেইল ঠিকানায় কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।');
  }

  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex');

  const resetTokenExpiry = new Date(Date.now() + 2 * 60 * 1000);

  user.resetPasswordToken = otpHash;
  user.resetPasswordExpires = resetTokenExpiry;
  await repo.save(user);

  const recipientName = user.name || user.email;

  try {
    const html = renderOtpSecurityEmail({
      title: 'পাসওয়ার্ড রিসেট ভেরিফিকেশন',
      badgeText: 'Account Recovery',
      recipientName,
      introText:
        'আপনার শিক্ষানোভা শপ অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার অনুরোধ পাওয়া গেছে। পাসওয়ার্ড পরিবর্তন সম্পন্ন করতে নিচের ৬ ডিজিটের ভেরিফিকেশন কোডটি ব্যবহার করুন:',
      code: otpCode,
      expiryMinutes: 2,
      footerWarning:
        'আপনি যদি পাসওয়ার্ড রিসেটের অনুরোধ না করে থাকেন, তবে অনুগ্রহ করে এই ইমেইলটি এড়িয়ে যান। আপনার পাসওয়ার্ড অপরিবর্তিত থাকবে এবং অ্যাকাউন্ট নিরাপদ আছে।',
    });

    const sent = await sendMail({
      to: user.email,
      subject: `${otpCode} হলো আপনার শিক্ষানোভা শপ পাসওয়ার্ড রিসেট ভেরিফিকেশন কোড`,
      text: `প্রিয় ${recipientName},\n\nআপনার পাসওয়ার্ড রিসেট কোড: ${otpCode}\n\nএই কোডটি ২ মিনিট পর মেয়াদোত্তীর্ণ হবে।`,
      html,
    });

    if (!sent) {
      throw BadRequest(
        'ইমেইল সার্ভিস কনফিগার করা নেই অথবা কোড পাঠানো যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
      );
    }

    return {
      success: true,
      message: 'আপনার ইমেইলে ৬ ডিজিটের ভেরিফিকেশন কোড (OTP) পাঠানো হয়েছে।',
    };
  } catch (error) {
    console.error('Failed to send customer password reset OTP email:', error);
    throw BadRequest(
      'ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
    );
  }
}

export async function verifyResetOtp(
  email: string,
  code: string,
  companyId: string,
) {
  if (!companyId) {
    throw BadRequest('CompanyId is required');
  }
  const cleanEmail = email?.trim().toLowerCase();
  const cleanCode = code?.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw BadRequest('সঠিক ইমেইল ঠিকানা প্রদান করুন।');
  }
  if (!cleanCode || cleanCode.length !== 6) {
    throw BadRequest('৬ ডিজিটের সঠিক ভেরিফিকেশন কোডটি প্রদান করুন।');
  }

  const otpHash = crypto.createHash('sha256').update(cleanCode).digest('hex');
  const repo = await getRepo(User);
  const user = await repo
    .createQueryBuilder('user')
    .where('LOWER(user.email) = LOWER(:email)', { email: cleanEmail })
    .andWhere('user.companyId = :companyId', { companyId })
    .andWhere('user.resetPasswordToken = :token', { token: otpHash })
    .getOne();

  if (
    !user ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < new Date()
  ) {
    throw BadRequest(
      'কোডটি সঠিক নয় অথবা মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন কোড নিয়ে আবার চেষ্টা করুন।',
    );
  }

  return {
    success: true,
    message: 'কোড সফলভাবে যাচাই হয়েছে!',
  };
}

export async function resetPasswordWithOtp(
  email: string,
  code: string,
  password: string,
  confirmPassword: string,
  companyId: string,
) {
  if (!companyId) {
    throw BadRequest('CompanyId is required');
  }
  const cleanEmail = email?.trim().toLowerCase();
  const cleanCode = code?.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw BadRequest('সঠিক ইমেইল ঠিকানা প্রদান করুন।');
  }
  if (!cleanCode || cleanCode.length !== 6) {
    throw BadRequest('৬ ডিজিটের ভেরিফিকেশন কোডটি প্রদান করুন।');
  }
  if (!password || password.length < 6) {
    throw BadRequest('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }
  if (password !== confirmPassword) {
    throw BadRequest('দুইটি পাসওয়ার্ড মেলেনি।');
  }

  const otpHash = crypto.createHash('sha256').update(cleanCode).digest('hex');
  const repo = await getRepo(User);
  const user = await repo
    .createQueryBuilder('user')
    .where('LOWER(user.email) = LOWER(:email)', { email: cleanEmail })
    .andWhere('user.companyId = :companyId', { companyId })
    .andWhere('user.resetPasswordToken = :token', { token: otpHash })
    .getOne();

  if (
    !user ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < new Date()
  ) {
    throw BadRequest(
      'কোডটি সঠিক নয় অথবা মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন কোড নিয়ে আবার চেষ্টা করুন।',
    );
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashUserPassword(password, salt);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await repo.save(user);

  const nowStr = new Date().toLocaleString('bn-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(user.name || user.email);

  sendMail({
    to: user.email,
    subject: 'আপনার শিক্ষানোভা শপ অ্যাকাউন্টের পাসওয়ার্ড সফলভাবে রিসেট হয়েছে',
    text: `প্রিয় ${user.name || user.email},\n\nআপনার শিক্ষানোভা শপ অ্যাকাউন্টের পাসওয়ার্ড সফলভাবে রিসেট করা হয়েছে।`,
    html: renderBrandCardEmail({
      title: 'পাসওয়ার্ড সফলভাবে আপডেট হয়েছে',
      badgeText: 'Security Update',
      badgeBg: '#ecfdf5',
      badgeBorder: '#a7f3d0',
      badgeColor: '#059669',
      subtitle: 'আপনার অ্যাকাউন্টের পাসওয়ার্ড সংক্রান্ত নিরাপত্তা আপডেট।',
      bodyHtml: `
        <p style="margin:0 0 12px;font-size:15.5px;color:#0f172a;">
          প্রিয় <strong>${safeName}</strong>,
        </p>
        <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.7;">
          আপনার শিক্ষানোভা শপ অ্যাকাউন্ট (<span style="font-family:'Courier New',Courier,monospace;color:#0F2C59;font-weight:700;">${escapeHtml(user.email)}</span>)-এর পাসওয়ার্ড সফলভাবে রিসেট করা হয়েছে।
        </p>
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:18px 20px;margin-bottom:18px;">
          <tr>
            <td style="font-size:13px;color:#475569;line-height:1.7;">
              <div><strong>কার্যক্রম:</strong> OTP ভেরিফিকেশনের মাধ্যমে পাসওয়ার্ড রিসেট</div>
              <div><strong>সময়:</strong> ${escapeHtml(nowStr)}</div>
              <div><strong>স্ট্যাটাস:</strong> <span style="color:#059669;font-weight:700;">সুরক্ষিত ও সম্পন্ন</span></div>
            </td>
          </tr>
        </table>
        <p style="margin:0;font-size:13px;color:#64748b;line-height:1.6;background-color:#fef2f2;border-left:4px solid #C8102E;padding:12px 16px;border-radius:8px;">
          আপনি নিজে এই পরিবর্তন না করে থাকলে অবিলম্বে আমাদের হেল্পলাইনে যোগাযোগ করুন।
        </p>
      `,
      ctaPrimary: {
        label: 'নতুন পাসওয়ার্ড দিয়ে লগইন করুন',
        url: `${siteUrl}/login`,
      },
    }),
  }).catch((err) =>
    console.warn('Password reset confirmation email warning:', err),
  );

  return {
    success: true,
    message:
      'পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করতে পারেন।',
  };
}

export async function resetPassword(
  userId: number,
  token: string,
  password: string,
  confirmPassword: string,
  companyId: string,
) {
  if (!companyId) {
    throw BadRequest('CompanyId is required');
  }

  if (password !== confirmPassword) {
    throw BadRequest('Passwords do not match');
  }

  const resetTokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const repo = await getRepo(User);
  const user = await repo.findOne({
    where: {
      id: userId,
      companyId,
      resetPasswordToken: resetTokenHash,
    },
  });

  if (!user) {
    throw BadRequest('Invalid or expired reset token');
  }

  if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
    throw BadRequest('Reset token has expired. Please request a new one.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashUserPassword(password, salt);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;

  await repo.save(user);

  return {
    success: true,
    message:
      'Password has been reset successfully. You can now login with your new password.',
  };
}

export async function initialSetPassword(params: {
  email: string;
  companyId: string;
  password: string;
  confirmPassword: string;
  orderId?: number;
}): Promise<{ success: boolean; message: string }> {
  const { email, companyId, password, confirmPassword, orderId } = params;
  if (!companyId) {
    throw BadRequest('CompanyId is required');
  }
  if (!email?.trim()) {
    throw BadRequest('Email is required');
  }
  if (password !== confirmPassword) {
    throw BadRequest('Passwords do not match');
  }

  const repo = await getRepo(User);
  const user = await repo.findOne({ where: { email, companyId } });
  if (!user) {
    throw NotFound('User not found');
  }
  if (user.passwordHash && user.passwordSalt) {
    throw BadRequest('Password already set for this account');
  }

  if (typeof orderId === 'number' && !Number.isNaN(orderId)) {
    const orderRepo = await getRepo(Order);
    const order = await orderRepo.findOne({
      where: [
        { id: orderId, companyId, customer: { id: user.id } as any },
        { id: orderId, companyId, customerEmail: email },
      ],
      relations: ['customer'],
    });
    if (!order) {
      throw BadRequest('Order validation failed for this account');
    }
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashUserPassword(password, salt);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  await repo.save(user);

  return { success: true, message: 'Password has been set successfully.' };
}
