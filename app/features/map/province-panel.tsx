import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Navigation, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { Food, Province, RegionId } from "~/types";
import { REGION_LABEL } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { FoodImage } from "~/shared/components/food-image";
import { EASE } from "~/shared/motion/tokens";
import { cx, normalizeText } from "~/shared/utils/format";

export function ProvincePanel({
  provinces,
  selected,
  regionFilter,
  dishesOf,
  specialtiesOf,
  onSelect,
  onHover,
}: {
  provinces: Province[];
  selected: Province | null;
  regionFilter: RegionId | null;
  dishesOf: (id: string) => Food[];
  specialtiesOf: (p: Province) => Food[];
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {selected ? (
        <motion.div
          key={selected.id}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.45, ease: EASE.outExpo }}
        >
          <Detail province={selected} dishes={dishesOf(selected.id)} specialties={specialtiesOf(selected)} onBack={() => onSelect(null)} />
        </motion.div>
      ) : (
        <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
          <List provinces={provinces} regionFilter={regionFilter} dishesOf={dishesOf} onSelect={onSelect} onHover={onHover} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function List({
  provinces,
  regionFilter,
  dishesOf,
  onSelect,
  onHover,
}: {
  provinces: Province[];
  regionFilter: RegionId | null;
  dishesOf: (id: string) => Food[];
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const n = normalizeText(q);
    return provinces.filter(
      (p) => (!regionFilter || p.region === regionFilter) && (!n || normalizeText(`${p.name} ${p.mergedFrom.join(" ")}`).includes(n)),
    );
  }, [provinces, regionFilter, q]);

  return (
    <div>
      <h1 className="display text-4xl">Bản đồ ẩm thực</h1>
      <p className="mt-2 text-sm text-ink-soft">34 tỉnh, thành phố theo địa giới hiện hành. Chọn trên bản đồ hoặc trong danh sách.</p>
      <label className="mt-5 flex h-12 items-center gap-2 rounded-full bg-paper-2 px-4 ring-1 ring-line/70 focus-within:ring-matcha-500">
        <Search size={17} className="text-ink-mute" />
        <span className="sr-only">Tìm tỉnh thành</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tỉnh, thành (kể cả tên cũ)…" className="flex-1 bg-transparent text-sm outline-none" />
      </label>
      {(["bac", "trung", "nam"] as RegionId[])
        .filter((r) => !regionFilter || r === regionFilter)
        .map((r) => {
          const items = filtered.filter((p) => p.region === r);
          if (!items.length) return null;
          return (
            <div key={r} className="mt-6">
              <p className="eyebrow mb-2 text-ink-mute">{REGION_LABEL[r]}</p>
              <ul>
                {items.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(p.id)}
                      onMouseEnter={() => onHover(p.id)}
                      onMouseLeave={() => onHover(null)}
                      onFocus={() => onHover(p.id)}
                      onBlur={() => onHover(null)}
                      className="group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-paper-2"
                    >
                      <span>
                        <span className="font-semibold">{p.name}</span>
                        {p.mergedFrom.length > 1 && <span className="block text-xs text-ink-mute">gồm {p.mergedFrom.slice(1).join(", ")}</span>}
                      </span>
                      <span className="text-xs text-ink-mute tabular-nums group-hover:text-matcha-600">{dishesOf(p.id).length} món</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      {filtered.length === 0 && <p className="mt-6 text-sm text-ink-mute">Không tìm thấy tỉnh, thành phù hợp.</p>}
    </div>
  );
}

function Detail({ province, dishes, specialties, onBack }: { province: Province; dishes: Food[]; specialties: Food[]; onBack: () => void }) {
  const cover = specialties[0] ?? dishes[0];
  const others = dishes.filter((d) => !specialties.includes(d));
  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Tất cả tỉnh thành
      </button>
      {cover && <FoodImage photo={cover.image} sizes="420px" className="aspect-[16/10] rounded-[1.5rem]" />}
      <p className="eyebrow mt-5 text-matcha-600">{REGION_LABEL[province.region]}</p>
      <h2 className="display mt-2 text-5xl">{province.name}</h2>
      {province.mergedFrom.length > 1 && <p className="mt-2 text-xs text-ink-mute">Từ 01/7/2025 gồm: {province.mergedFrom.join(", ")}</p>}
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{province.description}</p>
      <p className="display-italic mt-4 text-lg leading-snug">{province.cuisineNote}</p>

      {specialties.length > 0 && (
        <section className="mt-6">
          <h3 className="eyebrow mb-2 text-ink-mute">Đặc sản</h3>
          <ul className="space-y-1">
            {specialties.map((f) => (
              <li key={f.id}>
                <FoodCard food={f} variant="row" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-6">
          <h3 className="eyebrow mb-2 text-ink-mute">Món nổi tiếng & đường phố</h3>
          <ul className="space-y-1">
            {others.map((f) => (
              <li key={f.id}>
                <FoodCard food={f} variant="row" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {dishes.length === 0 && <p className="mt-6 rounded-2xl bg-paper-2 p-4 text-sm text-ink-soft">Dữ liệu món ăn của địa phương này đang được biên soạn.</p>}

      <div className="mt-8 grid gap-2">
        <Link to={`/tinh/${province.slug}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink font-medium text-paper hover:bg-matcha-600 hover:text-cream">
          Khám phá {province.name} <ArrowUpRight size={17} />
        </Link>
        <Link to={`/gan-toi?tinh=${province.slug}`} className={cx("inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/20 font-medium hover:bg-ink hover:text-paper")}>
          <Navigation size={16} /> Quán ăn quanh trung tâm
        </Link>
      </div>
    </div>
  );
}
