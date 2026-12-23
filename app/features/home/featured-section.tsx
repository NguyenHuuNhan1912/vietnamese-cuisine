import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { CollectionId, Food } from "~/types";
import { COLLECTIONS } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { Rail, RailItem } from "~/shared/components/rail";
import { SectionHeader } from "~/shared/components/ui";
import { Stagger, StaggerItem } from "~/shared/motion/primitives";
import { EASE, SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

/** Bento layout for "Nên thử ít nhất một lần". Spans are art-directed, not uniform. */
const BENTO = [
  "md:col-span-2 md:row-span-2",
  "md:col-span-2",
  "md:col-span-1",
  "md:col-span-1",
  "md:col-span-1 md:row-span-2",
  "md:col-span-2",
  "md:col-span-1",
];

export function MustTrySection({ foods }: { foods: Food[] }) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10" aria-labelledby="must-title">
      <SectionHeader
        eyebrow="Món ngon nổi bật"
        title={
          <h2 id="must-title">
            Nên thử <span className="display-italic text-matcha-500">ít nhất một lần</span> trong đời.
          </h2>
        }
        action={
          <Link to="/kham-pha?bo-suu-tap=nen-thu" className="group inline-flex items-center gap-2 border-b border-ink/30 pb-1 font-medium hover:border-matcha-500 hover:text-matcha-600">
            Xem cả danh sách <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        }
      />
      <Stagger className="mt-14 grid auto-rows-[300px] gap-4 md:grid-cols-4 md:auto-rows-[260px] lg:auto-rows-[300px]" stagger={0.07}>
        {foods.slice(0, BENTO.length).map((f, i) => (
          <StaggerItem key={f.id} className={BENTO[i]}>
            <FoodCard food={f} variant="overlay" index={i} sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 30vw, 100vw"} />
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

const TABS: CollectionId[] = ["duong-pho", "dac-san", "truyen-thong", "noi-tieng"];

export function CollectionsRail({ byCollection }: { byCollection: Record<CollectionId, Food[]> }) {
  const [tab, setTab] = useState<CollectionId>("duong-pho");
  const meta = COLLECTIONS.find((c) => c.id === tab)!;
  return (
    <section className="py-24" aria-labelledby="rail-title">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <p className="eyebrow mb-4 flex items-center gap-3 text-matcha-600">
          <span className="h-px w-8 bg-current" /> Kéo để khám phá
        </p>
        <h2 id="rail-title" className="sr-only">Bộ sưu tập món ăn</h2>
        <div role="tablist" aria-label="Bộ sưu tập" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          {TABS.map((id) => {
            const c = COLLECTIONS.find((x) => x.id === id)!;
            const active = id === tab;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={cx("relative shrink-0 px-1 py-2 pr-6 text-left transition-colors", active ? "text-ink" : "text-ink-mute hover:text-ink-soft")}
              >
                <span className="display text-3xl md:text-5xl">{c.label}</span>
                {active && <motion.span layoutId="rail-underline" className="absolute right-6 bottom-0 left-1 h-[3px] rounded-full bg-matcha-500" transition={SPRING.snappy} />}
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 mb-24 text-ink-soft md:mb-24"
          >
            {meta.blurb} · {byCollection[tab].length} món
          </motion.p>
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE.outExpo } }}
          exit={{ opacity: 0, x: -40, transition: { duration: 0.25 } }}
          role="tabpanel"
          className="mx-auto max-w-[1440px]"
        >
          <Rail label={meta.label}>
            {byCollection[tab].map((f) => (
              <RailItem key={f.id}>
                <FoodCard food={f} variant="compact" />
              </RailItem>
            ))}
          </Rail>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
