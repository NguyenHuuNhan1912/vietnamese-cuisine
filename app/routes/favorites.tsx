import { AnimatePresence, motion } from "motion/react";
import { Bookmark, CheckCircle2, Clock, Heart, Route as RouteIcon, Settings2, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/favorites";
import type { Food } from "~/types";
import { BUDGETS, REGION_LABEL } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { getCatalog } from "~/services/catalog-service";
import { useUserData, userActions, type ListKey } from "~/services/storage/user-store";
import { FoodImage } from "~/shared/components/food-image";
import { toast } from "~/shared/components/toast";
import { Button, ButtonLink, EmptyState } from "~/shared/components/ui";
import { SplitHeading } from "~/shared/motion/primitives";
import { SPRING } from "~/shared/motion/tokens";
import { useHydrated } from "~/shared/hooks/use-client";
import { type ThemePref, useTheme } from "~/shared/theme";
import { cx, formatDateVi } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Món yêu thích của bạn",
    description: "Món yêu thích, món muốn thử, món đã thử, lịch sử xem và hành trình đã lưu — tất cả lưu ngay trên trình duyệt của bạn.",
  });

export async function clientLoader() {
  return { catalog: await getCatalog() };
}


type Tab = "yeu-thich" | "muon-thu" | "da-thu" | "da-xem" | "hanh-trinh";
const TABS: { id: Tab; label: string; icon: typeof Heart }[] = [
  { id: "yeu-thich", label: "Yêu thích", icon: Heart },
  { id: "muon-thu", label: "Muốn thử", icon: Bookmark },
  { id: "da-thu", label: "Đã thử", icon: CheckCircle2 },
  { id: "da-xem", label: "Đã xem", icon: Clock },
  { id: "hanh-trinh", label: "Hành trình", icon: RouteIcon },
];
const LIST_OF: Partial<Record<Tab, ListKey>> = { "yeu-thich": "favorites", "muon-thu": "wantToTry", "da-thu": "tried" };
const isTab = (v: string | null): v is Tab => TABS.some((t) => t.id === v);

const EMPTY_COPY: Record<Tab, { title: string; body: string }> = {
  "yeu-thich": { title: "Chưa có món yêu thích", body: "Bấm biểu tượng trái tim trên bất kỳ món nào để lưu lại đây." },
  "muon-thu": { title: "Danh sách muốn thử đang trống", body: "Trong trang chi tiết món, chọn “Muốn thử” để ghi nhớ món định ăn." },
  "da-thu": { title: "Chưa đánh dấu món nào đã thử", body: "Đánh dấu món đã ăn để theo dõi hành trình khẩu vị của bạn." },
  "da-xem": { title: "Chưa xem món nào", body: "Những món bạn mở gần đây sẽ xuất hiện tại đây." },
  "hanh-trinh": { title: "Chưa có hành trình", body: "Lên lịch ăn trọn một ngày ở một tỉnh thành và lưu lại." },
};

export default function Favorites({ loaderData }: Route.ComponentProps) {
  const { catalog } = loaderData;
  const [sp, setSp] = useSearchParams();
  const raw = sp.get("tab");
  const tab: Tab = isTab(raw) ? raw : "yeu-thich";
  const data = useUserData((d) => d);

  const resolve = (ids: string[]) => ids.map((id) => catalog.foodById.get(id)).filter((f): f is Food => Boolean(f));
  const counts: Record<Tab, number> = {
    "yeu-thich": resolve(data.favorites).length,
    "muon-thu": resolve(data.wantToTry).length,
    "da-thu": resolve(data.tried).length,
    "da-xem": resolve(data.viewed.map((v) => v.foodId)).length,
    "hanh-trinh": data.journeys.length,
  };

  const setTab = (t: Tab) => setSp(t === "yeu-thich" ? {} : { tab: t }, { replace: true, preventScrollReset: true });

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-32 pb-24 md:px-10 md:pt-40">
      <header className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow mb-5 flex items-center gap-3 text-matcha-600">
            <span className="h-px w-8 bg-current" /> Sổ tay ăn uống
          </p>
          <SplitHeading
            as="h1"
            animateOnMount
            lines={["Những món", <span key="b" className="display-italic text-matcha-500">bạn thương.</span>]}
            className="display text-[clamp(3rem,7vw,6rem)] leading-[0.95]"
          />
        </div>
        <dl className="grid grid-cols-3 gap-6 text-center lg:text-right">
          {([
            ["Yêu thích", counts["yeu-thich"]],
            ["Đã thử", counts["da-thu"]],
            ["Hành trình", counts["hanh-trinh"]],
          ] as const).map(([label, n]) => (
            <div key={label}>
              <dd className="display text-5xl tabular-nums md:text-6xl">{n}</dd>
              <dt className="mt-1 text-xs font-semibold tracking-wide text-ink-mute uppercase">{label}</dt>
            </div>
          ))}
        </dl>
      </header>

      <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Danh sách" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:px-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={active}
                  aria-controls="tab-panel"
                  onClick={() => setTab(t.id)}
                  className={cx(
                    "relative flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                    active ? "text-cream" : "text-ink-soft hover:text-ink",
                  )}
                >
                  {active && <motion.span layoutId="fav-tab" className="absolute inset-0 rounded-full bg-matcha-500" transition={SPRING.snappy} />}
                  <Icon size={16} className="relative" />
                  <span className="relative">{t.label}</span>
                  <span className={cx("relative rounded-full px-1.5 text-xs tabular-nums", active ? "bg-paper/20" : "bg-paper-3")}>
                    {counts[t.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-8">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                {counts[tab] === 0 ? (
                  <EmptyState
                    icon={(() => {
                      const Icon = TABS.find((t) => t.id === tab)?.icon ?? Heart;
                      return <Icon size={26} />;
                    })()}
                    title={EMPTY_COPY[tab].title}
                    body={EMPTY_COPY[tab].body}
                    action={
                      tab === "hanh-trinh" ? (
                        <ButtonLink to="/hanh-trinh" tone="matcha" arrow>Lên hành trình</ButtonLink>
                      ) : (
                        <ButtonLink to="/kham-pha" tone="matcha" arrow>Khám phá món ăn</ButtonLink>
                      )
                    }
                  />
                ) : tab === "yeu-thich" ? (
                  <motion.ul layout className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-3">
                    <AnimatePresence>
                      {resolve(data.favorites).map((f) => (
                        <motion.li key={f.id} layout exit={{ opacity: 0, scale: 0.9 }} transition={SPRING.soft}>
                          <FoodCard food={f} sizes="(min-width:1280px) 25vw, 45vw" />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </motion.ul>
                ) : tab === "da-xem" ? (
                  <ListOfFoods
                    items={data.viewed
                      .map((v) => ({ food: catalog.foodById.get(v.foodId), note: `Xem ${formatDateVi(v.at.slice(0, 10))}` }))
                      .filter((x): x is { food: Food; note: string } => Boolean(x.food))}
                    onClear={() => userActions.clear("viewed")}
                    clearLabel="Xóa lịch sử xem"
                  />
                ) : tab === "hanh-trinh" ? (
                  <ul className="grid gap-4 sm:grid-cols-2">
                    {data.journeys.map((j) => {
                      const foods = j.meals.map((m) => catalog.foodById.get(m.foodId)).filter((f): f is Food => Boolean(f));
                      const params = new URLSearchParams({
                        tinh: j.provinceId,
                        ngay: j.date,
                        mon: ["sang", "trua", "chieu", "toi"]
                          .map((m) => j.meals.find((x) => x.mealTime === m)?.foodId ?? "-")
                          .join(","),
                      });
                      if (j.budget !== "any") params.set("ngan-sach", j.budget);
                      return (
                        <motion.li key={j.id} layout className="rounded-[1.75rem] bg-paper-2/70 p-5">
                          <div className="flex -space-x-3">
                            {foods.map((f) => (
                              <FoodImage key={f.id} photo={f.image} sizes="56px" className="size-14 rounded-full ring-4 ring-paper-2" />
                            ))}
                          </div>
                          <h3 className="mt-4 font-semibold">{j.name}</h3>
                          <p className="mt-1 text-sm text-ink-soft">
                            {catalog.provinceById.get(j.provinceId)?.name ?? "—"} · {formatDateVi(j.date)} · đã thử{" "}
                            {j.meals.filter((m) => m.tried).length}/{j.meals.length}
                          </p>
                          <div className="mt-4 flex gap-2">
                            <ButtonLink to={`/hanh-trinh?${params.toString()}`} size="sm" tone="outline" arrow>
                              Mở
                            </ButtonLink>
                            <Button size="sm" tone="ghost" onClick={() => userActions.removeJourney(j.id)}>
                              <Trash2 size={15} /> Xóa
                            </Button>
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                ) : (
                  <ListOfFoods
                    items={resolve(data[LIST_OF[tab] ?? "tried"]).map((food) => ({ food, note: null }))}
                    onRemove={(id) => userActions.toggle(LIST_OF[tab] ?? "tried", id)}
                    removeLabel={tab === "muon-thu" ? "Bỏ khỏi Muốn thử" : "Bỏ đánh dấu đã thử"}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <Preferences />
      </div>
    </div>
  );
}

function ListOfFoods({
  items,
  onRemove,
  removeLabel,
  onClear,
  clearLabel,
}: {
  items: { food: Food; note: string | null }[];
  onRemove?: (id: string) => void;
  removeLabel?: string;
  onClear?: () => void;
  clearLabel?: string;
}) {
  return (
    <div>
      <ul className="divide-y divide-line rounded-[1.75rem] bg-paper-2/50 px-3">
        <AnimatePresence initial={false}>
          {items.map(({ food, note }) => (
            <motion.li
              key={food.id}
              layout
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-4 py-3"
            >
              <Link to={`/mon/${food.slug}`} className="group flex min-w-0 flex-1 items-center gap-4">
                <FoodImage photo={food.image} sizes="72px" className="size-16 shrink-0 rounded-2xl" imgClassName="transition-transform duration-500 group-hover:scale-110" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold group-hover:text-matcha-600">{food.name}</span>
                  <span className="block truncate text-sm text-ink-soft">
                    {REGION_LABEL[food.region]}
                    {note ? ` · ${note}` : ` · ${food.tagline}`}
                  </span>
                </span>
              </Link>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(food.id)}
                  aria-label={`${removeLabel ?? "Bỏ"}: ${food.name}`}
                  title={removeLabel}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-ink-mute transition-colors hover:bg-matcha-50 hover:text-matcha-600"
                >
                  <X size={17} />
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {onClear && (
        <Button tone="ghost" size="sm" className="mt-4" onClick={onClear}>
          <Trash2 size={15} /> {clearLabel}
        </Button>
      )}
    </div>
  );
}

function Preferences() {
  const prefs = useUserData((d) => d.preferences);
  const [confirm, setConfirm] = useState(false);
  return (
    <aside className="fixed-tone h-fit rounded-[2rem] bg-ink p-6 text-paper lg:sticky lg:top-28" aria-labelledby="prefs-heading">
      <h2 id="prefs-heading" className="flex items-center gap-2 font-semibold">
        <Settings2 size={18} /> Tùy chọn gợi ý
      </h2>
      <p className="mt-2 text-sm text-paper/60">Dùng làm mặc định cho “Hôm nay ăn gì?” và Hành trình.</p>

      <fieldset className="mt-6">
        <legend className="mb-3 text-xs font-semibold tracking-wide text-paper/50 uppercase">Miền ưu tiên</legend>
        <div className="flex flex-wrap gap-2">
          <PrefChip active={prefs.region === null} onClick={() => userActions.setPreferences({ region: null })}>
            Không ưu tiên
          </PrefChip>
          {(["bac", "trung", "nam"] as const).map((r) => (
            <PrefChip key={r} active={prefs.region === r} onClick={() => userActions.setPreferences({ region: r })}>
              {REGION_LABEL[r]}
            </PrefChip>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="mb-3 text-xs font-semibold tracking-wide text-paper/50 uppercase">Ngân sách mặc định</legend>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <PrefChip key={b.id} active={prefs.budget === b.id} onClick={() => userActions.setPreferences({ budget: b.id })}>
              {b.label}
            </PrefChip>
          ))}
        </div>
      </fieldset>

      <ThemePreference />

      <div className="mt-8 border-t border-paper/10 pt-6">
        <p className="text-sm text-paper/60">Dữ liệu chỉ lưu trên trình duyệt này, không gửi đi đâu cả.</p>
        {confirm ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              tone="matcha"
              onClick={() => {
                userActions.clear("all");
                setConfirm(false);
                toast({ tone: "success", title: "Đã xóa toàn bộ dữ liệu" });
              }}
            >
              Xóa tất cả
            </Button>
            <Button size="sm" tone="paper" onClick={() => setConfirm(false)}>Hủy</Button>
          </div>
        ) : (
          <Button size="sm" tone="outline" className="mt-4 border-paper/25 text-paper hover:border-paper hover:bg-paper hover:text-ink" onClick={() => setConfirm(true)}>
            <Trash2 size={15} /> Xóa dữ liệu của tôi
          </Button>
        )}
      </div>
    </aside>
  );
}

const THEME_OPTIONS: { id: ThemePref; label: string }[] = [
  { id: "light", label: "Sáng" },
  { id: "dark", label: "Tối" },
  { id: "system", label: "Theo thiết bị" },
];

function ThemePreference() {
  const { pref, setPref } = useTheme();
  const hydrated = useHydrated();
  return (
    <fieldset className="mt-6">
      <legend className="mb-3 text-xs font-semibold tracking-wide text-paper/50 uppercase">Giao diện</legend>
      <div className="flex flex-wrap gap-2">
        {THEME_OPTIONS.map((o) => (
          <PrefChip key={o.id} active={hydrated && pref === o.id} onClick={() => setPref(o.id)}>
            {o.label}
          </PrefChip>
        ))}
      </div>
    </fieldset>
  );
}

function PrefChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "inline-flex h-9 items-center rounded-full px-3 text-xs font-semibold transition-colors",
        active ? "bg-turmeric-400 text-ink" : "bg-paper/10 text-paper/80 hover:bg-paper/20 hover:text-paper",
      )}
    >
      {children}
    </button>
  );
}
