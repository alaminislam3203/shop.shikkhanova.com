import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import {
  listDivisions,
  listDistrictsByDivision,
  listUpazilasByDistrict,
  listThanasByDistrict,
  listPostcodesByDistrict,
  listDhakaAreasForDistrict,
  findDistrictByName,
  EMPTY_BD_LOCATION,
} from "@/lib/bd-locations";

function SearchableSelect({
  label,
  value,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchText.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
        {label}
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full h-11 flex items-center justify-between gap-2 rounded-xl border px-3.5 text-sm text-left transition-all outline-none ${
          disabled
            ? "bg-gray-100 dark:bg-white/5 border-gray-200 dark:border-gray-800 text-gray-400 cursor-not-allowed"
            : open
              ? "bg-white dark:bg-[#1a1f26] border-indigo-500 ring-2 ring-indigo-500/20 text-gray-900 dark:text-white shadow-sm"
              : "bg-gray-50 dark:bg-black/20 hover:bg-white dark:hover:bg-black/30 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <MapPin
            className={`w-4 h-4 shrink-0 ${
              selectedOption ? "text-indigo-500" : "text-gray-400"
            }`}
          />
          <span
            className={`truncate ${
              selectedOption
                ? "font-medium text-gray-900 dark:text-white"
                : "text-gray-400"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180 text-indigo-500" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1a1f26] shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-black/20">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5 text-gray-400 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0f1318] pl-8 pr-7 py-1.5 text-xs text-gray-800 dark:text-gray-100 placeholder:text-gray-400 outline-none focus:border-indigo-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-52 overflow-y-auto py-1 divide-y divide-gray-50 dark:divide-gray-800/50">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-gray-400">
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 font-semibold"
                          : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.subLabel && (
                          <div className="text-[11px] text-gray-400 truncate">
                            {opt.subLabel}
                          </div>
                        )}
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function BdLocationSelector({
  districtValue = "",
  onDistrictChange,
  onLocationChange,
  showUpazila = true,
  showThana = true,
  showPostcode = true,
  showDhakaArea = true,
  className = "",
}) {
  const { i18n } = useTranslation();
  const isBn = i18n.language === "bn";
  const [loc, setLoc] = useState(EMPTY_BD_LOCATION);

  const divisions = useMemo(() => listDivisions(), []);

  useEffect(() => {
    if (!districtValue) return;
    if (
      loc.districtName &&
      loc.districtName.toLowerCase() === districtValue.trim().toLowerCase()
    ) {
      return;
    }
    const matched = findDistrictByName(districtValue);
    if (matched) {
      const div = divisions.find((d) => d.id === matched.division_id);
      const next = {
        ...EMPTY_BD_LOCATION,
        divisionId: matched.division_id,
        divisionName: div?.name || "",
        districtId: matched.id,
        districtName: matched.name,
      };
      setLoc(next);
      onLocationChange?.(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtValue, divisions]);

  const districts = useMemo(
    () => listDistrictsByDivision(loc.divisionId),
    [loc.divisionId],
  );
  const upazilas = useMemo(
    () => listUpazilasByDistrict(loc.districtId),
    [loc.districtId],
  );
  const postcodes = useMemo(
    () => listPostcodesByDistrict(loc.districtId, loc.upazilaName),
    [loc.districtId, loc.upazilaName],
  );
  const dhakaAreas = useMemo(
    () => listDhakaAreasForDistrict(loc.districtName),
    [loc.districtName],
  );
  const thanas = useMemo(
    () => listThanasByDistrict(loc.districtName),
    [loc.districtName],
  );

  const updateLoc = (next) => {
    setLoc(next);
    onLocationChange?.(next);
    if (next.districtName !== loc.districtName) {
      onDistrictChange?.(next.districtName);
    }
  };

  const handleDivisionChange = (divisionId) => {
    const div = divisions.find((d) => d.id === divisionId);
    updateLoc({
      ...EMPTY_BD_LOCATION,
      divisionId,
      divisionName: div?.name || "",
    });
  };

  const handleDistrictChange = (districtId) => {
    const dist = districts.find((d) => d.id === districtId);
    updateLoc({
      ...loc,
      districtId,
      districtName: dist?.name || "",
      upazilaId: "",
      upazilaName: "",
      thanaId: "",
      thanaName: "",
      postcode: "",
      dhakaArea: "",
    });
  };

  const handleUpazilaChange = (upazilaId) => {
    const upz = upazilas.find((u) => u.id === upazilaId);
    updateLoc({
      ...loc,
      upazilaId,
      upazilaName: upz?.name || "",
      postcode: "",
    });
  };

  const searchPlaceholder = isBn ? "লিখে খুঁজুন..." : "Type to search...";
  const emptyText = isBn ? "কোনো ফলাফল পাওয়া যায়নি" : "No results found";

  const divisionOptions = useMemo(
    () =>
      divisions.map((div) => ({
        value: div.id,
        label: isBn ? `${div.bn_name} (${div.name})` : div.name,
        searchText: `${div.name} ${div.bn_name}`,
      })),
    [divisions, isBn],
  );

  const districtOptions = useMemo(
    () =>
      districts.map((dist) => ({
        value: dist.id,
        label: isBn ? `${dist.bn_name} (${dist.name})` : dist.name,
        searchText: `${dist.name} ${dist.bn_name}`,
      })),
    [districts, isBn],
  );

  const upazilaOptions = useMemo(
    () =>
      upazilas.map((u) => ({
        value: u.id,
        label: isBn ? `${u.bn_name} (${u.name})` : u.name,
        searchText: `${u.name} ${u.bn_name}`,
      })),
    [upazilas, isBn],
  );

  const dhakaAreaOptions = useMemo(
    () =>
      dhakaAreas.map((area) => ({
        value: area.name,
        label: isBn ? `${area.bn_name} (${area.name})` : area.name,
        subLabel: area.city_corporation,
        searchText: `${area.name} ${area.bn_name} ${area.city_corporation}`,
      })),
    [dhakaAreas, isBn],
  );

  const postcodeOptions = useMemo(
    () =>
      postcodes.map((pc) => ({
        value: `${pc.postOffice} (${pc.postCode})`,
        label: `${pc.postOffice} - ${pc.postCode}`,
        subLabel: pc.upazila,
        searchText: `${pc.postOffice} ${pc.postCode} ${pc.upazila}`,
      })),
    [postcodes],
  );

  const thanaOptions = useMemo(
    () =>
      thanas.map((th) => ({
        value: th.id,
        label: isBn && th.nameBn ? `${th.nameBn} (${th.name})` : th.name,
        subLabel: th.type === "metropolitan" ? (isBn ? "মেট্রোপলিটন থানা" : "Metropolitan") : undefined,
        searchText: `${th.name} ${th.nameBn || ""} ${th.type}`,
      })),
    [thanas, isBn],
  );

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className}`}>
      <SearchableSelect
        label={isBn ? "বিভাগ" : "Division"}
        value={loc.divisionId}
        options={divisionOptions}
        placeholder={isBn ? "বিভাগ নির্বাচন করুন" : "Select Division"}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
        onChange={handleDivisionChange}
      />

      <SearchableSelect
        label={isBn ? "জেলা" : "District"}
        value={loc.districtId}
        options={districtOptions}
        placeholder={isBn ? "জেলা নির্বাচন করুন" : "Select District"}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
        disabled={!loc.divisionId}
        onChange={handleDistrictChange}
      />

      {showUpazila && (
        <SearchableSelect
          label={isBn ? "উপজেলা" : "Upazila"}
          value={loc.upazilaId}
          options={upazilaOptions}
          placeholder={isBn ? "উপজেলা নির্বাচন করুন" : "Select Upazila"}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          disabled={!loc.districtId}
          onChange={handleUpazilaChange}
        />
      )}

      {showThana && (
        <SearchableSelect
          label={isBn ? "পুলিশ স্টেশন / থানা" : "Police Station / Thana"}
          value={loc.thanaId || ""}
          options={thanaOptions}
          placeholder={isBn ? "থানা নির্বাচন করুন" : "Select Police Station"}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          disabled={!loc.districtId}
          onChange={(thanaId) => {
            const th = thanas.find((item) => item.id === thanaId);
            updateLoc({
              ...loc,
              thanaId,
              thanaName: th?.name || "",
            });
          }}
        />
      )}

      {showDhakaArea && dhakaAreas.length > 0 ? (
        <SearchableSelect
          label={isBn ? "ঢাকা এলাকা" : "Dhaka Area"}
          value={loc.dhakaArea}
          options={dhakaAreaOptions}
          placeholder={isBn ? "এলাকা নির্বাচন করুন" : "Select Area"}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          onChange={(val) => updateLoc({ ...loc, dhakaArea: val })}
        />
      ) : (
        showPostcode && (
          <SearchableSelect
            label={isBn ? "পোস্ট অফিস / কোড" : "Post Office / Code"}
            value={loc.postcode}
            options={postcodeOptions}
            placeholder={isBn ? "পোস্ট কোড নির্বাচন করুন" : "Select Postcode"}
            searchPlaceholder={searchPlaceholder}
            emptyText={emptyText}
            disabled={!loc.districtId}
            onChange={(val) => updateLoc({ ...loc, postcode: val })}
          />
        )
      )}
    </div>
  );
}
