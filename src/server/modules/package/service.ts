import { getRepo } from '@/server/db/data-source';
import { FeaturePermission, Package } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreatePackageInput {
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  isFeatured?: boolean;
  features?: FeaturePermission[];
  themeId?: number;
}

export type UpdatePackageInput = Partial<CreatePackageInput>;

export async function createPackage(dto: CreatePackageInput) {
  if (!dto?.name) throw BadRequest('Package data is required');
  const repo = await getRepo(Package);
  const entity = repo.create({
    name: dto.name,
    description: dto.description,
    price: dto.price,
    ...(dto.discountPrice !== undefined && { discountPrice: dto.discountPrice }),
    isFeatured: dto.isFeatured ?? false,
    features: dto.features ?? [],
    ...(dto.themeId !== undefined && { themeId: dto.themeId }),
  });
  return repo.save(entity);
}

export async function findAllPackages() {
  const repo = await getRepo(Package);
  return repo.find({
    order: { id: 'DESC' },
    relations: ['theme'],
  });
}

export async function findOnePackage(id: number) {
  const repo = await getRepo(Package);
  const entity = await repo.findOne({
    where: { id },
    relations: ['theme'],
  });
  if (!entity) throw NotFound(`Package with ID ${id} not found`);
  return entity;
}

export async function updatePackage(id: number, dto: UpdatePackageInput) {
  const repo = await getRepo(Package);
  const entity = await repo.findOne({ where: { id } });
  if (!entity) throw NotFound(`Package with ID ${id} not found`);

  if (dto.name !== undefined) entity.name = dto.name;
  if (dto.description !== undefined) entity.description = dto.description;
  if (dto.price !== undefined) entity.price = dto.price;
  if (dto.discountPrice !== undefined) entity.discountPrice = dto.discountPrice;
  if (dto.isFeatured !== undefined) entity.isFeatured = dto.isFeatured;
  if (dto.features !== undefined) entity.features = dto.features;
  if (dto.themeId !== undefined) entity.themeId = dto.themeId;

  return repo.save(entity);
}

export async function removePackage(id: number) {
  const repo = await getRepo(Package);
  const entity = await repo.findOne({ where: { id } });
  if (!entity) throw NotFound(`Package with ID ${id} not found`);
  await repo.softRemove(entity);
  return { success: true };
}
