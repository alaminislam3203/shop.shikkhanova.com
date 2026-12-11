// components/sections/ProductVariantCombinationSection.jsx
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { generateVariantCombinations } from '@/admin/utils/generateVariantCombinations';

function ProductVariantCombinationSection({
  attributeGroups,
  variantCombinations,
  setVariantCombinations,
  basePrice,
  baseStock,
}) {
  const { t } = useTranslation();
  // attributeGroups পরিবর্তন হলেই regenerate করুন,
  // কিন্তু আগে থেকে edit করা price/stock যতটা সম্ভব সংরক্ষণ করুন
  useEffect(() => {
    const fresh = generateVariantCombinations(
      attributeGroups,
      basePrice,
      baseStock,
    );

    setVariantCombinations(prev => {
      return fresh.map(newCombo => {
        // আগের combination-এর মধ্যে একই attribute match করলে সেই data রাখুন
        const existing = prev.find(
          p =>
            JSON.stringify(p.attributes) ===
            JSON.stringify(newCombo.attributes),
        );
        return existing
          ? { ...newCombo, ...existing, id: existing.id }
          : newCombo;
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(attributeGroups)]);

  const updateCombination = useCallback(
    (id, field, value) => {
      setVariantCombinations(prev =>
        prev.map(c => (c.id === id ? { ...c, [field]: value } : c)),
      );
    },
    [setVariantCombinations],
  );

  if (variantCombinations.length === 0) return null;

  const attributeNames = attributeGroups
    .filter(g => g.values.length > 0)
    .map(g => g.name);

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
        {t('products.generatedVariants', 'Generated Variants')} ({variantCombinations.length})
      </h3>
      <p className="text-xs text-gray-500">
        {t('products.generatedVariantsHint', 'Set price / stock / SKU separately for each combination')}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-slate-700 text-left">
              {attributeNames.map(name => (
                <th key={name} className="py-2 pr-3 font-medium text-gray-600">
                  {name}
                </th>
              ))}
              <th className="py-2 pr-3 font-medium text-gray-600">{t('products.price', 'Price')}</th>
              <th className="py-2 pr-3 font-medium text-gray-600">{t('products.stock', 'Stock')}</th>
              <th className="py-2 pr-3 font-medium text-gray-600">{t('products.sku', 'SKU')}</th>
            </tr>
          </thead>
          <tbody>
            {variantCombinations.map(combo => (
              <tr
                key={combo.id}
                className="border-b border-gray-100 dark:border-slate-800"
              >
                {attributeNames.map(name => (
                  <td key={name} className="py-2 pr-3">
                    {combo.attributes[name]}
                  </td>
                ))}
                <td className="py-2 pr-3">
                  <input
                    type="number"
                    value={combo.price}
                    onChange={e =>
                      updateCombination(
                        combo.id,
                        'price',
                        parseFloat(e.target.value) || 0,
                      )
                    }
                    className="w-20 rounded border border-gray-300 dark:border-slate-700 px-2 py-1 bg-transparent"
                  />
                </td>
                <td className="py-2 pr-3">
                  <input
                    type="number"
                    value={combo.stock}
                    onChange={e =>
                      updateCombination(
                        combo.id,
                        'stock',
                        parseInt(e.target.value) || 0,
                      )
                    }
                    className="w-16 rounded border border-gray-300 dark:border-slate-700 px-2 py-1 bg-transparent"
                  />
                </td>
                <td className="py-2 pr-3">
                  <input
                    type="text"
                    value={combo.sku}
                    onChange={e =>
                      updateCombination(combo.id, 'sku', e.target.value)
                    }
                    placeholder="Auto"
                    className="w-28 rounded border border-gray-300 dark:border-slate-700 px-2 py-1 bg-transparent"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ProductVariantCombinationSection;
