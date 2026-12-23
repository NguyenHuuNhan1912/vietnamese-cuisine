import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { Province, RegionId } from "~/types";
import { ARCHIPELAGOS } from "~/data/provinces";
import { loadProvinceGeoJson, type ProvinceCollection } from "~/shared/utils/geo";
import { cx } from "~/shared/utils/format";

/**
 * Lightweight SVG rendering of the real province boundaries (no map library).
 * Used where a full interactive map would be overkill, e.g. the homepage teaser.
 */
const BOUNDS = { west: 102.0, east: 115.2, south: 8.2, north: 23.6 };
const K = Math.cos((16 * Math.PI) / 180); // equirectangular correction at ~16°N
const SCALE = 60;
const W = (BOUNDS.east - BOUNDS.west) * K * SCALE;
const H = (BOUNDS.north - BOUNDS.south) * SCALE;

const project = ([lng, lat]: [number, number]) =>
  [((lng - BOUNDS.west) * K * SCALE).toFixed(1), ((BOUNDS.north - lat) * SCALE).toFixed(1)] as const;

function ringPath(ring: [number, number][]) {
  return ring.map((pt, i) => `${i ? "L" : "M"}${project(pt).join(",")}`).join("") + "Z";
}

const REGION_FILL: Record<RegionId, string> = {
  bac: "var(--color-herb-300)",
  trung: "var(--color-matcha-300)",
  nam: "var(--color-turmeric-300)",
};

export function SvgVietnamMap({
  provinces,
  className,
  onHover,
  highlight,
  inverted = false,
}: {
  provinces: Province[];
  className?: string;
  onHover?: (p: Province | null) => void;
  highlight?: string | null;
  inverted?: boolean;
}) {
  const [geo, setGeo] = useState<ProvinceCollection | null>(null);
  const [error, setError] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    loadProvinceGeoJson()
      .then((g) => alive && setGeo(g))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const byId = useMemo(() => new Map(provinces.map((p) => [p.id, p])), [provinces]);
  const paths = useMemo(
    () =>
      geo?.features.map((f) => {
        const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
        return { id: f.properties.id, d: polys.map((poly) => poly.map(ringPath).join("")).join("") };
      }) ?? [],
    [geo],
  );

  if (error) {
    return <p className={cx("text-sm", inverted ? "text-paper/60" : "text-ink-mute")}>Không tải được dữ liệu bản đồ.</p>;
  }

  const active = hover ?? highlight ?? null;

  return (
    <svg viewBox={`0 0 ${W.toFixed(0)} ${H.toFixed(0)}`} className={className} role="group" aria-label="Bản đồ 34 tỉnh, thành phố Việt Nam">
      {paths.map((p, i) => {
        const prov = byId.get(p.id);
        if (!prov) return null;
        const on = active === p.id;
        return (
          <motion.path
            key={p.id}
            d={p.d}
            role="link"
            tabIndex={0}
            aria-label={`${prov.name} — xem đặc sản`}
            initial={reduce ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.6, delay: i * 0.025, ease: "easeInOut" }}
            fill={on ? "var(--color-matcha-500)" : REGION_FILL[prov.region]}
            fillOpacity={on ? 1 : 0.6}
            stroke={inverted ? "var(--color-lacquer)" : "var(--color-paper)"}
            strokeWidth={on ? 1.6 : 0.8}
            strokeLinejoin="round"
            className="cursor-pointer outline-none transition-[fill,fill-opacity] duration-300 focus-visible:fill-matcha-500"
            onMouseEnter={() => {
              setHover(p.id);
              onHover?.(prov);
            }}
            onMouseLeave={() => {
              setHover(null);
              onHover?.(null);
            }}
            onFocus={() => onHover?.(prov)}
            onClick={() => navigate(`/tinh/${prov.slug}`)}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/tinh/${prov.slug}`)}
          />
        );
      })}
      {ARCHIPELAGOS.map((a) => {
        const [x, y] = project(a.coordinates);
        return (
          <g key={a.id} transform={`translate(${x},${y})`} aria-label={a.name}>
            {[[-6, -3], [4, -6], [8, 4], [-2, 6], [0, 0]].map(([dx, dy], i) => (
              <circle key={i} cx={dx} cy={dy} r={1.8} fill={inverted ? "var(--color-paper)" : "var(--color-ink-soft)"} opacity={0.75} />
            ))}
            <text
              x={14}
              y={4}
              className={cx("text-[15px] font-medium", inverted ? "fill-paper/70" : "fill-ink-soft")}
            >
              {a.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
