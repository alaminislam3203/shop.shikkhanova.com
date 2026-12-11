'use client';
import Quantity from '../../../../components/shared/Quantity';
import AddToCartButton from './AddToCartButton';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

interface ProductCartProps {
  price: number;
  productId: number;
  quantity: number;
  onChangeQuantity: (q: number) => void;
  selectedAttributes?: Record<string, string>;
  buyNowHref?: string;
  whatsappHref?: string;
  callHref?: string;
}

const ProductCart = ({
  price,
  productId,
  quantity,
  onChangeQuantity,
  selectedAttributes,
  buyNowHref = '#',
  whatsappHref = '#',
  callHref = 'tel:',
}: ProductCartProps) => {
  const { dict } = useLanguage();
  const d = dict.productDetails;

  const handleIncrement = async () => {
    onChangeQuantity(quantity + 1);
  };
  const handleDecrement = async () => {
    if (quantity > 1) {
      onChangeQuantity(quantity - 1);
    }
  };
  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Quantity row */}
      <div className="self-start">
        <Quantity
          quantity={quantity}
          handleDecrement={handleDecrement}
          handleIncrement={handleIncrement}
          primary
        />
      </div>

      {/* Add to Cart + Buy Now row */}
      <div className="grid grid-cols-2 gap-3">
        <AddToCartButton
          totalQuantity={quantity}
          price={price}
          productId={productId}
          selectedAttributes={selectedAttributes}
        />
        <Link
          href={buyNowHref}
          className="flex items-center justify-center bg-primaryDark hover:bg-primary text-white rounded-sm sm:text-base text-sm px-4 py-1.5 transition-all uppercase text-center"
        >
          {d?.buyNow || 'BUY NOW'}
        </Link>
      </div>

      {/* WhatsApp + Call Row */}
      <div className="grid grid-cols-2 gap-3">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-sm sm:text-base text-xs px-4 py-1.5 transition-all uppercase text-center leading-tight"
        >
          {d?.orderOnWhatsapp || 'Order On WhatsApp'}
        </a>

        <a
          href={callHref}
          className="flex items-center justify-center gap-2 bg-blue-800 hover:bg-blue-900 text-white rounded-sm sm:text-base text-sm px-4 py-1.5 transition-all uppercase text-center leading-tight"
        >
          {d?.callForOrder || 'Call For Order'}
        </a>
      </div>
    </div>
  );
};

export default ProductCart;

