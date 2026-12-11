import { IsNull } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import { Invoice, InvoiceStatus } from '@/server/entities';

export async function getEarningsOverview() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const yearStart = new Date(currentYear, 0, 1);

  const invoiceRepo = await getRepo(Invoice);
  const allInvoices = await invoiceRepo.find({
    where: { deletedAt: IsNull() },
    relations: ['customer'],
  });

  const yearInvoices = allInvoices.filter((inv) => inv.createdAt >= yearStart);
  const totalEarningsYTD = yearInvoices
    .filter((inv) => inv.status === InvoiceStatus.PAID)
    .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);

  const allPayments = allInvoices.map((inv) => ({
    amount: Number(inv.totalAmount || 0),
    paidAmount: Number(inv.paidAmount || 0),
    status: inv.status,
    createdAt: inv.createdAt,
    updatedAt: inv.updatedAt,
    customerId: inv.customerId,
    amountType: inv.amountType,
  }));

  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentPayments = allPayments.filter(
    (p) => p.createdAt >= thirtyDaysAgo || p.updatedAt >= thirtyDaysAgo,
  );
  const totalRecentRevenue = recentPayments
    .filter((p) => p.status === InvoiceStatus.PAID)
    .reduce((sum, p) => sum + (p.paidAmount || 0), 0);
  const avgDailyRevenue = totalRecentRevenue / 30;

  const paidAmount = allPayments
    .filter((p) => p.status === InvoiceStatus.PAID)
    .reduce((sum, p) => sum + (p.paidAmount || 0), 0);
  const pendingAmount = allPayments
    .filter((p) => p.status === InvoiceStatus.PENDING)
    .reduce((sum, p) => sum + (p.amount - p.paidAmount || 0), 0);
  const totalAmount = allPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const paidPercentage = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;
  const pendingPercentage =
    totalAmount > 0 ? (pendingAmount / totalAmount) * 100 : 0;

  const activeMarkets = new Set(
    allInvoices
      .filter((inv) => inv.status === InvoiceStatus.PAID)
      .map((inv) => inv.customerId),
  ).size;

  const monthlyEarnings: { month: string; totalPNL: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const monthEnd = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth() + 1,
      0,
      23,
      59,
      59,
    );

    const monthTotal = allInvoices
      .filter(
        (inv) =>
          inv.createdAt >= monthStart &&
          inv.createdAt <= monthEnd &&
          inv.status === InvoiceStatus.PAID,
      )
      .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);

    monthlyEarnings.push({
      month: `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}-01`,
      totalPNL: monthTotal,
    });
  }

  const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const clearedPayouts = allInvoices
    .filter(
      (inv) =>
        inv.status === InvoiceStatus.PAID && inv.updatedAt >= last7Days,
    )
    .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);

  const scheduledPending = allInvoices
    .filter((inv) => inv.status === InvoiceStatus.PENDING)
    .reduce((sum, inv) => sum + Number(inv.dueAmount || 0), 0);

  const disputedOnHold = allInvoices
    .filter(
      (inv) =>
        inv.status === InvoiceStatus.FAILED ||
        inv.status === InvoiceStatus.CANCELLED,
    )
    .reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);

  const channelBreakdown: Record<string, number> = {};
  allInvoices.forEach((inv) => {
    if (inv.status === InvoiceStatus.PAID) {
      const channel = inv.amountType || 'Other';
      channelBreakdown[channel] =
        (channelBreakdown[channel] || 0) + Number(inv.paidAmount || 0);
    }
  });

  const lastMonthTotal = monthlyEarnings[monthlyEarnings.length - 1]?.totalPNL || 0;
  const previousMonthTotal =
    monthlyEarnings[monthlyEarnings.length - 2]?.totalPNL || 0;
  const earningsDelta =
    previousMonthTotal > 0
      ? ((lastMonthTotal - previousMonthTotal) / previousMonthTotal) * 100
      : 0;

  const avgDailyDelta =
    recentPayments.length > 0 && totalRecentRevenue > 0
      ? ((avgDailyRevenue - totalRecentRevenue / 60) / (totalRecentRevenue / 60)) *
        100
      : 0;

  return {
    kpis: {
      totalEarningsYTD,
      avgDailyRevenue,
      paidPercentage,
      pendingPercentage,
      activeMarkets,
      earningsDelta,
      avgDailyDelta,
    },
    chartData: monthlyEarnings,
    payoutStatus: {
      clearedPayouts,
      scheduledPending,
      disputedOnHold,
    },
    channelBreakdown: Object.entries(channelBreakdown).map(([name, amount]) => ({
      name,
      amount,
    })),
  };
}
