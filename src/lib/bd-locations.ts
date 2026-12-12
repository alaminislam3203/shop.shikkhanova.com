import {
  getDivisions,
  getDistricts,
  getDistrictsByDivision,
  getUpazilasByDistrict,
  getPostcodesByDistrict,
  getDhakaAreas,
  type Division,
  type District,
  type Upazila,
  type Postcode,
  type DhakaArea,
} from "bangladesh-geojson";
import {
  getAllThanas as getGeoDataAllThanas,
  getDistrictByName as getGeoDataDistrictByName,
  getThanasByDistrict as getGeoDataThanasByDistrict,
  type Thana as GeoThana,
} from "bangladesh-geo-data";

export type { Division, District, Upazila, Postcode, DhakaArea, GeoThana };

export interface BdLocationValue {
  divisionId: string;
  divisionName: string;
  districtId: string;
  districtName: string;
  upazilaId: string;
  upazilaName: string;
  thanaId?: string;
  thanaName?: string;
  postcode: string;
  dhakaArea: string;
}

export const EMPTY_BD_LOCATION: BdLocationValue = {
  divisionId: "",
  divisionName: "",
  districtId: "",
  districtName: "",
  upazilaId: "",
  upazilaName: "",
  thanaId: "",
  thanaName: "",
  postcode: "",
  dhakaArea: "",
};

export function listDivisions(): Division[] {
  return getDivisions();
}

export function listAllDistricts(): District[] {
  return getDistricts();
}

export function listDistrictsByDivision(divisionId: string): District[] {
  if (!divisionId) return [];
  return getDistrictsByDivision(divisionId);
}

export function listUpazilasByDistrict(districtId: string): Upazila[] {
  if (!districtId) return [];
  return getUpazilasByDistrict(districtId);
}

export function listPostcodesByDistrict(
  districtId: string,
  upazilaName?: string,
): Postcode[] {
  if (!districtId) return [];
  const all = getPostcodesByDistrict(districtId);
  if (!upazilaName) return all;
  const normalized = upazilaName.trim().toLowerCase();
  const filtered = all.filter(
    (p) => p.upazila?.trim().toLowerCase() === normalized,
  );
  return filtered.length > 0 ? filtered : all;
}

export function listDhakaAreasForDistrict(districtName: string): DhakaArea[] {
  if (districtName.trim().toLowerCase() !== "dhaka") return [];
  return getDhakaAreas();
}

export function listAllThanas(): GeoThana[] {
  return getGeoDataAllThanas();
}

export function listThanasByDistrict(districtName?: string): GeoThana[] {
  if (!districtName) return [];
  const geoDist = getGeoDataDistrictByName(districtName.trim());
  if (!geoDist) return [];
  return getGeoDataThanasByDistrict(geoDist.id);
}

export function findDistrictByName(name: string): District | undefined {
  if (!name) return undefined;
  const q = name.trim().toLowerCase();
  return getDistricts().find(
    (d) => d.name.toLowerCase() === q || d.bn_name === name.trim(),
  );
}

export function isDhakaDistrict(districtName?: string): boolean {
  if (!districtName) return false;
  const q = districtName.trim().toLowerCase();
  return q === "dhaka" || districtName.trim() === "ঢাকা";
}

export function formatBdLocationSummary(
  loc: Partial<BdLocationValue>,
  lang: "en" | "bn" = "en",
): string {
  const parts: string[] = [];
  if (loc.dhakaArea) parts.push(loc.dhakaArea);
  if (loc.thanaName) parts.push(loc.thanaName);
  if (loc.upazilaName) parts.push(loc.upazilaName);
  if (loc.districtName) parts.push(loc.districtName);
  if (loc.divisionName) parts.push(loc.divisionName);
  if (loc.postcode) {
    parts.push(lang === "bn" ? `পোস্ট কোড: ${loc.postcode}` : loc.postcode);
  }
  return parts.join(", ");
}
