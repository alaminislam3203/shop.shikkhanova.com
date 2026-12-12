import axios from 'axios';
import { getAllDistricts as getGeoAllDistricts, getThanasByDistrict as getGeoThanasByDistrict } from 'bangladesh-geo-data';
import { HttpError } from '@/server/http/errors';
import type { RouteContext, RouteDef } from '@/server/http/router';

const STEADFAST_API_URL = 'https://portal.packzy.com/api/v1';

function getSteadfastHeaders(ctx: RouteContext): Record<string, string> {
  const apiKey =
    ctx.req.headers.get('api-key') ||
    ctx.req.headers.get('Api-Key') ||
    process.env.STEADFAST_API_KEY ||
    process.env.NEXT_PUBLIC_STEADFAST_API_KEY ||
    '';
  const secretKey =
    ctx.req.headers.get('secret-key') ||
    ctx.req.headers.get('Secret-Key') ||
    process.env.STEADFAST_SECRET_KEY ||
    process.env.NEXT_PUBLIC_STEADFAST_SECRET_KEY ||
    '';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (apiKey) headers['Api-Key'] = apiKey;
  if (secretKey) headers['Secret-Key'] = secretKey;
  return headers;
}

function buildDynamicPoliceStations() {
  const districts = getGeoAllDistricts();
  return districts.map((dist, idx) => {
    const thanas = getGeoThanasByDistrict(dist.id);
    return {
      id: Number(dist.id) || idx + 1,
      name: dist.name,
      search_tags: [dist.name, dist.nameBn].filter(Boolean).join(', '),
      police_stations: thanas.map((thana) => ({
        id: thana.id,
        name: thana.name,
        bn_name: thana.nameBn,
        type: thana.type,
      })),
    };
  });
}

async function proxySteadfast(
  ctx: RouteContext,
  method: 'GET' | 'POST',
  endpoint: string,
  body?: unknown,
) {
  try {
    const response = await axios({
      method,
      url: `${STEADFAST_API_URL}${endpoint}`,
      headers: getSteadfastHeaders(ctx),
      data: body,
      timeout: 15000,
    });
    return response.data;
  } catch (err: any) {
    const status = err?.response?.status || 502;
    const data = err?.response?.data;
    const message =
      (typeof data === 'object' && data?.message) ||
      err?.message ||
      'Steadfast API request failed';
    throw new HttpError(status, message, data);
  }
}

const routes: RouteDef[] = [
  {
    method: 'GET',
    path: '/courier/steadfast/get_balance',
    handler: async (ctx) => {
      try {
        return await proxySteadfast(ctx, 'GET', '/get_balance');
      } catch (err: any) {
        // Return a safe fallback instead of breaking the Steadfast dashboard when keys are demo/unconfigured
        if (err instanceof HttpError && (err.status === 401 || err.status === 403 || err.status === 404)) {
          return {
            status: 200,
            current_balance: 0,
            configured: false,
            message: err.message,
          };
        }
        return {
          status: 200,
          current_balance: 0,
          configured: false,
          message: err?.message || 'Unable to fetch Steadfast balance',
        };
      }
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/police_stations',
    handler: async (ctx) => {
      try {
        const data = await proxySteadfast(ctx, 'GET', '/police_stations');
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.police_stations)
            ? data.police_stations
            : Array.isArray(data?.data)
              ? data.data
              : [];
        if (list.length > 0) {
          return data;
        }
      } catch {
        // Fallback to dynamic bangladesh-geojson upazila/thana dataset
      }
      return buildDynamicPoliceStations();
    },
  },
  {
    method: 'POST',
    path: '/courier/steadfast/create_order',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body();
      return proxySteadfast(ctx, 'POST', '/create_order', body);
    },
  },
  {
    method: 'POST',
    path: '/courier/steadfast/create_order/bulk-order',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body();
      return proxySteadfast(ctx, 'POST', '/create_order/bulk-order', body);
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/status_by_cid/:id',
    handler: async (ctx) => {
      return proxySteadfast(ctx, 'GET', `/status_by_cid/${encodeURIComponent(ctx.params.id)}`);
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/status_by_invoice/:id',
    handler: async (ctx) => {
      return proxySteadfast(ctx, 'GET', `/status_by_invoice/${encodeURIComponent(ctx.params.id)}`);
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/status_by_trackingcode/:id',
    handler: async (ctx) => {
      return proxySteadfast(
        ctx,
        'GET',
        `/status_by_trackingcode/${encodeURIComponent(ctx.params.id)}`,
      );
    },
  },
  {
    method: 'POST',
    path: '/courier/steadfast/create_return_request',
    status: 200,
    handler: async (ctx) => {
      const body = await ctx.body();
      return proxySteadfast(ctx, 'POST', '/create_return_request', body);
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/get_return_requests',
    handler: async (ctx) => {
      try {
        return await proxySteadfast(ctx, 'GET', '/get_return_requests');
      } catch {
        return [];
      }
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/get_return_request/:id',
    handler: async (ctx) => {
      return proxySteadfast(
        ctx,
        'GET',
        `/get_return_request/${encodeURIComponent(ctx.params.id)}`,
      );
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/payments',
    handler: async (ctx) => {
      try {
        return await proxySteadfast(ctx, 'GET', '/payments');
      } catch {
        return [];
      }
    },
  },
  {
    method: 'GET',
    path: '/courier/steadfast/payments/:id',
    handler: async (ctx) => {
      return proxySteadfast(ctx, 'GET', `/payments/${encodeURIComponent(ctx.params.id)}`);
    },
  },
  // Pathao Courier Proxy (/courier/pathao/*)
  {
    method: 'GET',
    path: '/courier/pathao/*',
    handler: async (ctx) => {
      const subPath = ctx.req.nextUrl.pathname.replace(/^\/api\/backend\/courier\/pathao/, '') || '/';
      const qs = ctx.query.toString();
      const url = `https://hermes-api.pathao.com/api/v1${subPath}${qs ? `?${qs}` : ''}`;
      const auth = ctx.req.headers.get('authorization');
      try {
        const res = await axios.get(url, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(auth ? { Authorization: auth } : {}),
          },
          timeout: 15000,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status || 502;
        const data = err?.response?.data;
        throw new HttpError(status, data?.message || err?.message || 'Pathao API error', data);
      }
    },
  },
  {
    method: 'POST',
    path: '/courier/pathao/*',
    status: 200,
    handler: async (ctx) => {
      const subPath = ctx.req.nextUrl.pathname.replace(/^\/api\/backend\/courier\/pathao/, '') || '/';
      const url = `https://hermes-api.pathao.com/api/v1${subPath}`;
      const auth = ctx.req.headers.get('authorization');
      const body = await ctx.body();
      try {
        const res = await axios.post(url, body, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(auth ? { Authorization: auth } : {}),
          },
          timeout: 15000,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status || 502;
        const data = err?.response?.data;
        throw new HttpError(status, data?.message || err?.message || 'Pathao API error', data);
      }
    },
  },
  // RedX Courier Proxy (/courier/redx/*)
  {
    method: 'GET',
    path: '/courier/redx/*',
    handler: async (ctx) => {
      const subPath = ctx.req.nextUrl.pathname.replace(/^\/api\/backend\/courier\/redx/, '') || '/';
      const qs = ctx.query.toString();
      const sandbox = ctx.req.headers.get('x-redx-sandbox') !== 'false';
      const base = sandbox
        ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
        : 'https://openapi.redx.com.bd/v1.0.0-beta';
      const token = ctx.req.headers.get('api-access-token') || '';
      try {
        const res = await axios.get(`${base}${subPath}${qs ? `?${qs}` : ''}`, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token ? { 'API-ACCESS-TOKEN': token } : {}),
          },
          timeout: 15000,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status || 502;
        const data = err?.response?.data;
        throw new HttpError(status, data?.message || err?.message || 'RedX API error', data);
      }
    },
  },
  {
    method: 'POST',
    path: '/courier/redx/*',
    status: 200,
    handler: async (ctx) => {
      const subPath = ctx.req.nextUrl.pathname.replace(/^\/api\/backend\/courier\/redx/, '') || '/';
      const sandbox = ctx.req.headers.get('x-redx-sandbox') !== 'false';
      const base = sandbox
        ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
        : 'https://openapi.redx.com.bd/v1.0.0-beta';
      const token = ctx.req.headers.get('api-access-token') || '';
      const body = await ctx.body();
      try {
        const res = await axios.post(`${base}${subPath}`, body, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token ? { 'API-ACCESS-TOKEN': token } : {}),
          },
          timeout: 15000,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status || 502;
        const data = err?.response?.data;
        throw new HttpError(status, data?.message || err?.message || 'RedX API error', data);
      }
    },
  },
  {
    method: 'PATCH',
    path: '/courier/redx/*',
    handler: async (ctx) => {
      const subPath = ctx.req.nextUrl.pathname.replace(/^\/api\/backend\/courier\/redx/, '') || '/';
      const sandbox = ctx.req.headers.get('x-redx-sandbox') !== 'false';
      const base = sandbox
        ? 'https://sandbox.redx.com.bd/v1.0.0-beta'
        : 'https://openapi.redx.com.bd/v1.0.0-beta';
      const token = ctx.req.headers.get('api-access-token') || '';
      const body = await ctx.body();
      try {
        const res = await axios.patch(`${base}${subPath}`, body, {
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token ? { 'API-ACCESS-TOKEN': token } : {}),
          },
          timeout: 15000,
        });
        return res.data;
      } catch (err: any) {
        const status = err?.response?.status || 502;
        const data = err?.response?.data;
        throw new HttpError(status, data?.message || err?.message || 'RedX API error', data);
      }
    },
  },
  // Fraud Checker Proxy
  {
    method: 'GET',
    path: '/courier/fraud-check',
    handler: async (ctx) => {
      const phone = ctx.query.get('phone')?.trim();
      if (!phone) {
        return { success: false, message: 'Phone number is required' };
      }
      try {
        const res = await axios.get(
          `https://fraudchecker.link/free-fraud-checker-bd/api/search.php?phone=${encodeURIComponent(phone)}`,
          { timeout: 15000 },
        );
        return res.data;
      } catch (err: any) {
        return {
          success: false,
          message: err?.message || 'Fraud check request failed',
        };
      }
    },
  },
];

export default routes;
