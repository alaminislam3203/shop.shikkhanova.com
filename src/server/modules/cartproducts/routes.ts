import { intParam, requireCompanyId } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as cartService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/cartproducts',
    status: 201,
    handler: async (ctx) => {
      const dto = await ctx.body<cartService.CreateCartproductInput>();
      const effectiveCompanyId =
        ctx.query.get('companyId') ||
        (await ctx.companyId()) ||
        dto.companyId;
      if (!effectiveCompanyId) throw BadRequest('companyId is required');
      const data = await cartService.createCartItem(
        { ...dto, companyId: effectiveCompanyId },
        effectiveCompanyId,
      );
      return { statusCode: 201, message: 'Added to cart', data };
    },
  },
  {
    method: 'GET',
    path: '/cartproducts/user/:userId',
    handler: async (ctx) => {
      const userId = intParam(ctx, 'userId');
      const effectiveCompanyId = await requireCompanyId(ctx);
      const data = await cartService.findUserCart(userId, effectiveCompanyId);
      return { statusCode: 200, data };
    },
  },
  {
    method: 'DELETE',
    path: '/cartproducts/user/:userId',
    handler: async (ctx) => {
      const userId = intParam(ctx, 'userId');
      const effectiveCompanyId = await requireCompanyId(ctx);
      const data = await cartService.clearUserCart(userId, effectiveCompanyId);
      return { statusCode: 200, message: 'User cart cleared', data };
    },
  },
  {
    method: 'DELETE',
    path: '/cartproducts/:id',
    handler: async (ctx) => {
      const id = intParam(ctx, 'id');
      await cartService.removeCartItem(id);
      return { statusCode: 200, message: 'Cart item removed' };
    },
  },
  {
    method: 'PATCH',
    path: '/cartproducts/:id',
    handler: async (ctx) => {
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<cartService.UpdateCartproductInput>();
      const effectiveCompanyId = await requireCompanyId(ctx);
      const item = await cartService.findOneCartItem(id);
      if (item?.companyId !== effectiveCompanyId) {
        throw BadRequest('Invalid companyId for cart item');
      }
      const updated = await cartService.updateCartItem(id, dto);
      return { statusCode: 200, message: 'Cart item updated', data: updated };
    },
  },
  {
    method: 'POST',
    path: '/cartproducts/:userId/order',
    status: 201,
    handler: async (ctx) => {
      const userId = intParam(ctx, 'userId');
      const companyId = await requireCompanyId(ctx);
      const payload = await ctx.body<{
        paymentMethod?: 'DIRECT' | 'COD';
        pickupPoint?: any;
      }>();
      const data = await cartService.orderFromUserCart(
        userId,
        companyId,
        payload,
      );
      return { statusCode: 201, message: 'Order created from cart', data };
    },
  },
];

export default routes;
