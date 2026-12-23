import { motion, useScroll, useTransform } from "motion/react";
import { BookmarkPlus, Check, CheckCircle2, Clock, Expand, MapPin, Navigation, Share2, Tag, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, data } from "react-router";
import type { Route } from "./+types/food";
import type { Province } from "~/types";
import { CATEGORY_LABEL, FLAVOR_LABEL, MEAL_LABEL, REGION_LABEL, REGION_SLUG } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { getCatalog, pickFoods } from "~/services/catalog-service";
import { useUserData, userActions, type ListKey } from "~/services/storage/user-store";
import { FavoriteButton } from "~/shared/components/favorite-button";
import { FoodImage, PhotoCredit, photoUrl } from "~/shared/components/food-image";
import { Lightbox } from "~/shared/components/lightbox";
import { Rail, RailItem } from "~/shared/components/rail";
import { toast } from "~/shared/components/toast";
import { ButtonLink, PriceBadge } from "~/shared/components/ui";
import { useShare } from "~/shared/hooks/use-share";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "~/shared/motion/primitives";
import { SPRING } from "~/shared/motion/tokens";
import { cx, formatPrice } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const catalog = await getCatalog();
  const food = catalog.foodById.get(params.slug);
  if (!food) throw data("Không tìm thấy món ăn", { status: 404 });
  const provinces = food.provinces.map((id) => catalog.provinceById.get(id)).filter((p): p is Province => Boolean(p));
  return { food, provinces, related: pickFoods(catalog, food.relatedFoodIds) };
}


export const meta: Route.MetaFunction = ({ loaderData }) =>
  loaderData
    ? seo({
        title: loaderData.food.name,
        description: `${loaderData.food.tagline}. ${loaderData.food.description}`.slice(0, 160),
        image: photoUrl(loaderData.food.image, 1280),
        type: "article",
      })
    : seo({ title: "Không tìm thấy món ăn" });

function ListToggle({
  list,
  foodId,
  foodName,
  idle,
  done,
  icon: Icon,
}: {
  list: ListKey;
  foodId: string;
  foodName: string;
  /** label while not in the list */
  idle: string;
  /** label once in the list */
  done: string;
  icon: typeof Check;
}) {
  const active = useUserData((d) => d[list].includes(foodId));
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      transition={SPRING.snappy}
      aria-pressed={active}
      onClick={() => {
        if (!userActions.toggle(list, foodId)) {
          toast({ tone: "error", title: "Không lưu được", body: "Trình duyệt đang chặn bộ nhớ cục bộ." });
          return;
        }
        toast({ tone: active ? "neutral" : "success", title: active ? `Đã bỏ: ${done}` : done, body: foodName });
      }}
      className={cx(
        "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium backdrop-blur-md transition-colors",
        active ? "fixed-tone bg-herb-500 text-paper" : "bg-paper/85 text-ink hover:bg-paper",
      )}
    >
      {active ? <CheckCircle2 size={17} /> : <Icon size={17} />}
      {active ? done : idle}
    </motion.button>
  );
}

export default function FoodDetail({ loaderData }: Route.ComponentProps) {
  const { food, provinces, related } = loaderData;
  const share = useShare();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => userActions.markViewed(food.id), [food.id]);

  const photos = [food.image, ...food.gallery];
  const firstProvince = provinces[0];

  return (
    <article>
      {/* ───── Hero ───── */}
      <div ref={heroRef} className="fixed-tone relative h-[92svh] min-h-[560px] overflow-hidden bg-lacquer">
        <motion.div style={{ scale }} className="absolute inset-0">
          <FoodImage photo={food.image} sizes="100vw" priority className="h-full w-full" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-lacquer via-lacquer/30 to-black/20" />
        <motion.div style={{ y: textY, opacity: fade }} className="absolute inset-x-0 bottom-0 mx-auto max-w-[1440px] px-5 pb-14 text-paper md:px-10 md:pb-20">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-paper/70">
            <Link to="/kham-pha" className="hover:text-paper">Khám phá</Link>
            <span>/</span>
            <Link to={`/mien/${REGION_SLUG[food.region]}`} className="hover:text-paper">{REGION_LABEL[food.region]}</Link>
            {firstProvince && (
              <>
                <span>/</span>
                <Link to={`/tinh/${firstProvince.slug}`} className="hover:text-paper">{firstProvince.name}</Link>
              </>
            )}
          </nav>
          <SplitHeading as="h1" animateOnMount delay={0.15} lines={[food.name]} className="display max-w-5xl text-[clamp(3.5rem,10vw,9rem)]" />
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="display-italic mt-4 max-w-2xl text-2xl text-paper/85 md:text-3xl">
            {food.tagline}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-8 flex flex-wrap items-center gap-2">
            <FavoriteButton foodId={food.id} foodName={food.name} />
            <ListToggle list="wantToTry" foodId={food.id} foodName={food.name} idle="Muốn thử" done="Trong danh sách muốn thử" icon={BookmarkPlus} />
            <ListToggle list="tried" foodId={food.id} foodName={food.name} idle="Đánh dấu đã thử" done="Đã thử" icon={Check} />
            <button
              type="button"
              onClick={() => share({ title: `${food.name} · Ẩm thực Việt Nam`, text: food.tagline, url: window.location.href })}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-paper/85 px-4 text-sm font-medium text-ink backdrop-blur-md transition-colors hover:bg-paper"
            >
              <Share2 size={17} /> Chia sẻ
            </button>
          </motion.div>
        </motion.div>
      </div>

      {/* ───── Body ───── */}
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 md:px-10 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-7">
          <Reveal>
            <p className="text-xl leading-relaxed text-ink md:text-2xl md:leading-relaxed first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:font-display first-letter:text-[5.2rem] first-letter:leading-[0.8] first-letter:text-matcha-500">
              {food.description}
            </p>
          </Reveal>

          <Reveal className="mt-16">
            <h2 className="eyebrow flex items-center gap-3 text-matcha-600"><span className="h-px w-8 bg-current" /> Nguồn gốc</h2>
            <p className="display-italic mt-5 text-2xl leading-snug text-ink-soft md:text-3xl">{food.origin}</p>
          </Reveal>

          <Reveal className="mt-16">
            <h2 className="eyebrow flex items-center gap-3 text-matcha-600"><span className="h-px w-8 bg-current" /> Nguyên liệu chính</h2>
            <Stagger as="ul" className="mt-5 flex flex-wrap gap-2" stagger={0.04}>
              {food.ingredients.map((ing) => (
                <StaggerItem key={ing} as="li">
                  <span className="inline-block rounded-full bg-paper-2 px-4 py-2 text-sm ring-1 ring-line/70">{ing}</span>
                </StaggerItem>
              ))}
            </Stagger>
          </Reveal>

          <Reveal className="mt-16">
            <h2 className="eyebrow flex items-center gap-3 text-matcha-600"><span className="h-px w-8 bg-current" /> Hương vị</h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {food.flavorProfile.map((f) => (
                <li key={f} className="display rounded-2xl bg-turmeric-100 px-5 py-3 text-2xl">{FLAVOR_LABEL[f]}</li>
              ))}
            </ul>
          </Reveal>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="sticky top-28 space-y-4">
            <Reveal className="rounded-[2rem] bg-paper-2 p-7 ring-1 ring-line/70">
              <dl className="space-y-5">
                <Fact icon={Wallet} label="Giá tham khảo">
                  <PriceBadge price={food.priceRange} />
                  <span className="mt-1 block text-xs text-ink-mute">Có thể thay đổi theo địa điểm và thời gian.</span>
                </Fact>
                <Fact icon={Clock} label="Thời điểm phù hợp">{food.mealTimes.map((m) => MEAL_LABEL[m]).join(" · ")}</Fact>
                <Fact icon={MapPin} label="Vùng miền & địa phương">
                  <Link to={`/mien/${REGION_SLUG[food.region]}`} className="font-semibold hover:text-matcha-600">{REGION_LABEL[food.region]}</Link>
                  {provinces.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-x-2">
                      {provinces.map((p) => (
                        <Link key={p.id} to={`/tinh/${p.slug}`} className="underline decoration-line underline-offset-4 hover:text-matcha-600 hover:decoration-matcha-500">{p.name}</Link>
                      ))}
                    </span>
                  )}
                </Fact>
                <Fact icon={Tag} label="Danh mục">{food.categories.map((c) => CATEGORY_LABEL[c]).join(", ")}</Fact>
              </dl>
            </Reveal>
            <Reveal delay={0.1} className="fixed-tone rounded-[2rem] bg-lacquer p-7 text-paper">
              <h2 className="display text-2xl">Thưởng thức ở đâu?</h2>
              <p className="mt-2 text-sm text-paper/65">Chúng tôi không tự tạo danh sách quán. Tìm quán thật quanh bạn từ dữ liệu OpenStreetMap, hoặc tìm trên Google Maps.</p>
              <div className="mt-5 flex flex-col gap-2">
                <ButtonLink to={`/gan-toi?mon=${food.slug}`} tone="paper" className="w-full">
                  <Navigation size={17} /> Tìm quán {food.name.toLowerCase()} gần tôi
                </ButtonLink>
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(`${food.name}${firstProvince ? ` ${firstProvince.name}` : ""}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-paper/25 text-sm font-medium hover:bg-paper hover:text-ink"
                >
                  Tìm trên Google Maps{firstProvince ? ` (${firstProvince.name})` : ""}
                </a>
              </div>
            </Reveal>
          </div>
        </aside>
      </div>

      {/* ───── Gallery ───── */}
      {photos.length > 1 && (
        <section className="pb-12" aria-labelledby="gallery-title">
          <h2 id="gallery-title" className="display mx-auto mb-24 max-w-[1440px] px-5 text-4xl md:px-10 md:text-5xl">
            Thư viện <span className="display-italic text-matcha-500">ảnh</span>
          </h2>
          <Rail label="Thư viện ảnh">
            {photos.map((p, i) => (
              <RailItem key={p.file}>
                <button type="button" onClick={() => setLightbox(i)} className="group relative block" aria-label={`Phóng to ảnh ${i + 1}`}>
                  <FoodImage
                    photo={p}
                    sizes="(min-width: 768px) 40vw, 80vw"
                    className={cx("rounded-[1.5rem]", i % 2 ? "aspect-[3/4] w-[62vw] md:w-[26rem]" : "aspect-[4/3] w-[80vw] md:w-[34rem]")}
                    imgClassName="group-hover:scale-105 transition-transform duration-700"
                  />
                  <span className="absolute right-4 bottom-4 grid size-10 place-items-center rounded-full bg-paper/85 opacity-0 transition-opacity group-hover:opacity-100">
                    <Expand size={16} />
                  </span>
                </button>
              </RailItem>
            ))}
          </Rail>
        </section>
      )}
      <Lightbox photos={photos} index={lightbox} onClose={() => setLightbox(null)} onIndex={setLightbox} />

      {/* ───── Related ───── */}
      {related.length > 0 && (
        <section className="py-16" aria-labelledby="related-title">
          <h2 id="related-title" className="display mx-auto mb-24 max-w-[1440px] px-5 text-4xl md:px-10 md:text-5xl">
            Có thể bạn <span className="display-italic text-matcha-500">cũng thích</span>
          </h2>
          <Rail label="Món tương tự">
            {related.map((f) => (
              <RailItem key={f.id}>
                <FoodCard food={f} variant="compact" />
              </RailItem>
            ))}
          </Rail>
        </section>
      )}

      <footer className="mx-auto max-w-[1440px] px-5 text-xs text-ink-mute md:px-10">
        <p className="eyebrow mb-2">Nguồn ảnh</p>
        <ul className="space-y-1">
          {photos.map((p) => (
            <li key={p.file}>
              <PhotoCredit photo={p} /> — Wikimedia Commons
            </li>
          ))}
        </ul>
        <p className="mt-3">Giá {formatPrice(food.priceRange)} là giá tham khảo.</p>
      </footer>
    </article>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-matcha-500 ring-1 ring-line/70">
        <Icon size={18} />
      </span>
      <div>
        <dt className="text-xs font-medium tracking-wide text-ink-mute uppercase">{label}</dt>
        <dd className="mt-1">{children}</dd>
      </div>
    </div>
  );
}
