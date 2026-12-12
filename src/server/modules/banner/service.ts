import { getRepo } from '@/server/db/data-source';
import { BannerEntity } from '@/server/entities';
import { NotFound } from '@/server/http/errors';

export interface CreateBannerInput {
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  buttonText?: string;
  buttonLink?: string;
  isActive?: boolean;
  order?: number;
  placement?: string;
  bgColor?: string;
}

export type UpdateBannerInput = Partial<CreateBannerInput>;

export async function createBanner(
  dto: CreateBannerInput,
  companyId: string,
): Promise<BannerEntity> {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(BannerEntity);
  const banner = repo.create({
    ...dto,
    imageUrl: dto.imageUrl || '',
    placement: dto.placement || 'hero',
    companyId,
  });
  return repo.save(banner);
}

export async function findAllBanners(
  companyId: string,
  placement?: string,
): Promise<BannerEntity[]> {
  const repo = await getRepo(BannerEntity);
  const all = await repo.find({
    where: { companyId },
    order: { order: 'ASC', id: 'DESC' },
  });
  if (!placement) return all;
  return all.filter((b) => (b.placement || 'hero') === placement);
}

export async function findOneBanner(
  id: number,
  companyId: string,
): Promise<BannerEntity | null> {
  const repo = await getRepo(BannerEntity);
  return repo.findOne({ where: { id, companyId } });
}

export async function updateBanner(
  id: number,
  dto: UpdateBannerInput,
  companyId: string,
): Promise<BannerEntity> {
  const repo = await getRepo(BannerEntity);
  const banner = await repo.findOne({ where: { id, companyId } });
  if (!banner) throw NotFound('Banner not found');
  Object.assign(banner, dto);
  banner.companyId = companyId;
  return repo.save(banner);
}

export async function removeBanner(id: number, companyId: string): Promise<void> {
  const repo = await getRepo(BannerEntity);
  const banner = await findOneBanner(id, companyId);
  if (!banner) throw NotFound('Banner not found');
  const result = await repo.delete(id);
  if (result.affected === 0) throw NotFound('Banner not found');
}
