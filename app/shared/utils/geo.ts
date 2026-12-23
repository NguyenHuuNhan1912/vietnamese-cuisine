/** Geographic helpers that run fully in the browser — no external geocoder needed. */

export type LngLat = [number, number];

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres. */
export function haversine(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type Ring = LngLat[];
type PolygonCoords = Ring[];

export interface ProvinceFeature {
  type: "Feature";
  properties: { id: string };
  geometry:
    | { type: "Polygon"; coordinates: PolygonCoords }
    | { type: "MultiPolygon"; coordinates: PolygonCoords[] };
}

export interface ProvinceCollection {
  type: "FeatureCollection";
  features: ProvinceFeature[];
}

function inRing(pt: LngLat, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const hit = yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

function inPolygon(pt: LngLat, poly: PolygonCoords): boolean {
  if (!poly.length || !inRing(pt, poly[0])) return false;
  for (let i = 1; i < poly.length; i++) if (inRing(pt, poly[i])) return false;
  return true;
}

export type AreaGeometry = ProvinceFeature["geometry"];

export function geometryContains(g: AreaGeometry, pt: LngLat): boolean {
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  return polys.some((p) => inPolygon(pt, p));
}

/** [west, south, east, north] of a polygon or multipolygon. */
export function geometryBounds(g: AreaGeometry): [number, number, number, number] {
  const b: [number, number, number, number] = [180, 90, -180, -90];
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  for (const poly of polys)
    for (const [x, y] of poly[0]) {
      if (x < b[0]) b[0] = x;
      if (y < b[1]) b[1] = y;
      if (x > b[2]) b[2] = x;
      if (y > b[3]) b[3] = y;
    }
  return b;
}

/** Returns the id of the province containing the point, or null when outside Vietnam's mainland data. */
export function findProvinceAt(pt: LngLat, fc: ProvinceCollection): string | null {
  return fc.features.find((f) => geometryContains(f.geometry, pt))?.properties.id ?? null;
}

let geoPromise: Promise<ProvinceCollection> | null = null;

/** Loads the province boundaries once per session. */
export function loadProvinceGeoJson(): Promise<ProvinceCollection> {
  if (!geoPromise) {
    geoPromise = fetch("/geo/vn-provinces.geojson")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<ProvinceCollection>;
      })
      .catch((e: unknown) => {
        geoPromise = null;
        throw e;
      });
  }
  return geoPromise;
}
