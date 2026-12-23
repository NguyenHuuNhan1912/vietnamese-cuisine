import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import type { Region } from "~/types";
import { Reveal, Stagger, StaggerItem } from "~/shared/motion/primitives";

/** North: quiet numbered columns with hairlines. */
export function TraitsColumns({ region }: { region: Region }) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10">
      <Reveal>
        <p className="display-italic max-w-4xl text-3xl leading-snug text-ink-soft md:text-4xl">{region.culture}</p>
      </Reveal>
      <Stagger className="mt-20 grid gap-10 md:grid-cols-3">
        {region.flavorTraits.map((t, i) => (
          <StaggerItem key={t.title} className="border-t border-ink/20 pt-6">
            <span className="display-italic text-5xl text-herb-600">0{i + 1}</span>
            <h3 className="display mt-4 text-3xl">{t.title}</h3>
            <p className="mt-3 leading-relaxed text-ink-soft">{t.body}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/** Central: horizontal storytelling driven by vertical scroll (desktop), stacked on mobile. */
export function TraitsHorizontal({ region }: { region: Region }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-62%"]);
  const panels = [{ title: "Văn hoá ẩm thực", body: region.culture }, ...region.flavorTraits];

  return (
    <>
      <section ref={ref} className="fixed-tone relative hidden h-[300vh] bg-lacquer text-paper lg:block" aria-label="Đặc trưng hương vị">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <motion.div style={{ x }} className="flex gap-8 pl-[8vw] will-change-transform">
            <div className="flex w-[34vw] shrink-0 flex-col justify-center">
              <p className="eyebrow text-matcha-300">Đặc trưng hương vị</p>
              <h2 className="display mt-5 text-7xl">
                Vị miền Trung, <span className="display-italic text-matcha-300">kể bằng bốn chương.</span>
              </h2>
            </div>
            {panels.map((p, i) => (
              <article key={p.title} className="flex h-[62vh] w-[38vw] shrink-0 flex-col justify-between rounded-[2.5rem] bg-paper/[0.06] p-10 ring-1 ring-paper/10">
                <span className="display-italic text-8xl text-matcha-300/80">{["I", "II", "III", "IV"][i]}</span>
                <div>
                  <h3 className="display text-5xl">{p.title}</h3>
                  <p className="mt-5 text-lg leading-relaxed text-paper/70">{p.body}</p>
                </div>
              </article>
            ))}
          </motion.div>
        </div>
      </section>
      <section className="fixed-tone bg-lacquer px-5 py-20 text-paper lg:hidden">
        <h2 className="display text-5xl">
          Vị miền Trung, <span className="display-italic text-matcha-300">kể bằng bốn chương.</span>
        </h2>
        <div className="mt-10 space-y-5">
          {panels.map((p, i) => (
            <Reveal key={p.title} className="rounded-[2rem] bg-paper/[0.06] p-7 ring-1 ring-paper/10">
              <span className="display-italic text-5xl text-matcha-300/80">{["I", "II", "III", "IV"][i]}</span>
              <h3 className="display mt-4 text-3xl">{p.title}</h3>
              <p className="mt-3 leading-relaxed text-paper/70">{p.body}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

const BLOCK = ["fixed-tone bg-herb-600 text-paper", "fixed-tone bg-matcha-500 text-paper", "fixed-tone bg-ink text-paper"];

/** South: bold colour blocks, sunny and direct. */
export function TraitsBlocks({ region }: { region: Region }) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10">
      <div className="grid gap-4 md:grid-cols-6">
        <Reveal className="rounded-[2.5rem] bg-paper-2 p-8 md:col-span-6 md:p-12">
          <p className="eyebrow text-matcha-600">Văn hoá ẩm thực</p>
          <p className="display mt-5 max-w-4xl text-3xl leading-snug md:text-5xl">{region.culture}</p>
        </Reveal>
        {region.flavorTraits.map((t, i) => (
          <Reveal key={t.title} delay={i * 0.08} className={`rounded-[2.5rem] p-8 md:p-10 ${BLOCK[i]} ${i === 0 ? "md:col-span-3" : i === 1 ? "md:col-span-3" : "md:col-span-6"}`}>
            <h3 className="display text-4xl md:text-5xl">{t.title}</h3>
            <p className="mt-4 max-w-xl text-lg leading-relaxed opacity-85">{t.body}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
