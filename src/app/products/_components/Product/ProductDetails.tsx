'use client';
import formatteeNumber from '../../../../utils/formatteNumber';
import { calculateAverageRating } from '../../../../utils/getAverageRating';
import { Rate } from 'antd';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { FaRegQuestionCircle } from 'react-icons/fa';
import { FaRegClock, FaTruckFast } from 'react-icons/fa6';
import { GoArrowUpRight, GoShareAndroid } from 'react-icons/go';
import {
  RiMastercardFill,
  RiShieldCheckFill,
  RiVisaLine,
} from 'react-icons/ri';
import { TbCurrencyTaka, TbTruckReturn } from 'react-icons/tb';
import { FiBookOpen, FiX, FiExternalLink } from 'react-icons/fi';
import ProductCart from './ProductCart';
import Variant from './Variant';
import { Review } from '../../../../types/review';
import {
  PromoCode,
  getSystemUserByCompanyId,
} from '../../../../lib/api-services';
import { API_CONFIG } from '../../../../lib/api-config';
import { useLanguage } from '@/context/LanguageContext';

interface CategoryProps {
  name: string;
  slug: string;
}
interface List {
  id: string;
  item: string;
}

interface ListItems {
  id: string;
  title: string;
  list: List[];
}
interface DescriptionProps {
  id: string;
  summary: string;
  list_items: ListItems[];
}
interface ImageProps {
  name: string;
  url: string;
}
interface VariantProps {
  available_quantity: number;
  id: string;
  price: number;
  stock_status: string;
  attributes?: Record<string, string>; // { Color: "Red", Size: "XL" }
  // legacy fallback field, Variant.tsx নিজেই handle করবে
  size?: string;
}
interface ProductProps {
  product: {
    id?: number;
    companyId?: string;
    SKU: string;
    documentId: string;
    off: number;
    price: number;
    discountPrice?: number;
    title: string;
    total_sale: number;
    categories: CategoryProps[];
    description: DescriptionProps;
    images: ImageProps[];
    reviews: Review[];
    variant: VariantProps[];
    productType?: 'physical' | 'ebook' | 'both';
    bookMeta?: {
      isBook?: boolean;
      author?: string;
      authorBn?: string;
      publisher?: string;
      isbn?: string;
      edition?: string;
      pages?: number | string;
      language?: string;
      classLevel?: string;
      subject?: string;
      binding?: string;
    };
    samplePdfUrl?: string;
  };
  promos?: PromoCode[];
}

const ProductDetails: React.FC<ProductProps> = ({ product, promos }) => {
  const { lang, dict } = useLanguage();
  const d = dict.productDetails;
  const isBn = lang === 'bn';
  const [sampleOpen, setSampleOpen] = useState(false);

  const [price, setPrice] = useState(
    Number(product?.price ?? product?.variant[0]?.price ?? 0),
  );

  const [selectedVariant, setSelectedVariant] = useState<
    VariantProps | undefined
  >(product?.variant?.[0]);

  const handlePrice = (variantPrice: number = 0, variant?: VariantProps) => {
    setPrice(variantPrice);
    setSelectedVariant(variant);
  };

  const [quantity, setQuantity] = useState(1);

  const originalPrice = Number(price || 0);
  const discountedPrice = Number(product?.discountPrice || 0);

  const getFinalPrice = () => {
    if (
      originalPrice > 0 &&
      discountedPrice > 0 &&
      discountedPrice < originalPrice
    ) {
      return discountedPrice;
    }
    return originalPrice;
  };

  const hasDiscount = discountedPrice > 0 && discountedPrice < originalPrice;
  const applicablePromos = promos ?? [];

  const [shareUrl, setShareUrl] = useState<string>('');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [ownerPhone, setOwnerPhone] = useState<string | null>(null);

  const companyId = useMemo(
    () => product?.companyId || API_CONFIG.companyId,
    [product?.companyId],
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadOwner = async () => {
      try {
        if (!companyId) return;
        const user = await getSystemUserByCompanyId(companyId);
        if (mounted) {
          setOwnerPhone(user?.phone ?? null);
        }
      } catch (error) {
        console.error('Failed to load system user for product details:', error);
      }
    };
    loadOwner();
    return () => {
      mounted = false;
    };
  }, [companyId]);

  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl,
  )}`;

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${product?.title} - ${shareUrl}`,
  )}`;

  const whatsappQuestionUrl = ownerPhone
    ? `https://wa.me/${encodeURIComponent(
        ownerPhone.replace(/[^0-9]/g, ''),
      )}?text=${encodeURIComponent(
        `${d?.whatsappInquiryPrefix || 'প্রিয় স্যার, এই পণ্যটি সম্পর্কে কিছু জানতে চাই:'} ${product?.title} - ${shareUrl}`,
      )}`
    : null;

  // ============================================
  // 📋 CONSOLE LOGS - SECTION WISE DATA
  // ============================================

  console.group('🛍️ === PRODUCT DETAILS PAGE DATA ===');

  // Section 1: Basic Product Information
  console.group('📦 BASIC PRODUCT INFO');
  console.log('Product ID:', product?.id);
  console.log('Document ID:', product?.documentId);
  console.log('Company ID:', product?.companyId);
  console.log('SKU:', product?.SKU);
  console.log('Title:', product?.title);
  console.log('Total Sales:', product?.total_sale);
  console.groupEnd();

  // Section 2: Categories
  console.group('🏷️ CATEGORIES');
  console.log('Categories Count:', product?.categories?.length || 0);
  console.table(product?.categories);
  console.groupEnd();

  // Section 3: Pricing Information
  console.group('💰 PRICING DETAILS');
  console.log('Base Price:', product?.price);
  console.log('Discount Price:', product?.discountPrice);
  console.log('Discount Percentage:', product?.off + '%');
  console.log('Current Selected Price:', price);
  console.log('Original Price:', originalPrice);
  console.log('Final Price:', getFinalPrice());
  console.log('Has Discount:', hasDiscount);
  console.groupEnd();

  // Section 4: Variants
  console.group('📏 PRODUCT VARIANTS');
  console.log('Variants Count:', product?.variant?.length || 0);
  console.table(product?.variant);
  product?.variant?.forEach((variant, index) => {
    console.log(`Variant ${index + 1}:`, {
      id: variant.id,
      attributes: variant.attributes,
      price: variant.price,
      stock: variant.available_quantity,
      status: variant.stock_status,
    });
  });
  console.groupEnd();

  // Section 5: Images
  console.group('🖼️ PRODUCT IMAGES');
  console.log('Images Count:', product?.images?.length || 0);
  console.table(product?.images);
  product?.images?.forEach((image, index) => {
    console.log(`Image ${index + 1}:`, image.url);
  });
  console.groupEnd();

  // Section 6: Reviews & Ratings
  console.group('⭐ REVIEWS & RATINGS');
  console.log('Total Reviews:', product?.reviews?.length || 0);
  console.log('Average Rating:', calculateAverageRating(product?.reviews));
  console.table(product?.reviews);
  console.groupEnd();

  // Section 7: Description & Features
  console.group('📝 DESCRIPTION');
  console.log('Summary:', product?.description?.summary);
  console.log('List Items:', product?.description?.list_items);
  product?.description?.list_items?.forEach((item, index) => {
    console.group(`Feature ${index + 1}: ${item.title}`);
    console.table(item.list);
    console.groupEnd();
  });
  console.groupEnd();

  // Section 8: Complete Product Object
  console.group('🔍 COMPLETE PRODUCT OBJECT');
  console.log('Full Product Data:', product);
  console.groupEnd();

  console.groupEnd(); // End of Product Details Page Data

  return (
    <section className="flex flex-col gap-4 md:gap-5">
      {/* product category and review amounts start  */}
      <div className="flex flex-wrap items-center gap-3 min-[400px]:gap-4 text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wide text-gray-500">
            {d?.category || 'ক্যাটাগরি'}
          </span>
          <div className="flex flex-wrap gap-1">
            {product?.categories?.map((category, index) => (
              <span
                key={category?.slug}
                className="rounded-full bg-gray-100 px-2 py-[2px] text-[11px] font-medium text-primary"
              >
                {category?.name}
                {index < product.categories.length - 1 && ','}
              </span>
            ))}
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200 hidden sm:block" />
        <div className="flex gap-1.5 items-center">
          <Rate
            disabled
            allowHalf
            defaultValue={calculateAverageRating(product?.reviews)}
          />
          <p className="text-xs sm:text-sm text-gray-600">
            ({product?.reviews.length} {d?.reviews || 'টি রিভিউ'})
          </p>
        </div>
      </div>
      {/* product category and review amounts end  */}

      {/* title & stock info start */}
      <h1 className="text-lg sm:text-2xl md:text-3xl font-semibold text-gray-900 leading-snug">
        {product?.title}
      </h1>
      {/* title & stock info end */}

      {/* product  variant start */}
      <div className="pt-1 border-t border-gray-200">
        <Variant variant={product?.variant} handlePrice={handlePrice} />
      </div>
      {/* product variant end */}

      {/* product price info start */}
      <div className="flex items-end gap-3">
        <div className="flex items-center text-primary">
          <span className="text-3xl sm:text-4xl">
            <TbCurrencyTaka />
          </span>
          <h2 className="mt-[2px] sm:text-4xl text-2xl font-bold">
            {formatteeNumber(getFinalPrice())}
          </h2>
        </div>
        {hasDiscount && (
          <div className="flex flex-col gap-0.5 text-xs sm:text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <TbCurrencyTaka size={14} />
              <span className="line-through">
                {formatteeNumber(originalPrice)}
              </span>
            </div>
          </div>
        )}
      </div>
      {/* product price info end */}

      {/* product specific promo codes start */}
      {applicablePromos.length > 0 && (
        <div className="mt-2 space-y-1">
          <p className="text-xs sm:text-sm text-gray-700">
            {d?.availableCoupons || 'এই প্রোডাক্টের জন্য উপলব্ধ কুপন কোড:'}
          </p>
          <div className="flex flex-wrap gap-2">
            {applicablePromos.map(promo => (
              <Link
                key={promo.id}
                href={`/checkout?productId=${encodeURIComponent(
                  String(product?.documentId || product?.id),
                )}&companyId=${encodeURIComponent(
                  product?.companyId || '',
                )}&promoCode=${encodeURIComponent(
                  promo.code,
                )}&quantity=${encodeURIComponent(String(quantity))}`}
                className="text-xs px-3 py-1 rounded-full border bg-gray-100 text-gray-700 border-gray-300 hover:bg-primary hover:text-white transition-colors"
              >
                <span className="font-semibold">{promo.code}</span>
                <span className="ml-1 text-[11px] text-gray-600">
                  {promo.discountType === 'percentage'
                    ? `${promo.discountValue}% ${d?.discountOff || 'ছাড়'}`
                    : `${promo.discountValue}৳ ${d?.discountOff || 'ছাড়'}`}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
      {/* product specific promo codes end */}

      {/* Book Metadata & Look Inside Sample Preview */}
      {(product?.bookMeta?.isBook ||
        product?.bookMeta?.author ||
        product?.bookMeta?.authorBn ||
        product?.bookMeta?.publisher ||
        product?.bookMeta?.isbn ||
        product?.bookMeta?.classLevel ||
        product?.samplePdfUrl) && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 my-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F2C59] uppercase tracking-wide flex items-center gap-1.5">
              <FiBookOpen className="text-[#C8102E]" size={14} />
              {isBn ? 'বইয়ের বিবরণ' : 'Book Details'}
            </span>
            {product?.productType && product.productType !== 'physical' && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                {product.productType === 'ebook'
                  ? isBn
                    ? 'ডিজিটাল ই-বুক (PDF)'
                    : 'Digital E-Book'
                  : isBn
                    ? 'প্রিন্টেড + ই-বুক'
                    : 'Print + E-Book'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {(product.bookMeta?.authorBn || product.bookMeta?.author) && (
              <div>
                <span className="text-slate-500">{isBn ? 'লেখক: ' : 'Author: '}</span>
                <span className="font-semibold text-slate-900">
                  {isBn
                    ? product.bookMeta.authorBn || product.bookMeta.author
                    : product.bookMeta.author || product.bookMeta.authorBn}
                </span>
              </div>
            )}
            {product.bookMeta?.publisher && (
              <div>
                <span className="text-slate-500">{isBn ? 'প্রকাশনী: ' : 'Publisher: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.publisher}
                </span>
              </div>
            )}
            {product.bookMeta?.classLevel && (
              <div>
                <span className="text-slate-500">{isBn ? 'শ্রেণি: ' : 'Class: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.classLevel}
                </span>
              </div>
            )}
            {product.bookMeta?.subject && (
              <div>
                <span className="text-slate-500">{isBn ? 'বিষয়: ' : 'Subject: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.subject}
                </span>
              </div>
            )}
            {product.bookMeta?.edition && (
              <div>
                <span className="text-slate-500">{isBn ? 'সংস্করণ: ' : 'Edition: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.edition}
                </span>
              </div>
            )}
            {product.bookMeta?.pages && (
              <div>
                <span className="text-slate-500">{isBn ? 'পৃষ্ঠা: ' : 'Pages: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.pages}
                </span>
              </div>
            )}
            {product.bookMeta?.binding && (
              <div>
                <span className="text-slate-500">{isBn ? 'বাঁধাই: ' : 'Binding: '}</span>
                <span className="font-semibold text-slate-900">
                  {product.bookMeta.binding}
                </span>
              </div>
            )}
            {product.bookMeta?.isbn && (
              <div>
                <span className="text-slate-500">ISBN: </span>
                <span className="font-mono font-semibold text-slate-900">
                  {product.bookMeta.isbn}
                </span>
              </div>
            )}
          </div>

          {product?.samplePdfUrl && (
            <button
              type="button"
              onClick={() => setSampleOpen(true)}
              className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#0F2C59] bg-white hover:bg-[#0F2C59] text-[#0F2C59] hover:text-white py-2 px-3 text-xs font-bold transition-colors cursor-pointer"
            >
              <FiBookOpen size={14} />
              <span>{isBn ? 'একটু পড়ে দেখুন (Sample PDF)' : 'Look Inside (Read Sample)'}</span>
            </button>
          )}
        </div>
      )}

      {sampleOpen && product?.samplePdfUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSampleOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FiBookOpen className="text-[#C8102E]" size={18} />
                <span className="text-sm font-bold text-[#0A1E3C] truncate">
                  {product.title} — {isBn ? 'নমুনা অংশ' : 'Sample Preview'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={product.samplePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2C59] hover:text-[#C8102E] px-2.5 py-1 rounded-lg border border-slate-200 bg-white"
                >
                  <FiExternalLink size={13} />
                  <span>{isBn ? 'নতুন ট্যাবে খুলুন' : 'Open PDF'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSampleOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>
            <iframe
              src={product.samplePdfUrl}
              title={`${product.title} sample preview`}
              className="w-full flex-1 border-0"
            />
          </div>
        </div>
      )}

      {/* cart & buy now button start */}
      <div>
        <ProductCart
          price={getFinalPrice()}
          productId={Number(product?.documentId || product?.id)}
          quantity={quantity}
          onChangeQuantity={setQuantity}
          selectedAttributes={selectedVariant?.attributes}
          buyNowHref={`/checkout?productId=${encodeURIComponent(
            String(product?.documentId || product?.id),
          )}&companyId=${encodeURIComponent(
            product?.companyId || '',
          )}&quantity=${encodeURIComponent(String(quantity))}${
            selectedVariant?.attributes
              ? `&variantAttrs=${encodeURIComponent(JSON.stringify(selectedVariant.attributes))}`
              : ''
          }`}
          whatsappHref={whatsappQuestionUrl || '#'}
          callHref={ownerPhone ? `tel:${ownerPhone}` : '#'}
        />
      </div>
      {/* cart & buy now button end */}

      <div className="flex gap-4 flex-wrap items-center justify-center text-sm sm:text-base">
        <button
          type="button"
          className=" flex items-center gap-1 hover:text-primary transition-all disabled:opacity-60"
          disabled={!whatsappQuestionUrl}
          onClick={() => {
            if (!whatsappQuestionUrl) return;
            window.open(whatsappQuestionUrl, '_blank', 'noopener,noreferrer');
          }}
        >
          <FaRegQuestionCircle /> <span>{d?.askQuestion || 'প্রশ্ন করুন'}</span>
        </button>
        <Link
          href="/refund-and-return-policy"
          className=" flex items-center gap-1 hover:text-primary transition-all"
        >
          <FaTruckFast /> <span>{d?.deliveryReturn || 'ডেলিভারি ও রিটার্ন'}</span>
        </Link>
        <div className="relative">
          <button
            type="button"
            className="flex items-center gap-1 hover:text-primary transition-all"
            onClick={() => setIsShareOpen(prev => !prev)}
          >
            <GoShareAndroid />
            <span> {d?.share || 'শেয়ার করুন'}</span>
          </button>
          {isShareOpen && (
            <div className="absolute z-20 mt-2 w-44 rounded-lg border border-gray-200 bg-white shadow-lg p-2 flex flex-col gap-1">
              <button
                type="button"
                className="w-full text-left text-sm px-2 py-1 rounded hover:bg-gray-100"
                onClick={() => {
                  window.open(
                    facebookShareUrl,
                    '_blank',
                    'noopener,noreferrer',
                  );
                  setIsShareOpen(false);
                }}
              >
                {d?.shareFacebook || 'Facebook এ শেয়ার করুন'}
              </button>
              <button
                type="button"
                className="w-full text-left text-sm px-2 py-1 rounded hover:bg-gray-100"
                onClick={() => {
                  window.open(
                    whatsappShareUrl,
                    '_blank',
                    'noopener,noreferrer',
                  );
                  setIsShareOpen(false);
                }}
              >
                {d?.shareWhatsapp || 'WhatsApp এ শেয়ার করুন'}
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="grid min-[820px]:grid-cols-2 md:grid-cols-1 min-[500px]:grid-cols-2 grid-cols-1 grid-rows-2 min-[500px]:grid-rows-1 md:grid-rows-2 min-[820px]:grid-rows-1 gap-3 text-sm sm:text-base">
        <div className="flex flex-col items-center justify-center text-center border border-gray-200 bg-gray-50 px-5 py-3 rounded-xl w-full">
          <div>
            <FaRegClock size={20} />
          </div>
          <p>
            {d?.estimatedDelivery || 'আনুমানিক ডেলিভারি সময়:'}
            <strong> {d?.deliveryDays || '২-৩ দিন'}</strong>
          </p>
        </div>
        <div className="flex flex-col items-center justify-center text-center border border-gray-200 bg-gray-50 px-5 py-3 rounded-xl">
          <div>
            <TbTruckReturn size={23} />
          </div>
          <p>
            {d?.returnPolicyText || 'পণ্য কেনার পর'} <strong>{d?.returnPolicyDays || '২০ দিনের'}</strong> {d?.returnPolicyRest || 'মধ্যে রিটার্ন করা যাবে। শুল্ক ও ট্যাক্স ফিরতযোগ্য নয়।'}
          </p>
        </div>
      </div>
      <div className="flex items-center flex-wrap justify-center gap-5">
        <div className="flex items-center gap-1">
          <div className="text-lg sm:text-xl text-gray-600">
            <RiShieldCheckFill />
          </div>
          <p className="text-sm sm:text-base">{d?.securePayment || 'নিরাপদ পেমেন্টের নিশ্চয়তা'}</p>
        </div>
        <div className="flex gap-3">
          <div className="text-3xl bg-gray-100 px-3 text-gray-800 rounded-lg">
            <RiVisaLine />
          </div>
          <div className="text-3xl bg-gray-100 px-3 text-gray-700 rounded-lg">
            <RiMastercardFill />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetails;

