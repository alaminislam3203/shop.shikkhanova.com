import { authGuard, intParam } from '@/server/auth/guards';
import type { AuthUser } from '@/server/auth/jwt';
import { SystemUserRole } from '@/server/entities';
import { Unauthorized } from '@/server/http/errors';
import type { RouteContext, RouteDef } from '@/server/http/router';
import {
  createSetting,
  findAllSettings,
  findOneSetting,
  parseCreateSettingInput,
  parseUpdateSettingInput,
  removeSetting,
  updateSetting,
} from './service';

async function requireCompanyAuth(ctx: RouteContext): Promise<AuthUser> {
  const user = await authGuard(ctx);
  const isSuperAdmin =
    user.role === SystemUserRole.SUPER_ADMIN || Boolean(user.isSuperAdmin);
  if (!isSuperAdmin && !user.companyId) {
    throw Unauthorized('CompanyId not found in token');
  }
  return user;
}

async function resolveSettingCompanyId(
  ctx: RouteContext,
  user: AuthUser,
): Promise<string | undefined> {
  const fromQuery = ctx.query.get('companyId')?.trim();
  if (fromQuery) return fromQuery;
  const fromHeader = ctx.req.headers.get('x-company-id')?.trim();
  if (fromHeader) return fromHeader;
  const isSuperAdmin =
    user.role === SystemUserRole.SUPER_ADMIN || Boolean(user.isSuperAdmin);
  if (isSuperAdmin) {
    return user.companyId && user.companyId !== 'SUPER_ADMIN'
      ? user.companyId
      : undefined;
  }
  return user.companyId;
}

// Ported from merxo-hub-bakend/src/setting/setting.controller.ts
const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/setting',
    handler: async (ctx) => {
      const user = await requireCompanyAuth(ctx);
      const body = await ctx.body<Record<string, unknown>>();
      const input = parseCreateSettingInput(body);
      const fallbackCompanyId =
        typeof body?.companyId === 'string' && body.companyId.trim()
          ? body.companyId.trim()
          : await resolveSettingCompanyId(ctx, user);
      const data = await createSetting(input, fallbackCompanyId);
      return {
        status: 'success',
        message: 'Setting created successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/setting',
    handler: async (ctx) => {
      await requireCompanyAuth(ctx);
      const data = await findAllSettings();
      return {
        status: 'success',
        message: 'Settings fetched successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/setting/:id',
    handler: async (ctx) => {
      await requireCompanyAuth(ctx);
      const id = intParam(ctx, 'id');
      const data = await findOneSetting(id);
      return {
        status: 'success',
        message: 'Setting fetched successfully',
        data,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/setting/:id',
    handler: async (ctx) => {
      await requireCompanyAuth(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<Record<string, unknown>>();
      const input = parseUpdateSettingInput(body);
      const data = await updateSetting(id, input);
      return {
        status: 'success',
        message: 'Setting updated successfully',
        data,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/setting/:id',
    handler: async (ctx) => {
      await requireCompanyAuth(ctx);
      const id = intParam(ctx, 'id');
      await removeSetting(id);
      return {
        status: 'success',
        message: 'Setting removed successfully',
      };
    },
  },
];

export default routes;
