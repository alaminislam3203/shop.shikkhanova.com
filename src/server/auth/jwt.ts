import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { getRepo } from '../db/data-source';
import { SuperAdmin, SystemUser, SystemUserRole, User } from '../entities';
import { HttpError } from '../http/response';

export interface AuthUser {
  userId: number;
  companyId: string;
  email: string;
  name?: string;
  role: string;
  permissions?: string[];
  isSuperAdmin?: boolean;
  /** Already-loaded User entity (avoids duplicate DB roundtrip on /users/me) */
  userEntity?: User;
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'change-me-in-production';
}

export function signJwt(
  payload: Record<string, any>,
  expiresIn: string | number = '7d',
): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn } as jwt.SignOptions);
}

export function verifyJwt(token: string): any {
  return jwt.verify(token, getJwtSecret());
}

export async function hashPassword(password: string): Promise<{
  hash: string;
  salt: string;
}> {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  return { hash, salt };
}

export async function verifyPassword(
  password: string,
  storedHash?: string | null,
  storedSalt?: string | null,
): Promise<boolean> {
  if (!storedHash) return false;

  // Check bcrypt hash ($2a$, $2b$, $2y$)
  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }

  // Fallback: legacy pbkdf2 / sha256 salted hash
  if (storedSalt) {
    const pbkdf2 = crypto
      .pbkdf2Sync(password, storedSalt, 1000, 64, 'sha512')
      .toString('hex');
    if (pbkdf2 === storedHash) return true;

    const sha256 = crypto
      .createHash('sha256')
      .update(`${storedSalt}:${password}`)
      .digest('hex');
    if (sha256 === storedHash) return true;
  }

  return false;
}

export function extractBearerToken(req: NextRequest): string | null {
  const authHeader =
    req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

export async function getAuthContext(
  req: NextRequest,
): Promise<AuthUser | null> {
  const token = extractBearerToken(req);
  if (!token) return null;

  let payload: any;
  try {
    payload = verifyJwt(token);
  } catch {
    return null;
  }

  const userId = payload?.userId || payload?.sub;
  if (!userId) return null;

  const role = payload?.role;
  const companyId = payload?.companyId;

  if (role === 'customer' && companyId) {
    const userRepo = await getRepo(User);
    const customer = await userRepo.findOne({
      where: { id: Number(userId), companyId },
    });
    if (!customer || !customer.isActive || customer.isBanned) return null;
    return {
      userId: customer.id,
      companyId: customer.companyId,
      email: customer.email,
      name: customer.name,
      role: customer.role ?? 'customer',
      userEntity: customer,
    };
  }

  if (role === 'SUPER_ADMIN' || payload?.isSuperAdmin) {
    const saRepo = await getRepo(SuperAdmin);
    const sa = await saRepo.findOne({ where: { id: Number(userId) } });
    if (sa && sa.isActive) {
      return {
        userId: sa.id,
        companyId: companyId || 'SUPER_ADMIN',
        email: sa.email || '',
        name: sa.name,
        role: SystemUserRole.SUPER_ADMIN,
        permissions: sa.permissions || [],
        isSuperAdmin: true,
      };
    }
  }

  const sysRepo = await getRepo(SystemUser);
  const sysUser = await sysRepo.findOne({ where: { id: Number(userId) } });
  if (sysUser && sysUser.isActive) {
    return {
      userId: sysUser.id,
      companyId: sysUser.companyId,
      email: sysUser.email,
      name: sysUser.name,
      role: sysUser.role,
      permissions: sysUser.permissions || [],
    };
  }

  // Fallback for User accounts with non-customer roles (e.g. role === 'admin')
  if (companyId) {
    const userRepo = await getRepo(User);
    const fallbackUser = await userRepo.findOne({
      where: { id: Number(userId), companyId },
    });
    if (fallbackUser && fallbackUser.isActive && !fallbackUser.isBanned) {
      return {
        userId: fallbackUser.id,
        companyId: fallbackUser.companyId,
        email: fallbackUser.email,
        name: fallbackUser.name,
        role: fallbackUser.role ?? 'customer',
        userEntity: fallbackUser,
      };
    }
  }

  return null;
}

export async function requireAuth(req: NextRequest): Promise<AuthUser> {
  const user = await getAuthContext(req);
  if (!user) {
    throw new HttpError(401, 'Unauthorized');
  }
  return user;
}

export async function requireSystemUser(req: NextRequest): Promise<AuthUser> {
  const user = await requireAuth(req);
  if (user.role === 'customer') {
    throw new HttpError(403, 'Forbidden: system user access required');
  }
  return user;
}

export async function requireSuperAdmin(req: NextRequest): Promise<AuthUser> {
  const user = await requireAuth(req);
  if (user.role !== SystemUserRole.SUPER_ADMIN && !user.isSuperAdmin) {
    throw new HttpError(403, 'Forbidden: super admin access required');
  }
  return user;
}

export function resolveCompanyId(
  req: NextRequest,
  auth?: AuthUser | null,
): string {
  if (auth?.companyId && auth.companyId !== 'SUPER_ADMIN') {
    return auth.companyId;
  }
  const url = new URL(req.url);
  return (
    req.headers.get('x-company-id') ||
    url.searchParams.get('companyId') ||
    process.env.NEXT_PUBLIC_COMPANY_ID ||
    'COMP-000001'
  );
}
