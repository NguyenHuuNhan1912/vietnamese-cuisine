import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Food, Region } from "~/types";
import { FoodImage } from "~/shared/components/food-image";
import { SectionHeader } from "~/shared/components/ui";
import { Reveal } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

const NUMERAL = ["I", "II", "III"];
const ACCENT = ["from-herb-700/90", "from-matcha-700/90", "from-[#6b4a12]/90"];

export function RegionsSection({ regions, foodById }: { regions: Region[]; foodById: Map<string, Food> }) {
  const [active, setActive] = useState(1);
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10" aria-labelledby="regions-title">
      <SectionHeader
        eyebrow="Khám phá ba miền"
        title={
          <h2 id="regions-title">
            Một dải đất, <span className="display-italic text-matcha-500">ba bản giao hưởng</span> vị giác.
          </h2>
        }
        description="Bắc thanh tao, Trung đậm đà, Nam phóng khoáng — nhưng mỗi vùng còn nhiều sắc thái hơn một tính từ. Chọn một miền để bắt đầu."
      />
      <Reveal className="mt-14">
        <div className="flex flex-col gap-4 lg:h-[640px] lg:flex-row">
          {regions.map((r, i) => {
            const hero = foodById.get(r.heroFoodId);
            const featured = r.featuredFoodIds.map((id) => foodById.get(id)).filter((f): f is Food => Boolean(f));
            const open = active === i;
            return (
              <motion.article
                key={r.id}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={cx(
                  "fixed-tone group relative min-h-[460px] overflow-hidden rounded-[2rem] text-paper transition-[flex-grow] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] lg:min-h-0",
                  open ? "lg:flex-[2.4]" : "lg:flex-1",
                )}
              >
                {hero && (
                  <FoodImage
                    photo={hero.image}
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="absolute inset-0"
                    imgClassName={cx("transition-transform duration-[1600ms]", open ? "scale-100" : "scale-110")}
                  />
                )}
                <div className={cx("absolute inset-0 bg-gradient-to-t via-black/30 to-black/10", ACCENT[i])} />
                <div className="relative flex h-full flex-col justify-between p-7 md:p-9">
                  <div className="flex items-start justify-between">
                    <span className="display-italic text-5xl text-paper/90">{NUMERAL[i]}</span>
                    <Link
                      to={`/mien/${r.slug}`}
                      aria-label={`Khám phá ${r.name}`}
                      className="grid size-12 place-items-center rounded-full bg-paper text-ink transition-transform duration-500 group-hover:rotate-45"
                    >
                      <ArrowUpRight size={20} />
                    </Link>
                  </div>
                  <div>
                    <p className="eyebrow text-turmeric-300">{r.headline}</p>
                    <h3 className="display mt-3 text-5xl md:text-6xl">
                      <Link to={`/mien/${r.slug}`} className="after:absolute after:inset-0">
                        {r.name}
                      </Link>
                    </h3>
                    <motion.div
                      initial={false}
                      animate={{ opacity: open ? 1 : 0.85, height: "auto" }}
                      className={cx("overflow-hidden transition-[max-height,opacity] duration-700", open ? "lg:max-h-80 lg:opacity-100" : "lg:max-h-0 lg:opacity-0")}
                    >
                      <p className="mt-4 max-w-lg text-sm leading-relaxed text-paper/80 md:text-base">{r.intro}</p>
                      <ul className="relative z-10 mt-5 flex flex-wrap gap-2">
                        {featured.map((f, j) => (
                          <motion.li
                            key={f.id}
                            initial={false}
                            animate={open ? { opacity: 1, y: 0 } : { opacity: 0.9, y: 0 }}
                            transition={{ delay: open ? 0.15 + j * 0.04 : 0, duration: 0.4, ease: EASE.outExpo }}
                          >
                            <Link
                              to={`/mon/${f.slug}`}
                              className="block rounded-full border border-paper/30 bg-black/10 px-3.5 py-1.5 text-sm backdrop-blur-sm transition-colors hover:bg-paper hover:text-ink"
                            >
                              {f.name}
                            </Link>
                          </motion.li>
                        ))}
                      </ul>
                    </motion.div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
