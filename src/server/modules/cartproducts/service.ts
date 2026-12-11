import { IsNull } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import { Cartproduct, ProductEntity, User } from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';
import { createOrder } from '../orders/service';

export interface CreateCartproductInput {
  userId: number;
  productId: number;
  quantity: number;
  companyId?: string;
  selectedAttributes?: Record<string, string>;
}

export interface UpdateCartproductInput {
  quantity?: number;
}

export async function findUserCart(userId: number, companyId: string) {
  if (!companyId) throw BadRequest('CompanyId is required');
  const cartRepo = await getRepo(Cartproduct);
  return cartRepo.find({
    where: { user: { id: userId }, companyId },
    relations: ['product', 'user'],
    order: { updatedAt: 'DESC' },
  });
}

export async function createCartItem(
  dto: CreateCartproductInput,
  companyId: string,
) {
  if (!companyId) throw BadRequest('CompanyId is required');
  const userRepo = await getRepo(User);
  const productRepo = await getRepo(ProductEntity);
  const cartRepo = await getRepo(Cartproduct);

  const user = await userRepo.findOne({ where: { id: dto.userId } });
  if (!user) throw NotFound('User not found');

  const product = await productRepo.findOne({
    where: { id: dto.productId, companyId, deletedAt: IsNull() },
  });
  if (!product) throw NotFound('Product not found');

  let matchedVariant: any;
  if (
    dto.selectedAttributes &&
    Array.isArray(product.variants) &&
    product.variants.length > 0
  ) {
    matchedVariant = product.variants.find((v) =>
      Object.entries(dto.selectedAttributes || {}).every(
        ([key, val]) => v.attributes?.[key] === val,
      ),
    );
  }

  const finalPrice =
    matchedVariant?.price ?? product.discountPrice ?? product.price;

  const attrsKey = dto.selectedAttributes
    ? JSON.stringify(dto.selectedAttributes)
    : null;

  const candidates = await cartRepo.find({
    where: { user: { id: user.id }, product: { id: product.id }, companyId },
    relations: ['user', 'product'],
    withDeleted: true,
  });

  const existing = candidates.find((c) => {
    const cKey = c.selectedAttributes
      ? JSON.stringify(c.selectedAttributes)
      : null;
    return cKey === attrsKey;
  });

  if (existing) {
    if (existing.deletedAt) {
      await cartRepo.restore(existing.id);
      const restored = await cartRepo.findOne({
        where: { id: existing.id },
        relations: ['user', 'product'],
      });
      if (restored) {
        restored.quantity += dto.quantity;
        restored.unitPrice = +finalPrice;
        restored.totalPrice = +restored.unitPrice * restored.quantity;
        restored.companyId = companyId;
        restored.selectedAttributes = dto.selectedAttributes;
        return cartRepo.save(restored);
      }
    }
    existing.quantity += dto.quantity;
    existing.unitPrice = +finalPrice;
    existing.totalPrice = +existing.unitPrice * existing.quantity;
    existing.companyId = companyId;
    existing.selectedAttributes = dto.selectedAttributes;
    return cartRepo.save(existing);
  }

  const item = cartRepo.create({
    user,
    product,
    quantity: dto.quantity,
    unitPrice: +finalPrice,
    totalPrice: +finalPrice * dto.quantity,
    companyId,
    selectedAttributes: dto.selectedAttributes,
  });

  return cartRepo.save(item);
}

export async function findAllCartItems(userId?: number, companyId?: string) {
  const cartRepo = await getRepo(Cartproduct);
  const where: any = {};
  if (userId) where.user = { id: userId };
  if (companyId) where.companyId = companyId;
  return cartRepo.find({
    where,
    relations: ['product', 'user'],
    order: { updatedAt: 'DESC' },
  });
}

export async function findOneCartItem(id: number) {
  const cartRepo = await getRepo(Cartproduct);
  const item = await cartRepo.findOne({
    where: { id },
    relations: ['product', 'user'],
  });
  if (!item) throw NotFound('Cart item not found');
  return item;
}

export async function updateCartItem(id: number, dto: UpdateCartproductInput) {
  const cartRepo = await getRepo(Cartproduct);
  const item = await findOneCartItem(id);
  if (dto.quantity !== undefined) {
    if (dto.quantity < 1) throw BadRequest('Quantity must be at least 1');
    item.quantity = dto.quantity;
  }
  item.totalPrice = +item.unitPrice * item.quantity;
  return cartRepo.save(item);
}

export async function removeCartItem(id: number) {
  const cartRepo = await getRepo(Cartproduct);
  const res = await cartRepo.softDelete(id);
  if (!res.affected) throw NotFound('Cart item not found');
}

export async function clearUserCart(userId: number, companyId: string) {
  if (!companyId) throw BadRequest('CompanyId is required');
  const cartRepo = await getRepo(Cartproduct);
  const items = await cartRepo.find({
    where: { user: { id: userId }, companyId },
  });
  if (!items.length) throw NotFound('No cart items found for user');
  await cartRepo.softDelete(items.map((i) => i.id));
  return { affected: items.length };
}

export async function orderFromUserCart(
  userId: number,
  companyId: string,
  payload?: { paymentMethod?: 'DIRECT' | 'COD'; pickupPoint?: any },
) {
  const cartRepo = await getRepo(Cartproduct);
  const items = await cartRepo.find({
    where: { user: { id: userId }, companyId },
    relations: ['product', 'user'],
  });
  if (!items.length) throw BadRequest('Cart is empty');

  const orderDto = {
    customerId: userId,
    items: items.map((i) => ({
      productId: i.product.id,
      quantity: i.quantity,
      selectedAttributes: i.selectedAttributes,
    })),
    paymentMethod: payload?.paymentMethod,
    pickupPoint: payload?.pickupPoint,
  };

  const order = await createOrder(orderDto as any, companyId);
  await cartRepo.softDelete(items.map((i) => i.id));
  return order;
}
