import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { loginOrCreateGoogleUser } from '@/server/modules/users/service';
import { verifyJwt } from '@/server/auth/jwt';

const companyId = process.env.NEXT_PUBLIC_COMPANY_ID || 'COMP-000001';

export function getAuthOptions(): NextAuthOptions {
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  return {
    secret: process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET,
    session: {
      strategy: 'jwt',
      maxAge: 7 * 24 * 60 * 60, // 7 days session lifetime
      updateAge: 24 * 60 * 60, // refresh every 24 hours
    },
    jwt: {
      maxAge: 7 * 24 * 60 * 60,
    },
    cookies: {
      sessionToken: {
        name:
          process.env.NODE_ENV === 'production'
            ? '__Secure-next-auth.session-token'
            : 'next-auth.session-token',
        options: {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: process.env.NODE_ENV === 'production',
        },
      },
    },
    pages: {
      signIn: '/login',
    },
    providers: [
      ...(googleClientId && googleClientSecret
        ? [
            GoogleProvider({
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            }),
          ]
        : []),
    ],
    callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'google') return true;
      const email = user?.email?.trim().toLowerCase();
      if (!email) return '/login?error=OAuthCallback';

      try {
        await loginOrCreateGoogleUser({
          email,
          name: user.name || undefined,
          avatar: user.image || undefined,
          companyId,
        });
        return true;
      } catch (err: any) {
        if (err?.message === 'AccountSuspended') {
          return '/login?error=AccountSuspended';
        }
        console.error('Google signIn error:', err);
        return '/login?error=OAuthCallback';
      }
    },
    async jwt({ token, user, account }) {
      let needsRefresh = account?.provider === 'google' && Boolean(user?.email);

      // If existing backendAccessToken is missing, expired, or signed with an old secret, re-mint it
      if (!needsRefresh && token?.email) {
        const existingToken = (token as any).backendAccessToken as string | undefined;
        if (!existingToken) {
          needsRefresh = true;
        } else {
          try {
            verifyJwt(existingToken);
          } catch {
            needsRefresh = true;
          }
        }
      }

      const emailToSync = user?.email || (token?.email as string | undefined);
      if (needsRefresh && emailToSync) {
        try {
          const result = await loginOrCreateGoogleUser({
            email: emailToSync,
            name: user?.name || (token?.name as string | undefined) || undefined,
            avatar: user?.image || (token?.picture as string | undefined) || undefined,
            companyId,
          });
          (token as any).backendAccessToken = result.accessToken;
          (token as any).backendUser = result.user;
        } catch (err) {
          console.error('Google jwt callback error:', err);
        }
      }
      return token;
    },
    async session({ session, token }) {
      (session as any).accessToken = (token as any).backendAccessToken;
      (session as any).backendUser = (token as any).backendUser;
      return session;
    },
  },
  };
}

export const authOptions: NextAuthOptions = getAuthOptions();
