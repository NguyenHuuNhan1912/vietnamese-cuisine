import type { PriceRange } from "~/types";

const vnd = new Intl.NumberFormat("vi-VN");

export const formatVnd = (n: number) => `${vnd.format(n)}đ`;

/** "40.000 – 70.000đ" or "từ 300.000đ / kg" */
export function formatPrice(p: PriceRange): string {
  const range =
    p.min === p.max ? formatVnd(p.min) : `${vnd.format(p.min)} – ${vnd.format(p.max)}đ`;
  return p.unit ? `${range} / ${p.unit}` : range;
}

/** Compact "40–70k" for badges. */
export function formatPriceShort(p: PriceRange): string {
  const k = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}tr` : `${Math.round(n / 1000)}k`);
  return p.min === p.max ? k(p.min) : `${k(p.min)}–${k(p.max)}`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0).replace(".", ",")} km`;
}

/** Lowercase, strip Vietnamese diacritics (đ → d) for forgiving search. */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatDateVi(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export const todayIso = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");
