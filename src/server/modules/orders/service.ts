import { randomBytes } from 'crypto';
import { IsNull } from 'typeorm';
import { getDataSource, getRepo } from '@/server/db/data-source';
import {
  ActivityAction,
  ActivityEntity,
  ActivityLog,
  Notification,
  NotificationChannel,
  NotificationType,
  Order,
  OrderStatusHistory,
  ProductEntity,
  SystemUser,
  User,
} from '@/server/entities';
import { BadRequest, NotFound } from '@/server/http/errors';
import { sendMail } from '@/server/mailer/mailer';
import { initiateSslPayment } from '../payments/service';
import {
  generateOrderDeliveredEmail,
  generateOrderPlacedEmail,
  generateOrderProcessingEmail,
  generateOrderShippedEmail,
} from './templates';

export interface CreateOrderInput {
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  shippingAddress?: string;
  orderInfo?: string;
  paymentMethod?: 'DIRECT' | 'COD';
  deliveryType?: 'INSIDEDHAKA' | 'OUTSIDEDHAKA';
  ownerEmail?: string;
  ownerWhatsapp?: string;
  items: Array<{
    productId: number;
    quantity: number;
    selectedAttributes?: Record<string, string>;
  }>;
}

async function addStatusHistory(
  orderId: number,
  previousStatus: string | null,
  newStatus: string,
  comment?: string,
) {
  try {
    const repo = await getRepo(OrderStatusHistory);
    const history = repo.create({
      orderId,
      previousStatus: previousStatus ?? undefined,
      newStatus,
      comment,
    });
    await repo.save(history);
  } catch (err) {
    console.error('[OrderService] Failed to save status history:', err);
  }
}

async function logOrderActivity(params: {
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
        entity: ActivityEntity.ORDER,
        entityId: params.entityId,
        entityName: params.entityName,
        description: params.description,
        oldValues: params.oldValues,
        newValues: params.newValues,
        performedByUserId: params.performedByUserId,
      }),
    );
  } catch (e) {
    console.error('Failed to log order activity:', e);
  }
}

async function saveNotification(params: {
  companyId: string;
  type: NotificationType;
  channel: NotificationChannel;
  recipient: string;
  subject?: string;
  message: string;
  status?: string;
  orderId?: number;
  metadata?: Record<string, any>;
}) {
  try {
    const repo = await getRepo(Notification);
    await repo.save(
      repo.create({
        companyId: params.companyId,
        type: params.type,
        channel: params.channel,
        recipient: params.recipient,
        subject: params.subject,
        message: params.message,
        status: params.status || 'sent',
        orderId: params.orderId,
        metadata: params.metadata,
      }),
    );
  } catch (e) {
    console.error('Failed to save notification:', e);
  }
}

async function sendLowStockEmail(product: ProductEntity) {
  const companyId = product.companyId;
  const stock = product.stock ?? 0;
  const productName = product.name ?? 'Product';
  const sku = product.sku ?? '';

  if (stock <= 0) {
    await saveNotification({
      companyId,
      type: NotificationType.OUT_OF_STOCK,
      channel: NotificationChannel.EMAIL,
      recipient: 'store',
      subject: 'Out of Stock Alert',
      message: `Product "${productName}" (SKU: ${sku}) is out of stock.`,
      metadata: { productId: product.id, sku, stock: 0 },
    });
  } else if (stock <= 5) {
    await saveNotification({
      companyId,
      type: NotificationType.LOW_STOCK,
      channel: NotificationChannel.EMAIL,
      recipient: 'store',
      subject: 'Low Stock Alert',
      message: `Product "${productName}" (SKU: ${sku}) is low on stock (${stock} remaining).`,
      metadata: { productId: product.id, sku, stock },
    });
  }

  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail) return;
    await sendMail({
      to: adminEmail,
      subject: `Low Stock Alert: ${productName} (${sku})`,
      html: `<p>Product <strong>${productName}</strong> (${sku}) is low on stock.</p><p>Current stock: ${stock}</p>`,
      text: `Product ${productName} (${sku}) is low on stock. Current stock: ${stock}`,
    });
  } catch (e) {
    console.error('Failed to send low stock email:', e);
  }
}

async function sendOrderStatusEmail(
  order: Order,
  status: 'placed' | 'processing' | 'shipped' | 'delivered',
) {
  const email = order.customer?.email ?? order.customerEmail;
  if (!email) return;

  const customerName = order.customer?.name ?? order.customerName ?? 'Customer';
  const productList =
    order.items
      ?.map((it) => `${it.product?.name ?? 'Product'} x ${it.quantity}`)
      .join('<br>') ?? '';

  try {
    let storeName = '';
    if (order.companyId) {
      const sysRepo = await getRepo(SystemUser);
      const companyUser = await sysRepo.findOne({
        where: { companyId: order.companyId },
      });
      if (companyUser?.companyName) storeName = companyUser.companyName;
    }

    let subject: string;
    let html: string;

    switch (status) {
      case 'placed':
        subject = `Order #${order.id} received - thank you for your order`;
        html = generateOrderPlacedEmail(
          customerName,
          order.id,
          Number(order.totalAmount),
          productList,
          storeName,
        );
        break;
      case 'processing': {
        subject = `Order #${order.id} is now being processed`;
        const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
        const trackingId = order.shippingTrackingId ?? undefined;
        const trackingUrl =
          frontendBase && trackingId
            ? `${frontendBase.replace(/\/+$/, '')}/order-tracking?trackingId=${encodeURIComponent(trackingId)}`
            : undefined;
        html = generateOrderProcessingEmail(
          customerName,
          order.id,
          storeName,
          trackingUrl,
          trackingId,
        );
        break;
      }
      case 'shipped':
        subject = `Order #${order.id} has been shipped`;
        html = generateOrderShippedEmail(
          customerName,
          order.id,
          order.shippingTrackingId ?? undefined,
          order.shippingProvider ?? undefined,
          storeName,
        );
        break;
      case 'delivered':
        subject = `Order #${order.id} has been delivered`;
        html = generateOrderDeliveredEmail(customerName, order.id, storeName);
        break;
    }

    await sendMail({ to: email, subject, html });
  } catch (e) {
    console.error(`Failed to send order ${status} email:`, e);
  }
}

async function sendOwnerNotifications(createDto: CreateOrderInput, order: Order) {
  try {
    const customerName = order.customer?.name ?? order.customerName ?? 'N/A';
    const customerPhone = order.customer?.phone ?? order.customerPhone ?? 'N/A';
    const productList = order.items
      .map(
        (item) =>
          `${item.product?.name || 'Product'} x ${item.quantity} = ${item.totalPrice} BDT`,
      )
      .join('\n');

    const message = `New Order Received!

Order ID: #${order.id}
Customer Name: ${customerName}
Customer Phone: ${customerPhone}

Products:
${productList}

Total Amount: ${order.totalAmount} BDT
Payment Method: ${order.paymentMethod}
Delivery Type: ${order.deliveryType}

Please process this order promptly.`;

    await saveNotification({
      companyId: order.companyId,
      type: NotificationType.ORDER_CREATED,
      channel: NotificationChannel.EMAIL,
      recipient: 'store',
      subject: `New Order #${order.id} - ${customerName}`,
      message,
      orderId: order.id,
    });

    if (createDto.ownerEmail) {
      await sendMail({
        to: createDto.ownerEmail,
        subject: `New Order #${order.id} - ${customerName}`,
        html: `<pre style="font-family: sans-serif; white-space: pre-wrap;">${message}</pre>`,
        text: message,
      });
    }
  } catch (error) {
    console.error('Failed to send owner notifications:', error);
  }
}

export async function createOrder(
  createDto: CreateOrderInput,
  companyId: string,
  performedByUserId?: number,
) {
  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const productRepo = ds.getRepository(ProductEntity);
  const orderRepo = ds.getRepository(Order);

  const queryRunner = ds.createQueryRunner();
  let transactionStarted = false;

  try {
    await queryRunner.connect();
    await queryRunner.startTransaction();
    transactionStarted = true;

    let customer: User | null = null;
    if (typeof createDto.customerId === 'number') {
      customer = await userRepo.findOneBy({
        id: createDto.customerId,
        companyId,
      });
      if (!customer) throw NotFound('Customer not found');
      if (customer.isBanned) {
        throw BadRequest(
          'Your account has been banned. You cannot create orders.',
        );
      }
    } else if (createDto.customerEmail?.trim()) {
      const email = createDto.customerEmail.trim();
      const userByEmail = await userRepo.findOne({
        where: { email, companyId },
      });
      if (userByEmail) {
        if (userByEmail.isBanned) {
          throw BadRequest(
            'Your account has been banned. You cannot create orders.',
          );
        }
        customer = userByEmail;
      } else {
        const newCustomer = userRepo.create({
          name: createDto.customerName ?? '',
          email,
          phone: createDto.customerPhone ?? '',
          address:
            createDto.shippingAddress ?? createDto.customerAddress ?? '',
          role: 'customer',
          isActive: true,
          companyId,
        });
        customer = await userRepo.save(newCustomer);
      }
    }

    const order = new Order();
    order.customer = customer ?? undefined;
    order.customerName = customer?.name ?? createDto.customerName ?? '';
    order.customerPhone = customer?.phone ?? createDto.customerPhone ?? '';
    order.customerEmail =
      customer?.email ?? createDto.customerEmail ?? undefined;
    order.customerAddress =
      createDto.shippingAddress ??
      customer?.address ??
      createDto.customerAddress ??
      '';
    order.orderInfo = createDto.orderInfo ?? undefined;
    order.status = 'pending';
    order.paymentMethod = createDto.paymentMethod ?? 'DIRECT';
    order.deliveryType = createDto.deliveryType ?? 'INSIDEDHAKA';
    order.companyId = companyId;

    const items: Order['items'] = [];
    let total = 0;

    for (const it of createDto.items || []) {
      const product = await productRepo.findOne({
        where: { id: it.productId, companyId, deletedAt: IsNull() },
      });
      if (!product) throw NotFound(`Product ${it.productId} not found`);

      if (product.stock < it.quantity) {
        throw BadRequest(
          `Insufficient stock for product ${product.id}. Available: ${product.stock}, Requested: ${it.quantity}`,
        );
      }

      product.stock -= it.quantity;

      let matchedVariant: any;
      if (
        it.selectedAttributes &&
        Array.isArray(product.variants) &&
        product.variants.length > 0
      ) {
        matchedVariant = product.variants.find((v: any) =>
          Object.entries(it.selectedAttributes || {}).every(
            ([key, val]) => v.attributes?.[key] === val,
          ),
        );
      }

      if (matchedVariant) {
        if ((matchedVariant.stock ?? 0) < it.quantity) {
          throw BadRequest(
            `Insufficient stock for selected variant of product ${product.id}. Available: ${matchedVariant.stock}, Requested: ${it.quantity}`,
          );
        }
        matchedVariant.stock -= it.quantity;
        product.variants = product.variants!.map((v: any) =>
          v === matchedVariant ? matchedVariant : v,
        );
      }

      await queryRunner.manager.save(product);

      const finalPrice =
        matchedVariant?.price ?? product.discountPrice ?? product.price;

      const itemData = {
        productId: product.id,
        resellerId: product.resellerId ?? undefined,
        product: {
          id: product.id,
          name: product.name,
          sku: product.sku,
          images:
            product.images?.map((img) => ({
              url: img.url,
              isPrimary: img.isPrimary,
            })) || [],
        },
        selectedAttributes: it.selectedAttributes ?? undefined,
        quantity: it.quantity,
        unitPrice: +finalPrice,
        totalPrice: +finalPrice * it.quantity,
      };

      total += itemData.totalPrice;
      items.push(itemData);
    }

    order.items = items;
    order.totalAmount = total;

    const savedOrder = await queryRunner.manager.save(order);
    await queryRunner.commitTransaction();
    transactionStarted = false;

    await addStatusHistory(savedOrder.id, null, 'pending');

    const fullOrder = await orderRepo.findOne({
      where: { id: savedOrder.id, companyId },
      relations: ['customer'],
    });

    const customerAddress = fullOrder?.customerAddress ?? '';
    let payment: any = null;

    try {
      if (fullOrder!.paymentMethod === 'DIRECT') {
        payment = await initiateSslPayment({
          amount: fullOrder ? +fullOrder.totalAmount : 0,
          currency: 'BDT',
          orderId: fullOrder!.id.toString(),
          customerName:
            fullOrder!.customer?.name ?? fullOrder!.customerName ?? '',
          customerEmail: fullOrder!.customer?.email ?? '',
          customerPhone:
            fullOrder!.customer?.phone ?? fullOrder!.customerPhone ?? '',
          customerAddress,
        });
      }
    } catch (paymentErr) {
      console.error('Error initiating payment:', paymentErr);
    }

    await sendOwnerNotifications(createDto, fullOrder!);

    try {
      const LOW_STOCK_THRESHOLD = +(process.env.LOW_STOCK_THRESHOLD ?? 5);
      for (const it of fullOrder!.items ?? []) {
        const product = await productRepo.findOne({
          where: { id: it.productId, companyId },
        });
        if (!product) continue;
        product.isLowStock = product.stock <= LOW_STOCK_THRESHOLD;
        await productRepo.save(product);
        if (product.isLowStock) {
          await sendLowStockEmail(product);
        }
      }
    } catch (err) {
      console.error('Error checking low stock after order:', err);
    }

    await sendOrderStatusEmail(fullOrder!, 'placed');

    await logOrderActivity({
      companyId,
      action: ActivityAction.CREATE,
      entityId: fullOrder!.id,
      entityName: `Order #${fullOrder!.id}`,
      description: `Created order #${fullOrder!.id} - ${fullOrder!.customerName || 'Customer'}`,
      newValues: {
        orderId: fullOrder!.id,
        status: fullOrder!.status,
        totalAmount: fullOrder!.totalAmount,
      },
      performedByUserId,
    });

    return { order: fullOrder, payment };
  } catch (err) {
    if (transactionStarted) {
      try {
        await queryRunner.rollbackTransaction();
      } catch (rollbackErr) {
        console.error('Error during transaction rollback:', rollbackErr);
      }
    }
    throw err;
  } finally {
    try {
      if (!queryRunner.isReleased) await queryRunner.release();
    } catch (releaseErr) {
      console.error('Error releasing query runner:', releaseErr);
    }
  }
}

export async function findAllOrders(companyId: string, resellerId?: number) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId, deletedAt: IsNull() },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
  });

  if (!resellerId) return orders;

  return orders
    .map((o) => {
      const ownItems = (o.items || []).filter(
        (it) => it.resellerId === resellerId,
      );
      if (ownItems.length === 0) return null;
      return { ...o, items: ownItems };
    })
    .filter(Boolean) as Order[];
}

export async function getOrderStats(companyId: string) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId, deletedAt: IsNull() },
  });

  const countStatus = (s: string) =>
    orders.filter((o) => (o.status?.toLowerCase() || '') === s).length;

  const paidOrders = orders.filter(
    (o) => o.isPaid || o.status === 'paid' || o.status === 'delivered',
  );
  const totalRevenue = paidOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount || 0),
    0,
  );
  const unpaidCount = orders.filter(
    (o) => !o.isPaid && o.status !== 'cancelled' && o.status !== 'refunded',
  ).length;

  return {
    total: orders.length,
    pending: countStatus('pending'),
    processing: countStatus('processing'),
    paid: countStatus('paid'),
    shipped: countStatus('shipped'),
    delivered: countStatus('delivered'),
    cancelled: countStatus('cancelled'),
    refunded: countStatus('refunded'),
    totalRevenue,
    unpaidCount,
  };
}

export async function findOrdersByCustomerId(
  customerId: number,
  companyId: string,
) {
  const orderRepo = await getRepo(Order);
  return orderRepo.find({
    where: { customer: { id: customerId }, companyId, deletedAt: IsNull() },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
  });
}

export async function findOrderByTrackingId(trackingId: string) {
  const trimmed = (trackingId || '').trim();
  if (!trimmed) throw BadRequest('TRACKING_NUMBER_REQUIRED');

  const orderRepo = await getRepo(Order);
  const statusHistoryRepo = await getRepo(OrderStatusHistory);

  const order = await orderRepo.findOne({
    where: { shippingTrackingId: trimmed, deletedAt: IsNull() },
    relations: ['customer'],
  });
  if (!order) throw NotFound('ORDER_NOT_FOUND_FOR_TRACKING_ID');

  let statusHistory = await statusHistoryRepo.find({
    where: { orderId: order.id },
    order: { createdAt: 'ASC' },
  });

  if (statusHistory.length === 0 && order.createdAt) {
    statusHistory = [
      {
        id: 0,
        orderId: order.id,
        previousStatus: undefined,
        newStatus: order.status,
        comment: undefined,
        createdAt: order.createdAt,
      } as OrderStatusHistory,
    ];
  }

  const statusMessages: Record<string, string> = {
    pending: 'Your order has been received and is awaiting confirmation.',
    processing: 'Your order is being prepared for shipment.',
    paid: 'Payment received. Your order is being processed.',
    shipped: 'Your order has been shipped and is on its way.',
    delivered: 'Your order has been delivered successfully.',
    cancelled: 'This order has been cancelled.',
    refunded: 'This order has been refunded.',
  };

  return {
    orderId: order.id,
    status: order.status,
    message:
      statusMessages[order.status] ?? 'Your order status is being updated.',
    trackingId: order.shippingTrackingId,
    shippingProvider: order.shippingProvider,
    deliveryType: order.deliveryType,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    statusHistory,
    items:
      order.items?.map((it) => ({
        name: it.product?.name ?? 'Product',
        quantity: it.quantity,
      })) ?? [],
  };
}

export async function findOneOrder(id: number, companyId: string) {
  const orderRepo = await getRepo(Order);
  const o = await orderRepo.findOne({
    where: { id, companyId, deletedAt: IsNull() },
    relations: ['customer'],
  });
  if (!o) throw NotFound('Order not found');
  return o;
}

export async function recordBarcodeScan(
  trackingId: string,
  companyId: string,
  performedByUserId?: number,
) {
  const trimmed = (trackingId || '').trim();
  if (!trimmed) throw BadRequest('TRACKING_NUMBER_REQUIRED');

  const orderRepo = await getRepo(Order);
  const order = await orderRepo.findOne({
    where: { shippingTrackingId: trimmed, companyId, deletedAt: IsNull() },
    relations: ['customer'],
  });
  if (!order) throw NotFound('ORDER_NOT_FOUND_FOR_TRACKING_ID');

  await logOrderActivity({
    companyId,
    action: ActivityAction.BARCODE_SCAN,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Barcode scanned for order #${order.id} - Tracking: ${trimmed}`,
    oldValues: {},
    newValues: { trackingId: trimmed, orderId: order.id },
    performedByUserId,
  });

  return {
    orderId: order.id,
    trackingId: trimmed,
    message: 'Barcode scan recorded',
  };
}

export async function completeOrder(
  id: number,
  companyId: string,
  paymentRef?: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const productRepo = await getRepo(ProductEntity);
  const order = await findOneOrder(id, companyId);
  if (order.status === 'cancelled') throw BadRequest('Order cancelled');
  const previousStatus = order.status;

  await addStatusHistory(order.id, order.status, 'paid');
  order.isPaid = true;
  order.paidAmount = Number(order.totalAmount);
  order.paymentReference = paymentRef ?? undefined;
  order.status = 'paid';
  await orderRepo.save(order);

  for (const it of order.items) {
    const product = await productRepo.findOne({
      where: { id: it.productId, companyId },
    });
    if (product) {
      product.sold += it.quantity;
      await productRepo.save(product);
    }
  }

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} marked as paid/completed`,
    oldValues: { status: previousStatus },
    newValues: { status: 'paid' },
    performedByUserId,
  });

  return findOneOrder(id, companyId);
}

export async function cancelOrder(
  id: number,
  companyId: string,
  comment?: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const productRepo = await getRepo(ProductEntity);
  const userRepo = await getRepo(User);

  const order = await findOneOrder(id, companyId);
  const previousStatus = order.status;

  if (!performedByUserId) {
    if (order.status === 'shipped' || order.status === 'delivered') {
      throw BadRequest('Shipped or delivered orders cannot be cancelled');
    }
    if (order.status === 'processing') {
      const procStart = order.processingStartedAt || order.updatedAt;
      const elapsedMs = Date.now() - new Date(procStart).getTime();
      if (elapsedMs > 60 * 60 * 1000) {
        throw BadRequest(
          'প্রসেসিং শুরু হওয়ার ১ ঘণ্টা পর আর অর্ডার বাতিল করা যাবে না।',
        );
      }
    } else {
      const created = new Date(order.createdAt);
      const hoursDiff = (Date.now() - created.getTime()) / (1000 * 60 * 60);
      if (hoursDiff > 24) {
        throw BadRequest(
          'Order can only be cancelled within 24 hours of placement',
        );
      }
    }
  }

  if (order.status === 'cancelled') throw BadRequest('Already cancelled');
  if (order.status === 'refunded') throw BadRequest('Already refunded');

  await addStatusHistory(order.id, order.status, 'cancelled', comment);
  order.status = 'cancelled';
  if (comment) order.cancelNote = comment;
  await orderRepo.save(order);

  for (const it of order.items) {
    const product = await productRepo.findOne({
      where: { id: it.productId, companyId },
    });
    if (product) {
      product.stock += it.quantity;
      if (product.sold >= it.quantity) product.sold -= it.quantity;
      await productRepo.save(product);
    }
  }

  if (order.customer?.id) {
    const user = await userRepo.findOne({
      where: { id: order.customer.id, companyId },
    });
    if (user) {
      user.cancelledOrdersCount = (user.cancelledOrdersCount ?? 0) + 1;
      await userRepo.save(user);

      const total =
        (user.successfulOrdersCount ?? 0) + user.cancelledOrdersCount;
      if (total >= 1 && !user.isBanned) {
        const cancelRatio = user.cancelledOrdersCount / total;
        if (cancelRatio >= 0.95) {
          user.isBanned = true;
          user.bannedAt = new Date();
          user.banReason = 'Auto-banned: cancel ratio exceeds 95%';
          await userRepo.save(user);
        }
      }
    }
  }

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} cancelled`,
    oldValues: { status: previousStatus },
    newValues: { status: 'cancelled' },
    performedByUserId,
  });

  return { message: 'Order cancelled' };
}

function generateTrackingId(orderId: number): string {
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  return `SC-${orderId}-${suffix}`;
}

export async function processOrder(
  id: number,
  companyId: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const order = await findOneOrder(id, companyId);
  if (order.status === 'cancelled') throw BadRequest('Order cancelled');
  if (order.status === 'processing') {
    throw BadRequest('Order is already being processed');
  }

  await addStatusHistory(order.id, order.status, 'processing');
  order.status = 'processing';
  order.processingStartedAt = new Date();
  if (!order.shippingTrackingId) {
    order.shippingTrackingId = generateTrackingId(order.id);
    order.shippingProvider = order.shippingProvider || 'Own Delivery';
  }
  await orderRepo.save(order);

  await sendOrderStatusEmail(order, 'processing');
  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} status changed to processing`,
    oldValues: { status: 'pending' },
    newValues: { status: 'processing' },
    performedByUserId,
  });

  return findOneOrder(id, companyId);
}

export async function deliverOrder(
  id: number,
  companyId: string,
  systemUserId?: number,
  _permissions?: string[],
  comment?: string,
  _markAsPaid?: boolean,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const productRepo = await getRepo(ProductEntity);
  const userRepo = await getRepo(User);

  const order = await findOneOrder(id, companyId);
  if (order.status === 'cancelled') throw BadRequest('Order cancelled');
  const previousStatus = order.status;

  await addStatusHistory(order.id, order.status, 'delivered', comment);
  order.status = 'delivered';
  if (comment) order.deliveryNote = comment;
  order.isPaid = true;
  order.paidAmount = Number(order.totalAmount);
  await orderRepo.save(order);

  await sendOrderStatusEmail(order, 'delivered');

  const LOW_STOCK_THRESHOLD = +(process.env.LOW_STOCK_THRESHOLD ?? 5);
  for (const it of order.items) {
    const product = await productRepo.findOne({
      where: { id: it.productId, companyId },
    });
    if (!product) continue;
    product.sold += it.quantity;
    const itemIncome = Number(it.unitPrice) * Number(it.quantity);
    product.totalIncome = Number(product.totalIncome || 0) + itemIncome;
    product.isLowStock = product.stock <= LOW_STOCK_THRESHOLD;
    await productRepo.save(product);
    if (product.isLowStock) await sendLowStockEmail(product);
  }

  if (order.customer?.id) {
    const user = await userRepo.findOne({
      where: { id: order.customer.id, companyId },
    });
    if (user) {
      user.successfulOrdersCount = (user.successfulOrdersCount ?? 0) + 1;
      await userRepo.save(user);
    }
  }

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} delivered`,
    oldValues: { status: previousStatus },
    newValues: { status: 'delivered' },
    performedByUserId: performedByUserId ?? systemUserId,
  });

  return findOneOrder(id, companyId);
}

export async function shipOrder(
  id: number,
  companyId: string,
  trackingId?: string,
  provider?: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const productRepo = await getRepo(ProductEntity);
  const order = await findOneOrder(id, companyId);
  if (order.status === 'cancelled') throw BadRequest('Order cancelled');
  const previousStatus = order.status;

  const wasAlreadyShipped = order.status === 'shipped';
  await addStatusHistory(order.id, order.status, 'shipped');

  order.status = 'shipped';
  const finalTrackingId =
    trackingId || order.shippingTrackingId || generateTrackingId(order.id);
  const finalProvider = provider || order.shippingProvider || 'Custom';
  order.shippingTrackingId = finalTrackingId;
  order.shippingProvider = finalProvider;
  await orderRepo.save(order);

  await sendOrderStatusEmail(order, 'shipped');

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} shipped${finalTrackingId ? ` - Tracking: ${finalTrackingId}` : ''}`,
    oldValues: { status: previousStatus },
    newValues: {
      status: 'shipped',
      trackingId: finalTrackingId,
      provider: finalProvider,
    },
    performedByUserId,
  });

  if (!wasAlreadyShipped) {
    const LOW_STOCK_THRESHOLD = +(process.env.LOW_STOCK_THRESHOLD ?? 5);
    for (const it of order.items) {
      const product = await productRepo.findOne({
        where: { id: it.productId, companyId },
      });
      if (!product) continue;
      product.sold += it.quantity;
      const itemIncome = Number(it.unitPrice) * Number(it.quantity);
      product.totalIncome = Number(product.totalIncome || 0) + itemIncome;
      product.isLowStock = product.stock <= LOW_STOCK_THRESHOLD;
      await productRepo.save(product);
      if (product.isLowStock) await sendLowStockEmail(product);
    }
  }

  return findOneOrder(id, companyId);
}

export async function refundOrder(
  id: number,
  companyId: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const productRepo = await getRepo(ProductEntity);
  const order = await findOneOrder(id, companyId);
  if (order.status === 'refunded') throw BadRequest('Already refunded');
  const previousStatus = order.status;
  const wasCancelled = order.status === 'cancelled';

  await addStatusHistory(order.id, order.status, 'refunded');
  order.status = 'refunded';
  order.isPaid = false;
  await orderRepo.save(order);

  if (!wasCancelled) {
    for (const it of order.items) {
      const product = await productRepo.findOne({
        where: { id: it.productId, companyId },
      });
      if (!product) continue;
      product.stock += it.quantity;
      product.sold = Math.max(0, product.sold - it.quantity);
      const itemIncome = Number(it.unitPrice) * Number(it.quantity);
      product.totalIncome = Math.max(
        0,
        Number(product.totalIncome || 0) - itemIncome,
      );
      await productRepo.save(product);
    }
  }

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} refunded`,
    oldValues: { status: previousStatus },
    newValues: { status: 'refunded' },
    performedByUserId,
  });

  return findOneOrder(id, companyId);
}

export async function recordPartialPayment(
  id: number,
  companyId: string,
  amount: number,
  paymentRef?: string,
  performedByUserId?: number,
) {
  const orderRepo = await getRepo(Order);
  const order = await findOneOrder(id, companyId);
  if (order.status === 'cancelled') throw BadRequest('Order cancelled');
  if (order.status === 'refunded') throw BadRequest('Order refunded');
  if (order.isPaid) throw BadRequest('Order is already fully paid');

  const numAmount = Number(amount);
  if (Number.isNaN(numAmount) || numAmount <= 0) {
    throw BadRequest('Amount must be a positive number');
  }

  const totalAmount = Number(order.totalAmount);
  const currentPaid = Number(order.paidAmount ?? 0);
  const newPaid = currentPaid + numAmount;
  if (newPaid > totalAmount) {
    throw BadRequest(
      `Amount exceeds remaining due. Total: ${totalAmount}, Already paid: ${currentPaid}, Due: ${totalAmount - currentPaid}`,
    );
  }

  const previousStatus = order.status;
  order.paidAmount = newPaid;
  if (paymentRef) order.paymentReference = paymentRef;

  if (newPaid >= totalAmount) {
    order.isPaid = true;
    order.status = 'paid';
    await addStatusHistory(
      order.id,
      previousStatus,
      'paid',
      `Partial payment completed. Total paid: ${newPaid}`,
    );
  } else {
    await addStatusHistory(
      order.id,
      previousStatus,
      previousStatus,
      `Partial payment: +${numAmount}. Paid: ${newPaid}/${totalAmount}`,
    );
  }

  await orderRepo.save(order);

  await logOrderActivity({
    companyId,
    action: ActivityAction.STATUS_CHANGE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Partial payment recorded for order #${order.id}: +${numAmount}. Total paid: ${newPaid}/${totalAmount}`,
    oldValues: { paidAmount: currentPaid },
    newValues: { paidAmount: newPaid, isPaid: order.isPaid },
    performedByUserId,
  });

  return findOneOrder(id, companyId);
}

export async function softDeleteOrder(
  id: number,
  companyId: string,
  performedByUserId?: number,
): Promise<void> {
  const orderRepo = await getRepo(Order);
  const order = await orderRepo.findOne({
    where: { id, companyId, deletedAt: IsNull() },
  });
  if (!order) throw NotFound(`Order ${id} not found`);

  await logOrderActivity({
    companyId,
    action: ActivityAction.DELETE,
    entityId: order.id,
    entityName: `Order #${order.id}`,
    description: `Order #${order.id} moved to trash`,
    performedByUserId,
  });

  order.deletedAt = new Date();
  await orderRepo.save(order);
}
