import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cx } from "~/shared/utils/format";

/** Search input with debounced commit, clear button and "/" shortcut to focus. */
export function FoodSearch({
  value,
  onChange,
  className,
  placeholder = "Tìm phở, bún bò, bánh xèo… (gõ không dấu cũng được)",
}: {
  value: string;
  onChange: (q: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  useEffect(() => setDraft(value), [value]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (draft === value) return;
    const t = setTimeout(() => onChange(draft), 220);
    return () => clearTimeout(t);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <motion.label
      animate={{ scale: focused ? 1.01 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={cx(
        "relative flex h-16 items-center gap-3 rounded-full bg-paper px-6 shadow-card ring-1 transition-[box-shadow] duration-300",
        focused ? "ring-2 ring-matcha-500 shadow-lift" : "ring-line",
        className,
      )}
    >
      <motion.span animate={{ rotate: focused ? -12 : 0, scale: focused ? 1.1 : 1 }} className="text-ink-mute">
        <Search size={22} />
      </motion.span>
      <span className="sr-only">Tìm món ăn</span>
      <input
        ref={ref}
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => e.key === "Enter" && onChange(draft)}
        placeholder={placeholder}
        className="h-full flex-1 bg-transparent text-base outline-none placeholder:text-ink-mute [&::-webkit-search-cancel-button]:hidden"
      />
      <AnimatePresence>
        {draft ? (
          <motion.button
            key="clear"
            type="button"
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            onClick={() => {
              setDraft("");
              onChange("");
              ref.current?.focus();
            }}
            aria-label="Xoá tìm kiếm"
            className="grid size-9 place-items-center rounded-full bg-paper-2 text-ink-soft hover:bg-ink hover:text-paper"
          >
            <X size={16} />
          </motion.button>
        ) : (
          <kbd key="kbd" className="hidden rounded-md border border-line px-2 py-0.5 text-xs text-ink-mute md:block">/</kbd>
        )}
      </AnimatePresence>
    </motion.label>
  );
}
