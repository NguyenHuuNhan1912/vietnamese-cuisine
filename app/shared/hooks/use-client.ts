import { useEffect, useState, useSyncExternalStore } from "react";
import type { MealTime } from "~/types";
import { MEAL_TIMES } from "~/data/taxonomy";

const noop = () => () => {};

/** True only after hydration — gate browser-only rendering with it. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function mealForHour(hour: number): MealTime {
  const h = hour < 4 ? hour + 24 : hour;
  return MEAL_TIMES.find((m) => h >= m.range[0] && h < m.range[1])?.id ?? "toi";
}

const GREETINGS: Record<MealTime, string> = {
  sang: "Chào buổi sáng! Bắt đầu ngày mới với món gì nhỉ?",
  trua: "Đến giờ ăn trưa rồi!",
  chieu: "Một chút đồ ăn vặt nhé?",
  toi: "Tối nay khám phá món ngon nào?",
};

/**
 * Greeting based on the browser's local time. Returns null before mount so
 * the pre-rendered HTML never disagrees with the client clock.
 */
export function useGreeting(): { meal: MealTime; text: string; time: string } | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  const meal = mealForHour(now.getHours());
  const time = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(now);
  return { meal, text: GREETINGS[meal], time };
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
