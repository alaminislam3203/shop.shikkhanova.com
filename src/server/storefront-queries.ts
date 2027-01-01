import 'reflect-metadata';
import { RefundPolicy } from '@/server/entities';
import { findAllBanners } from '@/server/modules/banner/service';
import { findPublicCategories } from '@/server/modules/category/service';
import { findAllPolicies } from '@/server/modules/policies/service';
import {
  findAllProducts,
  findTrendingProducts,
  getActiveFlashSellProducts,
} from '@/server/modules/products/service';
import { findPublicPromocodes } from '@/server/modules/promocode/service';
import { findReviewsByProduct } from '@/server/modules/reviews/service';
import { getTopProductsPublic } from '@/server/modules/top-products/service';
import type { Banner, Product, PromoCode, TopProductsSection } from '@/lib/api-services';
import type { Category } from '@/types/category';
import type { ReturnPolicy } from '@/types/return-policy';
import type { Review } from '@/types/review';

const DEFAULT_COMPANY_ID = process.env.NEXT_PUBLIC_COMPANY_ID || 'COMP-000001';

// L1 in-memory TTL cache + L2 Cloudflare Workers Edge Cache (caches.default) + in-flight deduplication.
// Shared across all Worker isolates in the same Cloudflare POP (e.g. Dhaka/Singapore) so cold isolates
// return storefront data in ~5ms without waiting on a cross-region Neon Postgres TCP+TLS handshake.
const CACHE_TTL_MS = 120_000; // 120s for storefront catalog/banners/categories
const REVIEW_CACHE_TTL_MS = 45_000; // 45s for product reviews

const globalForStorefrontCache = globalThis as unknown as {
  __snShopQueryCache?: Map<string, { data: unknown; expiresAt: number }>;
  __snShopQueryInflight?: Map<string, Promise<unknown>>;
};

const queryCache =
  globalForStorefrontCache.__snShopQueryCache ??
  (globalForStorefrontCache.__snShopQueryCache = new Map());
const queryInflight =
  globalForStorefrontCache.__snShopQueryInflight ??
  (globalForStorefrontCache.__snShopQueryInflight = new Map());

function getEdgeCache(): Cache | null {
  try {
    const c = (globalThis as any)?.caches?.default;
    return c && typeof c.match === 'function' ? (c as Cache) : null;
  } catch {
    return null;
  }
}

function edgeCacheRequest(key: string): Request {
  return new Request(`https://storefront-cache.shikkhanova.internal/${encodeURIComponent(key)}`);
}

async function cachedServerQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = CACHE_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const hit = queryCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.data as T;
  }

  const inflight = queryInflight.get(key);
  if (inflight) {
    return inflight as Promise<T>;
  }

  const promise = (async () => {
    // Check L2 Cloudflare Edge Cache (shared across isolates in the POP)
    const edgeCache = getEdgeCache();
    if (edgeCache) {
      try {
        const cachedResp = await edgeCache.match(edgeCacheRequest(key));
        if (cachedResp) {
          const parsed = (await cachedResp.json()) as T;
          queryCache.set(key, {
            data: parsed,
            expiresAt: Date.now() + ttlMs,
          });
          return parsed;
        }
      } catch {
        // ignore edge cache read errors
      }
    }

    const data = await fetcher();
    const isEmpty =
      data == null || (Array.isArray(data) && data.length === 0);
    const effectiveTtlMs = isEmpty ? Math.min(ttlMs, 10_000) : ttlMs;
    queryCache.set(key, {
      data,
      expiresAt: Date.now() + effectiveTtlMs,
    });

    if (edgeCache && !isEmpty) {
      try {
        const ttlSec = Math.max(10, Math.floor(effectiveTtlMs / 1000));
        await edgeCache.put(
          edgeCacheRequest(key),
          new Response(JSON.stringify(data), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': `public, max-age=${ttlSec}`,
            },
          }),
        );
      } catch {
        // ignore edge cache write errors
      }
    }

    return data;
  })().finally(() => {
    queryInflight.delete(key);
  });

  queryInflight.set(key, promise);
  return promise;
}

function resolveCid(companyId?: string): string {
  return companyId || DEFAULT_COMPANY_ID;
}

function toPlain<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function normalizeProduct(raw: any): Product {
  const plain = toPlain(raw);
  return {
    ...plain,
    price: Number(plain.price ?? 0),
    discountPrice:
      plain.discountPrice !== null && plain.discountPrice !== undefined
        ? Number(plain.discountPrice)
        : undefined,
    flashSellPrice:
      plain.flashSellPrice !== null && plain.flashSellPrice !== undefined
        ? Number(plain.flashSellPrice)
        : undefined,
    stock:
      plain.stock !== null && plain.stock !== undefined
        ? Number(plain.stock)
        : undefined,
  };
}

export async function getServerBanners(companyId?: string): Promise<Banner[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`banners:hero:${cid}`, async () => {
    try {
      const banners = await findAllBanners(cid, 'hero');
      return toPlain(banners) as unknown as Banner[];
    } catch (err) {
      console.error('getServerBanners failed:', err);
      return [];
    }
  });
}

export async function getServerOfferCards(companyId?: string): Promise<any[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`banners:offer:${cid}`, async () => {
    try {
      const banners = await findAllBanners(cid, 'offer_card');
      return toPlain(banners).filter((b: any) => b.isActive !== false);
    } catch (err) {
      console.error('getServerOfferCards failed:', err);
      return [];
    }
  });
}

export async function getServerCategories(companyId?: string): Promise<Category[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`categories:public:${cid}`, async () => {
    try {
      const categories = await findPublicCategories(cid);
      return toPlain(categories) as unknown as Category[];
    } catch (err) {
      console.error('getServerCategories failed:', err);
      return [];
    }
  });
}

export async function getServerProducts(companyId?: string): Promise<Product[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`products:all:${cid}`, async () => {
    try {
      const products = await findAllProducts(cid);
      return products.map(normalizeProduct);
    } catch (err) {
      console.error('getServerProducts failed:', err);
      return [];
    }
  });
}

export async function getServerFlashSaleProducts(
  companyId?: string,
): Promise<Product[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`products:flash:${cid}`, async () => {
    try {
      const products = await getActiveFlashSellProducts(cid);
      return products.map(normalizeProduct);
    } catch (err) {
      console.error('getServerFlashSaleProducts failed:', err);
      return [];
    }
  });
}

export async function getServerTrendingProducts(
  days = 30,
  limit = 10,
  companyId?: string,
): Promise<Product[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`products:trending:${cid}:${days}:${limit}`, async () => {
    try {
      const products = await findTrendingProducts(cid, days, limit);
      return products.map(normalizeProduct);
    } catch (err) {
      console.error('getServerTrendingProducts failed:', err);
      return [];
    }
  });
}

export async function getServerTopProducts(
  companyId?: string,
): Promise<TopProductsSection | null> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`top-products:${cid}`, async () => {
    try {
      const section = await getTopProductsPublic(cid);
      return toPlain(section) as unknown as TopProductsSection;
    } catch (err) {
      console.error('getServerTopProducts failed:', err);
      return null;
    }
  });
}

export async function getServerProductBySlug(
  slug: string,
  companyId?: string,
): Promise<Product> {
  const products = await getServerProducts(resolveCid(companyId));
  const matched =
    products.find((p) => p.sku === slug) ||
    products.find((p) => String(p.id) === slug);

  if (!matched) {
    throw new Error(`Product not found for slug: ${slug}`);
  }
  return matched;
}

export async function getServerProductReviews(
  productId: number,
  companyId?: string,
): Promise<Review[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(
    `reviews:${cid}:${productId}`,
    async () => {
      try {
        const reviews = await findReviewsByProduct(productId, cid);
        return reviews.map((r: any) => {
          const plain = toPlain(r);
          return {
            ...plain,
            userName: plain.user?.name || 'Customer',
          } as Review;
        });
      } catch (err) {
        console.error('getServerProductReviews failed:', err);
        return [];
      }
    },
    REVIEW_CACHE_TTL_MS,
  );
}

export async function getServerRefundPolicies(
  companyId?: string,
): Promise<ReturnPolicy[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`policies:refund:${cid}`, async () => {
    try {
      const policies = await findAllPolicies(RefundPolicy, cid);
      return toPlain(policies) as unknown as ReturnPolicy[];
    } catch (err) {
      console.error('getServerRefundPolicies failed:', err);
      return [];
    }
  });
}

export async function getServerPublicPromocodes(
  companyId?: string,
): Promise<PromoCode[]> {
  const cid = resolveCid(companyId);
  return cachedServerQuery(`promocodes:public:${cid}`, async () => {
    try {
      const promos = await findPublicPromocodes(cid);
      return toPlain(promos).map((p: any) => ({
        ...p,
        discountValue: Number(p.discountValue ?? 0),
        minOrderAmount:
          p.minOrderAmount !== null && p.minOrderAmount !== undefined
            ? Number(p.minOrderAmount)
            : undefined,
      })) as PromoCode[];
    } catch (err) {
      console.error('getServerPublicPromocodes failed:', err);
      return [];
    }
  });
}
