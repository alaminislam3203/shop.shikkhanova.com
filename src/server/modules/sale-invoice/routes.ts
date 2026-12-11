import type { RouteDef } from '@/server/http/router';
import * as saleInvoiceService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/sale-invoices',
    status: 201,
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      const dto = await ctx.body<Record<string, any>>();
      return saleInvoiceService.createSaleInvoice(dto, companyId);
    },
  },
  {
    method: 'GET',
    path: '/sale-invoices',
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      return saleInvoiceService.findAllSaleInvoices(companyId);
    },
  },
  {
    method: 'POST',
    path: '/sale-invoices/:id/send-email',
    status: 201,
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      const body = await ctx.body<{ pdfBase64: string }>();
      return saleInvoiceService.sendSaleInvoiceEmail(
        +ctx.params.id,
        companyId,
        body.pdfBase64,
      );
    },
  },
  {
    method: 'GET',
    path: '/sale-invoices/:id',
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      return saleInvoiceService.findOneSaleInvoice(+ctx.params.id, companyId);
    },
  },
  {
    method: 'PATCH',
    path: '/sale-invoices/:id',
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      const dto = await ctx.body<Record<string, any>>();
      return saleInvoiceService.updateSaleInvoice(
        +ctx.params.id,
        companyId,
        dto,
      );
    },
  },
  {
    method: 'DELETE',
    path: '/sale-invoices/:id',
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      await saleInvoiceService.removeSaleInvoice(+ctx.params.id, companyId);
      return { success: true };
    },
  },
  {
    method: 'POST',
    path: '/sale-invoices/:id/revert',
    status: 201,
    handler: async (ctx) => {
      const companyId = (await ctx.companyId()) || '';
      return saleInvoiceService.revertSaleInvoice(+ctx.params.id, companyId);
    },
  },
];

export default routes;
