/**
 * The Overpass query behind "Hôm nay nhậu gì?", shared by the app (live
 * refresh) and scripts/snapshot-nhau.mjs (the bundled snapshot), so both read
 * OSM the same way. Kept free of imports so Node can run it directly.
 */

export type Bbox = [west: number, south: number, east: number, north: number];

/** Words that make a restaurant name worth fetching; the app classifies them afterwards. */
export const NHAU_NAME_FILTER =
  "nhậu|nhau|lai rai|mồi|bia|beer|brew|pub|lẩu|hotpot|hot pot|nướng|nuong|bbq|barbecue|grill|ốc|hải sản|hai san|seafood|hàu|sò|nghêu|ghẹ|cua|dê|bò tơ|cừu";

export function buildNhauQuery([w, s, e, n]: Bbox, { limit, timeout = 25 }: { limit?: number; timeout?: number } = {}): string {
  const bbox = `(${s},${w},${n},${e})`;
  return `[out:json][timeout:${timeout}];
(
  nwr["amenity"~"^(bar|pub|biergarten)$"]["name"]${bbox};
  nwr["amenity"~"^(restaurant|fast_food|food_court)$"]["name"~"${NHAU_NAME_FILTER}",i]${bbox};
  nwr["amenity"="restaurant"]["name"]["cuisine"~"seafood|barbecue|grill|hot_pot|goat|beer"]${bbox};
);
out center tags${limit ? ` ${limit}` : ""};`;
}

/** The only OSM tags the app reads; the snapshot keeps just these. */
export const NHAU_TAGS = [
  "name",
  "name:vi",
  "amenity",
  "cuisine",
  "microbrewery",
  "craft",
  "opening_hours",
  "phone",
  "contact:phone",
  "website",
  "contact:website",
  "contact:facebook",
  "addr:full",
  "addr:housenumber",
  "addr:street",
  "addr:subdistrict",
  "addr:ward",
  "addr:district",
  "addr:city",
  "addr:province",
] as const;

export interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/** One former district's share of the bundled OSM snapshot (public/data/nhau/<id>.json). */
export interface NhauSnapshot {
  /** When the snapshot was taken (ISO 8601). */
  generatedAt: string;
  /** OSM database timestamp reported by Overpass. */
  osmBase: string | null;
  elements: OsmElement[];
}
