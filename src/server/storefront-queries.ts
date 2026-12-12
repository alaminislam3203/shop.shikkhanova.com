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
  try {
    const banners = await findAllBanners(resolveCid(companyId), 'hero');
    return toPlain(banners) as unknown as Banner[];
  } catch (err) {
    console.error('getServerBanners failed:', err);
    return [];
  }
}

export async function getServerOfferCards(companyId?: string): Promise<any[]> {
  try {
    const banners = await findAllBanners(resolveCid(companyId), 'offer_card');
    return toPlain(banners).filter((b: any) => b.isActive !== false);
  } catch (err) {
    console.error('getServerOfferCards failed:', err);
    return [];
  }
}

export async function getServerCategories(companyId?: string): Promise<Category[]> {
  try {
    const categories = await findPublicCategories(resolveCid(companyId));
    return toPlain(categories) as unknown as Category[];
  } catch (err) {
    console.error('getServerCategories failed:', err);
    return [];
  }
}

export async function getServerProducts(companyId?: string): Promise<Product[]> {
  try {
    const products = await findAllProducts(resolveCid(companyId));
    return products.map(normalizeProduct);
  } catch (err) {
    console.error('getServerProducts failed:', err);
    return [];
  }
}

export async function getServerFlashSaleProducts(
  companyId?: string,
): Promise<Product[]> {
  try {
    const products = await getActiveFlashSellProducts(resolveCid(companyId));
    return products.map(normalizeProduct);
  } catch (err) {
    console.error('getServerFlashSaleProducts failed:', err);
    return [];
  }
}

export async function getServerTrendingProducts(
  days = 30,
  limit = 10,
  companyId?: string,
): Promise<Product[]> {
  try {
    const products = await findTrendingProducts(
      resolveCid(companyId),
      days,
      limit,
    );
    return products.map(normalizeProduct);
  } catch (err) {
    console.error('getServerTrendingProducts failed:', err);
    return [];
  }
}

export async function getServerTopProducts(
  companyId?: string,
): Promise<TopProductsSection | null> {
  try {
    const section = await getTopProductsPublic(resolveCid(companyId));
    return toPlain(section) as unknown as TopProductsSection;
  } catch (err) {
    console.error('getServerTopProducts failed:', err);
    return null;
  }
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
  try {
    const reviews = await findReviewsByProduct(productId, resolveCid(companyId));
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
}

export async function getServerRefundPolicies(
  companyId?: string,
): Promise<ReturnPolicy[]> {
  try {
    const policies = await findAllPolicies(RefundPolicy, resolveCid(companyId));
    return toPlain(policies) as unknown as ReturnPolicy[];
  } catch (err) {
    console.error('getServerRefundPolicies failed:', err);
    return [];
  }
}

export async function getServerPublicPromocodes(
  companyId?: string,
): Promise<PromoCode[]> {
  try {
    const promos = await findPublicPromocodes(resolveCid(companyId));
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
}
