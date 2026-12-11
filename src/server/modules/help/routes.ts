import { authGuard, intParam } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as helpService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/help',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      const dto = await ctx.body<helpService.CreateHelpInput>();
      return helpService.createHelpTicket(dto, companyId);
    },
  },
  {
    method: 'GET',
    path: '/help',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      return helpService.findAllHelpTickets(companyId);
    },
  },
  {
    method: 'GET',
    path: '/help/stats',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      return helpService.getHelpStats(companyId);
    },
  },
  {
    method: 'GET',
    path: '/help/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      const id = intParam(ctx, 'id');
      return helpService.findOneHelpTicket(id, companyId);
    },
  },
  {
    method: 'PATCH',
    path: '/help/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<helpService.UpdateHelpInput>();
      return helpService.updateHelpTicket(id, dto, companyId);
    },
  },
  {
    method: 'POST',
    path: '/help/:id/reply',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<helpService.ReplyHelpInput>();
      return helpService.addHelpReply(id, dto, companyId);
    },
  },
  {
    method: 'DELETE',
    path: '/help/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      const id = intParam(ctx, 'id');
      return helpService.removeHelpTicket(id, companyId);
    },
  },
];

export default routes;
