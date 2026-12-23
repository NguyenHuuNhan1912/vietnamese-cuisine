import type { CollectionId } from "~/types";
import { COLLECTIONS, isBudgetId, isCategoryId, isMealTime, isRegionId } from "~/data/taxonomy";
import { isFoodSort } from "~/services/food-query";
import type { FilterValue } from "./food-filters";

/** Vietnamese, human-readable query keys so URLs can be shared. */
const KEYS = {
  q: "q",
  region: "mien",
  province: "tinh",
  meal: "bua",
  category: "loai",
  collection: "bo-suu-tap",
  budget: "ngan-sach",
  sort: "sap-xep",
} as const;

const isCollection = (v: string | null): v is CollectionId => COLLECTIONS.some((c) => c.id === v);

export function parseFilters(sp: URLSearchParams, provinceIds: Set<string>): FilterValue {
  const g = (k: keyof typeof KEYS) => sp.get(KEYS[k]);
  const province = g("province");
  return {
    q: g("q") ?? "",
    region: isRegionId(g("region")) ? (g("region") as FilterValue["region"]) : null,
    province: province && provinceIds.has(province) ? province : null,
    meal: isMealTime(g("meal")) ? (g("meal") as FilterValue["meal"]) : null,
    category: isCategoryId(g("category")) ? (g("category") as FilterValue["category"]) : null,
    collection: isCollection(g("collection")) ? (g("collection") as CollectionId) : null,
    budget: isBudgetId(g("budget")) ? (g("budget") as FilterValue["budget"]) : "any",
    sort: isFoodSort(g("sort")) ? (g("sort") as FilterValue["sort"]) : "pho-bien",
  };
}

export function serializeFilters(v: FilterValue): URLSearchParams {
  const sp = new URLSearchParams();
  if (v.q) sp.set(KEYS.q, v.q);
  if (v.region) sp.set(KEYS.region, v.region);
  if (v.province) sp.set(KEYS.province, v.province);
  if (v.meal) sp.set(KEYS.meal, v.meal);
  if (v.category) sp.set(KEYS.category, v.category);
  if (v.collection) sp.set(KEYS.collection, v.collection);
  if (v.budget && v.budget !== "any") sp.set(KEYS.budget, v.budget);
  if (v.sort !== "pho-bien") sp.set(KEYS.sort, v.sort);
  return sp;
}
