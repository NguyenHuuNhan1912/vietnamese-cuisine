import { motion } from "motion/react";
import { NavLink } from "react-router";
import { SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { MOBILE_TABS } from "./nav-items";

/** App-style bottom tab bar on small screens; thumbs reach it easily. */
export function MobileTabs() {
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed-tone fixed inset-x-3 bottom-3 z-40 rounded-[1.6rem] bg-lacquer/92 dark:ring-1 dark:ring-white/10 p-1.5 shadow-lift backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="grid grid-cols-5">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to} end={to === "/"} className="relative flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[0.65rem] font-medium">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-2xl bg-matcha-500" transition={SPRING.snappy} />
                  )}
                  <Icon size={20} className={cx("relative transition-colors", isActive ? "text-cream" : "text-paper/65")} />
                  <span className={cx("relative transition-colors", isActive ? "text-paper" : "text-paper/55")}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
