import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowUpRight, Dices, MapPin, RotateCcw, Shuffle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/roulette";
import type { BudgetId, Food, MealTime, RegionId } from "~/types";
import { BUDGETS, MEAL_TIMES, REGION_LABEL } from "~/data/taxonomy";
import { MEAL_ICON } from "~/features/food/meal-selector";
import { getCatalog } from "~/services/catalog-service";
import { filterFoods, type FoodFilter } from "~/services/food-query";
import { userActions } from "~/services/storage/user-store";
import { FavoriteButton } from "~/shared/components/favorite-button";
import { FoodImage, photoUrl } from "~/shared/components/food-image";
import { Button, ButtonLink, Chip, EmptyState, PriceBadge } from "~/shared/components/ui";
import { useMediaQuery } from "~/shared/hooks/use-client";
import { SplitHeading } from "~/shared/motion/primitives";
import { EASE, SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Vòng quay món ăn",
    description: "Để chiếc bụng quyết định! Quay vòng quay chọn món ăn Việt Nam theo miền, theo bữa hoặc theo ngân sách.",
  });

export async function clientLoader() {
  const catalog = await getCatalog();
  return { foods: catalog.foods, provinceById: catalog.provinceById };
}


type Mode = "all" | "region" | "meal" | "budget";
const MODES: { id: Mode; label: string }[] = [
  { id: "all", label: "Tất cả món" },
  { id: "region", label: "Theo miền" },
  { id: "meal", label: "Theo bữa" },
  { id: "budget", label: "Theo ngân sách" },
];

const SLICES = 10;
const WEDGE_COLORS = ["#5f8b2e", "#f2c14e", "#2f4f1d", "#e9e2cc", "#46681f", "#f6dc8c", "#2f7565", "#fff5e1"];
const WEDGE_TEXT = ["#fff8ec", "#1b1410", "#fff8ec", "#1b1410", "#fff8ec", "#1b1410", "#fff8ec", "#1b1410"];

/** Fisher–Yates sample, so every spin set is a fair draw from the matching pool. */
function sample<T>(list: T[], n: number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Point on a circle, angle measured clockwise from 12 o'clock. */
const polar = (r: number, deg: number): [number, number] => {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)];
};

function wedgePath(i: number, n: number, r: number) {
  const s = 360 / n;
  const [x0, y0] = polar(r, i * s);
  const [x1, y1] = polar(r, (i + 1) * s);
  return `M0 0 L${x0} ${y0} A${r} ${r} 0 ${s > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
}

const shortName = (name: string) => (name.length > 12 ? `${name.slice(0, 11).trimEnd()}…` : name);

export default function Roulette({ loaderData }: Route.ComponentProps) {
  const { foods, provinceById } = loaderData;
  const [mode, setMode] = useState<Mode>("all");
  const [region, setRegion] = useState<RegionId>("bac");
  const [meal, setMeal] = useState<MealTime>("sang");
  const [budget, setBudget] = useState<BudgetId>("duoi-50");

  const filter: FoodFilter = useMemo(() => {
    if (mode === "region") return { region };
    if (mode === "meal") return { meal };
    if (mode === "budget") return { budget };
    return {};
  }, [mode, region, meal, budget]);

  const pool = useMemo(() => filterFoods(foods, filter), [foods, filter]);
  const [wheel, setWheel] = useState<Food[]>([]);
  const [winner, setWinner] = useState<Food | null>(null);
  const [spinning, setSpinning] = useState(false);
  const rotation = useMotionValue(0);
  const reduce = useReducedMotion();
  // On narrow screens names are illegible on the wheel — show bigger photos instead.
  const wide = useMediaQuery("(min-width: 640px)");
  const thumbR = wide ? (wheel.length > 8 ? 10 : 12) : 15;
  const thumbAt = wide ? 70 : 64;
  const resultRef = useRef<HTMLDivElement>(null);

  // A new criterion → new set of dishes on the wheel.
  useEffect(() => {
    setWheel(sample(pool, SLICES));
    setWinner(null);
  }, [pool]);

  const reshuffle = () => {
    if (spinning) return;
    setWheel(sample(pool, SLICES));
    setWinner(null);
  };

  const spin = async () => {
    if (spinning || wheel.length < 2) return;
    setSpinning(true);
    setWinner(null);
    const index = Math.floor(Math.random() * wheel.length);
    const slice = 360 / wheel.length;
    const jitter = (Math.random() - 0.5) * slice * 0.6;
    const target = index * slice + slice / 2 + jitter;
    const current = rotation.get();
    const delta = (((360 - target - current) % 360) + 360) % 360;
    const end = current + (reduce ? 0 : 360 * 6) + delta;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
    await animate(rotation, end, {
      duration: reduce ? 0.3 : 4.6,
      ease: [0.12, 0.7, 0.08, 1],
    });
    const food = wheel[index];
    setWinner(food);
    userActions.pushSuggestion(food.id);
    setSpinning(false);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([8, 40, 16]);
    requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }));
  };

  const provinceNames = (f: Food) =>
    f.provinces
      .map((id) => provinceById.get(id)?.name)
      .filter((x): x is string => Boolean(x))
      .slice(0, 3)
      .join(", ");

  return (
    <div className="relative overflow-hidden pt-28 pb-24 md:pt-36">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,var(--color-turmeric-200),transparent_60%)] opacity-30" />
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        <header className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow mb-5 flex items-center gap-3 text-matcha-600">
              <Dices size={16} /> Vòng quay món ăn
            </p>
            <SplitHeading
              as="h1"
              animateOnMount
              lines={["Để chiếc bụng", <span key="i" className="display-italic text-matcha-500">quyết định!</span>]}
              className="display text-[clamp(3rem,8vw,7rem)] leading-[0.92]"
            />
          </div>
          <p className="max-w-md text-lg leading-relaxed text-ink-soft lg:justify-self-end">
            Chọn cách quay, bấm nút giữa vòng và để may mắn lo phần còn lại. Mọi món trên vòng quay đều có trong thực đơn
            của chúng tôi, kèm giá tham khảo và nơi xuất xứ.
          </p>
        </header>

        {/* Modes */}
        <div className="mt-12 flex flex-col gap-4 rounded-[2rem] bg-paper-2/70 p-3 md:flex-row md:items-center md:justify-between">
          <div role="tablist" aria-label="Chế độ quay" className="no-scrollbar flex gap-1 overflow-x-auto">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={mode === m.id}
                disabled={spinning}
                onClick={() => setMode(m.id)}
                className={cx(
                  "relative h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition-colors",
                  mode === m.id ? "text-paper" : "text-ink-soft hover:text-ink",
                )}
              >
                {mode === m.id && (
                  <motion.span layoutId="roulette-mode" className="absolute inset-0 rounded-full bg-ink" transition={SPRING.snappy} />
                )}
                <span className="relative">{m.label}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.25 }}
              className="no-scrollbar flex gap-2 overflow-x-auto px-1"
            >
              {mode === "region" &&
                (["bac", "trung", "nam"] as const).map((r) => (
                  <Chip key={r} active={region === r} onClick={() => setRegion(r)} disabled={spinning}>
                    {REGION_LABEL[r]}
                  </Chip>
                ))}
              {mode === "meal" &&
                MEAL_TIMES.map((m) => {
                  const Icon = MEAL_ICON[m.id];
                  return (
                    <Chip key={m.id} active={meal === m.id} onClick={() => setMeal(m.id)} disabled={spinning}>
                      <Icon size={15} className="inline" /> {m.label}
                    </Chip>
                  );
                })}
              {mode === "budget" &&
                BUDGETS.filter((b) => b.id !== "any").map((b) => (
                  <Chip key={b.id} active={budget === b.id} onClick={() => setBudget(b.id)} disabled={spinning}>
                    {b.label}
                  </Chip>
                ))}
              {mode === "all" && <p className="px-3 py-2 text-sm text-ink-soft">Mọi món, mọi miền, mọi bữa.</p>}
            </motion.div>
          </AnimatePresence>
        </div>

        {pool.length < 2 ? (
          <EmptyState
            className="mt-10"
            title={pool.length === 0 ? "Chưa có món phù hợp" : "Chỉ có một món phù hợp"}
            body={
              pool.length === 0
                ? "Không có món nào khớp lựa chọn này. Hãy đổi tiêu chí khác."
                : `Với lựa chọn này chỉ có “${pool[0].name}”, không cần quay đâu!`
            }
            action={
              pool.length === 1 ? (
                <ButtonLink to={`/mon/${pool[0].slug}`} tone="matcha" arrow>
                  Xem {pool[0].name}
                </ButtonLink>
              ) : (
                <Button tone="outline" onClick={() => setMode("all")}>
                  Quay tất cả món
                </Button>
              )
            }
          />
        ) : (
          <div className="mt-12 grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
            {/* Wheel */}
            <div className="relative mx-auto w-full max-w-[560px]">
              <div aria-hidden className="absolute -inset-6 rounded-full bg-[conic-gradient(from_0deg,var(--color-matcha-500),var(--color-turmeric-400),var(--color-herb-500),var(--color-matcha-500))] opacity-20 blur-3xl" />
              {/* pointer */}
              <motion.div
                aria-hidden
                className="fixed-tone absolute -top-3 left-1/2 z-20 -translate-x-1/2 drop-shadow-lg"
                animate={spinning && !reduce ? { rotate: [0, -14, 0, -10, 0] } : { rotate: 0 }}
                transition={spinning ? { duration: 0.35, repeat: Infinity } : { duration: 0.2 }}
                style={{ originY: 0.2 }}
              >
                <svg width="44" height="56" viewBox="0 0 44 56">
                  <path d="M22 54 L4 14 A20 20 0 1 1 40 14 Z" fill="var(--color-ink)" />
                  <circle cx="22" cy="18" r="7" fill="var(--color-flag-yellow)" />
                </svg>
              </motion.div>

              <div className="fixed-tone relative aspect-square rounded-full bg-ink p-3 shadow-lift">
                <motion.svg
                  viewBox="-100 -100 200 200"
                  className="size-full"
                  style={{ rotate: rotation }}
                  role="img"
                  aria-label={`Vòng quay gồm ${wheel.length} món: ${wheel.map((f) => f.name).join(", ")}`}
                >
                  <defs>
                    {wheel.map((f, i) => {
                      const [cx0, cy0] = polar(thumbAt, (i + 0.5) * (360 / wheel.length));
                      return (
                        <clipPath key={f.id} id={`thumb-${i}`}>
                          <circle cx={cx0} cy={cy0} r={thumbR} />
                        </clipPath>
                      );
                    })}
                  </defs>
                  {wheel.map((f, i) => {
                    const s = 360 / wheel.length;
                    const mid = (i + 0.5) * s;
                    const [tx, ty] = polar(thumbAt, mid);
                    const r = thumbR;
                    const color = i % WEDGE_COLORS.length;
                    return (
                      <g key={f.id}>
                        <path d={wedgePath(i, wheel.length, 98)} fill={WEDGE_COLORS[color]} stroke="var(--color-ink)" strokeWidth="0.8" />
                        <image
                          href={photoUrl(f.image, 330)}
                          x={tx - r}
                          y={ty - r}
                          width={r * 2}
                          height={r * 2}
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={`url(#thumb-${i})`}
                        />
                        <circle cx={tx} cy={ty} r={r} fill="none" stroke={WEDGE_TEXT[color]} strokeOpacity="0.7" strokeWidth="0.8" />
                        {wide && (
                        <g transform={`rotate(${mid})`}>
                          <text
                            x={0}
                            y={-57}
                            transform={`rotate(-90 0 -57)`}
                            textAnchor="end"
                            dominantBaseline="middle"
                            fill={WEDGE_TEXT[color]}
                            style={{ fontSize: wheel.length > 8 ? 5.4 : 6.2, fontWeight: 600, fontFamily: "var(--font-sans)" }}
                          >
                            {shortName(f.name)}
                          </text>
                        </g>
                        )}
                      </g>
                    );
                  })}
                  {Array.from({ length: wheel.length }, (_, i) => {
                    const [x, y] = polar(94, i * (360 / wheel.length));
                    return <circle key={i} cx={x} cy={y} r="1.6" fill="var(--color-flag-yellow)" />;
                  })}
                </motion.svg>

                <motion.button
                  type="button"
                  onClick={spin}
                  disabled={spinning}
                  whileHover={spinning ? undefined : { scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING.bouncy}
                  className="absolute top-1/2 left-1/2 z-10 grid size-20 -translate-1/2 place-items-center rounded-full bg-matcha-500 text-paper shadow-[0_0_0_6px_var(--color-ink),0_0_0_10px_var(--color-flag-yellow)] outline-none focus-visible:ring-4 focus-visible:ring-matcha-300 disabled:cursor-wait md:size-24"
                  aria-label={spinning ? "Đang quay" : "Quay vòng quay"}
                >
                  <span className="flex flex-col items-center">
                    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                      <path
                        fill="var(--color-flag-yellow)"
                        d="M12 2l2.6 7.4H22l-6 4.6 2.3 7.4L12 16.8 5.7 21.4 8 14 2 9.4h7.4z"
                      />
                    </svg>
                    <span className="mt-0.5 text-sm font-bold tracking-wider uppercase">{spinning ? "…" : "Quay"}</span>
                  </span>
                </motion.button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm text-ink-soft">
                <span>
                  {wheel.length} món trên vòng quay · chọn ngẫu nhiên từ {pool.length} món phù hợp
                </span>
                {pool.length > wheel.length && (
                  <Button tone="ghost" size="sm" onClick={reshuffle} disabled={spinning}>
                    <Shuffle size={15} /> Đổi bộ món
                  </Button>
                )}
              </div>
            </div>

            {/* Result */}
            <div ref={resultRef} tabIndex={-1} aria-live="polite" className="outline-none">
              <AnimatePresence mode="wait">
                {winner ? (
                  <motion.article
                    key={winner.id}
                    initial={{ opacity: 0, y: 30, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: EASE.outExpo }}
                    className="overflow-hidden rounded-[2.25rem] bg-paper shadow-lift ring-1 ring-line"
                  >
                    <div className="relative">
                      <motion.div initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, ease: EASE.outExpo }}>
                        <FoodImage photo={winner.image} sizes="(min-width:1024px) 40vw, 92vw" className="aspect-[16/10]" priority />
                      </motion.div>
                      <span className="absolute top-4 left-4 rounded-full bg-paper/90 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                        🎉 Chiếc bụng đã chọn
                      </span>
                      <FavoriteButton foodId={winner.id} foodName={winner.name} className="absolute top-4 right-4" />
                    </div>
                    <div className="p-6 md:p-8">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-mute">
                        <span className="rounded-full bg-paper-2 px-2.5 py-1">{REGION_LABEL[winner.region]}</span>
                        <PriceBadge price={winner.priceRange} />
                      </div>
                      <h2 className="display mt-4 text-4xl md:text-5xl">{winner.name}</h2>
                      <p className="mt-2 text-lg text-matcha-600 italic">{winner.tagline}</p>
                      <p className="mt-4 line-clamp-4 leading-relaxed text-ink-soft">{winner.description}</p>
                      {provinceNames(winner) && (
                        <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
                          <MapPin size={15} className="text-matcha-500" /> {provinceNames(winner)}
                        </p>
                      )}
                      <div className="mt-7 flex flex-wrap gap-3">
                        <ButtonLink to={`/mon/${winner.slug}`} tone="matcha" arrow>
                          Xem chi tiết
                        </ButtonLink>
                        <Button tone="outline" onClick={spin} disabled={spinning}>
                          <RotateCcw size={17} /> Quay lại
                        </Button>
                      </div>
                    </div>
                  </motion.article>
                ) : (
                  <motion.div
                    key={spinning ? "spinning" : "idle"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-[2.25rem] border border-dashed border-line p-8 md:p-12"
                  >
                    <p className="eyebrow text-matcha-600">{spinning ? "Đang quay…" : "Sẵn sàng"}</p>
                    <p className="display mt-4 text-4xl leading-tight md:text-5xl">
                      {spinning ? (
                        <>
                          Bụng đang <span className="display-italic text-matcha-500">suy nghĩ</span>…
                        </>
                      ) : (
                        <>
                          Bấm <span className="display-italic text-matcha-500">Quay</span> để xem hôm nay ăn gì.
                        </>
                      )}
                    </p>
                    <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {wheel.slice(0, 6).map((f) => (
                        <li key={f.id}>
                          <Link to={`/mon/${f.slug}`} className="group flex items-center gap-2 rounded-2xl bg-paper-2/70 p-2 pr-3 text-sm font-medium transition-colors hover:bg-paper-3">
                            <FoodImage photo={f.image} sizes="48px" className="size-10 shrink-0 rounded-xl" />
                            <span className="line-clamp-1">{f.name}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link to="/kham-pha" className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink">
                      Hoặc tự chọn trong thực đơn <ArrowUpRight size={15} />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
