import { useCallback } from "react";
import { toast } from "~/shared/components/toast";

/** Web Share API when available, clipboard otherwise. Reports the real outcome. */
export function useShare() {
  return useCallback(async (data: { title: string; text?: string; url: string }) => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // user closed the sheet
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      toast({ tone: "success", title: "Đã sao chép liên kết", body: data.title });
    } catch {
      toast({ tone: "error", title: "Không chia sẻ được", body: "Trình duyệt chặn quyền truy cập bộ nhớ tạm." });
    }
  }, []);
}
