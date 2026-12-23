#!/usr/bin/env node
/**
 * Takes a snapshot of drinking spots in Ho Chi Minh City from OpenStreetMap
 * (via Overpass) and splits it by former district into public/data/nhau/<id>.json.
 *
 *   npm run snapshot:nhau
 *
 * The app reads these files first, so the page works even when the public
 * Overpass servers are overloaded; visitors can still ask for a live refresh.
 * Data © OpenStreetMap contributors, ODbL — keep the credit on the page.
 * One city-wide query per run: please do not run this in a loop.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildNhauQuery, NHAU_TAGS } from "../app/services/places/nhau-query.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const USER_AGENT = "vietnamese-cuisine-snapshot/1.0 (static food guide; one query per run)";

// ── geometry ──────────────────────────────────────────────────────
const polygonsOf = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);

function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const contains = (g, pt) => polygonsOf(g).some(([outer, ...holes]) => inRing(pt, outer) && !holes.some((h) => inRing(pt, h)));

function bounds(features) {
  let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const f of features)
    for (const poly of polygonsOf(f.geometry))
      for (const [x, y] of poly[0]) {
        w = Math.min(w, x);
        s = Math.min(s, y);
        e = Math.max(e, x);
        n = Math.max(n, y);
      }
  return [w, s, e, n];
}

// ── fetch ─────────────────────────────────────────────────────────
async function overpass(query) {
  for (let round = 0; round < 3; round++) {
    if (round > 0) await new Promise((r) => setTimeout(r, 15_000 * round));
    for (const endpoint of ENDPOINTS) {
      const started = Date.now();
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          body: new URLSearchParams({ data: query }),
          headers: { "User-Agent": USER_AGENT },
          signal: AbortSignal.timeout(200_000),
        });
        const text = await res.text();
        const took = ((Date.now() - started) / 1000).toFixed(1);
        if (res.ok && text.startsWith("{")) {
          const json = JSON.parse(text);
          // a query that ran out of time or memory still answers 200, with a remark
          if (json.remark) {
            console.warn(`✗ ${endpoint} → partial result: ${json.remark}`);
            continue;
          }
          console.log(`✓ ${endpoint} (${took}s)`);
          return json;
        }
        console.warn(`✗ ${endpoint} → ${res.status} (${took}s)`);
      } catch (e) {
        console.warn(`✗ ${endpoint} → ${e instanceof Error ? e.message : e}`);
      }
    }
  }
  throw new Error("Every Overpass instance failed — try again later.");
}

// ── main ──────────────────────────────────────────────────────────
const areas = JSON.parse(await readFile(`${root}public/geo/hcm-districts.geojson`, "utf8"));
const json = await overpass(buildNhauQuery(bounds(areas.features), { timeout: 180 }));
const generatedAt = new Date().toISOString();
const osmBase = json.osm3s?.timestamp_osm_base ?? null;

const byArea = new Map(areas.features.map((f) => [f.properties.id, []]));
for (const el of json.elements ?? []) {
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (lat === undefined || lon === undefined) continue;
  const area = areas.features.find((f) => contains(f.geometry, [lon, lat]));
  if (!area) continue;
  const tags = Object.fromEntries(NHAU_TAGS.filter((k) => el.tags?.[k]).map((k) => [k, el.tags[k]]));
  byArea.get(area.properties.id).push({ type: el.type, id: el.id, lat: +lat.toFixed(6), lon: +lon.toFixed(6), tags });
}

const dir = `${root}public/data/nhau`;
await mkdir(dir, { recursive: true });
for (const [id, elements] of byArea) {
  elements.sort((a, b) => a.id - b.id);
  await writeFile(`${dir}/${id}.json`, JSON.stringify({ generatedAt, osmBase, elements }));
  console.log(`${id.padEnd(12)} ${elements.length}`);
}
console.log(`\n${json.elements?.length ?? 0} OSM objects, OSM base ${osmBase}`);
