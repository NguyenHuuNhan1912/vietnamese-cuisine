import { motion } from "motion/react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "react-router";
import type { Food } from "~/types";
import { MEAL_LABEL, REGION_LABEL } from "~/data/taxonomy";
import { FavoriteButton } from "~/shared/components/favorite-button";
import { FoodImage } from "~/shared/components/food-image";
import { PriceBadge } from "~/shared/components/ui";
import { Tilt } from "~/shared/motion/primitives";
import { cx } from "~/shared/utils/format";

/**
 * Food cards come in several layouts so sections never feel like the same
 * grid repeated: `portrait` (editorial card), `overlay` (full-bleed with text
 * on image, for bento), `compact` (rails), `row` (lists).
 */
export type FoodCardVariant = "portrait" | "overlay" | "compact" | "row";

interface Props {
  food: Food;
  variant?: FoodCardVariant;
  className?: string;
  sizes?: string;
  provinceName?: string;
  priority?: boolean;
  index?: number;
}

export function FoodCard({ variant = "portrait", ...p }: Props) {
  if (variant === "overlay") return <OverlayCard {...p} />;
  if (variant === "compact") return <CompactCard {...p} />;
  if (variant === "row") return <RowCard {...p} />;
  return <PortraitCard {...p} />;
}

function PortraitCard({ food, className, sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw", provinceName, priority }: Props) {
  return (
    <Tilt max={4} className={cx("group relative [transform-style:preserve-3d]", className)}>
      <Link
        to={`/mon/${food.slug}`}
        className="block rounded-[1.75rem] bg-paper-2/60 p-2.5 shadow-card transition-[box-shadow,background-color] duration-500 hover:bg-paper hover:shadow-lift"
      >
        <div className="relative">
          <FoodImage
            photo={food.image}
            sizes={sizes}
            priority={priority}
            className="aspect-[4/5] rounded-[1.35rem]"
            imgClassName="group-hover:scale-[1.07] transition-transform duration-[1200ms]"
          />
          <div className="pointer-events-none absolute inset-0 rounded-[1.35rem] bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <div className="absolute top-3 left-3 flex gap-1.5">
            <span className="rounded-full bg-paper/85 px-2.5 py-1 text-[0.68rem] font-semibold tracking-wide text-ink backdrop-blur">
              {REGION_LABEL[food.region]}
            </span>
          </div>
          <span className="absolute right-4 bottom-4 flex translate-y-3 items-center gap-1 text-sm font-medium text-cream opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            Xem món <ArrowUpRight size={16} />
          </span>
        </div>
        <div className="px-2.5 pt-4 pb-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="display text-[1.55rem] leading-[1.05]">{food.name}</h3>
            <PriceBadge price={food.priceRange} short className="mt-1 shrink-0" />
          </div>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{food.tagline}</p>
          {provinceName && (
            <p className="mt-3 flex items-center gap-1 text-xs text-ink-mute">
              <MapPin size={13} /> {provinceName}
            </p>
          )}
        </div>
      </Link>
      <FavoriteButton foodId={food.id} foodName={food.name} size="sm" className="absolute top-5 right-5 z-10" />
    </Tilt>
  );
}

function OverlayCard({ food, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority, index }: Props) {
  return (
    <div className={cx("group relative h-full", className)}>
      <Link
        to={`/mon/${food.slug}`}
        className="fixed-tone relative block h-full min-h-[260px] overflow-hidden rounded-[2rem] shadow-card transition-shadow duration-500 hover:shadow-lift"
      >
        <FoodImage
          photo={food.image}
          sizes={sizes}
          priority={priority}
          className="absolute inset-0"
          imgClassName="group-hover:scale-[1.06] transition-transform duration-[1400ms]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent transition-opacity duration-500 group-hover:from-black/90" />
        {index !== undefined && (
          <span className="display-italic absolute top-5 left-6 text-2xl text-paper/80">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-6 text-paper md:p-8">
          <p className="eyebrow text-turmeric-300">{REGION_LABEL[food.region]}</p>
          <h3 className="display mt-2 text-3xl md:text-4xl">{food.name}</h3>
          <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-out group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]">
            <p className="overflow-hidden text-sm leading-relaxed text-paper/80 md:max-w-md">
              <span className="block pt-2">{food.tagline}</span>
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <PriceBadge price={food.priceRange} short />
            <span className="text-xs text-paper/70">{food.mealTimes.map((m) => MEAL_LABEL[m]).join(" · ")}</span>
          </div>
        </div>
      </Link>
      <FavoriteButton foodId={food.id} foodName={food.name} size="sm" className="absolute top-5 right-5 z-10" />
    </div>
  );
}

function CompactCard({ food, className, sizes = "(min-width: 768px) 280px, 70vw" }: Props) {
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className={cx("group relative w-[68vw] sm:w-64 md:w-72", className)}>
      <Link to={`/mon/${food.slug}`} draggable={false} className="block">
        <FoodImage
          photo={food.image}
          sizes={sizes}
          className="aspect-[3/4] rounded-[1.5rem] shadow-card transition-shadow duration-500 group-hover:shadow-lift"
          imgClassName="group-hover:scale-[1.06] transition-transform duration-[1200ms]"
        />
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <h3 className="display text-xl leading-tight transition-colors group-hover:text-matcha-600">{food.name}</h3>
          <span className="shrink-0 text-xs font-semibold text-ink-mute tabular-nums">
            <PriceBadge price={food.priceRange} short className="bg-transparent px-0" />
          </span>
        </div>
        <p className="mt-1 line-clamp-1 text-sm text-ink-soft">{food.tagline}</p>
      </Link>
      <FavoriteButton foodId={food.id} foodName={food.name} size="sm" className="absolute top-3 right-3" />
    </motion.div>
  );
}

function RowCard({ food, className, provinceName }: Props) {
  return (
    <div className={cx("group relative", className)}>
      <Link
        to={`/mon/${food.slug}`}
        className="flex items-center gap-4 rounded-2xl p-2 pr-14 transition-colors duration-300 hover:bg-paper-2"
      >
        <FoodImage photo={food.image} sizes="96px" className="size-20 shrink-0 rounded-xl md:size-24" imgClassName="group-hover:scale-110 transition-transform duration-700" />
        <div className="min-w-0">
          <h3 className="display truncate py-[0.1em] text-xl leading-[1.2]">{food.name}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{food.tagline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-mute">
            <PriceBadge price={food.priceRange} short />
            {provinceName && (
              <span className="flex items-center gap-1">
                <MapPin size={12} /> {provinceName}
              </span>
            )}
          </div>
        </div>
      </Link>
      <FavoriteButton foodId={food.id} foodName={food.name} size="sm" variant="glass" className="absolute top-1/2 right-3 -translate-y-1/2" />
    </div>
  );
}
