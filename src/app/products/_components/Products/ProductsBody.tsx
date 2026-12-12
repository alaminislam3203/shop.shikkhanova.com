'use client';
import { io, Socket } from 'socket.io-client';
import ProductCard from '../../../../components/ui/ProductCard';
import PaginationProducts from './PaginationProducts';
import { getProducts, Product } from '../../../../lib/api-services';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { API_CONFIG } from '../../../../lib/api-config';
import { getProductName, Lang } from '@/lib/language';
import { useLanguage } from '@/context/LanguageContext';

interface ImageProps {
  name: string;
  url: string;
}
interface ReviewProps {
  rating: number;
}
interface VariantProps {
  price: number;
  size: string;
  available_quantity: number;
  stock_status: string;
}
interface ProductProps {
  SKU: string;
  documentId: string;
  off: number;
  price: number;
  discountPrice?: number;
  thumbnail?: string;
  title: string;
  images: ImageProps[];
  reviews: ReviewProps[];
  variant: VariantProps[];
  categoryName?: string;
  availabilityStatus?: string;
  createdAt?: string | Date;
  description?: string;
  shortDescription?: string;
  bookMeta?: Product['bookMeta'];
}

const extractDescription = (d: any): string => {
  if (!d) return '';
  if (typeof d === 'string') return d;
  if (typeof d === 'object' && d.summary) return d.summary;
  return '';
};

function mapProductToCardFormat(apiProduct: Product, lang: Lang): ProductProps {
  const off =
    apiProduct.discountPrice && apiProduct.price
      ? Math.round(
        ((apiProduct.price - apiProduct.discountPrice) / apiProduct.price) *
        100,
      )
      : 0;

  const images: ImageProps[] =
    apiProduct.images?.map((img, index) => ({
      name: img.alt || `Image ${index + 1}`,
      url: img.url,
    })) || [];

  const variant: VariantProps[] = [
    {
      price: Number(apiProduct.price),
      size: 'Default',
      available_quantity: 100,
      stock_status: apiProduct.isActive ? 'in_stock' : 'out_of_stock',
    },
  ];

  let availabilityStatus: string = apiProduct.isActive
    ? 'in-stock'
    : 'out-of-stock';
  if (
    apiProduct.isFlashSell &&
    apiProduct.flashSellStartTime &&
    new Date(apiProduct.flashSellStartTime) > new Date()
  ) {
    availabilityStatus = 'upcoming';
  }

  return {
    SKU: apiProduct.sku,
    documentId: apiProduct.id.toString(),
    off,
    price: Number(apiProduct.price),
    discountPrice: apiProduct.discountPrice
      ? Number(apiProduct.discountPrice)
      : undefined,
    thumbnail: apiProduct.thumbnail,
    title: getProductName(apiProduct, lang),
    images,
    reviews: [],
    variant,
    categoryName: apiProduct.category?.name,
    availabilityStatus,
    createdAt: apiProduct.createdAt,
    description: extractDescription(
      lang === 'bn'
        ? apiProduct.description_bn || apiProduct.description_en
        : apiProduct.description_en || apiProduct.description,
    ),
    shortDescription: extractDescription(
      lang === 'bn'
        ? apiProduct.description_bn || apiProduct.description_en
        : apiProduct.description_en || apiProduct.description,
    ),
    bookMeta: apiProduct.bookMeta,
  };
}

const ProductsBody = () => {
  const { userSession } = useAuth();
  const { lang, dict } = useLanguage();
  const d = dict?.productsBody;
  const searchParams = useSearchParams();
  const searchTerm = searchParams.get('search');
  const categoriesParam = searchParams.get('categories') || '';
  const availabilityParam = searchParams.get('availability') || '';
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');
  const sortParam = searchParams.get('sort') || '';
  const classLevelParam = searchParams.get('classLevel') || '';
  const authorParam = searchParams.get('author') || '';
  const [products, setProducts] = useState<ProductProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const companyId = useMemo(
    () => userSession?.companyId || API_CONFIG.companyId,
    [userSession?.companyId],
  );

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const apiProducts: Product[] = await getProducts(companyId);
        const mappedProducts = apiProducts.map(p =>
          mapProductToCardFormat(p, lang),
        );

        const normalizedSearch = searchTerm ? searchTerm.toLowerCase() : '';

        const selectedCategories = categoriesParam
          ? categoriesParam.split(',').filter(Boolean)
          : [];

        const selectedAvailability = availabilityParam
          ? availabilityParam.split(',').filter(Boolean)
          : [];

        const hasPriceFilter =
          minPriceParam !== null &&
          maxPriceParam !== null &&
          !Number.isNaN(Number(minPriceParam)) &&
          !Number.isNaN(Number(maxPriceParam));

        const minPrice = hasPriceFilter ? Number(minPriceParam) : 0;
        const maxPrice = hasPriceFilter
          ? Number(maxPriceParam)
          : Number.MAX_SAFE_INTEGER;

        const filteredProducts = mappedProducts.filter(p => {
          const matchesCategory = selectedCategories.length
            ? p.categoryName && selectedCategories.includes(p.categoryName)
            : true;

          const matchesSearch = normalizedSearch
            ? p.title.toLowerCase().includes(normalizedSearch) ||
              p.SKU.toLowerCase().includes(normalizedSearch) ||
              (p.bookMeta?.author || '').toLowerCase().includes(normalizedSearch) ||
              (p.bookMeta?.authorBn || '').toLowerCase().includes(normalizedSearch) ||
              (p.bookMeta?.publisher || '').toLowerCase().includes(normalizedSearch)
            : true;

          const matchesClassLevel = classLevelParam
            ? (p.bookMeta?.classLevel || '').toLowerCase() ===
              classLevelParam.toLowerCase()
            : true;

          const matchesAuthor = authorParam
            ? `${p.bookMeta?.author || ''} ${p.bookMeta?.authorBn || ''} ${p.bookMeta?.publisher || ''}`
                .toLowerCase()
                .includes(authorParam.trim().toLowerCase())
            : true;

          const basePrice = p.variant?.[0]?.price ?? 0;
          const matchesPrice = hasPriceFilter
            ? basePrice >= minPrice && basePrice <= maxPrice
            : true;

          const productAvailability = p.availabilityStatus || 'in-stock';
          const matchesAvailability = selectedAvailability.length
            ? selectedAvailability.includes(productAvailability)
            : true;

          return (
            matchesCategory &&
            matchesSearch &&
            matchesPrice &&
            matchesAvailability &&
            matchesClassLevel &&
            matchesAuthor
          );
        });

        const sortedProducts = [...filteredProducts];
        const normalizedSort = (sortParam || '').toLowerCase().replace(/\s+/g, '');
        const getEffectivePrice = (p: ProductProps) =>
          Number(p.discountPrice ?? p.variant?.[0]?.price ?? p.price ?? 0);
        const getAvgRating = (p: ProductProps) => {
          const revs = p.reviews || [];
          if (revs.length === 0) return 0;
          return revs.reduce((sum, r) => sum + Number(r.rating || 0), 0) / revs.length;
        };

        switch (normalizedSort) {
          case 'pricelowhigh':
            sortedProducts.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
            break;
          case 'pricehighlow':
            sortedProducts.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
            break;
          case 'latest':
            sortedProducts.sort((a, b) => {
              const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
              const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
              return bTime - aTime || Number(b.documentId) - Number(a.documentId);
            });
            break;
          case 'rating':
            sortedProducts.sort(
              (a, b) =>
                getAvgRating(b) - getAvgRating(a) ||
                (b.reviews?.length || 0) - (a.reviews?.length || 0),
            );
            break;
          case 'popularity':
            sortedProducts.sort(
              (a, b) =>
                (b.reviews?.length || 0) - (a.reviews?.length || 0) ||
                (b.off || 0) - (a.off || 0),
            );
            break;
          default:
            break;
        }

        setProducts(sortedProducts);
      } catch (err) {
        console.error('Error fetching products:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to load products',
        );
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();

    const socket: Socket = io(API_CONFIG.socketUrl || API_CONFIG.baseURL);

    socket.on('productCreated', () => {
      fetchProducts();
    });

    socket.on('productUpdated', () => {
      fetchProducts();
    });

    return () => {
      socket.disconnect();
    };
  }, [
    searchTerm,
    categoriesParam,
    availabilityParam,
    minPriceParam,
    maxPriceParam,
    sortParam,
    classLevelParam,
    authorParam,
    companyId,
    lang,
  ]);

  if (loading) {
    return (
      <section className="w-full flex justify-center items-center py-16">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 border border-gray-200">
            <span className="h-2 w-2 rounded-full bg-black animate-pulse" />
            <span className="text-[11px] font-medium text-gray-700">
              {d?.loading || dict?.common?.loading || 'আপনার জন্য পণ্যগুলো লোড হচ্ছে'}
            </span>
          </div>
          <div className="space-y-2 animate-pulse">
            <div className="mx-auto h-3 w-40 rounded-full bg-gray-200" />
            <div className="mx-auto h-3 w-64 rounded-full bg-gray-100" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="w-full flex justify-center items-center py-16">
        <div className="max-w-md w-full text-center space-y-3 rounded-2xl border border-gray-200 bg-gray-50 px-6 py-6">
          <p className="text-sm font-semibold text-gray-800">{d?.errorTitle || 'কিছু ভুল হয়েছে'}</p>
          <p className="text-sm text-gray-700 break-words">{error}</p>
          <p className="text-xs text-gray-600">
            {d?.errorMsg || 'অনুগ্রহ করে পেজটি রিফ্রেশ করুন। যদি সমস্যা ঠিক না হয়, কিছুক্ষণ পরে আবার চেষ্টা করুন।'}
          </p>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="w-full flex justify-center items-center py-20">
        <div className="max-w-lg w-full text-center space-y-4 rounded-2xl border border-dashed border-gray-200 bg-white/70 px-6 py-8">
          <p className="text-sm font-semibold text-gray-900">
            {d?.noProductsFound || 'আপনার নির্বাচিত ফিল্টারে কোনো পণ্য পাওয়া যায়নি'}
          </p>
          <p className="text-sm text-gray-500">
            {d?.noProductsSuggestion || 'আরো পণ্য দেখতে কিছু ফিল্টার সরিয়ে ফেলুন অথবা দাম ও ক্যাটাগরি পরিবর্তন করে চেষ্টা করুন।'}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full flex flex-col gap-8">
      <div className="grid w-full grid-cols-[repeat(auto-fit,_minmax(160px,_1fr))] sm:grid-cols-[repeat(auto-fit,_minmax(200px,_1fr))] gap-4 sm:gap-5 lg:gap-6">
        {products.map((product, index) => (
          <div
            key={product.SKU || product.documentId}
            className="h-full animate__animated animate__fadeInUp"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <div className="w-full flex justify-center">
        <PaginationProducts total={products.length} />
      </div>
    </section>
  );
};

export default ProductsBody;

