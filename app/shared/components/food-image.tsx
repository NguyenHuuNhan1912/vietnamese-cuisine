import { useEffect, useRef, useState } from "react";
import type { Photo } from "~/types";
import { cx } from "~/shared/utils/format";

/** Smallest served width that covers `w`, or the largest available. */
export const photoUrl = (p: Photo, w: number) => {
  const width = p.widths.find((x) => x >= w) ?? p.widths[p.widths.length - 1];
  return p.src.replace("{w}", String(width));
};

/**
 * Responsive Wikimedia photo with a colour placeholder, lazy loading and a
 * gentle reveal once decoded. The wrapper controls aspect ratio so layout
 * never shifts while the image loads.
 */
export function FoodImage({
  photo,
  sizes,
  className,
  imgClassName,
  priority = false,
  alt,
}: {
  photo: Photo;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  alt?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // Cached images can finish before React attaches onLoad.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [photo.src]);

  const srcSet = photo.widths.map((w) => `${photo.src.replace("{w}", String(w))} ${w}w`).join(", ");
  const fallback = photo.src.replace("{w}", String(photo.widths.find((w) => w >= 960) ?? photo.widths[photo.widths.length - 1]));

  return (
    <div
      className={cx(/\b(absolute|fixed)\b/.test(className ?? "") ? null : "relative", "overflow-hidden", className)}
      style={{ backgroundColor: photo.color }}
    >
      {!loaded && !failed && (
        <div
          aria-hidden
          className="absolute inset-0 animate-shimmer bg-gradient-to-br from-white/25 via-transparent to-black/10"
        />
      )}
      {failed ? (
        <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-white/85">
          Không tải được ảnh
        </div>
      ) : (
        <img
          ref={ref}
          src={fallback}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt ?? photo.alt}
          width={photo.width}
          height={photo.height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cx(
            "absolute inset-0 h-full w-full object-cover transition-[opacity,transform,filter] duration-[900ms] ease-[var(--ease-out-expo)]",
            loaded ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-[1.04] blur-sm",
            imgClassName,
          )}
        />
      )}
    </div>
  );
}

export function PhotoCredit({ photo, className }: { photo: Photo; className?: string }) {
  return (
    <a
      href={photo.sourceUrl}
      target="_blank"
      rel="noreferrer"
      className={cx("hover:underline", className)}
    >
      Ảnh: {photo.artist || "Wikimedia Commons"} · {photo.license || "Wikimedia Commons"}
    </a>
  );
}
