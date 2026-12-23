import { AnimatePresence, motion } from "motion/react";
import { Beer, Clock, Dices, ExternalLink, LocateFixed, MapPin, RefreshCw, Search, Share2, Star, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/nhau";
import type { Food } from "~/types";
import { HCM_AREAS, HCM_AREA_BY_ID, NHAU_STYLES, NHAU_STYLE_BY_ID, isNhauStyle, type NhauStyleId } from "~/data/nhau";
import { NhauMap } from "~/features/nhau/nhau-map";
import { getCatalog, pickFoods } from "~/services/catalog-service";
import {
  findAreaAt,
  loadAllNhauVenues,
  loadHcmAreas,
  loadNhauVenues,
  queryTerms,
  refreshNhauVenues,
  venueMatches,
  type AreaCollection,
  type CityVenue,
  type NhauResult,
  type NhauVenue,
} from "~/services/places/nhau-provider";
import { PlacesError } from "~/services/places/types";
import { FoodImage } from "~/shared/components/food-image";
import { Button, Chip, EmptyState, LoadingState } from "~/shared/components/ui";
import { useHydrated } from "~/shared/hooks/use-client";
import { GEO_MESSAGE, useGeolocation } from "~/shared/hooks/use-geolocation";
import { useShare } from "~/shared/hooks/use-share";
import { SplitHeading } from "~/shared/motion/primitives";
import { EASE } from "~/shared/motion/tokens";
import { cx } from "~/shared/utils/format";
import { seo } from "~/shared/utils/seo";

export const meta: Route.MetaFunction = () =>
  seo({
    title: "Hôm nay nhậu gì?",
    description:
      "Chọn quận ở Sài Gòn, chọn kiểu nhậu — ốc, lẩu, nướng, dê, bia — và để chúng tôi bốc giùm một quán có thật trên OpenStreetMap, kèm món nên gọi.",
  });

export async function clientLoader() {
  const catalog = await getCatalog();
  return { catalog };
}

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; result: NhauResult }
  | { kind: "error"; message: string };

/** Every district at once — only loaded when someone searches without picking a district. */
type CityStatus = { kind: "idle" } | { kind: "loading" } | { kind: "ok"; venues: CityVenue[] } | { kind: "error"; message: string };

/** A live refresh from Overpass, on request; the current list stays while it runs or if it fails. */
type Refresh = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

const errorMessage = (e: unknown) => (e instanceof PlacesError ? e.message : "Không tải được dữ liệu quán.");

const LIST_LIMIT = 150;
/** Below this many venues, OSM coverage is thin: point to a wider search too. */
const THIN_AREA = 8;

const mapsSearchUrl = (areaName: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`quán nhậu ${areaName}, Hồ Chí Minh`)}`;
const mapsQueryUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query}, Hồ Chí Minh`)}`;
const CITY_LIMIT = 60;
const INNER = HCM_AREAS.filter((a) => a.kind === "quan");

const randomOf = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export default function Nhau({ loaderData }: Route.ComponentProps) {
  const { catalog } = loaderData;
  const hydrated = useHydrated();
  const [sp, setSp] = useSearchParams();
  const geo = useGeolocation();
  const share = useShare();
  const [areas, setAreas] = useState<AreaCollection | null>(null);
  const [areasError, setAreasError] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [refresh, setRefresh] = useState<Refresh>({ kind: "idle" });
  const refreshCtrl = useRef<AbortController | null>(null);
  const [pendingPick, setPendingPick] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [locatedOutside, setLocatedOutside] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const areaId = sp.get("quan");
  const areaMeta = areaId ? HCM_AREA_BY_ID[areaId] ?? null : null;
  const styleParam = sp.get("kieu");
  const style: NhauStyleId | null = isNhauStyle(styleParam) ? styleParam : null;
  const pickId = sp.get("chon");
  const searchParam = sp.get("tim") ?? "";
  const terms = useMemo(() => queryTerms(searchParam), [searchParam]);
  const searching = terms.length > 0;
  const [query, setQuery] = useState(searchParam);
  const [city, setCity] = useState<CityStatus>({ kind: "idle" });
  const [pendingCityPick, setPendingCityPick] = useState(false);

  const patch = (p: Record<string, string | null>) =>
    setSp(
      (prev) => {
        const n = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(p)) v === null ? n.delete(k) : n.set(k, v);
        return n;
      },
      { replace: true, preventScrollReset: true },
    );

  // typing updates the URL (shareable) a moment after the last key
  useEffect(() => {
    if (query.trim() === searchParam.trim()) return;
    const t = window.setTimeout(() => patch({ tim: query.trim() || null }), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  // …and the box follows the URL (back/forward, "Xoá tìm kiếm")
  useEffect(() => {
    setQuery((q) => (q.trim() === searchParam.trim() ? q : searchParam));
  }, [searchParam]);

  useEffect(() => {
    loadHcmAreas()
      .then(setAreas)
      .catch(() => setAreasError(true));
  }, []);

  const area = useMemo(() => areas?.features.find((f) => f.properties.id === areaMeta?.id) ?? null, [areas, areaMeta]);

  // fetch venues for the chosen area
  useEffect(() => {
    refreshCtrl.current?.abort();
    setRefresh({ kind: "idle" });
    if (!area) return setStatus({ kind: "idle" });
    const ctrl = new AbortController();
    setStatus({ kind: "loading" });
    loadNhauVenues(area, { signal: ctrl.signal })
      .then((result) => setStatus({ kind: "ok", result }))
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) setStatus({ kind: "error", message: errorMessage(e) });
      });
    return () => ctrl.abort();
  }, [area]);

  useEffect(() => () => refreshCtrl.current?.abort(), []);

  // searching without a district: look through every district's list
  const needCity = searching && !areaMeta && areas !== null;
  useEffect(() => {
    if (!needCity || !areas || city.kind === "ok" || city.kind === "loading") return;
    const ctrl = new AbortController();
    setCity({ kind: "loading" });
    loadAllNhauVenues(areas, { signal: ctrl.signal })
      .then((venues) => setCity({ kind: "ok", venues }))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) setCity({ kind: "idle" });
        else setCity({ kind: "error", message: errorMessage(e) });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needCity, areas]);
  const cityMatches = useMemo(
    () => (city.kind === "ok" && searching ? city.venues.filter((c) => venueMatches(c.venue, terms)) : []),
    [city, terms, searching],
  );

  const refreshLive = () => {
    if (!area) return;
    refreshCtrl.current?.abort();
    const ctrl = new AbortController();
    refreshCtrl.current = ctrl;
    setRefresh({ kind: "loading" });
    refreshNhauVenues(area, { signal: ctrl.signal })
      .then((result) => {
        setStatus({ kind: "ok", result });
        setRefresh({ kind: "idle" });
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setRefresh({ kind: "error", message: errorMessage(e) });
      });
  };

  // GPS → which former district am I in?
  useEffect(() => {
    if (geo.status !== "ok" || !geo.coords || !areas) return;
    const found = findAreaAt(geo.coords, areas);
    setLocatedOutside(!found);
    if (found) patch({ quan: found, chon: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status, geo.coords, areas]);

  const venues = status.kind === "ok" ? status.result.venues : [];
  const matching = useMemo(() => (searching ? venues.filter((v) => venueMatches(v, terms)) : venues), [venues, terms, searching]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(NHAU_STYLES.map((s) => [s.id, 0])) as Record<NhauStyleId, number>;
    for (const v of matching) for (const s of v.styles) c[s] += 1;
    return c;
  }, [matching]);
  const visible = useMemo(() => (style ? matching.filter((v) => v.styles.includes(style)) : matching), [matching, style]);
  const picked = pickId ? venues.find((v) => v.id === pickId) ?? null : null;

  const pickFrom = (pool: NhauVenue[]) => {
    if (pool.length === 0) return;
    const others = pool.length > 1 ? pool.filter((v) => v.id !== pickId) : pool;
    const v = randomOf(others);
    patch({ chon: v.id });
    setSelected(v.id);
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  // "Chốt kèo" can be pressed before the venues are in — pick as soon as they arrive
  useEffect(() => {
    if (!pendingPick || status.kind !== "ok") return;
    setPendingPick(false);
    pickFrom(visible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPick, status.kind, visible]);

  const openCityVenue = (c: CityVenue, pick: boolean) => {
    patch({ quan: c.areaId, chon: pick ? c.venue.id : null });
    setSelected(c.venue.id);
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const cityPool = style ? cityMatches.filter((c) => c.venue.styles.includes(style)) : cityMatches;

  // "Chốt kèo" pressed while the city-wide list is still loading
  useEffect(() => {
    if (!pendingCityPick || city.kind === "loading") return;
    setPendingCityPick(false);
    if (cityPool.length) openCityVenue(randomOf(cityPool), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCityPick, city.kind]);

  const decide = () => {
    if (!areaMeta && searching) {
      // a street or venue name but no district: pick among matches anywhere in the city
      if (city.kind === "ok") {
        if (cityPool.length) openCityVenue(randomOf(cityPool), true);
        else resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else setPendingCityPick(true);
      return;
    }
    if (!areaMeta) {
      // no district yet: let fate choose one in the inner city too
      patch({ quan: randomOf(INNER).id, chon: null });
      setPendingPick(true);
      return;
    }
    if (status.kind === "ok") pickFrom(visible);
    else setPendingPick(true);
  };

  useEffect(() => {
    if (!selected) return;
    listRef.current?.querySelector(`[data-id="${CSS.escape(selected)}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  const geoFailed = geo.status === "denied" || geo.status === "unavailable" || geo.status === "timeout" || geo.status === "unsupported";

  return (
    <>
      {/* ───────────── hero ───────────── */}
      <section className="fixed-tone grain relative overflow-hidden bg-lacquer pt-32 pb-16 text-paper md:pt-40 md:pb-20">
        <div aria-hidden className="absolute -top-40 right-[-10%] size-[42rem] rounded-full bg-turmeric-400/20 blur-3xl" />
        <div aria-hidden className="absolute bottom-[-30%] left-[-10%] size-[30rem] rounded-full bg-matcha-500/20 blur-3xl" />
        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-12 px-5 md:px-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow mb-5 flex items-center gap-3 text-turmeric-300">
              <span className="h-px w-8 bg-current" /> Sài Gòn · theo từng quận
            </p>
            <SplitHeading
              as="h1"
              animateOnMount
              lines={["Hôm nay", <span key="b" className="display-italic text-turmeric-300">nhậu gì?</span>]}
              className="display text-[clamp(3.4rem,9vw,8rem)]"
            />
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-paper/75">
              Chọn quận, chọn kiểu nhậu — ốc, lẩu, nướng, dê, bia — rồi để chúng tôi bốc giùm một quán. Quán lấy từ dữ liệu
              OpenStreetMap thật, kèm gợi ý món nên gọi.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-paper/10 px-4 py-2 text-xs text-paper/70">
              <Beer size={14} className="text-turmeric-300" /> Uống có trách nhiệm · Đã uống rượu bia thì không lái xe.
            </p>
          </div>

          <div className="rounded-[2rem] bg-paper/[0.07] p-5 ring-1 ring-paper/10 backdrop-blur md:p-6">
            <label htmlFor="area" className="text-xs font-semibold tracking-wide text-paper/55 uppercase">
              Nhậu ở đâu?
            </label>
            <div className="mt-2 flex gap-2">
              <select
                id="area"
                value={areaMeta?.id ?? ""}
                onChange={(e) => patch({ quan: e.target.value || null, chon: null })}
                className="h-12 min-w-0 flex-1 rounded-full bg-paper px-4 text-sm font-semibold text-ink ring-1 ring-paper/20 outline-none focus-visible:ring-2 focus-visible:ring-turmeric-300"
              >
                <option value="">Chọn quận/huyện…</option>
                <optgroup label="Nội thành">
                  {HCM_AREAS.filter((a) => a.kind === "quan").map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Ngoại thành">
                  {HCM_AREAS.filter((a) => a.kind === "huyen").map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                onClick={geo.request}
                disabled={geo.status === "locating" || !areas}
                aria-label="Tôi đang ở quận nào?"
                title="Tôi đang ở quận nào?"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-paper/10 text-paper ring-1 ring-paper/15 transition-colors hover:bg-paper/20 disabled:opacity-50"
              >
                <LocateFixed size={18} className={cx(geo.status === "locating" && "animate-pulse")} />
              </button>
            </div>
            <AnimatePresence>
              {(geoFailed || locatedOutside) && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  role="alert"
                  className="mt-2 flex items-start gap-2 text-xs text-turmeric-300"
                >
                  <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                  {locatedOutside
                    ? "Vị trí của bạn không nằm trong TP. Hồ Chí Minh — tính năng này hiện mới có ở Sài Gòn. Bạn chọn quận thủ công nhé."
                    : GEO_MESSAGE[geo.status as keyof typeof GEO_MESSAGE].replace("tỉnh/thành phố", "quận")}
                </motion.p>
              )}
            </AnimatePresence>

            <label htmlFor="nhau-search" className="mt-5 block text-xs font-semibold tracking-wide text-paper/55 uppercase">
              Tìm cụ thể <span className="font-normal tracking-normal normal-case text-paper/40">(không bắt buộc)</span>
            </label>
            <div className="relative mt-2">
              <Search size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-mute" />
              <input
                id="nhau-search"
                type="search"
                inputMode="search"
                autoComplete="off"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  patch({ tim: query.trim() || null });
                  resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                placeholder={areaMeta ? `Tên quán, tên đường trong ${areaMeta.name}…` : "Tên quán, tên đường, phường… vd: Vĩnh Khánh"}
                className="h-12 w-full rounded-full bg-paper pr-11 pl-11 text-sm font-medium text-ink ring-1 ring-paper/20 outline-none placeholder:font-normal placeholder:text-ink-mute focus-visible:ring-2 focus-visible:ring-matcha-300 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    patch({ tim: null });
                  }}
                  aria-label="Xoá nội dung tìm"
                  className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-mute transition-colors hover:bg-paper-3 hover:text-ink"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <p className="mt-5 text-xs font-semibold tracking-wide text-paper/55 uppercase">Kiểu nhậu</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <StyleChip active={style === null} onClick={() => patch({ kieu: null, chon: null })}>
                Gì cũng được
              </StyleChip>
              {NHAU_STYLES.map((s) => (
                <StyleChip key={s.id} active={style === s.id} onClick={() => patch({ kieu: s.id, chon: null })} color={s.color}>
                  {s.label}
                </StyleChip>
              ))}
            </div>

            <Button tone="matcha" size="lg" className="mt-6 w-full" onClick={decide} loading={pendingPick || pendingCityPick}>
              {!(pendingPick || pendingCityPick) && <Dices size={18} />}
              {pendingPick || pendingCityPick ? "Đang lục quán…" : areaMeta ? `Chốt kèo ở ${areaMeta.name}!` : "Chốt kèo giùm tôi!"}
            </Button>
            <p className="mt-3 text-center text-xs text-paper/50">
              {searching
                ? `Bốc ngẫu nhiên một quán khớp “${searchParam.trim()}”${areaMeta ? ` ở ${areaMeta.name}` : " ở bất kỳ quận nào"}.`
                : areaMeta
                  ? "Bốc ngẫu nhiên một quán khớp kiểu nhậu bạn chọn."
                  : "Chưa chọn quận? Bấm luôn, chúng tôi bốc cả quận lẫn quán."}
            </p>
          </div>
        </div>
      </section>

      <div ref={resultsRef} className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-14 md:px-10">
        {/* ───────────── area grid (no district yet) ───────────── */}
        {!areaMeta && searching ? (
          <CitySearch
            query={searchParam.trim()}
            status={city}
            matches={cityPool}
            totalMatches={cityMatches.length}
            styleLabel={style ? NHAU_STYLE_BY_ID[style].label : null}
            onClearStyle={() => patch({ kieu: null })}
            onClear={() => patch({ tim: null })}
            onArea={(id) => patch({ quan: id, chon: null })}
            onOpen={openCityVenue}
          />
        ) : !areaMeta ? (
          <AreaGrid onPick={(id) => patch({ quan: id, chon: null })} />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <button type="button" onClick={() => patch({ quan: null, chon: null })} className="text-sm text-ink-mute underline underline-offset-4 hover:text-ink">
                  ← Tất cả quận
                </button>
                <h2 className="display mt-2 text-5xl md:text-6xl">
                  Nhậu ở <span className="display-italic text-matcha-500">{areaMeta.name}</span>
                </h2>
                {areaMeta.note && <p className="mt-2 text-sm text-ink-soft">Nổi tiếng với: {areaMeta.note}</p>}
              </div>
              {status.kind === "ok" && (
                <p className="text-sm text-ink-soft">
                  <strong className="text-ink">{venues.length}</strong> địa điểm trên OpenStreetMap
                </p>
              )}
            </div>

            <AnimatePresence mode="wait">
              {picked && (
                <PickCard
                  key={picked.id}
                  venue={picked}
                  areaName={areaMeta.name}
                  foods={pickFoods(catalog, NHAU_STYLE_BY_ID[style && picked.styles.includes(style) ? style : picked.styles[0]].foodIds).slice(0, 4)}
                  onReroll={() => pickFrom(visible)}
                  canReroll={visible.length > 1}
                  onShare={() => share({ title: `Nhậu ở ${picked.name}?`, text: `Hôm nay nhậu gì? Chốt kèo: ${picked.name} (${areaMeta.name})`, url: window.location.href })}
                  onClose={() => patch({ chon: null })}
                />
              )}
            </AnimatePresence>

            {searching && (
              <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                <span>Đang tìm</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-matcha-100 py-1 pr-1 pl-3 font-semibold text-matcha-700">
                  “{searchParam.trim()}”
                  <button type="button" onClick={() => patch({ tim: null })} aria-label="Bỏ tìm kiếm" className="grid size-6 place-items-center rounded-full hover:bg-matcha-300/40">
                    <X size={14} />
                  </button>
                </span>
                {status.kind === "ok" && (
                  <span>
                    · <strong className="text-ink">{matching.length}</strong>/{venues.length} quán khớp
                  </span>
                )}
                <button type="button" onClick={() => patch({ quan: null, chon: null })} className="ml-1 font-medium text-matcha-600 underline-offset-2 hover:underline">
                  Tìm khắp Sài Gòn →
                </button>
              </div>
            )}

            {status.kind === "ok" && matching.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Lọc theo kiểu nhậu">
                <Chip active={style === null} onClick={() => patch({ kieu: null })} className="h-9">
                  Tất cả <span className="tabular-nums opacity-60">{matching.length}</span>
                </Chip>
                {NHAU_STYLES.filter((s) => counts[s.id] > 0).map((s) => (
                  <Chip key={s.id} active={style === s.id} onClick={() => patch({ kieu: s.id })} className="h-9">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} /> {s.label}{" "}
                    <span className="tabular-nums opacity-60">{counts[s.id]}</span>
                  </Chip>
                ))}
              </div>
            )}

            <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
              <div className="h-[46svh] lg:sticky lg:top-28 lg:h-[calc(100svh-9rem)]">
                {hydrated && <NhauMap area={area} venues={visible} selectedId={selected} onSelect={setSelected} />}
              </div>

              <section aria-labelledby="venues-title" aria-live="polite">
                <h2 id="venues-title" className="sr-only">Danh sách quán</h2>
                {status.kind === "ok" && <DataStatus result={status.result} refresh={refresh} onRefresh={refreshLive} />}
                {(status.kind === "loading" || (status.kind === "idle" && !areasError)) && (
                  <LoadingState label="Đang tải danh sách quán…" />
                )}
                {areasError && (
                  <EmptyState icon={<TriangleAlert size={26} />} title="Không tải được ranh giới quận" body="Bạn kiểm tra kết nối mạng rồi tải lại trang nhé." />
                )}
                {status.kind === "error" && (
                  <EmptyState
                    icon={<TriangleAlert size={26} />}
                    title="Chưa tải được danh sách quán"
                    body={status.message}
                    action={
                      <Button tone="ink" onClick={refreshLive} loading={refresh.kind === "loading"}>
                        <RefreshCw size={16} /> Thử lại
                      </Button>
                    }
                  />
                )}
                {status.kind === "ok" && venues.length > 0 && matching.length === 0 && (
                  <EmptyState
                    icon={<Search size={26} />}
                    title={`Không thấy “${searchParam.trim()}” ở ${areaMeta.name}`}
                    body="Thử gõ ngắn hơn (chỉ tên đường hoặc một chữ trong tên quán), hoặc tìm khắp Sài Gòn. Dữ liệu OpenStreetMap có thể chưa có quán bạn tìm."
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button tone="ink" onClick={() => patch({ quan: null, chon: null })}>Tìm khắp Sài Gòn</Button>
                        <Button tone="outline" onClick={() => patch({ tim: null })}>Xoá tìm kiếm</Button>
                      </div>
                    }
                  />
                )}
                {status.kind === "ok" && matching.length > 0 && visible.length === 0 && (
                  <EmptyState
                    icon={<Beer size={26} />}
                    title="Không có quán khớp kiểu nhậu này"
                    body={`Trong các quán khớp tìm kiếm, chưa có quán “${style ? NHAU_STYLE_BY_ID[style].label : ""}”. Bỏ lọc để xem các kiểu khác.`}
                    action={<Button tone="ink" onClick={() => patch({ kieu: null })}>Xem mọi kiểu nhậu</Button>}
                  />
                )}
                {status.kind === "ok" && !searching && visible.length === 0 && (
                  <EmptyState
                    icon={<Beer size={26} />}
                    title={venues.length === 0 ? "OpenStreetMap chưa ghi nhận quán nhậu nào ở đây" : "Không có quán khớp kiểu nhậu này"}
                    body={
                      venues.length === 0
                        ? "Dữ liệu cộng đồng ở khu vực này còn thưa. Bạn thử quận lân cận nhé."
                        : `${areaMeta.name} chưa có quán “${NHAU_STYLE_BY_ID[style!].label}” trên OpenStreetMap. Bỏ lọc để xem các kiểu khác.`
                    }
                    action={
                      venues.length > 0 ? (
                        <Button tone="ink" onClick={() => patch({ kieu: null })}>Xem mọi kiểu nhậu</Button>
                      ) : (
                        <a href={mapsSearchUrl(areaMeta.name)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-matcha-600 underline-offset-2 hover:underline">
                          Tìm “quán nhậu {areaMeta.name}” trên Google Maps <ExternalLink size={14} />
                        </a>
                      )
                    }
                  />
                )}
                {status.kind === "ok" && visible.length > 0 && (
                  <>
                    <p className="mb-3 text-sm text-ink-soft">
                      <strong className="text-ink">{visible.length}</strong> quán · quán có nhiều thông tin (địa chỉ, giờ mở cửa) xếp trước
                      {visible.length > LIST_LIMIT && <> · đang hiện {LIST_LIMIT} quán đầu</>}
                    </p>
                    <ul ref={listRef} className="space-y-2 lg:max-h-[calc(100svh-12rem)] lg:overflow-y-auto lg:pr-1">
                      {visible.slice(0, LIST_LIMIT).map((v) => (
                        <VenueItem key={v.id} venue={v} active={selected === v.id} onSelect={() => setSelected(v.id)} onPick={() => { patch({ chon: v.id }); setSelected(v.id); resultsRef.current?.scrollIntoView({ behavior: "smooth" }); }} />
                      ))}
                    </ul>
                  </>
                )}
                {status.kind === "ok" && venues.length > 0 && venues.length < THIN_AREA && <ThinAreaNote areaName={areaMeta.name} />}
                <SourceNote />
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function StyleChip({ active, onClick, color, children }: { active: boolean; onClick: () => void; color?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors",
        active ? "bg-matcha-500 text-cream" : "bg-paper/10 text-paper/80 hover:bg-paper/20 hover:text-paper",
      )}
    >
      {color && <span className="size-2 rounded-full ring-1 ring-paper/40" style={{ backgroundColor: color }} />}
      {children}
    </button>
  );
}

function CitySearch({
  query,
  status,
  matches,
  totalMatches,
  styleLabel,
  onClearStyle,
  onClear,
  onArea,
  onOpen,
}: {
  query: string;
  status: CityStatus;
  matches: CityVenue[];
  totalMatches: number;
  styleLabel: string | null;
  onClearStyle: () => void;
  onClear: () => void;
  onArea: (id: string) => void;
  onOpen: (c: CityVenue, pick: boolean) => void;
}) {
  // which districts the matches are in, most first
  const byArea = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of matches) m.set(c.areaId, (m.get(c.areaId) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [matches]);

  return (
    <section aria-labelledby="city-search-title" aria-live="polite">
      <p className="eyebrow mb-4 flex items-center gap-3 text-matcha-600">
        <span className="h-px w-8 bg-current" /> Tìm khắp Sài Gòn
      </p>
      <h2 id="city-search-title" className="display text-5xl md:text-6xl">
        Kết quả cho <span className="display-italic text-matcha-500">“{query}”</span>
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-soft">
        {status.kind === "ok" && (
          <span>
            <strong className="text-ink">{matches.length}</strong> quán trên 24 quận, huyện
            {styleLabel && <> · kiểu “{styleLabel}”</>}
          </span>
        )}
        <button type="button" onClick={onClear} className="font-medium text-matcha-600 underline-offset-2 hover:underline">
          Xoá tìm kiếm
        </button>
      </div>

      {status.kind === "loading" && <LoadingState label="Đang tìm trong 24 quận, huyện…" />}
      {status.kind === "error" && <EmptyState icon={<TriangleAlert size={26} />} title="Chưa tìm được" body={status.message} />}

      {status.kind === "ok" && matches.length === 0 && (
        <EmptyState
          icon={<Search size={26} />}
          title={styleLabel && totalMatches > 0 ? `Có ${totalMatches} quán khớp, nhưng không quán nào kiểu “${styleLabel}”` : "Chưa thấy quán nào khớp"}
          body="Thử gõ ngắn hơn — chỉ tên đường (“Vĩnh Khánh”), một chữ trong tên quán (“ốc”, “bia”) hoặc tên phường. Dữ liệu OpenStreetMap có thể chưa có quán bạn tìm."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {styleLabel && totalMatches > 0 && (
                <Button tone="ink" onClick={onClearStyle}>Bỏ lọc kiểu nhậu</Button>
              )}
              <a href={mapsQueryUrl(query)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 px-3 text-sm font-semibold text-matcha-600 underline-offset-2 hover:underline">
                Tìm “{query}” trên Google Maps <ExternalLink size={14} />
              </a>
            </div>
          }
        />
      )}

      {status.kind === "ok" && matches.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Xem theo quận">
            {byArea.map(([id, n]) => (
              <Chip key={id} onClick={() => onArea(id)} className="h-9">
                <MapPin size={13} /> {HCM_AREA_BY_ID[id]?.name ?? id} <span className="tabular-nums opacity-60">{n}</span>
              </Chip>
            ))}
          </div>
          <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {matches.slice(0, CITY_LIMIT).map((c) => (
              <li key={c.venue.id} className="flex flex-col rounded-2xl bg-paper p-4 ring-1 ring-line/70">
                <p className="text-xs font-semibold text-matcha-600">{HCM_AREA_BY_ID[c.areaId]?.name}</p>
                <h3 className="mt-1 font-semibold">{c.venue.name}</h3>
                <div className="mt-1.5">
                  <StyleBadges venue={c.venue} />
                </div>
                {c.venue.address && <p className="mt-2 text-sm text-ink-soft">{c.venue.address}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 text-xs font-medium">
                  <button type="button" onClick={() => onOpen(c, true)} className="inline-flex items-center gap-1 text-matcha-600">
                    <Star size={12} /> Chốt quán này
                  </button>
                  <button type="button" onClick={() => onOpen(c, false)} className="inline-flex items-center gap-1 underline underline-offset-2">
                    <MapPin size={12} /> Xem trên bản đồ
                  </button>
                  <a href={c.venue.reviewsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-mute underline underline-offset-2">
                    Đánh giá <ExternalLink size={12} />
                  </a>
                </div>
              </li>
            ))}
          </ul>
          {matches.length > CITY_LIMIT && (
            <p className="mt-4 text-sm text-ink-mute">
              Đang hiện {CITY_LIMIT}/{matches.length} quán — chọn một quận ở trên hoặc gõ cụ thể hơn để thu hẹp.
            </p>
          )}
        </>
      )}
      <SourceNote />
    </section>
  );
}

function AreaGrid({ onPick }: { onPick: (id: string) => void }) {
  return (
    <section aria-labelledby="areas-title">
      <p className="eyebrow mb-4 flex items-center gap-3 text-matcha-600">
        <span className="h-px w-8 bg-current" /> Chọn quận
      </p>
      <h2 id="areas-title" className="display text-5xl md:text-6xl">
        Tối nay <span className="display-italic text-matcha-500">quận nào?</span>
      </h2>
      <p className="mt-4 max-w-2xl text-ink-soft">
        Chia theo tên quận, huyện quen gọi trước khi TP.HCM bỏ cấp quận (1/7/2025) — vì “đi nhậu Quận 4” vẫn là cách nói quen thuộc nhất.
      </p>
      {(["quan", "huyen"] as const).map((kind) => (
        <div key={kind} className="mt-8">
          <p className="mb-3 text-xs font-semibold tracking-wide text-ink-mute uppercase">{kind === "quan" ? "Nội thành" : "Ngoại thành"}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {HCM_AREAS.filter((a) => a.kind === kind).map((a, i) => (
              <motion.button
                key={a.id}
                type="button"
                onClick={() => onPick(a.id)}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 6) * 0.04, duration: 0.5, ease: EASE.outExpo }}
                className="group flex min-h-24 flex-col justify-between rounded-2xl bg-paper-2 p-4 text-left ring-1 ring-line/60 transition-colors hover:bg-ink hover:text-paper"
              >
                <span className="display text-2xl leading-tight">{a.name}</span>
                <span className="text-xs text-ink-mute group-hover:text-paper/60">{a.note ?? (kind === "quan" ? "Xem quán →" : "Ngoại thành →")}</span>
              </motion.button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function StyleBadges({ venue, inverted = false }: { venue: NhauVenue; inverted?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {venue.styles.map((s) => (
        <span
          key={s}
          className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-medium", inverted ? "bg-paper/15" : "bg-paper-2")}
        >
          <span className="size-2 rounded-full" style={{ backgroundColor: NHAU_STYLE_BY_ID[s].color }} />
          {NHAU_STYLE_BY_ID[s].short}
        </span>
      ))}
    </div>
  );
}

function VenueItem({ venue, active, onSelect, onPick }: { venue: NhauVenue; active: boolean; onSelect: () => void; onPick: () => void }) {
  return (
    <li data-id={venue.id}>
      <div className={cx("rounded-2xl p-4 ring-1 transition-colors", active ? "bg-ink text-paper ring-ink" : "bg-paper ring-line/70 hover:bg-paper-2")}>
        <button type="button" onClick={onSelect} className="block w-full text-left">
          <h3 className="font-semibold">{venue.name}</h3>
          <div className="mt-1.5">
            <StyleBadges venue={venue} inverted={active} />
          </div>
          {venue.address && <p className={cx("mt-2 text-sm", active ? "text-paper/70" : "text-ink-soft")}>{venue.address}</p>}
          {venue.openingHours && (
            <p className={cx("mt-1 flex items-center gap-1.5 text-xs", active ? "text-paper/60" : "text-ink-mute")}>
              <Clock size={12} /> Giờ ghi trên OSM: {venue.openingHours}
            </p>
          )}
        </button>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
          <button type="button" onClick={onPick} className={cx("inline-flex items-center gap-1", active ? "text-turmeric-300" : "text-matcha-600")}>
            <Star size={12} /> Chốt quán này
          </button>
          <a href={venue.reviewsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
            Xem đánh giá (Google Maps) <ExternalLink size={12} />
          </a>
          <a href={venue.sourceUrl} target="_blank" rel="noreferrer" className={cx("inline-flex items-center gap-1 underline underline-offset-2", active ? "text-paper/60" : "text-ink-mute")}>
            OSM <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </li>
  );
}

function PickCard({
  venue,
  areaName,
  foods,
  onReroll,
  canReroll,
  onShare,
  onClose,
}: {
  venue: NhauVenue;
  areaName: string;
  foods: Food[];
  onReroll: () => void;
  canReroll: boolean;
  onShare: () => void;
  onClose: () => void;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.98, transition: { duration: 0.2 } }}
      transition={{ duration: 0.6, ease: EASE.outExpo }}
      className="fixed-tone relative mt-8 grid overflow-hidden rounded-[2.25rem] bg-lacquer text-paper shadow-lift md:grid-cols-[1.2fr_1fr]"
      aria-labelledby="pick-title"
    >
      <div aria-hidden className="absolute -top-24 -left-24 size-80 rounded-full bg-turmeric-400/25 blur-3xl" />
      <div className="relative p-7 md:p-9">
        <p className="eyebrow text-turmeric-300">Chốt kèo · {areaName}</p>
        <h3 id="pick-title" className="display mt-3 text-4xl leading-[1.05] md:text-5xl">
          {venue.name}
        </h3>
        <div className="mt-4">
          <StyleBadges venue={venue} inverted />
        </div>
        <dl className="mt-5 space-y-2 text-sm text-paper/75">
          <div className="flex gap-2">
            <dt className="sr-only">Địa chỉ</dt>
            <MapPin size={16} className="mt-0.5 shrink-0 text-turmeric-300" />
            <dd>{venue.address ?? "OpenStreetMap chưa có địa chỉ chi tiết — xem vị trí trên bản đồ."}</dd>
          </div>
          {venue.openingHours && (
            <div className="flex gap-2">
              <dt className="sr-only">Giờ mở cửa</dt>
              <Clock size={16} className="mt-0.5 shrink-0 text-turmeric-300" />
              <dd>Giờ ghi trên OSM: {venue.openingHours} <span className="text-paper/45">(có thể đã thay đổi)</span></dd>
            </div>
          )}
        </dl>
        <div className="mt-7 flex flex-wrap gap-2">
          <a href={venue.directionsUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-semibold text-ink transition-colors hover:bg-turmeric-300">
            Chỉ đường <ExternalLink size={14} />
          </a>
          <a href={venue.reviewsUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-paper/25 px-5 text-sm font-medium transition-colors hover:border-paper hover:bg-paper hover:text-ink">
            Xem đánh giá trên Google <ExternalLink size={14} />
          </a>
          {canReroll && (
            <button type="button" onClick={onReroll} className="inline-flex h-11 items-center gap-2 rounded-full border border-paper/25 px-5 text-sm font-medium transition-colors hover:border-paper hover:bg-paper hover:text-ink">
              <Dices size={15} /> Đổi quán khác
            </button>
          )}
          <button type="button" onClick={onShare} aria-label="Chia sẻ kèo này" className="grid size-11 place-items-center rounded-full border border-paper/25 transition-colors hover:bg-paper hover:text-ink">
            <Share2 size={16} />
          </button>
        </div>
        <button type="button" onClick={onClose} className="mt-5 text-xs text-paper/45 underline underline-offset-4 hover:text-paper">
          Bỏ chọn
        </button>
      </div>

      <div className="relative border-t border-paper/10 p-7 md:border-t-0 md:border-l md:p-9">
        <p className="text-xs font-semibold tracking-wide text-paper/55 uppercase">Mồi gợi ý cho kiểu nhậu này</p>
        {foods.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {foods.map((f) => (
              <li key={f.id}>
                <Link to={`/mon/${f.slug}`} className="group block">
                  <FoodImage photo={f.image} sizes="160px" className="aspect-[4/3] rounded-2xl" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                  <span className="mt-2 block text-sm font-semibold group-hover:text-turmeric-300">{f.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-paper/60">Chưa có món phù hợp trong thực đơn của chúng tôi.</p>
        )}
        <p className="mt-5 text-xs leading-relaxed text-paper/45">
          Đây là món gợi ý theo kiểu nhậu, không phải thực đơn của quán. Quán được bốc ngẫu nhiên — không phải xếp hạng. Đọc đánh giá thật trước khi đi nhé.
        </p>
      </div>
    </motion.article>
  );
}

const DATE = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

/** Where the list comes from and how fresh it is, with an on-request live refresh. */
function DataStatus({ result, refresh, onRefresh }: { result: NhauResult; refresh: Refresh; onRefresh: () => void }) {
  const loading = refresh.kind === "loading";
  return (
    <div className="mb-3 rounded-2xl border border-line bg-paper-2 px-4 py-3 text-xs leading-relaxed text-ink-soft">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="inline-flex items-center gap-1.5">
          <Clock size={14} className="shrink-0 text-ink-mute" />
          {result.source === "snapshot"
            ? `Dữ liệu OpenStreetMap chụp ngày ${DATE.format(result.fetchedAt)}`
            : `Cập nhật trực tiếp từ OpenStreetMap lúc ${DATE_TIME.format(result.fetchedAt)}`}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 font-semibold text-matcha-600 underline-offset-2 hover:underline disabled:cursor-wait disabled:text-ink-mute disabled:no-underline"
        >
          <RefreshCw size={14} className={cx(loading && "animate-spin")} />
          {loading ? "Đang hỏi máy chủ OSM… có thể mất 10–30 giây" : "Cập nhật mới nhất"}
        </button>
      </div>
      {refresh.kind === "error" && (
        <p role="status" className="mt-2 text-matcha-600">
          {refresh.message} Danh sách bên dưới vẫn dùng được.
        </p>
      )}
    </div>
  );
}

function ThinAreaNote({ areaName }: { areaName: string }) {
  return (
    <p className="mt-3 rounded-2xl border border-dashed border-line px-4 py-3 text-sm leading-relaxed text-ink-soft">
      OpenStreetMap mới ghi nhận ít quán ở {areaName} — ngoài đời chắc chắn nhiều hơn.{" "}
      <a href={mapsSearchUrl(areaName)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-matcha-600 underline-offset-2 hover:underline">
        Tìm thêm “quán nhậu {areaName}” trên Google Maps <ExternalLink size={13} />
      </a>
    </p>
  );
}

function SourceNote() {
  return (
    <p className="mt-4 text-xs leading-relaxed text-ink-mute">
      Dữ liệu © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap contributors</a> (ODbL), qua
      Overpass API; ranh giới quận cũ: <a href="https://www.geoboundaries.org" target="_blank" rel="noreferrer" className="underline">geoBoundaries</a> (OCHA ROAP, Chính phủ Việt Nam 2020, CC BY 3.0 IGO). Quán được nhận diện từ tên và thẻ trên OSM nên có thể sót hoặc nhầm; chúng tôi không chấm điểm, không xếp
      hạng và không hiển thị “đang mở cửa”.
    </p>
  );
}
