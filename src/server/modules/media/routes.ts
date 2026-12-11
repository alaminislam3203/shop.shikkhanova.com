import { authGuard, intParam } from '@/server/auth/guards';
import { BadRequest } from '@/server/http/errors';
import type { RouteDef } from '@/server/http/router';
import { getFile, readUploadedFile } from '@/server/upload/storage';
import * as mediaService from './service';

function resolveMediaUrl(rawUrl: string): string {
  if (rawUrl.startsWith('http')) return rawUrl;
  const baseUrl =
    process.env.CDN_BASE_URL ||
    process.env.API_BASE_URL ||
    '';
  if (!baseUrl) return rawUrl;
  return `${baseUrl.replace(/\/+$/, '')}${rawUrl}`;
}

const routes: RouteDef[] = [
  {
    method: 'POST',
    path: '/media/upload',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const form = await ctx.formData();
      const file = getFile(form, 'file');
      if (!file) throw BadRequest('File is required');
      const uploaded = await readUploadedFile(file);
      const media = await mediaService.uploadMediaFile(uploaded, companyId);
      const fullUrl = media.url;
      return {
        statusCode: 201,
        message: 'Media uploaded successfully',
        success: true,
        data: { ...media, url: fullUrl },
        url: fullUrl,
      };
    },
  },
  {
    method: 'POST',
    path: '/media',
    status: 201,
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const dto = await ctx.body<mediaService.CreateMediaInput>();
      const media = await mediaService.createMedia(dto, companyId);
      return {
        statusCode: 201,
        message: 'Media created successfully',
        data: media,
      };
    },
  },
  {
    method: 'GET',
    path: '/media',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const search = ctx.query.get('search') ?? undefined;
      const sortBy = (ctx.query.get('sortBy') ?? undefined) as
        | 'newest'
        | 'name'
        | 'size'
        | 'date'
        | undefined;
      const page = ctx.query.get('page');
      const limit = ctx.query.get('limit');
      const result = await mediaService.findAllMedia(companyId, {
        search,
        sortBy,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 24,
      });

      const data = result.data.map((m) => ({
        ...m,
        url: resolveMediaUrl(m.url),
        date: m.createdAt?.toISOString().split('T')[0] || '',
      }));

      return {
        statusCode: 200,
        message: 'Media list fetched successfully',
        data,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
      };
    },
  },
  {
    method: 'GET',
    path: '/media/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const id = intParam(ctx, 'id');
      const media = await mediaService.findOneMedia(id, companyId);
      if (!media) {
        return { statusCode: 404, message: 'Media not found' };
      }
      const url = resolveMediaUrl(media.url);
      return {
        statusCode: 200,
        message: 'Media fetched successfully',
        data: {
          ...media,
          url,
          date: media.createdAt?.toISOString().split('T')[0] || '',
        },
      };
    },
  },
  {
    method: 'PATCH',
    path: '/media/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const id = intParam(ctx, 'id');
      const dto = await ctx.body<mediaService.UpdateMediaInput>();
      const media = await mediaService.updateMedia(id, dto, companyId);
      return {
        statusCode: 200,
        message: 'Media updated successfully',
        data: media,
      };
    },
  },
  {
    method: 'DELETE',
    path: '/media/:id',
    handler: async (ctx) => {
      await authGuard(ctx);
      const companyId = await ctx.companyId();
      if (!companyId) throw BadRequest('CompanyId is required');
      const id = intParam(ctx, 'id');
      await mediaService.removeMedia(id, companyId);
      return {
        statusCode: 200,
        message: 'Media deleted successfully',
      };
    },
  },
];

export default routes;
