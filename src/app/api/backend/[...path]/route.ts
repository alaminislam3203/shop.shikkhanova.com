import 'reflect-metadata';
import { NextRequest, NextResponse } from 'next/server';
import { getRouter } from '@/server/modules';
import { serveUpload } from '@/server/upload/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ path?: string[] }> };

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Expose-Headers': 'Authorization',
};

function getPublicCacheControl(req: NextRequest, path: string[]): string | null {
  if (req.method !== 'GET') return null;
  if (req.headers.get('authorization') || req.headers.get('Authorization')) return null;

  const joined = path.join('/').toLowerCase();
  // External OpenLibrary / ebook catalog data rarely changes — cache 5 min browser, 30 min edge
  if (joined.startsWith('ebooks/')) {
    return 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600';
  }
  // Public storefront catalog & config endpoints — cache 30s browser, 2 min edge, 10 min SWR
  if (
    joined.startsWith('products/all') ||
    joined.startsWith('products/public') ||
    joined.startsWith('products/trending') ||
    joined.startsWith('categories/public') ||
    joined.startsWith('banners') ||
    joined.startsWith('top-products') ||
    joined.startsWith('promocode/public') ||
    joined.startsWith('policies') ||
    joined === 'systemuser'
  ) {
    return 'public, max-age=30, s-maxage=120, stale-while-revalidate=600';
  }
  return null;
}

function withCors(req: NextRequest, res: Response, path: string[] = []): Response {
  const origin = req.headers.get('origin');
  const headers = new Headers(res.headers);
  if (origin) headers.set('Access-Control-Allow-Origin', origin);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  if (res.status === 200 && !headers.has('Cache-Control')) {
    const cc = getPublicCacheControl(req, path);
    if (cc) headers.set('Cache-Control', cc);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function getEdgeCache(): Cache | null {
  try {
    const c = (globalThis as any)?.caches?.default;
    return c && typeof c.match === 'function' ? (c as Cache) : null;
  } catch {
    return null;
  }
}

async function handle(req: NextRequest, ctx: Ctx) {
  const { path = [] } = await ctx.params;

  // Static uploads: /api/backend/uploads/...
  if (path[0] === 'uploads' && req.method === 'GET') {
    return serveUpload(path.slice(1).join('/'));
  }

  // Serve public GET endpoints from Cloudflare Edge Cache (caches.default) when warm
  const cacheControl = getPublicCacheControl(req, path);
  const edgeCache = cacheControl ? getEdgeCache() : null;
  const cacheKey = edgeCache ? new Request(req.url, { method: 'GET' }) : null;

  if (edgeCache && cacheKey) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        return withCors(req, cached.clone(), path);
      }
    } catch {
      // ignore edge cache read error
    }
  }

  const res = await getRouter().handle(req, path);
  const finalRes = withCors(req, res, path);

  if (edgeCache && cacheKey && finalRes.status === 200) {
    try {
      await edgeCache.put(cacheKey, finalRes.clone());
    } catch {
      // ignore edge cache write error
    }
  }

  return finalRes;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

export function OPTIONS(req: NextRequest) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
