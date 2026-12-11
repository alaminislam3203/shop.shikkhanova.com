import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as reviewsService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/reviews',
    status: 201,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<reviewsService.CreateReviewInput>();
      return reviewsService.createReview(dto, companyId, auth.userId);
    },
  },
  {
    method: 'GET',
    path: '/reviews/my-reviews',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      return reviewsService.findReviewsByUser(auth.userId, companyId);
    },
  },
  {
    method: 'GET',
    path: '/reviews',
    handler: async (ctx) => {
      const companyId = await requireCompanyId(ctx);
      return reviewsService.findAllReviews(companyId);
    },
  },
  {
    method: 'GET',
    path: '/reviews/product/:productId',
    handler: async (ctx) => {
      const companyId = await requireCompanyId(ctx);
      const productId = intParam(ctx, 'productId');
      return reviewsService.findReviewsByProduct(productId, companyId);
    },
  },
  {
    method: 'GET',
    path: '/reviews/:id',
    handler: async (ctx) => {
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      return reviewsService.findOneReview(id, companyId);
    },
  },
  {
    method: 'PATCH',
    path: '/reviews/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<reviewsService.UpdateReviewInput>();
      return reviewsService.updateReview(id, dto, companyId);
    },
  },
  {
    method: 'POST',
    path: '/reviews/:id/reply',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<{ reply: string }>();
      return reviewsService.updateReview(id, { reply: dto.reply }, companyId);
    },
  },
  {
    method: 'DELETE',
    path: '/reviews/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      return reviewsService.removeReview(id, companyId);
    },
  },
];

export default routes;
