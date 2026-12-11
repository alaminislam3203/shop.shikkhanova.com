import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useGetHelpQuery, useGetHelpStatsQuery } from "@/admin/features/help/helpApiSlice";
import TicketListView from "@/admin/pages/help/components/TicketListView";

// Tab ids and status filter align with help API: pending, in_progress, resolved, active
const TAB_TO_STATUS = {
  active: ["pending", "in_progress"],
  pending: ["pending"],
  in_progress: ["in_progress"],
  resolved: ["resolved"],
};

function HelpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);
  const companyId = authUser?.companyId;
  const { data: apiTickets = [], isLoading } = useGetHelpQuery({ companyId });
  const { data: stats, isLoading: statsLoading } = useGetHelpStatsQuery({ companyId }, { skip: !companyId });

  const [activeTab, setActiveTab] = useState("active");

  // Map API tickets and filter by active tab
  const filteredTickets = useMemo(() => {
    const mapped = (apiTickets || []).map((t) => ({
      ...t,
      subject: t.issue,
      priority: t.priority ?? "medium",
      status: t.status ?? "pending",
    }));
    const statuses = TAB_TO_STATUS[activeTab];
    if (!statuses) return mapped;
    return mapped.filter((t) => statuses.includes(t.status));
  }, [apiTickets, activeTab]);

  const setActiveView = (view) => {
    if (view === "detail") return; // handled by setSelectedTicketId + navigate
    if (view === "create") navigate("/help/create");
    if (view === "list") navigate("/help");
  };

  const setSelectedTicketId = (id) => {
    if (id) navigate(`/help/${id}`);
  };

  const tabCounts = useMemo(
    () =>
      stats
        ? [
            { id: "active", label: t("help.allActive", "All Active"), count: stats.active ?? 0 },
            { id: "pending", label: t("common.pending", "Pending"), count: stats.pending ?? 0 },
            { id: "in_progress", label: t("help.inProgress", "In progress"), count: stats.in_progress ?? 0 },
            { id: "resolved", label: t("notifications.resolved", "Resolved"), count: stats.resolved ?? 0 },
          ]
        : [],
    [stats, t]
  );

  if (isLoading) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1a1f26] border border-gray-100 dark:border-gray-800 p-8 flex items-center justify-center min-h-[320px]">
        <div className="animate-pulse text-gray-500 dark:text-gray-400">{t("help.loadingTickets", "Loading tickets…")}</div>
      </div>
    );
  }

  return (
    <TicketListView
      setActiveView={setActiveView}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      filteredTickets={filteredTickets}
      setSelectedTicketId={setSelectedTicketId}
      stats={stats}
      tabCounts={tabCounts}
      statsLoading={statsLoading}
    />
  );
}
export default HelpPage;
