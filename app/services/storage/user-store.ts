import { useSyncExternalStore } from "react";
import type { BudgetId, FoodJourney, RegionId } from "~/types";
import { isBudgetId, isRegionId } from "~/data/taxonomy";

/**
 * Versioned, serialisable user data kept in localStorage.
 * Bump SCHEMA_VERSION and add a step to `migrate` when the shape changes.
 */
const STORAGE_KEY = "vietnamese-cuisine:user";
export const SCHEMA_VERSION = 1;

export interface UserData {
  version: typeof SCHEMA_VERSION;
  favorites: string[];
  wantToTry: string[];
  tried: string[];
  /** Most recent first, capped. */
  viewed: { foodId: string; at: string }[];
  journeys: FoodJourney[];
  /** Recently suggested food ids, newest first — used to avoid repeats. */
  recentSuggestions: string[];
  preferences: {
    budget: BudgetId;
    region: RegionId | null;
  };
}

const VIEWED_CAP = 40;
const RECENT_CAP = 12;

export const DEFAULT_USER_DATA: UserData = Object.freeze({
  version: SCHEMA_VERSION,
  favorites: [],
  wantToTry: [],
  tried: [],
  viewed: [],
  journeys: [],
  recentSuggestions: [],
  preferences: { budget: "any", region: null },
}) as UserData;

const stringArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function sanitizeJourneys(v: unknown): FoodJourney[] {
  if (!Array.isArray(v)) return [];
  return v.filter((j): j is FoodJourney => {
    if (!isRecord(j)) return false;
    return (
      typeof j.id === "string" &&
      typeof j.name === "string" &&
      typeof j.provinceId === "string" &&
      typeof j.date === "string" &&
      typeof j.createdAt === "string" &&
      isBudgetId(typeof j.budget === "string" ? j.budget : null) &&
      Array.isArray(j.meals)
    );
  });
}

/** Accepts anything that was ever stored and returns a valid current-version object. */
export function migrate(raw: unknown): UserData {
  if (!isRecord(raw)) return DEFAULT_USER_DATA;
  // v1 is the first schema; future versions transform `raw` step by step here.
  const prefs = isRecord(raw.preferences) ? raw.preferences : {};
  const viewed = Array.isArray(raw.viewed)
    ? raw.viewed.filter(
        (v): v is { foodId: string; at: string } =>
          isRecord(v) && typeof v.foodId === "string" && typeof v.at === "string",
      )
    : [];
  return {
    version: SCHEMA_VERSION,
    favorites: stringArray(raw.favorites),
    wantToTry: stringArray(raw.wantToTry),
    tried: stringArray(raw.tried),
    viewed: viewed.slice(0, VIEWED_CAP),
    journeys: sanitizeJourneys(raw.journeys),
    recentSuggestions: stringArray(raw.recentSuggestions).slice(0, RECENT_CAP),
    preferences: {
      budget: isBudgetId(typeof prefs.budget === "string" ? prefs.budget : null)
        ? (prefs.budget as BudgetId)
        : "any",
      region: isRegionId(typeof prefs.region === "string" ? prefs.region : null)
        ? (prefs.region as RegionId)
        : null,
    },
  };
}

// ── tiny external store ───────────────────────────────────────────

let state: UserData = DEFAULT_USER_DATA;
let loaded = false;
let persistError: string | null = null;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    state = raw ? migrate(JSON.parse(raw)) : DEFAULT_USER_DATA;
  } catch {
    state = DEFAULT_USER_DATA;
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    try {
      state = e.newValue ? migrate(JSON.parse(e.newValue)) : DEFAULT_USER_DATA;
    } catch {
      state = DEFAULT_USER_DATA;
    }
    emit();
  });
}

function emit() {
  for (const l of listeners) l();
}

/** Returns false when the browser refused to persist (private mode, quota). */
function commit(next: UserData): boolean {
  state = next;
  let ok = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    persistError = null;
  } catch {
    ok = false;
    persistError = "Trình duyệt không cho phép lưu dữ liệu. Thay đổi chỉ còn trong phiên này.";
  }
  emit();
  return ok;
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => DEFAULT_USER_DATA;

export function useUserData<T>(selector: (d: UserData) => T): T {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return selector(data);
}

export const getUserData = getSnapshot;
export const getPersistError = () => persistError;

const toggleIn = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];

export type ListKey = "favorites" | "wantToTry" | "tried";

export const userActions = {
  toggle(list: ListKey, foodId: string): boolean {
    const s = getSnapshot();
    return commit({ ...s, [list]: toggleIn(s[list], foodId) });
  },
  markViewed(foodId: string) {
    const s = getSnapshot();
    const viewed = [
      { foodId, at: new Date().toISOString() },
      ...s.viewed.filter((v) => v.foodId !== foodId),
    ].slice(0, VIEWED_CAP);
    commit({ ...s, viewed });
  },
  pushSuggestion(foodId: string) {
    const s = getSnapshot();
    const recentSuggestions = [foodId, ...s.recentSuggestions.filter((x) => x !== foodId)].slice(
      0,
      RECENT_CAP,
    );
    commit({ ...s, recentSuggestions });
  },
  setPreferences(p: Partial<UserData["preferences"]>) {
    const s = getSnapshot();
    commit({ ...s, preferences: { ...s.preferences, ...p } });
  },
  saveJourney(j: FoodJourney): boolean {
    const s = getSnapshot();
    const journeys = [j, ...s.journeys.filter((x) => x.id !== j.id)];
    return commit({ ...s, journeys });
  },
  removeJourney(id: string) {
    const s = getSnapshot();
    commit({ ...s, journeys: s.journeys.filter((x) => x.id !== id) });
  },
  clear(part: "all" | "viewed" | "journeys" | ListKey) {
    const s = getSnapshot();
    if (part === "all") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* nothing stored */
      }
      state = DEFAULT_USER_DATA;
      emit();
      return;
    }
    commit({ ...s, [part]: [] });
  },
};
