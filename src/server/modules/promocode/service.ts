import { getRepo } from '@/server/db/data-source';
import { PromocodeDiscountType, PromocodeEntity } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';

export interface CreatePromocodeInput {
  code: string;
  description?: string;
  discountType: PromocodeDiscountType;
  discountValue: number;
  maxUses?: number;
  minOrderAmount?: number;
  startsAt?: string | Date;
  expiresAt?: string | Date;
  isActive?: boolean;
  productIds?: number[];
}

export type UpdatePromocodeInput = Partial<CreatePromocodeInput>;

export async function createPromocode(
  dto: CreatePromocodeInput,
  companyId: string,
) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(PromocodeEntity);

  const exists = await repo.findOne({ where: { code: dto.code, companyId } });
  if (exists) throw BadRequest('Promocode already exists');

  const startsAt = dto.startsAt ? new Date(dto.startsAt) : undefined;
  const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : undefined;
  if (startsAt && expiresAt && startsAt > expiresAt) {
    throw BadRequest('startsAt must be before expiresAt');
  }

  const promo = repo.create({
    code: dto.code,
    description: dto.description,
    discountType: dto.discountType,
    discountValue: dto.discountValue,
    maxUses: dto.maxUses,
    currentUses: 0,
    minOrderAmount: dto.minOrderAmount,
    startsAt,
    expiresAt,
    isActive: dto.isActive ?? true,
    companyId,
    productIds: dto.productIds,
  });

  return repo.save(promo);
}

export async function findAllPromocodes(companyId: string) {
  const repo = await getRepo(PromocodeEntity);
  return repo.find({
    where: { companyId },
    order: { id: 'DESC' },
  });
}

export async function findPublicPromocodes(companyId: string) {
  const repo = await getRepo(PromocodeEntity);
  const now = new Date();
  return repo
    .createQueryBuilder('p')
    .where('p.companyId = :companyId', { companyId })
    .andWhere('p.isActive = true')
    .andWhere('(p.startsAt IS NULL OR p.startsAt <= :now)', { now })
    .andWhere('(p.expiresAt IS NULL OR p.expiresAt >= :now)', { now })
    .andWhere('(p.maxUses IS NULL OR p.currentUses < p.maxUses)')
    .orderBy('p.id', 'DESC')
    .getMany();
}

export async function findOnePromocode(id: number, companyId: string) {
  const repo = await getRepo(PromocodeEntity);
  const promo = await repo.findOne({ where: { id, companyId } });
  if (!promo) throw NotFound('Promocode not found');
  return promo;
}

export async function updatePromocode(
  id: number,
  dto: UpdatePromocodeInput,
  companyId: string,
) {
  const repo = await getRepo(PromocodeEntity);
  const promo = await findOnePromocode(id, companyId);

  if (dto.code && dto.code !== promo.code) {
    const exists = await repo.findOne({ where: { code: dto.code, companyId } });
    if (exists) throw BadRequest('Promocode already exists');
    promo.code = dto.code;
  }

  if (dto.description !== undefined) promo.description = dto.description;
  if (dto.discountType !== undefined) promo.discountType = dto.discountType;
  if (dto.discountValue !== undefined) promo.discountValue = dto.discountValue;
  if (dto.maxUses !== undefined) promo.maxUses = dto.maxUses;
  if (dto.minOrderAmount !== undefined) promo.minOrderAmount = dto.minOrderAmount;
  if (dto.productIds !== undefined) promo.productIds = dto.productIds;
  if (dto.startsAt !== undefined) {
    promo.startsAt = dto.startsAt ? new Date(dto.startsAt) : undefined;
  }
  if (dto.expiresAt !== undefined) {
    promo.expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : undefined;
  }
  if (promo.startsAt && promo.expiresAt && promo.startsAt > promo.expiresAt) {
    throw BadRequest('startsAt must be before expiresAt');
  }
  if (dto.isActive !== undefined) promo.isActive = dto.isActive;
  promo.companyId = companyId;

  return repo.save(promo);
}

export async function removePromocode(id: number, companyId: string) {
  const repo = await getRepo(PromocodeEntity);
  await findOnePromocode(id, companyId);
  const res = await repo.softDelete(id);
  if (!res.affected) throw NotFound('Promocode not found');
}

export async function togglePromocodeActive(
  id: number,
  active: boolean,
  companyId: string,
) {
  const repo = await getRepo(PromocodeEntity);
  const promo = await findOnePromocode(id, companyId);
  promo.isActive = active;
  return repo.save(promo);
}
