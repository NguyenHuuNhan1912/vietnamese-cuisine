import { motion } from "motion/react";
import { ArrowUpRight, Loader2, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import type { PriceRange } from "~/types";
import { SPRING } from "~/shared/motion/tokens";
import { cx, formatPrice, formatPriceShort } from "~/shared/utils/format";

type Tone = "ink" | "matcha" | "paper" | "ghost" | "outline";

const toneClass: Record<Tone, string> = {
  ink: "bg-ink text-paper hover:bg-matcha-600 hover:text-cream",
  matcha: "fixed-tone bg-matcha-500 text-paper hover:bg-matcha-600 shadow-[0_10px_30px_-10px_var(--color-matcha-500)]",
  paper: "bg-paper text-ink hover:bg-turmeric-300",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
  outline: "border border-ink/20 text-ink hover:border-ink hover:bg-ink hover:text-paper",
};

const base =
  "group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-medium transition-[background-color,color,border-color,box-shadow] duration-300 disabled:cursor-not-allowed disabled:opacity-50";

const sizeClass = {
  sm: "h-9 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

export function Button({
  children,
  tone = "ink",
  size = "md",
  className,
  loading,
  ...rest
}: {
  children: ReactNode;
  tone?: Tone;
  size?: keyof typeof sizeClass;
  loading?: boolean;
} & Omit<React.ComponentProps<typeof motion.button>, "children">) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={SPRING.snappy}
      className={cx(base, toneClass[tone], sizeClass[size], className)}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading && <Loader2 className="animate-spin" size={16} />}
      {children}
    </motion.button>
  );
}

export function ButtonLink({
  children,
  tone = "ink",
  size = "md",
  className,
  arrow = false,
  ...rest
}: LinkProps & { tone?: Tone; size?: keyof typeof sizeClass; arrow?: boolean }) {
  return (
    <Link className={cx(base, toneClass[tone], sizeClass[size], className)} {...rest}>
      {children}
      {arrow && (
        <ArrowUpRight
          size={18}
          className="transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
        />
      )}
    </Link>
  );
}

export function PriceBadge({
  price,
  short = false,
  className,
}: {
  price: PriceRange;
  short?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full bg-turmeric-100 px-2.5 py-1 text-xs font-semibold text-ink tabular-nums",
        className,
      )}
      title="Giá tham khảo, có thể thay đổi theo địa điểm và thời gian"
    >
      {short ? formatPriceShort(price) : formatPrice(price)}
    </span>
  );
}

export function Chip({
  active,
  children,
  onClick,
  className,
  ...rest
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "relative inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-300",
        active ? "text-cream" : "text-ink-soft hover:text-ink bg-paper-2/70 hover:bg-paper-3/70",
        className,
      )}
      {...rest}
    >
      {active && (
        <motion.span
          className="absolute inset-0 rounded-full bg-matcha-500 shadow-[0_6px_16px_-8px_var(--color-matcha-500)]"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING.snappy}
        />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
  align = "left",
  inverted = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  align?: "left" | "center";
  inverted?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center md:text-center",
        className,
      )}
    >
      <div className={cx("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className={cx("eyebrow mb-4 flex items-center gap-3", inverted ? "text-turmeric-300" : "text-matcha-600", align === "center" && "justify-center")}>
            <span className="h-px w-8 bg-current" />
            {eyebrow}
          </p>
        )}
        <div className={cx("display text-4xl md:text-6xl", inverted ? "text-paper" : "text-ink")}>{title}</div>
        {description && (
          <p className={cx("mt-5 max-w-xl text-base leading-relaxed md:text-lg", inverted ? "text-paper/70" : "text-ink-soft", align === "center" && "mx-auto")}>
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
  className,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={cx(
        "flex flex-col items-center rounded-[2rem] border border-dashed border-line bg-paper-2/40 px-6 py-16 text-center",
        className,
      )}
      role="status"
    >
      <span className="mb-5 grid size-16 place-items-center rounded-full bg-paper-3/70 text-ink-soft">
        {icon ?? <SearchX size={26} />}
      </span>
      <h3 className="display text-2xl md:text-3xl">{title}</h3>
      {body && <p className="mt-3 max-w-md text-ink-soft">{body}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </motion.div>
  );
}

export function LoadingState({ label = "Đang tải…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cx("flex flex-col items-center justify-center gap-4 py-16 text-ink-soft", className)}>
      <span className="relative grid size-14 place-items-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-paper-3 border-t-matcha-500" />
        <span className="size-2 rounded-full bg-turmeric-400" />
      </span>
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cx("animate-shimmer rounded-[1.75rem] bg-paper-3/60", className)} aria-hidden />
  );
}
