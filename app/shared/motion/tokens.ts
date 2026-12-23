import type { Transition, Variants } from "motion/react";

/**
 * Motion tokens. Every animation in the app picks from these so that the
 * rhythm stays consistent: quick feedback for controls, expressive easing
 * for reveals, springs for things the user drags or touches.
 */
export const EASE = {
  outExpo: [0.16, 1, 0.3, 1],
  inOutQuart: [0.76, 0, 0.24, 1],
  outQuart: [0.25, 1, 0.5, 1],
} as const satisfies Record<string, [number, number, number, number]>;

export const DURATION = {
  instant: 0.15,
  fast: 0.25,
  base: 0.5,
  slow: 0.85,
  cinematic: 1.25,
} as const;

export const SPRING = {
  snappy: { type: "spring", stiffness: 520, damping: 34, mass: 0.7 },
  soft: { type: "spring", stiffness: 160, damping: 22, mass: 0.9 },
  bouncy: { type: "spring", stiffness: 420, damping: 14, mass: 0.6 },
} as const satisfies Record<string, Transition>;

export const STAGGER = {
  tight: 0.04,
  base: 0.08,
  loose: 0.14,
} as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE.outExpo } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: DURATION.base, ease: EASE.outQuart } },
};

export const staggerContainer = (stagger: number = STAGGER.base, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

/** Direction-aware clip-path reveal for imagery. */
export type RevealDirection = "up" | "down" | "left" | "right";

export const clipFrom: Record<RevealDirection, string> = {
  up: "inset(100% 0% 0% 0%)",
  down: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};

export const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;
