import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { LANGUAGE_COOKIE } from '@/lib/language';
import { getDictionary } from '@/i18n';
import SideBar from './_components/Products/products_layout/SideBar';
import TopBar from './_components/Products/products_layout/TopBar';
import ProductsBody from './_components/Products/ProductsBody';

const ProductsSkeleton = () => (
  <div className="bg-white">
    <div className="max-w-7xl mx-auto px-5">
      <div className="pt-8 pb-6 border-b border-gray-200">
        <div className="h-10 w-48 bg-gray-100 animate-pulse rounded-lg ml-auto" />
      </div>
      <div className="flex flex-col min-[950px]:flex-row py-6 gap-6">
        <div className="hidden min-[950px]:block w-full flex-[0_0_25%]">
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-8 bg-gray-100 animate-pulse rounded-lg"
              />
            ))}
          </div>
        </div>
        <div className="w-full min-[950px]:flex-[0_0_75%]">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="h-56 bg-gray-100 animate-pulse rounded-xl"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const Products = async () => {
  const cookieStore = await cookies();
  const lang = cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-5">
          <div className="pt-8 pb-6 border-b border-gray-200">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div />
              <div className="w-full md:w-auto md:min-w-[220px]">
                <div className="flex justify-start md:justify-end">
                  <TopBar />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col min-[950px]:flex-row py-6 gap-6">
            <div className="min-[950px]:block hidden w-full flex-[0_0_25%]">
              <SideBar lang={lang} dict={dict} />
            </div>
            <div className="w-full min-[950px]:flex-[0_0_75%]">
              <ProductsBody lang={lang} dict={dict} />
            </div>
          </div>
        </div>
      </div>
    </Suspense>
  );
};

export default Products;

