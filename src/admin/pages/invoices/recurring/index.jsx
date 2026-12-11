import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import {
  useGetSaleInvoicesQuery,
  useDeleteSaleInvoiceMutation,
} from "@/admin/features/invoice/saleInvoiceApiSlice";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/admin/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/admin/components/ui/dialog";
import {
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Eye,
  Download,
  Filter,
  Calendar,
  MoreVertical,
  Trash2,
  RefreshCw,
  MoreHorizontal,
  TrendingUp,
  Search,
} from "lucide-react";
import {
  format,
  startOfMonth,
  subMonths,
  endOfMonth,
  isWithinInterval,
} from "date-fns";
import { motion } from "framer-motion";
import { Button } from "@/admin/components/ui/button";
import ReusableTable from "@/admin/components/table/reusable-table";

const RecurringInvoicesPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);

  // State
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);

  const { data: apiInvoices = [], isLoading } = useGetSaleInvoicesQuery(
    { companyId: authUser?.companyId },
    { skip: !authUser?.companyId },
  );
  const [deleteSaleInvoice, { isLoading: isDeleting }] =
    useDeleteSaleInvoiceMutation();

  const recurringInvoices = useMemo(() => {
    const list = Array.isArray(apiInvoices) ? apiInvoices : [];
    return list
      .filter((inv) => Boolean(inv.isRecurring))
      .map((inv) => {
        const total = Number(inv.totalAmount) || 0;
        const statusLower = String(inv.status || "draft").toLowerCase();
        const isPaid = statusLower === "paid";
        return {
          id: inv.id,
          invoiceNumber: inv.invoiceNumber || inv.id,
          customer:
            inv.customer?.name ||
            inv.customer?.email ||
            "Unknown Customer",
          createdAt: inv.createdAt,
          cycle: inv.recurringInterval || "Monthly",
          issueDate: inv.invoiceDate || inv.createdAt,
          dueDate: inv.dueDate || null,
          paid: isPaid ? total : 0,
          due: isPaid ? 0 : total,
          totalAmount: total,
          status:
            statusLower.charAt(0).toUpperCase() + statusLower.slice(1),
        };
      });
  }, [apiInvoices]);

  // Calculate Stats with Trends
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const thisMonthInvoices = recurringInvoices.filter(
      (inv) => inv.createdAt && new Date(inv.createdAt) >= currentMonthStart,
    );

    const lastMonthInvoices = recurringInvoices.filter(
      (inv) =>
        inv.createdAt &&
        isWithinInterval(new Date(inv.createdAt), {
          start: lastMonthStart,
          end: lastMonthEnd,
        }),
    );

    const calculateTrend = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    // 1. Total Recurring Invoices
    const total = recurringInvoices.length;
    const totalTrend = calculateTrend(
      thisMonthInvoices.length,
      lastMonthInvoices.length,
    );

    // 2. Total Revenue (Paid Amount)
    const totalPaid = recurringInvoices.reduce(
      (sum, inv) => sum + (Number(inv.paid) || 0),
      0,
    );
    const thisMonthPaid = thisMonthInvoices.reduce(
      (sum, inv) => sum + (Number(inv.paid) || 0),
      0,
    );
    const lastMonthPaid = lastMonthInvoices.reduce(
      (sum, inv) => sum + (Number(inv.paid) || 0),
      0,
    );
    const paidTrend = calculateTrend(thisMonthPaid, lastMonthPaid);

    // 3. Expired/Cancelled Invoices
    const expiredCount = recurringInvoices.filter((inv) =>
      ["cancelled", "expired"].includes(inv.status.toLowerCase()),
    ).length;
    const thisMonthExpired = thisMonthInvoices.filter((inv) =>
      ["cancelled", "expired"].includes(inv.status.toLowerCase()),
    ).length;
    const lastMonthExpired = lastMonthInvoices.filter((inv) =>
      ["cancelled", "expired"].includes(inv.status.toLowerCase()),
    ).length;
    const expiredTrend = calculateTrend(thisMonthExpired, lastMonthExpired);

    // 4. Pending/Unpaid Invoices
    const pendingCount = recurringInvoices.filter((inv) =>
      ["unpaid", "pending", "overdue", "draft", "sent"].includes(
        inv.status.toLowerCase(),
      ),
    ).length;
    const thisMonthPending = thisMonthInvoices.filter((inv) =>
      ["unpaid", "pending", "overdue"].includes(inv.status.toLowerCase()),
    ).length;
    const lastMonthPending = lastMonthInvoices.filter((inv) =>
      ["unpaid", "pending", "overdue"].includes(inv.status.toLowerCase()),
    ).length;
    const pendingTrend = calculateTrend(thisMonthPending, lastMonthPending);

    return [
      {
        label: t("recurringInvoices.totalRecurring", "Total Recurring Invoices"),
        value: total,
        trend: `${totalTrend > 0 ? "+" : ""}${totalTrend.toFixed(1)}%`,
        trendDir: totalTrend >= 0 ? "up" : "down",
        icon: RefreshCw,
        color: "text-blue-600",
        bg: "bg-blue-50 dark:bg-blue-900/20",
        wave: "text-blue-500",
      },
      {
        label: t("recurringInvoices.totalRevenue", "Total Revenue"),
        value: new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "BDT",
          minimumFractionDigits: 0,
        }).format(totalPaid),
        trend: `${paidTrend > 0 ? "+" : ""}${paidTrend.toFixed(1)}%`,
        trendDir: paidTrend >= 0 ? "up" : "down",
        icon: TrendingUp,
        color: "text-emerald-600",
        bg: "bg-emerald-50 dark:bg-emerald-900/20",
        wave: "text-emerald-500",
      },
      {
        label: t("recurringInvoices.pendingInvoices", "Pending Invoices"),
        value: pendingCount,
        trend: `${pendingTrend > 0 ? "+" : ""}${pendingTrend.toFixed(1)}%`,
        trendDir: pendingTrend >= 0 ? "up" : "down",
        icon: Clock,
        color: "text-orange-600",
        bg: "bg-orange-50 dark:bg-orange-900/20",
        wave: "text-orange-500",
      },
      {
        label: t("recurringInvoices.expiredInvoices", "Expired Invoices"),
        value: expiredCount,
        trend: `${expiredTrend > 0 ? "+" : ""}${expiredTrend.toFixed(1)}%`,
        trendDir: expiredTrend >= 0 ? "up" : "down",
        icon: AlertCircle,
        color: "text-red-600",
        bg: "bg-red-50 dark:bg-red-900/20",
        wave: "text-red-500",
      },
    ];
  }, [recurringInvoices, t]);

  // Format Currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 2,
    }).format(amount || 0);
  };

  // Status Tabs
  const tabs = [
    { key: "All", label: t("common.all", "All") },
    { key: "Paid", label: t("orders.paid", "Paid") },
    { key: "Draft", label: t("invoices.draft", "Draft") },
    { key: "Sent", label: t("invoices.sent", "Sent") },
    { key: "Overdue", label: t("invoices.overdue", "Overdue") },
    { key: "Cancelled", label: t("common.cancelled", "Cancelled") },
  ];

  // Filter Data
  const filteredData = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return recurringInvoices.filter((inv) => {
      const statusOk =
        statusFilter === "All" ||
        inv.status.toLowerCase() === statusFilter.toLowerCase();
      if (!statusOk) return false;
      if (!term) return true;
      return (
        String(inv.invoiceNumber || inv.id || "")
          .toLowerCase()
          .includes(term) ||
        String(inv.customer || "")
          .toLowerCase()
          .includes(term)
      );
    });
  }, [recurringInvoices, statusFilter, searchTerm]);

  // Map Data for Table
  const tableData = useMemo(() => {
    return filteredData.map((invoice) => ({
      id: (
        <span className="font-bold text-gray-900 dark:text-gray-100">
          #{invoice.invoiceNumber || invoice.id}
        </span>
      ),
      customer: (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
            {invoice.customer
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </div>
          <span className="font-medium text-gray-900 dark:text-gray-100">
            {invoice.customer}
          </span>
        </div>
      ),
      created: invoice.createdAt
        ? format(new Date(invoice.createdAt), "d MMM yyyy")
        : "-",
      cycle: (
        <span className="font-medium text-gray-700 dark:text-gray-300">
          {invoice.cycle}
        </span>
      ),
      issueDate: invoice.issueDate
        ? format(new Date(invoice.issueDate), "d MMM yyyy")
        : "-",
      dueDate: invoice.dueDate
        ? format(new Date(invoice.dueDate), "d MMM yyyy")
        : "-",
      paid: (
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          {formatCurrency(invoice.paid)}
        </span>
      ),
      due: (
        <span className="font-bold text-red-500 dark:text-red-400">
          {formatCurrency(invoice.due)}
        </span>
      ),
      status: (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 w-fit ${
            invoice.status.toLowerCase() === "paid"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800"
              : invoice.status.toLowerCase() === "unpaid"
                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800"
                : invoice.status.toLowerCase() === "overdue"
                  ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800"
                  : "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              invoice.status.toLowerCase() === "paid"
                ? "bg-emerald-500"
                : invoice.status.toLowerCase() === "unpaid"
                  ? "bg-amber-500"
                  : invoice.status.toLowerCase() === "overdue"
                    ? "bg-red-500"
                    : "bg-gray-500"
            }`}
          ></span>
          {invoice.status}
        </span>
      ),
      actions: (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">{t("common.openMenu", "Open menu")}</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t("common.actions", "Actions")}</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigate(`/invoices/${invoice.id}`)}
              className="cursor-pointer"
            >
              <Eye className="mr-2 h-4 w-4" />
              {t("common.viewDetails", "View Details")}
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer">
              <Download className="mr-2 h-4 w-4" />
              {t("invoices.downloadPdf", "Download PDF")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 cursor-pointer"
              onClick={() => {
                setInvoiceToDelete(invoice);
                setDeleteModalOpen(true);
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t("common.delete", "Delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }));
  }, [filteredData, navigate, t]);

  const headers = [
    { header: t("orders.id", "ID"), field: "id", sortable: true },
    { header: t("orders.customer", "CUSTOMER"), field: "customer", sortable: true },
    { header: t("invoices.createdOn", "CREATED ON"), field: "created", sortable: true },
    { header: t("recurringInvoices.cycle", "CYCLE"), field: "cycle" },
    { header: t("invoices.issueDate", "ISSUE DATE"), field: "issueDate" },
    { header: t("invoices.dueDate", "DUE DATE"), field: "dueDate" },
    { header: t("orders.paid", "PAID"), field: "paid", sortable: true },
    { header: t("invoices.dueAmount", "DUE AMOUNT"), field: "due", sortable: true },
    { header: t("common.status", "STATUS"), field: "status", sortable: true },
    { header: t("common.actions", "ACTIONS"), field: "actions", sortable: false },
  ];

  return (
    <div className="p-6 lg:p-10 bg-[#f8f9fa] dark:bg-[#0b0f14] min-h-screen font-sans space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-6 mb-2">
        <div className="w-full">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 grid place-items-center">
              <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
                  {t("nav.recurringInvoices", "Recurring Invoices")}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 max-w-2xl">
                  {t("recurringInvoices.subtitle", "Automate your billing cycles and manage subscription-based payments efficiently.")}
                </p>
              </div>

              <div className="w-full sm:w-auto sm:min-w-[320px] max-w-xl">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none" />
                  <input
                    type="text"
                    placeholder={t("recurringInvoices.searchPlaceholder", "Search recurring invoices...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-11 pl-11 pr-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm font-medium shadow-sm hover:shadow-md text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.4 }}
            className="bg-white dark:bg-[#1a1f26] rounded-[24px] p-6 shadow-sm border border-gray-100 dark:border-gray-800 relative overflow-hidden group hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
          >
            <div className="flex items-center gap-4 mb-4">
              <div
                className={`p-3 rounded-xl ${stat.bg} ${stat.color} transition-transform group-hover:scale-110 duration-300`}
              >
                <stat.icon className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                {stat.label}
              </p>
            </div>

            <div className="relative z-10">
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">
                {stat.value}
              </h3>

              <div className="flex items-center gap-2">
                <span
                  className={`
                  inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md
                  ${
                    stat.trendDir === "up"
                      ? "bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400"
                      : "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
                  }
                `}
                >
                  {stat.trendDir === "up" ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  {stat.trend}
                </span>
                <span className="text-xs text-gray-400 font-medium">
                  {t("creditNotes.vsLastMonth", "vs last month")}
                </span>
              </div>
            </div>

            {/* Wave Graphic */}
            <div
              className={`absolute bottom-0 right-0 w-24 h-16 opacity-20 ${stat.wave}`}
            >
              <svg
                viewBox="0 0 100 60"
                fill="currentColor"
                preserveAspectRatio="none"
                className="w-full h-full"
              >
                <path d="M0 60 C 20 60, 20 20, 50 20 C 80 20, 80 50, 100 50 L 100 60 Z" />
              </svg>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Table Section */}
      <div className="bg-white dark:bg-[#1a1f26] rounded-[32px] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden p-6 space-y-6">
        {/* Tabs & Filters */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1 bg-gray-50 dark:bg-white/5 p-1 rounded-xl w-full md:w-auto overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  statusFilter === tab.key
                    ? "bg-white dark:bg-[#2c3036] text-[#7c3aed] shadow-sm"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-gray-200 dark:border-gray-700"
              >
                <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                <span className="text-sm">{t("invoices.thisWeek", "This Week")}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-gray-200 dark:border-gray-700"
              >
                <Filter className="w-4 h-4 mr-2 text-gray-500" />
                <span className="text-sm">{t("invoices.filter", "Filter")}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Reusable Table */}
        <ReusableTable
          data={tableData}
          headers={headers}
          isLoading={isLoading}
          searchable={false}
          py="py-4"
        />
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("recurringInvoices.deleteTitle", "Delete Recurring Invoice")}</DialogTitle>
            <DialogDescription>
              {t("invoices.deleteInvoiceConfirm", "Are you sure you want to delete invoice")}{" "}
              <span className="font-bold text-gray-900 dark:text-white">
                #{invoiceToDelete?.invoiceNumber || invoiceToDelete?.id}
              </span>
              ? {t("invoices.cannotBeUndone", "This action cannot be undone.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={async () => {
                if (!invoiceToDelete?.id) return;
                try {
                  await deleteSaleInvoice({
                    id: invoiceToDelete.id,
                    companyId: authUser?.companyId,
                  }).unwrap();
                  toast.success(t("recurringInvoices.deletedSuccess", "Recurring invoice deleted successfully"));
                  setDeleteModalOpen(false);
                  setInvoiceToDelete(null);
                } catch (err) {
                  toast.error(err?.data?.message || t("invoices.deleteFailed", "Failed to delete invoice"));
                }
              }}
            >
              {isDeleting ? t("common.deleting", "Deleting...") : t("invoices.deleteInvoice", "Delete Invoice")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RecurringInvoicesPage;
