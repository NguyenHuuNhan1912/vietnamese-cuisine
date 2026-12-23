import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, LocateFixed, MapPin, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Food, Province } from "~/types";
import { LocationSelector } from "~/features/nearby/location-selector";
import { FoodImage } from "~/shared/components/food-image";
import { Button } from "~/shared/components/ui";
import { GEO_MESSAGE, useGeolocation } from "~/shared/hooks/use-geolocation";
import { Reveal, SplitHeading } from "~/shared/motion/primitives";
import { findProvinceAt, loadProvinceGeoJson } from "~/shared/utils/geo";

export function NearbySection({
  provinces,
  provinceById,
  foodsOf,
}: {
  provinces: Province[];
  provinceById: Map<string, Province>;
  foodsOf: (provinceId: string) => Food[];
}) {
  const geo = useGeolocation();
  const navigate = useNavigate();
  const [detected, setDetected] = useState<{ province: Province | null; done: boolean }>({ province: null, done: false });

  useEffect(() => {
    if (geo.status !== "ok" || !geo.coords) return;
    let alive = true;
    loadProvinceGeoJson()
      .then((fc) => {
        const id = findProvinceAt(geo.coords!, fc);
        if (alive) setDetected({ province: id ? provinceById.get(id) ?? null : null, done: true });
      })
      .catch(() => alive && setDetected({ province: null, done: true }));
    return () => {
      alive = false;
    };
  }, [geo.status, geo.coords, provinceById]);

  const failed = geo.status === "denied" || geo.status === "unavailable" || geo.status === "timeout" || geo.status === "unsupported";
  const dishes = detected.province ? foodsOf(detected.province.id).slice(0, 4) : [];

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32" aria-labelledby="nearby-title">
      <div className="grid gap-12 rounded-[2.5rem] bg-herb-100/70 p-6 ring-1 ring-herb-300/40 md:p-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow mb-4 flex items-center gap-3 text-herb-700">
            <span className="h-px w-8 bg-current" /> Khám phá gần bạn
          </p>
          <SplitHeading lines={["Quanh bạn", <span key="b" className="display-italic text-herb-600">có gì ngon?</span>]} className="display text-5xl md:text-7xl" />
          <h2 id="nearby-title" className="sr-only">Quanh bạn có gì ngon?</h2>
          <Reveal delay={0.15}>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Cho phép định vị để biết bạn đang ở tỉnh nào, đặc sản nơi đó là gì và quán ăn quanh đây (dữ liệu OpenStreetMap). Không bắt buộc — bạn có thể tự chọn địa phương.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button tone="ink" size="lg" onClick={geo.request} loading={geo.status === "locating"}>
                {geo.status !== "locating" && <LocateFixed size={18} />}
                {geo.status === "locating" ? "Đang định vị…" : "Dùng vị trí của tôi"}
              </Button>
            </div>
            <AnimatePresence>
              {failed && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 max-w-md text-sm text-matcha-700" role="alert">
                  {GEO_MESSAGE[geo.status as keyof typeof GEO_MESSAGE]}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="mt-8 max-w-md">
              <p className="mb-2 text-sm font-medium text-ink-soft">Hoặc chọn tỉnh/thành phố</p>
              <LocationSelector provinces={provinces} onSelect={(p) => navigate(`/tinh/${p.slug}`)} />
            </div>
          </Reveal>
        </div>

        <div className="relative min-h-[360px]">
          <AnimatePresence mode="wait">
            {geo.status === "ok" && detected.done ? (
              <motion.div key="found" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex h-full flex-col rounded-[2rem] bg-paper p-6 shadow-card md:p-8">
                {detected.province ? (
                  <>
                    <p className="flex items-center gap-2 text-sm text-ink-mute">
                      <Navigation size={15} className="text-herb-600" /> Bạn đang ở khu vực
                    </p>
                    <Link to={`/tinh/${detected.province.slug}`} className="display mt-2 text-5xl hover:text-matcha-600">
                      {detected.province.name}
                    </Link>
                    <p className="mt-3 text-ink-soft">{detected.province.cuisineNote}</p>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      {dishes.map((f) => (
                        <Link key={f.id} to={`/mon/${f.slug}`} className="group">
                          <FoodImage photo={f.image} sizes="200px" className="aspect-[4/3] rounded-xl" imgClassName="group-hover:scale-105 transition-transform duration-700" />
                          <p className="mt-2 text-sm font-semibold">{f.name}</p>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-ink-soft">Vị trí của bạn nằm ngoài dữ liệu địa giới Việt Nam của chúng tôi. Bạn vẫn có thể tìm quán ăn quanh đây.</p>
                )}
                <Link
                  to={`/gan-toi?lat=${geo.coords![1].toFixed(5)}&lng=${geo.coords![0].toFixed(5)}`}
                  className="group mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-herb-700 hover:text-matcha-600"
                >
                  Xem quán ăn quanh đây trên bản đồ
                  <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full place-items-center rounded-[2rem] border border-dashed border-herb-300 p-8 text-center">
                <div>
                  <span className="relative mx-auto grid size-24 place-items-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-herb-300/40 [animation-duration:2.4s]" />
                    <span className="fixed-tone relative grid size-16 place-items-center rounded-full bg-herb-600 text-paper">
                      <MapPin size={28} />
                    </span>
                  </span>
                  <p className="mt-6 max-w-xs text-ink-soft">Vị trí chỉ dùng trên trình duyệt của bạn để xác định tỉnh và tìm quán, không được lưu lại.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
