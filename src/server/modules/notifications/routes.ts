import { authGuard, intParam, requireCompanyId } from '@/server/auth/guards';
import { NotificationType } from '@/server/entities';
import type { RouteDef } from '@/server/http/router';
import * as notificationsService from './service';

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/notifications',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const type = (ctx.query.get('type') ?? undefined) as
        | NotificationType
        | undefined;
      const notifications =
        await notificationsService.getNotificationsByCompanyAndType(
          companyId,
          type,
        );
      return {
        statusCode: 200,
        message: 'Notifications retrieved successfully',
        data: notifications,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/notifications/mark-all-read',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      await notificationsService.markAllAsRead(companyId);
      return {
        statusCode: 200,
        message: 'All notifications marked as read',
      };
    },
  },
  {
    method: 'PATCH',
    path: '/notifications/:id/read',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const id = intParam(ctx, 'id');
      const notification = await notificationsService.markAsRead(id, companyId);
      return {
        statusCode: 200,
        message: 'Notification marked as read',
        data: notification,
      };
    },
  },
  {
    method: 'GET',
    path: '/notifications/order-created',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const notifications =
        await notificationsService.getNotificationsByCompanyAndType(
          companyId,
          NotificationType.ORDER_CREATED,
        );
      return {
        statusCode: 200,
        message: 'Order created notifications retrieved successfully',
        data: notifications,
      };
    },
  },
  {
    method: 'GET',
    path: '/notifications/order-status',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const all = await notificationsService.getNotificationsByCompany(companyId);
      const orderNotifications = all.filter(
        (n) =>
          n.type.startsWith('order_') ||
          n.type === NotificationType.PAYMENT_RECEIVED ||
          n.type === NotificationType.PAYMENT_FAILED,
      );
      return {
        statusCode: 200,
        message: 'Order status notifications retrieved successfully',
        data: orderNotifications,
      };
    },
  },
  {
    method: 'GET',
    path: '/notifications/new-customers',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const notifications =
        await notificationsService.getNotificationsByCompanyAndType(
          companyId,
          NotificationType.NEW_CUSTOMER,
        );
      return {
        statusCode: 200,
        message: 'New customer notifications retrieved successfully',
        data: notifications,
      };
    },
  },
  {
    method: 'GET',
    path: '/notifications/low-stock',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const all = await notificationsService.getNotificationsByCompany(companyId);
      const stockNotifications = all.filter(
        (n) =>
          n.type === NotificationType.LOW_STOCK ||
          n.type === NotificationType.OUT_OF_STOCK,
      );
      return {
        statusCode: 200,
        message: 'Stock notifications retrieved successfully',
        data: stockNotifications,
      };
    },
  },
  {
    method: 'POST',
    path: '/notifications/email/customers',
    status: 202,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<notificationsService.BroadcastEmailInput>();
      const summary = await notificationsService.sendEmailToCustomers(
        companyId,
        dto,
      );
      return {
        statusCode: 202,
        message: 'Customer email broadcast triggered',
        data: summary,
      };
    },
  },
  {
    method: 'POST',
    path: '/notifications/sms/customers',
    status: 202,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await requireCompanyId(ctx);
      const dto = await ctx.body<notificationsService.BroadcastSmsInput>();
      const summary = await notificationsService.sendSmsToCustomers(
        companyId,
        dto,
      );
      return {
        statusCode: 202,
        message: 'Customer SMS broadcast triggered',
        data: summary,
      };
    },
  },
];

export default routes;
