import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as fraudService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/fraudchecker/users/check',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const email = ctx.query.get('email') ?? undefined;
      const name = ctx.query.get('name') ?? undefined;
      const phone = ctx.query.get('phone') ?? undefined;

      const provided = [email, name, phone].filter((v) => v && v.trim() !== '');
      if (provided.length !== 1) {
        throw BadRequest('Provide exactly one of email, name, or phone');
      }

      if (email) {
        const risk = await fraudService.checkUserRiskByEmail(email, companyId);
        return {
          statusCode: 200,
          message: 'User risk evaluated by email',
          data: risk,
        };
      }
      if (phone) {
        const risk = await fraudService.checkUserRiskByPhone(phone, companyId);
        return {
          statusCode: 200,
          message: 'User risk evaluated by phone',
          data: risk,
        };
      }

      const risks = await fraudService.checkUserRiskByName(name!, companyId);
      return {
        statusCode: 200,
        message: 'Users risk evaluated by name',
        data: risks,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/fraudchecker/users/:id/flag',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<{ reason?: string }>();
      const banned = await fraudService.flagUser(id, companyId, dto?.reason);
      return {
        statusCode: 200,
        message: 'User flagged (banned)',
        data: banned,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/fraudchecker/users/:id/unflag',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const unbanned = await fraudService.unflagUser(id, companyId);
      return {
        statusCode: 200,
        message: 'User unflagged (unbanned)',
        data: unbanned,
      };
    },
  },
];

export default routes;
