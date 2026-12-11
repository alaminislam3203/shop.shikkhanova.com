import { IsNull } from 'typeorm';
import { getDataSource, getRepo } from '@/server/db/data-source';
import {
  ActivityAction,
  ActivityEntity,
  ActivityLog,
  CategoryEntity,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreateCategoryInput {
  name: string;
  isActive?: boolean;
  photo?: string;
  parentId?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  isActive?: boolean;
  photo?: string;
  parentId?: number | null;
}

const cache = new Map<string, { value: any; expiresAt: number }>();

function clearCache(companyId: string) {
  const prefix = `categories:company_${companyId}`;
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

async function logCategoryActivity(params: {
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
    const log = logRepo.create({
      companyId: params.companyId,
      action: params.action,
      entity: ActivityEntity.CATEGORY,
      entityId: params.entityId,
      entityName: params.entityName,
      description: params.description,
      oldValues: params.oldValues,
      newValues: params.newValues,
      performedByUserId: params.performedByUserId,
    });
    await logRepo.save(log);
  } catch (e) {
    console.error('Failed to log category activity:', e);
  }
}

export async function createCategory(
  createDto: CreateCategoryInput,
  companyId: string,
  performedByUserId?: number,
  resellerId?: number,
): Promise<CategoryEntity> {
  if (!createDto.name?.trim()) {
    throw BadRequest('Category name is required');
  }
  const repo = await getRepo(CategoryEntity);
  const category = repo.create({
    name: createDto.name,
    slug: generateSlug(createDto.name),
    isActive: createDto.isActive ?? true,
    photo: createDto.photo,
    companyId,
    resellerId,
  });

  if (createDto.parentId) {
    const parent = await repo.findOne({
      where: { id: createDto.parentId, companyId },
    });
    if (!parent) throw NotFound('Parent category not found');
    category.parent = parent;
  }

  const saved = await repo.save(category);
  await logCategoryActivity({
    companyId,
    action: ActivityAction.CREATE,
    entityId: saved.id,
    entityName: saved.name,
    description: `Created category: ${saved.name}`,
    newValues: { name: saved.name, slug: saved.slug },
    performedByUserId,
  });
  clearCache(companyId);
  return saved;
}

export async function findAllCategories(
  companyId: string,
  resellerId?: number,
): Promise<CategoryEntity[]> {
  const cacheKey = `categories:company_${companyId}:${resellerId ?? 'all'}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const repo = await getRepo(CategoryEntity);
  const where: any = { deletedAt: IsNull(), companyId };
  if (resellerId) {
    where.resellerId = resellerId;
  }

  const categories = await repo.find({
    where,
    relations: ['parent', 'children'],
  });

  const result = categories.map((cat) => ({
    ...cat,
    slug: cat.slug ? cat.slug.toLowerCase() : generateSlug(cat.name),
  }));

  cache.set(cacheKey, { value: result, expiresAt: Date.now() + 3600 * 1000 });
  return result;
}

export async function findPublicCategories(
  companyId: string,
): Promise<CategoryEntity[]> {
  const cacheKey = `categories:company_${companyId}:public`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const repo = await getRepo(CategoryEntity);
  const categories = await repo.find({
    select: {
      id: true,
      name: true,
      slug: true,
      photo: true,
      isActive: true,
      children: {
        id: true,
        name: true,
        slug: true,
        photo: true,
      },
    },
    where: {
      deletedAt: IsNull(),
      companyId,
      isActive: true,
      parent: IsNull(),
    },
    relations: ['children'],
  });

  cache.set(cacheKey, {
    value: categories,
    expiresAt: Date.now() + 3600 * 1000,
  });
  return categories;
}

export async function findOneCategory(
  id: number,
  companyId: string,
): Promise<CategoryEntity> {
  const repo = await getRepo(CategoryEntity);
  const category = await repo.findOne({
    where: { id, deletedAt: IsNull(), companyId },
    relations: ['parent', 'children'],
  });
  if (!category) throw NotFound('Category not found');
  category.slug = category.slug
    ? category.slug.toLowerCase()
    : generateSlug(category.name);
  return category;
}

export async function updateCategory(
  id: number,
  updateDto: UpdateCategoryInput,
  companyId: string,
  performedByUserId?: number,
): Promise<CategoryEntity> {
  const repo = await getRepo(CategoryEntity);
  const category = await findOneCategory(id, companyId);
  const oldValues = {
    name: category.name,
    slug: category.slug,
    isActive: category.isActive,
  };

  if (updateDto.name !== undefined) {
    category.name = updateDto.name;
    category.slug = generateSlug(updateDto.name);
  }
  if (updateDto.photo !== undefined) category.photo = updateDto.photo;
  if (updateDto.isActive !== undefined) category.isActive = updateDto.isActive;

  if (updateDto.parentId !== undefined) {
    if (updateDto.parentId === null) {
      category.parent = null;
    } else {
      const parent = await repo.findOne({
        where: { id: updateDto.parentId, companyId },
      });
      if (!parent) throw NotFound('Parent category not found');
      if (parent.id === id) {
        throw BadRequest('Category cannot be its own parent');
      }
      category.parent = parent;
    }
  }

  const saved = await repo.save(category);
  await logCategoryActivity({
    companyId,
    action: ActivityAction.UPDATE,
    entityId: saved.id,
    entityName: saved.name,
    description: `Updated category: ${saved.name}`,
    oldValues,
    newValues: {
      name: saved.name,
      slug: saved.slug,
      isActive: saved.isActive,
    },
    performedByUserId,
  });
  clearCache(companyId);
  return saved;
}

export async function softDeleteCategory(
  id: number,
  companyId: string,
  performedByUserId?: number,
): Promise<void> {
  const repo = await getRepo(CategoryEntity);
  const category = await findOneCategory(id, companyId);
  await logCategoryActivity({
    companyId,
    action: ActivityAction.DELETE,
    entityId: category.id,
    entityName: category.name,
    description: `Deleted category: ${category.name}`,
    performedByUserId,
  });
  await repo.softRemove(category);
  clearCache(companyId);
}

export async function listTrashedCategories(
  companyId: string,
): Promise<CategoryEntity[]> {
  const repo = await getRepo(CategoryEntity);
  return repo
    .createQueryBuilder('category')
    .withDeleted()
    .leftJoinAndSelect('category.parent', 'parent')
    .leftJoinAndSelect('category.children', 'children')
    .where('category.companyId = :companyId', { companyId })
    .andWhere('category.deletedAt IS NOT NULL')
    .orderBy('category.deletedAt', 'DESC')
    .getMany();
}

export async function restoreCategory(
  id: number,
  companyId: string,
  performedByUserId?: number,
): Promise<CategoryEntity> {
  const repo = await getRepo(CategoryEntity);
  const category = await repo.findOne({
    where: { id, companyId },
    withDeleted: true,
    relations: ['parent', 'children'],
  });
  if (!category) throw NotFound('Category not found');
  if (!category.deletedAt) return category;

  await repo.recover(category);
  const restored = await findOneCategory(id, companyId);
  await logCategoryActivity({
    companyId,
    action: ActivityAction.UPDATE,
    entityId: restored.id,
    entityName: restored.name,
    description: `Restored category: ${restored.name}`,
    performedByUserId,
  });
  clearCache(companyId);
  return restored;
}

export async function hardDeleteTrashedCategoriesOlderThanDays(
  days: number,
): Promise<number> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const ds = await getDataSource();
  const repo = ds.getRepository(CategoryEntity);

  const rawIds = await repo
    .createQueryBuilder('category')
    .withDeleted()
    .select('category.id', 'id')
    .where('category.deletedAt IS NOT NULL')
    .andWhere('category.deletedAt < :cutoff', { cutoff })
    .getRawMany<{ id: number }>();

  const idsToDelete = rawIds
    .map((r) => +r.id)
    .filter((id) => Number.isFinite(id));
  if (idsToDelete.length === 0) return 0;

  return ds.transaction(async (manager) => {
    await manager
      .createQueryBuilder()
      .update(CategoryEntity)
      .set({ parent: null })
      .where('parentId IN (:...ids)', { ids: idsToDelete })
      .execute();

    const res = await manager
      .createQueryBuilder()
      .delete()
      .from(CategoryEntity)
      .where('id IN (:...ids)', { ids: idsToDelete })
      .execute();

    return res.affected ?? 0;
  });
}

export async function toggleCategoryActive(
  id: number,
  active: boolean | undefined,
  companyId: string,
): Promise<CategoryEntity> {
  const repo = await getRepo(CategoryEntity);
  const category = await findOneCategory(id, companyId);
  category.isActive = active !== undefined ? active : !category.isActive;
  const saved = await repo.save(category);
  clearCache(companyId);
  return saved;
}
