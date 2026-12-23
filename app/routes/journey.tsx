import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  MapPin,
  Navigation,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/journey";
import type { BudgetId, Food, FoodJourney, JourneyMeal, MealTime, Province } from "~/types";
import { BUDGETS, BUDGET_BY_ID, MEAL_TIMES, REGION_LABEL, isBudgetId } from "~/data/taxonomy";
import { MEAL_ICON } from "~/features/food/meal-selector";
import { LocationSelector } from "~/features/nearby/location-selector";
import { getCatalog, type Catalog } from "~/services/catalog-service";
import { recommend } from "~/services/recommendation";
import { getUserData, useUserData, userActions } from "~/services/storage/user-store";
import { FoodImage } from "~/shared/components/food-image";
import { toast } from "~/shared/components/toast";
import { Button, Chip, EmptyState, PriceBadge } from "~/shared/components/ui";
import { useShare } from "~/shared/hooks/use-share";
import { Reveal, SplitHeading } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";
import { cx, formatDateVi, todayIso } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Hành trình ẩm thực một ngày",
    description: "Lên lịch ăn cả ngày ở một tỉnh thành: sáng, trưa, chiều, tối — đổi món, lưu lại, đánh dấu đã thử và chia sẻ.",
  });

export async function clientLoader() {
  return { catalog: await getCatalog() };
}


/** One stop in the day. `scope` says honestly where the dish came from. */
interface Slot {
  mealTime: MealTime;
  foodId: string | null;
  scope: "province" | "region";
  tried: boolean;
}

interface Plan {
  id: string | null;
  name: string;
  provinceId: string;
  date: string;
  budget: BudgetId;
  slots: Slot[];
}

const isoDate = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Hard filters for a slot: province (or its region, if the user widened it), meal, budget. */
function candidatesFor(province: Province, slot: Pick<Slot, "mealTime" | "scope">, budget: BudgetId) {
  return {
    province: slot.scope === "province" ? province.id : null,
    region: slot.scope === "region" ? province.region : null,
    meal: slot.mealTime,
    budget,
  };
}

function pickFor(
  catalog: Catalog,
  province: Province,
  slot: Pick<Slot, "mealTime" | "scope">,
  budget: BudgetId,
  exclude: string[],
  ctx: { favorites: string[]; recent: string[] },
): string | null {
  const res = recommend(catalog.foods, candidatesFor(province, slot, budget), {
    favorites: ctx.favorites,
    recent: ctx.recent,
    preferredRegion: null,
    exclude,
  });
  return res.kind === "ok" ? res.food.id : null;
}

function buildPlan(
  catalog: Catalog,
  province: Province,
  date: string,
  budget: BudgetId,
  ctx: { favorites: string[]; recent: string[] },
): Plan {
  const used: string[] = [];
  const slots = MEAL_TIMES.map((m): Slot => {
    const foodId = pickFor(catalog, province, { mealTime: m.id, scope: "province" }, budget, used, ctx);
    if (foodId) used.push(foodId);
    return { mealTime: m.id, foodId, scope: "province", tried: false };
  });
  return { id: null, name: `Một ngày ăn ở ${province.name}`, provinceId: province.id, date, budget, slots };
}

/** Plans are shareable through readable query params — no server needed. */
function planToParams(plan: Plan): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set("tinh", plan.provinceId);
  sp.set("ngay", plan.date);
  if (plan.budget !== "any") sp.set("ngan-sach", plan.budget);
  sp.set("mon", plan.slots.map((s) => s.foodId ?? "-").join(","));
  return sp;
}

function planFromParams(sp: URLSearchParams, catalog: Catalog): Plan | null {
  const province = catalog.provinceById.get(sp.get("tinh") ?? "");
  const ids = (sp.get("mon") ?? "").split(",");
  if (!province || ids.length !== MEAL_TIMES.length) return null;
  const budgetRaw = sp.get("ngan-sach");
  const budget: BudgetId = isBudgetId(budgetRaw) ? budgetRaw : "any";
  const slots = MEAL_TIMES.map((m, i): Slot => {
    const food = catalog.foodById.get(ids[i]);
    // Ignore ids that don't exist or don't belong to this meal — shared links can be stale.
    const ok = food && food.mealTimes.includes(m.id) ? food : null;
    return {
      mealTime: m.id,
      foodId: ok?.id ?? null,
      scope: ok && !ok.provinces.includes(province.id) ? "region" : "province",
      tried: false,
    };
  });
  return {
    id: null,
    name: `Một ngày ăn ở ${province.name}`,
    provinceId: province.id,
    date: isoDate(sp.get("ngay")) ?? todayIso(),
    budget,
    slots,
  };
}

const journeyToPlan = (j: FoodJourney): Plan => ({
  id: j.id,
  name: j.name,
  provinceId: j.provinceId,
  date: j.date,
  budget: j.budget,
  slots: MEAL_TIMES.map((m) => {
    const meal = j.meals.find((x) => x.mealTime === m.id);
    return { mealTime: m.id, foodId: meal?.foodId ?? null, scope: "province", tried: meal?.tried ?? false };
  }),
});

export default function JourneyPage({ loaderData }: Route.ComponentProps) {
  const { catalog } = loaderData;
  const [sp, setSp] = useSearchParams();
  const favorites = useUserData((d) => d.favorites);
  const recent = useUserData((d) => d.recentSuggestions);
  const preferredBudget = useUserData((d) => d.preferences.budget);
  const journeys = useUserData((d) => d.journeys);
  const share = useShare();

  const [provinceId, setProvinceId] = useState<string | null>(() => sp.get("tinh"));
  const [date, setDate] = useState(() => isoDate(sp.get("ngay")) ?? todayIso());
  const [budget, setBudget] = useState<BudgetId>(() => {
    const b = sp.get("ngan-sach");
    return isBudgetId(b) ? b : preferredBudget;
  });
  const [plan, setPlan] = useState<Plan | null>(() => planFromParams(sp, catalog));
  const [dirty, setDirty] = useState(false);

  const province = provinceId ? catalog.provinceById.get(provinceId) ?? null : null;
  const planProvince = plan ? catalog.provinceById.get(plan.provinceId) ?? null : null;

  // Keep the URL in step with the plan so it can be bookmarked or shared.
  useEffect(() => {
    if (!plan) return;
    setSp(planToParams(plan), { replace: true, preventScrollReset: true });
  }, [plan, setSp]);

  const generate = () => {
    if (!province) return;
    setPlan(buildPlan(catalog, province, date, budget, { favorites, recent }));
    setDirty(true);
    requestAnimationFrame(() => document.getElementById("lich-trinh")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const updateSlot = (i: number, patch: Partial<Slot>) => {
    setPlan((p) => (p ? { ...p, slots: p.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)) } : p));
    setDirty(true);
  };

  const swap = (i: number, scope?: Slot["scope"]) => {
    if (!plan || !planProvince) return;
    const slot = plan.slots[i];
    const nextScope = scope ?? slot.scope;
    const exclude = plan.slots.map((s) => s.foodId).filter((x): x is string => Boolean(x));
    const foodId = pickFor(catalog, planProvince, { mealTime: slot.mealTime, scope: nextScope }, plan.budget, exclude, {
      favorites,
      recent,
    });
    if (!foodId) {
      toast({
        tone: "neutral",
        title: "Không còn món khác",
        body:
          nextScope === "province"
            ? `Đã dùng hết các món ${MEAL_TIMES[i].label.toLowerCase()} phù hợp ở ${planProvince.name}.`
            : `Đã dùng hết các món phù hợp ở ${REGION_LABEL[planProvince.region]}.`,
      });
      return;
    }
    updateSlot(i, { foodId, scope: nextScope, tried: false });
  };

  const toggleTried = (i: number) => {
    if (!plan) return;
    const slot = plan.slots[i];
    if (!slot.foodId) return;
    const tried = !slot.tried;
    const next: Plan = { ...plan, slots: plan.slots.map((s, j) => (j === i ? { ...s, tried } : s)) };
    setPlan(next);
    // Ticking a stop also records the dish in "Đã thử" (never removes it from there).
    const inTried = getUserData().tried.includes(slot.foodId);
    if (tried && !inTried) userActions.toggle("tried", slot.foodId);
    if (next.id) persist(next, false);
    else setDirty(true);
  };

  const persist = (p: Plan, notify = true) => {
    const id = p.id ?? newId();
    const existing = journeys.find((j) => j.id === id);
    const meals: JourneyMeal[] = p.slots
      .filter((s): s is Slot & { foodId: string } => Boolean(s.foodId))
      .map((s) => ({ mealTime: s.mealTime, foodId: s.foodId, tried: s.tried }));
    const ok = userActions.saveJourney({
      id,
      name: p.name.trim() || "Hành trình ẩm thực",
      provinceId: p.provinceId,
      date: p.date,
      budget: p.budget,
      meals,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    });
    if (ok) {
      setPlan({ ...p, id });
      setDirty(false);
      if (notify) toast({ tone: "success", title: "Đã lưu hành trình", body: p.name });
    } else {
      toast({ tone: "error", title: "Không lưu được", body: "Bộ nhớ trình duyệt đã đầy hoặc bị chặn." });
    }
  };

  const onShare = () => {
    if (!plan) return;
    const url = `${window.location.origin}/hanh-trinh?${planToParams(plan).toString()}`;
    void share({ title: plan.name, text: `Hành trình ẩm thực: ${plan.name}`, url });
  };

  const open = (j: FoodJourney) => {
    setPlan(journeyToPlan(j));
    setProvinceId(j.provinceId);
    setDate(j.date);
    setBudget(j.budget);
    setDirty(false);
    requestAnimationFrame(() => document.getElementById("lich-trinh")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const foodsOf = useMemo(
    () => (plan ? plan.slots.map((s) => (s.foodId ? catalog.foodById.get(s.foodId) ?? null : null)) : []),
    [plan, catalog.foodById],
  );
  const triedCount = plan?.slots.filter((s) => s.tried).length ?? 0;
  const filled = foodsOf.filter(Boolean).length;

  return (
    <div className="pb-24">
      {/* Planner header */}
      <section className="fixed-tone relative overflow-hidden bg-herb-700 pt-32 pb-16 text-paper md:pt-40 md:pb-24">
        <div aria-hidden className="absolute inset-0 opacity-[0.07] [background-image:repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_80px)]" />
        <div className="relative mx-auto grid max-w-[1440px] gap-12 px-5 md:px-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow mb-5 flex items-center gap-3 text-turmeric-300">
              <span className="h-px w-8 bg-current" /> Hành trình ẩm thực
            </p>
            <SplitHeading
              as="h1"
              animateOnMount
              lines={["Một ngày,", <span key="b" className="display-italic text-turmeric-300">bốn bữa ngon.</span>]}
              className="display text-[clamp(3rem,7.5vw,6.5rem)] leading-[0.95]"
            />
            <p className="mt-6 max-w-lg text-lg text-paper/75">
              Chọn nơi bạn sẽ ở, ngày và ngân sách. Chúng tôi xếp bốn món đặc trưng của địa phương cho sáng, trưa, chiều và tối.
            </p>
          </div>

          <motion.form
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: EASE.outExpo }}
            onSubmit={(e) => {
              e.preventDefault();
              generate();
            }}
            className="rounded-[2rem] bg-paper p-5 text-ink shadow-lift md:p-7"
          >
            <div className="grid gap-4">
              <div>
                <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><MapPin size={15} /> Tỉnh/thành phố</span>
                <LocationSelector provinces={catalog.provinces} value={provinceId} onSelect={(p) => setProvinceId(p.id)} />
              </div>
              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><CalendarDays size={15} /> Ngày</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value || todayIso())}
                  className="h-12 w-full rounded-2xl bg-paper px-4 ring-1 ring-line outline-none focus:ring-2 focus:ring-matcha-500"
                />
              </label>
              <div>
                <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><Wallet size={15} /> Ngân sách mỗi món</span>
                <div className="flex flex-wrap gap-2">
                  {BUDGETS.map((b) => (
                    <Chip key={b.id} active={budget === b.id} onClick={() => setBudget(b.id)} className="h-9 px-3 text-xs">
                      {b.label}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
            <Button type="submit" tone="matcha" size="lg" className="mt-6 w-full" disabled={!province}>
              <Sparkles size={18} /> {plan ? "Lên lịch mới" : "Lên lịch trình"}
            </Button>
            {!province && <p className="mt-3 text-center text-xs text-ink-mute">Chọn tỉnh/thành phố để bắt đầu.</p>}
          </motion.form>
        </div>
      </section>

      {/* Plan */}
      <section id="lich-trinh" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-16 md:px-10 md:pt-24">
        {!plan || !planProvince ? (
          <EmptyState
            icon={<Sparkles size={26} />}
            title="Chưa có lịch trình"
            body="Chọn tỉnh/thành phố ở trên rồi bấm “Lên lịch trình” để xếp bốn bữa trong ngày."
          />
        ) : (
          <>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-matcha-600">
                  {formatDateVi(plan.date)} · {planProvince.name} · {BUDGET_BY_ID[plan.budget].label}
                </p>
                <label className="mt-3 block">
                  <span className="sr-only">Tên hành trình</span>
                  <input
                    value={plan.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setPlan((p) => (p ? { ...p, name } : p));
                      setDirty(true);
                    }}
                    maxLength={80}
                    className="display w-full border-b-2 border-transparent bg-transparent text-4xl outline-none transition-colors hover:border-line focus:border-matcha-500 md:text-6xl"
                  />
                </label>
                <p className="mt-3 text-sm text-ink-soft">
                  Đã thử {triedCount}/{filled} món{plan.id ? (dirty ? " · có thay đổi chưa lưu" : " · đã lưu") : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button tone="ink" onClick={() => persist(plan)} disabled={filled === 0 || (Boolean(plan.id) && !dirty)}>
                  <Save size={17} /> {plan.id ? (dirty ? "Lưu thay đổi" : "Đã lưu") : "Lưu hành trình"}
                </Button>
                <Button tone="outline" onClick={onShare} disabled={filled === 0}>
                  <Share2 size={17} /> Chia sẻ
                </Button>
              </div>
            </div>

            <ol className="relative mt-14">
              <span aria-hidden className="absolute top-0 bottom-0 left-[1.4rem] w-px bg-line md:left-1/2" />
              {plan.slots.map((slot, i) => (
                <Stop
                  key={slot.mealTime}
                  index={i}
                  slot={slot}
                  food={foodsOf[i]}
                  province={planProvince}
                  budget={plan.budget}
                  onSwap={() => swap(i)}
                  onWiden={() => swap(i, "region")}
                  onTried={() => toggleTried(i)}
                />
              ))}
            </ol>
            <p className="mt-10 text-center text-xs text-ink-mute">
              Khung giờ là gợi ý theo thói quen ăn uống phổ biến. Giá là giá tham khảo một phần ăn, có thể khác tùy quán.
            </p>
          </>
        )}
      </section>

      {/* Saved journeys */}
      {journeys.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1440px] px-5 md:px-10" aria-labelledby="saved-heading">
          <h2 id="saved-heading" className="display text-3xl md:text-4xl">Hành trình đã lưu</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {journeys.map((j) => (
              <SavedJourney key={j.id} journey={j} catalog={catalog} active={plan?.id === j.id} onOpen={() => open(j)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stop({
  index,
  slot,
  food,
  province,
  budget,
  onSwap,
  onWiden,
  onTried,
}: {
  index: number;
  slot: Slot;
  food: Food | null;
  province: Province;
  budget: BudgetId;
  onSwap: () => void;
  onWiden: () => void;
  onTried: () => void;
}) {
  const meta = MEAL_TIMES[index];
  const Icon = MEAL_ICON[slot.mealTime];
  const right = index % 2 === 1;
  return (
    <li className="relative grid gap-6 pb-14 pl-14 md:grid-cols-2 md:gap-16 md:pl-0">
      <span
        className={cx(
          "absolute top-2 left-0 z-10 grid size-11 place-items-center rounded-full ring-4 ring-paper md:left-1/2 md:-translate-x-1/2",
          slot.tried ? "fixed-tone bg-herb-500 text-paper" : "bg-ink text-paper",
        )}
      >
        <Icon size={18} />
      </span>
      <Reveal className={cx("md:pt-2", right ? "md:order-2 md:pl-4" : "md:pr-4 md:text-right")}>
        <p className="eyebrow text-matcha-600">{meta.label} · {meta.hours}</p>
        <p className="display mt-2 text-2xl text-ink-mute md:text-3xl">{meta.english}</p>
      </Reveal>
      <Reveal className={cx(right ? "md:order-1" : "")} delay={0.08}>
        <AnimatePresence mode="wait" initial={false}>
          {food ? (
            <motion.article
              key={food.id}
              initial={{ opacity: 0, rotateX: -12, y: 20 }}
              animate={{ opacity: 1, rotateX: 0, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5, ease: EASE.outExpo }}
              className={cx(
                "overflow-hidden rounded-[1.75rem] bg-paper shadow-card ring-1 transition-colors",
                slot.tried ? "ring-herb-500" : "ring-line",
              )}
            >
              <div className="grid sm:grid-cols-[180px_1fr]">
                <Link to={`/mon/${food.slug}`} className="group block">
                  <FoodImage
                    photo={food.image}
                    sizes="(min-width:640px) 180px, 90vw"
                    className="aspect-[16/9] h-full sm:aspect-auto"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriceBadge price={food.priceRange} short />
                    {slot.scope === "region" && (
                      <span className="rounded-full bg-turmeric-100 px-2.5 py-1 text-[0.68rem] font-semibold">
                        Món {REGION_LABEL[province.region].toLowerCase()}, ngoài {province.name}
                      </span>
                    )}
                  </div>
                  <h3 className="display mt-3 text-2xl">
                    <Link to={`/mon/${food.slug}`} className="hover:text-matcha-600">{food.name}</Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{food.tagline}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    <button
                      type="button"
                      onClick={onTried}
                      aria-pressed={slot.tried}
                      className={cx(
                        "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors",
                        slot.tried ? "fixed-tone bg-herb-500 text-paper" : "bg-paper-2 hover:bg-paper-3",
                      )}
                    >
                      {slot.tried ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                      {slot.tried ? "Đã thử" : "Đánh dấu đã thử"}
                    </button>
                    <button type="button" onClick={onSwap} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper-2 px-3 text-xs font-semibold transition-colors hover:bg-paper-3">
                      <RefreshCw size={14} /> Đổi món
                    </button>
                    <Link
                      to={`/gan-toi?tinh=${province.id}&mon=${food.slug}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-paper-2 px-3 text-xs font-semibold transition-colors hover:bg-paper-3"
                    >
                      <Navigation size={14} /> Tìm quán
                    </Link>
                  </div>
                </div>
              </div>
            </motion.article>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-[1.75rem] border border-dashed border-line p-6"
            >
              <p className="font-semibold">
                Chưa có món {meta.label.toLowerCase()} {budget !== "any" ? `trong mức ${BUDGET_BY_ID[budget].label.toLowerCase()} ` : ""}
                đặc trưng của {province.name} trong thực đơn.
              </p>
              <p className="mt-1 text-sm text-ink-soft">Bạn có thể tìm rộng hơn trong cả {REGION_LABEL[province.region]}.</p>
              <Button size="sm" tone="outline" className="mt-4" onClick={onWiden}>
                Tìm món {REGION_LABEL[province.region].toLowerCase()}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </Reveal>
    </li>
  );
}

function SavedJourney({
  journey,
  catalog,
  active,
  onOpen,
}: {
  journey: FoodJourney;
  catalog: Catalog;
  active: boolean;
  onOpen: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const province = catalog.provinceById.get(journey.provinceId);
  const foods = journey.meals
    .map((m) => catalog.foodById.get(m.foodId))
    .filter((f): f is Food => Boolean(f));
  const tried = journey.meals.filter((m) => m.tried).length;
  return (
    <motion.li layout className={cx("rounded-[1.75rem] bg-paper-2/70 p-4 ring-1 transition-colors", active ? "ring-matcha-500" : "ring-transparent")}>
      <div className="flex -space-x-3">
        {foods.slice(0, 4).map((f) => (
          <FoodImage key={f.id} photo={f.image} sizes="56px" className="size-14 rounded-full ring-4 ring-paper-2" />
        ))}
      </div>
      <h3 className="mt-4 line-clamp-1 font-semibold">{journey.name}</h3>
      <p className="mt-1 text-sm text-ink-soft">
        {province?.name ?? "—"} · {formatDateVi(journey.date)} · đã thử {tried}/{journey.meals.length}
      </p>
      <div className="mt-4 flex items-center gap-2">
        <Button size="sm" tone={active ? "ink" : "outline"} onClick={onOpen}>
          {active ? "Đang mở" : "Mở"} <ArrowUpRight size={15} />
        </Button>
        {confirm ? (
          <>
            <Button size="sm" tone="matcha" onClick={() => userActions.removeJourney(journey.id)}>Xóa thật</Button>
            <Button size="sm" tone="ghost" onClick={() => setConfirm(false)}>Hủy</Button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirm(true)}
            aria-label={`Xóa hành trình ${journey.name}`}
            className="ml-auto grid size-9 place-items-center rounded-full text-ink-mute transition-colors hover:bg-matcha-50 hover:text-matcha-600"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </motion.li>
  );
}

