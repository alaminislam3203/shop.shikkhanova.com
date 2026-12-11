import { authGuard } from '@/server/auth/guards';
import type { RouteDef } from '@/server/http/router';
import * as themeService from './service';

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/theme',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const dto = await ctx.body<themeService.CreateThemeInput>();
      const theme = await themeService.createTheme(dto);
      return {
        statusCode: 201,
        message: 'Theme created successfully',
        data: theme,
      };
    },
  },
  {
    method: 'GET',
    path: '/theme',
    handler: async () => {
      const themes = await themeService.findAllThemes();
      return {
        statusCode: 200,
        message: 'Themes retrieved successfully',
        data: themes,
      };
    },
  },
  {
    method: 'GET',
    path: '/theme/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const theme = await themeService.findOneTheme(+ctx.params.id);
      return {
        statusCode: 200,
        message: 'Theme retrieved successfully',
        data: theme,
      };
    },
  },
  {
    method: 'PATCH',
    path: '/theme/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const dto = await ctx.body<themeService.UpdateThemeInput>();
      const theme = await themeService.updateTheme(+ctx.params.id, dto);
      return {
        statusCode: 200,
        message: 'Theme updated successfully',
        data: theme,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/theme/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      await themeService.removeTheme(+ctx.params.id);
      return {
        statusCode: 200,
        message: 'Theme deleted successfully',
      };
    },
  },
];

export default routes;
