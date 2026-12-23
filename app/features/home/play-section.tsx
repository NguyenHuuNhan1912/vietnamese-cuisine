import { motion } from "motion/react";
import { ArrowUpRight, Dices, Route as RouteIcon } from "lucide-react";
import { Link } from "react-router";
import type { Food } from "~/types";
import { FoodImage } from "~/shared/components/food-image";
import { Reveal } from "~/shared/motion/primitives";

export function PlaySection({ wheelFoods, journeyFoods }: { wheelFoods: Food[]; journeyFoods: Food[] }) {
  return (
    <section className="mx-auto grid max-w-[1440px] gap-5 px-5 md:px-10 lg:grid-cols-[1.2fr_1fr]" aria-label="Vòng quay và hành trình">
      <Reveal>
        <Link to="/vong-quay" className="fixed-tone group relative flex h-full min-h-[440px] overflow-hidden rounded-[2.5rem] bg-matcha-500 p-8 text-paper md:p-12">
          <div className="relative z-10 flex max-w-sm flex-col">
            <Dices size={32} />
            <h2 className="display mt-6 text-5xl md:text-6xl">
              Để chiếc bụng <span className="display-italic">quyết định!</span>
            </h2>
            <p className="mt-4 text-paper/80">Quay vòng quay theo miền, theo bữa, theo ngân sách. Kết quả luôn nằm trong thực đơn thật.</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
              Quay ngay <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </span>
          </div>
          {/* mini wheel */}
          <motion.div
            aria-hidden
            className="absolute top-1/2 -right-40 size-[30rem] -translate-y-1/2 md:-right-24"
            whileHover={{ rotate: 40 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute inset-0 overflow-hidden rounded-full ring-[10px] ring-paper/30">
              {wheelFoods.slice(0, 6).map((f, i) => (
                <div key={f.id} className="absolute inset-0" style={{ clipPath: "polygon(50% 50%, 100% 21.13%, 100% 78.87%)", transform: `rotate(${i * 60}deg)` }}>
                  <FoodImage photo={f.image} sizes="400px" className="absolute inset-0" />
                </div>
              ))}
            </div>
            <div className="absolute inset-1/2 size-16 -translate-1/2 rounded-full bg-paper shadow-lift" />
          </motion.div>
        </Link>
      </Reveal>
      <Reveal delay={0.12}>
        <Link to="/hanh-trinh" className="group relative flex h-full min-h-[440px] flex-col overflow-hidden rounded-[2.5rem] bg-turmeric-300 p-8 md:p-12">
          <RouteIcon size={32} />
          <h2 className="display mt-6 text-5xl md:text-6xl">
            Một ngày <span className="display-italic text-matcha-600">ăn trọn</span> một vùng đất.
          </h2>
          <p className="mt-4 max-w-sm text-ink-soft">Chọn địa phương và ngân sách, nhận lịch ăn sáng – trưa – chiều – tối, đổi từng món và lưu lại.</p>
          <ol className="mt-8 flex -space-x-4">
            {journeyFoods.slice(0, 4).map((f, i) => (
              <motion.li
                key={f.id}
                className="relative"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.08 }}
                style={{ zIndex: 4 - i }}
              >
                <FoodImage photo={f.image} sizes="96px" className="size-20 rounded-full ring-4 ring-turmeric-300 transition-transform duration-500 group-hover:-translate-y-2" />
              </motion.li>
            ))}
          </ol>
          <span className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold">
            Lên hành trình <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </span>
        </Link>
      </Reveal>
    </section>
  );
}
