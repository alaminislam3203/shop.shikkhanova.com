export const dynamic = 'force-dynamic';

import {
  type Product,
  type PromoCode,
} from '../../../lib/api-services';
import {
  getServerProductBySlug,
  getServerProductReviews,
  getServerPublicPromocodes,
  getServerRefundPolicies,
} from '../../../server/storefront-queries';
import { API_CONFIG } from '../../../lib/api-config';
import { getServerLang } from '../../../lib/getServerLang';
import { getDictionary } from '@/i18n';
import { getProductName } from '../../../lib/language';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SHOP_SITE_NAME, SHOP_SITE_URL } from '@/lib/seoConfig';
import BreadCrumb from '../_components/Product/Breadcrumb';
import ImageGallery from '../_components/Product/ImageGallery';
import ProductDetails from '../_components/Product/ProductDetails';
import RelatedProducts from '../_components/Product/RelatedProducts';
import Tab from '../_components/Product/Tabs';
import { notFound } from 'next/navigation';
import { Review } from '../../../types/review';
import { ReturnPolicy } from '../../../types/return-policy';

interface CategoryProps {
  name: string;
  slug: string;
}
interface List {
  id: string;
  item: string;
}

interface ListItems {
  id: string;
  title: string;
  list: List[];
}
interface Block {
  id: string;
  type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
  content: string | string[];
}

interface DescriptionProps {
  id: string;
  summary: string;
  list_items: ListItems[];
  blocks?: Block[];
}
interface ImageProps {
  name: string;
  url: string;
}
interface VariantProps {
  available_quantity: number;
  id: string;
  price: number;
  size?: string;
  attributes?: Record<string, string>;
  stock_status: string;
}
interface ProductProps {
  id?: number;
  SKU: string;
  documentId: string;
  off: number;
  price: number;
  discountPrice?: number;
  title: string;
  total_sale: number;
  categories: CategoryProps[];
  description: DescriptionProps;
  images: ImageProps[];
  reviews: Review[];
  variant: VariantProps[];
  companyId?: string;
  productType?: 'physical' | 'ebook' | 'both';
  bookMeta?: Product['bookMeta'];
  samplePdfUrl?: string;
}

// Helper function to map REST API product to component format
function mapProductToComponentFormat(
  apiProduct: Product,
  reviews: Review[],
  companyId: string,
  lang: 'en' | 'bn',
): ProductProps {
  // Determine effective selling price: flash sell > discount > base
  const effectiveDiscountPrice =
    (apiProduct as any).flashSellPrice ??
    apiProduct.discountPrice ??
    apiProduct.price;

  // Calculate discount percentage based on effective discount price
  const off =
    effectiveDiscountPrice &&
    apiProduct.price &&
    effectiveDiscountPrice < apiProduct.price
      ? Math.round(
          ((apiProduct.price - effectiveDiscountPrice) / apiProduct.price) *
            100,
        )
      : 0;

  // Map images
  const images: ImageProps[] =
    apiProduct.images?.map(
      (img: { url: string; alt?: string }, index: number) => ({
        name: img.alt || `Image ${index + 1}`,
        url: img.url,
      }),
    ) || [];

  // Use real variants from backend if present, otherwise fall back to a single default variant
  const variant: VariantProps[] =
    apiProduct.hasVariants && apiProduct.variants?.length
      ? apiProduct.variants.map((v, i) => ({
          id: v.sku || `${apiProduct.id}-${i}`,
          price: Number(v.price ?? apiProduct.price),
          attributes: v.attributes,
          available_quantity: v.stock ?? 100,
          stock_status: (v.stock ?? 0) > 0 ? 'in_stock' : 'out_of_stock',
        }))
      : [
          {
            id: apiProduct.id.toString(),
            price: Number(apiProduct.price),
            size: 'Default',
            available_quantity: apiProduct.stock ?? 100,
            stock_status: apiProduct.isActive ? 'in_stock' : 'out_of_stock',
          },
        ];
  // Map category to categories array
  const categories: CategoryProps[] = apiProduct.category
    ? [
        {
          name: apiProduct.category.name,
          slug: apiProduct.category.slug,
        },
      ]
    : [];

  // Map description
  const selectedDescription =
    lang === 'bn'
      ? (apiProduct as any).description_bn || (apiProduct as any).description_en
      : (apiProduct as any).description_en || apiProduct.description;

  const description: DescriptionProps = {
    id: apiProduct.id.toString(),
    summary: (() => {
      const d = selectedDescription;
      if (!d) return '';
      if (typeof d === 'string') return d;
      if (typeof d === 'object' && d.summary) return d.summary;
      return '';
    })(),
    list_items: [], // এটা আলাদা field, পরে দরকার হলে map করবে
    blocks: (() => {
      const d = selectedDescription;
      if (!d || typeof d !== 'object') return [];
      return d.blocks || [];
    })(),
  };
  return {
    id: apiProduct.id,
    SKU: apiProduct.sku,
    documentId: apiProduct.id.toString(),
    off,
    price: Number(apiProduct.price),
    // Use flash sell price if present; otherwise fall back to normal discount
    discountPrice:
      (apiProduct as any).flashSellPrice !== undefined &&
      (apiProduct as any).flashSellPrice !== null
        ? Number((apiProduct as any).flashSellPrice)
        : apiProduct.discountPrice
          ? Number(apiProduct.discountPrice)
          : undefined,
    title: getProductName(apiProduct, lang),
    total_sale: 0, // Not available in REST API
    categories,
    description,
    images,
    reviews,
    variant,
    companyId,
    productType: apiProduct.productType,
    bookMeta: apiProduct.bookMeta,
    samplePdfUrl: apiProduct.samplePdfUrl,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const companyId = API_CONFIG.companyId;
    const apiProduct = await getServerProductBySlug(id, companyId);
    const nameEn = apiProduct.name || '';
    const nameBn = apiProduct.nameBn || '';
    const titleText =
      nameBn && nameEn && nameBn !== nameEn
        ? `${nameBn} (${nameEn})`
        : nameBn || nameEn || 'Product';
    const effectivePrice =
      (apiProduct as any).flashSellPrice ??
      apiProduct.discountPrice ??
      apiProduct.price;
    const bookMeta = apiProduct.bookMeta;
    const bookDetails = bookMeta
      ? [
          bookMeta.author ? `লেখক: ${bookMeta.author}` : '',
          bookMeta.publisher ? `প্রকাশনী: ${bookMeta.publisher}` : '',
          bookMeta.className ? `শ্রেণি: ${bookMeta.className}` : '',
          bookMeta.subject ? `বিষয়: ${bookMeta.subject}` : '',
        ]
          .filter(Boolean)
          .join(' | ')
      : '';

    const description = [
      `${titleText} কিনুন সেরা দামে (৳${effectivePrice}) Shikkha Nova Shop (শিক্ষানোভা শপ) থেকে।`,
      bookDetails,
      'সারাদেশে দ্রুত হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি সুবিধা।',
    ]
      .filter(Boolean)
      .join(' ');

    const imageUrls = (apiProduct.images || [])
      .map((img) => img.url)
      .filter(Boolean);

    const keywords = [
      nameEn,
      nameBn,
      apiProduct.sku,
      apiProduct.category?.name,
      bookMeta?.author,
      bookMeta?.publisher,
      bookMeta?.subject,
      bookMeta?.className,
      bookMeta?.isbn,
      'Shikkha Nova Shop',
      'শিক্ষানোভা শপ',
      'buy online bangladesh',
      'অনলাইনে বই কিনুন',
      'ক্যাশ অন ডেলিভারি',
    ].filter((k): k is string => Boolean(k));

    const canonicalUrl = `${SHOP_SITE_URL}/products/${encodeURIComponent(id)}`;

    return {
      title: titleText,
      description,
      keywords,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: `${titleText} | ${SHOP_SITE_NAME}`,
        description,
        url: canonicalUrl,
        type: 'website',
        images: imageUrls.length > 0 ? imageUrls : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: `${titleText} | ${SHOP_SITE_NAME}`,
        description,
        images: imageUrls.length > 0 ? imageUrls : undefined,
      },
    };
  } catch {
    return {
      title: 'Product | Shikkha Nova Shop',
    };
  }
}

const Product = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params; // here `id` will be the product slug/SKU
  const lang = await getServerLang();
  const dict = getDictionary(lang);

  let product: ProductProps;
  let returnPolicyContent = '';
  let promos: PromoCode[] = [];
  try {
    const companyId = API_CONFIG.companyId;
    // First fetch product by slug/SKU directly from DB
    const apiProduct = await getServerProductBySlug(id, companyId);

    // Then in parallel: reviews (by numeric product ID), refund policies and public promo codes
    const [apiReviews, returnPolicies, publicPromos] = await Promise.all([
      getServerProductReviews(apiProduct.id, companyId),
      getServerRefundPolicies(companyId),
      getServerPublicPromocodes(companyId),
    ]);
    const returnPolicy = (returnPolicies as ReturnPolicy[])[0];

    // Normalize reviews to component format
    const mappedReviews: Review[] = apiReviews.map(review => ({
      id: review.id,
      productId: review.productId ?? apiProduct.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      companyId: review.companyId ?? companyId,
      createdAt: review.createdAt,
      userName: review.userName ?? 'Customer',
    }));

    product = mapProductToComponentFormat(
      apiProduct,
      mappedReviews,
      companyId,
      lang,
    );

    // Filter applicable promo codes for this product
    const now = new Date();
    const activePromos = publicPromos.filter(p => {
      if (!p.isActive) return false;
      if (p.startsAt && new Date(p.startsAt) > now) return false;
      if (p.expiresAt && new Date(p.expiresAt) < now) return false;
      return true;
    });

    promos = activePromos.filter(p => {
      if (!Array.isArray(p.productIds) || p.productIds.length === 0) {
        return true; // global promo
      }
      return p.productIds.includes(apiProduct.id);
    });

    returnPolicyContent = returnPolicy?.content || '';
  } catch (error) {
    console.error('Error fetching product:', error);
    notFound();
  }

  const canonicalUrl = `${SHOP_SITE_URL}/products/${encodeURIComponent(id)}`;
  const effectivePrice = product.discountPrice ?? product.price;
  const reviewCount = product.reviews?.length || 0;
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            product.reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
            reviewCount
          ).toFixed(1),
        )
      : undefined;

  const productJsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': product.bookMeta ? ['Product', 'Book'] : 'Product',
    name: product.title,
    sku: product.SKU,
    url: canonicalUrl,
    image: product.images?.map((i) => i.url).filter(Boolean),
    description:
      product.description?.text ||
      `${product.title} - Buy online at Shikkha Nova Shop Bangladesh`,
    brand: {
      '@type': 'Brand',
      name: product.bookMeta?.publisher || 'Shikkha Nova Shop',
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'BDT',
      price: effectivePrice,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: SHOP_SITE_NAME,
      },
    },
    ...(product.bookMeta?.author
      ? { author: { '@type': 'Person', name: product.bookMeta.author } }
      : {}),
    ...(product.bookMeta?.publisher
      ? { publisher: { '@type': 'Organization', name: product.bookMeta.publisher } }
      : {}),
    ...(product.bookMeta?.isbn ? { isbn: product.bookMeta.isbn } : {}),
    ...(product.bookMeta?.pages ? { numberOfPages: product.bookMeta.pages } : {}),
    ...(avgRating && reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            reviewCount,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SHOP_SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${SHOP_SITE_URL}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <Suspense
      fallback={
        <div className="min-h-[300px] flex items-center justify-center">
          <p className="text-sm text-gray-600">{dict.productPage?.loading || 'Loading...'}</p>
        </div>
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="min-h-screen bg-white">
        <section className="max-w-7xl mx-auto px-5 py-8 md:py-10">
          <div className="flex flex-col gap-5">
            {/* top breadcrumb / header section */}
            <div className="flex flex-col gap-2">
              <BreadCrumb title={product?.title} />
            </div>

            {/* main product section */}
            <div className="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,1.05fr),minmax(0,1fr)]">
              {/* image gallery */}
              <div className="rounded-2xl border border-gray-200 bg-white/90 p-3 md:p-4 flex items-center justify-center">
                <ImageGallery images={product?.images} off={product?.off} />
              </div>

              {/* product details */}
              <div className="rounded-2xl border border-gray-200 bg-white/90 p-4 md:p-5 lg:p-6">
                <ProductDetails product={product} promos={promos} />
              </div>
            </div>

            {/* description / additional info / reviews / return policies */}
            <div
              id="return-policy"
              className="rounded-2xl border border-gray-200 bg-white/90 sm:p-5 p-3 mt-2 overflow-hidden"
            >
              <Tab
                product={product}
                returnPolicyContent={returnPolicyContent}
              />
            </div>

            {/* related products */}
            <div className="mt-4">
              <RelatedProducts id={id} />
            </div>
          </div>
        </section>
      </div>
    </Suspense>
  );
};

export default Product;
