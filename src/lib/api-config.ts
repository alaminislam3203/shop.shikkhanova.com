/**
 * API Configuration for backend integration
 *
 * Server Components / SSR  → API_BASE_URL (সরাসরি backend)
 * Client Components (browser) → NEXT_PUBLIC_API_BASE_URL (/api/backend proxy)
 */

const isServer = typeof window === 'undefined';
const DEFAULT_BACKEND_URL = 'https://merxo-hub-bakend.onrender.com';

const sanitizeUrl = (url?: string): string => {
  if (!url || !url.trim()) return DEFAULT_BACKEND_URL;
  let trimmed = url.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('/')) {
    return DEFAULT_BACKEND_URL;
  }
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    trimmed = `https://${trimmed}`;
  }
  return trimmed;
};

const rawBaseURL =
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  DEFAULT_BACKEND_URL;

const directBackendURL = sanitizeUrl(
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_DIRECT_API_URL ||
  process.env.API_BASE_URL ||
  DEFAULT_BACKEND_URL
);

const finalBaseURL = sanitizeUrl(rawBaseURL);

export const API_CONFIG = {
  baseURL: finalBaseURL,
  baseUrl: finalBaseURL,
  socketUrl: directBackendURL,
  companyId: process.env.NEXT_PUBLIC_COMPANY_ID || 'merxo-hub',
};

/**
 * Get the full API URL for an endpoint
 */
export const getApiUrl = (endpoint: string): string => {
  const base = (API_CONFIG.baseURL || DEFAULT_BACKEND_URL).replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullUrl = `${base}${path}`;
  if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
    return `${DEFAULT_BACKEND_URL}${path}`;
  }
  return fullUrl;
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

