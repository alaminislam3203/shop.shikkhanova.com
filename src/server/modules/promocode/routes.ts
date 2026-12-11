import { authGuard, intParam } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as promocodeService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/promocode/public',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const promos = await promocodeService.findPublicPromocodes(companyId);
      return { statusCode: 200, data: promos };
    },
  },
  {
    method: 'POST',
    path: '/promocode',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const dto = await ctx.body<promocodeService.CreatePromocodeInput>();
      const promo = await promocodeService.createPromocode(dto, companyId);
      return { statusCode: 201, message: 'Promocode created', data: promo };
    },
  },
  {
    method: 'GET',
    path: '/promocode',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const promos = await promocodeService.findAllPromocodes(companyId);
      return { statusCode: 200, data: promos };
    },
  },
  {
    method: 'GET',
    path: '/promocode/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const promo = await promocodeService.findOnePromocode(id, companyId);
      return { statusCode: 200, data: promo };
    },
  },
  {
    method: 'PATCH',
    path: '/promocode/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<promocodeService.UpdatePromocodeInput>();
      const promo = await promocodeService.updatePromocode(id, dto, companyId);
      return { statusCode: 200, message: 'Promocode updated', data: promo };
    },
  },
  {
    method: 'DELETE',
    path: '/promocode/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      await promocodeService.removePromocode(id, companyId);
      return { statusCode: 200, message: 'Promocode soft deleted' };
    },
  },
  {
    method: 'PATCH',
    path: '/promocode/:id/toggle-active',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const isActive = ctx.query.get('active') === 'true';
      const promo = await promocodeService.togglePromocodeActive(
        id,
        isActive,
        companyId,
      );
      return {
        statusCode: 200,
        message: `Promocode ${isActive ? 'activated' : 'disabled'}`,
        data: promo,
      };
    },
  },
];

export default routes;
