'use client';

import { useState } from 'react';
import Description from './Description';
import ReturnPolicies from './ReturnPolicies';
import Reviews from './Reviews';
import { Review } from '@/types/review';
import { useLanguage } from '@/context/LanguageContext';

interface CategoryProps {
  name: string;
  slug: string;
}
interface ImageProps {
  name: string;
  url: string;
}
interface VariantProps {
  available_quantity: number;
  id: string;
  price: number;
  size: string;
  stock_status: string;
}
interface Block {
  id: string;
  type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
  content: string | string[];
}
interface DescriptionProps {
  id?: string;
  summary?: string;
  blocks?: Block[];
}

interface ProductProps {
  product: {
    id?: number | string;
    SKU: string;
    documentId: string;
    off: number;
    title: string;
    total_sale: number;
    categories: CategoryProps[];
    description: DescriptionProps;
    images: ImageProps[];
    reviews: Review[];
    variant: VariantProps[];
    companyId?: string;
  };
  returnPolicyContent?: string;
}

const Tab: React.FC<ProductProps> = ({ product, returnPolicyContent }) => {
  const [activeKey, setActiveKey] = useState('1');
  const { dict } = useLanguage();
  const d = dict.productDetails;

  const tabs = [
    { key: '1', label: d?.descriptionTab || 'বর্ণনা' },
    { key: '2', label: d?.reviewsTab || 'রিভিউ' },
    { key: '3', label: d?.returnPoliciesTab || 'রিটার্ন নীতিমালা' },
  ];

  return (
    <div>
      <div className="flex gap-1 border-b border-gray-200 mb-4">
        {tabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveKey(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-px ${
              activeKey === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div>
        {activeKey === '1' && (
          <Description
            description={{
              id: product?.description?.id,
              summary: product?.description?.summary,
              blocks: product?.description?.blocks || [],
            }}
          />
        )}
        {activeKey === '2' && (
          <Reviews
            reviews={product?.reviews}
            productId={Number(product?.documentId || product?.id)}
            companyId={product?.companyId}
          />
        )}
        {activeKey === '3' && <ReturnPolicies content={returnPolicyContent} />}
      </div>
    </div>
  );
};

export default Tab;

