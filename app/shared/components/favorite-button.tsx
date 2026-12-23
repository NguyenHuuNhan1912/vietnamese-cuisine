import { AnimatePresence, motion } from "motion/react";
import { Heart } from "lucide-react";
import { useUserData, userActions } from "~/services/storage/user-store";
import { SPRING } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { toast } from "./toast";

const BURST = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8);

export function FavoriteButton({
  foodId,
  foodName,
  className,
  size = "md",
  variant = "glass",
}: {
  foodId: string;
  foodName: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "glass" | "solid";
}) {
  const active = useUserData((d) => d.favorites.includes(foodId));
  const dim = size === "sm" ? "size-9" : size === "lg" ? "size-14" : "size-11";
  const icon = size === "sm" ? 16 : size === "lg" ? 24 : 19;

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = userActions.toggle("favorites", foodId);
    if (!ok) {
      toast({ tone: "error", title: "Không lưu được", body: "Trình duyệt đang chặn bộ nhớ cục bộ." });
      return;
    }
    toast({
      tone: active ? "neutral" : "success",
      title: active ? "Đã bỏ khỏi yêu thích" : "Đã thêm vào yêu thích",
      body: foodName,
    });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? `Bỏ ${foodName} khỏi yêu thích` : `Thêm ${foodName} vào yêu thích`}
      whileTap={{ scale: 0.82 }}
      transition={SPRING.snappy}
      className={cx(
        // callers often position the button absolutely; only default to relative otherwise
        /\b(absolute|fixed|sticky)\b/.test(className ?? "") ? null : "relative",
        "grid place-items-center rounded-full transition-colors duration-300",
        dim,
        variant === "glass"
          ? "bg-paper/80 text-ink backdrop-blur-md hover:bg-paper"
          : "bg-ink text-paper hover:bg-matcha-600 hover:text-cream",
        active && "text-matcha-500",
        className,
      )}
    >
      <motion.span
        key={String(active)}
        initial={{ scale: active ? 0.4 : 1 }}
        animate={{ scale: 1 }}
        transition={SPRING.bouncy}
        className="grid place-items-center"
      >
        <Heart size={icon} strokeWidth={2} fill={active ? "currentColor" : "none"} />
      </motion.span>
      <AnimatePresence>
        {active && (
          <motion.span key="burst" className="pointer-events-none absolute inset-0" aria-hidden>
            {BURST.map((a, i) => (
              <motion.span
                key={i}
                className="absolute top-1/2 left-1/2 size-1.5 rounded-full"
                style={{ backgroundColor: i % 2 ? "var(--color-turmeric-400)" : "var(--color-matcha-500)" }}
                initial={{ x: "-50%", y: "-50%", opacity: 1, scale: 1 }}
                animate={{
                  x: `calc(-50% + ${Math.cos(a) * 26}px)`,
                  y: `calc(-50% + ${Math.sin(a) * 26}px)`,
                  opacity: 0,
                  scale: 0.3,
                }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
