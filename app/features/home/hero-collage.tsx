import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { Link } from "react-router";
import type { Food, Province } from "~/types";
import { StarMark } from "~/shared/components/brand";
import { FoodImage } from "~/shared/components/food-image";
import { ClipReveal } from "~/shared/motion/primitives";
import { DURATION, EASE, SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

interface Layer {
  className: string;
  shape: string;
  depth: number;
  delay: number;
  direction: "up" | "down" | "left" | "right";
  sizes: string;
  tagSide?: "left" | "right";
}

const LAYERS: Layer[] = [
  {
    className: "right-[8%] top-[2%] w-[54%] aspect-[3/4] z-10",
    shape: "rounded-t-[999px] rounded-b-[2.2rem]",
    depth: 18,
    delay: 0.25,
    direction: "up",
    sizes: "(min-width: 1024px) 32vw, 60vw",
    tagSide: "left",
  },
  {
    className: "left-[3%] bottom-[4%] w-[36%] aspect-square z-20",
    shape: "rounded-full ring-[10px] ring-paper",
    depth: 34,
    delay: 0.5,
    direction: "right",
    sizes: "(min-width: 1024px) 22vw, 40vw",
  },
  {
    className: "right-[0%] bottom-[0%] w-[30%] aspect-[4/5] z-30 rotate-[5deg]",
    shape: "rounded-[1.6rem] ring-[8px] ring-paper shadow-lift",
    depth: 48,
    delay: 0.7,
    direction: "down",
    sizes: "(min-width: 1024px) 18vw, 34vw",
    tagSide: "right",
  },
  {
    className: "left-[9%] top-[8%] w-[25%] aspect-[5/6] z-0 -rotate-[7deg]",
    shape: "rounded-[1.8rem]",
    depth: 10,
    delay: 0.85,
    direction: "left",
    sizes: "(min-width: 1024px) 15vw, 28vw",
  },
];

function Depth({
  mx,
  my,
  depth,
  children,
  className,
}: {
  mx: MotionValue<number>;
  my: MotionValue<number>;
  depth: number;
  children: React.ReactNode;
  className?: string;
}) {
  const x = useSpring(useTransform(mx, (v) => v * depth), SPRING.soft);
  const y = useSpring(useTransform(my, (v) => v * depth), SPRING.soft);
  return (
    <motion.div style={{ x, y }} className={cx("absolute", className)}>
      {children}
    </motion.div>
  );
}

/** Layered, editorial collage of signature dishes. Every photo links to its dish. */
export function HeroCollage({
  foods,
  provinceById,
  mx,
  my,
}: {
  foods: Food[];
  provinceById: Map<string, Province>;
  mx: MotionValue<number>;
  my: MotionValue<number>;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      key="collage"
      className="relative h-full w-full"
      exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)", transition: { duration: 0.35 } }}
    >
      {LAYERS.slice(0, foods.length).map((layer, i) => {
        const food = foods[i];
        const place = provinceById.get(food.provinces[0])?.name;
        return (
          <Depth key={food.id} mx={mx} my={my} depth={reduce ? 0 : layer.depth} className={layer.className}>
            <Link to={`/mon/${food.slug}`} className="group block h-full w-full" aria-label={`${food.name}${place ? ` — ${place}` : ""}`}>
              <ClipReveal direction={layer.direction} delay={layer.delay} animateOnMount className={cx("h-full w-full overflow-hidden", layer.shape)}>
                <FoodImage
                  photo={food.image}
                  sizes={layer.sizes}
                  priority={i < 2}
                  className="h-full w-full"
                  imgClassName="transition-transform duration-[1400ms] group-hover:scale-[1.08]"
                />
              </ClipReveal>
              {layer.tagSide && (
                <motion.span
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: layer.delay + 0.9, duration: DURATION.base, ease: EASE.outExpo }}
                  className={cx(
                    "absolute bottom-6 z-10 flex items-center gap-2 rounded-full bg-paper/90 py-1.5 pr-3.5 pl-1.5 text-xs font-semibold shadow-card backdrop-blur transition-transform duration-500 group-hover:-translate-y-1",
                    layer.tagSide === "left" ? "-left-6" : "-right-3",
                  )}
                >
                  <span className="grid size-6 place-items-center rounded-full bg-matcha-500 text-cream">
                    <StarMark className="w-3.5" />
                  </span>
                  {food.name}
                  {place && <span className="font-normal text-ink-mute">· {place}</span>}
                </motion.span>
              )}
            </Link>
          </Depth>
        );
      })}

      {/* rotating stamp */}
      <Depth mx={mx} my={my} depth={reduce ? 0 : 26} className="top-[42%] left-[33%] z-40 hidden sm:block">
        <motion.div
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 1.1, ...SPRING.bouncy }}
          className="relative grid size-28 place-items-center rounded-full bg-turmeric-400 text-ink shadow-lift md:size-32"
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 animate-spin-slow" aria-hidden>
            <defs>
              <path id="stamp-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
            </defs>
            <text className="fill-ink text-[8.4px] font-semibold tracking-[0.2em] uppercase">
              <textPath href="#stamp-circle">Mỗi ngày một món ngon · mỗi vùng một vị ·</textPath>
            </text>
          </svg>
          <StarMark className="w-10 text-matcha-500" />
        </motion.div>
      </Depth>

      {/* floating ornaments */}
      <motion.span
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        className="absolute top-[4%] right-[2%] z-0 animate-float"
      >
        <StarMark className="w-10 text-turmeric-400" />
      </motion.span>
      <motion.span
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-[38%] left-[0%] z-0 animate-float [animation-delay:-3s]"
      >
        <StarMark className="w-6 text-matcha-500" />
      </motion.span>
    </motion.div>
  );
}
