import type { EntityTarget } from 'typeorm';
import { authGuard, intParam } from '@/server/auth/guards';
import type { AuthUser } from '@/server/auth/jwt';
import {
  PrivecyPolicy,
  RefundPolicy,
  SystemUserRole,
  TremsCondetion,
} from '@/server/entities';
import { Unauthorized } from '@/server/http/errors';
import type { RouteContext, RouteDef } from '@/server/http/router';
import {
  createPolicy,
  findAllPolicies,
  findOnePolicy,
  parseCreatePolicyInput,
  parseUpdatePolicyInput,
  removePolicy,
  updatePolicy,
} from './service';
import type { PolicyEntity } from './service';

interface PolicyRouteConfig<T extends PolicyEntity> {
  basePath: string;
  entityClass: EntityTarget<T>;
  singularLabel: string;
  pluralLabel: string;
  includePublicById?: boolean;
}

async function requireCompanyAuth(ctx: RouteContext): Promise<AuthUser> {
  const user = await authGuard(ctx);
  const isSuperAdmin =
    user.role === SystemUserRole.SUPER_ADMIN || Boolean(user.isSuperAdmin);
  if (!isSuperAdmin && !user.companyId) {
    throw Unauthorized('CompanyId not found in token');
  }
  return user;
}

function resolveCompanyId(
  ctx: RouteContext,
  user: AuthUser,
): string | undefined {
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

function buildPolicyRoutes<T extends PolicyEntity>(
  config: PolicyRouteConfig<T>,
): RouteDef[] {
  const { basePath, entityClass, singularLabel, pluralLabel, includePublicById } =
    config;

  const listRoutes: RouteDef[] = [
    {
      method: 'POST',
      path: basePath,
      handler: async (ctx) => {
        const user = await requireCompanyAuth(ctx);
        const companyId = resolveCompanyId(ctx, user);
        const body = await ctx.body<Record<string, unknown>>();
        const input = parseCreatePolicyInput(body);
        const data = await createPolicy(entityClass, input, companyId);
        return {
          status: 'success',
          message: `${singularLabel} created successfully`,
          data,
        };
      },
    },
    {
      method: 'GET',
      path: `${basePath}/public`,
      handler: async (ctx) => {
        const companyId = ctx.query.get('companyId') ?? undefined;
        const data = await findAllPolicies(entityClass, companyId);
        return {
          status: 'success',
          message: `${pluralLabel} fetched successfully`,
          data,
        };
      },
    },
  ];

  if (includePublicById) {
    listRoutes.push({
      method: 'GET',
      path: `${basePath}/public/:id`,
      handler: async (ctx) => {
        const id = intParam(ctx, 'id');
        const companyId = ctx.query.get('companyId') ?? undefined;
        const data = await findOnePolicy(
          entityClass,
          singularLabel,
          id,
          companyId,
        );
        return {
          status: 'success',
          message: `${singularLabel} fetched successfully`,
          data,
        };
      },
    });
  }

  listRoutes.push(
    {
      method: 'GET',
      path: basePath,
      handler: async (ctx) => {
        const user = await requireCompanyAuth(ctx);
        const companyId = resolveCompanyId(ctx, user);
        const data = await findAllPolicies(entityClass, companyId);
        return {
          status: 'success',
          message: `${pluralLabel} fetched successfully`,
          data,
        };
      },
    },
    {
      method: 'GET',
      path: `${basePath}/:id`,
      handler: async (ctx) => {
        const user = await requireCompanyAuth(ctx);
        const companyId = resolveCompanyId(ctx, user);
        const id = intParam(ctx, 'id');
        const data = await findOnePolicy(
          entityClass,
          singularLabel,
          id,
          companyId,
        );
        return {
          status: 'success',
          message: `${singularLabel} fetched successfully`,
          data,
        };
      },
    },
    {
      method: 'PATCH',
      path: `${basePath}/:id`,
      handler: async (ctx) => {
        const user = await requireCompanyAuth(ctx);
        const companyId = resolveCompanyId(ctx, user);
        const id = intParam(ctx, 'id');
        const body = await ctx.body<Record<string, unknown>>();
        const input = parseUpdatePolicyInput(body);
        const data = await updatePolicy(
          entityClass,
          singularLabel,
          id,
          input,
          companyId,
        );
        return {
          status: 'success',
          message: `${singularLabel} updated successfully`,
          data,
        };
      },
    },
    {
      method: 'DELETE',
      path: `${basePath}/:id`,
      handler: async (ctx) => {
        const user = await requireCompanyAuth(ctx);
        const companyId = resolveCompanyId(ctx, user);
        const id = intParam(ctx, 'id');
        await removePolicy(entityClass, singularLabel, id, companyId);
        return {
          status: 'success',
          message: `${singularLabel} removed successfully`,
        };
      },
    },
  );

  return listRoutes;
}

// Ported from merxo-hub-bakend/src/privecy-policy, trems-condetions, refund-policy
const routes: RouteDef[] = [
  ...buildPolicyRoutes({
    basePath: '/privecy-policy',
    entityClass: PrivecyPolicy,
    singularLabel: 'Privacy Policy',
    pluralLabel: 'Privacy Policies',
  }),
  ...buildPolicyRoutes({
    basePath: '/trems-condetions',
    entityClass: TremsCondetion,
    singularLabel: 'Terms & Conditions',
    pluralLabel: 'Terms & Conditions',
  }),
  ...buildPolicyRoutes({
    basePath: '/refund-policy',
    entityClass: RefundPolicy,
    singularLabel: 'Refund Policy',
    pluralLabel: 'Refund Policies',
    includePublicById: true,
  }),
];

export default routes;
