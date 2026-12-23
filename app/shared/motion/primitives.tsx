import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from "motion/react";
import { useRef, type ElementType, type PointerEvent, type ReactNode } from "react";
import {
  DURATION,
  EASE,
  SPRING,
  STAGGER,
  VIEWPORT,
  clipFrom,
  fadeUp,
  staggerContainer,
  type RevealDirection,
} from "./tokens";

/** Fade + rise when the element enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "p" | "span";
}) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: DURATION.slow, ease: EASE.outExpo, delay }}
    >
      {children}
    </Comp>
  );
}

/** Children (using `fadeUp` or their own variants) appear one after another. */
export function Stagger({
  children,
  className,
  stagger = STAGGER.base,
  delay = 0,
  as = "div",
  inView = true,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
  as?: "div" | "ul" | "ol" | "section";
  inView?: boolean;
}) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      className={className}
      variants={staggerContainer(stagger, delay)}
      initial="hidden"
      {...(inView ? { whileInView: "show", viewport: VIEWPORT } : { animate: "show" })}
    >
      {children}
    </Comp>
  );
}

export function StaggerItem({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li" | "article";
}) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp className={className} variants={fadeUp}>
      {children}
    </Comp>
  );
}

/**
 * Heading whose lines slide up from behind a mask, one after another.
 * Pass lines explicitly so the break points are art-directed, not left to wrapping.
 */
export function SplitHeading({
  lines,
  as: Tag = "h2",
  className,
  lineClassName,
  delay = 0,
  stagger = 0.11,
  animateOnMount = false,
}: {
  lines: ReactNode[];
  as?: ElementType;
  className?: string;
  lineClassName?: string;
  delay?: number;
  stagger?: number;
  animateOnMount?: boolean;
}) {
  const trigger = animateOnMount
    ? { animate: "show" as const }
    : { whileInView: "show" as const, viewport: VIEWPORT };
  return (
    <Tag className={className}>
      <motion.span
        className="block"
        initial="hidden"
        {...trigger}
        variants={staggerContainer(stagger, delay)}
      >
        {lines.map((line, i) => (
          <span key={i} className="reveal-mask block">
            <motion.span
              className={`block will-change-transform ${lineClassName ?? ""}`}
              variants={{
                hidden: { y: "165%", rotate: 2 },
                show: {
                  y: "0%",
                  rotate: 0,
                  transition: { duration: DURATION.cinematic, ease: EASE.outExpo },
                },
              }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

/** Clip-path reveal from a chosen direction, with a gentle scale settle. */
export function ClipReveal({
  children,
  direction = "up",
  delay = 0,
  className,
  animateOnMount = false,
}: {
  children: ReactNode;
  direction?: RevealDirection;
  delay?: number;
  className?: string;
  animateOnMount?: boolean;
}) {
  const reduce = useReducedMotion();
  const trigger = animateOnMount
    ? { animate: { clipPath: "inset(0% 0% 0% 0%)", scale: 1 } }
    : { whileInView: { clipPath: "inset(0% 0% 0% 0%)", scale: 1 }, viewport: VIEWPORT };
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ clipPath: clipFrom[direction], scale: 1.06 }}
      {...trigger}
      transition={{ duration: DURATION.cinematic, ease: EASE.inOutQuart, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Translates its content against the scroll direction for depth. */
export function Parallax({
  children,
  offset = 60,
  className,
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  return (
    <div ref={ref} className={className}>
      <motion.div className="h-full w-full will-change-transform" style={reduce ? undefined : { y }}>
        {children}
      </motion.div>
    </div>
  );
}

/** Pulls toward the pointer slightly; springs back on leave. Desktop only by nature. */
export function Magnetic({
  children,
  strength = 0.25,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING.soft);
  const sy = useSpring(y, SPRING.soft);
  const reduce = useReducedMotion();

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.div
      className={`inline-block ${className ?? ""}`}
      style={{ x: sx, y: sy }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}

/** Subtle 3D tilt following the pointer (mouse only). */
export function Tilt({
  children,
  max = 6,
  className,
  ...rest
}: { children: ReactNode; max?: number; className?: string } & Omit<
  HTMLMotionProps<"div">,
  "children" | "style"
>) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, SPRING.soft);
  const sry = useSpring(ry, SPRING.soft);
  const reduce = useReducedMotion();

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * max * 2);
    rx.set(-py * max * 2);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };
  return (
    <motion.div
      {...rest}
      className={className}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.div>
  );
}
