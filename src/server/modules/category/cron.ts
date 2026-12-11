import * as categoryService from './service';

export async function cleanupTrashedCategories() {
  return categoryService.hardDeleteTrashedCategoriesOlderThanDays(30);
}
