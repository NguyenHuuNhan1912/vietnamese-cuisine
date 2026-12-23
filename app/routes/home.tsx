import type { Route } from "./+types/home";
import type { CollectionId, Food, MealTime } from "~/types";
import { CollectionsRail, MustTrySection } from "~/features/home/featured-section";
import { Hero } from "~/features/home/hero";
import { MapTeaser } from "~/features/home/map-teaser";
import { Marquee } from "~/features/home/marquee";
import { MealsSection } from "~/features/home/meals-section";
import { NearbySection } from "~/features/home/nearby-section";
import { PlaySection } from "~/features/home/play-section";
import { RegionsSection } from "~/features/home/regions-section";
import { foodsOfProvince, getCatalog, pickFoods } from "~/services/catalog-service";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () => seo({});

const COLLAGE_IDS = ["pho-bo", "bun-bo-hue", "banh-xeo", "com-tam", "banh-mi", "mi-quang"];

/** Takes the most popular dishes while spreading picks across the three regions. */
function diverse(foods: Food[], n: number): Food[] {
  const sorted = [...foods].sort((a, b) => b.popularity - a.popularity);
  const out: Food[] = [];
  const order = ["bac", "trung", "nam"] as const;
  let r = 0;
  while (out.length < n && out.length < sorted.length) {
    const next = sorted.find((f) => !out.includes(f) && f.region === order[r % 3]) ?? sorted.find((f) => !out.includes(f));
    if (!next) break;
    out.push(next);
    r++;
  }
  return out;
}

export async function clientLoader() {
  const catalog = await getCatalog();
  const { foods } = catalog;
  const meals: MealTime[] = ["sang", "trua", "chieu", "toi"];
  const byMeal = Object.fromEntries(
    meals.map((m) => [m, diverse(foods.filter((f) => f.mealTimes.includes(m)), 6)]),
  ) as Record<MealTime, Food[]>;
  const collections: CollectionId[] = ["noi-tieng", "duong-pho", "dac-san", "truyen-thong", "nen-thu"];
  const byCollection = Object.fromEntries(
    collections.map((c) => [c, foods.filter((f) => f.collections.includes(c)).sort((a, b) => b.popularity - a.popularity)]),
  ) as Record<CollectionId, Food[]>;
  return {
    catalog,
    collage: pickFoods(catalog, COLLAGE_IDS).slice(0, 4),
    byMeal,
    byCollection,
    mustTry: diverse(byCollection["nen-thu"], 7),
    marquee: diverse(foods, 18),
    // one distinct dish per meal for the journey teaser
    journeyFoods: meals.reduce<Food[]>((acc, m) => {
      const f = byMeal[m].find((x) => !acc.includes(x));
      return f ? [...acc, f] : acc;
    }, []),
  };
}


export default function Home({ loaderData }: Route.ComponentProps) {
  const { catalog, collage, byMeal, byCollection, mustTry, marquee, journeyFoods } = loaderData;
  return (
    <>
      <Hero foods={catalog.foods} collage={collage} provinceById={catalog.provinceById} />
      <div className="border-y border-line/70 bg-paper-2/50">
        <Marquee foods={marquee} />
      </div>
      <MealsSection byMeal={byMeal} />
      <RegionsSection regions={catalog.regions} foodById={catalog.foodById} />
      <MustTrySection foods={mustTry} />
      <CollectionsRail byCollection={byCollection} />
      <MapTeaser provinces={catalog.provinces} foodById={catalog.foodById} foodCount={catalog.foods.length} />
      <NearbySection
        provinces={catalog.provinces}
        provinceById={catalog.provinceById}
        foodsOf={(id) => foodsOfProvince(catalog, id)}
      />
      <PlaySection wheelFoods={diverse(catalog.foods, 6)} journeyFoods={journeyFoods} />
    </>
  );
}
