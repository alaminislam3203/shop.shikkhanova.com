import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as paymentsService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/payments/ssl/initiate',
    status: 200,
    handler: async (ctx) => {
      await authGuard(ctx);
      const dto = await ctx.body<paymentsService.SslInitiateInput>();
      const res = await paymentsService.initiateSslPayment(dto);
      return {
        statusCode: 200,
        message: 'SSL payment initiated',
        data: res,
      };
    },
  },
  {
    method: 'GET',
    path: '/payments/ssl/callback',
    status: 200,
    handler: async (ctx) => {
      const valId = ctx.query.get('val_id');
      if (valId) {
        const validation = await paymentsService.validateSslPayment(valId);
        if (
          validation &&
          (validation.status === 'VALID' || validation.status === 'VALIDATED')
        ) {
          await paymentsService.processPaymentSuccess(valId, validation);
        }
        return {
          statusCode: 200,
          message: 'SSL payment validated',
          data: validation,
        };
      }
      const queryObj = Object.fromEntries(ctx.query.entries());
      return {
        statusCode: 200,
        message: 'SSL callback received',
        data: queryObj,
      };
    },
  },
  {
    method: 'POST',
    path: '/payments/cod',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const body = await ctx.body<{
        orderId: string;
        amount: number;
        address: string;
      }>();
      const data = await paymentsService.createCashOnDelivery(
        body.orderId,
        body.amount,
        body.address,
      );
      return {
        statusCode: 201,
        message: 'Cash on delivery placed',
        data,
      };
    },
  },
];

export default routes;
