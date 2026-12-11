import { authGuard, intParam } from '@/server/auth/guards';
import { SystemUserRole } from '@/server/entities';
import type { RouteDef } from '@/server/http/router';
import * as resellerService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/reseller/summary',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (user.role !== SystemUserRole.RESELLER) {
        return {
          statusCode: 403,
          message: 'Only resellers can access this endpoint',
        };
      }
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.getResellerSummary(
        user.userId,
        companyId,
      );
      return { statusCode: 200, data };
    },
  },
  {
    method: 'GET',
    path: '/reseller/payouts',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (user.role !== SystemUserRole.RESELLER) {
        return {
          statusCode: 403,
          message: 'Only resellers can access this endpoint',
        };
      }
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.listResellerPayouts(
        user.userId,
        companyId,
      );
      return { statusCode: 200, data };
    },
  },
  {
    method: 'GET',
    path: '/reseller/payouts/:id/invoice',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (user.role !== SystemUserRole.RESELLER) {
        return {
          statusCode: 403,
          message: 'Only resellers can access payout invoice',
        };
      }
      const id = intParam(ctx, 'id');
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.getPayoutInvoice(
        id,
        user.userId,
        companyId,
      );
      return { statusCode: 200, data };
    },
  },
  {
    method: 'POST',
    path: '/reseller/payouts/:id/mark-paid',
    status: 200,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (user.role !== SystemUserRole.RESELLER) {
        return {
          statusCode: 403,
          message: 'Only resellers can mark payouts paid',
        };
      }
      const id = intParam(ctx, 'id');
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.resellerMarkPayoutPaid(
        id,
        user.userId,
        companyId,
      );
      return { statusCode: 200, message: 'Payout marked as paid', data };
    },
  },
  {
    method: 'POST',
    path: '/reseller/payouts/request',
    status: 201,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (user.role !== SystemUserRole.RESELLER) {
        return {
          statusCode: 403,
          message: 'Only resellers can request payouts',
        };
      }
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const body = await ctx.body<resellerService.RequestPayoutInput>();
      const data = await resellerService.requestResellerPayout(
        user.userId,
        companyId,
        body,
      );
      return { statusCode: 201, message: 'Payout request created', data };
    },
  },
  {
    method: 'POST',
    path: '/reseller/admin/resellers/:id/payouts',
    status: 201,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message:
            'Only system owners or super admins can create commission requests',
        };
      }
      const id = intParam(ctx, 'id');
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const body = await ctx.body<resellerService.RequestPayoutInput>();
      const data = await resellerService.adminCreatePayout(id, companyId, body);
      return {
        statusCode: 201,
        message: 'Commission request created for reseller',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/reseller/admin/resellers',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message:
            'Only system owners or super admins can view resellers list',
        };
      }
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.adminResellersList(companyId);
      return { statusCode: 200, data };
    },
  },
  {
    method: 'GET',
    path: '/reseller/admin/payouts',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message: 'Only system owners or super admins can view payouts',
        };
      }
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.adminListPayouts(companyId);
      return { statusCode: 200, data };
    },
  },
  {
    method: 'GET',
    path: '/reseller/admin/payouts/:id/invoice',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message:
            'Only system owners or super admins can access payout invoice',
        };
      }
      const id = intParam(ctx, 'id');
      const companyId = (await ctx.companyId()) ?? user.companyId;
      const data = await resellerService.adminGetPayoutInvoice(id, companyId);
      return { statusCode: 200, data };
    },
  },
  {
    method: 'POST',
    path: '/reseller/admin/payouts/:id/mark-paid',
    status: 200,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message: 'Only system owners or super admins can mark payouts paid',
        };
      }
      const id = intParam(ctx, 'id');
      const data = await resellerService.markPayoutPaid(id);
      return { statusCode: 200, message: 'Payout marked as paid', data };
    },
  },
  {
    method: 'POST',
    path: '/reseller/admin/resellers/:id/approve',
    status: 200,
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message: 'Only system owners or super admins can approve resellers',
        };
      }
      const id = intParam(ctx, 'id');
      const data = await resellerService.approveReseller(id);
      return { statusCode: 200, message: 'Reseller approved', data };
    },
  },
  {
    method: 'DELETE',
    path: '/reseller/admin/resellers/:id',
    handler: async (ctx) => {
      const user = await authGuard(ctx);
      if (
        user.role !== SystemUserRole.SYSTEM_OWNER &&
        user.role !== SystemUserRole.SUPER_ADMIN
      ) {
        return {
          statusCode: 403,
          message: 'Only system owners or super admins can delete resellers',
        };
      }
      const id = intParam(ctx, 'id');
      const data = await resellerService.deleteReseller(id);
      return { statusCode: 200, message: 'Reseller deleted', data };
    },
  },
];

export default routes;
