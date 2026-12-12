'use client';
import { cn } from '../../../../utils/cn';
import { useLanguage } from '@/context/LanguageContext';
import Image from 'next/image';
import { useState } from 'react';

interface ImageItem {
  name: string;
  url: string;
}
interface ImageGalleryProps {
  images: ImageItem[];
  off?: number;
}

const DiscountTag: React.FC<{ off: number }> = ({ off }) => {
  return (
    <div className="absolute top-2.5 left-2.5 z-10 w-20 h-20 drop-shadow-md">
      <svg viewBox="0 0 200 200" className="w-full h-full">
        {/* Tag body */}
        <g transform="rotate(45 100 100)">
          <path
            d="M55 8 H145 L192 55 V175 A17 17 0 0 1 175 192 H25 A17 17 0 0 1 8 175 V55 Z"
            fill="#E5231B"
          />
          {/* String */}
          <line
            x1="18"
            y1="18"
            x2="60"
            y2="60"
            stroke="#2b2b2b"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <circle cx="63" cy="63" r="15" fill="white" />
        </g>

        {/* Percentage  numbering  */}
        <text
          x="105"
          y="112"
          textAnchor="middle"
          fontSize={off >= 100 ? 40 : off >= 10 ? 56 : 64}
          fontWeight="700"
          fill="white"
          fontFamily="Arial, sans-serif"
        >
          {off}%
        </text>
        {/* OFF label  */}
        <text
          x="100"
          y="162"
          textAnchor="middle"
          fontSize="40"
          fontWeight="700"
          fill="white"
          fontFamily="Arial, sans-serif"
          letterSpacing="1"
        >
          OFF
        </text>
      </svg>
    </div>
  );
};

const ImageGallery: React.FC<ImageGalleryProps> = ({ images, off }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [currentImage, setCurrentImage] = useState(0);

  const validImages = images?.filter(img => img?.url && img.url.trim()) || [];

  if (validImages.length === 0) {
    return (
      <div className="w-full aspect-square md:aspect-[4/3] rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 text-sm">
        {isBn ? 'কোনো ছবি পাওয়া যায়নি' : 'No images available'}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="relative w-full aspect-square md:aspect-[4/3] overflow-hidden rounded-xl bg-gray-50 border border-gray-100">
        {off !== undefined && off > 0 && <DiscountTag off={off} />}
        <Image
          src={validImages[currentImage]?.url}
          alt={validImages[currentImage]?.name || 'Shikkha Nova Shop Product Image'}
          fill
          className="object-contain p-2"
          priority
        />
      </div>
      <div className="grid grid-cols-5 gap-2">
        {validImages.map((item, index) => (
          <button
            key={index}
            onClick={() => setCurrentImage(index)}
            className={cn(
              'relative aspect-square overflow-hidden rounded-lg border bg-gray-50 transition-all',
              currentImage === index
                ? 'border-black ring-1 ring-black'
                : 'border-gray-200 hover:border-gray-400',
            )}
          >
            <Image
              src={item.url}
              alt={`Thumbnail ${index + 1}`}
              fill
              className="object-contain p-1"
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ImageGallery;

