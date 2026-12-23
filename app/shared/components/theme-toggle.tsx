import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useHydrated } from "~/shared/hooks/use-client";
import { SPRING } from "~/shared/motion/tokens";
import { useTheme } from "~/shared/theme";
import { cx } from "~/shared/utils/format";

/** Switches between light and dark. The "follow device" option lives in preferences. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, setPref } = useTheme();
  const hydrated = useHydrated();
  const dark = hydrated && resolved === "dark";
  const label = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";

  return (
    <button
      type="button"
      onClick={() => setPref(dark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={cx(
        "relative grid size-11 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/5",
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ y: 18, rotate: -60, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -18, rotate: 60, opacity: 0 }}
          transition={SPRING.snappy}
          className="grid place-items-center"
        >
          {dark ? <Moon size={19} /> : <Sun size={20} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
