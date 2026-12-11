import { RouteContext } from '../http/router';
import { AuthUser } from './jwt';
import { FeaturePermission, SystemUserRole } from '../entities';
import { HttpError } from '../http/response';

/** Equivalent of NestJS JwtAuthGuard: throws 401 when no valid Bearer token. */
export async function authGuard(ctx: RouteContext): Promise<AuthUser> {
  const user = await ctx.auth();
  if (!user) throw new HttpError(401, 'Unauthorized');
  return user;
}

/**
 * Equivalent of NestJS JwtAuthGuard + PermissionGuard + @RequirePermission(permission).
 * Rules (same as original backend):
 *  - GET requests only need a valid token
 *  - SYSTEM_OWNER / SUPER_ADMIN bypass permission checks
 *  - Others need `permission` in their permissions array
 */
export async function permissionGuard(
  ctx: RouteContext,
  permission?: FeaturePermission | string,
): Promise<AuthUser> {
  const user = await authGuard(ctx);
  if (!permission) return user;
  if (ctx.req.method.toUpperCase() === 'GET') return user;
  if (
    user.role === SystemUserRole.SYSTEM_OWNER ||
    user.role === SystemUserRole.SUPER_ADMIN ||
    user.isSuperAdmin
  ) {
    return user;
  }
  if (!Array.isArray(user.permissions)) {
    throw new HttpError(403, 'Insufficient permissions: User does not have required permissions');
  }
  if (!user.permissions.includes(permission)) {
    throw new HttpError(403, `Insufficient permissions: Required permission '${permission}' not found`);
  }
  return user;
}

/** Only SUPER_ADMIN may pass. */
export async function superAdminGuard(ctx: RouteContext): Promise<AuthUser> {
  const user = await authGuard(ctx);
  if (user.role !== SystemUserRole.SUPER_ADMIN && !user.isSuperAdmin) {
    throw new HttpError(403, 'Forbidden: super admin access required');
  }
  return user;
}

/** Require companyId (from query/header/JWT) or throw 400. */
export async function requireCompanyId(ctx: RouteContext): Promise<string> {
  const companyId = await ctx.companyId();
  if (!companyId) throw new HttpError(400, 'companyId is required');
  return companyId;
}

/** Parse integer path param (Nest ParseIntPipe). */
export function intParam(ctx: RouteContext, name: string): number {
  const raw = ctx.params[name];
  const n = Number(raw);
  if (!raw || !Number.isInteger(n)) {
    throw new HttpError(400, `Validation failed (numeric string is expected) for "${name}"`);
  }
  return n;
}
