import { useCallback, useEffect, useRef, useState } from "react";
import type { BudgetId, Food, MealTime, RegionId } from "~/types";
import { recommend, surprise } from "~/services/recommendation";
import { getUserData, userActions } from "~/services/storage/user-store";

export interface SuggestCriteria {
  meal: MealTime | null;
  region: RegionId | null;
  budget: BudgetId;
}

export type SuggestionState =
  | { status: "idle" }
  | { status: "shuffling"; mode: "suggest" | "surprise" }
  | { status: "result"; food: Food; mode: "suggest" | "surprise"; pool: number; criteria: SuggestCriteria }
  | { status: "empty"; criteria: SuggestCriteria }
  | { status: "exhausted"; pool: number; criteria: SuggestCriteria };

const SHUFFLE_MS = 900;

/**
 * Orchestrates "Hôm nay ăn gì?": filters strictly by the user's criteria,
 * remembers what was shown this session so "đổi món khác" never repeats,
 * and plays a short shuffle before revealing (skipped for reduced motion).
 */
export function useSuggestion(foods: Food[], reduceMotion: boolean) {
  const [state, setState] = useState<SuggestionState>({ status: "idle" });
  const shown = useRef<string[]>([]);
  const lastKey = useRef<string>("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const reveal = useCallback(
    (next: SuggestionState, mode: "suggest" | "surprise") => {
      if (timer.current) clearTimeout(timer.current);
      if (reduceMotion) {
        setState(next);
        return;
      }
      setState({ status: "shuffling", mode });
      timer.current = setTimeout(() => setState(next), SHUFFLE_MS);
    },
    [reduceMotion],
  );

  const suggest = useCallback(
    (criteria: SuggestCriteria, opts: { another?: boolean; restart?: boolean } = {}) => {
      const key = JSON.stringify(criteria);
      if (key !== lastKey.current || opts.restart) shown.current = [];
      lastKey.current = key;
      const user = getUserData();
      const res = recommend(
        foods,
        { meal: criteria.meal, region: criteria.region, budget: criteria.budget },
        {
          favorites: user.favorites,
          recent: user.recentSuggestions,
          preferredRegion: user.preferences.region,
          exclude: opts.another ? shown.current : [],
        },
      );
      if (res.kind === "empty") return reveal({ status: "empty", criteria }, "suggest");
      if (res.kind === "exhausted") return reveal({ status: "exhausted", pool: res.pool, criteria }, "suggest");
      shown.current = [...shown.current, res.food.id];
      userActions.pushSuggestion(res.food.id);
      userActions.setPreferences({ budget: criteria.budget });
      reveal({ status: "result", food: res.food, mode: "suggest", pool: res.pool, criteria }, "suggest");
    },
    [foods, reveal],
  );

  const surpriseMe = useCallback(
    (criteria: SuggestCriteria) => {
      const current = state.status === "result" ? [state.food.id] : [];
      const food = surprise(foods, [...current, ...getUserData().recentSuggestions.slice(0, 5)]);
      if (!food) return;
      userActions.pushSuggestion(food.id);
      reveal({ status: "result", food, mode: "surprise", pool: foods.length, criteria }, "surprise");
    },
    [foods, reveal, state],
  );

  const reset = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setState({ status: "idle" });
  }, []);

  return { state, suggest, surpriseMe, reset };
}
