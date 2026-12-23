import { AnimatePresence, motion } from "motion/react";
import { Check, Info, TriangleAlert } from "lucide-react";
import { useSyncExternalStore } from "react";
import { SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";

type Tone = "success" | "error" | "neutral";
interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  body?: string;
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function toast(t: Omit<ToastItem, "id">) {
  const id = ++seq;
  items = [...items.slice(-2), { ...t, id }];
  emit();
  timers.set(
    id,
    setTimeout(() => dismiss(id), 2800),
  );
}

function dismiss(id: number) {
  items = items.filter((x) => x.id !== id);
  const t = timers.get(id);
  if (t) clearTimeout(t);
  timers.delete(id);
  emit();
}

const EMPTY: ToastItem[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => EMPTY,
  );
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95, transition: { duration: 0.2 } }}
            transition={SPRING.snappy}
            className="fixed-tone pointer-events-auto flex min-w-64 max-w-sm items-center gap-3 rounded-2xl bg-lacquer/95 px-4 py-3 text-paper shadow-lift backdrop-blur"
            role="status"
            onClick={() => dismiss(t.id)}
          >
            <span
              className={cx(
                "grid size-8 shrink-0 place-items-center rounded-full",
                t.tone === "success" && "bg-herb-500",
                t.tone === "error" && "bg-matcha-500",
                t.tone === "neutral" && "bg-paper/15",
              )}
            >
              {t.tone === "success" ? <Check size={16} /> : t.tone === "error" ? <TriangleAlert size={16} /> : <Info size={16} />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{t.title}</span>
              {t.body && <span className="block truncate text-xs text-paper/70">{t.body}</span>}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
