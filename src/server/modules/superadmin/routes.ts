import type { RouteDef } from '@/server/http/router';
import * as superadminService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/superadmin/login',
    handler: async (ctx) => {
      const dto = await ctx.body<superadminService.SuperadminLoginInput>();
      return superadminService.loginSuperadmin(dto);
    },
  },
  {
    method: 'POST',
    path: '/superadmin/wildcard/setup',
    handler: async () => superadminService.setupWildcardDomain(),
  },
  {
    method: 'POST',
    path: '/superadmin',
    status: 201,
    handler: async (ctx) => {
      const dto = await ctx.body<superadminService.CreateSuperadminInput>();
      return superadminService.createSuperadmin(dto);
    },
  },
  {
    method: 'GET',
    path: '/superadmin',
    handler: async () => superadminService.findAllSuperadmins(),
  },
  {
    method: 'GET',
    path: '/superadmin/:id',
    handler: async (ctx) => superadminService.findOneSuperadmin(+ctx.params.id),
  },
  {
    method: 'PATCH',
    path: '/superadmin/:id',
    handler: async (ctx) => {
      const dto = await ctx.body<Partial<superadminService.CreateSuperadminInput>>();
      return superadminService.updateSuperadmin(+ctx.params.id, dto);
    },
  },
  {
    method: 'DELETE',
    path: '/superadmin/:id',
    handler: async (ctx) => superadminService.removeSuperadmin(+ctx.params.id),
  },
];

export default routes;
