import type { RouteDef } from '@/server/http/router';
import * as invoiceService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/invoice',
    status: 201,
    handler: async (ctx) => {
      const dto = await ctx.body<any>();
      return invoiceService.createInvoice(dto);
    },
  },
  {
    method: 'GET',
    path: '/invoice',
    handler: async (ctx) => {
      const customerId = ctx.query.get('customerId');
      if (customerId) return invoiceService.findInvoicesByCustomer(+customerId);
      return invoiceService.findAllInvoices();
    },
  },
  {
    method: 'GET',
    path: '/invoice/number/:invoiceNumber',
    handler: async (ctx) =>
      invoiceService.findInvoiceByNumber(ctx.params.invoiceNumber),
  },
  {
    method: 'GET',
    path: '/invoice/:id',
    handler: async (ctx) => invoiceService.findOneInvoice(+ctx.params.id),
  },
  {
    method: 'PATCH',
    path: '/invoice/:id',
    handler: async (ctx) => {
      const dto = await ctx.body<Record<string, any>>();
      return invoiceService.updateInvoice(+ctx.params.id, dto);
    },
  },
  {
    method: 'POST',
    path: '/invoice/payment/bkash/initiate',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ invoiceId: number; callbackURL?: string }>();
      return invoiceService.initiateBkashPayment(dto);
    },
  },
  {
    method: 'POST',
    path: '/invoice/payment/bkash/execute/:paymentID',
    status: 200,
    handler: async (ctx) =>
      invoiceService.executeBkashPayment(ctx.params.paymentID),
  },
  {
    method: 'POST',
    path: '/invoice/payment/bkash/callback',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ paymentID: string; status: string }>();
      return invoiceService.processBkashCallback(dto);
    },
  },
  {
    method: 'GET',
    path: '/invoice/payment/bkash/callback',
    status: 200,
    handler: async (ctx) =>
      invoiceService.processBkashCallback({
        paymentID: ctx.query.get('paymentID') || '',
        status: ctx.query.get('status') || '',
      }),
  },
  {
    method: 'POST',
    path: '/invoice/payment/bank',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{
        invoiceId: number;
        bankName: string;
        accLastDigit: string;
        status?: invoiceService.BankPaymentStatus;
      }>();
      return invoiceService.processBankPayment(dto);
    },
  },
  {
    method: 'POST',
    path: '/invoice/payment/bank/verify/:id',
    status: 200,
    handler: async (ctx) => invoiceService.verifyBankPayment(+ctx.params.id),
  },
  {
    method: 'POST',
    path: '/invoice/payment/bank/reject/:id',
    status: 200,
    handler: async (ctx) => {
      const dto = await ctx.body<{ reason?: string }>();
      return invoiceService.rejectBankPayment(+ctx.params.id, dto?.reason);
    },
  },
  {
    method: 'DELETE',
    path: '/invoice/:id',
    status: 204,
    handler: async (ctx) => {
      await invoiceService.removeInvoice(+ctx.params.id);
      return undefined;
    },
  },
];

export default routes;
