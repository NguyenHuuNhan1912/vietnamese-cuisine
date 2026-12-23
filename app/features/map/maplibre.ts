/**
 * Lazy MapLibre loader. The library (~1 MB) and its CSS are only fetched when
 * a page actually mounts a map, and only in the browser.
 */
export type MapLibre = typeof import("maplibre-gl");

let promise: Promise<MapLibre> | null = null;

export function loadMapLibre(): Promise<MapLibre> {
  if (!promise) {
    promise = Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
      import("maplibre-gl/dist/maplibre-gl.css"),
    ])
      .then(([lib, worker]) => {
        lib.setWorkerUrl(worker.default);
        return lib;
      })
      .catch((e: unknown) => {
        promise = null;
        throw e;
      });
  }
  return promise;
}

/** Glyphs for map labels (Noto Sans covers Vietnamese). Free, no API key. */
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
/** Street basemap for the nearby page. Free, no API key. */
export const STREET_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
export const STREET_ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> Dữ liệu © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';
