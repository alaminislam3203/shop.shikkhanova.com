import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as creditNoteService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/credit-notes',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const dto = await ctx.body<Record<string, any>>();
      return creditNoteService.createCreditNote(dto);
    },
  },
  {
    method: 'GET',
    path: '/credit-notes',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = (await ctx.companyId()) || '';
      return creditNoteService.findAllCreditNotesByCompany(companyId);
    },
  },
  {
    method: 'GET',
    path: '/credit-notes/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = (await ctx.companyId()) || '';
      return creditNoteService.findOneCreditNote(+ctx.params.id, companyId);
    },
  },
  {
    method: 'DELETE',
    path: '/credit-notes/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = (await ctx.companyId()) || '';
      await creditNoteService.removeCreditNote(+ctx.params.id, companyId);
      return { success: true };
    },
  },
];

export default routes;
