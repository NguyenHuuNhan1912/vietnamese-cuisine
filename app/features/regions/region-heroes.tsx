import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import type { Food, Region } from "~/types";
import { FoodImage } from "~/shared/components/food-image";
import { ClipReveal, SplitHeading } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";

interface HeroProps {
  region: Region;
  hero: Food;
  extras: Food[];
  stats: { foods: number; provinces: number };
}

function Stats({ stats, light = false }: { stats: HeroProps["stats"]; light?: boolean }) {
  return (
    <dl className={`mt-10 flex gap-10 ${light ? "text-paper" : ""}`}>
      <div>
        <dd className="display text-5xl">{stats.foods}</dd>
        <dt className={`text-sm ${light ? "text-paper/60" : "text-ink-mute"}`}>món ăn</dt>
      </div>
      <div>
        <dd className="display text-5xl">{stats.provinces}</dd>
        <dt className={`text-sm ${light ? "text-paper/60" : "text-ink-mute"}`}>tỉnh, thành</dt>
      </div>
    </dl>
  );
}

/** Miền Bắc — quiet, misty, vertical. Arched image, generous whitespace. */
export function NorthHero({ region, hero, stats }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-herb-100/60 pt-32 pb-20 md:pt-40">
      <div className="mx-auto grid max-w-[1440px] items-end gap-12 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="eyebrow text-herb-700">I — {region.headline}</p>
          <SplitHeading as="h1" animateOnMount lines={["Miền", <span key="b" className="display-italic text-herb-600">Bắc</span>]} className="display mt-6 text-[clamp(5rem,14vw,12rem)]" />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 max-w-lg text-lg leading-relaxed text-ink-soft">
            {region.intro}
          </motion.p>
          <Stats stats={stats} />
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <ClipReveal animateOnMount direction="up" className="aspect-[3/4] overflow-hidden rounded-t-[999px] rounded-b-[2rem]">
            <FoodImage photo={hero.image} sizes="(min-width: 1024px) 38vw, 90vw" priority className="h-full w-full" />
          </ClipReveal>
          <p className="mt-3 text-right text-sm text-ink-mute">{hero.name}</p>
        </div>
      </div>
    </section>
  );
}

/** Miền Trung — dramatic, full-bleed, lacquer dark with matcha accents. */
export function CentralHero({ region, hero, stats }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.25]);
  return (
    <section ref={ref} className="fixed-tone relative flex min-h-[100svh] items-end overflow-hidden bg-lacquer text-paper">
      <motion.div style={{ scale }} className="absolute inset-0">
        <FoodImage photo={hero.image} sizes="100vw" priority className="h-full w-full" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-lacquer via-lacquer/50 to-lacquer/10" />
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-16 md:px-10 md:pb-24">
        <p className="eyebrow text-matcha-300">II — {region.headline}</p>
        <SplitHeading as="h1" animateOnMount lines={[<span key="a">Miền <span className="display-italic text-matcha-300">Trung</span></span>]} className="display mt-6 text-[clamp(5rem,15vw,14rem)]" />
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, ease: EASE.outExpo, duration: 0.9 }} className="max-w-lg text-lg leading-relaxed text-paper/80">
            {region.intro}
          </motion.p>
          <div className="md:justify-self-end">
            <Stats stats={stats} light />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Miền Nam — sunny, generous, a fanned row of photos on turmeric. */
export function SouthHero({ region, hero, extras, stats }: HeroProps) {
  const fan = [extras[0], hero, extras[1]].filter((f): f is Food => Boolean(f));
  return (
    <section className="grain relative overflow-hidden bg-turmeric-300 pt-32 pb-24 md:pt-40">
      <div className="mx-auto max-w-[1440px] px-5 text-center md:px-10">
        <p className="eyebrow text-ink">III — {region.headline}</p>
        <SplitHeading as="h1" animateOnMount lines={[<span key="a">Miền <span className="display-italic text-matcha-600">Nam</span></span>]} className="display mt-6 text-[clamp(5rem,15vw,13rem)]" />
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">
          {region.intro}
        </motion.p>
      </div>
      <div className="relative mx-auto mt-14 flex max-w-5xl items-end justify-center px-5">
        {fan.map((f, i) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, y: 80, rotate: 0 }}
            animate={{ opacity: 1, y: i === 1 ? -20 : 0, rotate: (i - 1) * 8 }}
            transition={{ delay: 0.4 + i * 0.12, duration: 1.1, ease: EASE.outExpo }}
            whileHover={{ y: i === 1 ? -36 : -16, rotate: (i - 1) * 4 }}
            className={`relative ${i === 1 ? "z-10 w-[44%]" : "-mx-6 w-[34%]"}`}
          >
            <FoodImage photo={f.image} sizes="(min-width: 768px) 30vw, 45vw" priority className="aspect-[3/4] rounded-[1.75rem] shadow-lift ring-8 ring-paper" />
          </motion.div>
        ))}
      </div>
      <div className="mt-6 flex justify-center">
        <Stats stats={stats} />
      </div>
    </section>
  );
}
