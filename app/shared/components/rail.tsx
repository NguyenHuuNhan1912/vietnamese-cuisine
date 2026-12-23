import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "~/shared/utils/format";

/**
 * Horizontal rail built on native scrolling + CSS scroll-snap.
 * Touch devices get native swipe and momentum; mouse users can drag with
 * inertia. Vertical page scroll is never captured.
 */
export function Rail({
  children,
  className,
  label,
  controls = true,
  itemGap = "gap-5 md:gap-6",
}: {
  children: ReactNode;
  className?: string;
  label: string;
  controls?: boolean;
  itemGap?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ active: false, x: 0, left: 0, lastX: 0, lastT: 0, v: 0, moved: 0 });
  const raf = useRef<number | null>(null);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [update]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = ref.current;
    if (!el) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    drag.current = { active: true, x: e.clientX, left: el.scrollLeft, lastX: e.clientX, lastT: performance.now(), v: 0, moved: 0 };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d.active || !el) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved > 4 && !dragging) {
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = d.left - dx;
    const now = performance.now();
    const dt = now - d.lastT || 16;
    d.v = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastT = now;
  };

  const endDrag = () => {
    const d = drag.current;
    const el = ref.current;
    if (!d.active || !el) return;
    d.active = false;
    if (!dragging) return;
    // inertia, then let scroll-snap settle
    let v = -d.v * 16;
    const step = () => {
      v *= 0.94;
      el.scrollLeft += v;
      if (Math.abs(v) > 0.5) raf.current = requestAnimationFrame(step);
      else setDragging(false);
    };
    raf.current = requestAnimationFrame(step);
  };

  return (
    <div className={cx("relative", className)}>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (drag.current.moved > 6) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = 0;
          }
        }}
        className={cx(
          "no-scrollbar flex overflow-x-auto overscroll-x-contain px-5 pb-6 md:px-10",
          itemGap,
          dragging ? "cursor-grabbing snap-none select-none" : "cursor-grab snap-x snap-mandatory",
        )}
        style={{ touchAction: "pan-x pan-y" }}
      >
        {children}
        <div aria-hidden className="w-1 shrink-0" />
      </div>
      {controls && (
        <div className="pointer-events-none absolute -top-20 right-5 hidden gap-2 md:right-10 md:flex">
          {([-1, 1] as const).map((dir) => {
            const disabled = dir === -1 ? edges.start : edges.end;
            return (
              <button
                key={dir}
                type="button"
                onClick={() => scrollByPage(dir)}
                disabled={disabled}
                aria-label={dir === -1 ? "Cuộn sang trái" : "Cuộn sang phải"}
                className="pointer-events-auto grid size-12 place-items-center rounded-full border border-ink/15 bg-paper text-ink transition-all duration-300 hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
              >
                {dir === -1 ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RailItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("shrink-0 snap-start", className)}>{children}</div>;
}
