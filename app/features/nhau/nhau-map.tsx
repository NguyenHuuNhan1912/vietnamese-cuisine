import type { GeoJSONSource, Map as MlMap } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import { useEffect, useRef, useState } from "react";
import { NHAU_STYLE_BY_ID } from "~/data/nhau";
import { STREET_ATTRIBUTION, loadMapLibre } from "~/features/map/maplibre";
import type { AreaFeature, NhauVenue } from "~/services/places/nhau-provider";
import { LoadingState } from "~/shared/components/ui";
import { useTheme } from "~/shared/theme";
import { geometryBounds } from "~/shared/utils/geo";

const STYLE_URL = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

function venuesGeoJSON(venues: NhauVenue[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: venues.map((v) => ({
      type: "Feature",
      id: v.id,
      properties: { id: v.id, name: v.name, color: NHAU_STYLE_BY_ID[v.styles[0]].color },
      geometry: { type: "Point", coordinates: [v.longitude, v.latitude] },
    })),
  };
}

function areaGeoJSON(area: AreaFeature | null): FeatureCollection {
  return { type: "FeatureCollection", features: area ? [{ ...area, properties: { ...area.properties } }] : [] };
}

export function NhauMap({
  area,
  venues,
  selectedId,
  onSelect,
}: {
  area: AreaFeature | null;
  venues: NhauVenue[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const { resolved: theme } = useTheme();
  const themeRef = useRef(theme);
  const data = useRef({ area, venues, selectedId });
  data.current = { area, venues, selectedId };
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  /** Custom sources/layers — re-added after every basemap (theme) swap. */
  const addOverlays = (map: MlMap) => {
    const dark = themeRef.current === "dark";
    map.addSource("area", { type: "geojson", data: areaGeoJSON(data.current.area) });
    map.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": dark ? "#a3cb7c" : "#5f8b2e", "fill-opacity": dark ? 0.08 : 0.06 } });
    map.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": dark ? "#a3cb7c" : "#5f8b2e", "line-width": 2, "line-dasharray": [2, 1.5] } });
    map.addSource("venues", { type: "geojson", data: venuesGeoJSON(data.current.venues), promoteId: "id" });
    map.addLayer({
      id: "venues",
      type: "circle",
      source: "venues",
      paint: {
        "circle-color": ["get", "color"],
        "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], 11, 6],
        "circle-stroke-color": dark ? "#0f1410" : "#ffffff",
        "circle-stroke-width": ["case", ["boolean", ["feature-state", "selected"], false], 3, 1.5],
        "circle-radius-transition": { duration: 250 },
      },
    });
    const sel = data.current.selectedId;
    if (sel) map.setFeatureState({ source: "venues", id: sel }, { selected: true });
  };

  useEffect(() => {
    let alive = true;
    let map: MlMap | null = null;
    loadMapLibre()
      .then((ml) => {
        if (!alive || !el.current) return;
        map = new ml.Map({
          container: el.current,
          style: STYLE_URL[themeRef.current],
          center: [106.7, 10.78],
          zoom: 12,
          attributionControl: false,
        });
        mapRef.current = map;
        map.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-right");
        map.addControl(new ml.AttributionControl({ compact: true, customAttribution: STREET_ATTRIBUTION }), "bottom-left");
        map.on("style.load", () => map && addOverlays(map));
        map.once("load", () => setReady(true));
        map.on("click", "venues", (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (id) onSelectRef.current(id);
        });
        map.on("mouseenter", "venues", () => map && (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", "venues", () => map && (map.getCanvas().style.cursor = ""));
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // theme → basemap; overlays come back through the style.load handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || themeRef.current === theme) return;
    themeRef.current = theme;
    map.setStyle(STYLE_URL[theme]);
  }, [theme, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("area") as GeoJSONSource | undefined)?.setData(areaGeoJSON(area));
    if (area) map.fitBounds(geometryBounds(area.geometry), { padding: 32, duration: 900 });
  }, [area, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("venues") as GeoJSONSource | undefined)?.setData(venuesGeoJSON(venues));
  }, [venues, ready]);

  const prevSelected = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.getSource("venues")) return;
    if (prevSelected.current) map.setFeatureState({ source: "venues", id: prevSelected.current }, { selected: false });
    prevSelected.current = selectedId;
    if (!selectedId) return;
    map.setFeatureState({ source: "venues", id: selectedId }, { selected: true });
    const v = data.current.venues.find((x) => x.id === selectedId);
    if (v) map.easeTo({ center: [v.longitude, v.latitude], zoom: Math.max(map.getZoom(), 15), duration: 700 });
  }, [selectedId, ready]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-paper-2">
      <div ref={el} className="h-full w-full" />
      {!ready && !error && <LoadingState className="absolute inset-0" label="Đang tải bản đồ…" />}
      {error && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-ink-soft">
          Không tải được bản đồ nền. Danh sách quán vẫn hiển thị bên cạnh.
        </p>
      )}
    </div>
  );
}
