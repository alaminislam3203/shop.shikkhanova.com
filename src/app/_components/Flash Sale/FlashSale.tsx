import { cookies } from 'next/headers';
import { Product } from '../../../lib/api-services';
import { getServerFlashSaleProducts } from '../../../server/storefront-queries';
import { getDictionary } from '@/i18n';
import { LANGUAGE_COOKIE, Lang } from '@/lib/language';
import CountDown from './CountDown';
import FlashSaleProduct from './FlashSaleProduct';
import ScrollAnimation from '../../../components/shared/ScrollAnimation';

const FlashSale = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  let flashSaleProducts: Product[] = [];

  try {
    flashSaleProducts = await getServerFlashSaleProducts();
  } catch (error) {
    console.error('Failed to load flash sale products:', error);
  }

  if (flashSaleProducts.length === 0) {
    return null;
  }

  const maxDiscount =
    flashSaleProducts.length > 0
      ? flashSaleProducts.reduce((max, p) => {
          const discount =
            p.flashSellPrice && p.price
              ? Math.round(((p.price - p.flashSellPrice) / p.price) * 100)
              : 0;
          return discount > max ? discount : max;
        }, 0)
      : 0;

  const now = Date.now();
  const validEndTimes = flashSaleProducts
    .map(p =>
      p.flashSellEndTime ? new Date(p.flashSellEndTime).getTime() : null,
    )
    .filter((t): t is number => !!t && t > now);

  const nearestEndTime = validEndTimes.length
    ? Math.min(...validEndTimes)
    : null;

  const initialSecondsLeft =
    nearestEndTime && nearestEndTime > now
      ? Math.max(0, Math.floor((nearestEndTime - now) / 1000))
      : 0;

  return (
    <section className=" max-w-7xl mx-auto px-5 md:pt-10 pt-5 ">
      <ScrollAnimation>
        <div className="rounded-[20px] overflow-hidden bg-gradient-to-br from-white via-[#F4F6F9] to-brand-50/40 border border-slate-200 shadow-lg relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#0d6efd]/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

          <div className="relative z-10 sm:p-8 p-5 flex flex-col gap-5">
            <div className="flex justify-between items-center gap-4 flex-col sm:flex-row border-b border-slate-200/70 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#C8102E] text-white text-xs font-bold px-2 py-0.5 rounded animate-pulse shadow-sm">
                    {dict.flashSale?.live || 'LIVE'}
                  </span>
                  <h2 className="sm:text-3xl text-2xl font-black text-[#0F2C59] tracking-tight">
                    {dict.flashSale?.title || 'Flash Sale Deals'}
                  </h2>
                </div>
                <p className="sm:text-sm text-xs text-slate-600 mt-1 font-medium">
                  {(
                    dict.flashSale?.discountText || 'Up to {{discount}}% off!'
                  ).replace('{{discount}}', String(maxDiscount))}
                </p>
              </div>
              <div>
                <CountDown initialSecondsLeft={initialSecondsLeft} />
              </div>
            </div>
            <div>
              <FlashSaleProduct />
            </div>
          </div>
        </div>
      </ScrollAnimation>
    </section>
  );
};

export default FlashSale;

