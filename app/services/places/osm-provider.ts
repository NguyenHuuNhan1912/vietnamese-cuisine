import type { Food, Place, PlaceCategory } from "~/types";
import { normalizeText } from "~/shared/utils/format";
import { PlacesError, type NearbyQuery, type PlacesProvider } from "./types";

/**
 * OpenStreetMap venues via the public Overpass API.
 * Usage policy: https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances
 * We keep queries small (bounded radius, capped results), cache them per
 * session, and fall back to a second public instance when the first is busy.
 */
export const OVERPASS_ENDPOINTS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

/** Photon (komoot) reverse search over the same OSM data — used when every Overpass instance fails. */
const PHOTON = "https://photon.komoot.io/reverse";
const REQUEST_TIMEOUT_MS = 15_000;

/** Aborts on the caller's signal or after a timeout, whichever comes first. */
export function timedSignal(
  parent: AbortSignal | undefined,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): { signal: AbortSignal; done: () => void } {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => ctrl.abort(parent?.reason);
  parent?.addEventListener("abort", onAbort, { once: true });
  return {
    signal: ctrl.signal,
    done: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onAbort);
    },
  };
}

export const MAX_RESULTS = 250;

interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const SNACK_CUISINE = /dessert|ice_cream|bubble_tea|tea|juice|cake|donut|crepe|frozen_yogurt|snack|pastry/;
const STREET_CUISINE = /banh_mi|noodle|pho|bun|street|sandwich|rice_noodle/;

function categorize(tags: Record<string, string>): PlaceCategory[] {
  const out = new Set<PlaceCategory>();
  const amenity = tags.amenity ?? "";
  const shop = tags.shop ?? "";
  const cuisine = tags.cuisine ?? "";
  if (amenity === "restaurant") out.add("nha-hang");
  if (amenity === "fast_food" || amenity === "food_court") out.add("binh-dan");
  if (amenity === "cafe") out.add("ca-phe");
  if (amenity === "ice_cream" || shop === "bakery" || shop === "pastry" || shop === "confectionery")
    out.add("an-vat");
  if (SNACK_CUISINE.test(cuisine)) out.add("an-vat");
  if (tags.street_vendor === "yes" || (amenity === "fast_food" && STREET_CUISINE.test(cuisine)))
    out.add("duong-pho");
  if (out.size === 0) out.add("binh-dan");
  return [...out];
}

export function osmAddress(tags: Record<string, string>): string | null {
  if (tags["addr:full"]) return tags["addr:full"];
  const parts = [
    [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" "),
    tags["addr:subdistrict"] ?? tags["addr:ward"],
    tags["addr:district"],
    tags["addr:city"] ?? tags["addr:province"],
  ].filter((x): x is string => Boolean(x && x.trim()));
  return parts.length ? parts.join(", ") : null;
}

/**
 * Keywords (diacritics removed) that identify a dish in a venue name or OSM
 * cuisine tag. "^" anchors to the start of the name — needed for "pho",
 * which would otherwise also match "Phố" (street) once accents are stripped.
 * Dishes without an entry fall back to their full name.
 */
const KEYWORDS: Record<string, string[]> = {
  "pho-bo": ["^pho ", "cuisine:pho"],
  "bun-cha": ["bun cha"],
  "bun-bo-hue": ["bun bo"],
  "com-tam": ["com tam"],
  "banh-mi": ["banh mi", "cuisine:banh_mi"],
  "banh-xeo": ["banh xeo"],
  "hu-tieu": ["hu tieu", "hu tiu"],
  "mi-quang": ["mi quang"],
  "cao-lau": ["cao lau"],
  "bun-dau-mam-tom": ["bun dau"],
  "bun-rieu-cua": ["bun rieu"],
  "banh-cuon": ["banh cuon"],
  "cha-ca-la-vong": ["cha ca la vong", "cha ca thang long"],
  "ca-phe-trung": ["ca phe trung", "egg coffee"],
  "lau-mam": ["lau mam"],
  "bun-mam": ["bun mam"],
  "pha-lau": ["pha lau"],
  "banh-khot": ["banh khot"],
  "goi-cuon": ["goi cuon"],
  "com-ga-hoi-an": ["com ga"],
  "bun-cha-ca": ["bun cha ca"],
  "banh-canh-cua": ["banh canh cua"],
  "bun-oc": ["bun oc"],
  "xoi-xeo": ["xoi xeo"],
  "banh-da-cua": ["banh da cua"],
  "bun-thang": ["bun thang"],
  "com-hen": ["com hen"],
  "banh-beo": ["banh beo"],
  "che-hue": ["che hue"],
  "banh-trang-tron": ["banh trang tron"],
  "banh-trang-nuong": ["banh trang nuong"],
  "lau-ga-la-e": ["ga la e"],
  "nem-nuong-ninh-hoa": ["nem nuong"],
  "bun-sua": ["bun sua"],
  "banh-can": ["banh can"],
  "chao-luon": ["chao luon"],
  "ca-phe-sua-da": [],
  "ca-phe-phin": [],
};

/** Links venues to dishes whose keyword appears in the venue name or cuisine tag. */
export function matchFoods(name: string, cuisine: string | null, foods: Food[]): string[] {
  const n = ` ${normalizeText(name).replace(/[^a-z0-9 ]/g, " ")} `;
  const c = (cuisine ?? "").toLowerCase();
  return foods
    .filter((f) => {
      const kws = KEYWORDS[f.id] ?? [normalizeText(f.name)];
      return kws.some((kw) => {
        if (kw.startsWith("cuisine:")) return c.split(/[;,]/).includes(kw.slice(8));
        if (kw.startsWith("^")) return n.startsWith(` ${kw.slice(1)}`);
        return n.includes(` ${kw} `);
      });
    })
    .map((f) => f.id);
}

function buildQuery({ center, radiusMeters }: NearbyQuery): string {
  const [lng, lat] = center;
  const around = `(around:${Math.round(radiusMeters)},${lat},${lng})`;
  return `[out:json][timeout:20];
(
  nwr["amenity"~"^(restaurant|fast_food|cafe|food_court|ice_cream)$"]["name"]${around};
  nwr["shop"~"^(bakery|pastry)$"]["name"]${around};
);
out center tags ${MAX_RESULTS};`;
}

const cache = new Map<string, Place[]>();

const isAbort = (e: unknown, parent?: AbortSignal) =>
  parent?.aborted === true && e instanceof DOMException;

function fromOsm(el: OsmElement, foods: Food[]): Place | null {
  const tags = el.tags ?? {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  const name = tags["name:vi"] ?? tags.name;
  if (lat === undefined || lon === undefined || !name) return null;
  const cuisine = tags.cuisine ?? null;
  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    address: osmAddress(tags),
    latitude: lat,
    longitude: lon,
    categories: categorize(tags),
    cuisine,
    foodIds: matchFoods(name, cuisine, foods),
    image: null,
    openingHours: tags.opening_hours ?? null,
    source: "OpenStreetMap",
    sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    externalUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
  };
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_type: "N" | "W" | "R";
    osm_id: number;
    osm_key: string;
    osm_value: string;
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    city?: string;
  };
}

const PHOTON_TYPES: Record<string, OsmElement["type"]> = { N: "node", W: "way", R: "relation" };

async function viaOverpass(q: NearbyQuery, foods: Food[]): Promise<Place[]> {
  const body = new URLSearchParams({ data: buildQuery(q) });
  let lastError = new PlacesError("unavailable", "Không kết nối được nguồn dữ liệu.");
  for (const endpoint of OVERPASS_ENDPOINTS) {
    const t = timedSignal(q.signal);
    try {
      const res = await fetch(endpoint, { method: "POST", body, signal: t.signal });
      if (res.status === 429 || res.status === 504) {
        lastError = new PlacesError("rate-limited", "Máy chủ OpenStreetMap đang bận, vui lòng thử lại sau ít phút.");
        continue;
      }
      if (!res.ok) {
        lastError = new PlacesError("unavailable", `Nguồn dữ liệu trả về lỗi ${res.status}.`);
        continue;
      }
      const json = (await res.json()) as { elements?: OsmElement[]; remark?: string };
      if (!json.elements) continue;
      return json.elements.map((el) => fromOsm(el, foods)).filter((p): p is Place => p !== null);
    } catch (e) {
      if (isAbort(e, q.signal)) throw e;
      lastError = new PlacesError("network", "Không thể kết nối tới OpenStreetMap.");
    } finally {
      t.done();
    }
  }
  throw lastError;
}

async function viaPhoton(q: NearbyQuery, foods: Food[]): Promise<Place[]> {
  const params = new URLSearchParams({
    lat: String(q.center[1]),
    lon: String(q.center[0]),
    radius: String(Math.min(q.radiusMeters / 1000, 10)),
    limit: "50",
  });
  for (const tag of ["amenity:restaurant", "amenity:fast_food", "amenity:cafe", "amenity:food_court", "amenity:ice_cream"])
    params.append("osm_tag", tag);
  const t = timedSignal(q.signal);
  try {
    const res = await fetch(`${PHOTON}?${params}`, { signal: t.signal });
    if (!res.ok) throw new PlacesError("unavailable", `Nguồn dữ liệu trả về lỗi ${res.status}.`);
    const json = (await res.json()) as { features?: PhotonFeature[] };
    return (json.features ?? [])
      .map((f) => {
        const pr = f.properties;
        const tags: Record<string, string> = { [pr.osm_key]: pr.osm_value };
        if (pr.name) tags.name = pr.name;
        if (pr.housenumber) tags["addr:housenumber"] = pr.housenumber;
        if (pr.street) tags["addr:street"] = pr.street;
        if (pr.district) tags["addr:district"] = pr.district;
        if (pr.city) tags["addr:city"] = pr.city;
        return fromOsm(
          {
            type: PHOTON_TYPES[pr.osm_type] ?? "node",
            id: pr.osm_id,
            lon: f.geometry.coordinates[0],
            lat: f.geometry.coordinates[1],
            tags,
          },
          foods,
        );
      })
      .filter((p): p is Place => p !== null);
  } catch (e) {
    if (isAbort(e, q.signal) || e instanceof PlacesError) throw e;
    throw new PlacesError("network", "Không thể kết nối tới nguồn dữ liệu địa điểm.");
  } finally {
    t.done();
  }
}

export function createOsmPlacesProvider(foods: Food[]): PlacesProvider {
  return {
    id: "osm",
    name: "OpenStreetMap",
    attribution: "© OpenStreetMap contributors (ODbL)",
    attributionUrl: "https://www.openstreetmap.org/copyright",
    async searchNearby(q) {
      const key = `${q.center[0].toFixed(3)},${q.center[1].toFixed(3)},${q.radiusMeters}`;
      const hit = cache.get(key);
      if (hit) return hit;
      let places: Place[];
      try {
        places = await viaOverpass(q, foods);
      } catch (e) {
        if (isAbort(e, q.signal)) throw e;
        places = await viaPhoton(q, foods);
      }
      cache.set(key, places);
      return places;
    },
  };
}
