import { motion } from "motion/react";
import { Box, ChevronUp, Layers, Maximize } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/map";
import type { RegionId } from "~/types";
import { REGION_LABEL, isRegionId } from "~/data/taxonomy";
import { FoodMap } from "~/features/map/food-map";
import { ProvincePanel } from "~/features/map/province-panel";
import { foodsOfProvince, getCatalog, pickFoods } from "~/services/catalog-service";
import { Chip } from "~/shared/components/ui";
import { useHydrated, useMediaQuery } from "~/shared/hooks/use-client";
import { SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Bản đồ ẩm thực Việt Nam",
    description: "Bản đồ tương tác 34 tỉnh, thành phố Việt Nam theo địa giới hiện hành — đặc sản, món nổi tiếng và món nên thử ở từng địa phương.",
  });

export async function clientLoader() {
  const catalog = await getCatalog();
  const dishCount = Object.fromEntries(catalog.provinces.map((p) => [p.id, foodsOfProvince(catalog, p.id).length]));
  return { catalog, dishCount };
}


export default function MapPage({ loaderData }: Route.ComponentProps) {
  const { catalog, dishCount } = loaderData;
  const [sp, setSp] = useSearchParams();
  const hydrated = useHydrated();
  const desktop = useMediaQuery("(min-width: 1024px)");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [is3d, setIs3d] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);

  const selectedId = sp.get("tinh");
  const selected = selectedId ? catalog.provinceById.get(selectedId) ?? null : null;
  const regionParam = sp.get("mien");
  const region: RegionId | null = isRegionId(regionParam) ? regionParam : null;

  const setParam = useCallback(
    (key: string, val: string | null) =>
      setSp(
        (prev) => {
          const n = new URLSearchParams(prev);
          if (val) n.set(key, val);
          else n.delete(key);
          return n;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setSp],
  );

  const onSelect = useCallback(
    (id: string | null) => {
      setParam("tinh", id);
      if (id) setSheetOpen(true);
      else setResetToken((t) => t + 1);
    },
    [setParam],
  );

  const padding = useMemo(
    () => (desktop ? { top: 120, right: 480, bottom: 40, left: 40 } : { top: 110, right: 20, bottom: 340, left: 20 }),
    [desktop],
  );

  return (
    <div className="relative h-[100svh] min-h-[560px] overflow-hidden">
      {hydrated && (
        <FoodMap
          provinces={catalog.provinces}
          dishCount={dishCount}
          selectedId={selected?.id ?? null}
          hoverId={hoverId}
          regionFilter={region}
          is3d={is3d}
          onSelect={onSelect}
          padding={padding}
          resetToken={resetToken}
        />
      )}

      {/* toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-24 z-10 flex flex-wrap items-center gap-2 px-4 md:top-28 md:px-6 lg:right-[460px]">
        <div className="pointer-events-auto flex gap-1 rounded-full bg-paper/90 p-1 shadow-card backdrop-blur">
          <Chip active={!region} onClick={() => setParam("mien", null)} className="h-9">Cả nước</Chip>
          {(["bac", "trung", "nam"] as RegionId[]).map((r) => (
            <Chip key={r} active={region === r} onClick={() => setParam("mien", region === r ? null : r)} className="h-9">
              {REGION_LABEL[r].replace("Miền ", "")}
            </Chip>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setIs3d((v) => !v)}
          aria-pressed={is3d}
          className={cx("pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium shadow-card backdrop-blur transition-colors", is3d ? "bg-ink text-paper" : "bg-paper/90 text-ink hover:bg-paper")}
          title="Chiều cao mỗi tỉnh thể hiện số món trong dữ liệu"
        >
          {is3d ? <Box size={16} /> : <Layers size={16} />} {is3d ? "3D: mật độ món" : "Xem 3D"}
        </button>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full bg-paper/90 px-4 text-sm font-medium shadow-card backdrop-blur hover:bg-paper"
        >
          <Maximize size={15} /> Toàn quốc
        </button>
      </div>

      {/* panel: right column on desktop, collapsible sheet on mobile */}
      <motion.aside
        aria-label="Thông tin tỉnh thành"
        animate={desktop ? { y: 0 } : { y: sheetOpen ? 0 : "calc(100% - 9.5rem)" }}
        transition={SPRING.soft}
        className={cx(
          "absolute z-20 overflow-hidden bg-paper shadow-lift",
          "inset-x-0 bottom-0 max-h-[58svh] rounded-t-[2rem]",
          "lg:inset-x-auto lg:top-24 lg:right-4 lg:bottom-4 lg:max-h-none lg:w-[430px] lg:rounded-[2rem]",
        )}
      >
        <button
          type="button"
          onClick={() => setSheetOpen((v) => !v)}
          aria-expanded={sheetOpen}
          className="flex w-full items-center justify-center gap-2 py-3 text-sm font-medium text-ink-soft lg:hidden"
        >
          <motion.span animate={{ rotate: sheetOpen ? 180 : 0 }}>
            <ChevronUp size={18} />
          </motion.span>
          {selected ? selected.name : "Danh sách tỉnh thành"}
        </button>
        <div className="h-full max-h-[calc(58svh-3rem)] overflow-y-auto px-5 pb-28 lg:max-h-full lg:p-6 lg:pb-6">
          <ProvincePanel
            provinces={catalog.provinces}
            selected={selected}
            regionFilter={region}
            dishesOf={(id) => foodsOfProvince(catalog, id)}
            specialtiesOf={(p) => pickFoods(catalog, p.specialtyFoodIds)}
            onSelect={onSelect}
            onHover={setHoverId}
          />
        </div>
      </motion.aside>
    </div>
  );
}
