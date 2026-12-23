import type { BudgetId, CategoryId, CollectionId, Food, MealTime, RegionId } from "~/types";
import { BUDGET_BY_ID } from "~/data/taxonomy";
import { normalizeText } from "~/shared/utils/format";

/** Pure filtering/sorting used by discovery, roulette, journey and recommendations. */
export interface FoodFilter {
  q?: string;
  region?: RegionId | null;
  province?: string | null;
  meal?: MealTime | null;
  category?: CategoryId | null;
  collection?: CollectionId | null;
  budget?: BudgetId;
}

export type FoodSort = "pho-bien" | "ten" | "gia-thap" | "gia-cao";

export const SORTS: { id: FoodSort; label: string }[] = [
  { id: "pho-bien", label: "Phổ biến nhất" },
  { id: "ten", label: "Tên A → Z" },
  { id: "gia-thap", label: "Giá thấp → cao" },
  { id: "gia-cao", label: "Giá cao → thấp" },
];

export const isFoodSort = (v: string | null): v is FoodSort => SORTS.some((s) => s.id === v);

/** A dish fits a budget when its reference price range overlaps the budget range. */
export function fitsBudget(food: Food, budget: BudgetId = "any"): boolean {
  const b = BUDGET_BY_ID[budget];
  return food.priceRange.min <= b.max && food.priceRange.max >= b.min;
}

function searchable(food: Food): string {
  return normalizeText(
    [food.name, food.tagline, food.ingredients.join(" "), food.description].join(" "),
  );
}

const searchIndex = new WeakMap<Food, string>();

export function matchesQuery(food: Food, q: string): boolean {
  const needle = normalizeText(q);
  if (!needle) return true;
  let hay = searchIndex.get(food);
  if (!hay) {
    hay = searchable(food);
    searchIndex.set(food, hay);
  }
  return needle.split(" ").every((w) => hay.includes(w));
}

export function filterFoods(foods: Food[], f: FoodFilter): Food[] {
  return foods.filter(
    (food) =>
      (!f.region || food.region === f.region) &&
      (!f.province || food.provinces.includes(f.province)) &&
      (!f.meal || food.mealTimes.includes(f.meal)) &&
      (!f.category || food.categories.includes(f.category)) &&
      (!f.collection || food.collections.includes(f.collection)) &&
      fitsBudget(food, f.budget) &&
      (!f.q || matchesQuery(food, f.q)),
  );
}

export function sortFoods(foods: Food[], sort: FoodSort): Food[] {
  const list = [...foods];
  switch (sort) {
    case "ten":
      return list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    case "gia-thap":
      return list.sort((a, b) => a.priceRange.min - b.priceRange.min);
    case "gia-cao":
      return list.sort((a, b) => b.priceRange.max - a.priceRange.max);
    default:
      return list.sort((a, b) => b.popularity - a.popularity);
  }
}

export const countActiveFilters = (f: FoodFilter) =>
  [f.q, f.region, f.province, f.meal, f.category, f.collection, f.budget && f.budget !== "any" ? f.budget : null].filter(
    Boolean,
  ).length;
