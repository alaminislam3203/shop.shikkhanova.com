import { IsNull } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import { ProductEntity, Review, User } from '@/server/entities';
import { NotFound } from '@/server/http/errors';

export interface CreateReviewInput {
  productId: number;
  userId?: number;
  rating: number;
  title?: string;
  comment: string;
}

export interface UpdateReviewInput {
  productId?: number;
  rating?: number;
  title?: string;
  comment?: string;
  reply?: string;
}

export async function createReview(
  dto: CreateReviewInput,
  companyId: string,
  userId?: number,
) {
  if (!companyId) throw NotFound('CompanyId is required');
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id: dto.productId, companyId, deletedAt: IsNull() },
  });
  if (!product) throw NotFound('Product not found');

  let user: User | undefined;
  const effectiveUserId = dto.userId ?? userId;
  if (effectiveUserId) {
    const userRepo = await getRepo(User);
    const foundUser = await userRepo.findOne({
      where: { id: effectiveUserId, companyId },
    });
    user = foundUser || undefined;
  }

  const repo = await getRepo(Review);
  const review = repo.create({
    rating: dto.rating,
    title: dto.title,
    comment: dto.comment,
    product,
    user,
    companyId,
  });

  return repo.save(review);
}

export async function findReviewsByUser(userId: number, companyId: string) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Review);
  return repo.find({
    where: { user: { id: userId }, companyId, deletedAt: IsNull() },
    relations: ['product', 'user'],
    order: { id: 'DESC' },
  });
}

export async function findAllReviews(companyId: string) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Review);
  return repo.find({
    where: { companyId, deletedAt: IsNull() },
    relations: ['product', 'user'],
    order: { id: 'DESC' },
  });
}

export async function findReviewsByProduct(
  productId: number,
  companyId: string,
) {
  if (!companyId) throw NotFound('CompanyId is required');
  const productRepo = await getRepo(ProductEntity);
  const product = await productRepo.findOne({
    where: { id: productId, companyId, deletedAt: IsNull() },
  });
  if (!product) throw NotFound('Product not found');

  const repo = await getRepo(Review);
  return repo.find({
    where: { product: { id: productId }, companyId, deletedAt: IsNull() },
    relations: ['product', 'user'],
    order: { id: 'DESC' },
  });
}

export async function findOneReview(id: number, companyId: string) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Review);
  const review = await repo.findOne({
    where: { id, companyId, deletedAt: IsNull() },
    relations: ['product', 'user'],
  });
  if (!review) throw NotFound('Review not found');
  return review;
}

export async function updateReview(
  id: number,
  dto: UpdateReviewInput,
  companyId: string,
) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Review);
  const review = await findOneReview(id, companyId);

  if (dto.productId) {
    const productRepo = await getRepo(ProductEntity);
    const product = await productRepo.findOne({
      where: { id: dto.productId, companyId, deletedAt: IsNull() },
    });
    if (!product) throw NotFound('Product not found');
    review.product = product;
  }

  if (dto.rating !== undefined) review.rating = dto.rating;
  if (dto.title !== undefined) review.title = dto.title;
  if (dto.comment !== undefined) review.comment = dto.comment;
  if (dto.reply !== undefined) review.reply = dto.reply;

  return repo.save(review);
}

export async function removeReview(id: number, companyId: string) {
  if (!companyId) throw NotFound('CompanyId is required');
  const repo = await getRepo(Review);
  const review = await findOneReview(id, companyId);
  await repo.softRemove(review);
  return { success: true };
}
