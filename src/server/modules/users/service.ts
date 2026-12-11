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

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  division?: string;
  district?: string;
  upazila?: string;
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

  const repo = await getRepo(User);
  const user = await repo.findOne({
    where: { email, companyId },
  });

  if (!user) {
    return {
      success: true,
      message: 'If the email exists, a password reset link has been sent.',
    };
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  const resetTokenExpiry = new Date();
  resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 1);

  user.resetPasswordToken = resetTokenHash;
  user.resetPasswordExpires = resetTokenExpiry;
  await repo.save(user);

  const frontendUrl =
    process.env.STOREFRONT_URL ||
    process.env.FRONTEND_URL ||
    'http://localhost:3000';
  const resetLink = `${frontendUrl}/reset-password?id=${user.id}&token=${resetToken}&type=customer`;

  try {
    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #f9fafb; padding: 24px;">
        <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 24px 24px 20px; box-shadow: 0 10px 30px rgba(15,23,42,0.12);">
          <div style="font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #111111; font-weight: 600; margin-bottom: 6px;">
            Password reset
          </div>
          <h1 style="margin: 0 0 12px; font-size: 20px; line-height: 1.3; color: #0f172a;">
            Hi ${user.name || user.email},
          </h1>
          <p style="margin: 0 0 8px; font-size: 14px; color: #4b5563;">
            We received a request to reset the password for your account.
          </p>
          <p style="margin: 0 0 16px; font-size: 13px; color: #6b7280;">
            If you made this request, please click the button below to set a new password.
            This link will expire in 1 hour.
          </p>
          <div style="margin: 18px 0 20px; text-align: center;">
            <a href="${resetLink}" style="display: inline-block; padding: 10px 20px; border-radius: 999px; background: linear-gradient(90deg,#ffffff,#111111); color: #000000; font-size: 14px; font-weight: 600; text-decoration: none;">
              Reset your password
            </a>
          </div>
          <p style="margin: 0 0 16px; font-size: 12px; color: #9ca3af;">
            If you did not request a password reset, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;

    await sendMail({
      to: user.email,
      subject: 'Password Reset Request',
      html,
    });

    return {
      success: true,
      message: 'Password reset link has been sent to your email.',
    };
  } catch (error) {
    console.error('Failed to send customer password reset email:', error);
    throw BadRequest(
      'Failed to send password reset email. Please try again later.',
    );
  }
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
