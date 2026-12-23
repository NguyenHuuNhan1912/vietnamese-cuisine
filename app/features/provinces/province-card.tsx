import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import type { Food, Province } from "~/types";
import { FoodImage } from "~/shared/components/food-image";
import { cx } from "~/shared/utils/format";

/** Province card illustrated with the photo of its signature dish. */
export function ProvinceCard({ province, cover, dishes, className }: { province: Province; cover?: Food; dishes: Food[]; className?: string }) {
  return (
    <Link to={`/tinh/${province.slug}`} className={cx("fixed-tone group relative block overflow-hidden rounded-[1.75rem] bg-lacquer text-paper", className)}>
      {cover && (
        <FoodImage photo={cover.image} sizes="(min-width: 1024px) 25vw, 50vw" className="absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-90" imgClassName="group-hover:scale-110 transition-transform duration-[1400ms]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="relative flex h-full min-h-[240px] flex-col justify-end p-5">
        <ArrowUpRight size={20} className="absolute top-5 right-5 transition-transform duration-500 group-hover:rotate-45" />
        {province.mergedFrom.length > 1 && <p className="text-[0.65rem] tracking-wide text-paper/60 uppercase">Gồm {province.mergedFrom.join(", ")}</p>}
        <h3 className="display mt-1 text-3xl">{province.name}</h3>
        {dishes.length > 0 && <p className="mt-1 line-clamp-1 text-sm text-paper/75">{dishes.map((d) => d.name).join(" · ")}</p>}
      </div>
    </Link>
  );
}
