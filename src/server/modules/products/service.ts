import { In, IsNull, MoreThanOrEqual } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import {
  ActivityAction,
  ActivityEntity,
  ActivityLog,
  CategoryEntity,
  Notification,
  NotificationChannel,
  NotificationType,
  Order,
  ProductEntity,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

const cache = new Map<string, { value: any; expiresAt: number }>();

function clearCache(companyId: string) {
  const prefix = `products:company_${companyId}`;
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

async function logProductActivity(params: {
  companyId: string;
  action: ActivityAction;
  entityId: number;
  entityName: string;
  description: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  performedByUserId?: number;
}) {
  if (!params.performedByUserId) return;
  try {
    const logRepo = await getRepo(ActivityLog);
    await logRepo.save(
      logRepo.create({
        companyId: params.companyId,
        action: params.action,
        entity: ActivityEntity.PRODUCT,
        entityId: params.entityId,
        entityName: params.entityName,
        description: params.description,
        oldValues: params.oldValues,
        newValues: params.newValues,
        performedByUserId: params.performedByUserId,
      }),
    );
  } catch (e) {
    console.error('Failed to log product activity:', e);
  }
}

async function saveProductNotification(
  companyId: string,
  type: NotificationType,
  subject: string,
  message: string,
  metadata?: Record<string, any>,
) {
  try {
    const repo = await getRepo(Notification);
    await repo.save(
      repo.create({
        companyId,
        type,
        channel: NotificationChannel.EMAIL,
        recipient: 'store',
        subject,
        message,
        status: 'sent',
        metadata,
      }),
    );
  } catch (e) {
    console.error('Failed to save product notification:', e);
  }
}

export async function createProduct(
  createDto: Record<string, any>,
  companyId: string,
  performedByUserId?: number,
  resellerId?: number,
): Promise<ProductEntity> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const productRepo = await getRepo(ProductEntity);
  const categoryRepo = await getRepo(CategoryEntity);

  let sku = createDto.sku?.trim();
  if (!sku) {
    sku = `PROD-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  const existingProduct = await productRepo.findOne({
    where: { sku, companyId },
  });
  if (existingProduct) {
    throw BadRequest(`Product with SKU "${sku}" already exists`);
  }

  if (createDto.categoryId == null) {
    throw BadRequest('Category is required');
  }
  const category = await categoryRepo.findOne({
    where: { id: createDto.categoryId, companyId },
  });
  if (!category) throw NotFound('Category not found');

  try {
    const product = productRepo.create({
      name: createDto.name_en || createDto.name,
      name_en: createDto.name_en || createDto.name,
      name_bn: createDto.name_bn,
      sku,
      price: createDto.price,
      discountPrice: createDto.discountPrice,
      category,
      isActive: createDto.isActive ?? true,
      status: createDto.status || 'published',
      description_en: createDto.description_en,
      description_bn: createDto.description_bn,
      images: createDto.images,
      thumbnail: createDto.thumbnail,
      isFlashSell: createDto.isFlashSell ?? false,
      flashSellStartTime: createDto.flashSellStartTime
        ? new Date(createDto.flashSellStartTime)
        : undefined,
      flashSellEndTime: createDto.flashSellEndTime
        ? new Date(createDto.flashSellEndTime)
        : undefined,
      flashSellPrice: createDto.flashSellPrice,
      stock: createDto.stock ?? 0,
      newStock: createDto.newStock ?? 0,
      sold: createDto.sold ?? 0,
      totalIncome: createDto.totalIncome ?? 0,
      isLowStock: createDto.isLowStock ?? false,
      sizes: createDto.sizes,
      variantAttributes: createDto.variantAttributes,
      variants: createDto.variants,
      hasVariants: createDto.hasVariants ?? false,
      weight: createDto.weight,
      length: createDto.length,
      breadth: createDto.breadth,
      width: createDto.width,
      unit: createDto.unit ?? 'Piece',
      productType: createDto.productType ?? 'physical',
      bookMeta: createDto.bookMeta,
      samplePdfUrl: createDto.samplePdfUrl,
      ebookUrl: createDto.ebookUrl,
      companyId,
      resellerId,
    });

    const saved = await productRepo.save(product);

    await logProductActivity({
      companyId,
      action: ActivityAction.CREATE,
      entityId: saved.id,
      entityName: saved.name,
      description: `Created product: ${saved.name} (${saved.sku})`,
      newValues: { name: saved.name, sku: saved.sku, price: saved.price },
      performedByUserId,
    });

    await saveProductNotification(
      companyId,
      NotificationType.PRODUCT_ADDED,
      'New Product Added',
      `Product "${saved.name}" (SKU: ${saved.sku}) has been added.`,
      { productId: saved.id, sku: saved.sku },
    );

    const stock = saved.stock ?? 0;
    if (stock <= 0) {
      await saveProductNotification(
        companyId,
        NotificationType.OUT_OF_STOCK,
        'Out of Stock Alert',
        `Product "${saved.name}" (SKU: ${saved.sku}) is out of stock.`,
        { productId: saved.id, sku: saved.sku, stock: 0 },
      );
    } else if (stock <= 5) {
      await saveProductNotification(
        companyId,
        NotificationType.LOW_STOCK,
        'Low Stock Alert',
        `Product "${saved.name}" (SKU: ${saved.sku}) is low on stock (${stock} remaining).`,
        { productId: saved.id, sku: saved.sku, stock },
      );
    }

    clearCache(companyId);
    return saved;
  } catch (error: any) {
    if (error?.code === '23505') {
      throw BadRequest(`Product with SKU "${sku}" already exists`);
    }
    throw error;
  }
}

export async function findAllProducts(
  companyId: string,
  options?: {
    relations?: string[];
    status?: 'draft' | 'published' | 'trashed';
    resellerId?: number;
  },
): Promise<ProductEntity[]> {
  const cacheKey = `products:company_${companyId}:list:${JSON.stringify(options || {})}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const productRepo = await getRepo(ProductEntity);
  const relations = options?.relations || ['category'];
  const where: any = { deletedAt: IsNull(), companyId };
  where.status = options?.status || 'published';
  if (options?.resellerId) where.resellerId = options.resellerId;

  const result = await productRepo.find({
    where,
    relations: relations.includes('category')
      ? relations
      : [...relations, 'category'],
    order: { id: 'DESC' },
  });

  cache.set(cacheKey, { value: result, expiresAt: Date.now() + 30 * 1000 });
  return result;
}

export async function findPublicProducts(
  companyId: string,
  options?: {
    categorySlug?: string;
    limit?: number;
    offset?: number;
    search?: string;
  },
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  const select: any = {
    id: true,
    name: true,
    name_en: true,
    name_bn: true,
    sku: true,
    price: true,
    discountPrice: true,
    thumbnail: true,
    images: true,
    status: true,
    isFlashSell: true,
    flashSellPrice: true,
    flashSellStartTime: true,
    flashSellEndTime: true,
    stock: true,
    createdAt: true,
    description_en: true,
    category: {
      id: true,
      name: true,
      slug: true,
    },
  };

  const where: any = {
    companyId,
    status: 'published',
    deletedAt: IsNull(),
    isActive: true,
  };
  if (options?.categorySlug) {
    where.category = { slug: options.categorySlug };
  }

  return productRepo.find({
    select,
    where,
    relations: ['category'],
    take: options?.limit || 20,
    skip: options?.offset || 0,
    order: { createdAt: 'DESC' },
  });
}

export async function findPublicProductsByCategory(
  companyId: string,
  categoryName?: string,
  categoryId?: number,
  options?: { limit?: number; offset?: number },
): Promise<ProductEntity[]> {
  if (!companyId) return [];
  const categoryRepo = await getRepo(CategoryEntity);
  const productRepo = await getRepo(ProductEntity);

  let categoryIdToFilter: number | undefined;
  if (categoryId != null && Number.isFinite(categoryId)) {
    const category = await categoryRepo.findOne({
      where: { id: categoryId, companyId, deletedAt: IsNull() },
    });
    if (!category) return [];
    categoryIdToFilter = category.id;
  } else if (categoryName && String(categoryName).trim()) {
    const name = String(categoryName).trim();
    let category = await categoryRepo.findOne({
      where: { name, companyId, deletedAt: IsNull() },
    });
    if (!category) {
      const slug = name.toLowerCase().replace(/\s+/g, '-');
      category = await categoryRepo.findOne({
        where: { slug, companyId, deletedAt: IsNull() },
      });
    }
    if (!category) return [];
    categoryIdToFilter = category.id;
  } else {
    return [];
  }

  const take =
    Number.isFinite(options?.limit) && (options!.limit as number) > 0
      ? Math.min(options!.limit as number, 100)
      : 20;
  const skip =
    Number.isFinite(options?.offset) && (options!.offset as number) >= 0
      ? (options!.offset as number)
      : 0;

  return productRepo.find({
    select: {
      id: true,
      name: true,
      name_en: true,
      name_bn: true,
      sku: true,
      price: true,
      discountPrice: true,
      thumbnail: true,
      images: true,
      description_en: true,
      description_bn: true,
      status: true,
      isFlashSell: true,
      flashSellPrice: true,
      flashSellStartTime: true,
      flashSellEndTime: true,
      stock: true,
      productType: true,
      bookMeta: true,
      samplePdfUrl: true,
      createdAt: true,
      category: {
        id: true,
        name: true,
        slug: true,
      },
    } as any,
    where: {
      companyId,
      status: 'published',
      deletedAt: IsNull(),
      isActive: true,
      category: { id: categoryIdToFilter },
    },
    relations: ['category'],
    take,
    skip,
    order: { createdAt: 'DESC' },
  });
}

export async function findPublicOneProduct(
  companyId: string,
  identifier: string | number,
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const where: any = {
    companyId,
    status: 'published',
    deletedAt: IsNull(),
    isActive: true,
  };
  if (typeof identifier === 'number' || !isNaN(Number(identifier))) {
    where.id = Number(identifier);
  } else {
    where.sku = identifier;
  }

  const product = await productRepo.findOne({
    select: {
      id: true,
      name: true,
      name_en: true,
      name_bn: true,
      sku: true,
      price: true,
      discountPrice: true,
      thumbnail: true,
      images: true,
      description_en: true,
      description_bn: true,
      status: true,
      isFlashSell: true,
      flashSellPrice: true,
      flashSellStartTime: true,
      flashSellEndTime: true,
      stock: true,
      productType: true,
      bookMeta: true,
      samplePdfUrl: true,
      createdAt: true,
      category: {
        id: true,
        name: true,
        slug: true,
      },
    } as any,
    where,
    relations: ['category'],
  });
  if (!product) throw NotFound('Product not found');
  return product;
}

export async function findProductsByCategory(
  companyId: string,
  categoryName?: string,
  categoryId?: number,
  options?: { relations?: string[] },
): Promise<ProductEntity[]> {
  const cacheKey = `products:company_${companyId}:category:${categoryId || 'null'}:${categoryName || 'null'}:${JSON.stringify(options || {})}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const categoryRepo = await getRepo(CategoryEntity);
  const productRepo = await getRepo(ProductEntity);

  let categoryIdToFilter: number | undefined;
  if (categoryId) {
    const category = await categoryRepo.findOne({
      where: { id: categoryId, companyId, deletedAt: IsNull() },
    });
    if (!category) return [];
    categoryIdToFilter = category.id;
  } else if (categoryName) {
    const category = await categoryRepo.findOne({
      where: { name: categoryName, companyId, deletedAt: IsNull() },
    });
    if (!category) return [];
    categoryIdToFilter = category.id;
  } else {
    return [];
  }

  const relations = options?.relations || ['category'];
  const finalRelations = relations.includes('category')
    ? relations
    : [...relations, 'category'];

  const result = await productRepo.find({
    where: {
      deletedAt: IsNull(),
      companyId,
      category: { id: categoryIdToFilter },
    },
    relations: finalRelations,
  });

  cache.set(cacheKey, { value: result, expiresAt: Date.now() + 300 * 1000 });
  return result;
}

export async function findOneProduct(
  id: number,
  companyId: string,
  options?: { relations?: string[]; includeTrashed?: boolean },
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const where: any = { id, companyId };
  if (!options?.includeTrashed) where.deletedAt = IsNull();
  const product = await productRepo.findOne({
    where,
    relations: options?.relations || ['category'],
  });
  if (!product) throw NotFound('Product not found');
  return product;
}

export async function updateProduct(
  id: number,
  updateDto: Record<string, any>,
  companyId: string,
  performedByUserId?: number,
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const categoryRepo = await getRepo(CategoryEntity);
  const product = await findOneProduct(id, companyId);
  const previousStock = product.stock ?? 0;
  const oldValues = {
    name: product.name,
    sku: product.sku,
    price: product.price,
    status: product.status,
    stock: previousStock,
  };

  if (updateDto.name_en) {
    product.name = updateDto.name_en;
    product.name_en = updateDto.name_en;
  }
  if (updateDto.name_bn) product.name_bn = updateDto.name_bn;
  if (updateDto.sku) {
    const existingProduct = await productRepo.findOne({
      where: { sku: updateDto.sku, companyId },
    });
    if (existingProduct && existingProduct.id !== id) {
      throw BadRequest(`Product with SKU "${updateDto.sku}" already exists`);
    }
    product.sku = updateDto.sku;
  }
  if (updateDto.price !== undefined) product.price = updateDto.price;
  if (updateDto.discountPrice !== undefined)
    product.discountPrice = updateDto.discountPrice;
  if (updateDto.isActive !== undefined) product.isActive = updateDto.isActive;
  if (updateDto.status !== undefined) product.status = updateDto.status;
  if (updateDto.description_en !== undefined)
    product.description_en = updateDto.description_en;
  if (updateDto.description_bn !== undefined)
    product.description_bn = updateDto.description_bn;
  if (updateDto.images !== undefined) product.images = updateDto.images;
  if (updateDto.thumbnail !== undefined) product.thumbnail = updateDto.thumbnail;
  if (updateDto.isFlashSell !== undefined)
    product.isFlashSell = updateDto.isFlashSell;
  if (updateDto.flashSellStartTime !== undefined) {
    product.flashSellStartTime = updateDto.flashSellStartTime
      ? new Date(updateDto.flashSellStartTime)
      : undefined;
  }
  if (updateDto.flashSellEndTime !== undefined) {
    product.flashSellEndTime = updateDto.flashSellEndTime
      ? new Date(updateDto.flashSellEndTime)
      : undefined;
  }
  if (updateDto.flashSellPrice !== undefined)
    product.flashSellPrice = updateDto.flashSellPrice;

  if (updateDto.stock !== undefined) {
    product.stock = updateDto.stock;
    product.isLowStock = updateDto.stock <= 5;
  }
  if (updateDto.newStock !== undefined) {
    product.stock = (product.stock || 0) + updateDto.newStock;
    product.newStock = updateDto.newStock;
    product.isLowStock = product.stock <= 5;
  }
  if (updateDto.sold !== undefined) product.sold = updateDto.sold;
  if (updateDto.productType !== undefined)
    product.productType = updateDto.productType;
  if (updateDto.bookMeta !== undefined) product.bookMeta = updateDto.bookMeta;
  if (updateDto.samplePdfUrl !== undefined)
    product.samplePdfUrl = updateDto.samplePdfUrl;
  if (updateDto.ebookUrl !== undefined) product.ebookUrl = updateDto.ebookUrl;
  if (updateDto.totalIncome !== undefined)
    product.totalIncome = updateDto.totalIncome;
  if (updateDto.isLowStock !== undefined)
    product.isLowStock = updateDto.isLowStock;

  if (updateDto.categoryId) {
    const category = await categoryRepo.findOne({
      where: { id: updateDto.categoryId, companyId },
    });
    if (!category) throw NotFound('Category not found');
    product.category = category;
  }

  if (updateDto.sizes !== undefined) product.sizes = updateDto.sizes;
  if (updateDto.variants !== undefined) product.variants = updateDto.variants;
  if (updateDto.variantAttributes !== undefined)
    product.variantAttributes = updateDto.variantAttributes;
  if (updateDto.hasVariants !== undefined)
    product.hasVariants = updateDto.hasVariants;
  if (updateDto.weight !== undefined) product.weight = updateDto.weight;
  if (updateDto.length !== undefined) product.length = updateDto.length;
  if (updateDto.breadth !== undefined) product.breadth = updateDto.breadth;
  if (updateDto.width !== undefined) product.width = updateDto.width;
  if (updateDto.unit !== undefined) product.unit = updateDto.unit;

  try {
    const saved = await productRepo.save(product);
    const stockChanged =
      updateDto.stock !== undefined || updateDto.newStock !== undefined;
    const finalStock = saved.stock ?? previousStock;
    const adjustment =
      updateDto.adjustment !== undefined
        ? updateDto.adjustment
        : stockChanged
          ? finalStock - previousStock
          : undefined;

    await logProductActivity({
      companyId,
      action: ActivityAction.UPDATE,
      entityId: saved.id,
      entityName: saved.name,
      description: `Updated product: ${saved.name} (${saved.sku})`,
      oldValues,
      newValues: {
        name: saved.name,
        sku: saved.sku,
        price: saved.price,
        status: saved.status,
        stock: finalStock,
        adjustment,
        reason: updateDto.reason,
      },
      performedByUserId,
    });

    await saveProductNotification(
      companyId,
      NotificationType.PRODUCT_UPDATED,
      'Product Updated',
      `Product "${saved.name}" (SKU: ${saved.sku}) was updated.`,
      { productId: saved.id, sku: saved.sku },
    );

    if (stockChanged) {
      const stock = saved.stock ?? 0;
      if (stock <= 0) {
        await saveProductNotification(
          companyId,
          NotificationType.OUT_OF_STOCK,
          'Out of Stock Alert',
          `Product "${saved.name}" (SKU: ${saved.sku}) is out of stock.`,
          { productId: saved.id, sku: saved.sku, stock: 0 },
        );
      } else if (stock <= 5) {
        await saveProductNotification(
          companyId,
          NotificationType.LOW_STOCK,
          'Low Stock Alert',
          `Product "${saved.name}" (SKU: ${saved.sku}) is low on stock (${stock} remaining).`,
          { productId: saved.id, sku: saved.sku, stock },
        );
      }
    }

    clearCache(companyId);
    return saved;
  } catch (error: any) {
    if (error?.code === '23505') {
      throw BadRequest(
        `Product with SKU "${updateDto.sku || product.sku}" already exists`,
      );
    }
    throw error;
  }
}

export async function softDeleteProduct(
  id: number,
  companyId: string,
  performedByUserId?: number,
): Promise<void> {
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id, companyId, deletedAt: IsNull() },
  });
  if (!product) throw NotFound('Product not found');

  product.status = 'trashed';
  product.deletedAt = new Date();
  await productRepo.save(product);

  await logProductActivity({
    companyId,
    action: ActivityAction.DELETE,
    entityId: product.id,
    entityName: product.name,
    description: `Moved product to trash: ${product.name} (${product.sku})`,
    performedByUserId,
  });
  clearCache(companyId);
}

export async function getTrashedProducts(
  companyId: string,
  resellerId?: number,
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  return productRepo.find({
    where: {
      status: 'trashed',
      companyId,
      ...(resellerId ? { resellerId } : {}),
    },
    relations: ['category'],
    withDeleted: true,
  });
}

export async function getDraftProducts(
  companyId: string,
  resellerId?: number,
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  return productRepo.find({
    where: {
      status: 'draft',
      deletedAt: IsNull(),
      companyId,
      ...(resellerId ? { resellerId } : {}),
    },
    relations: ['category'],
  });
}

export async function recoverProductFromTrash(
  id: number,
  companyId: string,
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id, companyId },
    relations: ['category'],
    withDeleted: true,
  });
  if (!product) throw NotFound('Product not found');
  if (product.status !== 'trashed') {
    throw BadRequest('Product is not in trash');
  }

  await productRepo
    .createQueryBuilder()
    .update(ProductEntity)
    .set({ status: 'published', deletedAt: null })
    .where('id = :id', { id })
    .andWhere('companyId = :companyId', { companyId })
    .execute();

  const recovered = await productRepo.findOne({
    where: { id, companyId },
    relations: ['category'],
  });
  if (!recovered) throw NotFound('Product not found after recovery');
  clearCache(companyId);
  return recovered;
}

export async function permanentDeleteProduct(
  id: number,
  companyId: string,
  performedByUserId?: number,
): Promise<void> {
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id, companyId, status: 'trashed' },
    withDeleted: true,
  });
  if (!product) throw NotFound('Product not found in trash');

  await logProductActivity({
    companyId,
    action: ActivityAction.DELETE,
    entityId: product.id,
    entityName: product.name,
    description: `Permanently deleted product: ${product.name} (${product.sku})`,
    performedByUserId,
  });

  await productRepo.remove(product);
  clearCache(companyId);
}

export async function autoDeleteOldProductTrash(): Promise<number> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const productRepo = await getRepo(ProductEntity);

  const productsToDelete = await productRepo
    .createQueryBuilder('product')
    .where('product.status = :status', { status: 'trashed' })
    .andWhere('product.deletedAt < :date', { date: thirtyDaysAgo })
    .getMany();

  if (productsToDelete.length > 0) {
    const companyIds = new Set(productsToDelete.map((p) => p.companyId));
    await productRepo.remove(productsToDelete);
    for (const cid of companyIds) clearCache(cid);
  }
  return productsToDelete.length;
}

export async function publishProductDraft(
  id: number,
  companyId: string,
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id, companyId, deletedAt: IsNull() },
  });
  if (!product) throw NotFound('Product not found');
  if (product.status !== 'draft') throw BadRequest('Product is not a draft');
  product.status = 'published';
  const saved = await productRepo.save(product);
  clearCache(companyId);
  return saved;
}

export async function toggleProductActive(
  id: number,
  active: boolean,
  companyId: string,
): Promise<ProductEntity> {
  const productRepo = await getRepo(ProductEntity);
  const product = await findOneProduct(id, companyId);
  product.isActive = active;
  const saved = await productRepo.save(product);
  clearCache(companyId);
  return saved;
}

export async function findTrendingProducts(
  companyId: string,
  days = 30,
  limit = 10,
): Promise<ProductEntity[]> {
  try {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - days);

    const orderRepo = await getRepo(Order);
    const productRepo = await getRepo(ProductEntity);

    const recentOrders = await orderRepo.find({
      where: {
        companyId,
        deletedAt: IsNull(),
        createdAt: MoreThanOrEqual(dateThreshold),
      },
    });

    const productSales = new Map<number, number>();
    recentOrders.forEach((order) => {
      if (Array.isArray(order.items)) {
        order.items.forEach((item) => {
          if (item.productId) {
            productSales.set(
              item.productId,
              (productSales.get(item.productId) || 0) + item.quantity,
            );
          }
        });
      }
    });

    const productIds = Array.from(productSales.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id)
      .filter(Boolean);

    if (productIds.length === 0) {
      return productRepo.find({
        where: {
          deletedAt: IsNull(),
          companyId,
          isActive: true,
          status: 'published',
        },
        relations: ['category'],
        order: { sold: 'DESC', createdAt: 'DESC' },
        take: limit,
      });
    }

    const products = await productRepo.find({
      where: {
        id: In(productIds),
        deletedAt: IsNull(),
        companyId,
        isActive: true,
      },
      relations: ['category'],
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    return productIds
      .map((id) => productMap.get(id))
      .filter(Boolean) as ProductEntity[];
  } catch (error) {
    console.error('Error in findTrendingProducts:', error);
    return [];
  }
}

export async function setFlashSell(
  productIds: number[],
  flashSellStartTime: Date,
  flashSellEndTime: Date,
  flashSellPrice: number | undefined,
  companyId: string,
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  const products = await productRepo.find({
    where: { id: In(productIds), deletedAt: IsNull(), companyId },
  });
  if (products.length !== productIds.length) {
    throw NotFound('One or more products not found');
  }
  if (flashSellEndTime <= flashSellStartTime) {
    throw BadRequest('Flash sell end time must be after start time');
  }
  products.forEach((p) => {
    p.isFlashSell = true;
    p.flashSellStartTime = flashSellStartTime;
    p.flashSellEndTime = flashSellEndTime;
    if (flashSellPrice !== undefined) p.flashSellPrice = flashSellPrice;
  });
  const saved = await productRepo.save(products);
  clearCache(companyId);
  return saved;
}

export async function removeFlashSell(
  productIds: number[],
  companyId: string,
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  const products = await productRepo.find({
    where: { id: In(productIds), deletedAt: IsNull(), companyId },
  });
  if (products.length !== productIds.length) {
    throw NotFound('One or more products not found');
  }
  products.forEach((p) => {
    p.isFlashSell = false;
    p.flashSellStartTime = undefined;
    p.flashSellEndTime = undefined;
    p.flashSellPrice = undefined;
  });
  const saved = await productRepo.save(products);
  clearCache(companyId);
  return saved;
}

export async function getActiveFlashSellProducts(
  companyId: string,
): Promise<ProductEntity[]> {
  const productRepo = await getRepo(ProductEntity);
  const now = new Date();
  return productRepo.find({
    where: {
      isFlashSell: true,
      deletedAt: IsNull(),
      companyId,
      flashSellEndTime: MoreThanOrEqual(now),
    },
    relations: ['category'],
  });
}

export async function getProductStockHistory(
  productId: number,
  companyId: string,
  limit = 50,
) {
  const logRepo = await getRepo(ActivityLog);
  const logs = await logRepo.find({
    where: {
      companyId,
      entity: ActivityEntity.PRODUCT,
      action: ActivityAction.UPDATE,
    },
    relations: ['performedBy'],
    order: { createdAt: 'DESC' },
    take: limit * 3,
  });

  const relevantLogs = logs
    .filter((log) => {
      if (log.entityId !== productId) return false;
      const oldStock = (log.oldValues as any)?.stock;
      const newStock = (log.newValues as any)?.stock;
      return typeof oldStock === 'number' || typeof newStock === 'number';
    })
    .slice(0, limit);

  return relevantLogs.map((log) => {
    const oldStock = (log.oldValues as any)?.stock ?? null;
    const newStock = (log.newValues as any)?.stock ?? null;
    let quantity = 0;
    if (typeof oldStock === 'number' && typeof newStock === 'number') {
      quantity = newStock - oldStock;
    } else {
      const adj = (log.newValues as any)?.adjustment;
      if (typeof adj === 'number') quantity = adj;
    }
    const type: 'IN' | 'OUT' = quantity >= 0 ? 'IN' : 'OUT';
    return {
      id: log.id,
      createdAt: log.createdAt,
      type,
      quantity,
      previousStock: oldStock,
      newStock,
      user: log.performedBy
        ? {
            id: log.performedBy.id,
            name: log.performedBy.name,
            email: log.performedBy.email,
          }
        : undefined,
      reason: (log.newValues as any)?.reason ?? null,
    };
  });
}

export async function bulkCreateProducts(
  products: Array<{
    name: string;
    sku: string;
    price: number;
    discountPrice?: number;
    categoryId: number;
    isActive?: boolean;
    description?: string | { summary?: string; blocks?: any[] };
    thumbnail?: string;
    images?: string;
    stock?: number;
  }>,
  companyId: string,
) {
  if (!companyId) throw BadRequest('CompanyId is required');
  const productRepo = await getRepo(ProductEntity);
  const categoryRepo = await getRepo(CategoryEntity);

  const success: ProductEntity[] = [];
  const failed: Array<{ row: number; data: any; error: string }> = [];

  const categories = await categoryRepo.find({
    where: { companyId, deletedAt: IsNull() },
  });
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  const skuSet = new Set<string>();
  const existingProducts = await productRepo.find({
    where: { companyId, deletedAt: IsNull() },
    select: ['sku'],
  });
  const existingSkus = new Set(existingProducts.map((p) => p.sku));

  for (let i = 0; i < products.length; i++) {
    const productData = products[i];
    const rowNumber = i + 2;

    try {
      if (
        !productData.name ||
        !productData.sku ||
        !productData.price ||
        !productData.categoryId
      ) {
        failed.push({
          row: rowNumber,
          data: productData,
          error: 'Missing required fields: name, sku, price, or categoryId',
        });
        continue;
      }

      if (skuSet.has(productData.sku)) {
        failed.push({
          row: rowNumber,
          data: productData,
          error: `Duplicate SKU in upload: ${productData.sku}`,
        });
        continue;
      }

      if (existingSkus.has(productData.sku)) {
        failed.push({
          row: rowNumber,
          data: productData,
          error: `SKU already exists: ${productData.sku}`,
        });
        continue;
      }

      const category = categoryMap.get(productData.categoryId);
      if (!category) {
        failed.push({
          row: rowNumber,
          data: productData,
          error: `Category not found: ${productData.categoryId}`,
        });
        continue;
      }

      let images:
        | { url: string; alt: string; isPrimary: boolean }[]
        | undefined;
      if (productData.images) {
        const imageUrls = productData.images
          .split(',')
          .map((url) => url.trim())
          .filter(Boolean);
        if (imageUrls.length > 0) {
          images = imageUrls.map((url, index) => ({
            url,
            alt: `${productData.name} image ${index + 1}`,
            isPrimary: index === 0,
          }));
        }
      }

      const product = productRepo.create({
        name: productData.name,
        name_en: productData.name,
        name_bn: (productData as any).name_bn,
        sku: productData.sku,
        price: productData.price,
        discountPrice: productData.discountPrice,
        category,
        isActive: productData.isActive ?? true,
        status: 'published',
        description_en:
          typeof productData.description === 'string'
            ? { summary: productData.description }
            : productData.description,
        description_bn: (productData as any).description_bn,
        images,
        thumbnail: productData.thumbnail,
        stock: productData.stock ?? 0,
        newStock: 0,
        sold: 0,
        totalIncome: 0,
        isLowStock: false,
        companyId,
      });
      const savedProduct = await productRepo.save(product);
      success.push(savedProduct);
      skuSet.add(productData.sku);
      existingSkus.add(productData.sku);
    } catch (error: any) {
      failed.push({
        row: rowNumber,
        data: productData,
        error: error?.message || 'Unknown error occurred',
      });
    }
  }

  clearCache(companyId);
  return { success, failed };
}

export async function seedDemoBooks(companyId: string) {
  if (!companyId) throw BadRequest('CompanyId is required');
  const productRepo = await getRepo(ProductEntity);
  const categoryRepo = await getRepo(CategoryEntity);

  // Find or create "Books & Guides" category
  let bookCategory = await categoryRepo.findOne({
    where: { companyId, slug: 'books-and-guides', deletedAt: IsNull() },
  });
  if (!bookCategory) {
    bookCategory = await categoryRepo.findOne({
      where: { companyId, deletedAt: IsNull() },
      order: { id: 'ASC' },
    });
  }
  if (!bookCategory) {
    bookCategory = await categoryRepo.save(
      categoryRepo.create({
        name: 'Books & Guides',
        slug: 'books-and-guides',
        isActive: true,
        photo: '/images/demo/academic-books-bundle.jpg',
        companyId,
      }),
    );
  }

  const demoBooks = [
    {
      sku: 'SN-BOOK-SSC-SCI-2026',
      name: 'SSC Science Complete Guide & Model Test (2026)',
      name_en: 'SSC Science Complete Guide & Model Test (2026)',
      name_bn: 'SSC বিজ্ঞান পূর্ণাঙ্গ গাইড ও মডেল টেস্ট (২০২৬)',
      price: 450,
      discountPrice: 350,
      stock: 50,
      thumbnail: '/images/demo/academic-books-bundle.jpg',
      images: [
        {
          url: '/images/demo/academic-books-bundle.jpg',
          alt: 'SSC Science Complete Guide',
          isPrimary: true,
        },
      ],
      description_en: {
        summary:
          'Chapter-wise board question analysis, MCQ bank, and creative solutions for SSC Science students.',
        blocks: [],
      },
      description_bn: {
        summary:
          'নবম-দশম (SSC) বিজ্ঞান বিভাগের শিক্ষার্থীদের জন্য অধ্যায়ভিত্তিক সৃজনশীল প্রশ্ন, MCQ ব্যাংক ও বোর্ড প্রশ্নের পূর্ণাঙ্গ সমাধান।',
        blocks: [],
      },
      productType: 'both' as const,
      bookMeta: {
        isBook: true,
        author: 'Md. Robiul Islam',
        authorBn: 'মোঃ রবিউল ইসলাম',
        publisher: 'Shikkha Nova Publications',
        isbn: '978-984-2026-01-1',
        edition: '2026 Edition',
        pages: 420,
        language: 'Bangla',
        classLevel: 'Class 9-10 (SSC)',
        subject: 'Physics, Chemistry & Higher Math',
        binding: 'Paperback',
      },
      samplePdfUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      ebookUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    },
    {
      sku: 'SN-BOOK-HSC-MATH-2026',
      name: 'HSC Higher Math Shortcut & Creative Master',
      name_en: 'HSC Higher Math Shortcut & Creative Master',
      name_bn: 'HSC উচ্চতর গণিত শর্টকাট ও সৃজনশীল মাস্টার',
      price: 520,
      discountPrice: 420,
      stock: 40,
      thumbnail: '/images/demo/academic-books-bundle.jpg',
      images: [
        {
          url: '/images/demo/academic-books-bundle.jpg',
          alt: 'HSC Higher Math Master',
          isPrimary: true,
        },
      ],
      description_en: {
        summary:
          'Formula handbook, MCQ shortcuts, and step-by-step board solutions for HSC 1st & 2nd Paper.',
        blocks: [],
      },
      description_bn: {
        summary:
          'একাদশ-দ্বাদশ (HSC) উচ্চতর গণিত ১ম ও ২য় পত্রের শর্টকাট সূত্র, বোর্ড প্রশ্ন ও সৃজনশীল সমাধানের সেরা বই।',
        blocks: [],
      },
      productType: 'physical' as const,
      bookMeta: {
        isBook: true,
        author: 'Shikkha Nova Academic Team',
        authorBn: 'শিক্ষানোভা একাডেমিক টিম',
        publisher: 'Shikkha Nova Publications',
        isbn: '978-984-2026-02-8',
        edition: '2026 Edition',
        pages: 510,
        language: 'Bangla',
        classLevel: 'Class 11-12 (HSC)',
        subject: 'Higher Mathematics',
        binding: 'Hardcover',
      },
      samplePdfUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    },
    {
      sku: 'SN-BOOK-CLS8-NOTES-2026',
      name: 'Class 8 Bangla & English Color Handnote',
      name_en: 'Class 8 Bangla & English Color Handnote',
      name_bn: 'অষ্টম শ্রেণি বাংলা ও ইংরেজি রঙিন হ্যান্ডনোট',
      price: 320,
      discountPrice: 250,
      stock: 60,
      thumbnail: '/images/demo/premium-notebook-pen.jpg',
      images: [
        {
          url: '/images/demo/premium-notebook-pen.jpg',
          alt: 'Class 8 Color Handnote',
          isPrimary: true,
        },
      ],
      description_en: {
        summary:
          'Illustrated grammar, paragraph, and comprehension handnotes for Class 8.',
        blocks: [],
      },
      description_bn: {
        summary:
          'অষ্টম শ্রেণির বাংলা ও ইংরেজি গ্রামার, রচনা এবং অধ্যায়ভিত্তিক রঙিন হ্যান্ডনোট।',
        blocks: [],
      },
      productType: 'both' as const,
      bookMeta: {
        isBook: true,
        author: 'Shikkha Nova Editorial',
        authorBn: 'শিক্ষানোভা সম্পাদনা পর্ষদ',
        publisher: 'Shikkha Nova Publications',
        isbn: '978-984-2026-03-5',
        edition: '2026 Edition',
        pages: 260,
        language: 'Bangla & English',
        classLevel: 'Class 8',
        subject: 'Bangla & English',
        binding: 'Paperback',
      },
      samplePdfUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      ebookUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    },
    {
      sku: 'SN-BOOK-ADMISSION-GK-2026',
      name: 'Medical & University Admission General Knowledge',
      name_en: 'Medical & University Admission General Knowledge',
      name_bn: 'মেডিকেল ও বিশ্ববিদ্যালয় ভর্তি সাধারণ জ্ঞান',
      price: 380,
      discountPrice: 299,
      stock: 35,
      thumbnail: '/images/demo/academic-books-bundle.jpg',
      images: [
        {
          url: '/images/demo/academic-books-bundle.jpg',
          alt: 'Admission GK Book',
          isPrimary: true,
        },
      ],
      description_en: {
        summary:
          'Updated Bangladesh & International affairs capsule for Medical and University admission tests.',
        blocks: [],
      },
      description_bn: {
        summary:
          'মেডিকেল, ঢাকা বিশ্ববিদ্যালয় ও গুচ্ছ ভর্তি পরীক্ষার জন্য আপডেটেড বাংলাদেশ ও আন্তর্জাতিক বিষয়াবলি।',
        blocks: [],
      },
      productType: 'physical' as const,
      bookMeta: {
        isBook: true,
        author: 'Tanvir Ahmed',
        authorBn: 'তানভীর আহমেদ',
        publisher: 'Shikkha Nova Publications',
        isbn: '978-984-2026-04-2',
        edition: '2026 Updated',
        pages: 340,
        language: 'Bangla',
        classLevel: 'Admission',
        subject: 'General Knowledge',
        binding: 'Paperback',
      },
      samplePdfUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    },
    {
      sku: 'SN-EBOOK-SPOKEN-ENG-2026',
      name: 'Digital Spoken English & Grammar E-Book (PDF)',
      name_en: 'Digital Spoken English & Grammar E-Book (PDF)',
      name_bn: 'ডিজিটাল স্পোকেন ইংলিশ ও গ্রামার ই-বুক (PDF)',
      price: 180,
      discountPrice: 120,
      stock: 999,
      thumbnail: '/images/demo/premium-notebook-pen.jpg',
      images: [
        {
          url: '/images/demo/premium-notebook-pen.jpg',
          alt: 'Spoken English E-Book',
          isPrimary: true,
        },
      ],
      description_en: {
        summary:
          'Instant digital PDF e-book for spoken English formulas, vocabulary, and everyday conversation.',
        blocks: [],
      },
      description_bn: {
        summary:
          'সহজ বাংলায় ইংরেজি বলার কৌশল, ভোকাবুলারি ও গ্রামার নিয়ে তাৎক্ষণিক ডাউনলোডযোগ্য ডিজিটাল ই-বুক।',
        blocks: [],
      },
      productType: 'ebook' as const,
      bookMeta: {
        isBook: true,
        author: 'Shikkha Nova Language Lab',
        authorBn: 'শিক্ষানোভা ল্যাঙ্গুয়েজ ল্যাব',
        publisher: 'Shikkha Nova Digital',
        isbn: '978-984-2026-05-9',
        edition: 'Digital 2026',
        pages: 150,
        language: 'Bangla & English',
        classLevel: 'General / Story',
        subject: 'Spoken English',
        binding: 'E-Book',
      },
      samplePdfUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      ebookUrl:
        'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    },
  ];

  const created: ProductEntity[] = [];
  const skipped: string[] = [];

  for (const item of demoBooks) {
    const existing = await productRepo.findOne({
      where: { sku: item.sku, companyId },
    });
    if (existing) {
      skipped.push(item.sku);
      continue;
    }
    const entity = productRepo.create({
      ...item,
      category: bookCategory,
      isActive: true,
      status: 'published',
      sold: 5,
      companyId,
    });
    const saved = await productRepo.save(entity);
    created.push(saved);
  }

  clearCache(companyId);
  return {
    createdCount: created.length,
    skippedCount: skipped.length,
    createdSkus: created.map((c) => c.sku),
    skippedSkus: skipped,
  };
}
