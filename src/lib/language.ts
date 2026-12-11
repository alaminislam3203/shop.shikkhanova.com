export const LANGUAGE_COOKIE = 'site_lang';
export type Lang = 'en' | 'bn';

export function getProductName(
  product: { name?: string; name_en?: string; name_bn?: string },
  lang: Lang,
): string {
  if (lang === 'bn') {
    return product.name_bn || product.name_en || product.name || '';
  }
  return product.name_en || product.name || '';
}

