import type { Food, RegionId } from "~/types";
import { filterFoods, type FoodFilter } from "./food-query";

/**
 * Front-end recommendation engine.
 * 1. Hard constraints: every condition the user chose is respected — we never
 *    relax them silently. If nothing matches, the caller gets `reason: "empty"`.
 * 2. Soft scoring among the matches: popularity, preferred region, similarity
 *    to favourites, and a penalty for recently suggested dishes.
 * 3. Weighted random pick, so "đổi món khác" feels alive but stays sensible.
 */
export interface RecommendContext {
  favorites: string[];
  recent: string[];
  preferredRegion: RegionId | null;
  /** Food ids to exclude outright (e.g. the dish currently shown). */
  exclude?: string[];
}

export type RecommendResult =
  | { kind: "ok"; food: Food; pool: number }
  | { kind: "empty" }
  | { kind: "exhausted"; pool: number };

export function scoreFood(food: Food, ctx: RecommendContext, favFoods: Food[]): number {
  let score = 1 + food.popularity / 25;
  if (ctx.preferredRegion && food.region === ctx.preferredRegion) score += 1.5;
  if (favFoods.length) {
    const cats = new Set(favFoods.flatMap((f) => f.categories));
    const flavors = new Set(favFoods.flatMap((f) => f.flavorProfile));
    score += food.categories.filter((c) => cats.has(c)).length * 0.6;
    score += food.flavorProfile.filter((f) => flavors.has(f)).length * 0.3;
  }
  const recentIndex = ctx.recent.indexOf(food.id);
  if (recentIndex !== -1) score *= 0.15 + recentIndex * 0.07; // newer → stronger penalty
  return Math.max(score, 0.05);
}

function weightedPick<T>(items: { item: T; weight: number }[], rand: () => number): T {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = rand() * total;
  for (const x of items) {
    r -= x.weight;
    if (r <= 0) return x.item;
  }
  return items[items.length - 1].item;
}

export function recommend(
  foods: Food[],
  filter: FoodFilter,
  ctx: RecommendContext,
  rand: () => number = Math.random,
): RecommendResult {
  const matches = filterFoods(foods, filter);
  if (matches.length === 0) return { kind: "empty" };
  const candidates = matches.filter((f) => !ctx.exclude?.includes(f.id));
  if (candidates.length === 0) return { kind: "exhausted", pool: matches.length };
  const favFoods = foods.filter((f) => ctx.favorites.includes(f.id));
  const food = weightedPick(
    candidates.map((f) => ({ item: f, weight: scoreFood(f, ctx, favFoods) })),
    rand,
  );
  return { kind: "ok", food, pool: matches.length };
}

/** Pure random pick with no scoring — used by "Cho tôi bất ngờ!". */
export function surprise(foods: Food[], exclude: string[] = [], rand = Math.random): Food | null {
  const pool = foods.filter((f) => !exclude.includes(f.id));
  if (!pool.length) return foods[0] ?? null;
  return pool[Math.floor(rand() * pool.length)];
}
