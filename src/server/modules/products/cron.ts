import * as productService from './service';

export async function autoDeleteOldProductTrash() {
  return productService.autoDeleteOldProductTrash();
}
