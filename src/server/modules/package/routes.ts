import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as packageService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/package',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const dto = await ctx.body<packageService.CreatePackageInput>();
      const data = await packageService.createPackage(dto);
      return {
        statusCode: 201,
        message: 'Package created successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/package',
    handler: async () => {
      const data = await packageService.findAllPackages();
      return {
        statusCode: 200,
        message: 'Packages retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/package/:id',
    handler: async (ctx) => {
      const data = await packageService.findOnePackage(+ctx.params.id);
      return {
        statusCode: 200,
        message: 'Package retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/package/:id',
    handler: async (ctx) => {
      const dto = await ctx.body<packageService.UpdatePackageInput>();
      const data = await packageService.updatePackage(+ctx.params.id, dto);
      return {
        statusCode: 200,
        message: 'Package updated successfully',
        data,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/package/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const data = await packageService.removePackage(+ctx.params.id);
      return {
        statusCode: 200,
        message: 'Package deleted successfully',
        data,
      };
    },
  },
];

export default routes;
