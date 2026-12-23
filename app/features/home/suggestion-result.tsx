import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Dices, MapPin, RefreshCw, RotateCcw, Sparkles, UtensilsCrossed } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Food, Province } from "~/types";
import { BUDGET_BY_ID, MEAL_LABEL, REGION_LABEL } from "~/data/taxonomy";
import { FavoriteButton } from "~/shared/components/favorite-button";
import { FoodImage } from "~/shared/components/food-image";
import { Button, PriceBadge } from "~/shared/components/ui";
import { ClipReveal } from "~/shared/motion/primitives";
import { EASE, SPRING } from "~/shared/motion/tokens";
import type { SuggestCriteria } from "./use-suggestion";

const cardMotion = {
  initial: { opacity: 0, y: 40, rotate: -1.5, scale: 0.97 },
  animate: { opacity: 1, y: 0, rotate: 0, scale: 1, transition: { duration: 0.8, ease: EASE.outExpo } },
  exit: { opacity: 0, y: -24, scale: 0.97, transition: { duration: 0.3, ease: EASE.inOutQuart } },
};

export function criteriaLabels(c: SuggestCriteria): string[] {
  return [
    c.meal ? MEAL_LABEL[c.meal] : null,
    c.region ? REGION_LABEL[c.region] : "Cả nước",
    c.budget !== "any" ? BUDGET_BY_ID[c.budget].label : null,
  ].filter((x): x is string => Boolean(x));
}

export function SuggestionResult({
  food,
  mode,
  pool,
  criteria,
  provinceById,
  onAnother,
}: {
  food: Food;
  mode: "suggest" | "surprise";
  pool: number;
  criteria: SuggestCriteria;
  provinceById: Map<string, Province>;
  onAnother: () => void;
}) {
  const places = food.provinces
    .map((id) => provinceById.get(id))
    .filter((p): p is Province => Boolean(p));
  const [spin, setSpin] = useState(0);

  return (
    <motion.article
      key={food.id}
      {...cardMotion}
      aria-live="polite"
      className="fixed-tone relative grid overflow-hidden rounded-[2.25rem] bg-lacquer text-paper shadow-lift md:grid-cols-[1.05fr_1fr]"
    >
      <div className="relative">
        <ClipReveal direction="up" animateOnMount className="h-full">
          <FoodImage photo={food.image} sizes="(min-width: 1024px) 30vw, 100vw" priority className="aspect-[4/3] h-full md:aspect-auto md:min-h-[540px]" />
        </ClipReveal>
        <span className="absolute top-5 left-5 flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink shadow-card">
          {mode === "surprise" ? <Sparkles size={14} className="text-matcha-500" /> : <UtensilsCrossed size={14} className="text-matcha-500" />}
          {mode === "surprise" ? "Bất ngờ!" : "Gợi ý cho bạn"}
        </span>
        <FavoriteButton foodId={food.id} foodName={food.name} className="absolute top-4 right-4" />
      </div>

      <div className="relative flex flex-col p-7 md:p-9">
        <p className="eyebrow text-turmeric-300">Hôm nay bạn ăn</p>
        <h2 className="display mt-3 text-5xl leading-[0.95] md:text-6xl">
          {food.name.split(" ").map((w, i) => (
            <span key={`${w}-${i}`} className="reveal-mask inline-block pr-[0.22em] align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: "165%" }}
                animate={{ y: "0%" }}
                transition={{ delay: 0.25 + i * 0.07, duration: 0.9, ease: EASE.outExpo }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.5 } }}
          className="display-italic mt-4 text-xl text-paper/80"
        >
          {food.tagline}
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.6 } }}
          className="mt-4 line-clamp-4 text-sm leading-relaxed text-paper/65"
        >
          {food.description}
        </motion.p>

        <motion.ul
          initial="h"
          animate="s"
          variants={{ s: { transition: { staggerChildren: 0.06, delayChildren: 0.7 } } }}
          className="mt-6 flex flex-wrap gap-2"
        >
          {mode === "suggest" &&
            criteriaLabels(criteria).map((c) => (
              <motion.li
                key={c}
                variants={{ h: { opacity: 0, scale: 0.8 }, s: { opacity: 1, scale: 1 } }}
                className="flex items-center gap-1 rounded-full bg-herb-500/25 px-3 py-1 text-xs font-medium text-herb-100"
              >
                <Check size={12} /> {c}
              </motion.li>
            ))}
          <motion.li variants={{ h: { opacity: 0, scale: 0.8 }, s: { opacity: 1, scale: 1 } }}>
            <PriceBadge price={food.priceRange} />
          </motion.li>
        </motion.ul>

        {places.length > 0 && (
          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-paper/70">
            <MapPin size={15} className="text-turmeric-300" />
            Nổi tiếng ở{" "}
            {places.map((p, i) => (
              <span key={p.id}>
                <Link to={`/tinh/${p.slug}`} className="font-medium text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-turmeric-300">
                  {p.name}
                </Link>
                {i < places.length - 1 && ","}
              </span>
            ))}
            <span className="text-paper/40">· {REGION_LABEL[food.region]}</span>
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-3 pt-8">
          <Button
            tone="paper"
            onClick={() => {
              setSpin((s) => s + 1);
              onAnother();
            }}
          >
            <motion.span animate={{ rotate: spin * 360 }} transition={SPRING.soft} className="grid">
              <RefreshCw size={17} />
            </motion.span>
            Đổi món khác
          </Button>
          <Link
            to={`/mon/${food.slug}`}
            className="group inline-flex h-12 items-center gap-2 rounded-full border border-paper/25 px-6 font-medium transition-colors hover:border-paper hover:bg-paper hover:text-ink"
          >
            Xem chi tiết
            <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
        <p className="mt-4 text-xs text-paper/40">
          {mode === "suggest"
            ? `Chọn từ ${pool} món phù hợp với lựa chọn của bạn. Giá tham khảo.`
            : `Chọn ngẫu nhiên từ ${pool} món, bỏ qua mọi bộ lọc.`}
        </p>
      </div>
    </motion.article>
  );
}

/** Rapidly cycles dish names before the reveal — a short, playful beat. */
export function Shuffler({ foods, mode }: { foods: Food[]; mode: "suggest" | "surprise" }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => x + 1), 75);
    return () => window.clearInterval(id);
  }, []);
  const name = foods.length ? foods[(i * 7) % foods.length].name : "";
  return (
    <motion.div
      key="shuffler"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: "blur(8px)", transition: { duration: 0.25 } }}
      className="grid h-full min-h-[420px] place-items-center rounded-[2.25rem] bg-paper-2/70 ring-1 ring-line"
      role="status"
      aria-label="Đang chọn món"
    >
      <div className="text-center">
        <motion.span
          animate={{ rotate: [0, 90, 180, 270, 360] }}
          transition={{ duration: 0.9, ease: "linear", repeat: Infinity }}
          className="fixed-tone mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-matcha-500 text-paper shadow-lift"
        >
          {mode === "surprise" ? <Sparkles size={28} /> : <Dices size={28} />}
        </motion.span>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={i}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.07 }}
            className="display text-5xl text-ink md:text-6xl"
          >
            {name}
          </motion.p>
        </AnimatePresence>
        <p className="mt-4 text-sm text-ink-mute">{mode === "surprise" ? "Để chiếc bụng quyết định…" : "Đang lọc theo lựa chọn của bạn…"}</p>
      </div>
    </motion.div>
  );
}

export function NoMatch({
  kind,
  criteria,
  pool,
  onRelax,
  onRestart,
}: {
  kind: "empty" | "exhausted";
  criteria: SuggestCriteria;
  pool?: number;
  onRelax: (patch: Partial<SuggestCriteria>) => void;
  onRestart: () => void;
}) {
  return (
    <motion.div
      key={`nomatch-${kind}`}
      {...cardMotion}
      role="status"
      className="flex h-full min-h-[420px] flex-col justify-center rounded-[2.25rem] bg-paper-2 p-8 ring-1 ring-line md:p-12"
    >
      <p className="eyebrow text-matcha-600">{kind === "empty" ? "Chưa có món phù hợp" : "Hết món để đổi"}</p>
      <h2 className="display mt-4 text-4xl md:text-5xl">
        {kind === "empty" ? "Thực đơn chưa có món nào khớp tất cả điều kiện." : `Bạn đã xem hết ${pool} món phù hợp.`}
      </h2>
      <p className="mt-4 text-ink-soft">
        Điều kiện đang chọn: <strong className="text-ink">{criteriaLabels(criteria).join(" · ")}</strong>. Chúng tôi không tự bỏ bớt điều kiện của bạn — hãy chọn điều chỉnh bên dưới.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {kind === "exhausted" && (
          <Button tone="ink" onClick={onRestart}>
            <RotateCcw size={16} /> Xem lại từ đầu
          </Button>
        )}
        {criteria.budget !== "any" && (
          <Button tone="outline" onClick={() => onRelax({ budget: "any" })}>
            Bỏ giới hạn ngân sách
          </Button>
        )}
        {criteria.region && (
          <Button tone="outline" onClick={() => onRelax({ region: null })}>
            Mở rộng ra cả nước
          </Button>
        )}
        {criteria.meal && (
          <Button tone="outline" onClick={() => onRelax({ meal: null })}>
            Bữa nào cũng được
          </Button>
        )}
      </div>
    </motion.div>
  );
}
