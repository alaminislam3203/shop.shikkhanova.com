import 'reflect-metadata';
import NextAuth from 'next-auth';
import { getAuthOptions } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Build NextAuth options at request time so Cloudflare Workers secrets
// (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NEXTAUTH_SECRET) are always loaded.
async function handler(req: Request, ctx: unknown) {
  const nextAuthHandler = NextAuth(getAuthOptions());
  return nextAuthHandler(req, ctx);
}

export { handler as GET, handler as POST };
