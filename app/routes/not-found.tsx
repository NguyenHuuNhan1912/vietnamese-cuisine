import { motion } from "motion/react";
import { Compass, Dices, Home } from "lucide-react";
import type { Route } from "./+types/not-found";
import { VietnamFlag } from "~/shared/components/brand";
import { ButtonLink } from "~/shared/components/ui";
import { EASE } from "~/shared/motion/tokens";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () => seo({ title: "Không tìm thấy trang" });

/** Catch-all for unknown URLs. (A static SPA host cannot send a real 404 status.) */
export default function NotFound() {
  return (
    <section className="relative grid min-h-dvh place-items-center overflow-hidden px-5 pt-28 pb-20">
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
        animate={{ opacity: 0.08, scale: 1, rotate: -4 }}
        transition={{ duration: 1.2, ease: EASE.outExpo }}
        className="pointer-events-none absolute inset-0 grid place-items-center"
      >
        <span className="display text-[42vw] leading-none text-matcha-500">404</span>
      </motion.div>
      <div className="relative max-w-xl text-center">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: EASE.outExpo }} className="mx-auto w-fit">
          <VietnamFlag className="h-14 w-auto rounded-md shadow-lift" wave />
        </motion.div>
        <motion.h1
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE.outExpo }}
          className="display mt-8 text-5xl md:text-7xl"
        >
          Lạc đường <span className="display-italic text-matcha-500">rồi!</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-5 text-lg text-ink-soft">
          Trang bạn tìm không tồn tại hoặc đã được dời đi. Nhưng đói thì vẫn phải ăn — mình quay lại tìm món nhé.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-9 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/" tone="matcha">
            <Home size={17} /> Về trang chủ
          </ButtonLink>
          <ButtonLink to="/kham-pha" tone="outline">
            <Compass size={17} /> Khám phá món
          </ButtonLink>
          <ButtonLink to="/vong-quay" tone="ghost">
            <Dices size={17} /> Quay món
          </ButtonLink>
        </motion.div>
      </div>
    </section>
  );
}
