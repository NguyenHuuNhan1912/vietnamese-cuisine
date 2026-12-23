import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import { useEffect, useRef, useState } from "react";
import type { Place, PlaceCategory } from "~/types";
import { LoadingState } from "~/shared/components/ui";
import type { LngLat } from "~/shared/utils/geo";
import { STREET_ATTRIBUTION, STREET_STYLE_URL, loadMapLibre } from "~/features/map/maplibre";

const CAT_COLOR: Record<PlaceCategory, string> = {
  "nha-hang": "#5f8b2e",
  "binh-dan": "#d99a12",
  "duong-pho": "#2f7565",
  "ca-phe": "#57412f",
  "an-vat": "#d98f6a",
};

function circle([lng, lat]: LngLat, radiusM: number, steps = 72): [number, number][] {
  const out: [number, number][] = [];
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return out;
}

function toGeoJSON(places: Place[]): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: places.map((p) => ({
      type: "Feature",
      id: p.id,
      properties: { id: p.id, name: p.name, color: CAT_COLOR[p.categories[0]] },
      geometry: { type: "Point", coordinates: [p.longitude, p.latitude] },
    })),
  };
}

export function NearbyMap({
  center,
  radius,
  places,
  selectedId,
  onSelect,
  userLocated,
}: {
  center: LngLat;
  radius: number;
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLocated: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const prevSelected = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    let map: MlMap | null = null;
    loadMapLibre()
      .then((ml) => {
        if (!alive || !el.current) return;
        map = new ml.Map({
          container: el.current,
          style: STREET_STYLE_URL,
          center,
          zoom: 14,
          attributionControl: false,
        });
        mapRef.current = map;
        map.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-right");
        map.addControl(new ml.AttributionControl({ compact: true, customAttribution: STREET_ATTRIBUTION }), "bottom-left");
        const dot = document.createElement("div");
        dot.className = "size-5 rounded-full border-[3px] border-white bg-[#2f6fdf] shadow-[0_0_0_8px_rgba(47,111,223,0.2)]";
        dot.setAttribute("aria-label", userLocated ? "Vị trí của bạn" : "Tâm tìm kiếm");
        markerRef.current = new ml.Marker({ element: dot }).setLngLat(center).addTo(map);

        map.on("load", () => {
          if (!map) return;
          map.addSource("radius", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circle(center, radius)] } } });
          map.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#5f8b2e", "fill-opacity": 0.06 } });
          map.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#5f8b2e", "line-width": 1.5, "line-dasharray": [2, 2] } });
          map.addSource("places", { type: "geojson", data: toGeoJSON([]), promoteId: "id" });
          map.addLayer({
            id: "places",
            type: "circle",
            source: "places",
            paint: {
              "circle-color": ["get", "color"],
              "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], 11, 6.5],
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": ["case", ["boolean", ["feature-state", "selected"], false], 3, 1.5],
              "circle-radius-transition": { duration: 250 },
            },
          });
          map.on("click", "places", (e) => {
            const id = e.features?.[0]?.properties?.id as string | undefined;
            if (id) onSelectRef.current(id);
          });
          map.on("mouseenter", "places", () => map && (map.getCanvas().style.cursor = "pointer"));
          map.on("mouseleave", "places", () => map && (map.getCanvas().style.cursor = ""));
          setReady(true);
        });
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // center / radius changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markerRef.current?.setLngLat(center);
    (map.getSource("radius") as GeoJSONSource | undefined)?.setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circle(center, radius)] } });
    const c = circle(center, radius, 4);
    const lngs = c.map((p) => p[0]);
    const lats = c.map((p) => p[1]);
    map.fitBounds([Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)], { padding: 40, duration: 900 });
  }, [center, radius, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("places") as GeoJSONSource | undefined)?.setData(toGeoJSON(places));
  }, [places, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (prevSelected.current) map.setFeatureState({ source: "places", id: prevSelected.current }, { selected: false });
    prevSelected.current = selectedId;
    if (!selectedId) return;
    map.setFeatureState({ source: "places", id: selectedId }, { selected: true });
    const p = places.find((x) => x.id === selectedId);
    if (p) map.easeTo({ center: [p.longitude, p.latitude], zoom: Math.max(map.getZoom(), 15), duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-paper-2">
      <div ref={el} className="h-full w-full" />
      {!ready && !error && <LoadingState className="absolute inset-0" label="Đang tải bản đồ…" />}
      {error && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-ink-soft">Không tải được bản đồ nền. Danh sách địa điểm vẫn hiển thị bên cạnh.</p>}
    </div>
  );
}

export { CAT_COLOR };
