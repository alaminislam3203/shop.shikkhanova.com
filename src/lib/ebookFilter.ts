const BLOCKED_TERMS = [
  'erotica',
  'erotic',
  'porn',
  'pornography',
  'hentai',
  'xxx',
  'nsfw',
  'bdsm',
  'fetish',
  'nude',
  'nudity',
  'playboy',
  'penthouse',
  'kamasutra',
  'kama sutra',
  'smut',
  '18+',
  'adult fiction',
  'sexuality',
  'sexual',
  'stripper',
  'escort',
  'brothel',
  'prostitution',
  'orgasm',
  'masturbation',
  'incest',
  'choti',
  'choti golpo',
  'চটি',
  'চটি গল্প',
  'যৌন',
  'অশ্লীল',
  'পর্ন',
  'নগ্ন',
];

const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;

function normalizeText(val?: string | null): string {
  return (val || '').toLowerCase().trim();
}

export function isBlockedQuery(query?: string | null): boolean {
  const q = normalizeText(query);
  if (!q) return false;
  return BLOCKED_TERMS.some((term) => q.includes(term));
}

export function isBlockedBook(book: {
  title?: string;
  subtitle?: string;
  description?: string;
  subjects?: string[];
}): boolean {
  const combined = [
    book.title || '',
    book.subtitle || '',
    book.description || '',
    ...(Array.isArray(book.subjects) ? book.subjects : []),
  ]
    .join(' ')
    .toLowerCase();

  return BLOCKED_TERMS.some((term) => {
    if (term.length <= 4 && /^[a-z0-9+]+$/.test(term)) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(combined);
    }
    return combined.includes(term);
  });
}

export function isBengaliBook(book: {
  title?: string;
  authors?: string[];
  languages?: string[];
}): boolean {
  if (Array.isArray(book.languages) && book.languages.includes('ben')) {
    return true;
  }
  if (BENGALI_CHAR_REGEX.test(book.title || '')) {
    return true;
  }
  if (Array.isArray(book.authors) && book.authors.some((a) => BENGALI_CHAR_REGEX.test(a))) {
    return true;
  }
  return false;
}
