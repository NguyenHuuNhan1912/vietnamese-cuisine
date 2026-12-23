/**
 * "Hôm nay nhậu gì?" — Sài Gòn first.
 *
 * Areas are the former districts of Ho Chi Minh City (before 1 July 2025,
 * when district-level units were abolished). People still say "Quận 4",
 * "Bình Thạnh"… so they remain the most useful way to browse. Boundaries come
 * from geoBoundaries ADM2 — OCHA ROAP / Government of Viet Nam, 2020, CC BY 3.0
 * IGO (public/geo/hcm-districts.geojson); venues are always fetched
 * live from OpenStreetMap — nothing here is a venue, a rating or a claim
 * about any particular shop.
 */

export type NhauStyleId = "oc-hai-san" | "lau" | "nuong" | "de-bo" | "bia" | "bar" | "binh-dan";

export interface NhauStyle {
  id: NhauStyleId;
  label: string;
  short: string;
  blurb: string;
  /** Marker colour on the map. */
  color: string;
  /** Catalogue dishes that fit this kind of evening (unknown ids are skipped). */
  foodIds: string[];
}

export const NHAU_STYLES: NhauStyle[] = [
  {
    id: "oc-hai-san",
    label: "Ốc & hải sản",
    short: "Ốc",
    blurb: "Ốc len xào dừa, sò điệp mỡ hành, hàu nướng — món nhậu “quốc dân” của Sài Gòn.",
    color: "#d97706",
    foodIds: ["oc", "hau-nuong", "cua-ca-mau", "goi-ca-trich", "ghe-ham-ninh", "so-huyet-o-loan", "cha-muc-ha-long"],
  },
  {
    id: "lau",
    label: "Lẩu",
    short: "Lẩu",
    blurb: "Nồi lẩu sôi giữa bàn cho cả nhóm: lẩu dê, lẩu mắm, lẩu cá kèo, lẩu Thái.",
    color: "#c8553d",
    foodIds: ["lau-de", "lau-mam", "vit-nau-chao", "lau-ca-linh", "lau-ga-la-e", "canh-chua-ca-loc"],
  },
  {
    id: "nuong",
    label: "Nướng",
    short: "Nướng",
    blurb: "Bếp than, khói thơm: bò lá lốt, sườn nướng, nướng Hàn, nướng ngói.",
    color: "#b45309",
    foodIds: ["bo-la-lot", "ca-loc-nuong-trui", "nem-nuong-ninh-hoa", "nem-lui", "hau-nuong", "lon-quay-lang-son"],
  },
  {
    id: "de-bo",
    label: "Dê, bò, cừu",
    short: "Dê bò",
    blurb: "Dê tái chanh, bò tơ, đùi cừu — những quán thịt chuyên một món.",
    color: "#7c2d12",
    foodIds: ["lau-de", "thit-de", "bo-la-lot", "thit-cuu", "thit-trau-gac-bep"],
  },
  {
    id: "bia",
    label: "Bia & bia thủ công",
    short: "Bia",
    blurb: "Bia tươi, bia hơi, taproom bia thủ công và beer garden.",
    color: "#ca8a04",
    foodIds: ["pha-lau", "nem-chua-thanh-hoa", "bia-hoi", "banh-trang-tron", "lap-xuong"],
  },
  {
    id: "bar",
    label: "Bar & cocktail",
    short: "Bar",
    blurb: "Quầy bar, rooftop, speakeasy — khi buổi tối cần một ly chậm hơn.",
    color: "#4f46e5",
    foodIds: ["bo-la-lot", "goi-cuon", "banh-trang-tron"],
  },
  {
    id: "binh-dan",
    label: "Quán nhậu bình dân",
    short: "Bình dân",
    blurb: "Tên quán có chữ “nhậu”, “mồi”, “lai rai” — ghế nhựa và đủ thứ mồi.",
    color: "#4f7c4a",
    foodIds: ["pha-lau", "bo-la-lot", "oc", "nem-chua-thanh-hoa", "ca-loc-nuong-trui", "lau-de"],
  },
];

export const NHAU_STYLE_BY_ID = Object.fromEntries(NHAU_STYLES.map((s) => [s.id, s])) as Record<NhauStyleId, NhauStyle>;

export const isNhauStyle = (v: string | null | undefined): v is NhauStyleId =>
  NHAU_STYLES.some((s) => s.id === v);

export interface HcmArea {
  id: string;
  name: string;
  kind: "quan" | "huyen";
  /** A well-documented, long-standing landmark — not a recommendation of any shop. */
  note?: string;
}

/** Former districts (quận) and rural districts (huyện) of Ho Chi Minh City. */
export const HCM_AREAS: HcmArea[] = [
  { id: "quan-1", name: "Quận 1", kind: "quan", note: "Phố đi bộ Bùi Viện" },
  { id: "quan-3", name: "Quận 3", kind: "quan" },
  { id: "quan-4", name: "Quận 4", kind: "quan", note: "Phố ẩm thực Vĩnh Khánh" },
  { id: "quan-5", name: "Quận 5", kind: "quan", note: "Chợ Lớn" },
  { id: "quan-6", name: "Quận 6", kind: "quan" },
  { id: "quan-7", name: "Quận 7", kind: "quan", note: "Phú Mỹ Hưng" },
  { id: "quan-8", name: "Quận 8", kind: "quan" },
  { id: "quan-10", name: "Quận 10", kind: "quan" },
  { id: "quan-11", name: "Quận 11", kind: "quan" },
  { id: "quan-12", name: "Quận 12", kind: "quan" },
  { id: "binh-thanh", name: "Bình Thạnh", kind: "quan" },
  { id: "phu-nhuan", name: "Phú Nhuận", kind: "quan" },
  { id: "go-vap", name: "Gò Vấp", kind: "quan" },
  { id: "tan-binh", name: "Tân Bình", kind: "quan" },
  { id: "tan-phu", name: "Tân Phú", kind: "quan" },
  { id: "binh-tan", name: "Bình Tân", kind: "quan" },
  { id: "quan-2", name: "Quận 2", kind: "quan", note: "Thảo Điền" },
  { id: "quan-9", name: "Quận 9", kind: "quan" },
  { id: "thu-duc", name: "Thủ Đức", kind: "quan" },
  { id: "binh-chanh", name: "Bình Chánh", kind: "huyen" },
  { id: "hoc-mon", name: "Hóc Môn", kind: "huyen" },
  { id: "cu-chi", name: "Củ Chi", kind: "huyen" },
  { id: "nha-be", name: "Nhà Bè", kind: "huyen" },
  { id: "can-gio", name: "Cần Giờ", kind: "huyen" },
];

export const HCM_AREA_BY_ID = Object.fromEntries(HCM_AREAS.map((a) => [a.id, a])) as Record<string, HcmArea>;
