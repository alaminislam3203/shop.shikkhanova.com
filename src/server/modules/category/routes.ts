import { authGuard, intParam } from '@/server/auth/guards';
import { CategoryEntity, SystemUserRole } from '@/server/entities';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import { getCategoryStats } from '../dashboard/service';
import * as categoryService from './service';

function toPublicCategory(cat: CategoryEntity): any {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    photo: cat.photo,
    children: Array.isArray(cat.children)
      ? cat.children.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          photo: c.photo,
        }))
      : [],
    ...(cat.parent
      ? {
          parent: {
            id: cat.parent.id,
            name: cat.parent.name,
            slug: cat.parent.slug,
            photo: cat.parent.photo,
          },
        }
      : {}),
  };
}

const routes: RouteDef[] = [
  // PublicCategoryController: GET /public/categories
  {
    method: 'GET',
    path: '/public/categories',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const categories = await categoryService.findPublicCategories(companyId);
      return { statusCode: 200, data: categories.map(toPublicCategory) };
    },
  },
  // CategoryController
  {
    method: 'POST',
    path: '/categories',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const createDto = await ctx.body<categoryService.CreateCategoryInput>();
      const role = auth.role as SystemUserRole;
      const performedByUserId = [
        SystemUserRole.SUPER_ADMIN,
        SystemUserRole.SYSTEM_OWNER,
        SystemUserRole.EMPLOYEE,
      ].includes(role)
        ? auth.userId
        : undefined;
      const resellerId = role === SystemUserRole.RESELLER ? auth.userId : undefined;

      const category = await categoryService.createCategory(
        createDto,
        companyId,
        performedByUserId,
        resellerId,
      );
      return { statusCode: 201, message: 'Category created', data: category };
    },
  },
  {
    method: 'GET',
    path: '/categories',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const resellerIdFromQuery = ctx.query.get('resellerId');
      const resellerId =
        auth.role === SystemUserRole.RESELLER
          ? auth.userId
          : resellerIdFromQuery
            ? +resellerIdFromQuery
            : undefined;
      const categories = await categoryService.findAllCategories(
        companyId,
        resellerId,
      );
      return { statusCode: 200, data: categories };
    },
  },
  {
    method: 'GET',
    path: '/categories/trash',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const categories = await categoryService.listTrashedCategories(companyId);
      return { statusCode: 200, data: categories };
    },
  },
  {
    method: 'GET',
    path: '/categories/stats',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const data = await getCategoryStats(companyId);
      return {
        statusCode: 200,
        message: 'Category stats retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/categories/public',
    handler: async (ctx) => {
      const companyId = ctx.query.get('companyId');
      if (!companyId) throw BadRequest('companyId is required');
      const categories = await categoryService.findPublicCategories(companyId);
      return { statusCode: 200, data: categories };
    },
  },
  {
    method: 'GET',
    path: '/categories/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const category = await categoryService.findOneCategory(id, companyId);
      return { statusCode: 200, data: category };
    },
  },
  {
    method: 'PATCH',
    path: '/categories/:id/restore',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const category = await categoryService.restoreCategory(
        id,
        companyId,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Category restored', data: category };
    },
  },
  {
    method: 'PATCH',
    path: '/categories/:id',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const updateDto = await ctx.body<categoryService.UpdateCategoryInput>();
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      const category = await categoryService.updateCategory(
        id,
        updateDto,
        companyId,
        performedByUserId,
      );
      return { statusCode: 200, message: 'Category updated', data: category };
    },
  },
  {
    method: 'DELETE',
    path: '/categories/:id',
    handler: async (ctx) => {
      const auth = await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const performedByUserId = ['SUPER_ADMIN', 'SYSTEM_OWNER', 'EMPLOYEE'].includes(
        auth.role,
      )
        ? auth.userId
        : undefined;
      await categoryService.softDeleteCategory(id, companyId, performedByUserId);
      return { statusCode: 200, message: 'Category moved to trash' };
    },
  },
  {
    method: 'PATCH',
    path: '/categories/:id/toggle-active',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('companyId is required');
      const id = intParam(ctx, 'id');
      const active = ctx.query.get('active') ?? undefined;
      const activeBool =
        active !== undefined
          ? ['true', '1'].includes(active.toLowerCase())
          : undefined;
      const category = await categoryService.toggleCategoryActive(
        id,
        activeBool,
        companyId,
      );
      const state = category.isActive ? 'activated' : 'disabled';
      return { statusCode: 200, message: `Category ${state}`, data: category };
    },
  },
];

export default routes;
