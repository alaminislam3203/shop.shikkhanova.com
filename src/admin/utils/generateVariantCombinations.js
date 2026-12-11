// utils/generateVariantCombinations.js

export function generateVariantCombinations(
  attributeGroups,
  basePrice = 0,
  baseStock = 0,
) {
  // শুধু value থাকা group গুলো নিন
  const validGroups = attributeGroups.filter(g => g.values.length > 0);

  if (validGroups.length === 0) return [];

  // Cartesian product
  const combos = validGroups.reduce(
    (acc, group) => {
      const result = [];
      acc.forEach(comboSoFar => {
        group.values.forEach(value => {
          result.push({ ...comboSoFar, [group.name]: value });
        });
      });
      return result;
    },
    [{}], // শুরুতে একটা empty combination দিয়ে শুরু
  );

  return combos.map((attrs, index) => ({
    id: `variant-${Date.now()}-${index}`,
    attributes: attrs, // { Color: "Red", Size: "M" }
    price: basePrice,
    stock: baseStock,
    sku: '',
  }));
}
