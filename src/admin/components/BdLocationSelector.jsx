import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  listDivisions,
  listDistrictsByDivision,
  listUpazilasByDistrict,
  listPostcodesByDistrict,
  listDhakaAreasForDistrict,
  findDistrictByName,
  EMPTY_BD_LOCATION,
} from "@/lib/bd-locations";

export default function BdLocationSelector({
  districtValue = "",
  onDistrictChange,
  onLocationChange,
  showUpazila = true,
  showPostcode = true,
  showDhakaArea = true,
  className = "",
  selectClassName = "w-full h-11 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-black/20 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all",
  labelClassName = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1",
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
        </label>
        <select
          value={loc.districtId}
          onChange={(e) => handleDistrictChange(e.target.value)}
          disabled={!loc.divisionId}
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
