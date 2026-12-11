import crypto from 'crypto';
import * as dns from 'dns';
import { promisify } from 'util';
import axios from 'axios';
import { getRepo } from '@/server/db/data-source';
import {
  ActivityAction,
  ActivityEntity,
  ActivityLog,
  CustomDomainStatus,
  FeaturePermission,
  Package,
  SystemUser,
  SystemUserRole,
} from '@/server/entities';
import { signJwt, verifyJwt } from '@/server/auth/jwt';
import { BadRequest, NotFound } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import { EmailTemplates } from './templates';

const resolveTxt = promisify(dns.resolveTxt);
export const TXT_VERIFICATION_PREFIX = '_innowavecart-verify';

function hashSysPassword(password: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

export async function generateNextCompanyId(): Promise<string> {
  const repo = await getRepo(SystemUser);
  const lastUser = await repo
    .createQueryBuilder('user')
    .where('user.companyId IS NOT NULL')
    .andWhere('user.companyId LIKE :pattern', { pattern: 'COMP-%' })
    .orderBy('user.id', 'DESC')
    .getOne();

  let nextNumber = 1;
  if (lastUser?.companyId) {
    const match = lastUser.companyId.match(/COMP-(\d+)/);
    if (match?.[1]) nextNumber = parseInt(match[1], 10) + 1;
  }
  return `COMP-${nextNumber.toString().padStart(6, '0')}`;
}

export async function logActivity(data: {
  companyId: string;
  action: ActivityAction;
  entity: ActivityEntity;
  entityId?: number;
  entityName?: string;
  description?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  performedByUserId: number;
  targetUserId?: number;
  ipAddress?: string;
  userAgent?: string;
}) {
  const repo = await getRepo(ActivityLog);
  const log = repo.create({
    ...data,
    performedBy: { id: data.performedByUserId } as SystemUser,
    targetUser: data.targetUserId
      ? ({ id: data.targetUserId } as SystemUser)
      : undefined,
  });
  return repo.save(log);
}

export async function getActivityLogs(
  companyId: string | undefined,
  filters?: {
    performedByUserId?: number;
    targetUserId?: number;
    action?: ActivityAction;
    entity?: ActivityEntity;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  },
) {
  const repo = await getRepo(ActivityLog);
  const query = repo
    .createQueryBuilder('log')
    .leftJoinAndSelect('log.performedBy', 'performedBy')
    .leftJoinAndSelect('log.targetUser', 'targetUser')
    .orderBy('log.createdAt', 'DESC');

  if (companyId) query.where('log.companyId = :companyId', { companyId });
  if (filters?.performedByUserId) {
    query.andWhere('log.performedByUserId = :performedByUserId', {
      performedByUserId: filters.performedByUserId,
    });
  }
  if (filters?.targetUserId) {
    query.andWhere('log.targetUserId = :targetUserId', {
      targetUserId: filters.targetUserId,
    });
  }
  if (filters?.action) {
    query.andWhere('log.action = :action', { action: filters.action });
  }
  if (filters?.entity) {
    query.andWhere('log.entity = :entity', { entity: filters.entity });
  }
  if (filters?.startDate) {
    query.andWhere('log.createdAt >= :startDate', {
      startDate: filters.startDate,
    });
  }
  if (filters?.endDate) {
    query.andWhere('log.createdAt <= :endDate', { endDate: filters.endDate });
  }
  if (filters?.limit) query.limit(filters.limit);
  if (filters?.offset) query.offset(filters.offset);

  const [logs, total] = await query.getManyAndCount();
  return {
    logs,
    total,
    limit: filters?.limit || 50,
    offset: filters?.offset || 0,
  };
}

export async function getActivityLogById(
  id: number,
  companyId: string | undefined,
) {
  const repo = await getRepo(ActivityLog);
  const where: any = { id };
  if (companyId) where.companyId = companyId;
  return repo.findOne({
    where,
    relations: ['performedBy', 'targetUser'],
  });
}

export async function findOneByCompanyId(
  companyId: string,
): Promise<SystemUser | null> {
  if (!companyId) return null;
  const repo = await getRepo(SystemUser);
  return (await repo.findOne({ where: { companyId } })) ?? null;
}

export function normalizeCustomDomain(domain: string): string {
  let d = domain
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '')
    .split('/')[0];
  if (d.startsWith('www.')) d = d.slice(4);
  return d;
}

export function generateCustomDomainVerificationToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

export async function verifyTxtOwnership(
  apexDomain: string,
  expectedToken: string,
): Promise<boolean> {
  const recordName = `${TXT_VERIFICATION_PREFIX}.${apexDomain}`.toLowerCase();
  try {
    const records = await resolveTxt(recordName);
    if (!Array.isArray(records) || records.length === 0) return false;
    for (const r of records) {
      const value = Array.isArray(r) ? r.join('') : String(r);
      if (value.trim() === expectedToken.trim()) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isCloudflareConfigured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN,
  );
}

export async function addCloudflareCustomHostname(
  hostname: string,
): Promise<{ id: string; hostname: string } | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) return null;

  const hostnameNorm = hostname.toLowerCase().replace(/^www\./, '').trim();
  try {
    const { data } = await axios.post<{
      success: boolean;
      result?: { id: string; hostname: string };
    }>(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/custom_hostnames`,
      {
        hostname: hostnameNorm,
        ssl: {
          method: 'http',
          type: 'dv',
          settings: {
            min_tls_version: '1.2',
            ciphers: ['ECDHE-RSA-AES128-GCM-SHA256', 'AES128-GCM-SHA256'],
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return data.success && data.result ? data.result : null;
  } catch (err) {
    console.error('Cloudflare addCustomHostname error:', err);
    return null;
  }
}

export async function provisionSubdomainInRailway(userId: number) {
  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({ where: { id: userId } });
  if (!user?.subdomain) return;
  const mainDomain = process.env.MAIN_DOMAIN || 'console.innowavecart.app';
  console.log(`Subdomain "${user.subdomain}.${mainDomain}" ready`);
}

export async function provisionCustomDomainInRailway(userId: number) {
  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({ where: { id: userId } });
  if (!user?.customDomain) return;
  console.log(`Custom domain saved: ${user.customDomain} (userId: ${userId})`);
}

export async function sendInvoicePaidStoreReadyEmail(userId: number) {
  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({ where: { id: userId } });
  if (!user || !user.subdomain) return;

  const mainDomain = process.env.MAIN_DOMAIN || 'console.innowavecart.app';
  const subdomainUrl = `https://${user.subdomain}.${mainDomain}`;
  const tempPassword = crypto.randomBytes(8).toString('hex');
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashSysPassword(tempPassword, salt);

  user.passwordSalt = salt;
  user.passwordHash = hash;
  await repo.save(user);

  try {
    const html = EmailTemplates.getInvoicePaidStoreReadyTemplate(
      user,
      tempPassword,
      subdomainUrl,
    );
    const subjectPrefix = user.companyName ? `${user.companyName} - ` : '';
    await sendMail({
      to: user.email,
      subject: `${subjectPrefix}Your Store is Ready (Login & Subdomain)`,
      html,
    });
  } catch (error) {
    console.error('Failed to send invoice-paid store-ready email:', error);
  }
}

export async function setCustomDomainVerified(userId: number) {
  const repo = await getRepo(SystemUser);
  await repo.update({ id: userId }, {
    customDomainStatus: 'verified' as CustomDomainStatus,
    customDomainVerifiedAt: new Date(),
  } as any);
}

export async function setCustomDomainSslProvisioning(
  userId: number,
  cloudflareHostnameId: string | null,
) {
  const repo = await getRepo(SystemUser);
  await repo.update({ id: userId }, {
    customDomainStatus: 'ssl_provisioning' as CustomDomainStatus,
    ...(cloudflareHostnameId != null && { cloudflareHostnameId }),
  } as any);
}

export async function setCustomDomainActive(userId: number) {
  const repo = await getRepo(SystemUser);
  await repo.update({ id: userId }, {
    customDomainStatus: 'active' as CustomDomainStatus,
    sslProvisionedAt: new Date(),
  } as any);
}

export async function setCloudflareHostnameId(
  userId: number,
  hostnameId: string,
) {
  const repo = await getRepo(SystemUser);
  await repo.update({ id: userId }, { cloudflareHostnameId: hostnameId } as any);
}

export async function createSystemuser(
  dto: Record<string, any>,
  creatorCompanyId?: string,
  creatorRole?: SystemUserRole,
  performedByUserId?: number,
) {
  const repo = await getRepo(SystemUser);
  const packageRepo = await getRepo(Package);

  const exists = await repo.findOne({ where: { email: dto.email } });
  if (exists) throw BadRequest('Email already exists');

  let role: SystemUserRole = dto.role;
  if (!role) {
    role =
      creatorRole === SystemUserRole.SYSTEM_OWNER
        ? SystemUserRole.EMPLOYEE
        : SystemUserRole.SYSTEM_OWNER;
  }

  if (role === SystemUserRole.SUPER_ADMIN) {
    throw BadRequest('Cannot create SUPER_ADMIN role');
  }

  if (role === SystemUserRole.SYSTEM_OWNER) {
    if (
      creatorRole &&
      creatorRole !== SystemUserRole.SUPER_ADMIN &&
      (creatorRole as any) !== 'SUPER_ADMIN' &&
      creatorRole !== SystemUserRole.SYSTEM_OWNER
    ) {
      throw BadRequest(
        'Only Super Admin or System Owner can create System Owner',
      );
    }
  }

  let companyId: string;
  if (
    role === SystemUserRole.RESELLER &&
    dto.companyId &&
    typeof dto.companyId === 'string'
  ) {
    companyId = dto.companyId.trim();
  } else {
    companyId = creatorCompanyId || (await generateNextCompanyId());
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashSysPassword(dto.password, salt);

  let permissions: string[] = dto.permissions || [];
  if (role === SystemUserRole.SYSTEM_OWNER) {
    if (!permissions.includes(FeaturePermission.MANAGE_USERS)) {
      permissions = [...permissions, FeaturePermission.MANAGE_USERS];
    }
    if (!permissions.includes(FeaturePermission.STAFF)) {
      permissions = [...permissions, FeaturePermission.STAFF];
    }
  }

  if (dto.packageId) {
    const packageEntity = await packageRepo.findOne({
      where: { id: dto.packageId },
    });
    if (packageEntity?.features && Array.isArray(packageEntity.features)) {
      const mergedPermissions = [
        ...new Set([...packageEntity.features, ...permissions]),
      ];
      if (role === SystemUserRole.SYSTEM_OWNER) {
        if (!mergedPermissions.includes(FeaturePermission.MANAGE_USERS)) {
          mergedPermissions.push(FeaturePermission.MANAGE_USERS);
        }
        if (!mergedPermissions.includes(FeaturePermission.STAFF)) {
          mergedPermissions.push(FeaturePermission.STAFF);
        }
      }
      permissions = mergedPermissions;
    }
  }

  const entity = repo.create({
    name: dto.name,
    email: dto.email,
    companyName: dto.companyName,
    companyId,
    companyLogo: dto.companyLogo ?? undefined,
    phone: dto.phone ?? undefined,
    branchLocation: dto.branchLocation ?? undefined,
    primaryColor: dto.primaryColor ?? undefined,
    secondaryColor: dto.secondaryColor ?? undefined,
    passwordSalt: salt,
    passwordHash: hash,
    isActive: true,
    paymentInfo: dto.paymentInfo ?? undefined,
    packageId: dto.packageId ?? undefined,
    themeId: dto.themeId ?? undefined,
    permissions,
    role,
    resellerCommissionRate:
      dto.resellerCommissionRate != null ? dto.resellerCommissionRate : null,
  });

  await repo.save(entity);

  const createdUser = await repo.findOne({
    where: { email: dto.email },
    relations: ['package', 'theme', 'invoices'],
  });

  if (performedByUserId && createdUser) {
    try {
      await logActivity({
        companyId: createdUser.companyId,
        action: ActivityAction.CREATE,
        entity: ActivityEntity.SYSTEM_USER,
        entityId: createdUser.id,
        entityName: createdUser.name || createdUser.email,
        description: `Created system user: ${createdUser.name} (${createdUser.email})`,
        newValues: {
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
        },
        performedByUserId,
        targetUserId: createdUser.id,
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  }

  if (
    role === SystemUserRole.EMPLOYEE &&
    creatorRole === SystemUserRole.SYSTEM_OWNER &&
    createdUser
  ) {
    try {
      const html = EmailTemplates.getWelcomeEmailTemplate(
        createdUser,
        dto.password,
      );
      const subjectPrefix = createdUser.companyName
        ? `Welcome to ${createdUser.companyName} - `
        : 'Welcome - ';
      await sendMail({
        to: createdUser.email,
        subject: `${subjectPrefix}Your Account Credentials`,
        html,
      });
    } catch (e) {
      console.error('Failed to send welcome email:', e);
    }
  }

  if (role === SystemUserRole.RESELLER && createdUser) {
    try {
      const adminEmail =
        process.env.RESELLER_ADMIN_EMAIL ||
        process.env.ADMIN_EMAIL ||
        'xinzo.shop@gmail.com';
      await sendMail({
        to: adminEmail,
        subject: `${createdUser.companyName || createdUser.companyId} - New reseller account pending approval`,
        html: `<p>New reseller account: ${createdUser.name} (${createdUser.email})</p>`,
      });
    } catch (e) {
      console.error('Failed to send reseller notification:', e);
    }
  }

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = createdUser as any;
  return safe;
}

export async function findAllSystemusers(companyId?: string) {
  const repo = await getRepo(SystemUser);
  const where = companyId ? { companyId } : {};
  const list = await repo.find({
    where,
    order: { id: 'DESC' },
    relations: ['package', 'theme', 'invoices'],
  });
  return list.map(({ passwordHash: _ph, passwordSalt: _ps, ...safe }: any) => safe);
}

export async function findOneSystemuser(id: number, companyId?: string) {
  if (!id || Number.isNaN(Number(id))) throw NotFound('Invalid user ID');
  const repo = await getRepo(SystemUser);
  const where: any = { id: Number(id) };
  if (companyId) where.companyId = companyId;
  const entity = await repo.findOne({
    where,
    relations: ['package', 'theme', 'invoices'],
  });
  if (!entity) throw NotFound('System user not found');
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = entity as any;
  return safe;
}

export async function updateSystemuser(
  id: number,
  dto: Record<string, any>,
  companyId?: string,
  performedByUserId?: number,
) {
  const repo = await getRepo(SystemUser);
  const packageRepo = await getRepo(Package);
  const where: any = { id };
  if (companyId) where.companyId = companyId;
  const entity = await repo.findOne({ where });
  if (!entity) throw NotFound('System user not found');

  const previousRole = entity.role;
  const previousIsActive = entity.isActive;
  let passwordUpdated = false;
  let newPassword: string | undefined;

  if (dto.email && dto.email !== entity.email) {
    const exists = await repo.findOne({ where: { email: dto.email } });
    if (exists) throw BadRequest('Email already exists');
    entity.email = dto.email;
  }
  if (dto.name !== undefined) entity.name = dto.name;
  if (dto.companyName !== undefined) entity.companyName = dto.companyName;

  if (dto.subdomain !== undefined && dto.subdomain !== entity.subdomain) {
    throw BadRequest(
      'Subdomain is managed automatically after the first successful payment and cannot be changed manually',
    );
  }
  if (dto.subdomainEnabled !== undefined) {
    entity.subdomainEnabled = Boolean(dto.subdomainEnabled);
  }

  if (dto.customDomain !== undefined) {
    const rawDomain = dto.customDomain;
    if (rawDomain) {
      const newDomain = normalizeCustomDomain(rawDomain);
      if (
        !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(
          newDomain,
        )
      ) {
        throw BadRequest('Invalid domain format');
      }
      const existing = await repo.findOne({ where: { customDomain: newDomain } });
      if (existing && existing.id !== id) {
        throw BadRequest('This domain is already in use by another store');
      }
      entity.customDomain = newDomain;
      entity.customDomainStatus = 'pending_dns';
      entity.customDomainVerificationCode =
        generateCustomDomainVerificationToken();
      entity.customDomainVerifiedAt = null;
      entity.sslProvisionedAt = null;
      entity.cloudflareHostnameId = null;
    } else {
      entity.customDomain = null;
      entity.customDomainStatus = 'pending_dns';
      entity.customDomainVerificationCode = null;
      entity.customDomainVerifiedAt = null;
      entity.sslProvisionedAt = null;
      entity.cloudflareHostnameId = null;
    }
  }

  if (dto.companyLogo !== undefined) entity.companyLogo = dto.companyLogo;
  if (dto.phone !== undefined) entity.phone = dto.phone;
  if (dto.branchLocation !== undefined) entity.branchLocation = dto.branchLocation;
  if (dto.primaryColor !== undefined) entity.primaryColor = dto.primaryColor;
  if (dto.secondaryColor !== undefined) entity.secondaryColor = dto.secondaryColor;
  if (dto.pathaoConfig !== undefined) entity.pathaoConfig = dto.pathaoConfig;
  if (dto.steadfastConfig !== undefined) entity.steadfastConfig = dto.steadfastConfig;
  if (dto.redxConfig !== undefined) entity.redxConfig = dto.redxConfig;
  if (dto.notificationConfig !== undefined)
    entity.notificationConfig = dto.notificationConfig;

  if (dto.password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSysPassword(dto.password, salt);
    entity.passwordSalt = salt;
    entity.passwordHash = hash;
    passwordUpdated = true;
    newPassword = dto.password;
  }

  if (dto.paymentInfo !== undefined) entity.paymentInfo = dto.paymentInfo;
  if (dto.resellerCommissionRate !== undefined) {
    entity.resellerCommissionRate =
      dto.resellerCommissionRate != null ? dto.resellerCommissionRate : null;
  }

  if (dto.packageId !== undefined) {
    const newPackageId = dto.packageId;
    const currentPackageId = entity.packageId;
    if (
      newPackageId != null &&
      currentPackageId != null &&
      Number(newPackageId) !== Number(currentPackageId)
    ) {
      entity.previousPackageId = currentPackageId;
    }
    entity.packageId = newPackageId;

    if (dto.packageId) {
      const packageEntity = await packageRepo.findOne({
        where: { id: dto.packageId },
      });
      if (packageEntity?.features && Array.isArray(packageEntity.features)) {
        const packageFeatures = packageEntity.features;
        if (entity.role === SystemUserRole.SYSTEM_OWNER) {
          const mergedPermissions = [...new Set([...packageFeatures])];
          if (!mergedPermissions.includes(FeaturePermission.MANAGE_USERS)) {
            mergedPermissions.push(FeaturePermission.MANAGE_USERS);
          }
          if (!mergedPermissions.includes(FeaturePermission.STAFF)) {
            mergedPermissions.push(FeaturePermission.STAFF);
          }
          entity.permissions = mergedPermissions;
        } else {
          const existingPermissions = entity.permissions || [];
          entity.permissions = existingPermissions.filter((p) =>
            packageFeatures.includes(p as FeaturePermission),
          );
        }
      }
    } else if (dto.packageId === null) {
      entity.permissions =
        entity.role === SystemUserRole.SYSTEM_OWNER
          ? [FeaturePermission.MANAGE_USERS, FeaturePermission.STAFF]
          : [];
    }
  }

  if (dto.themeId !== undefined) entity.themeId = dto.themeId;
  if (dto.permissions !== undefined) entity.permissions = dto.permissions || [];
  if (dto.role !== undefined) {
    if (dto.role === SystemUserRole.SUPER_ADMIN) {
      throw BadRequest('Cannot change role to SUPER_ADMIN');
    }
    entity.role = dto.role;
  }
  if (dto.isActive !== undefined) entity.isActive = dto.isActive;

  const oldValues = {
    name: entity.name,
    email: entity.email,
    phone: entity.phone,
    isActive: entity.isActive,
    role: entity.role,
  };

  await repo.save(entity);
  const updatedUser = await repo.findOne({
    where: { id },
    relations: ['package', 'theme', 'invoices'],
  });

  if (passwordUpdated && newPassword && updatedUser) {
    try {
      const html = EmailTemplates.getUserUpdateTemplate(
        updatedUser,
        newPassword,
      );
      const subjectPrefix = updatedUser.companyName
        ? `${updatedUser.companyName} - `
        : '';
      await sendMail({
        to: updatedUser.email,
        subject: `${subjectPrefix}Password Updated Successfully`,
        html,
      });
    } catch (e) {
      console.error('Failed to send update email:', e);
    }
  }

  if (
    previousRole !== SystemUserRole.RESELLER &&
    updatedUser?.role === SystemUserRole.RESELLER
  ) {
    try {
      const adminEmail =
        process.env.RESELLER_ADMIN_EMAIL ||
        process.env.ADMIN_EMAIL ||
        'xinzo.shop@gmail.com';
      await sendMail({
        to: adminEmail,
        subject: `${updatedUser.companyName || updatedUser.companyId} - New reseller account pending approval`,
        html: `<p>Reseller account: ${updatedUser.name} (${updatedUser.email})</p>`,
      });
    } catch (e) {
      console.error('Failed to notify admin of reseller:', e);
    }
  }

  if (!previousIsActive && updatedUser?.isActive && updatedUser.email) {
    try {
      const loginUrl =
        process.env.RESELLER_LOGIN_URL ||
        process.env.FRONTEND_URL ||
        'http://localhost:3000';
      await sendMail({
        to: updatedUser.email,
        subject: `${updatedUser.companyName ? `${updatedUser.companyName} - ` : ''}Your account is now active`,
        html: `<p>Hi ${updatedUser.name || updatedUser.email}, your account is now active. <a href="${loginUrl}">Go to dashboard</a></p>`,
      });
    } catch (e) {
      console.error('Failed to send activation email:', e);
    }
  }

  if (performedByUserId && updatedUser) {
    try {
      await logActivity({
        companyId: updatedUser.companyId,
        action: ActivityAction.UPDATE,
        entity: ActivityEntity.SYSTEM_USER,
        entityId: updatedUser.id,
        entityName: updatedUser.name || updatedUser.email,
        description: `Updated system user: ${updatedUser.name} (${updatedUser.email})`,
        oldValues,
        newValues: {
          name: updatedUser.name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          isActive: updatedUser.isActive,
          role: updatedUser.role,
          ...(passwordUpdated ? { passwordChanged: true } : {}),
        },
        performedByUserId,
        targetUserId: updatedUser.id,
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  }

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = updatedUser as any;
  return safe;
}

export async function revertToPreviousPackage(
  id: number,
  companyId?: string,
  performedByUserId?: number,
) {
  const repo = await getRepo(SystemUser);
  const packageRepo = await getRepo(Package);
  const where: any = { id };
  if (companyId) where.companyId = companyId;
  const entity = await repo.findOne({ where });
  if (!entity) throw NotFound('System user not found');

  const previousId = entity.previousPackageId;
  if (previousId == null) throw BadRequest('No previous package to revert to');

  const currentPackageId = entity.packageId;
  entity.packageId = previousId;
  entity.previousPackageId = null;

  const packageEntity = await packageRepo.findOne({ where: { id: previousId } });
  if (packageEntity?.features && Array.isArray(packageEntity.features)) {
    const packageFeatures = packageEntity.features;
    if (entity.role === SystemUserRole.SYSTEM_OWNER) {
      const merged = [...new Set([...packageFeatures])];
      if (!merged.includes(FeaturePermission.MANAGE_USERS)) {
        merged.push(FeaturePermission.MANAGE_USERS);
      }
      if (!merged.includes(FeaturePermission.STAFF)) {
        merged.push(FeaturePermission.STAFF);
      }
      entity.permissions = merged;
    } else {
      entity.permissions = (entity.permissions || []).filter((p) =>
        packageFeatures.includes(p as FeaturePermission),
      );
    }
  }

  await repo.save(entity);
  const updatedUser = await repo.findOne({
    where: { id },
    relations: ['package', 'theme', 'invoices'],
  });

  if (performedByUserId && updatedUser) {
    try {
      await logActivity({
        companyId: updatedUser.companyId,
        action: ActivityAction.UPDATE,
        entity: ActivityEntity.SYSTEM_USER,
        entityId: updatedUser.id,
        entityName: updatedUser.name || updatedUser.email,
        description: 'Reverted package to previous (fallback)',
        oldValues: { packageId: currentPackageId },
        newValues: { packageId: previousId },
        performedByUserId,
        targetUserId: updatedUser.id,
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  }

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = updatedUser as any;
  return safe;
}

export async function removeSystemuser(
  id: number,
  companyId?: string,
  performedByUserId?: number,
) {
  const repo = await getRepo(SystemUser);
  const where: any = { id };
  if (companyId) where.companyId = companyId;
  const entity = await repo.findOne({ where });
  if (!entity) throw NotFound('System user not found');

  if (performedByUserId) {
    try {
      await logActivity({
        companyId: entity.companyId,
        action: ActivityAction.DELETE,
        entity: ActivityEntity.SYSTEM_USER,
        entityId: entity.id,
        entityName: entity.name || entity.email,
        description: `Deleted system user: ${entity.name} (${entity.email})`,
        oldValues: { name: entity.name, email: entity.email, role: entity.role },
        performedByUserId,
        targetUserId: entity.id,
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  }

  await repo.softRemove(entity);
  return { success: true };
}

export async function loginSystemuser(dto: { email: string; password: string }) {
  const repo = await getRepo(SystemUser);
  const users = await repo.find({
    where: { email: dto.email },
    relations: ['package', 'theme', 'invoices'],
  });
  if (!users.length) throw NotFound('Invalid credentials');

  const user =
    users.find((u) => u.role === SystemUserRole.SYSTEM_OWNER) || users[0];

  if (!dto.password) throw BadRequest('Password is required');
  if (!user.passwordSalt || !user.passwordHash) {
    throw NotFound('Invalid credentials');
  }

  const hash = hashSysPassword(dto.password, user.passwordSalt);
  if (hash !== user.passwordHash) throw NotFound('Invalid credentials');

  if (!user.isActive && user.role === SystemUserRole.RESELLER) {
    throw BadRequest(
      'Your reseller account is inactive. Please clear pending payments and contact the admin.',
    );
  }

  const payload = {
    sub: user.id,
    userId: user.id,
    email: user.email,
    companyId: user.companyId,
    paymentInfo: user.paymentInfo ?? null,
    packageId: user.packageId ?? null,
    package: user.package ?? null,
    themeId: user.themeId ?? null,
    theme: user.theme ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    isActive: user.isActive,
    companyName: user.companyName,
    companyLogo: user.companyLogo,
    phone: user.phone,
    branchLocation: user.branchLocation,
    name: user.name,
    invoices: user.invoices ?? null,
    permissions: user.permissions || [],
    role: user.role || SystemUserRole.EMPLOYEE,
  };

  const accessToken = signJwt(payload, '24d');
  const refreshToken = signJwt({ sub: user.id, userId: user.id }, '24d');

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user as any;
  return { accessToken, refreshToken, user: safe };
}

export async function refreshSystemuserToken(
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  const payload = verifyJwt(refreshToken);
  const userId = payload?.sub ?? payload?.userId;
  if (!userId) throw BadRequest('Invalid refresh token');

  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({
    where: { id: userId },
    relations: ['package', 'theme', 'invoices'],
  });
  if (!user || !user.isActive) throw BadRequest('User not found or inactive');

  const tokenPayload = {
    sub: user.id,
    userId: user.id,
    email: user.email,
    companyId: user.companyId,
    paymentInfo: user.paymentInfo ?? null,
    packageId: user.packageId ?? null,
    package: user.package ?? null,
    themeId: user.themeId ?? null,
    theme: user.theme ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    isActive: user.isActive,
    companyName: user.companyName,
    companyLogo: user.companyLogo,
    phone: user.phone,
    branchLocation: user.branchLocation,
    name: user.name,
    invoices: user.invoices ?? null,
    permissions: user.permissions || [],
    role: user.role || SystemUserRole.EMPLOYEE,
  };

  const accessToken = signJwt(tokenPayload, '24d');
  const newRefreshToken = signJwt({ sub: user.id, userId: user.id }, '24d');
  return { accessToken, refreshToken: newRefreshToken };
}

export async function forgotSystemuserPassword(email: string) {
  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({ where: { email } });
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

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const resetLink = `${frontendUrl}/reset-password?id=${user.id}&token=${resetToken}`;

  try {
    const html = EmailTemplates.getPasswordResetTemplate(user, resetLink);
    const subjectPrefix = user.companyName ? `${user.companyName} - ` : '';
    await sendMail({
      to: user.email,
      subject: `${subjectPrefix}Password Reset Request`,
      html,
    });
    return {
      success: true,
      message: 'Password reset link has been sent to your email.',
    };
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    throw BadRequest(
      'Failed to send password reset email. Please try again later.',
    );
  }
}

export async function resetSystemuserPassword(
  userId: number,
  token: string,
  dto: { password: string; confirmPassword: string },
) {
  if (dto.password !== dto.confirmPassword) {
    throw BadRequest('Passwords do not match');
  }

  const resetTokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  const repo = await getRepo(SystemUser);
  const user = await repo.findOne({
    where: { id: userId, resetPasswordToken: resetTokenHash },
  });
  if (!user) throw BadRequest('Invalid or expired reset token');
  if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
    throw BadRequest('Reset token has expired. Please request a new one.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashSysPassword(dto.password, salt);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.resetPasswordToken = '';
  user.resetPasswordExpires = new Date();
  await repo.save(user);

  return {
    success: true,
    message:
      'Password has been reset successfully. You can now login with your new password.',
  };
}

export async function assignPermissions(
  userId: number,
  permissions: string[],
  companyId?: string,
  assignerPermissions?: string[],
  performedByUserId?: number,
) {
  const repo = await getRepo(SystemUser);
  const where: any = { id: userId };
  if (companyId) where.companyId = companyId;
  const entity = await repo.findOne({ where, relations: ['package'] });
  if (!entity) throw NotFound('System user not found');

  if (assignerPermissions && assignerPermissions.length > 0) {
    const invalidPermissions = permissions.filter(
      (p) => !assignerPermissions.includes(p),
    );
    if (invalidPermissions.length > 0) {
      throw BadRequest(
        `Cannot assign permissions you don't have: ${invalidPermissions.join(', ')}`,
      );
    }
  }

  const oldPermissions = entity.permissions || [];
  if (entity.role === SystemUserRole.EMPLOYEE && entity.package) {
    const packageFeatures = entity.package.features || [];
    entity.permissions = permissions.filter((p) =>
      packageFeatures.includes(p as FeaturePermission),
    );
  } else {
    entity.permissions = permissions;
  }

  await repo.save(entity);

  if (performedByUserId) {
    try {
      await logActivity({
        companyId: entity.companyId,
        action: ActivityAction.PERMISSION_ASSIGN,
        entity: ActivityEntity.SYSTEM_USER,
        entityId: entity.id,
        entityName: entity.name || entity.email,
        description: `Assigned permissions to ${entity.name} (${entity.email})`,
        oldValues: { permissions: oldPermissions },
        newValues: { permissions: entity.permissions || [] },
        performedByUserId,
        targetUserId: entity.id,
      });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }
  }

  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = entity as any;
  return {
    statusCode: 200,
    message: 'Permissions assigned successfully',
    data: safe,
  };
}
