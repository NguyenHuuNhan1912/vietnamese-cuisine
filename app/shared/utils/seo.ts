import type { MetaDescriptor } from "react-router";

export const SITE_NAME = "Ẩm thực Việt Nam";
const DEFAULT_DESCRIPTION =
  "Hôm nay ăn gì? Khám phá ẩm thực Việt Nam từ Bắc vào Nam: gợi ý món theo bữa, bản đồ đặc sản 34 tỉnh thành, vòng quay chọn món và hành trình ẩm thực.";

export function seo({
  title,
  description = DEFAULT_DESCRIPTION,
  image,
  type = "website",
}: {
  title?: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
}): MetaDescriptor[] {
  const full = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} — Hôm nay ăn gì?`;
  const tags: MetaDescriptor[] = [
    { title: full },
    { name: "description", content: description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: full },
    { property: "og:description", content: description },
    { property: "og:type", content: type },
    { property: "og:locale", content: "vi_VN" },
    { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
  ];
  if (image) tags.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
  return tags;
}
