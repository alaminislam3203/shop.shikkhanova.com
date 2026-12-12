"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiCheck, FiChevronDown, FiMapPin, FiSearch, FiX } from "react-icons/fi";
import {
  listDivisions,
  listAllDistricts,
  listDistrictsByDivision,
  listUpazilasByDistrict,
  listThanasByDistrict,
  listPostcodesByDistrict,
  listDhakaAreasForDistrict,
  findDistrictByName,
  type BdLocationValue,
  EMPTY_BD_LOCATION,
} from "@/lib/bd-locations";

interface SelectOption {
  value: string;
  label: string;
  subLabel?: string;
  searchText: string;
}

interface SearchableSelectProps {
  label: string;
  required?: boolean;
  value: string;
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function SearchableSelect({
  label,
  required,
  value,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
        {label}
        {required ? <span className="text-red-500 ml-0.5">*</span> : null}
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm text-left transition-all outline-none ${
          disabled
            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
            : open
              ? "bg-white border-black ring-2 ring-black/10 text-gray-900 shadow-sm"
              : "bg-gray-50/50 hover:bg-white border-gray-200 hover:border-gray-300 text-gray-900"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <FiMapPin
            className={`shrink-0 ${selectedOption ? "text-primary" : "text-gray-400"}`}
            size={15}
          />
          <span
            className={`truncate ${selectedOption ? "font-medium text-gray-900" : "text-gray-400"}`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <FiChevronDown
          size={16}
          className={`shrink-0 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180 text-gray-700" : ""
          }`}
        />
      </button>

      {/* Hidden input for native HTML required validation when needed */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          onChange={() => {}}
          required
          className="sr-only"
        />
      )}

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative flex items-center">
              <FiSearch
                size={14}
                className="absolute left-2.5 text-gray-400 pointer-events-none"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-gray-200 bg-white pl-8 pr-7 py-1.5 text-xs text-gray-800 placeholder:text-gray-400 outline-none focus:border-black"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 text-gray-400 hover:text-gray-600"
                >
                  <FiX size={13} />
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-52 overflow-y-auto py-1 divide-y divide-gray-50">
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
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-gray-700 hover:bg-gray-50"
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
                      {isSelected && <FiCheck size={14} className="shrink-0" />}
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

interface BdLocationSelectorProps {
  divisionValue?: string;
  districtValue?: string;
  upazilaValue?: string;
  thanaValue?: string;
  postcodeValue?: string;
  dhakaAreaValue?: string;
  onDistrictChange?: (districtName: string) => void;
  onLocationChange?: (location: BdLocationValue) => void;
  lang?: "en" | "bn";
  showUpazila?: boolean;
  showThana?: boolean;
  showPostcode?: boolean;
  showDhakaArea?: boolean;
  requiredDistrict?: boolean;
  className?: string;
}

export default function BdLocationSelector({
  divisionValue = "",
  districtValue = "",
  upazilaValue = "",
  thanaValue = "",
  postcodeValue = "",
  dhakaAreaValue = "",
  onDistrictChange,
  onLocationChange,
  lang = "bn",
  showUpazila = true,
  showThana = true,
  showPostcode = true,
  showDhakaArea = true,
  requiredDistrict = false,
  className = "",
}: BdLocationSelectorProps) {
  const [loc, setLoc] = useState<BdLocationValue>(EMPTY_BD_LOCATION);

  const divisions = useMemo(() => listDivisions(), []);

  useEffect(() => {
    if (!districtValue && !divisionValue) return;

    const matchedDistrict = districtValue
      ? findDistrictByName(districtValue)
      : undefined;

    const matchedDiv = matchedDistrict
      ? divisions.find((d) => d.id === matchedDistrict.division_id)
      : divisionValue
        ? divisions.find(
            (d) =>
              d.name.toLowerCase() === divisionValue.trim().toLowerCase() ||
              d.bn_name === divisionValue.trim(),
          )
        : undefined;

    if (!matchedDistrict && !matchedDiv) return;

    const districtId = matchedDistrict?.id || "";
    const districtUpazilas = districtId ? listUpazilasByDistrict(districtId) : [];
    const matchedUpazila = upazilaValue
      ? districtUpazilas.find(
          (u) =>
            u.name.toLowerCase() === upazilaValue.trim().toLowerCase() ||
            u.bn_name === upazilaValue.trim(),
        )
      : undefined;

    const matchedThana =
      matchedDistrict?.name && thanaValue
        ? listThanasByDistrict(matchedDistrict.name).find(
            (t) =>
              t.name.toLowerCase() === thanaValue.trim().toLowerCase() ||
              t.bn_name === thanaValue.trim() ||
              String(t.id) === thanaValue.trim(),
          )
        : undefined;

    const next: BdLocationValue = {
      divisionId: matchedDiv?.id || "",
      divisionName: matchedDiv?.name || "",
      districtId,
      districtName: matchedDistrict?.name || "",
      upazilaId: matchedUpazila?.id || "",
      upazilaName: matchedUpazila?.name || upazilaValue || "",
      thanaId: matchedThana ? String(matchedThana.id) : "",
      thanaName: matchedThana?.name || thanaValue || "",
      postcode: postcodeValue || "",
      dhakaArea: dhakaAreaValue || "",
    };

    setLoc((prev) => {
      if (
        prev.divisionId === next.divisionId &&
        prev.districtId === next.districtId &&
        prev.upazilaId === next.upazilaId &&
        prev.thanaId === next.thanaId &&
        prev.thanaName === next.thanaName &&
        prev.postcode === next.postcode &&
        prev.dhakaArea === next.dhakaArea
      ) {
        return prev;
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [divisionValue, districtValue, upazilaValue, thanaValue, postcodeValue, dhakaAreaValue, divisions]);

  const allDistricts = useMemo(() => listAllDistricts(), []);
  const districts = useMemo(
    () =>
      loc.divisionId
        ? listDistrictsByDivision(loc.divisionId)
        : allDistricts,
    [loc.divisionId, allDistricts],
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

  const updateLoc = (next: BdLocationValue) => {
    setLoc(next);
    onLocationChange?.(next);
    if (next.districtName !== loc.districtName) {
      onDistrictChange?.(next.districtName);
    }
  };

  const handleDivisionChange = (divisionId: string) => {
    const div = divisions.find((d) => d.id === divisionId);
    updateLoc({
      ...EMPTY_BD_LOCATION,
      divisionId,
      divisionName: div?.name || "",
    });
  };

  const handleDistrictChange = (districtId: string) => {
    const dist =
      districts.find((d) => d.id === districtId) ||
      allDistricts.find((d) => d.id === districtId);
    const div = dist
      ? divisions.find((d) => d.id === dist.division_id)
      : undefined;
    updateLoc({
      ...loc,
      divisionId: div?.id || loc.divisionId,
      divisionName: div?.name || loc.divisionName,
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

  const handleUpazilaChange = (upazilaId: string) => {
    const upz = upazilas.find((u) => u.id === upazilaId);
    updateLoc({
      ...loc,
      upazilaId,
      upazilaName: upz?.name || "",
      postcode: "",
    });
  };

  const isBn = lang === "bn";
  const searchPlaceholder = isBn ? "লিখে খুঁজুন..." : "Type to search...";
  const emptyText = isBn ? "কোনো ফলাফল পাওয়া যায়নি" : "No results found";

  const divisionOptions: SelectOption[] = useMemo(
    () =>
      divisions.map((div) => ({
        value: div.id,
        label: isBn ? `${div.bn_name} (${div.name})` : div.name,
        searchText: `${div.name} ${div.bn_name}`,
      })),
    [divisions, isBn],
  );

  const districtOptions: SelectOption[] = useMemo(
    () =>
      districts.map((dist) => ({
        value: dist.id,
        label: isBn ? `${dist.bn_name} (${dist.name})` : dist.name,
        searchText: `${dist.name} ${dist.bn_name}`,
      })),
    [districts, isBn],
  );

  const upazilaOptions: SelectOption[] = useMemo(
    () =>
      upazilas.map((u) => ({
        value: u.id,
        label: isBn ? `${u.bn_name} (${u.name})` : u.name,
        searchText: `${u.name} ${u.bn_name}`,
      })),
    [upazilas, isBn],
  );

  const dhakaAreaOptions: SelectOption[] = useMemo(
    () =>
      dhakaAreas.map((area) => ({
        value: area.name,
        label: isBn ? `${area.bn_name} (${area.name})` : area.name,
        subLabel: area.city_corporation,
        searchText: `${area.name} ${area.bn_name} ${area.city_corporation}`,
      })),
    [dhakaAreas, isBn],
  );

  const postcodeOptions: SelectOption[] = useMemo(
    () =>
      postcodes.map((pc) => ({
        value: `${pc.postOffice} (${pc.postCode})`,
        label: `${pc.postOffice} - ${pc.postCode}`,
        subLabel: pc.upazila,
        searchText: `${pc.postOffice} ${pc.postCode} ${pc.upazila}`,
      })),
    [postcodes],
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
        required={requiredDistrict}
        value={loc.districtId}
        options={districtOptions}
        placeholder={isBn ? "জেলা নির্বাচন করুন" : "Select District"}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
        onChange={handleDistrictChange}
      />

      {showUpazila && (
        <SearchableSelect
          label={isBn ? "উপজেলা" : "Upazila"}
          value={loc.upazilaId}
          options={upazilaOptions}
          placeholder={
            loc.districtId
              ? isBn
                ? "উপজেলা নির্বাচন করুন"
                : "Select Upazila"
              : isBn
                ? "আগে জেলা নির্বাচন করুন"
                : "Select District first"
          }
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
          options={thanas.map((th) => ({
            value: th.id,
            label: isBn && th.nameBn ? `${th.nameBn} (${th.name})` : th.name,
            subLabel: th.type === "metropolitan" ? (isBn ? "মেট্রোপলিটন থানা" : "Metropolitan") : undefined,
            searchText: `${th.name} ${th.nameBn || ""} ${th.type}`,
          }))}
          placeholder={
            loc.districtId
              ? isBn
                ? "থানা নির্বাচন করুন"
                : "Select Police Station"
              : isBn
                ? "আগে জেলা নির্বাচন করুন"
                : "Select District first"
          }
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

      {showPostcode && (
        <SearchableSelect
          label={isBn ? "পোস্ট অফিস / কোড" : "Post Office / Code"}
          value={loc.postcode}
          options={postcodeOptions}
          placeholder={
            loc.districtId
              ? isBn
                ? "পোস্ট কোড নির্বাচন করুন"
                : "Select Postcode"
              : isBn
                ? "আগে জেলা নির্বাচন করুন"
                : "Select District first"
          }
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          disabled={!loc.districtId}
          onChange={(val) => updateLoc({ ...loc, postcode: val })}
        />
      )}

      {showDhakaArea && dhakaAreas.length > 0 && (
        <SearchableSelect
          label={isBn ? "ঢাকা এলাকা" : "Dhaka Area"}
          value={loc.dhakaArea}
          options={dhakaAreaOptions}
          placeholder={isBn ? "এলাকা নির্বাচন করুন" : "Select Area"}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          onChange={(val) => updateLoc({ ...loc, dhakaArea: val })}
        />
      )}
    </div>
  );
}
