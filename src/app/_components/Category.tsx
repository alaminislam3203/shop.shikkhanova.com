import { cookies } from 'next/headers';
import { getServerCategories } from '../../server/storefront-queries';
import type { Category } from '../../types/category';
import { API_CONFIG } from '../../lib/api-config';
import { getDictionary } from '@/i18n';
import { LANGUAGE_COOKIE, Lang } from '@/lib/language';
import Image from 'next/image';
import Link from 'next/link';
import EmblaCarousel from '../../components/shared/EmblaCarousel';

const Category = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  let categories: Category[] = [];
  try {
    categories = await getServerCategories(API_CONFIG.companyId);
  } catch (error) {
    // categories will remain empty array
  }

  return (
    <section className=" max-w-7xl mx-auto px-5 md:pt-10 pt-5">
      <div>
        {/* <h1 className=" sm:text-2xl text-xl  font-bold text-primary">
          {dict.category?.shopByCategory || 'Shop by Category'}
        </h1> */}
        <div className=" sm:pt-5 pt-3 ">
          <EmblaCarousel dragFree arrowButtons autoplay>
            {categories.map((category: Category) => {
              const name =
                lang === 'bn'
                  ? category.name_bn || category.name_en || category.name
                  : category.name_en || category.name;

              return (
                <Link
                  href={`/products?categories=${category.name}`}
                  key={category.slug}
                  className="
                  [flex:0_0_22%]
                  min-[680px]:[flex:0_0_18%]
                  min-[820px]:[flex:0_0_15%]
                  lg:[flex:0_0_13%] min-[1170px]:[flex:0_0_10%]  sm:w-28 w-16 flex flex-col justify-between gap-1 rounded-lg  overflow-hidden relative cursor-pointer select-none bg-[#F3F3F3] sm:p-2 p-1 group/category "
                >
                  {(category.photo || category.image?.url) && (
                    <div className=" bg-gray-200 rounded-lg overflow-hidden ">
                      <Image
                        src={category.photo || category.image!.url}
                        alt={category.image?.alt || name}
                        width={500}
                        height={500}
                        className="  aspect-[7/6] group-hover/category:scale-[1.05] transition-all duration-300 ease-linear "
                      />
                    </div>
                  )}
                  <div>
                    <h2 className=" sm:text-xs text-[10px] text-center line-clamp-1">
                      {name}
                    </h2>
                  </div>
                </Link>
              );
            })}
          </EmblaCarousel>
        </div>
      </div>
    </section>
  );
};

export default Category;

