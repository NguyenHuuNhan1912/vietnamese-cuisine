import { AnimatePresence, motion } from "motion/react";
import { Clock, ExternalLink, LocateFixed, MapPin, Navigation, RefreshCw, Store, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/nearby";
import type { Place, PlaceCategory } from "~/types";
import { PLACE_CATEGORIES, PLACE_CATEGORY_LABEL } from "~/data/taxonomy";
import { CAT_COLOR, NearbyMap } from "~/features/nearby/nearby-map";
import { LocationSelector } from "~/features/nearby/location-selector";
import { getCatalog } from "~/services/catalog-service";
import { MAX_RESULTS, createOsmPlacesProvider } from "~/services/places/osm-provider";
import { PlacesError } from "~/services/places/types";
import { Button, Chip, EmptyState, LoadingState } from "~/shared/components/ui";
import { useHydrated } from "~/shared/hooks/use-client";
import { GEO_MESSAGE, useGeolocation } from "~/shared/hooks/use-geolocation";
import { SplitHeading } from "~/shared/motion/primitives";
import { cx, formatDistance } from "~/shared/utils/format";
import { findProvinceAt, haversine, loadProvinceGeoJson, type LngLat } from "~/shared/utils/geo";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({ title: "Món ngon gần tôi", description: "Tìm quán ăn, quán cà phê, đồ ăn đường phố quanh vị trí của bạn từ dữ liệu OpenStreetMap." });

export async function clientLoader() {
  const catalog = await getCatalog();
  return { catalog };
}


const RADII = [1000, 3000, 5000, 10000];

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; places: Place[] }
  | { kind: "error"; message: string };

export default function Nearby({ loaderData }: Route.ComponentProps) {
  const { catalog } = loaderData;
  const hydrated = useHydrated();
  const [sp, setSp] = useSearchParams();
  const geo = useGeolocation();
  const provider = useMemo(() => createOsmPlacesProvider(catalog.foods), [catalog.foods]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [cats, setCats] = useState<PlaceCategory[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [detectedProvince, setDetectedProvince] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const radius = RADII.includes(Number(sp.get("r"))) ? Number(sp.get("r")) : 3000;
  const dishSlug = sp.get("mon");
  const dish = dishSlug ? catalog.foodById.get(dishSlug) ?? null : null;
  const provinceParam = sp.get("tinh");
  const province = provinceParam ? catalog.provinceById.get(provinceParam) ?? null : null;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  const hasCoords = sp.has("lat") && sp.has("lng") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const centerKey = hasCoords ? `${lng},${lat}` : province ? `${province.coordinates[0]},${province.coordinates[1]}` : null;
  const center = useMemo<LngLat | null>(() => (centerKey ? (centerKey.split(",").map(Number) as LngLat) : null), [centerKey]);
  const source: "gps" | "province" | null = hasCoords ? "gps" : province ? "province" : null;

  const patch = (p: Record<string, string | null>) =>
    setSp(
      (prev) => {
        const n = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(p)) v === null ? n.delete(k) : n.set(k, v);
        return n;
      },
      { replace: true, preventScrollReset: true },
    );

  // GPS fix → URL (so the result is shareable / survives reload)
  useEffect(() => {
    if (geo.status === "ok" && geo.coords) patch({ lat: geo.coords[1].toFixed(5), lng: geo.coords[0].toFixed(5), tinh: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status, geo.coords]);

  // which province is the GPS point in?
  useEffect(() => {
    if (!center || source !== "gps") return setDetectedProvince(null);
    let alive = true;
    loadProvinceGeoJson()
      .then((fc) => alive && setDetectedProvince(findProvinceAt(center, fc)))
      .catch(() => alive && setDetectedProvince(null));
    return () => {
      alive = false;
    };
  }, [center, source]);

  // fetch places
  useEffect(() => {
    if (!center) return;
    const ctrl = new AbortController();
    setStatus({ kind: "loading" });
    setSelected(null);
    provider
      .searchNearby({ center, radiusMeters: radius, signal: ctrl.signal })
      .then((places) => setStatus({ kind: "ok", places }))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setStatus({ kind: "error", message: e instanceof PlacesError ? e.message : "Không tải được dữ liệu địa điểm." });
      });
    return () => ctrl.abort();
  }, [center, radius, provider, retry]);

  const withDistance = useMemo(() => {
    if (status.kind !== "ok" || !center) return [];
    return status.places
      .map((p) => ({ place: p, distance: haversine(center, [p.longitude, p.latitude]) }))
      .filter((x) => x.distance <= radius)
      .sort((a, b) => a.distance - b.distance);
  }, [status, center, radius]);

  const visible = withDistance.filter(
    ({ place }) => (cats.length === 0 || place.categories.some((c) => cats.includes(c))) && (!dish || place.foodIds.includes(dish.id)),
  );

  useEffect(() => {
    if (!selected) return;
    listRef.current?.querySelector(`[data-id="${CSS.escape(selected)}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  const detected = detectedProvince ? catalog.provinceById.get(detectedProvince) : null;
  const geoFailed = geo.status === "denied" || geo.status === "unavailable" || geo.status === "timeout" || geo.status === "unsupported";

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-32 md:px-10 md:pt-40">
      <header className="grid gap-8 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="eyebrow mb-4 flex items-center gap-3 text-herb-700"><span className="h-px w-8 bg-current" /> Gần tôi</p>
          <SplitHeading as="h1" animateOnMount lines={["Món ngon", <span key="b" className="display-italic text-herb-600">quanh đây.</span>]} className="display text-6xl md:text-8xl" />
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <Button tone="ink" size="lg" onClick={geo.request} loading={geo.status === "locating"}>
              {geo.status !== "locating" && <LocateFixed size={18} />}
              {geo.status === "locating" ? "Đang định vị…" : "Tìm món ngon gần tôi"}
            </Button>
            <LocationSelector
              provinces={catalog.provinces}
              value={province?.id ?? null}
              onSelect={(p) => patch({ tinh: p.slug, lat: null, lng: null })}
              placeholder="…hoặc chọn tỉnh/thành phố"
              className="min-w-64 flex-1"
            />
          </div>
          <AnimatePresence>
            {geoFailed && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role="alert" className="flex items-start gap-2 text-sm text-matcha-700">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {GEO_MESSAGE[geo.status as keyof typeof GEO_MESSAGE]}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </header>

      {!center ? (
        <EmptyState
          className="mt-14"
          icon={<MapPin size={26} />}
          title="Bạn đang ở đâu?"
          body="Cho phép định vị hoặc chọn một tỉnh/thành phố để xem quán ăn, quán cà phê và đồ ăn đường phố quanh đó. Vị trí chỉ dùng trong trình duyệt của bạn."
        />
      ) : (
        <>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[1.5rem] bg-paper-2 p-4 ring-1 ring-line/70">
            <p className="flex items-center gap-2 text-sm">
              <Navigation size={16} className="text-herb-600" />
              {source === "gps" ? (
                <>Quanh vị trí của bạn{detected && <> · <Link className="font-semibold underline underline-offset-4" to={`/tinh/${detected.slug}`}>{detected.name}</Link></>}</>
              ) : (
                <>Quanh trung tâm <Link className="font-semibold underline underline-offset-4" to={`/tinh/${province!.slug}`}>{province!.name}</Link></>
              )}
            </p>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Bán kính">
              {RADII.map((r) => (
                <Chip key={r} active={radius === r} onClick={() => patch({ r: String(r) })} className="h-9">
                  {r / 1000} km
                </Chip>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Loại địa điểm">
            {PLACE_CATEGORIES.map((c) => (
              <Chip key={c.id} active={cats.includes(c.id)} onClick={() => setCats((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id]))} className="h-9">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: CAT_COLOR[c.id] }} /> {c.label}
              </Chip>
            ))}
            {dish && (
              <button type="button" onClick={() => patch({ mon: null })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-matcha-50 px-3.5 text-sm font-medium text-matcha-700 ring-1 ring-matcha-100">
                Tên quán nhắc tới “{dish.name}” <X size={14} />
              </button>
            )}
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="h-[46svh] lg:sticky lg:top-28 lg:h-[calc(100svh-9rem)]">
              {hydrated && (
                <NearbyMap
                  center={center}
                  radius={radius}
                  places={visible.map((v) => v.place)}
                  selectedId={selected}
                  onSelect={setSelected}
                  userLocated={source === "gps"}
                />
              )}
            </div>

            <section aria-labelledby="places-title" aria-live="polite">
              <h2 id="places-title" className="sr-only">Danh sách địa điểm</h2>
              {status.kind === "loading" && <LoadingState label="Đang tìm địa điểm từ OpenStreetMap…" />}
              {status.kind === "error" && (
                <EmptyState
                  icon={<TriangleAlert size={26} />}
                  title="Chưa tải được địa điểm"
                  body={`${status.message} Bạn có thể thử lại hoặc khám phá đặc sản theo tỉnh.`}
                  action={
                    <>
                      <Button tone="ink" onClick={() => setRetry((x) => x + 1)}><RefreshCw size={16} /> Thử lại</Button>
                      {(province ?? detected) && <Link to={`/tinh/${(province ?? detected)!.slug}`} className="inline-flex h-12 items-center rounded-full border border-ink/20 px-6 font-medium hover:bg-ink hover:text-paper">Đặc sản {(province ?? detected)!.name}</Link>}
                    </>
                  }
                />
              )}
              {status.kind === "ok" && visible.length === 0 && (
                <EmptyState
                  icon={<Store size={26} />}
                  title="Không có địa điểm phù hợp"
                  body={
                    withDistance.length === 0
                      ? `OpenStreetMap chưa có địa điểm ăn uống nào được ghi nhận trong bán kính ${radius / 1000} km. Hãy thử mở rộng bán kính.`
                      : "Không có địa điểm khớp bộ lọc đang chọn. Hãy bỏ bớt bộ lọc."
                  }
                  action={
                    radius < 10000 ? <Button tone="ink" onClick={() => patch({ r: String(RADII[RADII.indexOf(radius) + 1]) })}>Mở rộng lên {RADII[RADII.indexOf(radius) + 1] / 1000} km</Button> : undefined
                  }
                />
              )}
              {status.kind === "ok" && visible.length > 0 && (
                <>
                  <p className="mb-3 text-sm text-ink-soft">
                    <strong className="text-ink">{visible.length}</strong> địa điểm trong {radius / 1000} km · sắp xếp theo khoảng cách
                    {visible.length > 120 && <> · đang hiện 120 nơi gần nhất</>}
                  </p>
                  {status.places.length >= MAX_RESULTS && (
                    <p className="mb-3 flex items-start gap-2 rounded-2xl bg-turmeric-100 px-4 py-3 text-sm text-ink-soft">
                      <TriangleAlert size={16} className="mt-0.5 shrink-0 text-turmeric-500" />
                      Khu vực này có rất nhiều địa điểm trên OpenStreetMap; mỗi lần chỉ tải tối đa {MAX_RESULTS} nơi nên danh sách có thể chưa đầy đủ. Thu hẹp bán kính để xem chính xác hơn.
                    </p>
                  )}
                  <ul ref={listRef} className="space-y-2 lg:max-h-[calc(100svh-12rem)] lg:overflow-y-auto lg:pr-1">
                    {visible.slice(0, 120).map(({ place, distance }) => (
                      <PlaceItem key={place.id} place={place} distance={distance} active={selected === place.id} onSelect={() => setSelected(place.id)} foodName={(id) => catalog.foodById.get(id)} />
                    ))}
                  </ul>
                </>
              )}
              <p className="mt-4 text-xs leading-relaxed text-ink-mute">
                Dữ liệu © <a href={provider.attributionUrl} target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a> (ODbL), qua Overpass API. Thông tin do cộng đồng đóng góp, có thể chưa đầy đủ hoặc đã thay đổi. Chúng tôi không hiển thị trạng thái “đang mở cửa” vì không có dữ liệu thời gian thực.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function PlaceItem({
  place,
  distance,
  active,
  onSelect,
  foodName,
}: {
  place: Place;
  distance: number;
  active: boolean;
  onSelect: () => void;
  foodName: (id: string) => { name: string; slug: string } | undefined;
}) {
  return (
    <li data-id={place.id}>
      <motion.div
        layout
        className={cx("rounded-2xl p-4 ring-1 transition-colors", active ? "bg-ink text-paper ring-ink" : "bg-paper ring-line/70 hover:bg-paper-2")}
      >
        <button type="button" onClick={onSelect} className="block w-full text-left">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold">{place.name}</h3>
            <span className={cx("shrink-0 text-sm font-semibold tabular-nums", active ? "text-turmeric-300" : "text-herb-600")}>{formatDistance(distance)}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {place.categories.map((c) => (
              <span key={c} className={cx("rounded-full px-2 py-0.5 text-[0.7rem] font-medium", active ? "bg-paper/15" : "bg-paper-2")}>
                {PLACE_CATEGORY_LABEL[c]}
              </span>
            ))}
            {place.cuisine && <span className={cx("rounded-full px-2 py-0.5 text-[0.7rem]", active ? "text-paper/70" : "text-ink-mute")}>{place.cuisine.replace(/_/g, " ").replace(/;/g, ", ")}</span>}
          </div>
          {place.address && <p className={cx("mt-2 text-sm", active ? "text-paper/70" : "text-ink-soft")}>{place.address}</p>}
          {place.openingHours && (
            <p className={cx("mt-1 flex items-center gap-1.5 text-xs", active ? "text-paper/60" : "text-ink-mute")}>
              <Clock size={12} /> Giờ mở cửa ghi trên OSM: {place.openingHours}
            </p>
          )}
        </button>
        {place.foodIds.length > 0 && (
          <p className="mt-2 text-xs">
            Tên quán nhắc tới:{" "}
            {place.foodIds.map((id) => {
              const f = foodName(id);
              return f ? <Link key={id} to={`/mon/${f.slug}`} className="mr-2 font-semibold underline underline-offset-2">{f.name}</Link> : null;
            })}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
            Chỉ đường (Google Maps) <ExternalLink size={12} />
          </a>
          <a href={place.sourceUrl} target="_blank" rel="noreferrer" className={cx("inline-flex items-center gap-1 underline underline-offset-2", active ? "text-paper/60" : "text-ink-mute")}>
            Nguồn: {place.source} <ExternalLink size={12} />
          </a>
        </div>
      </motion.div>
    </li>
  );
}
