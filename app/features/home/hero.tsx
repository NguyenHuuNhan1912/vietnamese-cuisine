import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowRight, Beer, ChevronDown, Sparkles, Wand2 } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useRef, useState } from "react";
import type { BudgetId, Food, MealTime, Province, RegionId } from "~/types";
import { BUDGETS, REGION_LABEL } from "~/data/taxonomy";
import { MealSelector } from "~/features/food/meal-selector";
import { useUserData } from "~/services/storage/user-store";
import { StarMark } from "~/shared/components/brand";
import { Button, Chip } from "~/shared/components/ui";
import { useGreeting } from "~/shared/hooks/use-client";
import { Magnetic, SplitHeading } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";
import { HeroCollage } from "./hero-collage";
import { NoMatch, Shuffler, SuggestionResult } from "./suggestion-result";
import { useSuggestion, type SuggestCriteria } from "./use-suggestion";

const REGION_OPTIONS: (RegionId | null)[] = [null, "bac", "trung", "nam"];

export function Hero({
  foods,
  collage,
  provinceById,
}: {
  foods: Food[];
  collage: Food[];
  provinceById: Map<string, Province>;
}) {
  const reduce = useReducedMotion() ?? false;
  const greeting = useGreeting();
  const savedBudget = useUserData((d) => d.preferences.budget);
  const [meal, setMeal] = useState<MealTime | null>(null);
  const [region, setRegion] = useState<RegionId | null>(null);
  const [budget, setBudget] = useState<BudgetId>("any");
  const touched = useRef({ meal: false, budget: false });
  const resultRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const { state, suggest, surpriseMe } = useSuggestion(foods, reduce);

  // Default to the current meal (local time) and the last budget, unless the user already chose.
  useEffect(() => {
    if (greeting && !touched.current.meal) setMeal(greeting.meal);
  }, [greeting?.meal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!touched.current.budget) setBudget(savedBudget);
  }, [savedBudget]);

  const criteria: SuggestCriteria = { meal, region, budget };

  const run = (fn: () => void) => {
    fn();
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    }
  };

  const relax = (patch: Partial<SuggestCriteria>) => {
    const next = { ...criteria, ...patch };
    if ("meal" in patch) setMeal(next.meal);
    if ("region" in patch) setRegion(next.region);
    if ("budget" in patch) setBudget(next.budget);
    suggest(next);
  };

  // pointer + scroll parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduce) return;
    mx.set(e.clientX / window.innerWidth - 0.5);
    my.set(e.clientY / window.innerHeight - 0.5);
  };
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const blobY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const visualY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  return (
    <section
      ref={sectionRef}
      id="hom-nay"
      onPointerMove={onPointerMove}
      className="grain relative overflow-hidden pt-28 pb-16 md:pt-32 lg:min-h-[100svh] lg:pb-10"
      aria-labelledby="hero-title"
    >
      {/* depth: soft colour fields and a giant star outline */}
      <motion.div aria-hidden style={reduce ? undefined : { y: blobY }} className="pointer-events-none absolute inset-0 -z-0">
        <div className="absolute -top-40 -right-40 size-[44rem] rounded-full bg-turmeric-300/15 blur-3xl" />
        <div className="absolute top-1/2 -left-60 size-[36rem] rounded-full bg-matcha-300/10 blur-3xl" />
        <StarMark className="absolute -right-[10%] -bottom-[30%] w-[70%] animate-spin-slow text-matcha-500/[0.05]" />
      </motion.div>

      <div className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6 xl:col-span-5">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: greeting ? 1 : 0, y: greeting ? 0 : 12 }}
            transition={{ duration: 0.6, ease: EASE.outExpo }}
            className="mb-6 inline-flex items-center gap-2.5 rounded-full bg-paper-2 py-1.5 pr-4 pl-1.5 text-sm text-ink-soft ring-1 ring-line/70"
            aria-live="polite"
          >
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-paper tabular-nums">{greeting?.time ?? "--:--"}</span>
            {greeting?.text ?? "\u00a0"}
          </motion.p>

          <SplitHeading
            as="h1"
            animateOnMount
            delay={0.1}
            lines={[
              <span key="a" id="hero-title">Hôm nay</span>,
              <span key="b" className="display-italic text-matcha-500">
                ăn gì<span className="text-turmeric-400">?</span>
              </span>,
            ]}
            className="display text-[clamp(4.2rem,11vw,9.5rem)] font-medium"
          />

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.9, ease: EASE.outExpo }}
            className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft"
          >
            Khám phá hương vị Việt Nam, từ những món ăn quen thuộc đến những đặc sản khiến bạn muốn đi thật xa để thưởng thức.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.9, ease: EASE.outExpo }}
            className="mt-9 rounded-[2rem] bg-paper/70 p-4 shadow-card ring-1 ring-line/60 backdrop-blur-md md:p-5"
          >
            <MealSelector
              value={meal}
              onChange={(m) => {
                touched.current.meal = true;
                setMeal(m);
              }}
            />

            <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Chọn miền">
              {REGION_OPTIONS.map((r) => (
                <Chip key={r ?? "all"} active={region === r} onClick={() => setRegion(r)}>
                  {r ? REGION_LABEL[r] : "Cả nước"}
                </Chip>
              ))}
            </div>

            <label className="relative mt-3 flex items-center gap-3 rounded-2xl bg-paper-2/70 px-4 py-1 ring-1 ring-line/60 focus-within:ring-matcha-500">
              <span className="text-sm text-ink-mute">Ngân sách</span>
              <select
                value={budget}
                onChange={(e) => {
                  touched.current.budget = true;
                  setBudget(e.target.value as BudgetId);
                }}
                className="h-10 flex-1 cursor-pointer appearance-none bg-transparent pr-6 text-sm font-semibold text-ink outline-none"
              >
                {BUDGETS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-4 text-ink-mute" />
            </label>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Magnetic className="flex-1" strength={0.15}>
                <Button tone="matcha" size="lg" className="w-full" onClick={() => run(() => suggest(criteria))}>
                  <Wand2 size={19} />
                  Gợi ý món ăn cho tôi
                </Button>
              </Magnetic>
              <Button tone="outline" size="lg" onClick={() => run(() => surpriseMe(criteria))}>
                <Sparkles size={18} />
                Cho tôi bất ngờ!
              </Button>
            </div>
            <Link
              to="/nhau"
              className="group mt-4 flex items-center justify-center gap-2 text-sm text-ink-soft transition-colors hover:text-matcha-600"
            >
              <Beer size={15} className="text-turmeric-500" />
              Tối nay có kèo? <span className="font-semibold underline decoration-ink/20 underline-offset-4 group-hover:decoration-matcha-500">Hôm nay nhậu gì</span>
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </div>

        <motion.div
          ref={resultRef}
          style={reduce ? undefined : { y: visualY }}
          className="relative scroll-mt-24 lg:col-span-6 xl:col-span-7"
        >
          <div
            className={
              state.status === "idle" || state.status === "shuffling"
                ? "relative h-[clamp(440px,62vw,680px)] lg:h-[min(76vh,720px)]"
                : "relative min-h-[440px] lg:min-h-[min(76vh,720px)]"
            }
          >
            <AnimatePresence mode="wait">
              {state.status === "idle" && <HeroCollage key="collage" foods={collage} provinceById={provinceById} mx={mx} my={my} />}
              {state.status === "shuffling" && <Shuffler key="shuffle" foods={foods} mode={state.mode} />}
              {state.status === "result" && (
                  <SuggestionResult
                    key={`r-${state.food.id}`}
                    food={state.food}
                    mode={state.mode}
                    pool={state.pool}
                    criteria={state.criteria}
                    provinceById={provinceById}
                    onAnother={() => (state.mode === "surprise" ? surpriseMe(criteria) : suggest(state.criteria, { another: true }))}
                  />
              )}
              {(state.status === "empty" || state.status === "exhausted") && (
                <NoMatch
                  key={state.status}
                  kind={state.status}
                  criteria={state.criteria}
                  pool={state.status === "exhausted" ? state.pool : undefined}
                  onRelax={relax}
                  onRestart={() => suggest(state.criteria, { restart: true })}
                />
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <motion.a
        href="#bua-an"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="relative z-10 mx-auto mt-10 hidden w-fit items-center gap-2 text-sm text-ink-mute hover:text-ink lg:flex"
      >
        <motion.span animate={reduce ? undefined : { y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
          <ArrowDown size={16} />
        </motion.span>
        Cuộn để khám phá
      </motion.a>
    </section>
  );
}
