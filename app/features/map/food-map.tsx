import type { ExpressionSpecification, Map as MlMap, StyleSpecification } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Province, RegionId } from "~/types";
import { ARCHIPELAGOS } from "~/data/provinces";
import { REGION_LABEL } from "~/data/taxonomy";
import { LoadingState } from "~/shared/components/ui";
import { type ResolvedTheme, useTheme } from "~/shared/theme";
import { loadProvinceGeoJson } from "~/shared/utils/geo";
import { GLYPHS_URL, loadMapLibre } from "./maplibre";

const PALETTES: Record<ResolvedTheme, Record<"sea" | "bac" | "trung" | "nam" | "hover" | "selected" | "line" | "ink" | "halo" | "dot", string>> = {
  light: {
    sea: "#dfe6de",
    bac: "#a7cbbd",
    trung: "#c4d99e",
    nam: "#f3cf6a",
    hover: "#ecb52f",
    selected: "#3f6420",
    line: "#f3f1e7",
    ink: "#1c2117",
    halo: "rgba(247,245,236,0.85)",
    dot: "#ffffff",
  },
  dark: {
    sea: "#0c1312",
    bac: "#3d6a5e",
    trung: "#5b7a37",
    nam: "#a3843c",
    hover: "#ecb52f",
    selected: "#b5d88e",
    line: "#0f1410",
    ink: "#edf0e4",
    halo: "rgba(15,20,16,0.85)",
    dot: "#0f1410",
  },
};
type Palette = (typeof PALETTES)["light"];

const VIETNAM_BOUNDS: [number, number, number, number] = [102.1, 8.3, 115.2, 23.4];

const fillColor = (c: Palette): ExpressionSpecification => [
  "case",
  ["boolean", ["feature-state", "selected"], false],
  c.selected,
  ["boolean", ["feature-state", "hover"], false],
  c.hover,
  ["match", ["get", "region"], "bac", c.bac, "trung", c.trung, c.nam],
];
const lineColor = (c: Palette): ExpressionSpecification => ["case", ["boolean", ["feature-state", "selected"], false], c.ink, c.line];

/** Re-colours an existing map when the theme changes. */
function applyPalette(map: MlMap, c: Palette) {
  map.setPaintProperty("sea", "background-color", c.sea);
  map.setPaintProperty("province-fill", "fill-color", fillColor(c));
  map.setPaintProperty("province-3d", "fill-extrusion-color", fillColor(c));
  map.setPaintProperty("province-line", "line-color", lineColor(c));
  for (const id of ["province-label", "island-label"]) {
    map.setPaintProperty(id, "text-color", c.ink);
    map.setPaintProperty(id, "text-halo-color", c.halo);
  }
  map.setPaintProperty("island-dot", "circle-stroke-color", c.dot);
}

function regionOpacity(region: RegionId | null, base: number): number | ExpressionSpecification {
  if (!region) return base;
  return ["case", ["==", ["get", "region"], region], base, 0.18];
}

export interface FoodMapProps {
  provinces: Province[];
  dishCount: Record<string, number>;
  selectedId: string | null;
  hoverId: string | null;
  regionFilter: RegionId | null;
  is3d: boolean;
  onSelect: (id: string | null) => void;
  /** Extra padding so the selected province is not hidden behind the info panel. */
  padding: { top: number; right: number; bottom: number; left: number };
  resetToken: number;
}

export function FoodMap(props: FoodMapProps) {
  const { provinces, dishCount, selectedId, hoverId, regionFilter, is3d, onSelect, padding, resetToken } = props;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; id: string } | null>(null);
  const hovered = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const byId = useRef(new Map(provinces.map((p) => [p.id, p])));
  const { resolved: theme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  // ── create the map once ───────────────────────────────────────
  useEffect(() => {
    let alive = true;
    let map: MlMap | null = null;
    Promise.all([loadMapLibre(), loadProvinceGeoJson()])
      .then(([ml, geo]) => {
        if (!alive || !container.current) return;
        const COLORS = PALETTES[themeRef.current];
        const style: StyleSpecification = {
          version: 8,
          glyphs: GLYPHS_URL,
          sources: {},
          layers: [{ id: "sea", type: "background", paint: { "background-color": COLORS.sea } }],
        };
        map = new ml.Map({
          container: container.current,
          style,
          bounds: VIETNAM_BOUNDS,
          fitBoundsOptions: { padding: 24 },
          minZoom: 3.5,
          maxZoom: 10,
          maxBounds: [
            [95, 3],
            [122, 28],
          ],
          attributionControl: false,
          dragRotate: true,
        });
        mapRef.current = map;
        map.addControl(new ml.NavigationControl({ visualizePitch: true }), "bottom-right");
        map.addControl(
          new ml.AttributionControl({ compact: true, customAttribution: "Ranh giới: GADM 4.1, gộp theo NQ 202/2025/QH15" }),
          "bottom-left",
        );

        const data = {
          ...geo,
          features: geo.features.map((f) => {
            const p = byId.current.get(f.properties.id);
            return {
              ...f,
              properties: { id: f.properties.id, name: p?.name ?? "", region: p?.region ?? "nam", dishes: dishCount[f.properties.id] ?? 0 },
            };
          }),
        };

        map.on("load", () => {
          if (!map) return;
          map.addSource("provinces", { type: "geojson", data: data as FeatureCollection, promoteId: "id" });
          map.addSource("labels", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: provinces.map((p) => ({ type: "Feature", properties: { name: p.name }, geometry: { type: "Point", coordinates: p.coordinates } })),
            },
          });
          map.addSource("islands", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: ARCHIPELAGOS.map((a) => ({ type: "Feature", properties: { name: `${a.name} (Việt Nam)`, province: a.provinceId }, geometry: { type: "Point", coordinates: a.coordinates } })),
            },
          });

          map.addLayer({ id: "province-fill", type: "fill", source: "provinces", paint: { "fill-color": fillColor(COLORS), "fill-opacity": 0.92, "fill-color-transition": { duration: 250 } } });
          map.addLayer({
            id: "province-3d",
            type: "fill-extrusion",
            source: "provinces",
            layout: { visibility: "none" },
            paint: {
              "fill-extrusion-color": fillColor(COLORS),
              "fill-extrusion-height": ["+", 4000, ["*", ["get", "dishes"], 9000]],
              "fill-extrusion-opacity": 0.92,
            },
          });
          map.addLayer({
            id: "province-line",
            type: "line",
            source: "provinces",
            paint: {
              "line-color": lineColor(COLORS),
              "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 2.4, 0.9],
            },
          });
          map.addLayer({
            id: "province-label",
            type: "symbol",
            source: "labels",
            layout: {
              "text-field": ["get", "name"],
              "text-font": ["Noto Sans Regular"],
              "text-size": ["interpolate", ["linear"], ["zoom"], 4, 10, 7, 14],
              "text-max-width": 7,
            },
            paint: { "text-color": COLORS.ink, "text-halo-color": COLORS.halo, "text-halo-width": 1.4 },
          });
          map.addLayer({ id: "island-dot", type: "circle", source: "islands", paint: { "circle-radius": 5, "circle-color": COLORS.selected, "circle-stroke-color": COLORS.dot, "circle-stroke-width": 2 } });
          map.addLayer({
            id: "island-label",
            type: "symbol",
            source: "islands",
            layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.3], "text-anchor": "top" },
            paint: { "text-color": COLORS.ink, "text-halo-color": COLORS.halo, "text-halo-width": 1.4 },
          });

          const setHover = (id: string | null) => {
            if (hovered.current === id || !map) return;
            if (hovered.current) map.setFeatureState({ source: "provinces", id: hovered.current }, { hover: false });
            hovered.current = id;
            if (id) map.setFeatureState({ source: "provinces", id }, { hover: true });
          };

          for (const layer of ["province-fill", "province-3d"]) {
            map.on("mousemove", layer, (e) => {
              const id = e.features?.[0]?.properties?.id as string | undefined;
              if (!id || !map) return;
              map.getCanvas().style.cursor = "pointer";
              setHover(id);
              setTip({ x: e.point.x, y: e.point.y, id });
            });
            map.on("mouseleave", layer, () => {
              if (!map) return;
              map.getCanvas().style.cursor = "";
              setHover(null);
              setTip(null);
            });
            map.on("click", layer, (e) => {
              const id = e.features?.[0]?.properties?.id as string | undefined;
              if (id) onSelectRef.current(id);
            });
          }
          map.on("click", "island-dot", (e) => {
            const id = e.features?.[0]?.properties?.province as string | undefined;
            if (id) onSelectRef.current(id);
          });
          setReady(true);
        });
        map.on("error", (e) => {
          // Missing glyphs only affect labels; anything else is surfaced.
          const msg = e.error?.message ?? "";
          if (!/glyph|font|pbf/i.test(msg)) console.warn("[map]", msg);
        });
      })
      .catch(() => alive && setError("Không tải được bản đồ. Kiểm tra kết nối mạng và thử lại."));
    return () => {
      alive = false;
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── theme → palette ──────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (map && ready) applyPalette(map, PALETTES[theme]);
  }, [theme, ready]);

  // ── selection → feature-state + camera ───────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (selectedRef.current) map.setFeatureState({ source: "provinces", id: selectedRef.current }, { selected: false });
    selectedRef.current = selectedId;
    if (selectedId) {
      map.setFeatureState({ source: "provinces", id: selectedId }, { selected: true });
      const p = byId.current.get(selectedId);
      if (p) map.fitBounds(p.bbox, { padding, duration: 1400, maxZoom: 8, pitch: is3d ? 50 : 0, essential: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || resetToken === 0) return;
    map.fitBounds(VIETNAM_BOUNDS, { padding: 24, duration: 1200, pitch: is3d ? 45 : 0, bearing: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetToken]);

  // ── external hover (from the list) ───────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (hovered.current) map.setFeatureState({ source: "provinces", id: hovered.current }, { hover: false });
    hovered.current = hoverId;
    if (hoverId) map.setFeatureState({ source: "provinces", id: hoverId }, { hover: true });
  }, [hoverId, ready]);

  // ── region filter & 2D/3D ─────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setPaintProperty("province-fill", "fill-opacity", regionOpacity(regionFilter, 0.92));
    map.setPaintProperty("province-3d", "fill-extrusion-opacity", regionFilter ? 0.75 : 0.92);
    if (regionFilter) {
      map.setFilter("province-3d", ["==", ["get", "region"], regionFilter]);
    } else {
      map.setFilter("province-3d", null);
    }
  }, [regionFilter, ready]);

  // Only animate the camera when 3D is actually toggled — running easeTo on
  // first load would cancel the fly-to of a province opened from the URL.
  const lastIs3d = useRef(is3d);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setLayoutProperty("province-3d", "visibility", is3d ? "visible" : "none");
    if (lastIs3d.current === is3d) return;
    lastIs3d.current = is3d;
    map.easeTo({ pitch: is3d ? 50 : 0, bearing: is3d ? -12 : 0, duration: 1000 });
  }, [is3d, ready]);

  const tipProvince = tip ? byId.current.get(tip.id) : null;

  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" role="application" aria-label="Bản đồ ẩm thực Việt Nam — dùng danh sách tỉnh để điều hướng bằng bàn phím" />
      {!ready && !error && <LoadingState className="absolute inset-0 bg-paper-2" label="Đang tải bản đồ…" />}
      {error && (
        <div className="absolute inset-0 grid place-items-center bg-paper-2 p-6 text-center" role="alert">
          <p className="max-w-sm text-ink-soft">{error}</p>
        </div>
      )}
      <AnimatePresence>
        {tipProvince && tip && (
          <motion.div
            key="tip"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute z-10 hidden rounded-xl bg-ink px-3 py-2 text-paper shadow-lift md:block"
            style={{ left: tip.x + 14, top: tip.y + 14 }}
          >
            <p className="text-sm font-semibold">{tipProvince.name}</p>
            <p className="text-xs text-paper/60">
              {REGION_LABEL[tipProvince.region]} · {dishCount[tipProvince.id] ?? 0} món
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
