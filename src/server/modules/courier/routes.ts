import axios from 'axios';
import { getDistricts, getDivisions, getUpazilasByDistrict } from 'bangladesh-geojson';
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
  const divisions = getDivisions();
  const divisionMap = new Map<string, { name: string; bn_name: string }>();
  for (const div of divisions) {
    divisionMap.set(String(div.id), { name: div.name, bn_name: div.bn_name });
  }

  const districts = getDistricts();
  const stations: Array<{
    id: number;
    name: string;
    thana: string;
    bn_name: string;
    district: string;
    district_bn: string;
    division: string;
    division_bn: string;
    is_active: boolean;
  }> = [];

  let idx = 1;
  for (const dist of districts) {
    const divInfo = divisionMap.get(String(dist.division_id));
    const upazilas = getUpazilasByDistrict(dist.id);
    for (const upz of upazilas) {
      stations.push({
        id: idx++,
        name: upz.name,
        thana: upz.name,
        bn_name: upz.bn_name,
        district: dist.name,
        district_bn: dist.bn_name,
        division: divInfo?.name || '',
        division_bn: divInfo?.bn_name || '',
        is_active: true,
      });
    }
  }
  return stations;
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
];

export default routes;
