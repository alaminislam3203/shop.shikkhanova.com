import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { SystemUserRole } from '@/server/entities';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import * as orderService from './service';

const routes: RouteDef[] = [
  // TrackOrderController: GET /orders/track/:trackingId (public)
  {
    method: 'GET',
    path: '/orders/track/:trackingId',
    handler: async (ctx) => {
      const data = await orderService.findOrderByTrackingId(
        ctx.params.trackingId,
      );
      return { statusCode: 200, message: 'Order found', data };
    },
  },
  {
    method: 'POST',
    path: '/orders',
    status: 201,
    handler: async (ctx) => {
      const auth = await ctx.auth();
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const dto = await ctx.body<orderService.CreateOrderInput>();
      const performedByUserId =
        auth?.role &&
        ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(auth.role)
          ? auth.userId
          : undefined;
      const o = await orderService.createOrder(
        dto,
        companyId,
        performedByUserId,
      );
      return { statusCode: 201, message: 'Order created', data: o };
    },
  },
  {
    method: 'GET',
    path: '/orders/my-orders',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const o = await orderService.findOrdersByCustomerId(
        auth.userId,
        companyId,
      );
      return { statusCode: 200, message: 'User orders fetched', data: o };
    },
  },
  {
    method: 'GET',
    path: '/orders/customer/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const o = await orderService.findOrdersByCustomerId(id, companyId);
      return { statusCode: 200, message: 'Customer orders fetched', data: o };
    },
  },
  {
    method: 'GET',
    path: '/orders',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const o = await orderService.findAllOrders(companyId, resellerId);
      return { statusCode: 200, data: o };
    },
  },
  {
    method: 'GET',
    path: '/orders/stats',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const stats = await orderService.getOrderStats(companyId);
      return { statusCode: 200, data: stats };
    },
  },
  {
    method: 'GET',
    path: '/orders/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const o = await orderService.findOneOrder(id, companyId);
      return { statusCode: 200, data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/process',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.processOrder(id, companyId, performedByUserId);
      return { statusCode: 200, message: 'Order processing', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/complete',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<{ paymentRef?: string }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.completeOrder(
        id,
        companyId,
        body?.paymentRef,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Order completed', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/deliver',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<{
        userId?: number;
        permissions?: string[];
        comment?: string;
        markAsPaid?: boolean;
      }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.deliverOrder(
        id,
        companyId,
        body?.userId,
        body?.permissions,
        body?.comment,
        body?.markAsPaid,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Order delivered', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/cancel',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<{ comment?: string }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const res = await orderService.cancelOrder(
        id,
        companyId,
        body?.comment,
        performedByUserId,
      );
      return { statusCode: 200, ...res };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/success',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.deliverOrder(
        id,
        companyId,
        undefined,
        undefined,
        undefined,
        undefined,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Order success', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/ship',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<{ trackingId?: string; provider?: string }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.shipOrder(
        id,
        companyId,
        body?.trackingId,
        body?.provider,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Order shipped', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/partial-payment',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const body = await ctx.body<{ amount: number; paymentRef?: string }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.recordPartialPayment(
        id,
        companyId,
        body?.amount ?? 0,
        body?.paymentRef,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Partial payment recorded', data: o };
    },
  },
  {
    method: 'PATCH',
    path: '/orders/:id/refund',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const o = await orderService.refundOrder(id, companyId, performedByUserId);
      return { statusCode: 200, message: 'Order refunded', data: o };
    },
  },
  {
    method: 'POST',
    path: '/orders/barcode-scan',
    status: 200,
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const body = await ctx.body<{ trackingId: string }>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const res = await orderService.recordBarcodeScan(
        body?.trackingId ?? '',
        companyId,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Barcode scan recorded', data: res };
    },
  },
  {
    method: 'DELETE',
    path: '/orders/:id',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      await orderService.softDeleteOrder(id, companyId, performedByUserId);
      return { statusCode: 200, message: 'Order moved to trash' };
    },
  },
];

export default routes;
