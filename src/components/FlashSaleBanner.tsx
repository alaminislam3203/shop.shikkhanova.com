import Link from 'next/link';
import { cookies } from 'next/headers';
import { IoFlash, IoArrowForward } from 'react-icons/io5';
import { Product } from '../lib/api-services';
import { getServerFlashSaleProducts } from '../server/storefront-queries';
import { getDictionary } from '@/i18n';
import { LANGUAGE_COOKIE, Lang } from '@/lib/language';
import CountDown from '../app/_components/Flash Sale/CountDown';

const FlashSaleBanner = async () => {
  const cookieStore = await cookies();
  const lang: Lang =
    cookieStore.get(LANGUAGE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  const dict = getDictionary(lang);

  let flashSaleProducts: Product[] = [];

  try {
    flashSaleProducts = await getServerFlashSaleProducts();
  } catch (error) {
    console.error('Failed to load flash sale products for banner:', error);
  }

  if (!flashSaleProducts.length) {
    return null;
  }

  const maxDiscount = flashSaleProducts.reduce((max, p) => {
    const discount =
      p.flashSellPrice && p.price
        ? Math.round(((p.price - p.flashSellPrice) / p.price) * 100)
        : 0;
    return discount > max ? discount : max;
  }, 0);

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
    <section className="max-w-7xl mx-auto px-4 sm:px-5">
      <Link href="/flashSell" className="block group">
        <div className="relative overflow-hidden rounded-2xl shadow-brand border border-[#0F2C59]/20 transition-all duration-300 group-hover:shadow-nova group-hover:scale-[1.004] bg-brand-gradient"
        >
          {/* Glow orbs */}
          <div className="pointer-events-none absolute -top-10 -left-10 w-52 h-52 rounded-full bg-[#0d6efd]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 -right-10 w-64 h-64 rounded-full bg-[#C8102E]/25 blur-3xl" />

          {/* Shimmer sweep */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-in-out" />
          </div>

          {/* Top thin accent bar */}
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#0d6efd] via-[#C8102E] to-[#D32F2F]" />

          <div className="relative z-10 py-4 px-5 sm:px-7 flex flex-wrap items-center justify-between gap-4">

            {/* Left: icon + text */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              {/* Flash badge */}
              <div className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-nova-gradient flex items-center justify-center shadow-nova">
                <IoFlash className="text-white text-xl sm:text-2xl" />
              </div>

              <div className="min-w-0">
                {/* Discount pill */}
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/25 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
                    🔥 Limited Time
                  </span>
                  {maxDiscount > 0 && (
                    <span className="inline-flex items-center bg-[#C8102E] text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                      Up to {maxDiscount}% OFF
                    </span>
                  )}
                </div>

                <h3 className="font-extrabold text-base sm:text-lg text-white leading-tight tracking-wide">
                  {dict.flashSaleBanner?.heading || '⚡ Flash Sale is Live!'}
                </h3>
                <p className="text-[11px] sm:text-xs text-blue-100/90 mt-0.5">
                  {(
                    dict.flashSaleBanner?.discountText ||
                    'Hurry! Up to {{discount}}% discount — grab deals before they\'re gone.'
                  ).replace('{{discount}}', String(maxDiscount))}
                </p>
              </div>
            </div>

            {/* Right: countdown + CTA */}
            <div className="flex items-center gap-4 shrink-0">
              {initialSecondsLeft > 0 && (
                <div className="hidden sm:block">
                  <CountDown initialSecondsLeft={initialSecondsLeft} />
                </div>
              )}

              <div className="hidden md:flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-orange-500 text-black text-xs font-bold px-4 py-2 rounded-xl shadow-md shadow-amber-500/30 group-hover:shadow-amber-500/50 transition-shadow whitespace-nowrap">
                Shop Now
                <IoArrowForward className="text-sm group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

          </div>

          {/* Bottom thin accent bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
        </div>
      </Link>
    </section>
  );
};

export default FlashSaleBanner;

