import { cookies } from 'next/headers';
import EmblaCarousel from '../../../components/shared/EmblaCarousel';
import ProductCard from '../../../components/ui/ProductCard';
import { Product } from '../../../lib/api-services';
import { getServerFlashSaleProducts } from '../../../server/storefront-queries';
import { getProductName, LANGUAGE_COOKIE, Lang } from '@/lib/language';

const FlashSaleProduct = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';

  const flashSaleProducts: Product[] = await getServerFlashSaleProducts();

  if (!flashSaleProducts || flashSaleProducts.length === 0) {
    return null;
  }

  return (
    <div>
      <div>
        <EmblaCarousel dragFree arrowButtons>
          {flashSaleProducts.map(product => {
            const title = getProductName(product, lang);
            const desc =
              lang === 'bn'
                ? product.description_bn?.summary ||
                  product.description_en?.summary ||
                  product.description
                : product.description_en?.summary || product.description;

            const mappedProduct = {
              id: product.id,
              name: title,
              title: title,
              documentId: product.id?.toString(),
              sku: product.sku,
              price: product.price,
              discountPrice:
                product.flashSellPrice ??
                product.discountPrice ??
                product.price,
              thumbnail:
                product.thumbnail ||
                (product.images && product.images[0]
                  ? product.images[0].url
                  : undefined),
              images:
                product.images?.map(img => ({
                  name: img.alt || 'Product image',
                  url: img.url,
                })) || [],
              description: desc,
              shortDescription: desc,
            };

            return (
              <div
                key={mappedProduct.sku || mappedProduct.id}
                className="[flex:0_0_65%] min-[400px]:[flex:0_0_50%]  min-[500px]:[flex:0_0_45%] sm:[flex:0_0_35%] md:[flex:0_0_30%] min-[880px]:[flex:0_0_27%] lg:[flex:0_0_19%] flex flex-col justify-between gap-3 py-3 cursor-pointer select-none"
              >
                <ProductCard product={mappedProduct} />
              </div>
            );
          })}
        </EmblaCarousel>
      </div>
    </div>
  );
};

export default FlashSaleProduct;

