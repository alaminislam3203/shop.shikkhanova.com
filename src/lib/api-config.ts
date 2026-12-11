/**
 * API Configuration for backend integration
 *
 * Server Components / SSR  → API_BASE_URL (সরাসরি backend)
 * Client Components (browser) → NEXT_PUBLIC_API_BASE_URL (/api/backend proxy)
 */

const isServer = typeof window === 'undefined';

/**
 * Backend is built into this Next.js app at `/api/backend`.
 * - Browser: relative `/api/backend` (same origin)
 * - Server (SSR / route handlers): absolute URL is required, built from
 *   API_BASE_URL, or NEXTAUTH_URL / VERCEL_URL / localhost + `/api/backend`.
 */
const BACKEND_PATH = '/api/backend';

const isLocalUrl = (url?: string): boolean =>
  Boolean(url && /(?:localhost|127\.0\.0\.1)/i.test(url));

const serverOrigin = (): string => {
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  const fromEnv = process.env.NEXTAUTH_URL || process.env.FRONTEND_URL;
  if (fromEnv && !(process.env.NODE_ENV === 'production' && vercelUrl && isLocalUrl(fromEnv))) {
    return fromEnv.replace(/\/+$/, '');
  }
  if (vercelUrl) return vercelUrl;
  return `http://localhost:${process.env.PORT || 3000}`;
};

const DEFAULT_BACKEND_URL = isServer ? `${serverOrigin()}${BACKEND_PATH}` : BACKEND_PATH;

const sanitizeUrl = (url?: string): string => {
  if (!url || !url.trim()) return DEFAULT_BACKEND_URL;
  let trimmed = url.trim().replace(/\/+$/, '');
  if (isServer && process.env.NODE_ENV === 'production' && process.env.VERCEL_URL && isLocalUrl(trimmed)) {
    return DEFAULT_BACKEND_URL;
  }
  if (trimmed.startsWith('/')) {
    // Relative path works in the browser; on the server prefix with origin.
    return isServer ? `${serverOrigin()}${trimmed}` : trimmed;
  }
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    trimmed = `https://${trimmed}`;
  }
  return trimmed;
};

const rawBaseURL = isServer
  ? process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL
  : process.env.NEXT_PUBLIC_API_BASE_URL;

const directBackendURL = sanitizeUrl(
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_DIRECT_API_URL ||
  rawBaseURL
);

const finalBaseURL = sanitizeUrl(rawBaseURL);

export const API_CONFIG = {
  baseURL: finalBaseURL,
  baseUrl: finalBaseURL,
  socketUrl: directBackendURL,
  companyId: process.env.NEXT_PUBLIC_COMPANY_ID || 'COMP-000001',
};

/**
 * Get the full API URL for an endpoint
 */
export const getApiUrl = (endpoint: string): string => {
  const base = (API_CONFIG.baseURL || DEFAULT_BACKEND_URL).replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
};

/**
 * Get headers for API requests with authentication
 */
export const getApiHeaders = (token?: string): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (typeof window !== 'undefined' && window.location.hostname.includes('ngrok')) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

