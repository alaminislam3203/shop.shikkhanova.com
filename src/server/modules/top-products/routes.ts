import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as topProductsService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/top-products',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const data = await topProductsService.getTopProductsAdmin(companyId);
      return {
        statusCode: 200,
        message: 'Top products section fetched successfully',
        data,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/top-products/section',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<topProductsService.UpdateTopProductsSectionInput>();
      const section = await topProductsService.updateSection(companyId, dto);
      return {
        statusCode: 200,
        message: 'Top products section updated successfully',
        data: section,
      };
    },
  },
  {
    method: 'POST',
    path: '/top-products/items',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<topProductsService.CreateTopProductsItemInput>();
      const item = await topProductsService.createItem(companyId, dto);
      return {
        statusCode: 201,
        message: 'Top product item created successfully',
        data: item,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/top-products/items/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<topProductsService.UpdateTopProductsItemInput>();
      const item = await topProductsService.updateItem(companyId, id, dto);
      return {
        statusCode: 200,
        message: 'Top product item updated successfully',
        data: item,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/top-products/items/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      await topProductsService.removeItem(companyId, id);
      return {
        statusCode: 200,
        message: 'Top product item deleted successfully',
      };
    },
  },
  {
    method: 'GET',
    path: '/top-products/public',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const data = await topProductsService.getTopProductsPublic(companyId);
      return {
        statusCode: 200,
        message: 'Top products section fetched successfully',
        data,
      };
    },
  },
];

export default routes;
