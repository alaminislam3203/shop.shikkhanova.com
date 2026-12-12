import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { motion } from "framer-motion";
import { Truck, Box, ShoppingBag, Banknote } from "lucide-react";

const DEFAULT_BD_CITIES = [
  { id: 1, city: "Dhaka", cityBn: "ঢাকা", latitude: 23.8103, longitude: 90.4125 },
  { id: 2, city: "Chattogram", cityBn: "চট্টগ্রাম", latitude: 22.3569, longitude: 91.7832 },
  { id: 3, city: "Rajshahi", cityBn: "রাজশাহী", latitude: 24.3745, longitude: 88.6042 },
  { id: 4, city: "Khulna", cityBn: "খুলনা", latitude: 22.8456, longitude: 89.5403 },
  { id: 5, city: "Sylhet", cityBn: "সিলেট", latitude: 24.8949, longitude: 91.8687 },
  { id: 6, city: "Rangpur", cityBn: "রংপুর", latitude: 25.7439, longitude: 89.2752 },
  { id: 7, city: "Barishal", cityBn: "বরিশাল", latitude: 22.701, longitude: 90.3535 },
  { id: 8, city: "Mymensingh", cityBn: "ময়মনসিংহ", latitude: 24.7471, longitude: 90.4203 },
];

/**
 * LiveStatisticsMap Component
 * Displays an interactive Bangladesh coverage map & top performing cities from live order statistics.
 */
export default function LiveStatisticsMap({
  cityCoverage = [],
  countryStats = [],
  isLoading = false,
}) {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language?.startsWith("bn");
  const [mapKey, setMapKey] = useState(null);

  useEffect(() => {
    setMapKey(Date.now() + Math.random());
    return () => setMapKey(null);
  }, []);

  const coverageData = useMemo(() => {
    if (Array.isArray(cityCoverage) && cityCoverage.length > 0) {
      return cityCoverage;
    }
    return DEFAULT_BD_CITIES.map((base) => {
      const matched = Array.isArray(countryStats)
        ? countryStats.find(
            (c) =>
              String(c.country || "").toLowerCase() === base.city.toLowerCase(),
          )
        : null;
      const totalOrders = matched
        ? parseInt(String(matched.users || "0").replace(/[^0-9]/g, ""), 10) || 0
        : 0;
      return {
        ...base,
        totalOrders,
        deliveredOrders: 0,
        pendingOrders: totalOrders,
        totalRevenue: 0,
      };
    });
  }, [cityCoverage, countryStats]);

  const stats = useMemo(() => {
    const totalOrders = coverageData.reduce(
      (acc, curr) => acc + (curr.totalOrders || 0),
      0,
    );
    const totalDelivered = coverageData.reduce(
      (acc, curr) => acc + (curr.deliveredOrders || 0),
      0,
    );
    const totalPending = coverageData.reduce(
      (acc, curr) => acc + (curr.pendingOrders || 0),
      0,
    );
    const topCities = [...coverageData]
      .sort(
        (a, b) =>
          (b.totalOrders || 0) - (a.totalOrders || 0) ||
          (b.totalRevenue || 0) - (a.totalRevenue || 0),
      )
      .slice(0, 5);

    return { totalOrders, totalDelivered, totalPending, topCities };
  }, [coverageData]);

  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="bg-white dark:bg-[#1a1f26] rounded-[32px] p-6 lg:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-6"
    >
      {/* Map Area */}
      <div className="lg:col-span-2 relative min-h-[400px] h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-inner border border-gray-100 dark:border-gray-800 z-0">
        <h2 className="absolute top-4 left-4 lg:top-6 lg:left-6 text-xl font-bold z-[400] text-gray-900 bg-white/80 dark:bg-black/50 dark:text-white px-4 py-2 rounded-xl backdrop-blur-md shadow-sm border border-white/20">
          {t("statistics.liveStatistics") || (isBn ? "লাইভ পরিসংখ্যান" : "Live Statistics")}
        </h2>

        {/* Connection Status Indicator */}
        <div className="absolute bottom-4 left-4 z-[400] flex items-center gap-2 bg-white/90 dark:bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/20 shadow-sm">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
            {isBn ? "লাইভ ডাটা সংযুক্ত" : "System Online"}
          </span>
        </div>

        {!isLoading && mapKey && (
          <MapContainer
            key={mapKey}
            center={[23.8103, 90.4125]}
            zoom={7}
            scrollWheelZoom={false}
            className="h-full w-full z-0"
            style={{ background: "#F8F9FB" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />

            {coverageData
              .filter((location) => location.latitude && location.longitude)
              .map((location) => {
                const cityName = isBn && location.cityBn ? location.cityBn : location.city;
                const ordersCount = location.totalOrders || 0;
                return (
                  <CircleMarker
                    key={location.id}
                    center={[location.latitude, location.longitude]}
                    pathOptions={{
                      color: ordersCount > 0 ? "#8B5CF6" : "#94A3B8",
                      fillColor: ordersCount > 0 ? "#8B5CF6" : "#CBD5E1",
                      fillOpacity: ordersCount > 0 ? 0.65 : 0.4,
                    }}
                    radius={Math.log(ordersCount + 1) * 4 + 6}
                    eventHandlers={{
                      mouseover: (e) => e.target.openPopup(),
                      mouseout: (e) => e.target.closePopup(),
                    }}
                  >
                    <Popup className="custom-popup">
                      <div className="p-1 min-w-[160px]">
                        <h3 className="font-bold text-gray-900 text-sm mb-1.5">{cityName}</h3>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3" /> {isBn ? "মোট অর্ডার" : "Orders"}
                            </span>
                            <span className="font-semibold text-violet-600">{ordersCount}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <Truck className="w-3 h-3" /> {isBn ? "ডেলিভার্ড" : "Delivered"}
                            </span>
                            <span className="font-semibold text-emerald-600">{location.deliveredOrders || 0}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <Box className="w-3 h-3" /> {isBn ? "প্রসেসিং" : "Pending"}
                            </span>
                            <span className="font-semibold text-amber-600">{location.pendingOrders || 0}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <Banknote className="w-3 h-3" /> {isBn ? "বিক্রয়" : "Revenue"}
                            </span>
                            <span className="font-semibold text-gray-900">
                              ৳{Number(location.totalRevenue || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Popup>
                    <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                      <span className="font-bold">{cityName}</span>: {ordersCount}{" "}
                      {isBn ? "অর্ডার" : "Orders"}
                    </Tooltip>
                  </CircleMarker>
                );
              })}
          </MapContainer>
        )}
      </div>

      {/* Stats List Area */}
      <div className="flex flex-col h-full lg:pl-2">
        {/* Total Stats Header */}
        <div className="mb-6 pb-6 border-b border-gray-100 dark:border-gray-800">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-right"
          >
            <span className="block text-4xl font-black text-gray-900 dark:text-white tracking-tight">
              {formatNumber(stats.totalOrders)}
            </span>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center justify-end gap-2">
              <ShoppingBag className="w-4 h-4 text-violet-500" />
              {isBn ? "মোট অর্ডার" : "Total Orders"}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-right mt-4"
          >
            <span className="block text-2xl font-bold text-gray-700 dark:text-gray-300">
              {formatNumber(stats.totalDelivered)}
            </span>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide flex items-center justify-end gap-2">
              <Truck className="w-3 h-3 text-emerald-500" />
              {isBn ? "সফল ডেলিভারি" : "Total Deliveries"}
            </p>
          </motion.div>
        </div>

        {/* Top Cities List */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 pl-1">
            {isBn ? "শীর্ষ শহরসমূহ" : "Top Performing Cities"}
          </h3>
          <div className="space-y-3">
            {stats.topCities.map((city, index) => {
              const cityName = isBn && city.cityBn ? city.cityBn : city.city;
              return (
                <motion.div
                  key={city.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + index * 0.1 }}
                  className="group flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-transparent hover:border-violet-100 dark:hover:border-violet-900 hover:bg-violet-50 dark:hover:bg-violet-900/10 transition-all cursor-default"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs ${
                        index === 0
                          ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                          : index === 1
                            ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            : index === 2
                              ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                              : "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-violet-400 transition-colors">
                        {cityName}
                      </h4>
                      <p className="text-[10px] text-gray-500 flex items-center gap-1">
                        ৳{Number(city.totalRevenue || 0).toLocaleString()} {isBn ? "বিক্রয়" : "Sales"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">
                      {city.totalOrders || 0}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {isBn ? "অর্ডার" : "Orders"}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
          <p className="text-[10px] text-center text-gray-400">
            {isBn ? "অর্ডার ডাটা থেকে রিয়েল-টাইম আপডেট" : "Live data from real orders"}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
