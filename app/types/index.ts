/**
 * Core domain types for Ẩm thực Việt Nam.
 * Everything that is persisted or passed between features lives here so that
 * data providers (local TS data today, a remote API tomorrow) share one contract.
 */

export type RegionId = "bac" | "trung" | "nam";

export type MealTime = "sang" | "trua" | "chieu" | "toi";

export type CategoryId =
  | "mon-nuoc"
  | "mon-kho"
  | "mon-com"
  | "bun-pho-mi"
  | "mon-banh"
  | "an-vat"
  | "trang-mieng"
  | "do-uong"
  | "lau"
  | "nuong";

/** Editorial collections used on the homepage and in filters. */
export type CollectionId =
  | "noi-tieng"
  | "duong-pho"
  | "dac-san"
  | "truyen-thong"
  | "nen-thu";

export type FlavorNote =
  | "thanh"
  | "dam-da"
  | "cay"
  | "chua"
  | "ngot"
  | "beo"
  | "thom-thao-moc"
  | "man";

/** Reference price for one serving in VND. Always shown as "giá tham khảo". */
export interface PriceRange {
  min: number;
  max: number;
  /** What the price refers to when it is not a single bowl/plate. */
  unit?: string;
}

/** A photo hosted on Wikimedia Commons, with the attribution its licence requires. */
export interface Photo {
  /** Commons file name, without the "File:" prefix. */
  file: string;
  width: number;
  height: number;
  /** Thumbnail URL template containing `{w}` for the requested width. */
  src: string;
  /** Widths that Commons can serve for this file (never larger than the original). */
  widths: number[];
  /** Average colour used as a placeholder while the image loads. */
  color: string;
  alt: string;
  artist: string;
  license: string;
  sourceUrl: string;
}

export interface Food {
  id: string;
  slug: string;
  name: string;
  /** Short one-line hook used on cards. */
  tagline: string;
  description: string;
  origin: string;
  region: RegionId;
  /** Province ids where the dish is a recognised specialty or strongly associated. */
  provinces: string[];
  mealTimes: MealTime[];
  categories: CategoryId[];
  collections: CollectionId[];
  priceRange: PriceRange;
  ingredients: string[];
  flavorProfile: FlavorNote[];
  /** 1–100, editorial estimate of how widely known the dish is. */
  popularity: number;
  relatedFoodIds: string[];
  image: Photo;
  gallery: Photo[];
}

export interface Province {
  id: string;
  slug: string;
  name: string;
  /** "Thành phố" or "Tỉnh" — the 2025 administrative type. */
  kind: "thanh-pho" | "tinh";
  region: RegionId;
  /** Former provincial units merged into this one (Nghị quyết 202/2025/QH15). */
  mergedFrom: string[];
  description: string;
  cuisineNote: string;
  /** [longitude, latitude] — an interior point of the province polygon. */
  coordinates: [number, number];
  /** [west, south, east, north] */
  bbox: [number, number, number, number];
  specialtyFoodIds: string[];
  famousFoodIds: string[];
}

export interface Region {
  id: RegionId;
  slug: string;
  name: string;
  shortName: string;
  headline: string;
  intro: string;
  flavorTraits: { title: string; body: string }[];
  culture: string;
  heroFoodId: string;
  featuredFoodIds: string[];
}

export type PlaceCategory = "binh-dan" | "nha-hang" | "duong-pho" | "ca-phe" | "an-vat";

/** A real venue returned by a places provider. Never fabricated locally. */
export interface Place {
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  categories: PlaceCategory[];
  cuisine: string | null;
  /** Food ids whose name appears in the venue's name or cuisine tag. */
  foodIds: string[];
  image: string | null;
  openingHours: string | null;
  source: string;
  sourceUrl: string;
  externalUrl: string;
}

export interface JourneyMeal {
  mealTime: MealTime;
  foodId: string;
  tried: boolean;
}

export interface FoodJourney {
  id: string;
  name: string;
  provinceId: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  budget: BudgetId;
  meals: JourneyMeal[];
  createdAt: string;
}

export type BudgetId = "any" | "duoi-50" | "50-100" | "100-200" | "tren-200";

export interface Budget {
  id: BudgetId;
  label: string;
  /** Inclusive VND bounds; a dish matches when its price range overlaps. */
  min: number;
  max: number;
}
