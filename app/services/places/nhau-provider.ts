import { NHAU_STYLE_BY_ID, type NhauStyleId } from "~/data/nhau";
import { normalizeText } from "~/shared/utils/format";
import { geometryBounds, geometryContains, type AreaGeometry, type LngLat } from "~/shared/utils/geo";
import { buildNhauQuery, type NhauSnapshot, type OsmElement } from "./nhau-query";
import { OVERPASS_ENDPOINTS, osmAddress, timedSignal } from "./osm-provider";
import { PlacesError } from "./types";

/**
 * Drinking spots ("quán nhậu") in one former district of Ho Chi Minh City,
 * from OpenStreetMap: a dated snapshot bundled with the site
 * (scripts/snapshot-nhau.mjs), refreshed live from Overpass on request. Everything shown comes from OSM tags: no
 * ratings, no "open now", no invented venues. Venues are matched to a kind of
 * evening (ốc, lẩu, nướng…) from their name, cuisine and amenity tags only.
 */

export interface NhauVenue {
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  styles: NhauStyleId[];
  cuisine: string | null;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
  sourceUrl: string;
  /** Google Maps search by name + area — where people read reviews. */
  reviewsUrl: string;
  directionsUrl: string;
}

export interface NhauResult {
  venues: NhauVenue[];
  /** When the data was fetched from OSM (ms since epoch). */
  fetchedAt: number;
  /** OSM database timestamp reported by Overpass, if any. */
  osmBase: string | null;
  /** "snapshot": bundled with the site; "live": fetched from Overpass on request. */
  source: "snapshot" | "live";
}

// ── area boundaries ───────────────────────────────────────────────
export interface AreaFeature {
  type: "Feature";
  properties: { id: string; name: string; kind: "quan" | "huyen" };
  geometry: AreaGeometry;
}
export interface AreaCollection {
  type: "FeatureCollection";
  features: AreaFeature[];
}

let areasPromise: Promise<AreaCollection> | null = null;

export function loadHcmAreas(): Promise<AreaCollection> {
  if (!areasPromise) {
    areasPromise = fetch("/geo/hcm-districts.geojson")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<AreaCollection>;
      })
      .catch((e: unknown) => {
        areasPromise = null;
        throw e;
      });
  }
  return areasPromise;
}

export function findAreaAt(pt: LngLat, fc: AreaCollection): string | null {
  return fc.features.find((f) => geometryContains(f.geometry, pt))?.properties.id ?? null;
}

// ── classification ────────────────────────────────────────────────
/** Whole-word match that works with Vietnamese letters (\b does not). */
const word = (alternatives: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`, "iu");

const NAME_RULES: { style: NhauStyleId; re: RegExp; strong: boolean }[] = [
  { style: "binh-dan", re: word("nhậu|nhau|lai rai|mồi|quán nhậu|bình dân nhậu"), strong: true },
  { style: "bia", re: word("bia|bia tươi|bia hơi|beer|beers|brewery|brewing|brew|taproom|craft beer|pub|beer garden"), strong: true },
  { style: "lau", re: word("lẩu|hotpot|hot pot"), strong: true },
  { style: "de-bo", re: word("dê|bò tơ|cừu|goat"), strong: true },
  { style: "oc-hai-san", re: word("ốc|hải sản|hai san|seafood|hàu|sò|nghêu|ghẹ|cua"), strong: false },
  { style: "nuong", re: word("nướng|nuong|bbq|barbecue|grill|grilled"), strong: false },
];

/** Shellfish words that alone are enough to call a place an "ốc" spot (cua/ghẹ are also noodle toppings). */
const STRONG_SEAFOOD = word("ốc|hải sản|hai san|seafood|hàu|sò|nghêu");

/**
 * Names that point to a single-dish eatery (noodles, rice, snacks), not an
 * evening of drinks — "Bún thịt nướng", "Bánh canh cua", "Bánh tráng nướng".
 */
const DISH_SHOP = word("bún|phở|cơm|hủ tiếu|hủ tíu|mì|bánh|xôi|cháo|chè|bò bía|chả giò|gỏi cuốn|cà phê|cafe|coffee|trà sữa|chay|vegan|vegetarian");

/** Never list these, whatever their tags say. */
const EXCLUDE = word("weed|kush|cần sa|massage|karaoke|thịt chó|cầy|chó");

const CUISINE_STYLES: [RegExp, NhauStyleId][] = [
  [/seafood|fish|oyster|crab/, "oc-hai-san"],
  [/barbecue|grill|bbq/, "nuong"],
  [/hot_?pot|lẩu|lau/, "lau"],
  [/goat|lamb/, "de-bo"],
  [/beer/, "bia"],
];

export function classifyNhau(tags: Record<string, string>): NhauStyleId[] | null {
  const name = tags["name:vi"] ?? tags.name ?? "";
  if (!name || EXCLUDE.test(name)) return null;
  const amenity = tags.amenity ?? "";
  const cuisine = (tags.cuisine ?? "").toLowerCase();
  const styles = new Set<NhauStyleId>();
  let strong = false;

  for (const r of NAME_RULES) {
    if (r.re.test(name)) {
      styles.add(r.style);
      if (r.strong) strong = true;
    }
  }
  if (STRONG_SEAFOOD.test(name)) strong = true;
  for (const [re, style] of CUISINE_STYLES) if (re.test(cuisine)) styles.add(style);
  if (amenity === "pub" || amenity === "biergarten" || tags.microbrewery === "yes" || tags.craft === "brewery") {
    styles.add("bia");
    strong = true;
  }
  if (amenity === "bar") {
    if (!styles.has("bia")) styles.add("bar");
    strong = true;
  }

  if (styles.size === 0) return null;
  if (!strong && DISH_SHOP.test(name)) return null;
  // a café or tea shop that happens to grill something is still not a drinking spot
  if (amenity === "cafe") return null;
  return [...styles];
}

function toVenue(el: OsmElement, areaName: string): NhauVenue | null {
  const tags = el.tags ?? {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  const raw = tags["name:vi"] ?? tags.name;
  if (lat === undefined || lon === undefined || !raw) return null;
  // OSM uses ";" for multiple values, e.g. two names of a shared venue
  const name = raw.split(";").map((s) => s.trim()).filter(Boolean).join(" · ");
  const styles = classifyNhau(tags);
  if (!styles) return null;
  const address = osmAddress(tags);
  const query = `${name}, ${address ?? areaName}, Hồ Chí Minh`;
  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    address,
    latitude: lat,
    longitude: lon,
    styles,
    cuisine: tags.cuisine ?? null,
    openingHours: tags.opening_hours ?? null,
    phone: tags.phone ?? tags["contact:phone"] ?? null,
    website: tags.website ?? tags["contact:website"] ?? tags["contact:facebook"] ?? null,
    sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    reviewsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`,
  };
}

/** A venue counts when it is richer in OSM: address, hours, contact. Used for ordering only. */
function completeness(v: NhauVenue): number {
  return (v.address ? 2 : 0) + (v.openingHours ? 1 : 0) + (v.phone || v.website ? 1 : 0);
}

function toResult(elements: OsmElement[], area: AreaFeature, fetchedAt: number, osmBase: string | null, source: NhauResult["source"]): NhauResult {
  const seen = new Set<string>();
  const venues = elements
    .map((el) => toVenue(el, area.properties.name))
    .filter((v): v is NhauVenue => v !== null)
    .filter((v) => geometryContains(area.geometry, [v.longitude, v.latitude]))
    .filter((v) => {
      // OSM sometimes maps one venue as both a node and a building
      const key = `${v.name.toLowerCase()}|${v.latitude.toFixed(3)}|${v.longitude.toFixed(3)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => completeness(b) - completeness(a) || a.name.localeCompare(b.name, "vi"));
  return { venues, fetchedAt, osmBase, source };
}

// ── stored live results ───────────────────────────────────────────
const LIVE_PREFIX = "vietnamese-cuisine:nhau:v3:";
const memory = new Map<string, NhauResult>();

function readLive(areaId: string): NhauResult | null {
  try {
    const raw = window.localStorage.getItem(LIVE_PREFIX + areaId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NhauResult;
    return Array.isArray(parsed.venues) && typeof parsed.fetchedAt === "number" ? { ...parsed, source: "live" } : null;
  } catch {
    return null;
  }
}

function writeLive(areaId: string, result: NhauResult) {
  memory.set(areaId, result);
  try {
    window.localStorage.setItem(LIVE_PREFIX + areaId, JSON.stringify(result));
  } catch {
    // quota or private mode: the in-memory copy is enough for this visit
  }
}

// ── snapshot ──────────────────────────────────────────────────────
async function loadSnapshot(area: AreaFeature, signal?: AbortSignal): Promise<NhauResult> {
  const res = await fetch(`/data/nhau/${area.properties.id}.json`, { signal });
  if (!res.ok) throw new PlacesError("unavailable", "Không tải được dữ liệu quán đã lưu.");
  const snap = (await res.json()) as NhauSnapshot;
  return toResult(snap.elements, area, Date.parse(snap.generatedAt), snap.osmBase, "snapshot");
}

/**
 * Venues for an area without touching the public Overpass servers: the newer
 * of the bundled snapshot and a live result this browser fetched before.
 */
export async function loadNhauVenues(
  area: AreaFeature,
  { signal, live = true }: { signal?: AbortSignal; live?: boolean } = {},
): Promise<NhauResult> {
  const areaId = area.properties.id;
  const known = memory.get(areaId);
  if (known) return known;
  const stored = readLive(areaId);
  let result: NhauResult;
  try {
    const snapshot = await loadSnapshot(area, signal);
    result = stored && stored.fetchedAt > snapshot.fetchedAt ? stored : snapshot;
  } catch (e) {
    if (signal?.aborted) throw e;
    if (stored) result = stored;
    else if (live) return refreshNhauVenues(area, { signal });
    else throw e;
  }
  memory.set(areaId, result);
  return result;
}

// ── live refresh ──────────────────────────────────────────────────
/**
 * A whole district is a heavy Overpass query: on a busy public instance it can
 * take 10–25 s, so it gets more time than the small "nearby" lookups.
 */
const LIVE_TIMEOUT_MS = 32_000;
/** One more gentle pass over the servers after a short pause, then give up. */
const RETRY_DELAY_MS = 2_500;
const BUSY = "Các máy chủ OpenStreetMap công cộng đang quá tải, bạn thử lại sau ít phút nhé.";

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** Fresh data straight from Overpass. Only on request: the public servers are shared and often busy. */
export async function refreshNhauVenues(area: AreaFeature, { signal }: { signal?: AbortSignal } = {}): Promise<NhauResult> {
  const body = new URLSearchParams({ data: buildNhauQuery(geometryBounds(area.geometry), { limit: 600 }) });
  let lastError = new PlacesError("unavailable", "Không kết nối được nguồn dữ liệu.");

  for (let round = 0; round < 2; round++) {
    if (round > 0) await wait(RETRY_DELAY_MS, signal);
    for (const endpoint of OVERPASS_ENDPOINTS) {
      const t = timedSignal(signal, LIVE_TIMEOUT_MS);
      try {
        const res = await fetch(endpoint, { method: "POST", body, signal: t.signal });
        if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
          lastError = new PlacesError("rate-limited", BUSY);
          continue;
        }
        if (!res.ok) {
          lastError = new PlacesError("unavailable", `Nguồn dữ liệu trả về lỗi ${res.status}.`);
          continue;
        }
        const text = await res.text();
        // some instances answer errors as HTML with status 200
        if (!text.startsWith("{")) {
          lastError = new PlacesError("rate-limited", BUSY);
          continue;
        }
        const json = JSON.parse(text) as { elements?: OsmElement[]; remark?: string; osm3s?: { timestamp_osm_base?: string } };
        // a query cut short by the server still answers 200, with a remark
        if (json.remark) {
          lastError = new PlacesError("rate-limited", BUSY);
          continue;
        }
        const result = toResult(json.elements ?? [], area, Date.now(), json.osm3s?.timestamp_osm_base ?? null, "live");
        writeLive(area.properties.id, result);
        return result;
      } catch (e) {
        if (signal?.aborted) throw e;
        lastError =
          e instanceof DOMException && e.name === "TimeoutError"
            ? new PlacesError("rate-limited", BUSY)
            : new PlacesError("network", "Không thể kết nối tới OpenStreetMap.");
      } finally {
        t.done();
      }
    }
  }
  throw lastError;
}

// ── search ────────────────────────────────────────────────────────
/**
 * Words people add around a street or venue name ("đường", "quán", "số")
 * that OSM addresses and names often leave out. Dropped from the query,
 * unless that would leave nothing to search for.
 */
const FILLER = new Set(["duong", "d", "pho", "so", "quan", "nha", "hang", "tiem", "o", "tai"]);

/** Accent-insensitive search terms from what the user typed ("đường Vĩnh Khánh" → ["vinh", "khanh"]). */
export function queryTerms(query: string): string[] {
  const words = normalizeText(query).replace(/[.,;:/#()"“”-]+/g, " ").split(" ").filter(Boolean);
  const kept = words.filter((w) => !FILLER.has(w));
  return kept.length ? kept : words;
}

const haystacks = new WeakMap<NhauVenue, string>();

/**
 * True when every term starts a word in the venue's name, address, cuisine
 * or kind of evening — so "oc" finds "Ốc Oanh" but not "Phước Lộc", and a
 * half-typed "vinh kh" already finds "Vĩnh Khánh".
 */
export function venueMatches(venue: NhauVenue, terms: string[]): boolean {
  if (terms.length === 0) return true;
  let text = haystacks.get(venue);
  if (text === undefined) {
    const styles = venue.styles.map((s) => NHAU_STYLE_BY_ID[s].label).join(" ");
    text = ` ${normalizeText([venue.name, venue.address ?? "", venue.cuisine?.replace(/[_;]/g, " ") ?? "", styles].join(" "))} `;
    haystacks.set(venue, text);
  }
  return terms.every((t) => text.includes(` ${t}`));
}

export interface CityVenue {
  venue: NhauVenue;
  areaId: string;
}

/** Every district at once (bundled snapshots, or newer live results), for a city-wide search. */
export async function loadAllNhauVenues(areas: AreaCollection, { signal }: { signal?: AbortSignal } = {}): Promise<CityVenue[]> {
  const results = await Promise.allSettled(
    areas.features.map(async (f) => (await loadNhauVenues(f, { signal, live: false })).venues.map((venue) => ({ venue, areaId: f.properties.id }))),
  );
  if (signal?.aborted) throw signal.reason;
  const ok = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (ok.length === 0) throw new PlacesError("unavailable", "Không tải được dữ liệu quán.");
  return ok;
}
