import { useCallback, useEffect, useRef, useState } from "react";
import type { LngLat } from "~/shared/utils/geo";

export type GeoStatus = "idle" | "locating" | "ok" | "denied" | "unavailable" | "timeout" | "unsupported";

export interface GeoState {
  status: GeoStatus;
  coords: LngLat | null;
  accuracy: number | null;
}

export const GEO_MESSAGE: Record<Exclude<GeoStatus, "idle" | "locating" | "ok">, string> = {
  denied: "Bạn đã từ chối chia sẻ vị trí. Bạn vẫn có thể chọn tỉnh/thành phố thủ công.",
  unavailable: "Thiết bị không xác định được vị trí lúc này. Hãy thử lại hoặc chọn tỉnh/thành phố thủ công.",
  timeout: "Định vị quá lâu không phản hồi. Hãy thử lại hoặc chọn tỉnh/thành phố thủ công.",
  unsupported: "Trình duyệt không hỗ trợ định vị. Hãy chọn tỉnh/thành phố thủ công.",
};

/** Browser Geolocation, requested only on an explicit user action. */
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: "idle", coords: null, accuracy: null });
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState({ status: "unsupported", coords: null, accuracy: null });
      return;
    }
    setState((s) => ({ ...s, status: "locating" }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!alive.current) return;
        setState({
          status: "ok",
          coords: [pos.coords.longitude, pos.coords.latitude],
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        if (!alive.current) return;
        const status: GeoStatus =
          err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable";
        setState({ status, coords: null, accuracy: null });
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 5 * 60_000 },
    );
  }, []);

  return { ...state, request };
}
