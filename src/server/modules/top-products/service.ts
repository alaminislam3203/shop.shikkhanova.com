import { getRepo } from '@/server/db/data-source';
import { TopProductsItemEntity, TopProductsSectionEntity } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export type TopProductItem = {
  id: number;
  title: string;
  desc: string;
  image: string;
  isActive: boolean;
  order: number;
};

export type TopProductSection = {
  leftImage: string | null;
  rightImage: string | null;
  carouselItems: TopProductItem[];
};

export interface UpdateTopProductsSectionInput {
  leftImageUrl?: string | null;
  rightImageUrl?: string | null;
}

export interface CreateTopProductsItemInput {
  title?: string | null;
  desc?: string | null;
  imageUrl: string;
  isActive?: boolean;
  order?: number;
}

export type UpdateTopProductsItemInput = Partial<CreateTopProductsItemInput>;

async function ensureSection(companyId: string): Promise<TopProductsSectionEntity> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const sectionRepo = await getRepo(TopProductsSectionEntity);
  const existing = await sectionRepo.findOne({ where: { companyId } });
  if (existing) return existing;
  const created = sectionRepo.create({
    companyId,
    leftImageUrl: undefined,
    rightImageUrl: undefined,
  });
  return sectionRepo.save(created);
}

function mapSection(
  section: TopProductsSectionEntity,
  items: TopProductsItemEntity[],
): TopProductSection {
  return {
    leftImage: section.leftImageUrl ?? null,
    rightImage: section.rightImageUrl ?? null,
    carouselItems: items.map((i) => ({
      id: i.id,
      title: i.title ?? '',
      desc: i.desc ?? '',
      image: i.imageUrl,
      isActive: i.isActive,
      order: i.order,
    })),
  };
}

export async function getTopProductsPublic(
  companyId: string,
): Promise<TopProductSection> {
  const section = await ensureSection(companyId);
  const itemRepo = await getRepo(TopProductsItemEntity);
  const items = await itemRepo.find({
    where: { companyId, isActive: true },
    order: { order: 'ASC', id: 'ASC' },
  });
  return mapSection(section, items);
}

export async function getTopProductsAdmin(
  companyId: string,
): Promise<TopProductSection> {
  const section = await ensureSection(companyId);
  const itemRepo = await getRepo(TopProductsItemEntity);
  const items = await itemRepo.find({
    where: { companyId },
    order: { order: 'ASC', id: 'ASC' },
  });
  return mapSection(section, items);
}

export async function updateSection(
  companyId: string,
  dto: UpdateTopProductsSectionInput,
): Promise<TopProductsSectionEntity> {
  const sectionRepo = await getRepo(TopProductsSectionEntity);
  const section = await ensureSection(companyId);
  if (dto.leftImageUrl !== undefined) {
    section.leftImageUrl = dto.leftImageUrl ?? undefined;
  }
  if (dto.rightImageUrl !== undefined) {
    section.rightImageUrl = dto.rightImageUrl ?? undefined;
  }
  return sectionRepo.save(section);
}

export async function createItem(
  companyId: string,
  dto: CreateTopProductsItemInput,
): Promise<TopProductsItemEntity> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const itemRepo = await getRepo(TopProductsItemEntity);
  const item = itemRepo.create({
    companyId,
    title: dto.title ?? undefined,
    desc: dto.desc ?? undefined,
    imageUrl: dto.imageUrl,
    isActive: dto.isActive ?? true,
    order: dto.order ?? 0,
  });
  return itemRepo.save(item);
}

export async function updateItem(
  companyId: string,
  id: number,
  dto: UpdateTopProductsItemInput,
): Promise<TopProductsItemEntity> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const itemRepo = await getRepo(TopProductsItemEntity);
  const item = await itemRepo.findOne({ where: { id, companyId } });
  if (!item) throw NotFound('Top product item not found');
  Object.assign(item, {
    title: dto.title ?? item.title,
    desc: dto.desc ?? item.desc,
    imageUrl: dto.imageUrl ?? item.imageUrl,
    isActive: dto.isActive ?? item.isActive,
    order: dto.order ?? item.order,
  });
  return itemRepo.save(item);
}

export async function removeItem(companyId: string, id: number): Promise<void> {
  if (!companyId) throw BadRequest('CompanyId is required');
  const itemRepo = await getRepo(TopProductsItemEntity);
  const item = await itemRepo.findOne({ where: { id, companyId } });
  if (!item) throw NotFound('Top product item not found');
  await itemRepo.delete({ id, companyId });
}
