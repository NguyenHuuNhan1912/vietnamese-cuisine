import { Link } from "react-router";
import type { Food } from "~/types";
import { StarMark } from "~/shared/components/brand";
import { cx } from "~/shared/utils/format";

/** Endless ticker of dish names — CSS-only, pauses on hover, stops for reduced motion. */
export function Marquee({ foods, className, reverse = false }: { foods: Food[]; className?: string; reverse?: boolean }) {
  const items = [...foods, ...foods];
  return (
    <div className={cx("group relative overflow-hidden py-5", className)}>
      <div
        className={cx(
          "flex w-max animate-marquee items-center gap-8 group-hover:[animation-play-state:paused]",
          reverse && "[animation-direction:reverse]",
        )}
        style={{ ["--marquee-duration" as string]: `${foods.length * 3.2}s` }}
      >
        {items.map((f, i) => (
          <Link
            key={`${f.id}-${i}`}
            to={`/mon/${f.slug}`}
            tabIndex={i >= foods.length ? -1 : 0}
            aria-hidden={i >= foods.length}
            className="flex items-center gap-8 whitespace-nowrap"
          >
            <span className="display text-4xl transition-colors hover:text-matcha-500 md:text-6xl">{f.name}</span>
            <StarMark className="w-7 shrink-0 text-matcha-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
