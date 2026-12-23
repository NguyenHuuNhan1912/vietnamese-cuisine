import { useCallback, useSyncExternalStore } from "react";

/**
 * Light / dark theme. The choice lives in its own localStorage key (not the
 * versioned user store) so the tiny boot script in <head> can read it before
 * first paint and avoid a flash of the wrong theme.
 */

export type ThemePref = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const KEY = "vietnamese-cuisine:theme";
const EVENT = "vietnamese-cuisine:theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Browser UI colour per theme — matches `--color-paper`. */
export const THEME_COLOR: Record<ResolvedTheme, string> = { light: "#f3f1e7", dark: "#0f1410" };

/** Runs inline in <head> before the app boots. Keep in sync with `apply()`. */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(KEY)});var d=p==="dark"||(p!=="light"&&window.matchMedia(${JSON.stringify(DARK_QUERY)}).matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?${JSON.stringify(THEME_COLOR.dark)}:${JSON.stringify(THEME_COLOR.light)});}catch(e){}})();`;

const isPref = (v: string | null): v is ThemePref => v === "light" || v === "dark" || v === "system";

function readPref(): ThemePref {
  try {
    const v = window.localStorage.getItem(KEY);
    return isPref(v) ? v : "system";
  } catch {
    return "system";
  }
}

function resolve(pref: ThemePref): ResolvedTheme {
  if (pref !== "system") return pref;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function apply(theme: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

function subscribe(cb: () => void) {
  const mql = window.matchMedia(DARK_QUERY);
  const onSystem = () => {
    if (readPref() === "system") apply(resolve("system"));
    cb();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    apply(resolve(readPref()));
    cb();
  };
  mql.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, cb);
  return () => {
    mql.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, cb);
  };
}

export function useTheme() {
  const pref = useSyncExternalStore(subscribe, readPref, () => "system" as ThemePref);
  const resolved = useSyncExternalStore(
    subscribe,
    () => resolve(readPref()),
    () => "light" as ResolvedTheme,
  );

  const setPref = useCallback((next: ThemePref) => {
    try {
      if (next === "system") window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, next);
    } catch {
      // storage unavailable (private mode): still switch for this page view
    }
    const root = document.documentElement;
    root.classList.add("theme-switching");
    apply(next === "system" ? resolve("system") : next);
    window.dispatchEvent(new Event(EVENT));
    // let one frame paint without transitions so every surface flips together
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => root.classList.remove("theme-switching")));
  }, []);

  return { pref, resolved, setPref };
}
