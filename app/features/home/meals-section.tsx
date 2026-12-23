import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Food, MealTime } from "~/types";
import { MEAL_TIMES } from "~/data/taxonomy";
import { MEAL_ICON } from "~/features/food/meal-selector";
import { FoodImage } from "~/shared/components/food-image";
import { PriceBadge } from "~/shared/components/ui";
import { ClipReveal, Parallax, Reveal, SplitHeading } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

const COPY: Record<MealTime, { title: string; body: string }> = {
  sang: {
    title: "Bữa sáng vỉa hè",
    body: "Bát phở nóng, ổ bánh mì giòn hay đĩa bánh cuốn mỏng — người Việt bắt đầu ngày mới bằng những món nước, món bánh nhanh gọn ngay trên vỉa hè.",
  },
  trua: {
    title: "Bữa trưa no lòng",
    body: "Cơm tấm, bún chả hay mì Quảng: những món đủ chất để đi tiếp nửa ngày còn lại, thường gắn với một quán quen gần chỗ làm.",
  },
  chieu: {
    title: "Ăn vặt buổi chiều",
    body: "Khi nắng dịu là lúc của bánh bèo, bánh tráng trộn, chè và một ly cà phê — những món nhỏ để trò chuyện lâu hơn.",
  },
  toi: {
    title: "Bữa tối quây quần",
    body: "Buổi tối thong thả hơn: nồi lẩu sôi lăn tăn, đĩa nướng thơm khói hay những món đặc sản để cả nhà, cả nhóm bạn ngồi lại với nhau.",
  },
};

export function MealsSection({ byMeal }: { byMeal: Record<MealTime, Food[]> }) {
  const [active, setActive] = useState<MealTime>("sang");
  const current = MEAL_TIMES.find((m) => m.id === active)!;
  const ActiveIcon = MEAL_ICON[active];

  return (
    <section id="bua-an" className="relative mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32" aria-labelledby="meals-title">
      <div className="mb-16 max-w-3xl md:mb-20">
        <p className="eyebrow mb-4 flex items-center gap-3 text-matcha-600">
          <span className="h-px w-8 bg-current" /> Khám phá theo bữa ăn
        </p>
        <SplitHeading
          lines={["Bốn bữa, bốn nhịp", <span key="b" className="display-italic text-matcha-500">của một ngày Việt.</span>]}
          className="display text-5xl md:text-7xl"
        />
        <span id="meals-title" className="sr-only">Khám phá theo bữa ăn</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* sticky clock */}
        <div className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-32">
            <div className="fixed-tone relative overflow-hidden rounded-[2rem] bg-ink p-8 text-paper">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.45, ease: EASE.outExpo }}
                >
                  <ActiveIcon size={28} className="text-turmeric-300" />
                  <p className="display mt-6 text-7xl tabular-nums">{current.hours.split(" ")[0]}</p>
                  <p className="display-italic mt-2 text-3xl text-paper/85">{COPY[active].title}</p>
                  <p className="mt-1 text-sm text-paper/50">{current.english} · {current.hours}</p>
                </motion.div>
              </AnimatePresence>
              <ol className="mt-10 flex gap-2" aria-label="Tiến trình các bữa">
                {MEAL_TIMES.map((m) => (
                  <li key={m.id} className="h-1 flex-1 overflow-hidden rounded-full bg-paper/15">
                    <motion.span
                      className="block h-full bg-turmeric-400"
                      animate={{ width: MEAL_TIMES.findIndex((x) => x.id === m.id) <= MEAL_TIMES.findIndex((x) => x.id === active) ? "100%" : "0%" }}
                      transition={{ duration: 0.6, ease: EASE.outExpo }}
                    />
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="space-y-24 lg:col-span-8 lg:space-y-40">
          {MEAL_TIMES.map((m, i) => (
            <motion.article
              key={m.id}
              onViewportEnter={() => setActive(m.id)}
              viewport={{ amount: 0.5 }}
              aria-labelledby={`meal-${m.id}`}
            >
              <MealPanel meal={m.id} foods={byMeal[m.id]} index={i} />
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

function MealPanel({ meal, foods, index }: { meal: MealTime; foods: Food[]; index: number }) {
  const [hero, second, ...rest] = foods;
  const info = MEAL_TIMES.find((m) => m.id === meal)!;
  const dark = meal === "toi";
  if (!hero) return null;

  const header = (
    <div className={cx("max-w-xl", dark && "text-paper")}>
      <p className={cx("eyebrow flex items-center gap-2 lg:hidden", dark ? "text-turmeric-300" : "text-matcha-600")}>
        {info.label} · {info.hours}
      </p>
      <h3 id={`meal-${meal}`} className="display mt-3 text-4xl md:text-5xl">
        <span className={cx("display-italic mr-3", dark ? "text-turmeric-300" : "text-matcha-500")}>0{index + 1}</span>
        {COPY[meal].title}
      </h3>
      <p className={cx("mt-4 leading-relaxed", dark ? "text-paper/70" : "text-ink-soft")}>{COPY[meal].body}</p>
    </div>
  );

  const list = (
    <ul className="mt-8 grid gap-1 sm:grid-cols-2">
      {[second, ...rest].filter(Boolean).slice(0, 4).map((f) => (
        <li key={f.id}>
          <Link
            to={`/mon/${f.slug}`}
            className={cx(
              "group flex items-center gap-3 rounded-2xl p-2 transition-colors",
              dark ? "hover:bg-paper/10" : "hover:bg-paper-2",
            )}
          >
            <FoodImage photo={f.image} sizes="64px" className="size-14 shrink-0 rounded-xl" />
            <span className="min-w-0 flex-1">
              <span className={cx("block truncate font-semibold", dark ? "text-paper" : "text-ink")}>{f.name}</span>
              <span className={cx("block truncate text-xs", dark ? "text-paper/55" : "text-ink-mute")}>{f.tagline}</span>
            </span>
            <ArrowRight size={16} className={cx(dark ? "text-paper" : "text-ink", "-translate-x-2 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100")} />
          </Link>
        </li>
      ))}
    </ul>
  );

  const more = (
    <Link
      to={`/kham-pha?bua=${meal}`}
      className={cx(
        "group mt-6 inline-flex items-center gap-2 border-b pb-1 font-medium",
        dark ? "border-paper/30 text-paper hover:border-turmeric-300 hover:text-turmeric-300" : "border-ink/30 hover:border-matcha-500 hover:text-matcha-600",
      )}
    >
      Xem tất cả món {info.label.toLowerCase()}
      <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
    </Link>
  );

  const bigImage = (cls: string, dir: "up" | "left" | "right" | "down", sizes: string) => (
    <Link to={`/mon/${hero.slug}`} className="group relative block" aria-label={hero.name}>
      <ClipReveal direction={dir} className={cx("overflow-hidden", cls)}>
        <Parallax offset={30} className="h-full">
          <FoodImage photo={hero.image} sizes={sizes} className="h-[115%] w-full -translate-y-[6%]" imgClassName="group-hover:scale-105 transition-transform duration-[1400ms]" />
        </Parallax>
      </ClipReveal>
      <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-paper/90 px-3 py-1.5 text-sm font-semibold text-ink backdrop-blur">
        {hero.name} <PriceBadge price={hero.priceRange} short className="bg-turmeric-300" />
      </span>
    </Link>
  );

  // Four deliberately different compositions
  if (meal === "sang")
    return (
      <div className="grid items-end gap-8 md:grid-cols-[1.15fr_1fr]">
        {bigImage("aspect-[4/5] rounded-t-[999px] rounded-b-[2rem]", "up", "(min-width: 1024px) 35vw, 90vw")}
        <div>
          {header}
          {list}
          {more}
        </div>
      </div>
    );

  if (meal === "trua")
    return (
      <div>
        {bigImage("aspect-[16/9] rounded-[2rem]", "left", "(min-width: 1024px) 60vw, 100vw")}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {header}
          <div>
            {list}
            {more}
          </div>
        </div>
      </div>
    );

  if (meal === "chieu")
    return (
      <div className="grid gap-8 md:grid-cols-[1fr_1.1fr]">
        <div className="md:pt-20">
          {header}
          {list}
          {more}
        </div>
        <div className="relative">
          {bigImage("aspect-[3/4] rounded-[2rem] -rotate-2", "right", "(min-width: 1024px) 32vw, 90vw")}
          {second && (
            <Reveal delay={0.3} className="absolute -bottom-10 -left-6 hidden w-2/5 rotate-3 md:block">
              <Link to={`/mon/${second.slug}`} aria-label={second.name}>
                <FoodImage photo={second.image} sizes="15vw" className="aspect-square rounded-full shadow-lift ring-8 ring-paper" />
              </Link>
            </Reveal>
          )}
        </div>
      </div>
    );

  return (
    <div className="fixed-tone grain relative overflow-hidden rounded-[2.5rem] bg-lacquer p-6 md:p-10">
      <div aria-hidden className="absolute -top-20 -right-20 size-80 rounded-full bg-matcha-500/30 blur-3xl" />
      <div className="relative z-10 grid gap-8 md:grid-cols-[1fr_1fr]">
        <div>
          {header}
          {list}
          {more}
        </div>
        {bigImage("aspect-[4/5] rounded-[1.75rem]", "down", "(min-width: 1024px) 30vw, 90vw")}
      </div>
    </div>
  );
}
