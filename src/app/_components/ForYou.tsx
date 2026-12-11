import { cookies } from 'next/headers';
import { Product } from '../../lib/api-services';
import { getServerProducts } from '../../server/storefront-queries';
import Link from 'next/link';
import ProductCard from '../../components/ui/ProductCard';
import { FaArrowRight, FaArrowRightArrowLeft } from 'react-icons/fa6';
import { getDictionary } from '@/i18n';
import { getProductName, LANGUAGE_COOKIE, Lang } from '@/lib/language';

const ForYou = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  let products: Product[] = [];

  try {
    products = await getServerProducts();
    products = products.slice(0, 10);
  } catch (error) {
    console.error('Failed to load products:', error);
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-5 overflow-hidden md:pt-10 pt-5">
      <div className=" md:mb-5 mb-3 flex items-center justify-between gap-5">
        <h1 className=" sm:text-2xl text-xl font-bold text-primary">
          {dict.forYou?.title || 'For You'}
        </h1>
        <Link
          href={'/products'}
          className=" text-primary  hover:text-gray-700 cursor-pointer transition-all font-medium"
        >
          {dict.forYou?.viewAll || 'View All Products'}{' '}
          <FaArrowRight className="inline-block ml-1" />
        </Link>
      </div>
      <div className=" grid sm:grid-cols-[repeat(auto-fit,_minmax(220px,_1fr))] grid-cols-[repeat(auto-fit,_minmax(160px,_1fr))] w-full gap-3">
        {products.map(product => {
          const title = getProductName(product, lang);
          const desc =
            lang === 'bn'
              ? product.description_bn?.summary ||
                product.description_en?.summary ||
                product.description
              : product.description_en?.summary || product.description;

          return (
            <div key={product.id || product.sku}>
              <ProductCard
                product={{
                  id: product.id,
                  name: title,
                  title: title,
                  documentId: product.id?.toString(),
                  sku: product.sku,
                  price: product.price,
                  discountPrice: product.discountPrice,
                  thumbnail: product.thumbnail,
                  images:
                    product.images?.map(img => ({
                      name: img.alt || 'Product image',
                      url: img.url,
                    })) || [],
                  description: desc,
                  shortDescription: desc,
                  reviews: [],
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-center">
        <Link
          href={'/products'}
          className="mt-5 text-center bg-primary hover:bg-gray-800 max-w-max text-white px-10 py-2 rounded cursor-pointer"
        >
          {dict.forYou?.seeMore || 'See More'}{' '}
          <FaArrowRight className="inline-block ml-1" />
        </Link>
      </div>
    </section>
  );
};

export default ForYou;

