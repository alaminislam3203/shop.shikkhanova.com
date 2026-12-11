import { NextRequest, NextResponse } from 'next/server';
import { HttpError } from './response';
import { AuthUser, getAuthContext } from '../auth/jwt';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RouteContext {
  req: NextRequest;
  /** Path params, e.g. `/products/:id` -> { id: '5' } */
  params: Record<string, string>;
  /** URL query params */
  query: URLSearchParams;
  /** Lazily parsed JSON body (returns {} for empty / invalid JSON). */
  body: <T = any>() => Promise<T>;
  /** Lazily parsed multipart form data. */
  formData: () => Promise<FormData>;
  /** Authenticated user from Bearer token, or null (cached per request). */
  auth: () => Promise<AuthUser | null>;
  /**
   * companyId resolution (same order as NestJS @CompanyId()):
   * query.companyId > x-company-id header > auth user's companyId.
   */
  companyId: () => Promise<string | undefined>;
}

/**
 * Handler may return:
 * - a `Response` / `NextResponse` (sent as-is)
 * - any other value (serialized as JSON; status 201 for POST, 200 otherwise — same as NestJS defaults)
 * - `undefined` / `null` (empty 200/201 response)
 * Throw `HttpError` (or helpers in ./errors) for error responses.
 */
export type RouteHandler = (ctx: RouteContext) => Promise<unknown> | unknown;

export interface RouteDef {
  method: HttpMethod;
  /** Express-style path without the `/api/backend` prefix, e.g. `/products/:id` */
  path: string;
  handler: RouteHandler;
  /** Override default success status code (Nest @HttpCode). */
  status?: number;
}

interface CompiledRoute extends RouteDef {
  segments: string[];
  score: number;
}

function splitPath(path: string): string[] {
  return path.split('/').filter(Boolean);
}

function compile(route: RouteDef): CompiledRoute {
  const segments = splitPath(route.path);
  // Static segments rank higher than params so `/products/trending` beats `/products/:id`.
  let score = 0;
  segments.forEach((seg, i) => {
    const weight = Math.pow(10, Math.max(0, 8 - i));
    score += seg.startsWith(':') || seg === '*' ? weight : weight * 2;
  });
  return { ...route, segments, score };
}

function match(
  route: CompiledRoute,
  segments: string[],
): Record<string, string> | null {
  const last = route.segments[route.segments.length - 1];
  const wildcard = last === '*';
  if (!wildcard && route.segments.length !== segments.length) return null;
  if (wildcard && segments.length < route.segments.length - 1) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < route.segments.length; i++) {
    const rs = route.segments[i];
    if (rs === '*') {
      params['*'] = segments.slice(i).map(decodeURIComponent).join('/');
      return params;
    }
    const s = segments[i];
    if (rs.startsWith(':')) {
      params[rs.slice(1)] = decodeURIComponent(s);
    } else if (rs !== s) {
      return null;
    }
  }
  return params;
}

export class ApiRouter {
  private routes: CompiledRoute[] = [];

  register(routes: RouteDef[]) {
    this.routes.push(...routes.map(compile));
    this.routes.sort((a, b) => b.score - a.score);
  }

  async handle(req: NextRequest, pathSegments: string[]): Promise<Response> {
    const method = req.method.toUpperCase() as HttpMethod;
    const segments = pathSegments.filter(Boolean);

    let pathMatched = false;
    for (const route of this.routes) {
      const params = match(route, segments);
      if (!params) continue;
      pathMatched = true;
      if (route.method !== method) continue;
      return this.execute(route, req, params);
    }

    const path = '/' + segments.join('/');
    if (pathMatched) {
      return NextResponse.json(
        { statusCode: 405, message: `Cannot ${method} ${path}`, error: 'Method Not Allowed' },
        { status: 405 },
      );
    }
    return NextResponse.json(
      { statusCode: 404, message: `Cannot ${method} ${path}`, error: 'Not Found' },
      { status: 404 },
    );
  }

  private async execute(
    route: CompiledRoute,
    req: NextRequest,
    params: Record<string, string>,
  ): Promise<Response> {
    const url = new URL(req.url);
    let bodyCache: Promise<any> | undefined;
    let formCache: Promise<FormData> | undefined;
    let authCache: Promise<AuthUser | null> | undefined;

    const ctx: RouteContext = {
      req,
      params,
      query: url.searchParams,
      body: <T>() => {
        if (!bodyCache) {
          bodyCache = req
            .text()
            .then((t) => (t ? JSON.parse(t) : {}))
            .catch(() => ({}));
        }
        return bodyCache as Promise<T>;
      },
      formData: () => {
        if (!formCache) formCache = req.formData();
        return formCache;
      },
      auth: () => {
        if (!authCache) authCache = getAuthContext(req).catch(() => null);
        return authCache;
      },
      companyId: async () => {
        const fromQuery = url.searchParams.get('companyId')?.trim();
        if (fromQuery) return fromQuery;
        const fromHeader = req.headers.get('x-company-id')?.trim();
        if (fromHeader) return fromHeader;
        const user = await ctx.auth();
        return user?.companyId;
      },
    };

    try {
      const result = await route.handler(ctx);
      if (result instanceof Response) return result;
      const status = route.status ?? (route.method === 'POST' ? 201 : 200);
      if (result === undefined || result === null) {
        return new NextResponse(null, { status });
      }
      return NextResponse.json(result, { status });
    } catch (err) {
      return errorToResponse(err);
    }
  }
}

export function errorToResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return NextResponse.json(
      {
        statusCode: err.statusCode,
        message: err.message,
        error: statusText(err.statusCode),
      },
      { status: err.statusCode },
    );
  }
  console.error('[API Error]', err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  return NextResponse.json(
    { statusCode: 500, message, error: 'Internal Server Error' },
    { status: 500 },
  );
}

function statusText(code: number): string {
  switch (code) {
    case 400: return 'Bad Request';
    case 401: return 'Unauthorized';
    case 403: return 'Forbidden';
    case 404: return 'Not Found';
    case 409: return 'Conflict';
    case 422: return 'Unprocessable Entity';
    default: return 'Error';
  }
}
