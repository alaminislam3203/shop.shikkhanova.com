export const dynamic = "force-dynamic";

import ProductCard from "../../../components/ui/ProductCard";
import { getServerLang } from "../../../lib/getServerLang";
import { getServerProducts } from "../../../server/storefront-queries";
import { API_CONFIG } from "../../../lib/api-config";
import { getProductName } from "../../../lib/language";

interface Image {
  name: string;
  url: string;
}

interface Review {
  rating?: number;
}

interface Variant {
  price: number;
  size: string;
  available_quantity: number;
  stock_status: string;
}

interface ProductProps {
  title: string;
  documentId: string;
  off: number;
  SKU: string;
  reviews: Review[];
  images: Image[];
  variant: Variant[];
}

const FlashSaleListing = async () => {
  const lang = await getServerLang();
  const isBn = lang === "bn";
  const allProducts = await getServerProducts(API_CONFIG.companyId);

  const flashSaleProducts: ProductProps[] = (allProducts || [])
    .filter((p: any) => p.isFlashSell && p.isActive !== false)
    .map((p: any) => {
      const basePrice = Number(p.price || 0);
      const salePrice = Number(p.flashSellPrice ?? p.discountPrice ?? basePrice);
      const off =
        basePrice > 0 && salePrice < basePrice
          ? Math.round(((basePrice - salePrice) / basePrice) * 100)
          : 0;
      return {
        title: getProductName(p, lang),
        documentId: String(p.id),
        off,
        SKU: p.sku || String(p.id),
        reviews: [],
        images: (p.images || []).map((img: any, i: number) => ({
          name: img.alt || `Image ${i + 1}`,
          url: img.url,
        })),
        variant: [
          {
            price: salePrice,
            size: "Standard",
            available_quantity: Number(p.stock ?? 10),
            stock_status: Number(p.stock ?? 10) > 0 ? "in_stock" : "out_of_stock",
          },
        ],
      };
    });

  // Calculate average discount
  const avgDiscount =
    flashSaleProducts.length > 0
      ? Math.round(
          flashSaleProducts.reduce((sum: number, p: ProductProps) => {
            return sum + p.off;
          }, 0) / flashSaleProducts.length,
        )
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-5 py-8">
      {/* Header Section */}
      <div className="mb-8">
        <div className="bg-black rounded-lg p-6 text-white mb-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">
                {isBn ? "ফ্ল্যাশ সেল" : "Flash Sale"}
              </h1>
              <p className="text-lg opacity-90">
                {isBn
                  ? `${avgDiscount}% পর্যন্ত ছাড়! সীমিত সময়ের অফার`
                  : `Up to ${avgDiscount}% OFF! Limited Time Offers`}
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="bg-white/20 rounded-lg px-4 py-2">
                <span className="text-sm font-semibold">
                  {isBn
                    ? `${flashSaleProducts.length}টি পণ্য সেলে আছে`
                    : `${flashSaleProducts.length} Products on Sale`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{isBn ? "সাজান:" : "Sort by:"}</span>
            <select className="border border-gray-300 rounded-md px-3 py-2">
              <option>{isBn ? "ডিসকাউন্ট %" : "Discount %"}</option>
              <option>{isBn ? "দাম: কম থেকে বেশি" : "Price: Low to High"}</option>
              <option>{isBn ? "দাম: বেশি থেকে কম" : "Price: High to Low"}</option>
              <option>{isBn ? "সর্বশেষ" : "Newest"}</option>
            </select>
          </div>
          <div className="text-sm text-gray-600">
            {isBn
              ? `${flashSaleProducts.length}টি পণ্য দেখানো হচ্ছে`
              : `Showing ${flashSaleProducts.length} products`}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {flashSaleProducts.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">😔</div>
          <h3 className="text-xl font-semibold text-gray-600 mb-2">
            No Flash Sale Products Available
          </h3>
          <p className="text-gray-500">
            Please check back later for amazing deals!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {flashSaleProducts.map((product: ProductProps) => (
            <div
              key={product.SKU}
              className="flex flex-col justify-between gap-3 cursor-pointer select-none hover:scale-105 transition-transform duration-200"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}

      {/* Call to Action */}
      {flashSaleProducts.length > 0 && (
        <div className="mt-12 text-center">
          <div className="bg-gray-100 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Don&apos;t Miss Out!
            </h3>
            <p className="text-gray-600 mb-4">
              These flash sale deals are available for a limited time only.
            </p>
            <button className="bg-black text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-800 transition-all duration-200">
              Shop All Deals
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlashSaleListing;

