import { motion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, ExternalLink, Map as MapIcon, Navigation } from "lucide-react";
import { useRef } from "react";
import { Link, data, useNavigate } from "react-router";
import type { Route } from "./+types/province";
import type { Food } from "~/types";
import { REGION_LABEL, REGION_SLUG } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { SvgVietnamMap } from "~/features/map/svg-map";
import { LocationSelector } from "~/features/nearby/location-selector";
import { foodsOfProvince, getCatalog, pickFoods } from "~/services/catalog-service";
import { useUserData, userActions } from "~/services/storage/user-store";
import { FoodImage, photoUrl } from "~/shared/components/food-image";
import { ButtonLink, EmptyState, PriceBadge } from "~/shared/components/ui";
import { ClipReveal, Parallax, Reveal, SplitHeading, Stagger, StaggerItem } from "~/shared/motion/primitives";
import { cx } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const catalog = await getCatalog();
  const province = catalog.provinceById.get(params.slug);
  if (!province) throw data("Không tìm thấy tỉnh/thành phố", { status: 404 });
  const all = foodsOfProvince(catalog, province.id);
  const specialties = pickFoods(catalog, province.specialtyFoodIds);
  const famous = all.filter((f) => !province.specialtyFoodIds.includes(f.id));
  const mustTry = [...all].sort((a, b) => Number(b.collections.includes("nen-thu")) - Number(a.collections.includes("nen-thu")) || b.popularity - a.popularity).slice(0, 5);
  const ordered = catalog.provinces;
  const i = ordered.findIndex((p) => p.id === province.id);
  return {
    province,
    provinces: catalog.provinces,
    specialties,
    famous,
    mustTry,
    cover: specialties[0] ?? all[0] ?? null,
    prev: ordered[(i - 1 + ordered.length) % ordered.length],
    next: ordered[(i + 1) % ordered.length],
  };
}


export const meta: Route.MetaFunction = ({ loaderData }) =>
  loaderData
    ? seo({
        title: `Ẩm thực ${loaderData.province.name}`,
        description: `${loaderData.province.description} ${loaderData.province.cuisineNote}`.slice(0, 160),
        image: loaderData.cover ? photoUrl(loaderData.cover.image, 1280) : undefined,
      })
    : seo({ title: "Không tìm thấy" });

export default function ProvincePage({ loaderData }: Route.ComponentProps) {
  const { province, provinces, specialties, famous, mustTry, cover, prev, next } = loaderData;
  const navigate = useNavigate();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);

  return (
    <>
      <section ref={ref} className="fixed-tone relative overflow-hidden bg-lacquer pt-32 text-paper md:pt-40">
        {cover && (
          <motion.div style={{ y }} className="absolute inset-0 opacity-45">
            <FoodImage photo={cover.image} sizes="100vw" priority className="h-full w-full" />
          </motion.div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-lacquer/40 via-lacquer/60 to-lacquer" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 pb-20 md:px-10 md:pb-28">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-paper/60">
            <Link to="/ban-do" className="hover:text-paper">Bản đồ</Link>
            <span>/</span>
            <Link to={`/mien/${REGION_SLUG[province.region]}`} className="hover:text-paper">{REGION_LABEL[province.region]}</Link>
          </nav>
          <SplitHeading as="h1" animateOnMount lines={[province.name]} className="display mt-6 text-[clamp(4rem,12vw,11rem)]" />
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="mt-6 grid gap-8 md:grid-cols-2">
            <p className="max-w-xl text-lg leading-relaxed text-paper/80">{province.description}</p>
            {province.mergedFrom.length > 1 && (
              <div className="md:justify-self-end">
                <p className="eyebrow text-turmeric-300">Từ 01/7/2025 gồm</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {province.mergedFrom.map((m) => (
                    <li key={m} className="rounded-full border border-paper/25 px-3.5 py-1.5 text-sm">{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:px-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-3 text-matcha-600"><span className="h-px w-8 bg-current" /> Đặc trưng ẩm thực</p>
          <p className="display-italic mt-6 text-3xl leading-snug md:text-5xl md:leading-tight">{province.cuisineNote}</p>
        </Reveal>
        <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9">
          <SvgVietnamMap provinces={provinces} highlight={province.id} className="mx-auto h-auto max-h-[440px] w-full" />
          <p className="mt-2 text-center text-xs text-ink-mute">Vị trí {province.name} trên bản đồ — bấm tỉnh khác để chuyển.</p>
        </Reveal>
      </section>

      {specialties.length > 0 ? (
        <section aria-labelledby="specialties-title" className="mx-auto max-w-[1440px] px-5 md:px-10">
          <h2 id="specialties-title" className="display text-5xl md:text-7xl">
            Đặc sản <span className="display-italic text-matcha-500">{province.name}</span>
          </h2>
          <div className="mt-16 space-y-24 md:space-y-32">
            {specialties.map((f, i) => (
              <SpecialtyRow key={f.id} food={f} flip={i % 2 === 1} provinceName={province.name} index={i} />
            ))}
          </div>
        </section>
      ) : (
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EmptyState title="Chưa có dữ liệu đặc sản" body="Dữ liệu ẩm thực của địa phương này đang được biên soạn. Bạn có thể khám phá các tỉnh lân cận." action={<ButtonLink to="/ban-do" tone="ink">Mở bản đồ</ButtonLink>} />
        </div>
      )}

      {mustTry.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10" aria-labelledby="must-title">
          <div className="grid gap-10 rounded-[2.5rem] bg-turmeric-100 p-7 md:p-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-matcha-600">Checklist</p>
              <h2 id="must-title" className="display mt-4 text-5xl md:text-6xl">
                Nhất định <span className="display-italic text-matcha-500">phải thử</span>
              </h2>
              <p className="mt-4 max-w-md text-ink-soft">Đánh dấu món bạn đã ăn — danh sách được lưu trên trình duyệt của bạn.</p>
            </div>
            <MustTryList foods={mustTry} />
          </div>
        </section>
      )}

      {famous.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-5 md:px-10" aria-labelledby="famous-title">
          <h2 id="famous-title" className="display text-4xl md:text-5xl">
            Cũng nổi tiếng ở <span className="display-italic text-matcha-500">{province.name}</span>
          </h2>
          <Stagger className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {famous.map((f) => (
              <StaggerItem key={f.id}>
                <FoodCard food={f} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10" aria-labelledby="places-title">
        <div className="grid gap-8 rounded-[2.5rem] bg-herb-100/70 p-7 md:p-12 lg:grid-cols-2">
          <div>
            <h2 id="places-title" className="display text-4xl md:text-5xl">Quán ăn & địa điểm</h2>
            <p className="mt-4 max-w-md text-ink-soft">
              Chúng tôi không tự tạo danh sách quán hay đánh giá. Xem các địa điểm ăn uống thật quanh trung tâm {province.name} từ OpenStreetMap, hoặc tìm theo từng món trên Google Maps.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to={`/gan-toi?tinh=${province.slug}`} tone="ink">
                <Navigation size={17} /> Xem quán trên bản đồ
              </ButtonLink>
              <ButtonLink to={`/ban-do?tinh=${province.slug}`} tone="outline">
                <MapIcon size={17} /> Bản đồ ẩm thực
              </ButtonLink>
            </div>
          </div>
          <ul className="grid content-start gap-2 sm:grid-cols-2">
            {[...specialties, ...famous].slice(0, 8).map((f) => (
              <li key={f.id}>
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(`${f.name} ${province.name}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-medium ring-1 ring-line/70 transition-colors hover:bg-ink hover:text-paper"
                >
                  Tìm quán {f.name.toLowerCase()} <ExternalLink size={14} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <nav aria-label="Tỉnh khác" className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <Link to={`/tinh/${prev.slug}`} className="group flex items-center gap-4 rounded-[2rem] bg-paper-2 p-6 hover:bg-ink hover:text-paper">
            <ArrowLeft className="transition-transform group-hover:-translate-x-1" />
            <span>
              <span className="block text-xs text-ink-mute group-hover:text-paper/60">Trước</span>
              <span className="display text-3xl">{prev.name}</span>
            </span>
          </Link>
          <LocationSelector provinces={provinces} value={province.id} onSelect={(p) => navigate(`/tinh/${p.slug}`)} className="md:w-64" />
          <Link to={`/tinh/${next.slug}`} className="group flex items-center justify-end gap-4 rounded-[2rem] bg-paper-2 p-6 text-right hover:bg-ink hover:text-paper">
            <span>
              <span className="block text-xs text-ink-mute group-hover:text-paper/60">Tiếp theo</span>
              <span className="display text-3xl">{next.name}</span>
            </span>
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </nav>
    </>
  );
}

function SpecialtyRow({ food, flip, provinceName, index }: { food: Food; flip: boolean; provinceName: string; index: number }) {
  return (
    <article className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
      <Link to={`/mon/${food.slug}`} className={cx("group block md:col-span-7", flip && "md:order-2 md:col-start-6")} aria-label={food.name}>
        <ClipReveal direction={flip ? "left" : "right"} className="aspect-[4/3] overflow-hidden rounded-[2rem]">
          <Parallax offset={40} className="h-full">
            <FoodImage photo={food.image} sizes="(min-width: 768px) 55vw, 100vw" className="h-[120%] w-full -translate-y-[8%]" imgClassName="group-hover:scale-105 transition-transform duration-[1400ms]" />
          </Parallax>
        </ClipReveal>
      </Link>
      <Reveal className={cx("md:col-span-5", flip && "md:order-1")}>
        <span className="display-italic text-6xl text-matcha-500">{String(index + 1).padStart(2, "0")}</span>
        <h3 className="display mt-3 text-4xl md:text-6xl">
          <Link to={`/mon/${food.slug}`} className="hover:text-matcha-600">{food.name}</Link>
        </h3>
        <p className="display-italic mt-3 text-xl text-ink-soft">{food.tagline}</p>
        <p className="mt-4 leading-relaxed text-ink-soft">{food.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PriceBadge price={food.priceRange} />
          <a href={`https://www.google.com/maps/search/${encodeURIComponent(`${food.name} ${provinceName}`)}`} target="_blank" rel="noreferrer" className="text-sm font-medium underline underline-offset-4 hover:text-matcha-600">
            Tìm quán tại {provinceName}
          </a>
        </div>
      </Reveal>
    </article>
  );
}

function MustTryList({ foods }: { foods: Food[] }) {
  const tried = useUserData((d) => d.tried);
  const done = foods.filter((f) => tried.includes(f.id)).length;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm text-ink-soft">
        <span>Đã thử {done}/{foods.length}</span>
        <span className="h-1.5 w-40 overflow-hidden rounded-full bg-paper">
          <motion.span className="block h-full bg-herb-500" animate={{ width: `${(done / foods.length) * 100}%` }} />
        </span>
      </div>
      <ul className="space-y-2">
        {foods.map((f) => {
          const on = tried.includes(f.id);
          return (
            <li key={f.id} className="flex items-center gap-3 rounded-2xl bg-paper p-2 pr-4 ring-1 ring-line/60">
              <FoodImage photo={f.image} sizes="64px" className="size-14 shrink-0 rounded-xl" />
              <Link to={`/mon/${f.slug}`} className={cx("flex-1 font-semibold hover:text-matcha-600", on && "text-ink-mute line-through decoration-herb-500 decoration-2")}>
                {f.name}
              </Link>
              <motion.button
                type="button"
                whileTap={{ scale: 0.8 }}
                onClick={() => userActions.toggle("tried", f.id)}
                aria-pressed={on}
                aria-label={on ? `Bỏ đánh dấu đã thử ${f.name}` : `Đánh dấu đã thử ${f.name}`}
                className={cx("grid size-10 place-items-center rounded-full transition-colors", on ? "text-herb-600" : "text-ink-mute hover:text-ink")}
              >
                {on ? <CheckCircle2 size={24} /> : <Circle size={24} />}
              </motion.button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
