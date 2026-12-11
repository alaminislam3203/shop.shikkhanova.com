import { useCart } from '../../../../context/CartContext';
import { useAuth } from '../../../../context/AuthContext';
import { TbCurrencyTaka } from 'react-icons/tb';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingCart } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface AddToCartButtonProps {
  totalQuantity: number;
  price: number;
  productId: number;
  selectedAttributes?: Record<string, string>;
}

const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  totalQuantity,
  price,
  productId,
  selectedAttributes,
}) => {
  const { addCartItem } = useCart();
  const { userSession } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const { dict } = useLanguage();
  const d = dict.productDetails;

  const handleAdd = async () => {
    if (!productId) {
      toast.error(d?.productNotFound || 'Product not found');
      return;
    }

    if (!userSession?.accessToken) {
      toast(d?.loginToAddCart || 'Please login to add items to cart', { icon: '🔒' });
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || '/')}`);
      return;
    }

    try {
      setLoading(true);
      await addCartItem(productId, totalQuantity, selectedAttributes);
      toast.success(d?.addedToCart || 'Added to cart');
      router.push('/view-cart');
    } catch (error: unknown) {
      const err = error as { message?: string };
      const msg = err?.message || d?.failedToAddCart || 'Failed to add to cart';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const total = Number(price || 0) * totalQuantity;

  return (
    <button
      onClick={handleAdd}
      disabled={loading}
      className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primaryDark transition-all ease-linear duration-200 px-4 py-2.5 rounded-sm text-white font-semibold sm:text-base text-xs disabled:opacity-70"
    >
      <div className="flex items-center justify-center gap-1">
        <ShoppingCart />
      </div>
      <span>{loading ? (d?.addingToCart || 'Adding...') : (d?.addToCart || 'ADD TO CART')}</span>
    </button>
  );
};

export default AddToCartButton;

