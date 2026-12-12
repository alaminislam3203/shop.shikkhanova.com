import { authGuard } from '@/server/auth/guards';
import { SystemUserRole } from '@/server/entities';
import { Unauthorized } from '@/server/http/errors';
import type { RouteContext, RouteDef } from '@/server/http/router';
import * as dashboardService from './service';

async function requireDashboardCompanyId(ctx: RouteContext): Promise<string> {
  const user = await authGuard(ctx);
  if (
    user.role !== SystemUserRole.SUPER_ADMIN &&
    !user.isSuperAdmin &&
    !user.companyId
  ) {
    throw Unauthorized('CompanyId not found in token');
  }
  return (await ctx.companyId()) ?? '';
}

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/dashboard',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getDashboardData(companyId);
      return {
        statusCode: 200,
        message: 'Dashboard data retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/stats',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getCustomerStats(companyId);
      return {
        statusCode: 200,
        message: 'Stats retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/categories-stats',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getCategoryStats(companyId);
      return {
        statusCode: 200,
        message: 'Category stats retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/ai-report',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getAiDailyReport(companyId);
      return {
        statusCode: 200,
        message: 'AI daily report generated successfully',
        data,
      };
    },
  },
  {
    method: 'POST',
    path: '/dashboard/ai-report/translate',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const body = await ctx.body<{ text?: string; targetLang?: string }>();
      const data = await dashboardService.translateReport(companyId, body);
      return {
        statusCode: 200,
        message: 'Report translated successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/ai-messages',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getAiLiveMessages(companyId);
      return {
        statusCode: 200,
        message: 'AI live messages retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/ai-sales-direction',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getAiSalesDirection(companyId);
      return {
        statusCode: 200,
        message: 'AI sales direction retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'POST',
    path: '/dashboard/ai-suggest-description',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const body = await ctx.body<{
        context?: string;
        type?: string;
        title?: string;
        lang?: string;
      }>();
      const data = await dashboardService.suggestAiDescription(companyId, body);
      return {
        statusCode: 200,
        message: 'AI description suggestion generated successfully',
        data,
      };
    },
  },
  {
    method: 'POST',
    path: '/dashboard/ai-suggest-full-product-content',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const body = await ctx.body<{ title?: string }>();
      const data = await dashboardService.suggestFullProductContent(
        companyId,
        body,
      );
      return {
        statusCode: 200,
        message: 'AI full product content generated successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/statistics',
    handler: async (ctx) => {
      const companyId = await requireDashboardCompanyId(ctx);
      const data = await dashboardService.getStatistics(companyId);
      return {
        statusCode: 200,
        message: 'Statistics retrieved successfully',
        data,
      };
    },
  },
  {
    method: 'GET',
    path: '/dashboard/tts',
    handler: async (ctx) => {
      const text = (ctx.query.get('text') || '').trim().slice(0, 200);
      const rawLang = (ctx.query.get('lang') || 'bn').toLowerCase();
      const tl = rawLang.startsWith('bn') ? 'bn' : 'en';
      if (!text) {
        return new Response('Missing text', { status: 400 });
      }
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
      const upstream = await fetch(ttsUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (!upstream.ok) {
        return new Response('TTS upstream error', { status: 502 });
      }
      const audioBuffer = await upstream.arrayBuffer();
      return new Response(audioBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    },
  },
];

export default routes;
