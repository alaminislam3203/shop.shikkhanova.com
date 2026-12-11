'use client';

import EmblaCarousel from '../../../../components/shared/EmblaCarousel';
import ProductCard from '../../../../components/ui/ProductCard';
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
  title: string;
  images: ImageProps[];
  reviews: ReviewProps[];
  variant: VariantProps[];
  description?: string;
  shortDescription?: string;
}

export default function RelatedProductsClient({
  products,
}: {
  products: ProductProps[];
}) {
  const { dict } = useLanguage();
  const d = dict.productDetails;

  return (
    <section className="max-w-7xl mx-auto md:pt-10 pt-5">
      <h1 className="sm:text-2xl text-xl font-bold text-primary">
        {d?.relatedProducts || 'সম্পর্কিত পণ্যসমূহ'}
      </h1>
      <div>
        <EmblaCarousel dragFree arrowButtons>
          {products.map((item, index) => (
            <div
              key={item.documentId || index}
              className="[flex:0_0_65%] min-[400px]:[flex:0_0_50%] min-[500px]:[flex:0_0_45%] sm:[flex:0_0_35%] md:[flex:0_0_30%] min-[880px]:[flex:0_0_27%] lg:[flex:0_0_19%] flex flex-col justify-between gap-3 py-3 cursor-pointer select-none"
            >
              <ProductCard product={item} />
            </div>
          ))}
        </EmblaCarousel>
      </div>
    </section>
  );
}

