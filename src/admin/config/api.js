/**
 * API Configuration
 *
 * This file centralizes API configuration from environment variables.
 * In Vite, environment variables must be prefixed with VITE_ to be accessible.
 *
 * Usage:
 *   import { API_BASE_URL } from '@/admin/config/api';
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  '/api/backend';

export const API_CONFIG = {
  baseUrl: API_BASE_URL,
  timeout: 30000,
  retryCount: 3,
};
