import type { Food, Photo } from "~/types";
import { FOOD_SEEDS, type FoodSeed } from "./foods.seed";
import { REGIONAL_FOOD_SEEDS } from "./foods.seed.regional";
import { FOOD_PHOTOS } from "./photos.generated";
import { PROVINCES } from "./provinces";
import { REGIONS } from "./regions";

/**
 * Assembles the local catalogue. Loaded through a dynamic import by the
 * local catalogue provider so the data lives in its own chunk.
 */

const MAX_RELATED = 6;

function similarity(a: FoodSeed, b: FoodSeed): number {
  let s = 0;
  if (a.region === b.region) s += 2;
  s += a.categories.filter((c) => b.categories.includes(c)).length * 1.5;
  s += a.mealTimes.filter((m) => b.mealTimes.includes(m)).length * 0.5;
  s += a.provinces.filter((p) => b.provinces.includes(p)).length * 2;
  return s + b.popularity / 100;
}

function withPhotos(seed: FoodSeed): { image: Photo; gallery: Photo[] } | null {
  const photos = FOOD_PHOTOS[seed.slug];
  if (!photos || photos.length === 0) return null;
  const [cover, ...gallery] = photos.map((p) => ({ ...p, alt: p.alt || seed.name }));
  return { image: cover, gallery };
}

function build(): Food[] {
  const seeds = [...FOOD_SEEDS, ...REGIONAL_FOOD_SEEDS].filter((s) => withPhotos(s) !== null);
  const slugs = new Set(seeds.map((s) => s.slug));
  return seeds.map((seed) => {
    const manual = (seed.related ?? []).filter((id) => slugs.has(id) && id !== seed.slug);
    const auto = seeds
      .filter((o) => o.slug !== seed.slug && !manual.includes(o.slug))
      .map((o) => ({ id: o.slug, score: similarity(seed, o) }))
      .sort((x, y) => y.score - x.score)
      .map((x) => x.id);
    const { related: _related, ...rest } = seed;
    const photos = withPhotos(seed)!;
    return {
      ...rest,
      id: seed.slug,
      image: photos.image,
      gallery: photos.gallery,
      relatedFoodIds: [...manual, ...auto].slice(0, MAX_RELATED),
    };
  });
}

export const FOODS: Food[] = build();

const foodIds = new Set(FOODS.map((f) => f.id));

/** Provinces reference only foods that made it into the catalogue. */
export const CATALOG_PROVINCES = PROVINCES.map((p) => ({
  ...p,
  specialtyFoodIds: p.specialtyFoodIds.filter((id) => foodIds.has(id)),
  famousFoodIds: p.famousFoodIds.filter((id) => foodIds.has(id)),
}));

export const CATALOG_REGIONS = REGIONS.map((r) => ({
  ...r,
  featuredFoodIds: r.featuredFoodIds.filter((id) => foodIds.has(id)),
}));
