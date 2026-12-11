import { cookies } from 'next/headers';
import { Product } from '../../lib/api-services';
import { getServerTrendingProducts } from '../../server/storefront-queries';
import { API_CONFIG } from '../../lib/api-config';
import { getDictionary } from '@/i18n';
import {
  getProductName,
  extractDescription,
  LANGUAGE_COOKIE,
  Lang,
} from '@/lib/language';
import EmblaCarousel from '../../components/shared/EmblaCarousel';
import ProductCard from '../../components/ui/ProductCard';

const TrendingProducts = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  const products: Product[] = await getServerTrendingProducts(
    30,
    10,
    API_CONFIG.companyId,
  ).catch(() => []);
  const list = products ?? [];

  if (list.length === 0) {
    return null;
  }

  return (
    <section className=" max-w-7xl mx-auto px-5 md:pt-10 pt-5 ">
      <h1 className=" sm:text-2xl text-xl font-bold text-primary">
        {dict.trending?.title || 'Trending Products'}
      </h1>
      <div>
        <EmblaCarousel autoplay dragFree arrowButtons>
          {list.map(product => {
            const title = getProductName(product, lang);
            const desc =
              lang === 'bn'
                ? product.description_bn?.summary ||
                  product.description_en?.summary
                : product.description_en?.summary || product.description;

            return (
              <div
                key={product.id || product.sku}
                className="[flex:0_0_65%] min-[400px]:[flex:0_0_50%]  min-[500px]:[flex:0_0_45%] sm:[flex:0_0_35%] md:[flex:0_0_30%] min-[880px]:[flex:0_0_27%] lg:[flex:0_0_19%] flex flex-col justify-between gap-3 py-3 cursor-pointer select-none"
              >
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
        </EmblaCarousel>
      </div>
    </section>
  );
};

export default TrendingProducts;

