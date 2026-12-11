import { IsNull, MoreThan } from 'typeorm';
import { getRepo } from '@/server/db/data-source';
import { Help, Invoice, InvoiceStatus, SupportStatus, User } from '@/server/entities';

export async function getOverview() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

  const invoiceRepo = await getRepo(Invoice);
  const userRepo = await getRepo(User);
  const helpRepo = await getRepo(Help);

  const currentYear = now.getFullYear();
  const yearStart = new Date(currentYear, 0, 1);

  const yearInvoices = await invoiceRepo.find({
    where: { deletedAt: IsNull(), createdAt: MoreThan(yearStart) },
  });

  const totalEarningsYTD = yearInvoices
    .filter((inv) => inv.status === InvoiceStatus.PAID)
    .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);

  const previousYearStart = new Date(currentYear - 1, 0, 1);
  const previousYearEnd = new Date(currentYear - 1, 11, 31, 23, 59, 59);
  const allInvoices = await invoiceRepo.find({ where: { deletedAt: IsNull() } });

  const previousYearEarnings = allInvoices
    .filter(
      (inv) =>
        inv.status === InvoiceStatus.PAID &&
        inv.createdAt >= previousYearStart &&
        inv.createdAt <= previousYearEnd,
    )
    .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);

  const earningsDelta =
    previousYearEarnings > 0
      ? ((totalEarningsYTD - previousYearEarnings) / previousYearEarnings) * 100
      : totalEarningsYTD > 0
        ? 100
        : 0;

  const activeCustomers = await userRepo.count({
    where: {
      deletedAt: IsNull(),
      createdAt: MoreThan(ninetyDaysAgo),
      successfulOrdersCount: MoreThan(0),
    },
  });

  const previousPeriodStart = new Date(
    ninetyDaysAgo.getTime() - 90 * 24 * 60 * 60 * 1000,
  );
  const previousActiveCustomers = await userRepo.count({
    where: {
      deletedAt: IsNull(),
      createdAt: MoreThan(previousPeriodStart),
      successfulOrdersCount: MoreThan(0),
    },
  });

  const customersDelta =
    previousActiveCustomers > 0
      ? ((activeCustomers - previousActiveCustomers) / previousActiveCustomers) *
        100
      : activeCustomers > 0
        ? 100
        : 0;

  const openTickets = await helpRepo.count({
    where: { deletedAt: IsNull(), status: SupportStatus.PENDING },
  });
  const ticketsDelta = openTickets > 0 ? 0 : 0;

  const newCustomersLast7Days = await userRepo.count({
    where: { deletedAt: IsNull(), createdAt: MoreThan(sevenDaysAgo) },
  });
  const totalCustomers = await userRepo.count({
    where: { deletedAt: IsNull() },
  });
  const customersWithOrders = await userRepo.count({
    where: { deletedAt: IsNull(), successfulOrdersCount: MoreThan(0) },
  });
  const returningCustomersPercentage =
    totalCustomers > 0 ? (customersWithOrders / totalCustomers) * 100 : 0;
  const atRiskCustomers = await userRepo.count({
    where: {
      deletedAt: IsNull(),
      createdAt: MoreThan(ninetyDaysAgo),
      successfulOrdersCount: 0,
    },
  });

  const newTicketsToday = await helpRepo.count({
    where: { deletedAt: IsNull(), createdAt: MoreThan(todayStart) },
  });
  const waitingForReply = openTickets;
  const averageResponseTime = '12 min';

  const totalInvoices = allInvoices.length;
  const paidInvoices = allInvoices.filter(
    (inv) => inv.status === InvoiceStatus.PAID,
  ).length;
  const pendingInvoices = allInvoices.filter(
    (inv) => inv.status === InvoiceStatus.PENDING,
  ).length;
  const cancelledInvoices = allInvoices.filter(
    (inv) => inv.status === InvoiceStatus.CANCELLED,
  ).length;
  const failedInvoices = allInvoices.filter(
    (inv) => inv.status === InvoiceStatus.FAILED,
  ).length;
  const newInvoicesLast7Days = allInvoices.filter(
    (inv) => inv.createdAt >= sevenDaysAgo,
  ).length;
  const totalPaidAmount = allInvoices
    .filter((inv) => inv.status === InvoiceStatus.PAID)
    .reduce((sum, inv) => sum + Number(inv.paidAmount || 0), 0);
  const totalPendingAmount = allInvoices
    .filter((inv) => inv.status === InvoiceStatus.PENDING)
    .reduce((sum, inv) => sum + Number(inv.dueAmount || 0), 0);

  return {
    kpis: {
      totalEarnings: totalEarningsYTD,
      totalEarningsDelta: earningsDelta,
      activeCustomers,
      activeCustomersDelta: customersDelta,
      openSupportTickets: openTickets,
      openSupportTicketsDelta: ticketsDelta,
    },
    customers: {
      newCustomersLast7Days,
      returningCustomersPercentage,
      atRiskCustomers,
    },
    support: {
      newTicketsToday,
      waitingForReply,
      averageResponseTime,
    },
    invoices: {
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      cancelledInvoices,
      failedInvoices,
      newInvoicesLast7Days,
      totalPaidAmount,
      totalPendingAmount,
      paidPercentage: totalInvoices > 0 ? (paidInvoices / totalInvoices) * 100 : 0,
    },
  };
}
