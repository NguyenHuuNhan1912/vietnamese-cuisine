import { motion } from "motion/react";
import { Coffee, Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { useId } from "react";
import type { MealTime } from "~/types";
import { MEAL_TIMES } from "~/data/taxonomy";
import { SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

export const MEAL_ICON: Record<MealTime, LucideIcon> = {
  sang: Sunrise,
  trua: Sun,
  chieu: Coffee,
  toi: Moon,
};

/** Segmented control for the four meals of the day. Keyboard: arrow keys move. */
export function MealSelector({
  value,
  onChange,
  className,
  inverted = false,
}: {
  value: MealTime | null;
  onChange: (m: MealTime) => void;
  className?: string;
  inverted?: boolean;
}) {
  const id = useId();
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = MEAL_TIMES[(i + (e.key === "ArrowRight" ? 1 : MEAL_TIMES.length - 1)) % MEAL_TIMES.length];
    onChange(next.id);
    document.getElementById(`${id}-${next.id}`)?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label="Chọn bữa ăn"
      className={cx(
        "grid grid-cols-4 gap-1 rounded-[1.4rem] p-1.5",
        inverted ? "bg-paper/10" : "bg-paper-2 ring-1 ring-line/70",
        className,
      )}
    >
      {MEAL_TIMES.map((m, i) => {
        const Icon = MEAL_ICON[m.id];
        const active = value === m.id;
        return (
          <button
            key={m.id}
            id={`${id}-${m.id}`}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (!value && i === 0) ? 0 : -1}
            onClick={() => onChange(m.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              "relative flex flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-sm font-medium transition-colors duration-300",
              active ? "text-paper" : inverted ? "text-paper/70 hover:text-paper" : "text-ink-soft hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                className="absolute inset-0 rounded-2xl bg-matcha-500 shadow-[0_8px_20px_-8px_var(--color-matcha-500)]"
                transition={SPRING.snappy}
              />
            )}
            <motion.span
              className="relative"
              animate={active ? { rotate: [0, -12, 10, 0], scale: [1, 1.15, 1] } : { rotate: 0, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Icon size={18} />
            </motion.span>
            <span className="relative">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
