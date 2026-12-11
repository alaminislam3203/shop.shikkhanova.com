import en from './locales/en.json';
import bn from './locales/bn.json';

const dictionaries = { en, bn };

export function getDictionary(lang) {
  return dictionaries[lang] || dictionaries.en;
}

