'use client';

import { cn } from '../../../../utils/cn';
import { useLanguage } from '@/context/LanguageContext';
import { useEffect, useMemo, useState } from 'react';

interface VariantProps {
  available_quantity: number;
  id: string;
  price: number;
  stock_status: string;
  attributes?: Record<string, string>; // { Color: "Red", Size: "XL" }
  // legacy fallback
  size?: string;
}

const Variant = ({
  variant,
  handlePrice,
}: {
  variant: VariantProps[];
  handlePrice: (price: number | undefined, variant?: VariantProps) => void;
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  // normalize legacy `size` field into attributes.Size so old data still works
  const normalizedVariants = useMemo(() => {
    return (variant || []).map(v => {
      if (v.attributes && Object.keys(v.attributes).length > 0) return v;
      if (v.size) return { ...v, attributes: { Size: v.size } };
      return { ...v, attributes: {} };
    });
  }, [variant]);

  // Discover all attribute groups dynamically: { Color: ["Red","Blue"], Size: ["M","XL"] }
  const attributeGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    normalizedVariants.forEach(v => {
      Object.entries(v.attributes || {}).forEach(([key, val]) => {
        if (!groups[key]) groups[key] = [];
        if (!groups[key].includes(val)) groups[key].push(val);
      });
    });
    return groups;
  }, [normalizedVariants]);

  const attributeNames = Object.keys(attributeGroups);

  // selectedAttrs: { Color: "Red", Size: "XL" }
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(
    () => {
      const first = normalizedVariants[0];
      return first?.attributes ? { ...first.attributes } : {};
    },
  );

  // Find the variant matching current selection
  const activeVariant = useMemo(() => {
    if (attributeNames.length === 0) return normalizedVariants[0];
    return (
      normalizedVariants.find(v =>
        attributeNames.every(
          name => v.attributes?.[name] === selectedAttrs[name],
        ),
      ) ?? normalizedVariants[0]
    );
  }, [normalizedVariants, attributeNames, selectedAttrs]);

  useEffect(() => {
    if (!normalizedVariants.length) return;
    handlePrice(activeVariant?.price, activeVariant);
  }, [activeVariant, handlePrice, normalizedVariants.length]);

  const handleSelect = (attrName: string, value: string) => {
    setSelectedAttrs(prev => ({ ...prev, [attrName]: value }));
  };

  // For a given attribute+value, check if it's selectable given other current selections
  const isValueAvailable = (attrName: string, value: string) => {
    return normalizedVariants.some(v => {
      if (v.attributes?.[attrName] !== value) return false;
      return attributeNames
        .filter(n => n !== attrName)
        .every(n => v.attributes?.[n] === selectedAttrs[n]);
    });
  };

  const stockStatus = activeVariant?.stock_status;
  const stockQuantity = activeVariant?.available_quantity;

  const hasMeaningfulAttrs = attributeNames.some(
    name =>
      attributeGroups[name].length > 1 ||
      (attributeGroups[name][0] &&
        attributeGroups[name][0].toLowerCase() !== 'default'),
  );
  if (!normalizedVariants.length) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="border-[1.5px] text-gray-800 max-w-max px-3 py-0.5 border-primary font-medium rounded sm:text-sm text-xs">
        {stockStatus === 'upcoming'
          ? isBn ? 'শীঘ্রই আসছে' : 'Upcoming'
          : stockQuantity === 0
            ? isBn ? 'স্টক শেষ' : 'Out of Stock'
            : isBn ? `স্টকে আছে (${stockQuantity})` : `In Stock (${stockQuantity})`}
      </div>

      {hasMeaningfulAttrs &&
        attributeNames.map(attrName => (
          <div key={attrName}>
            <h2 className="sm:text-lg text-base font-medium">{attrName}</h2>
            <div className="flex gap-2 items-center flex-wrap">
              {attributeGroups[attrName].map(value => {
                const available = isValueAvailable(attrName, value);
                const isActive = selectedAttrs[attrName] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!available}
                    onClick={() => handleSelect(attrName, value)}
                    className={cn(
                      'border-[1.5px] border-gray-300 px-3 py-1 rounded-lg hover:border-primary transition-all ease-linear duration-200',
                      isActive ? 'border-primary bg-black text-white' : '',
                      !available
                        ? 'opacity-40 cursor-not-allowed hover:border-gray-300'
                        : '',
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
    </div>
  );
};

export default Variant;

