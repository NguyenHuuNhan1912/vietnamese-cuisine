import type { Food, Province, Region, RegionId } from "~/types";

/**
 * Data access goes through a provider so the source can change (local TS
 * modules today, a CMS or REST API later) without touching routes or UI.
 */
export interface Catalog {
  foods: Food[];
  provinces: Province[];
  regions: Region[];
  foodById: Map<string, Food>;
  provinceById: Map<string, Province>;
  regionById: Map<RegionId, Region>;
  regionBySlug: Map<string, Region>;
}

export interface CatalogProvider {
  load(): Promise<Pick<Catalog, "foods" | "provinces" | "regions">>;
}

/** Local provider: the curated dataset bundled with the app, in its own chunk. */
export const localCatalogProvider: CatalogProvider = {
  async load() {
    const m = await import("~/data/catalog");
    return { foods: m.FOODS, provinces: m.CATALOG_PROVINCES, regions: m.CATALOG_REGIONS };
  },
};

let provider: CatalogProvider = localCatalogProvider;
let cached: Promise<Catalog> | null = null;

export function setCatalogProvider(p: CatalogProvider) {
  provider = p;
  cached = null;
}

export function getCatalog(): Promise<Catalog> {
  if (!cached) {
    cached = provider
      .load()
      .then(({ foods, provinces, regions }) => ({
        foods,
        provinces,
        regions,
        foodById: new Map(foods.map((f) => [f.id, f])),
        provinceById: new Map(provinces.map((p) => [p.id, p])),
        regionById: new Map(regions.map((r) => [r.id, r])),
        regionBySlug: new Map(regions.map((r) => [r.slug, r])),
      }))
      .catch((e: unknown) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}

/** Resolves ids to foods, silently skipping unknown ids. */
export function pickFoods(catalog: Catalog, ids: string[]): Food[] {
  return ids.map((id) => catalog.foodById.get(id)).filter((f): f is Food => Boolean(f));
}

export function foodsOfProvince(catalog: Catalog, provinceId: string): Food[] {
  return catalog.foods
    .filter((f) => f.provinces.includes(provinceId))
    .sort((a, b) => b.popularity - a.popularity);
}
