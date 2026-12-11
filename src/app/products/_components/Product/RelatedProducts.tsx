import RelatedProductsClient from './RelatedProductsClient';
import {
  getProductBySlug,
  getProductsByCategory,
  Product,
} from '../../../../lib/api-services';
import { getServerLang } from '../../../../lib/getServerLang';
import { getProductName } from '../../../../lib/language';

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
  title: string;
  images: ImageProps[];
  reviews: ReviewProps[];
  variant: VariantProps[];
  description?: string;
  shortDescription?: string;
}

const extractDescription = (d: any): string => {
  if (!d) return '';
  if (typeof d === 'string') return d;
  if (typeof d === 'object' && d.summary) return d.summary;
  return '';
};

function mapProductToCardFormat(
  apiProduct: Product,
  lang: 'en' | 'bn',
): ProductProps {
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

  return {
    SKU: apiProduct.sku,
    documentId: apiProduct.id.toString(),
    off,
    title: getProductName(apiProduct, lang),
    images,
    reviews: [],
    variant,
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
  };
}

const RelatedProducts = async ({ id }: { id: string }) => {
  let relatedProducts: ProductProps[] = [];
  const lang = await getServerLang();

  try {
    const currentProduct = await getProductBySlug(id);
    const categoryName = currentProduct.category?.name;

    const allProducts = categoryName
      ? await getProductsByCategory(undefined, categoryName)
      : [];

    relatedProducts = allProducts
      .filter(p => p.id !== currentProduct.id)
      .slice(0, 10)
      .map(p => mapProductToCardFormat(p, lang));
  } catch (error) {
    console.error('Error fetching related products:', error);
  }

  if (relatedProducts.length === 0) return null;

  return <RelatedProductsClient products={relatedProducts} />;
};

export default RelatedProducts;

