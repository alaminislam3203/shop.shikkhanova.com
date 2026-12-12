import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { BadRequest, NotFound } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as bannerService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/banners',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<bannerService.CreateBannerInput>();
      const banner = await bannerService.createBanner(dto, companyId);
      return {
        statusCode: 201,
        message: 'Banner created successfully',
        data: banner,
      };
    },
  },
  {
    method: 'GET',
    path: '/banners',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const placement = ctx.query.get('placement') || undefined;
      const banners = await bannerService.findAllBanners(companyId, placement);
      return {
        statusCode: 200,
        message: 'Banner list fetched successfully',
        data: banners,
      };
    },
  },
  {
    method: 'GET',
    path: '/banners/public',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const placement = ctx.query.get('placement') || undefined;
      const banners = await bannerService.findAllBanners(companyId, placement);
      return {
        statusCode: 200,
        message: 'Banner list fetched successfully',
        data: banners,
      };
    },
  },
  {
    method: 'GET',
    path: '/banners/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const banner = await bannerService.findOneBanner(id, companyId);
      if (!banner) throw NotFound('Banner not found');
      return {
        statusCode: 200,
        message: 'Banner fetched successfully',
        data: banner,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/banners/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<bannerService.UpdateBannerInput>();
      const updated = await bannerService.updateBanner(id, dto, companyId);
      return {
        statusCode: 200,
        message: 'Banner updated successfully',
        data: updated,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/banners/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      await bannerService.removeBanner(id, companyId);
      return {
        statusCode: 200,
        message: 'Banner deleted successfully',
      };
    },
  },
];

export default routes;
