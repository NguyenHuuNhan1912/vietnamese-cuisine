import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { ChevronDown, Heart, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useUserData } from "~/services/storage/user-store";
import { Logo, VietnamFlag } from "~/shared/components/brand";
import { ThemeToggle } from "~/shared/components/theme-toggle";
import { EASE, SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { PRIMARY_NAV, REGION_NAV } from "./nav-items";

export function Header() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const favCount = useUserData((d) => d.favorites.length);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    // functional update: the handler is registered once, so `hidden` here could be stale
    setHidden((h) => (y > 400 && y > prev + 4 ? true : y < prev - 4 ? false : h));
  });

  useEffect(() => setMenuOpen(false), [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-[80] -translate-y-20 rounded-full bg-ink px-4 py-2 text-sm text-paper focus:translate-y-0"
      >
        Bỏ qua điều hướng
      </a>
      <motion.header
        animate={{ y: hidden && !menuOpen ? "-110%" : "0%" }}
        transition={{ duration: 0.45, ease: EASE.outExpo }}
        className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5"
      >
        <div
          className={cx(
            "mx-auto flex max-w-[1440px] items-center justify-between rounded-full px-4 transition-[height,background-color,box-shadow,backdrop-filter] duration-500 md:px-6",
            scrolled
              ? "h-16 bg-paper/80 shadow-card backdrop-blur-xl backdrop-saturate-150"
              : "h-[4.5rem] bg-paper/70 ring-1 ring-line/40 backdrop-blur-md", // stays legible over dark page heroes
          )}
        >
          <Logo />

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            <RegionsMenu />
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="relative rounded-full px-3.5 py-2 text-[0.92rem] font-medium text-ink-soft transition-colors hover:text-ink"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-matcha-500 shadow-[0_6px_18px_-8px_var(--color-matcha-500)]"
                        transition={SPRING.snappy}
                      />
                    )}
                    <span className={cx("relative transition-colors", isActive && "text-cream")}>{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Link
              to="/yeu-thich"
              aria-label={`Yêu thích (${favCount} món)`}
              className="relative grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5"
            >
              <Heart size={20} />
              <AnimatePresence>
                {favCount > 0 && (
                  <motion.span
                    key={favCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={SPRING.bouncy}
                    className="absolute top-1 right-1 grid min-w-[1.1rem] place-items-center rounded-full bg-matcha-500 px-1 text-[0.65rem] font-bold text-cream"
                  >
                    {favCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
            <Link
              to="/#hom-nay"
              className="hidden h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-paper transition-colors duration-300 hover:bg-matcha-600 hover:text-cream md:inline-flex"
            >
              Hôm nay ăn gì?
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              className="grid size-11 place-items-center rounded-full bg-ink text-paper lg:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>{menuOpen && <MobileMenu favCount={favCount} />}</AnimatePresence>
    </>
  );
}

function RegionsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const active = location.pathname.startsWith("/mien/");

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className={cx(
          "relative flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.92rem] font-medium transition-colors",
          active ? "text-cream" : "text-ink-soft hover:text-ink",
        )}
      >
        {active && (
          <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-matcha-500 shadow-[0_6px_18px_-8px_var(--color-matcha-500)]" transition={SPRING.snappy} />
        )}
        <span className="relative">Ba miền</span>
        <ChevronDown size={15} className={cx("relative transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98, transition: { duration: 0.15 } }}
            transition={SPRING.snappy}
            className="absolute top-full left-0 w-72 origin-top-left pt-3"
          >
            <div className="rounded-3xl bg-paper p-2 shadow-lift ring-1 ring-line/60">
              {REGION_NAV.map((r, i) => (
                <Link
                  key={r.to}
                  to={r.to}
                  className="group flex items-center gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-paper-2"
                >
                  <span className="display-italic text-2xl text-matcha-500">{["I", "II", "III"][i]}</span>
                  <span>
                    <span className="block font-semibold">{r.label}</span>
                    <span className="block text-xs text-ink-mute">{r.note}</span>
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileMenu({ favCount }: { favCount: number }) {
  const links = [{ to: "/", label: "Trang chủ" }, ...PRIMARY_NAV, { to: "/yeu-thich", label: `Yêu thích${favCount ? ` (${favCount})` : ""}` }];
  return (
    <motion.div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      initial={{ clipPath: "circle(0% at calc(100% - 3rem) 3rem)" }}
      animate={{ clipPath: "circle(150% at calc(100% - 3rem) 3rem)" }}
      exit={{ clipPath: "circle(0% at calc(100% - 3rem) 3rem)", transition: { duration: 0.5, ease: EASE.inOutQuart } }}
      transition={{ duration: 0.75, ease: EASE.inOutQuart }}
      className="fixed-tone grain fixed inset-0 z-40 overflow-y-auto bg-lacquer px-6 pt-28 pb-32 text-paper lg:hidden"
    >
      <motion.ul
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.25 } } }}
        className="relative z-10 space-y-1"
      >
        {links.map((l) => (
          <motion.li
            key={l.to}
            variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE.outExpo } } }}
          >
            <NavLink
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) =>
                cx("display block py-1.5 text-[2.6rem] transition-colors", isActive ? "text-matcha-300" : "text-paper hover:text-matcha-300")
              }
            >
              {l.label}
            </NavLink>
          </motion.li>
        ))}
      </motion.ul>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.6 } }}
        className="relative z-10 mt-10 border-t border-paper/15 pt-6"
      >
        <p className="eyebrow mb-4 text-paper/50">Ba miền</p>
        <div className="flex flex-wrap gap-2">
          {REGION_NAV.map((r) => (
            <Link key={r.to} to={r.to} className="rounded-full border border-paper/20 px-4 py-2 text-sm hover:bg-paper hover:text-ink">
              {r.label}
            </Link>
          ))}
        </div>
        <div className="mt-10 flex items-center gap-3 text-sm text-paper/60">
          <VietnamFlag className="w-8" />
          Mỗi ngày một món ngon, mỗi vùng một hương vị.
        </div>
      </motion.div>
    </motion.div>
  );
}
