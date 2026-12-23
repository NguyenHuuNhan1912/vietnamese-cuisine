import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Photo } from "~/types";
import { useHydrated } from "~/shared/hooks/use-client";
import { EASE } from "~/shared/motion/tokens";
import { PhotoCredit, photoUrl } from "./food-image";

export function Lightbox({
  photos,
  index,
  onClose,
  onIndex,
}: {
  photos: Photo[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const hydrated = useHydrated();
  const open = index !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex(((index ?? 0) + 1) % photos.length);
      if (e.key === "ArrowLeft") onIndex(((index ?? 0) - 1 + photos.length) % photos.length);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, index, photos.length, onClose, onIndex]);

  if (!hydrated) return null;
  const photo = index !== null ? photos[index] : null;

  return createPortal(
    <AnimatePresence>
      {photo && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh"
          className="fixed-tone fixed inset-0 z-[75] flex flex-col bg-lacquer/95 backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex items-center justify-between p-4 text-paper">
            <span className="text-sm tabular-nums text-paper/60">
              {(index ?? 0) + 1} / {photos.length}
            </span>
            <button type="button" autoFocus onClick={onClose} aria-label="Đóng" className="grid size-11 place-items-center rounded-full bg-paper/10 hover:bg-paper/20">
              <X size={20} />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4" onClick={onClose}>
            <AnimatePresence mode="wait">
              <motion.img
                key={photo.file}
                src={photoUrl(photo, 1920)}
                alt={photo.alt}
                className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-lift"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.4, ease: EASE.outExpo }}
                onClick={(e) => e.stopPropagation()}
              />
            </AnimatePresence>
            {photos.length > 1 && (
              <>
                <button type="button" aria-label="Ảnh trước" onClick={(e) => { e.stopPropagation(); onIndex(((index ?? 0) - 1 + photos.length) % photos.length); }} className="absolute left-4 grid size-12 place-items-center rounded-full bg-paper/10 text-paper hover:bg-paper/25">
                  <ChevronLeft />
                </button>
                <button type="button" aria-label="Ảnh sau" onClick={(e) => { e.stopPropagation(); onIndex(((index ?? 0) + 1) % photos.length); }} className="absolute right-4 grid size-12 place-items-center rounded-full bg-paper/10 text-paper hover:bg-paper/25">
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          <p className="p-4 text-center text-xs text-paper/60">
            <PhotoCredit photo={photo} />
          </p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
