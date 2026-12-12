import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGetPoliceStationsQuery } from "@/admin/features/steadfast/steadfastApiSlice";
import {
  getAllDivisions,
  getAllDistricts,
  getThanasByDistrict,
} from "bangladesh-geo-data";
import {
  Building2,
  MapPin,
  Search,
  RefreshCw,
  ShieldCheck,
  Copy,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";

const PoliceStations = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === "bn";
  const { data, isLoading, isFetching, refetch } = useGetPoliceStationsQuery();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivisionId, setSelectedDivisionId] = useState("");
  const [selectedDistrictName, setSelectedDistrictName] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [expandedDistricts, setExpandedDistricts] = useState({});

  const divisions = useMemo(() => getAllDivisions(), []);
  const geoDistricts = useMemo(() => getAllDistricts(), []);

  // Build lookup maps from bangladesh-geo-data
  const divisionById = useMemo(() => {
    const map = new Map();
    for (const d of divisions) map.set(String(d.id), d);
    return map;
  }, [divisions]);

  const geoDistrictByName = useMemo(() => {
    const map = new Map();
    for (const d of geoDistricts) {
      map.set(d.name.toLowerCase(), d);
      if (d.nameBn) map.set(d.nameBn, d);
    }
    return map;
  }, [geoDistricts]);

  // Normalize API response (Steadfast returns array of districts with police_stations[])
  const normalizedDistricts = useMemo(() => {
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.police_stations)
          ? data.police_stations
          : [];

    if (rawList.length > 0 && typeof rawList[0] === "object") {
      return rawList.map((item, idx) => {
        const distName = String(item.name || item.district || "").trim();
        const matchedGeo =
          geoDistrictByName.get(distName.toLowerCase()) ||
          geoDistricts.find((g) =>
            distName.toLowerCase().includes(g.name.toLowerCase()),
          );
        const divInfo = matchedGeo
          ? divisionById.get(String(matchedGeo.divisionId))
          : null;

        const rawStations = Array.isArray(item.police_stations)
          ? item.police_stations
          : item.thana
            ? [{ name: item.thana, bn_name: item.bn_name, type: item.type }]
            : [];

        const stations = rawStations
          .map((st, sIdx) => {
            if (typeof st === "string") {
              return { id: `${idx}-${sIdx}`, name: st, bn_name: "", type: "rural" };
            }
            return {
              id: st.id || `${idx}-${sIdx}`,
              name: st.name || st.thana || st.police_station || st.title || "",
              bn_name: st.bn_name || st.nameBn || "",
              type: st.type || "rural",
            };
          })
          .filter((s) => s.name);

        return {
          id: item.id ?? idx + 1,
          name: distName || matchedGeo?.name || `District ${idx + 1}`,
          nameBn: matchedGeo?.nameBn || "",
          divisionId: matchedGeo ? String(matchedGeo.divisionId) : "",
          divisionName: divInfo?.name || "",
          divisionNameBn: divInfo?.nameBn || "",
          searchTags: item.search_tags || matchedGeo?.nameBn || "",
          stations,
        };
      });
    }

    // Full dynamic fallback from bangladesh-geo-data (64 districts + 639+ thanas)
    return geoDistricts.map((dist, idx) => {
      const divInfo = divisionById.get(String(dist.divisionId));
      const thanas = getThanasByDistrict(dist.id);
      return {
        id: Number(dist.id) || idx + 1,
        name: dist.name,
        nameBn: dist.nameBn,
        divisionId: String(dist.divisionId),
        divisionName: divInfo?.name || "",
        divisionNameBn: divInfo?.nameBn || "",
        searchTags: `${dist.name}, ${dist.nameBn}`,
        stations: thanas.map((th) => ({
          id: th.id,
          name: th.name,
          bn_name: th.nameBn,
          type: th.type,
        })),
      };
    });
  }, [data, geoDistricts, geoDistrictByName, divisionById]);

  const districtFilterOptions = useMemo(() => {
    return normalizedDistricts.filter((d) =>
      selectedDivisionId ? d.divisionId === selectedDivisionId : true,
    );
  }, [normalizedDistricts, selectedDivisionId]);

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedDistricts
      .filter((d) => {
        if (selectedDivisionId && d.divisionId !== selectedDivisionId) return false;
        if (selectedDistrictName && d.name !== selectedDistrictName) return false;
        return true;
      })
      .map((d) => {
        let stations = d.stations;
        if (selectedType !== "all") {
          stations = stations.filter((s) =>
            selectedType === "metropolitan"
              ? s.type === "metropolitan"
              : s.type !== "metropolitan",
          );
        }
        if (q) {
          const districtMatches =
            d.name.toLowerCase().includes(q) ||
            d.nameBn.toLowerCase().includes(q) ||
            d.searchTags.toLowerCase().includes(q);
          if (!districtMatches) {
            stations = stations.filter(
              (s) =>
                s.name.toLowerCase().includes(q) ||
                s.bn_name.toLowerCase().includes(q),
            );
          }
        }
        return { ...d, stations };
      })
      .filter((d) => {
        if (q || selectedType !== "all") {
          return d.stations.length > 0;
        }
        return true;
      });
  }, [
    normalizedDistricts,
    selectedDivisionId,
    selectedDistrictName,
    selectedType,
    searchQuery,
  ]);

  const totalStationsCount = useMemo(
    () =>
      normalizedDistricts.reduce((acc, d) => acc + d.stations.length, 0),
    [normalizedDistricts],
  );

  const filteredStationsCount = useMemo(
    () =>
      filteredDistricts.reduce((acc, d) => acc + d.stations.length, 0),
    [filteredDistricts],
  );

  const handleCopyStation = (stationName, districtName) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`${stationName}, ${districtName}`);
      toast.success(
        isBn
          ? `কপি হয়েছে: ${stationName}, ${districtName}`
          : `Copied: ${stationName}, ${districtName}`,
      );
    }
  };

  const toggleExpand = (id) => {
    setExpandedDistricts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cardClass =
    "bg-white dark:bg-[#1a1f26] rounded-[24px] border border-gray-100 dark:border-gray-800 p-6 shadow-sm";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-purple-500" />
            {t("steadfast.policeStationsTitle", "Police Stations")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t(
              "steadfast.policeStationsDesc",
              "Browse, filter and copy delivery police stations across all 64 districts",
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
          />
          {isBn ? "রিফ্রেশ করুন" : "Refresh"}
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#1a1f26] rounded-2xl border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-600 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isBn ? "মোট জেলা" : "Total Districts"}
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {normalizedDistricts.length}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-[#1a1f26] rounded-2xl border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isBn ? "মোট পুলিশ স্টেশন / থানা" : "Total Police Stations"}
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {totalStationsCount}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-[#1a1f26] rounded-2xl border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isBn ? "ফিল্টারকৃত থানা" : "Filtered Stations"}
            </p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {filteredStationsCount} ({filteredDistricts.length}{" "}
              {isBn ? "জেলা" : "districts"})
            </p>
          </div>
        </div>
      </div>

      {/* Dynamic Filters + Table */}
      <div className={cardClass}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBn
                  ? "জেলা বা থানার নাম লিখুন..."
                  : "Search district or police station..."
              }
              className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
            />
          </div>

          <select
            value={selectedDivisionId}
            onChange={(e) => {
              setSelectedDivisionId(e.target.value);
              setSelectedDistrictName("");
            }}
            className="h-10 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          >
            <option value="">
              {isBn ? "সব বিভাগ (All Divisions)" : "All Divisions"}
            </option>
            {divisions.map((div) => (
              <option key={div.id} value={String(div.id)}>
                {isBn ? `${div.nameBn} (${div.name})` : div.name}
              </option>
            ))}
          </select>

          <select
            value={selectedDistrictName}
            onChange={(e) => setSelectedDistrictName(e.target.value)}
            className="h-10 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          >
            <option value="">
              {isBn ? "সব জেলা (All Districts)" : "All Districts"}
            </option>
            {districtFilterOptions.map((d) => (
              <option key={d.id} value={d.name}>
                {isBn && d.nameBn ? `${d.nameBn} (${d.name})` : d.name}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="h-10 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          >
            <option value="all">{isBn ? "সব ধরন" : "All Types"}</option>
            <option value="metropolitan">
              {isBn ? "মেট্রোপলিটন থানা" : "Metropolitan"}
            </option>
            <option value="rural">
              {isBn ? "উপজেলা / গ্রামীণ থানা" : "Rural / Sub-District"}
            </option>
          </select>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
            {isBn ? "পুলিশ স্টেশন লোড হচ্ছে..." : "Loading police stations..."}
          </div>
        ) : filteredDistricts.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
            {isBn
              ? "কোনো পুলিশ স্টেশন পাওয়া যায়নি।"
              : "No police stations found matching your filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">
                    {isBn ? "জেলা" : "District"}
                  </th>
                  <th className="py-3 px-4">
                    {isBn ? "বিভাগ" : "Division"}
                  </th>
                  <th className="py-3 px-4">
                    {isBn ? "থানা সংখ্যা" : "Count"}
                  </th>
                  <th className="py-3 px-4">
                    {isBn
                      ? "পুলিশ স্টেশন / থানাসমূহ (ক্লিক করে কপি করুন)"
                      : "Police Stations (Click to Copy)"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60 text-sm">
                {filteredDistricts.map((dist, idx) => {
                  const isExpanded = !!expandedDistricts[dist.id];
                  const visibleStations = isExpanded
                    ? dist.stations
                    : dist.stations.slice(0, 10);
                  const hiddenCount = dist.stations.length - visibleStations.length;

                  return (
                    <tr
                      key={dist.id}
                      className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02] align-top"
                    >
                      <td className="py-3.5 px-4 text-gray-500 font-medium">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {isBn && dist.nameBn ? dist.nameBn : dist.name}
                        </div>
                        {dist.nameBn && (
                          <div className="text-xs text-gray-500">
                            {isBn ? dist.name : dist.nameBn}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-gray-600 dark:text-gray-300">
                        {isBn && dist.divisionNameBn
                          ? dist.divisionNameBn
                          : dist.divisionName || "-"}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300">
                          {dist.stations.length}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {visibleStations.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                handleCopyStation(st.name, dist.name)
                              }
                              title={
                                isBn ? "কপি করতে ক্লিক করুন" : "Click to copy"
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-purple-100 dark:hover:bg-purple-900/40 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
                            >
                              <span>
                                {isBn && st.bn_name
                                  ? `${st.bn_name} (${st.name})`
                                  : st.name}
                              </span>
                              <Copy className="w-3 h-3 opacity-40" />
                            </button>
                          ))}
                          {hiddenCount > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(dist.id)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-300 hover:bg-purple-100"
                            >
                              +{hiddenCount} {isBn ? "আরও" : "more"}
                            </button>
                          )}
                          {isExpanded && dist.stations.length > 10 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(dist.id)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                            >
                              {isBn ? "কম দেখান" : "Show less"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PoliceStations;
