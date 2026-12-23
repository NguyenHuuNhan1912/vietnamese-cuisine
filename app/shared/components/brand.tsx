import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router";
import { cx } from "~/shared/utils/format";

/** Five-pointed star centred at (cx, cy) with outer radius r. */
function starPoints(cx0: number, cy0: number, r: number): string {
  const inner = r * 0.382;
  return Array.from({ length: 10 }, (_, i) => {
    const rr = i % 2 === 0 ? r : inner;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    return `${(cx0 + rr * Math.cos(a)).toFixed(3)},${(cy0 + rr * Math.sin(a)).toFixed(3)}`;
  }).join(" ");
}

const STAR = starPoints(15, 10, 6);

/** National flag of Viet Nam (2:3, red field, yellow five-pointed star). */
export function VietnamFlag({
  className,
  title = "Quốc kỳ Việt Nam",
  wave = false,
}: {
  className?: string;
  title?: string;
  wave?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 30 20"
      role="img"
      aria-label={title}
      className={cx("overflow-visible", className)}
      animate={wave && !reduce ? { skewY: [0, -2.5, 0, 2.5, 0] } : undefined}
      transition={wave ? { duration: 3.6, repeat: Infinity, ease: "easeInOut" } : undefined}
    >
      <rect width="30" height="20" rx="1.6" fill="var(--color-flag-red)" />
      <polygon points={STAR} fill="var(--color-flag-yellow)" />
      <rect width="30" height="20" rx="1.6" fill="url(#flag-sheen)" opacity="0.35" />
      <defs>
        <linearGradient id="flag-sheen" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
        </linearGradient>
      </defs>
    </motion.svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Ẩm thực Việt Nam — Trang chủ"
      className={cx("group flex items-center gap-2.5", className)}
    >
      <span className="relative block w-9 shrink-0 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-rotate-6 group-hover:scale-110">
        <VietnamFlag className="w-full drop-shadow-sm" wave />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cx(
            "display text-[1.35rem] font-semibold tracking-tight",
            inverted ? "text-paper" : "text-ink",
          )}
        >
          Ẩm thực <span className="display-italic font-normal text-matcha-500">Việt Nam</span>
        </span>
        <span
          className={cx(
            "mt-0.5 text-[0.58rem] font-medium tracking-[0.28em] uppercase",
            inverted ? "text-paper/60" : "text-ink-mute",
          )}
        >
          Hôm nay ăn gì?
        </span>
      </span>
    </Link>
  );
}

/** Decorative five-pointed star used as an ornament across the site. */
export function StarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden className={className}>
      <polygon points={STAR} fill="currentColor" />
    </svg>
  );
}
