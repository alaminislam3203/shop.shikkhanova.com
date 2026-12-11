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

function withCors(req: NextRequest, res: Response): Response {
  const origin = req.headers.get('origin');
  const headers = new Headers(res.headers);
  if (origin) headers.set('Access-Control-Allow-Origin', origin);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

async function handle(req: NextRequest, ctx: Ctx) {
  const { path = [] } = await ctx.params;

  // Static uploads: /api/backend/uploads/...
  if (path[0] === 'uploads' && req.method === 'GET') {
    return serveUpload(path.slice(1).join('/'));
  }

  const res = await getRouter().handle(req, path);
  return withCors(req, res);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

export function OPTIONS(req: NextRequest) {
  return withCors(req, new NextResponse(null, { status: 204 }));
}
