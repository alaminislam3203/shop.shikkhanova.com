import axios from 'axios';
import { Between, IsNull } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import {
  CategoryEntity,
  Order,
  ProductEntity,
  User,
} from '@/server/entities';

export async function getDashboardData(companyId: string) {
  try {
    const orderRepo = await getRepo(Order);
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const allOrders = await orderRepo.find({
      where: { companyId },
      relations: ['customer'],
    });

    const recentOrders = allOrders.filter(
      (order) => order.createdAt >= thirtyDaysAgo,
    );

    const stats = await calculateStats(companyId, allOrders, recentOrders);
    const lineChartData = await getLineChartData(companyId, sevenDaysAgo, now);
    const radialChartData = getRadialChartData(allOrders);
    const recentOrdersList = await getRecentOrders(companyId, 10);
    const bestSellers = await getBestSellingProducts(companyId, 3);
    const topCustomers = await getTopCustomers(companyId, 3);
    const productStats = await getProductStats(companyId);
    const customerStats = await getCustomerStats(companyId);

    const paidOrders = allOrders.filter(
      (o) => o.isPaid || o.status === 'paid' || o.status === 'delivered',
    );
    const totalRevenue = paidOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount || 0),
      0,
    );

    const overviewMetrics = {
      totalProducts: productStats.totalProducts,
      totalSales: customerStats.totalOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalStoreViews: customerStats.totalCustomers,
    };

    const recentProducts = await getRecentProducts(companyId, 15);

    const salesOverview = {
      daily: await getSalesOverviewByPeriod(companyId, 'daily'),
      weekly: await getSalesOverviewByPeriod(companyId, 'weekly'),
      monthly: await getSalesOverviewByPeriod(companyId, 'monthly'),
      yearly: await getSalesOverviewByPeriod(companyId, 'yearly'),
    };

    const subscriberChart = {
      daily: await getSubscriberChartByPeriod(companyId, 'daily'),
      weekly: await getSubscriberChartByPeriod(companyId, 'weekly'),
      monthly: await getSubscriberChartByPeriod(companyId, 'monthly'),
      yearly: await getSubscriberChartByPeriod(companyId, 'yearly'),
    };

    const recentTransactions = await getRecentTransactions(companyId, 15);
    const recentCustomers = await getRecentCustomers(companyId, 15);
    const salesDistribution = getSalesDistribution(allOrders);

    const totalOrderCount = allOrders.length || 1;
    const providerMap = new Map<string, { count: number; amount: number; type: string }>();

    for (const o of allOrders) {
      const provider = (o.shippingProvider || '').trim();
      if (provider) {
        const key = provider;
        const prev = providerMap.get(key) || { count: 0, amount: 0, type: 'Courier' };
        prev.count += 1;
        prev.amount += Number(o.totalAmount || 0);
        providerMap.set(key, prev);
      }
      const payMethod = (o.paymentMethod || 'COD').trim().toUpperCase();
      const payLabel = payMethod === 'COD' ? 'Cash on Delivery (COD)' : `Online (${payMethod})`;
      const prevPay = providerMap.get(payLabel) || { count: 0, amount: 0, type: 'Payment' };
      prevPay.count += 1;
      prevPay.amount += Number(o.totalAmount || 0);
      providerMap.set(payLabel, prevPay);
    }

    const integrations: Array<{
      id: number;
      name: string;
      type: string;
      rate: string;
      profit: string;
    }> = Array.from(providerMap.entries()).map(([name, info], idx) => ({
      id: idx + 1,
      name,
      type: info.type,
      rate: `${Math.round((info.count / totalOrderCount) * 100)}%`,
      profit: `৳${Math.round(info.amount).toLocaleString('en-US')}`,
    }));

    return {
      stats,
      lineChartData,
      radialChartData,
      recentOrders: recentOrdersList,
      bestSellers,
      topCustomers,
      productStats,
      overviewMetrics,
      recentProducts,
      salesOverview,
      subscriberChart,
      recentTransactions,
      recentCustomers,
      salesDistribution,
      integrations,
    };
  } catch (error) {
    console.error('Error in getDashboardData:', error);
    throw error;
  }
}

async function calculateStats(
  companyId: string,
  allOrders: Order[],
  recentOrders: Order[],
) {
  const userRepo = await getRepo(User);

  const paidOrders = allOrders.filter(
    (order) =>
      order.isPaid || order.status === 'paid' || order.status === 'delivered',
  );
  const totalRevenue = paidOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0,
  );

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const previousPeriodOrders = allOrders.filter(
    (order) =>
      order.createdAt >= sixtyDaysAgo && order.createdAt < thirtyDaysAgo,
  );
  const previousRevenue = previousPeriodOrders
    .filter(
      (order) =>
        order.isPaid || order.status === 'paid' || order.status === 'delivered',
    )
    .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const revenueDelta =
    previousRevenue > 0
      ? (((totalRevenue - previousRevenue) / previousRevenue) * 100).toFixed(1)
      : '0.0';
  const revenueDeltaSign = totalRevenue >= previousRevenue ? '+' : '';

  const newCustomersCount = await userRepo.count({
    where: {
      companyId,
      createdAt: Between(thirtyDaysAgo, now),
    },
  });

  const previousNewCustomers = await userRepo.count({
    where: {
      companyId,
      createdAt: Between(sixtyDaysAgo, thirtyDaysAgo),
    },
  });
  const customersDelta =
    previousNewCustomers > 0
      ? (
          ((newCustomersCount - previousNewCustomers) / previousNewCustomers) *
          100
        ).toFixed(1)
      : '0.0';
  const customersDeltaSign =
    newCustomersCount >= previousNewCustomers ? '+' : '';

  const customerOrderCounts = new Map<number, number>();
  recentOrders.forEach((order) => {
    if (order.customer?.id) {
      customerOrderCounts.set(
        order.customer.id,
        (customerOrderCounts.get(order.customer.id) || 0) + 1,
      );
    }
  });
  const repeatCustomers = Array.from(customerOrderCounts.values()).filter(
    (count) => count > 1,
  ).length;
  const totalCustomersWithOrders = customerOrderCounts.size;
  const repeatPurchaseRate =
    totalCustomersWithOrders > 0
      ? ((repeatCustomers / totalCustomersWithOrders) * 100).toFixed(2)
      : '0.00';

  const previousPeriodCustomerCounts = new Map<number, number>();
  previousPeriodOrders.forEach((order) => {
    if (order.customer?.id) {
      previousPeriodCustomerCounts.set(
        order.customer.id,
        (previousPeriodCustomerCounts.get(order.customer.id) || 0) + 1,
      );
    }
  });
  const previousRepeatCustomers = Array.from(
    previousPeriodCustomerCounts.values(),
  ).filter((count) => count > 1).length;
  const previousTotalCustomers = previousPeriodCustomerCounts.size;
  const previousRepeatRate =
    previousTotalCustomers > 0
      ? ((previousRepeatCustomers / previousTotalCustomers) * 100).toFixed(2)
      : '0.00';
  const repeatDelta =
    previousRepeatRate !== '0.00'
      ? (
          ((parseFloat(repeatPurchaseRate) - parseFloat(previousRepeatRate)) /
            parseFloat(previousRepeatRate)) *
          100
        ).toFixed(1)
      : '0.0';
  const repeatDeltaSign =
    parseFloat(repeatPurchaseRate) >= parseFloat(previousRepeatRate) ? '+' : '';

  const avgOrderValue =
    paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
  const previousPaidOrders = previousPeriodOrders.filter(
    (order) =>
      order.isPaid || order.status === 'paid' || order.status === 'delivered',
  );
  const previousAvgOrderValue =
    previousPeriodOrders.length > 0
      ? previousPaidOrders.reduce(
          (sum, order) => sum + Number(order.totalAmount || 0),
          0,
        ) / previousPaidOrders.length
      : 0;
  const avgOrderDelta =
    previousAvgOrderValue > 0
      ? (
          ((avgOrderValue - previousAvgOrderValue) / previousAvgOrderValue) *
          100
        ).toFixed(1)
      : '0.0';
  const avgOrderDeltaSign = avgOrderValue >= previousAvgOrderValue ? '+' : '';

  return [
    {
      title: 'Ecommerce Revenue',
      value: `$${totalRevenue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      delta: `${revenueDeltaSign}${revenueDelta}%`,
      tone: parseFloat(revenueDelta) >= 0 ? 'green' : 'red',
    },
    {
      title: 'New Customers',
      value: newCustomersCount.toString(),
      delta: `${customersDeltaSign}${customersDelta}%`,
      tone: parseFloat(customersDelta) >= 0 ? 'green' : 'red',
    },
    {
      title: 'Repeat Purchase Rate',
      value: `${repeatPurchaseRate}%`,
      delta: `${repeatDeltaSign}${repeatDelta}%`,
      tone: parseFloat(repeatDelta) >= 0 ? 'blue' : 'red',
    },
    {
      title: 'Average Order Value',
      value: `$${avgOrderValue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      delta: `${avgOrderDeltaSign}${avgOrderDelta}%`,
      tone: parseFloat(avgOrderDelta) >= 0 ? 'default' : 'red',
    },
  ];
}

async function getLineChartData(
  companyId: string,
  startDate: Date,
  endDate: Date,
) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: {
      companyId,
      createdAt: Between(startDate, endDate),
    },
  });

  const dailyRevenue = new Map<string, number>();

  orders
    .filter(
      (order) =>
        order.isPaid || order.status === 'paid' || order.status === 'delivered',
    )
    .forEach((order) => {
      const dateKey = order.createdAt.toISOString().split('T')[0];
      const current = dailyRevenue.get(dateKey) || 0;
      dailyRevenue.set(dateKey, current + Number(order.totalAmount || 0));
    });

  return Array.from(dailyRevenue.entries())
    .map(([date, totalPNL]) => ({
      month: date,
      totalPNL: Math.round(totalPNL * 100) / 100,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

function getRadialChartData(orders: Order[]) {
  const paidCount = orders.filter(
    (order) =>
      order.isPaid || order.status === 'paid' || order.status === 'delivered',
  ).length;
  const unpaidCount = orders.filter(
    (order) =>
      !order.isPaid &&
      order.status !== 'paid' &&
      order.status !== 'delivered',
  ).length;

  const total = paidCount + unpaidCount;
  if (total === 0) {
    return [{ paid: 0, unpaid: 0 }];
  }

  const paidPercentage = Math.round((paidCount / total) * 100);
  const unpaidPercentage = 100 - paidPercentage;

  return [{ paid: paidPercentage, unpaid: unpaidPercentage }];
}

async function getRecentProducts(companyId: string, limit = 15) {
  const productRepo = await getRepo(ProductEntity);
  const products = await productRepo.find({
    where: { companyId, deletedAt: IsNull() },
    relations: ['category'],
    order: { createdAt: 'DESC' },
    take: limit,
  });
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category?.name || 'Uncategorized',
    price: `৳${Number(p.price).toFixed(2)}`,
    stock: p.stock,
  }));
}

function getPeriodRange(period: 'daily' | 'weekly' | 'monthly' | 'yearly') {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  let startDate: Date;

  switch (period) {
    case 'daily':
      startDate = new Date(now.getTime() - 6 * dayMs);
      break;
    case 'weekly':
      startDate = new Date(now.getTime() - 6 * 7 * dayMs);
      break;
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      break;
    case 'yearly':
      startDate = new Date(now.getFullYear() - 4, 0, 1);
      break;
    default:
      startDate = new Date(now.getTime() - 30 * dayMs);
  }

  return { startDate, now };
}

function getBucketKey(
  dateInput: Date | string,
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
): string {
  const d = new Date(dateInput);
  if (period === 'daily') {
    return d.toISOString().split('T')[0];
  }
  if (period === 'weekly') {
    const weekStart = new Date(d);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    return weekStart.toISOString().split('T')[0];
  }
  if (period === 'monthly') {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return String(d.getFullYear());
}

function buildPeriodBuckets(
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
  start: Date,
  end: Date,
): Array<{ key: string; label: string }> {
  const buckets: Array<{ key: string; label: string }> = [];
  const dayMs = 24 * 60 * 60 * 1000;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  if (period === 'daily') {
    for (let d = new Date(start); d <= end; d = new Date(d.getTime() + dayMs)) {
      const key = d.toISOString().split('T')[0];
      buckets.push({
        key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
  } else if (period === 'weekly') {
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);
    cursor.setDate(cursor.getDate() - cursor.getDay());
    while (cursor <= end) {
      const key = cursor.toISOString().split('T')[0];
      buckets.push({
        key,
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
      cursor.setDate(cursor.getDate() + 7);
    }
  } else if (period === 'monthly') {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
    while (cursor <= endMonth) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({ key, label: months[cursor.getMonth()] });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    for (let y = start.getFullYear(); y <= end.getFullYear(); y++) {
      buckets.push({ key: String(y), label: String(y) });
    }
  }

  return buckets.length > 0 ? buckets : [{ key: 'N/A', label: 'N/A' }];
}

async function getSalesOverviewByPeriod(
  companyId: string,
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
) {
  const orderRepo = await getRepo(Order);
  const { startDate, now } = getPeriodRange(period);

  const orders = await orderRepo.find({
    where: {
      companyId,
      createdAt: Between(startDate, now),
    },
  });

  const paidOrders = orders.filter(
    (o) => o.isPaid || o.status === 'paid' || o.status === 'delivered',
  );
  const activeOrders = orders.filter(
    (o) => !['cancelled', 'refunded'].includes((o.status || '').toLowerCase()),
  );
  const sourceOrders = paidOrders.length > 0 ? paidOrders : activeOrders;

  const bucketMap = new Map<string, number>();
  sourceOrders.forEach((order) => {
    const key = getBucketKey(order.createdAt, period);
    bucketMap.set(
      key,
      (bucketMap.get(key) || 0) + Number(order.totalAmount || 0),
    );
  });

  const buckets = buildPeriodBuckets(period, startDate, now);
  return buckets.map((b) => ({
    name: b.label,
    totalPNL: Math.round((bucketMap.get(b.key) || 0) * 100) / 100,
  }));
}

async function getSubscriberChartByPeriod(
  companyId: string,
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
) {
  const userRepo = await getRepo(User);
  const { startDate, now } = getPeriodRange(period);

  const users = await userRepo.find({
    where: {
      companyId,
      createdAt: Between(startDate, now),
    },
  });

  const bucketMap = new Map<string, number>();
  users.forEach((user) => {
    const key = getBucketKey(user.createdAt, period);
    bucketMap.set(key, (bucketMap.get(key) || 0) + 1);
  });

  const buckets = buildPeriodBuckets(period, startDate, now);
  return buckets.map((b) => ({
    name: b.label,
    value: bucketMap.get(b.key) || 0,
  }));
}

async function getRecentTransactions(companyId: string, limit = 15) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
    take: limit,
  });

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);

  return orders.map((order) => {
    const d = new Date(order.createdAt);
    const dateLabel =
      d >= todayStart
        ? 'Today'
        : d >= yesterdayStart
          ? 'Yesterday'
          : d.toLocaleDateString();
    const isPaid =
      order.isPaid || order.status === 'paid' || order.status === 'delivered';
    return {
      id: order.id,
      name: order.customer?.name || order.customerName || 'Guest',
      inv: `#INV${order.id.toString().padStart(6, '0')}`,
      amount: isPaid
        ? `+ ৳${Number(order.totalAmount || 0).toFixed(2)}`
        : `- ৳${Number(order.paidAmount || order.totalAmount || 0).toFixed(2)}`,
      type: isPaid ? 'success' : 'danger',
      icon: isPaid ? 'P' : 'S',
      date: dateLabel,
    };
  });
}

async function getRecentCustomers(companyId: string, limit = 15) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
    take: limit * 2,
  });

  const formatRelativeTime = (dateVal: Date | string) => {
    const d = new Date(dateVal);
    const diff = Date.now() - d.getTime();
    return diff < 2 * 60 * 1000
      ? '2 min ago'
      : diff < 60 * 60 * 1000
        ? `${Math.floor(diff / 60000)} min ago`
        : diff < 24 * 60 * 60 * 1000
          ? `${Math.floor(diff / 3600000)} hour ago`
          : `${Math.floor(diff / 86400000)} days ago`;
  };

  const seen = new Set<string>();
  const result: Array<{
    id: number;
    user: string;
    ip: string;
    time: string;
  }> = [];
  for (const order of orders) {
    const cust = order.customer;
    const displayName = cust?.name || order.customerName;
    const dedupKey = cust?.id ? `u:${cust.id}` : displayName ? `g:${displayName}:${order.customerPhone || ''}` : '';
    if (dedupKey && displayName && !seen.has(dedupKey) && result.length < limit) {
      seen.add(dedupKey);
      result.push({
        id: cust?.id || order.id,
        user: displayName,
        ip: order.customerPhone || '—',
        time: formatRelativeTime(order.createdAt),
      });
    }
  }
  if (result.length < limit) {
    const userRepo = await getRepo(User);
    const users = await userRepo.find({
      where: { companyId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
    for (const u of users) {
      if (result.length >= limit) break;
      const dedupKey = `u:${u.id}`;
      if (!seen.has(dedupKey)) {
        seen.add(dedupKey);
        result.push({
          id: u.id,
          user: u.name || u.email || 'Customer',
          ip: u.phone || '—',
          time: formatRelativeTime(u.createdAt),
        });
      }
    }
  }
  return result;
}

function getSalesDistribution(orders: Order[]) {
  const paid = orders
    .filter((o) => o.isPaid || o.status === 'paid' || o.status === 'delivered')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const pending = orders
    .filter(
      (o) =>
        !o.isPaid &&
        o.status !== 'paid' &&
        o.status !== 'delivered' &&
        o.status !== 'cancelled' &&
        o.status !== 'refunded',
    )
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const cancelled = orders
    .filter((o) => (o.status?.toLowerCase() || '') === 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return [
    { name: 'Paid', value: Math.round(paid * 100) / 100, color: '#5347CE' },
    {
      name: 'Pending',
      value: Math.round(pending * 100) / 100,
      color: '#16C8C7',
    },
    {
      name: 'Other',
      value: Math.round(cancelled * 100) / 100,
      color: '#E2E8F0',
    },
  ];
}

export async function getStatistics(companyId: string) {
  const orderRepo = await getRepo(Order);
  const now = new Date();

  const orders = await orderRepo.find({
    where: { companyId },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
  });

  const paidOrders = orders.filter(
    (o) => o.isPaid || o.status === 'paid' || o.status === 'delivered',
  );

  const activeOrders = orders.filter(
    (o) => !['cancelled', 'refunded'].includes((o.status || '').toLowerCase()),
  );

  const chartData: Array<{
    name: string;
    earning: number;
    sells: number;
    visit: number;
  }> = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const dayPaidOrders = paidOrders.filter((o) => {
      const orderDate = new Date(o.createdAt);
      return orderDate >= date && orderDate < nextDate;
    });
    const dayActiveOrders = activeOrders.filter((o) => {
      const orderDate = new Date(o.createdAt);
      return orderDate >= date && orderDate < nextDate;
    });

    const earningSource = dayPaidOrders.length > 0 ? dayPaidOrders : dayActiveOrders;
    const earning = earningSource.reduce(
      (sum, o) => sum + Number(o.totalAmount || 0),
      0,
    );
    const sells = dayActiveOrders.length;
    const visit = dayActiveOrders.length;

    chartData.push({
      name: dayNames[date.getDay()],
      earning: Math.round(earning),
      sells,
      visit,
    });
  }

  const bdRegions = [
    { name: 'Dhaka', nameBn: 'ঢাকা', flag: '🇧🇩', lat: 23.8103, lng: 90.4125, aliases: ['dhaka', 'ঢাকা', 'gazipur', 'narayanganj', 'savar', 'mirpur', 'uttara', 'dhanmondi'] },
    { name: 'Chattogram', nameBn: 'চট্টগ্রাম', flag: '🇧🇩', lat: 22.3569, lng: 91.7832, aliases: ['chattogram', 'chittagong', 'চট্টগ্রাম', 'cox', 'cumilla', 'comilla'] },
    { name: 'Rajshahi', nameBn: 'রাজশাহী', flag: '🇧🇩', lat: 24.3745, lng: 88.6042, aliases: ['rajshahi', 'রাজশাহী', 'bogra', 'bogura', 'pabna', 'natore'] },
    { name: 'Khulna', nameBn: 'খুলনা', flag: '🇧🇩', lat: 22.8456, lng: 89.5403, aliases: ['khulna', 'খুলনা', 'jashore', 'jessore', 'kushtia', 'satkhira'] },
    { name: 'Sylhet', nameBn: 'সিলেট', flag: '🇧🇩', lat: 24.8949, lng: 91.8687, aliases: ['sylhet', 'সিলেট', 'moulvibazar', 'habiganj', 'sunamganj'] },
    { name: 'Rangpur', nameBn: 'রংপুর', flag: '🇧🇩', lat: 25.7439, lng: 89.2752, aliases: ['rangpur', 'রংপুর', 'dinajpur', 'nilphamari', 'saidpur', 'kurigram'] },
    { name: 'Barishal', nameBn: 'বরিশাল', flag: '🇧🇩', lat: 22.701, lng: 90.3535, aliases: ['barishal', 'barisal', 'বরিশাল', 'bhola', 'patuakhali'] },
    { name: 'Mymensingh', nameBn: 'ময়মনসিংহ', flag: '🇧🇩', lat: 24.7471, lng: 90.4203, aliases: ['mymensingh', 'ময়মনসিংহ', 'ময়মনসিংহ', 'jamalpur', 'netrokona', 'sherpur'] },
  ];

  const regionStatsMap = new Map<
    string,
    {
      id: number;
      city: string;
      cityBn: string;
      latitude: number;
      longitude: number;
      totalOrders: number;
      deliveredOrders: number;
      pendingOrders: number;
      totalRevenue: number;
    }
  >();

  bdRegions.forEach((r, idx) => {
    regionStatsMap.set(r.name, {
      id: idx + 1,
      city: r.name,
      cityBn: r.nameBn,
      latitude: r.lat,
      longitude: r.lng,
      totalOrders: 0,
      deliveredOrders: 0,
      pendingOrders: 0,
      totalRevenue: 0,
    });
  });

  orders.forEach((order) => {
    const addr = `${order.customerAddress || ''} ${order.shippingAddress || ''} ${order.customer?.division || ''} ${order.customer?.district || ''}`.toLowerCase();
    const matched = bdRegions.find((r) =>
      r.aliases.some((alias) => addr.includes(alias)),
    );
    const regionKey = matched
      ? matched.name
      : order.deliveryType === 'INSIDEDHAKA'
        ? 'Dhaka'
        : 'Chattogram';
    const entry = regionStatsMap.get(regionKey);
    if (entry) {
      entry.totalOrders += 1;
      const st = (order.status || '').toLowerCase();
      if (st === 'delivered' || st === 'paid' || order.isPaid) {
        entry.deliveredOrders += 1;
      } else if (st !== 'cancelled' && st !== 'refunded') {
        entry.pendingOrders += 1;
      }
      if (st !== 'cancelled' && st !== 'refunded') {
        entry.totalRevenue += Number(order.totalAmount || 0);
      }
    }
  });

  const cityCoverage = Array.from(regionStatsMap.values())
    .sort((a, b) => b.totalOrders - a.totalOrders || b.totalRevenue - a.totalRevenue)
    .map((c) => ({
      ...c,
      totalRevenue: Math.round(c.totalRevenue),
    }));

  const countryStats = cityCoverage.slice(0, 7).map((c) => ({
    country: c.city,
    users: String(c.totalOrders),
    flag: '🇧🇩',
  }));

  const customerTotals = new Map<
    string,
    {
      id: number;
      name: string;
      email: string;
      phone: string;
      avatar: string;
      totalAmount: number;
      orderCount: number;
      orders: typeof paidOrders;
    }
  >();

  const sourceOrdersForClients = paidOrders.length > 0 ? paidOrders : orders;
  sourceOrdersForClients.forEach((order) => {
    const key = order.customer?.id
      ? `customer_${order.customer.id}`
      : `guest_${order.customerEmail || order.customerName || 'unknown'}`;

    const name = order.customer?.name || order.customerName || 'Guest';
    const email = order.customer?.email || order.customerEmail || '';
    const phone = order.customer?.phone || order.customerPhone || '';
    const avatar = order.customer?.avatar || '';

    const existing = customerTotals.get(key);
    if (existing) {
      existing.totalAmount += Number(order.totalAmount || 0);
      existing.orderCount += 1;
      if (!existing.avatar && avatar) existing.avatar = avatar;
      existing.orders.push(order);
    } else {
      customerTotals.set(key, {
        id: order.customer?.id || 0,
        name,
        email,
        phone,
        avatar,
        totalAmount: Number(order.totalAmount || 0),
        orderCount: 1,
        orders: [order],
      });
    }
  });

  const topCustomers = Array.from(customerTotals.values())
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 4);

  const userRepo = await getRepo(User);
  const paymentData = await Promise.all(
    topCustomers.map(async (customer, index) => {
      const latestOrder = customer.orders.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )[0];
      const productName =
        latestOrder?.items?.[0]?.product?.name || 'Payment Page';

      let resolvedAvatar = customer.avatar;
      if (!resolvedAvatar && customer.email) {
        const matchedUser = await userRepo.findOne({
          where: { email: customer.email, companyId },
        });
        resolvedAvatar = matchedUser?.avatar || '';
      }

      return {
        id: index + 1,
        name: customer.name,
        email: customer.email || `customer${index + 1}@shikkhanova.com`,
        contact: customer.phone || 'N/A',
        product: productName,
        amount: `৳ ${customer.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
        avatar: resolvedAvatar || '',
      };
    }),
  );

  return {
    chartData,
    countryStats,
    cityCoverage,
    paymentData,
  };
}

async function getRecentOrders(companyId: string, limit = 10) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId },
    relations: ['customer'],
    order: { createdAt: 'DESC' },
    take: limit,
  });

  return orders.map((order) => {
    const firstItem = order.items?.[0];
    const productName =
      firstItem?.product?.name ||
      (firstItem?.productId ? `Product ${firstItem.productId}` : 'N/A');
    const customerName = order.customer?.name || order.customerName || 'Guest';
    const orderId = `#${order.id.toString().padStart(6, '0')}`;
    const date = new Date(order.createdAt).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const status = order.status.charAt(0).toUpperCase() + order.status.slice(1);

    return {
      product: productName,
      customer: customerName,
      id: orderId,
      date,
      status,
    };
  });
}

async function getBestSellingProducts(companyId: string, limit = 3) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId },
  });

  const paidOrders = orders.filter(
    (order) =>
      order.isPaid || order.status === 'paid' || order.status === 'delivered',
  );

  const productSales = new Map<
    number,
    { name: string; sales: number; id: number }
  >();

  const sourceOrdersForClients = paidOrders.length > 0 ? paidOrders : orders;
  sourceOrdersForClients.forEach((order) => {
    if (order.items && Array.isArray(order.items)) {
      order.items.forEach((item) => {
        if (item.productId) {
          const existing = productSales.get(item.productId) || {
            name: item.product?.name || `Product ${item.productId}`,
            sales: 0,
            id: item.productId,
          };
          existing.sales += item.quantity || 0;
          productSales.set(item.productId, existing);
        }
      });
    }
  });

  return Array.from(productSales.values())
    .sort((a, b) => b.sales - a.sales)
    .slice(0, limit)
    .map((product) => ({
      name: product.name,
      sales:
        product.sales >= 1000
          ? `${(product.sales / 1000).toFixed(1)}k+ Sales`
          : `${product.sales} Sales`,
      id: product.id.toString(),
    }));
}

async function getTopCustomers(companyId: string, limit = 3) {
  const orderRepo = await getRepo(Order);
  const orders = await orderRepo.find({
    where: { companyId },
    relations: ['customer'],
  });

  const customerOrderCounts = new Map<
    number,
    { name: string; count: number }
  >();

  orders
    .filter(
      (order) =>
        order.isPaid || order.status === 'paid' || order.status === 'delivered',
    )
    .forEach((order) => {
      if (order.customer?.id) {
        const existing = customerOrderCounts.get(order.customer.id) || {
          name: order.customer.name,
          count: 0,
        };
        existing.count += 1;
        customerOrderCounts.set(order.customer.id, existing);
      }
    });

  return Array.from(customerOrderCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((customer) => ({
      name: customer.name,
      orders: `${customer.count} ${customer.count === 1 ? 'Order' : 'Orders'}`,
    }));
}

export async function getCustomerStats(companyId: string) {
  const userRepo = await getRepo(User);
  const orderRepo = await getRepo(Order);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const totalCustomers = await userRepo.count({
    where: { companyId },
  });

  const newCustomersCount = await userRepo.count({
    where: {
      companyId,
      createdAt: Between(thirtyDaysAgo, now),
    },
  });

  const newCustomerRatio =
    totalCustomers > 0
      ? Number(((newCustomersCount / totalCustomers) * 100).toFixed(2))
      : 0;

  const totalBannedCustomers = await userRepo.count({
    where: { companyId, isBanned: true },
  });

  const allOrders = await orderRepo.find({
    where: { companyId },
  });

  const totalOrders = allOrders.length;
  const successOrders = allOrders.filter(
    (o) => o.isPaid || o.status === 'paid' || o.status === 'delivered',
  ).length;
  const cancelledOrders = allOrders.filter(
    (o) => (o.status?.toLowerCase() || '') === 'cancelled',
  ).length;
  const refundedOrders = allOrders.filter(
    (o) => (o.status?.toLowerCase() || '') === 'refunded',
  ).length;

  const successOrderRatio =
    totalOrders > 0
      ? Number(((successOrders / totalOrders) * 100).toFixed(2))
      : 0;

  const cancelRatio =
    totalOrders > 0
      ? Number(((cancelledOrders / totalOrders) * 100).toFixed(2))
      : 0;

  const refundRatio =
    totalOrders > 0
      ? Number(((refundedOrders / totalOrders) * 100).toFixed(2))
      : 0;

  return {
    totalCustomers,
    newCustomersCount,
    newCustomerRatio,
    totalBannedCustomers,
    totalOrders,
    successOrders,
    cancelledOrders,
    refundedOrders,
    successOrderRatio,
    cancelRatio,
    refundRatio,
  };
}

export async function getCategoryStats(companyId: string) {
  const categoryRepo = await getRepo(CategoryEntity);
  const productRepo = await getRepo(ProductEntity);

  const allCategories = await categoryRepo.find({
    where: { companyId, deletedAt: IsNull() },
    relations: ['parent'],
  });

  const totalCategories = allCategories.length;
  const activeCategories = allCategories.filter((c) => c.isActive).length;
  const inactiveCategories = totalCategories - activeCategories;
  const rootCategories = allCategories.filter((c) => !c.parent).length;

  const productsWithCategory = await productRepo.count({
    where: { companyId },
  });

  return {
    totalCategories,
    activeCategories,
    inactiveCategories,
    rootCategories,
    productsWithCategory,
  };
}

export async function getProductStats(companyId: string) {
  const productRepo = await getRepo(ProductEntity);
  const baseWhere = { companyId, deletedAt: IsNull() };

  const [
    publishedProducts,
    draftProducts,
    trashedProducts,
    activeProducts,
    lowStockProducts,
    outOfStockProducts,
  ] = await Promise.all([
    productRepo.count({ where: { ...baseWhere, status: 'published' } }),
    productRepo.count({ where: { ...baseWhere, status: 'draft' } }),
    productRepo.count({
      where: { companyId, status: 'trashed' },
      withDeleted: true,
    }),
    productRepo.count({
      where: { ...baseWhere, status: 'published', isActive: true },
    }),
    productRepo.count({
      where: { ...baseWhere, status: 'published', isLowStock: true },
    }),
    productRepo
      .createQueryBuilder('p')
      .where('p.companyId = :companyId', { companyId })
      .andWhere('p.deletedAt IS NULL')
      .andWhere('p.status = :status', { status: 'published' })
      .andWhere('p.stock <= 0')
      .getCount(),
  ]);

  const totalProducts = publishedProducts + draftProducts + trashedProducts;

  return {
    totalProducts,
    publishedProducts,
    draftProducts,
    trashedProducts,
    activeProducts,
    lowStockProducts,
    outOfStockProducts,
  };
}

export async function getAiDailyReport(
  companyId: string,
): Promise<{ report: string; generatedAt: string }> {
  const groqApiKey = process.env.AIDAILYREPORT || process.env.GROQ_API_KEY || '';
  if (!groqApiKey) {
    return {
      report:
        'AI report is not configured. Please add AIDAILYREPORT to your environment variables. Get a free API key at https://console.groq.com',
      generatedAt: new Date().toISOString(),
    };
  }

  try {
    const dashboardData = await getDashboardData(companyId);
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const prompt = `You are an AI business analyst for "Shikkha Nova Shop" (currency: BDT ৳). Generate a concise daily executive report for the store owner based on the following real dashboard data. Write in a professional, actionable tone. Keep it under 200 words. Always use ৳ (BDT) for currency, never $.

Date: ${today}

Dashboard Data:
- Overview Metrics: ${JSON.stringify(dashboardData.overviewMetrics)}
- Stats: ${JSON.stringify(dashboardData.stats)}
- Recent Orders (last 10): ${JSON.stringify(dashboardData.recentOrders)}
- Best Selling Products: ${JSON.stringify(dashboardData.bestSellers)}
- Top Customers: ${JSON.stringify(dashboardData.topCustomers)}
- Revenue Trend (last 7 days): ${JSON.stringify(dashboardData.lineChartData)}
- Payment Status: ${dashboardData.radialChartData[0]?.paid ?? 0}% paid, ${dashboardData.radialChartData[0]?.unpaid ?? 0}% unpaid

Generate a brief daily report with: 1) Executive summary, 2) Key highlights, 3) One actionable recommendation.`;

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful business analyst. Generate concise, professional daily reports for e-commerce store owners.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 500,
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      },
    );

    const report =
      response.data?.choices?.[0]?.message?.content?.trim() ||
      'Unable to generate report. Please try again.';

    return {
      report,
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('AI report generation failed, using DB summary fallback:', errMsg);
    try {
      const dashboardData = await getDashboardData(companyId);
      const m = dashboardData.overviewMetrics;
      const top = dashboardData.bestSellers?.[0];
      return {
        report: `Executive Summary: Your store currently has ${m.totalProducts} products, ${m.totalSales} total orders, ${m.totalStoreViews} customers, and ৳${m.totalRevenue} total revenue.\n\nKey Highlights: ${top ? `Top selling item is "${top.name}" (${top.sales} units sold).` : 'New orders and customer registrations are being tracked in real time.'}\n\nRecommendation: Promote your top-performing books and stationery items on the homepage and verify pending orders promptly.`,
        generatedAt: new Date().toISOString(),
      };
    } catch {
      return {
        report: `AI report generation failed: ${errMsg}. Please ensure AIDAILYREPORT or GROQ_API_KEY is valid.`,
        generatedAt: new Date().toISOString(),
      };
    }
  }
}

export async function getAiLiveMessages(companyId: string): Promise<{
  messages: Array<{ text: string; type: string; timestamp: string }>;
  generatedAt: string;
}> {
  const groqApiKey = process.env.AINESSAGE || process.env.GROQ_API_KEY || '';
  if (!groqApiKey) {
    return {
      messages: [
        {
          text: 'AI messages require AINESSAGE in your environment. Get a free key at console.groq.com',
          type: 'info',
          timestamp: new Date().toISOString(),
        },
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  try {
    const dashboardData = await getDashboardData(companyId);
    const recentOrders = dashboardData.recentOrders || [];
    const bestSellers = dashboardData.bestSellers || [];
    const stats = dashboardData.stats || [];

    const prompt = `Based on this e-commerce dashboard data, generate exactly 4-5 SHORT bullet-point messages (each under 15 words) for a live feed. Mix: 1) Sales insights (revenue, orders), 2) Top products/customers, 3) Action items. Format as JSON array: [{"text":"message","type":"sales|insight|action"}]. Example: [{"text":"3 new orders today - $120 revenue","type":"sales"},{"text":"Product X is top seller","type":"insight"}]. Return ONLY valid JSON array, no other text.

Stats: ${JSON.stringify(stats)}
Recent orders: ${JSON.stringify(recentOrders.slice(0, 5))}
Best sellers: ${JSON.stringify(bestSellers)}`;

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You output only valid JSON arrays. No markdown, no explanation.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 400,
        temperature: 0.5,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 12000,
      },
    );

    const content =
      response.data?.choices?.[0]?.message?.content?.trim() || '[]';
    let parsed: Array<{ text?: string; type?: string }> = [];
    try {
      const cleaned = content
        .replace(/```json?\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = [{ text: content || 'No messages available', type: 'info' }];
    }

    const messages = (Array.isArray(parsed) ? parsed : [])
      .slice(0, 6)
      .map((m) => ({
        text: m.text || 'Update',
        type: m.type || 'info',
        timestamp: new Date().toISOString(),
      }));

    return {
      messages: messages.length
        ? messages
        : [
            {
              text: 'No updates at the moment. Check back soon.',
              type: 'info',
              timestamp: new Date().toISOString(),
            },
          ],
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('AI live messages failed, using DB fallback:', errMsg);
    try {
      const dashboardData = await getDashboardData(companyId);
      const m = dashboardData.overviewMetrics;
      const top = dashboardData.bestSellers?.[0];
      const nowIso = new Date().toISOString();
      return {
        messages: [
          {
            text: `Total Revenue: ৳${m.totalRevenue} across ${m.totalSales} orders.`,
            type: 'sales',
            timestamp: nowIso,
          },
          {
            text: `Active catalog has ${m.totalProducts} products and ${m.totalStoreViews} customers.`,
            type: 'insight',
            timestamp: nowIso,
          },
          ...(top
            ? [
                {
                  text: `Best seller: ${top.name} (${top.sales} sold).`,
                  type: 'insight',
                  timestamp: nowIso,
                },
              ]
            : []),
        ],
        generatedAt: nowIso,
      };
    } catch {
      return {
        messages: [
          {
            text: `AI messages unavailable: ${errMsg}`,
            type: 'info',
            timestamp: new Date().toISOString(),
          },
        ],
        generatedAt: new Date().toISOString(),
      };
    }
  }
}

export async function getAiSalesDirection(companyId: string): Promise<{
  directions: Array<{ title: string; action: string; priority: string }>;
  generatedAt: string;
}> {
  const groqApiKey = process.env.AISALE || process.env.GROQ_API_KEY || '';
  if (!groqApiKey) {
    return {
      directions: [
        {
          title: 'Configure AI',
          action:
            'Add AISALE to your environment to enable sales direction. Get free key at console.groq.com',
          priority: 'info',
        },
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  try {
    const dashboardData = await getDashboardData(companyId);
    const productStats = await getProductStats(companyId);
    const stats = dashboardData.stats || [];
    const bestSellers = dashboardData.bestSellers || [];
    const topCustomers = dashboardData.topCustomers || [];
    const recentOrders = dashboardData.recentOrders || [];

    const prompt = `You are a sales advisor for an e-commerce store owner. Based on this data, give 4-5 SHORT actionable directions to help the owner. Focus on: 1) What to promote/restock, 2) Customer actions, 3) Inventory alerts, 4) Revenue opportunities. Format as JSON array: [{"title":"short label","action":"what owner should do","priority":"high|medium|low"}]. Example: [{"title":"Restock Alert","action":"Product X is top seller - consider restocking soon","priority":"high"}]. Return ONLY valid JSON array.

Stats: ${JSON.stringify(stats)}
Best sellers: ${JSON.stringify(bestSellers)}
Top customers: ${JSON.stringify(topCustomers)}
Product stats (low/out of stock): ${JSON.stringify({ lowStock: productStats.lowStockProducts, outOfStock: productStats.outOfStockProducts })}
Recent orders: ${JSON.stringify(recentOrders.slice(0, 3))}`;

    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You output only valid JSON arrays. Be practical and actionable for store owners.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 500,
        temperature: 0.5,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 12000,
      },
    );

    const content =
      response.data?.choices?.[0]?.message?.content?.trim() || '[]';
    let parsed: Array<{
      title?: string;
      action?: string;
      priority?: string;
    }> = [];
    try {
      const cleaned = content
        .replace(/```json?\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = [
        {
          title: 'Tip',
          action: content || 'Review your dashboard for insights',
          priority: 'medium',
        },
      ];
    }

    const directions = (Array.isArray(parsed) ? parsed : [])
      .slice(0, 5)
      .map((d) => ({
        title: d.title || 'Action',
        action: d.action || 'Check your store',
        priority: d.priority || 'medium',
      }));

    return {
      directions: directions.length
        ? directions
        : [
            {
              title: 'Stay active',
              action:
                'Monitor your dashboard and respond to new orders promptly',
              priority: 'medium',
            },
          ],
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('AI sales direction failed, using DB fallback:', errMsg);
    try {
      const dashboardData = await getDashboardData(companyId);
      const productStats = await getProductStats(companyId);
      const top = dashboardData.bestSellers?.[0];
      return {
        directions: [
          ...(productStats.lowStockProducts > 0 || productStats.outOfStockProducts > 0
            ? [
                {
                  title: 'Inventory Alert',
                  action: `${productStats.lowStockProducts} low-stock and ${productStats.outOfStockProducts} out-of-stock products need restocking.`,
                  priority: 'high',
                },
              ]
            : []),
          ...(top
            ? [
                {
                  title: 'Promote Best Seller',
                  action: `Feature "${top.name}" (${top.sales} sold) in banners and flash sales to boost conversions.`,
                  priority: 'high',
                },
              ]
            : []),
          {
            title: 'Order Follow-up',
            action: `You have ${dashboardData.overviewMetrics.totalSales} total orders and ${dashboardData.overviewMetrics.totalStoreViews} customers—process pending orders quickly.`,
            priority: 'medium',
          },
        ],
        generatedAt: new Date().toISOString(),
      };
    } catch {
      return {
        directions: [
          {
            title: 'AI unavailable',
            action: `Sales direction unavailable. ${errMsg}`,
            priority: 'low',
          },
        ],
        generatedAt: new Date().toISOString(),
      };
    }
  }
}

export async function suggestAiDescription(
  _companyId: string,
  body: { context?: string; type?: string; title?: string; lang?: string },
): Promise<{ suggestion: string; generatedAt: string }> {
  const groqApiKey =
    process.env.GROQ_API_KEY ||
    process.env.AIDAILYREPORT ||
    process.env.AISALE ||
    process.env.AINESSAGE ||
    '';
  if (!groqApiKey) {
    return {
      suggestion: '',
      generatedAt: new Date().toISOString(),
    };
  }

  const { context = '', type = 'general', title = '', lang = 'en' } = body;

  const typePrompts: Record<string, string> = {
    product:
      'Generate a concise, compelling product description for an e-commerce listing. Include key features, benefits, and call-to-action. Keep it under 200 words.',
    promocode:
      'Generate a short, clear description for a promo/discount code. Explain what the offer is and who it applies to. Keep it under 100 words.',
    package:
      'Generate a professional package/plan description for a subscription or service tier. Highlight features and value. Keep it under 150 words.',
    general:
      'Generate a clear, professional description based on the context. Keep it concise and under 150 words.',
  };
  const typePrompt = typePrompts[type] || typePrompts.general;

  const langInstructions: Record<string, string> = {
    en: 'Write the description in English.',
    bn: 'Write the description in Bengali (Bangla script). Use proper Bengali/Bangla script (বাংলা লিপি).',
    'bn-Latn':
      'Write the description in Minglish (Bengali/Bangla written in English/Latin letters, e.g. "ami bhat khabo" instead of "আমি ভাত খাবো").',
  };
  const langInstruction = langInstructions[lang] || langInstructions.en;

  const prompt = `You are an e-commerce copywriter. ${typePrompt} ${langInstruction}

${title ? `Title/Name: ${title}` : ''}
${context ? `Context: ${context}` : ''}

Return ONLY the description text, no quotes or extra formatting.`;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You generate concise, professional descriptions for e-commerce. Return only the description text.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 400,
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      },
    );

    const suggestion =
      response.data?.choices?.[0]?.message?.content?.trim() || '';

    return {
      suggestion,
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('AI description suggestion failed:', errMsg);
    return {
      suggestion: '',
      generatedAt: new Date().toISOString(),
    };
  }
}

export async function suggestFullProductContent(
  _companyId: string,
  body: { title?: string },
): Promise<{
  en: {
    summary: string;
    blocks: Array<{ type: string; content: string | string[] }>;
  };
  bn: {
    summary: string;
    blocks: Array<{ type: string; content: string | string[] }>;
  };
  generatedAt: string;
}> {
  const groqApiKey =
    process.env.GROQ_API_KEY ||
    process.env.AIDAILYREPORT ||
    process.env.AISALE ||
    process.env.AINESSAGE ||
    '';
  const { title = '' } = body;

  const emptyResult = {
    en: { summary: '', blocks: [] },
    bn: { summary: '', blocks: [] },
    generatedAt: new Date().toISOString(),
  };

  if (!groqApiKey || !title?.trim()) {
    return emptyResult;
  }

  const prompt = `You are an e-commerce copywriter. Generate complete bilingual product content for a product named "${title}".

Return ONLY a valid JSON object (no markdown, no explanation) with EXACTLY this structure:
{
  "en": {
    "summary": "short product summary in English, under 200 words",
    "heading": "catchy product heading in English",
    "subheading": "supporting subheading in English",
    "paragraph": "descriptive paragraph about the product in English",
    "bullets": ["feature 1", "feature 2", "feature 3", "feature 4"],
    "highlight": "one key selling point highlight in English"
  },
  "bn": {
    "summary": "same content as summary but written in Bengali (বাংলা লিপি)",
    "heading": "same as heading but in Bengali",
    "subheading": "same as subheading but in Bengali",
    "paragraph": "same as paragraph but in Bengali",
    "bullets": ["feature 1 in Bengali", "feature 2 in Bengali", "feature 3 in Bengali", "feature 4 in Bengali"],
    "highlight": "same as highlight but in Bengali"
  }
}

Return ONLY the JSON object, nothing else.`;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You output only valid JSON objects matching the exact requested structure. No markdown, no code fences, no explanation.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 2000,
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      },
    );

    const content =
      response.data?.choices?.[0]?.message?.content?.trim() || '{}';
    const cleaned = content
      .replace(/```json?\s*/g, '')
      .replace(/```\s*/g, '')
      .trim();

    let parsed: any = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse AI JSON:', cleaned);
      return emptyResult;
    }

    const buildBlocks = (langObj: any) => [
      { type: 'heading', content: langObj?.heading || '' },
      { type: 'subheading', content: langObj?.subheading || '' },
      { type: 'paragraph', content: langObj?.paragraph || '' },
      {
        type: 'bullet',
        content: Array.isArray(langObj?.bullets) ? langObj.bullets : [''],
      },
      { type: 'highlight', content: langObj?.highlight || '' },
    ];

    return {
      en: {
        summary: parsed?.en?.summary || '',
        blocks: buildBlocks(parsed?.en),
      },
      bn: {
        summary: parsed?.bn?.summary || '',
        blocks: buildBlocks(parsed?.bn),
      },
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('Full product content generation failed:', errMsg);
    return emptyResult;
  }
}

export async function translateReport(
  _companyId: string,
  body: { text?: string; targetLang?: string },
): Promise<{ translatedText: string; generatedAt: string }> {
  const groqApiKey =
    process.env.GROQ_API_KEY ||
    process.env.AIDAILYREPORT ||
    process.env.AISALE ||
    process.env.AINESSAGE ||
    '';
  const { text = '', targetLang = 'en' } = body;

  if (!text?.trim()) {
    return { translatedText: text, generatedAt: new Date().toISOString() };
  }

  if (!groqApiKey) {
    return {
      translatedText: text,
      generatedAt: new Date().toISOString(),
    };
  }

  const langInstructions: Record<string, string> = {
    bn: 'Translate the following English text to Bengali (Bangla script). Return ONLY the translated text, no explanation.',
    'bn-Latn':
      'Translate the following text to Minglish (Bengali written in Latin/English letters). Return ONLY the translated text, no explanation.',
    minglish:
      'Translate the following text to Minglish (Bengali written in Latin/English letters). Return ONLY the translated text, no explanation.',
    en: 'Translate the following text to English. Return ONLY the translated text, no explanation.',
  };
  const instruction = langInstructions[targetLang] || langInstructions.en;

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'You are a translator. Return only the translated text, nothing else.',
          },
          { role: 'user', content: `${instruction}\n\n${text}` },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      },
    );

    const translatedText =
      response.data?.choices?.[0]?.message?.content?.trim() || text;

    return {
      translatedText,
      generatedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    const errMsg =
      error?.response?.data?.error?.message ||
      error?.message ||
      'Unknown error';
    console.error('Report translation failed:', errMsg);
    return {
      translatedText: text,
      generatedAt: new Date().toISOString(),
    };
  }
}
