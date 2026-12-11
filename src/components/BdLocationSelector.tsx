"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  listDivisions,
  listDistrictsByDivision,
  listUpazilasByDistrict,
  listPostcodesByDistrict,
  listDhakaAreasForDistrict,
  findDistrictByName,
  type BdLocationValue,
  EMPTY_BD_LOCATION,
} from "@/lib/bd-locations";

interface BdLocationSelectorProps {
  districtValue?: string;
  onDistrictChange?: (districtName: string) => void;
  onLocationChange?: (location: BdLocationValue) => void;
  lang?: "en" | "bn";
  showUpazila?: boolean;
  showPostcode?: boolean;
  showDhakaArea?: boolean;
  requiredDistrict?: boolean;
  className?: string;
  selectClassName?: string;
  labelClassName?: string;
}

export default function BdLocationSelector({
  districtValue = "",
  onDistrictChange,
  onLocationChange,
  lang = "bn",
  showUpazila = true,
  showPostcode = true,
  showDhakaArea = true,
  requiredDistrict = false,
  className = "",
  selectClassName = "w-full border border-gray-200 outline-none rounded-lg py-2.5 px-3 text-sm focus:border-black bg-gray-50/30 focus:bg-white transition-all",
  labelClassName = "block text-xs font-medium text-gray-600 mb-1",
}: BdLocationSelectorProps) {
  const [loc, setLoc] = useState<BdLocationValue>(EMPTY_BD_LOCATION);

  const divisions = useMemo(() => listDivisions(), []);

  // Sync external districtValue (e.g. prefilled from user profile)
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
      const next: BdLocationValue = {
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
    const dist = districts.find((d) => d.id === districtId);
    updateLoc({
      ...loc,
      districtId,
      districtName: dist?.name || "",
      upazilaId: "",
      upazilaName: "",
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

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${className}`}>
      <div>
        <label className={labelClassName}>
          {isBn ? "বিভাগ" : "Division"}
        </label>
        <select
          value={loc.divisionId}
          onChange={(e) => handleDivisionChange(e.target.value)}
          className={selectClassName}
        >
          <option value="">
            {isBn ? "বিভাগ নির্বাচন করুন" : "Select Division"}
          </option>
          {divisions.map((div) => (
            <option key={div.id} value={div.id}>
              {isBn ? `${div.bn_name} (${div.name})` : div.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClassName}>
          {isBn ? "জেলা" : "District"}
          {requiredDistrict ? " *" : ""}
        </label>
        <select
          value={loc.districtId}
          onChange={(e) => handleDistrictChange(e.target.value)}
          disabled={!loc.divisionId}
          required={requiredDistrict}
          className={`${selectClassName} disabled:opacity-50`}
        >
          <option value="">
            {isBn ? "জেলা নির্বাচন করুন" : "Select District"}
          </option>
          {districts.map((dist) => (
            <option key={dist.id} value={dist.id}>
              {isBn ? `${dist.bn_name} (${dist.name})` : dist.name}
            </option>
          ))}
        </select>
      </div>

      {showUpazila && (
        <div>
          <label className={labelClassName}>
            {isBn ? "উপজেলা / থানা" : "Upazila / Thana"}
          </label>
          <select
            value={loc.upazilaId}
            onChange={(e) => handleUpazilaChange(e.target.value)}
            disabled={!loc.districtId}
            className={`${selectClassName} disabled:opacity-50`}
          >
            <option value="">
              {isBn ? "উপজেলা নির্বাচন করুন" : "Select Upazila"}
            </option>
            {upazilas.map((u) => (
              <option key={u.id} value={u.id}>
                {isBn ? `${u.bn_name} (${u.name})` : u.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {showDhakaArea && dhakaAreas.length > 0 ? (
        <div>
          <label className={labelClassName}>
            {isBn ? "ঢাকা এলাকা" : "Dhaka Area"}
          </label>
          <select
            value={loc.dhakaArea}
            onChange={(e) =>
              updateLoc({ ...loc, dhakaArea: e.target.value })
            }
            className={selectClassName}
          >
            <option value="">
              {isBn ? "এলাকা নির্বাচন করুন" : "Select Area"}
            </option>
            {dhakaAreas.map((area, idx) => (
              <option key={`${area.name}-${idx}`} value={area.name}>
                {isBn ? `${area.bn_name} (${area.name})` : area.name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        showPostcode && (
          <div>
            <label className={labelClassName}>
              {isBn ? "পোস্ট অফিস / কোড" : "Post Office / Code"}
            </label>
            <select
              value={loc.postcode}
              onChange={(e) =>
                updateLoc({ ...loc, postcode: e.target.value })
              }
              disabled={!loc.districtId}
              className={`${selectClassName} disabled:opacity-50`}
            >
              <option value="">
                {isBn ? "পোস্ট কোড নির্বাচন করুন" : "Select Postcode"}
              </option>
              {postcodes.map((pc, idx) => (
                <option
                  key={`${pc.postCode}-${pc.postOffice}-${idx}`}
                  value={`${pc.postOffice} (${pc.postCode})`}
                >
                  {pc.postOffice} - {pc.postCode}
                </option>
              ))}
            </select>
          </div>
        )
      )}
    </div>
  );
}
