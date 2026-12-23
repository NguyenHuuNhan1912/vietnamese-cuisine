import { AnimatePresence, motion } from "motion/react";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/discover";
import type { MealTime, RegionId } from "~/types";
import { BUDGET_BY_ID, CATEGORY_LABEL, COLLECTIONS, MEAL_LABEL, REGION_LABEL } from "~/data/taxonomy";
import { FoodFilters, SortSelect, type FilterValue } from "~/features/discovery/food-filters";
import { FoodSearch } from "~/features/discovery/food-search";
import { parseFilters, serializeFilters } from "~/features/discovery/url-filters";
import { FoodCard } from "~/features/food/food-card";
import { getCatalog } from "~/services/catalog-service";
import { countActiveFilters, filterFoods, sortFoods } from "~/services/food-query";
import { BottomSheet } from "~/shared/components/bottom-sheet";
import { Button, EmptyState } from "~/shared/components/ui";
import { SplitHeading } from "~/shared/motion/primitives";
import { SPRING } from "~/shared/motion/tokens";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Khám phá món ăn Việt Nam",
    description: "Tìm kiếm và lọc món ăn Việt Nam theo miền, tỉnh thành, bữa ăn, danh mục và ngân sách.",
  });

export async function clientLoader() {
  return { catalog: await getCatalog() };
}


export default function Discover({ loaderData }: Route.ComponentProps) {
  const { catalog } = loaderData;
  const [sp, setSp] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const provinceIds = useMemo(() => new Set(catalog.provinces.map((p) => p.id)), [catalog.provinces]);
  const value = parseFilters(sp, provinceIds);

  const update = (patch: Partial<FilterValue>) =>
    setSp(serializeFilters({ ...value, ...patch }), { replace: true, preventScrollReset: true });

  const results = useMemo(() => sortFoods(filterFoods(catalog.foods, value), value.sort), [catalog.foods, sp]); // eslint-disable-line react-hooks/exhaustive-deps

  // facet counts ignore their own dimension so users see what switching would give
  const counts = useMemo(() => {
    const region = Object.fromEntries(
      (["bac", "trung", "nam"] as RegionId[]).map((r) => [r, filterFoods(catalog.foods, { ...value, region: r, province: null }).length]),
    ) as Record<RegionId, number>;
    const meal = Object.fromEntries(
      (["sang", "trua", "chieu", "toi"] as MealTime[]).map((m) => [m, filterFoods(catalog.foods, { ...value, meal: m }).length]),
    ) as Record<MealTime, number>;
    return { region, meal };
  }, [catalog.foods, sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = countActiveFilters(value);
  type ActiveChip = { label: string; clear: Partial<FilterValue> };
  const chips = ([
    value.q ? { label: `“${value.q}”`, clear: { q: "" } } : null,
    value.region ? { label: REGION_LABEL[value.region], clear: { region: null, province: null } } : null,
    value.province ? { label: catalog.provinceById.get(value.province)?.name ?? value.province, clear: { province: null } } : null,
    value.meal ? { label: MEAL_LABEL[value.meal], clear: { meal: null } } : null,
    value.category ? { label: CATEGORY_LABEL[value.category], clear: { category: null } } : null,
    value.collection ? { label: COLLECTIONS.find((c) => c.id === value.collection)!.label, clear: { collection: null } } : null,
    value.budget && value.budget !== "any" ? { label: BUDGET_BY_ID[value.budget].label, clear: { budget: "any" as const } } : null,
  ] as (ActiveChip | null)[]).filter((x): x is ActiveChip => x !== null);

  const clearAll = () => setSp(new URLSearchParams(), { replace: true, preventScrollReset: true });

  const filters = <FoodFilters value={value} onChange={update} provinces={catalog.provinces} counts={counts} />;

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-32 md:px-10 md:pt-40">
      <header className="max-w-4xl">
        <p className="eyebrow mb-4 flex items-center gap-3 text-matcha-600">
          <span className="h-px w-8 bg-current" /> Khám phá món ăn
        </p>
        <SplitHeading
          as="h1"
          animateOnMount
          lines={["Cả nước trong", <span key="b" className="display-italic text-matcha-500">một thực đơn.</span>]}
          className="display text-6xl md:text-8xl"
        />
      </header>

      <div className="sticky top-24 z-30 mt-10 -mx-2 px-2 py-2">
        <FoodSearch value={value.q ?? ""} onChange={(q) => update({ q })} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[300px_1fr]">
        <aside className="hidden lg:block" aria-label="Bộ lọc">
          <div className="sticky top-48 max-h-[calc(100dvh-13rem)] overflow-y-auto pr-2 no-scrollbar">{filters}</div>
        </aside>

        <section aria-labelledby="results-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-title" className="text-ink-soft" aria-live="polite">
              <motion.span key={results.length} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="display inline-block text-3xl text-ink">
                {results.length}
              </motion.span>{" "}
              món ăn
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-paper lg:hidden"
              >
                <SlidersHorizontal size={16} /> Bộ lọc
                {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-matcha-500 text-[0.7rem]">{active}</span>}
              </button>
              <SortSelect value={value.sort} onChange={(sort) => update({ sort })} />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {chips.length > 0 && (
              <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-4 flex flex-wrap items-center gap-2 overflow-hidden">
                <AnimatePresence initial={false}>
                  {chips.map((c) => (
                    <motion.li key={c.label} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} transition={SPRING.snappy}>
                      <button
                        type="button"
                        onClick={() => update(c.clear)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-matcha-50 py-1.5 pr-2 pl-3.5 text-sm font-medium text-matcha-700 ring-1 ring-matcha-100 hover:bg-matcha-100"
                        aria-label={`Bỏ lọc ${c.label}`}
                      >
                        {c.label} <X size={14} />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                <li>
                  <button type="button" onClick={clearAll} className="px-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-matcha-600">
                    Xoá tất cả
                  </button>
                </li>
              </motion.ul>
            )}
          </AnimatePresence>

          {results.length === 0 ? (
            <EmptyState
              className="mt-8"
              title="Không có món nào phù hợp"
              body="Thử bỏ bớt một vài điều kiện, hoặc tìm bằng tên món khác. Dữ liệu được biên soạn có chọn lọc nên chưa có mọi món ăn."
              action={<Button tone="ink" onClick={clearAll}>Xoá bộ lọc</Button>}
            />
          ) : (
            <motion.ul layout className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {results.map((f, i) => (
                  <motion.li
                    key={f.id}
                    layout
                    initial={{ opacity: 0, y: 24, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(i, 8) * 0.03, ...SPRING.soft } }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  >
                    <FoodCard food={f} provinceName={f.provinces.map((id) => catalog.provinceById.get(id)?.name).filter(Boolean).join(", ")} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
          <p className="mt-12 text-xs text-ink-mute">Giá là giá tham khảo cho một phần ăn tại quán phổ thông, có thể thay đổi theo địa điểm và thời gian.</p>
        </section>
      </div>

      <BottomSheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="Bộ lọc"
        footer={
          <div className="flex gap-3">
            <Button tone="outline" className="flex-1" onClick={clearAll}>Xoá bộ lọc</Button>
            <Button tone="matcha" className="flex-1" onClick={() => setSheet(false)}>Xem {results.length} món</Button>
          </div>
        }
      >
        {filters}
      </BottomSheet>
    </div>
  );
}
