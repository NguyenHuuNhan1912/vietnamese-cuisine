import { ArrowRight } from "lucide-react";
import { Link, data } from "react-router";
import type { Route } from "./+types/region";
import type { Food, RegionId } from "~/types";
import { REGION_SLUG } from "~/data/taxonomy";
import { FoodCard } from "~/features/food/food-card";
import { ProvinceCard } from "~/features/provinces/province-card";
import { CentralHero, NorthHero, SouthHero } from "~/features/regions/region-heroes";
import { TraitsBlocks, TraitsColumns, TraitsHorizontal } from "~/features/regions/region-traits";
import { foodsOfProvince, getCatalog, pickFoods } from "~/services/catalog-service";
import { photoUrl } from "~/shared/components/food-image";
import { Rail, RailItem } from "~/shared/components/rail";
import { SectionHeader } from "~/shared/components/ui";
import { Stagger, StaggerItem } from "~/shared/motion/primitives";
import { cx } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const catalog = await getCatalog();
  const region = catalog.regionBySlug.get(params.slug);
  if (!region) throw data("Không tìm thấy miền", { status: 404 });
  const foods = catalog.foods.filter((f) => f.region === region.id).sort((a, b) => b.popularity - a.popularity);
  const provinces = catalog.provinces.filter((p) => p.region === region.id);
  const provinceCards = provinces.map((p) => {
    const dishes = foodsOfProvince(catalog, p.id);
    const cover = pickFoods(catalog, p.specialtyFoodIds)[0] ?? dishes[0];
    return { province: p, cover, dishes: dishes.slice(0, 3) };
  });
  const others = catalog.regions.filter((r) => r.id !== region.id);
  return {
    region,
    hero: catalog.foodById.get(region.heroFoodId) ?? foods[0],
    featured: pickFoods(catalog, region.featuredFoodIds),
    foods,
    specialties: foods.filter((f) => f.collections.includes("dac-san")),
    provinceCards,
    others,
  };
}


export const meta: Route.MetaFunction = ({ loaderData }) =>
  loaderData
    ? seo({
        title: `Ẩm thực ${loaderData.region.name}`,
        description: loaderData.region.intro,
        image: loaderData.hero ? photoUrl(loaderData.hero.image, 1280) : undefined,
      })
    : seo({ title: "Không tìm thấy" });

const THEME: Record<RegionId, { accent: string; numeral: string }> = {
  bac: { accent: "text-herb-600", numeral: "text-herb-600" },
  trung: { accent: "text-matcha-500", numeral: "text-matcha-500" },
  nam: { accent: "text-matcha-600", numeral: "text-turmeric-500" },
};

export default function RegionPage({ loaderData }: Route.ComponentProps) {
  const { region, hero, featured, foods, specialties, provinceCards, others } = loaderData;
  const theme = THEME[region.id];
  const heroProps = { region, hero, extras: featured.filter((f) => f.id !== hero.id), stats: { foods: foods.length, provinces: provinceCards.length } };

  return (
    <>
      {region.id === "bac" && <NorthHero {...heroProps} />}
      {region.id === "trung" && <CentralHero {...heroProps} />}
      {region.id === "nam" && <SouthHero {...heroProps} />}

      {region.id === "bac" && <TraitsColumns region={region} />}
      {region.id === "trung" && <TraitsHorizontal region={region} />}
      {region.id === "nam" && <TraitsBlocks region={region} />}

      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10" aria-labelledby="famous-title">
        <SectionHeader
          eyebrow="Những món nổi tiếng"
          title={<h2 id="famous-title">Biểu tượng của <span className={cx("display-italic", theme.accent)}>{region.name.toLowerCase()}</span></h2>}
        />
        <FeaturedLayout regionId={region.id} foods={featured} />
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10" aria-labelledby="provinces-title">
        <SectionHeader
          eyebrow={`${provinceCards.length} tỉnh, thành phố`}
          title={<h2 id="provinces-title">Đi từng <span className={cx("display-italic", theme.accent)}>vùng đất</span></h2>}
          description="Theo địa giới hành chính hiện hành (từ 01/7/2025). Mỗi tỉnh, thành có trang riêng với đặc sản và món nên thử."
        />
        <Stagger className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" stagger={0.04}>
          {provinceCards.map((c, i) => (
            <StaggerItem key={c.province.id} className={cx(i === 0 && "col-span-2 row-span-2")}>
              <ProvinceCard province={c.province} cover={c.cover} dishes={c.dishes} className="h-full" />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {specialties.length > 0 && (
        <section className="py-20" aria-labelledby="specialty-title">
          <h2 id="specialty-title" className="display mx-auto mb-24 max-w-[1440px] px-5 text-4xl md:px-10 md:text-6xl">
            Đặc sản & <span className={cx("display-italic", theme.accent)}>món nên thử</span>
          </h2>
          <Rail label={`Đặc sản ${region.name}`}>
            {specialties.map((f) => (
              <RailItem key={f.id}>
                <FoodCard food={f} variant="compact" />
              </RailItem>
            ))}
          </Rail>
        </section>
      )}

      <nav aria-label="Miền khác" className="mx-auto grid max-w-[1440px] gap-4 px-5 md:grid-cols-2 md:px-10">
        {others.map((r) => (
          <Link key={r.id} to={`/mien/${REGION_SLUG[r.id]}`} className="group flex items-center justify-between rounded-[2rem] bg-paper-2 p-8 transition-colors hover:bg-ink hover:text-paper">
            <span>
              <span className="eyebrow text-ink-mute group-hover:text-paper/60">Tiếp tục hành trình</span>
              <span className="display mt-2 block text-5xl">{r.name}</span>
            </span>
            <ArrowRight size={32} className="transition-transform duration-500 group-hover:translate-x-2" />
          </Link>
        ))}
      </nav>
    </>
  );
}

function FeaturedLayout({ regionId, foods }: { regionId: RegionId; foods: Food[] }) {
  if (regionId === "bac")
    return (
      <ol className="mt-12 grid gap-x-10 md:grid-cols-2">
        {foods.map((f, i) => (
          <li key={f.id} className="flex items-center gap-4 border-b border-line py-3">
            <span className="display-italic w-12 shrink-0 text-4xl text-herb-600">{String(i + 1).padStart(2, "0")}</span>
            <FoodCard food={f} variant="row" className="flex-1" />
          </li>
        ))}
      </ol>
    );
  if (regionId === "trung")
    return (
      <Stagger className="mt-12 grid auto-rows-[280px] gap-4 md:grid-cols-3">
        {foods.map((f, i) => (
          <StaggerItem key={f.id} className={cx(i === 0 && "md:col-span-2 md:row-span-2", i === 3 && "md:col-span-2")}>
            <FoodCard food={f} variant="overlay" index={i} />
          </StaggerItem>
        ))}
      </Stagger>
    );
  return (
    <Stagger className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {foods.map((f, i) => (
        <StaggerItem key={f.id} className={cx(i % 3 === 1 && "lg:translate-y-12")}>
          <FoodCard food={f} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}
