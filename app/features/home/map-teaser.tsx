import { AnimatePresence, motion } from "motion/react";
import { MousePointerClick } from "lucide-react";
import { useState } from "react";
import type { Food, Province } from "~/types";
import { REGION_LABEL } from "~/data/taxonomy";
import { SvgVietnamMap } from "~/features/map/svg-map";
import { ButtonLink } from "~/shared/components/ui";
import { Reveal, SplitHeading } from "~/shared/motion/primitives";

export function MapTeaser({
  provinces,
  foodById,
  foodCount,
}: {
  provinces: Province[];
  foodById: Map<string, Food>;
  foodCount: number;
}) {
  const [hover, setHover] = useState<Province | null>(null);
  const specialties = hover ? hover.specialtyFoodIds.map((id) => foodById.get(id)?.name).filter(Boolean) : [];

  return (
    <section className="fixed-tone grain relative overflow-hidden bg-lacquer text-paper" aria-labelledby="map-title">
      <div aria-hidden className="absolute top-0 left-1/3 size-[40rem] rounded-full bg-matcha-600/20 blur-3xl" />
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-12">
        <div className="lg:col-span-5 lg:py-10">
          <p className="eyebrow mb-4 flex items-center gap-3 text-turmeric-300">
            <span className="h-px w-8 bg-current" /> Bản đồ ẩm thực
          </p>
          <SplitHeading
            lines={["34 tỉnh thành,", <span key="b" className="display-italic text-turmeric-300">34 câu chuyện vị giác.</span>]}
            className="display text-5xl md:text-7xl"
          />
          <h2 id="map-title" className="sr-only">Bản đồ ẩm thực Việt Nam</h2>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/70">
              Bản đồ theo địa giới hành chính hiện hành (34 đơn vị cấp tỉnh từ 01/7/2025). Di chuột lên một tỉnh để xem đặc sản, bấm để khám phá.
            </p>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-paper/15 pt-8">
              {[
                [String(foodCount), "món ăn"],
                ["34", "tỉnh, thành"],
                ["3", "miền"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-5xl text-turmeric-300">{n}</dd>
                  <dd className="mt-1 text-sm text-paper/60">{l}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10">
              <ButtonLink to="/ban-do" tone="paper" size="lg" arrow>
                Mở bản đồ tương tác
              </ButtonLink>
            </div>
          </Reveal>
        </div>

        <div className="relative lg:col-span-7">
          <SvgVietnamMap provinces={provinces} onHover={setHover} inverted className="mx-auto h-auto max-h-[760px] w-full" />
          <div className="pointer-events-none absolute top-4 right-0 w-64 md:top-10" aria-live="polite">
            <AnimatePresence mode="wait">
              {hover ? (
                <motion.div
                  key={hover.id}
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl bg-paper p-4 text-ink shadow-lift"
                >
                  <p className="eyebrow text-matcha-600">{REGION_LABEL[hover.region]}</p>
                  <p className="display mt-1 text-2xl">{hover.name}</p>
                  {specialties.length > 0 && <p className="mt-2 text-sm text-ink-soft">{specialties.join(" · ")}</p>}
                </motion.div>
              ) : (
                <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-sm text-paper/50">
                  <MousePointerClick size={16} /> Chọn một tỉnh trên bản đồ
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
