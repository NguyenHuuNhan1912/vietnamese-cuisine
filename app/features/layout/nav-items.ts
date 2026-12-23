import { Beer, Compass, Dices, Heart, Home, Map, MapPin, Route as RouteIcon, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: "/kham-pha", label: "Khám phá", icon: Compass },
  { to: "/ban-do", label: "Bản đồ ẩm thực", icon: Map },
  { to: "/gan-toi", label: "Gần tôi", icon: MapPin },
  { to: "/vong-quay", label: "Vòng quay", icon: Dices },
  { to: "/hanh-trinh", label: "Hành trình", icon: RouteIcon },
  { to: "/nhau", label: "Nhậu gì?", icon: Beer },
];

export const REGION_NAV = [
  { to: "/mien/mien-bac", label: "Miền Bắc", note: "Thanh, tinh và chừng mực" },
  { to: "/mien/mien-trung", label: "Miền Trung", note: "Đậm, cay và giàu cá tính" },
  { to: "/mien/mien-nam", label: "Miền Nam", note: "Phóng khoáng, ngọt và tươi" },
];

export const MOBILE_TABS: NavItem[] = [
  { to: "/", label: "Trang chủ", icon: Home },
  { to: "/kham-pha", label: "Khám phá", icon: Compass },
  { to: "/ban-do", label: "Bản đồ", icon: Map },
  { to: "/vong-quay", label: "Vòng quay", icon: Dices },
  { to: "/yeu-thich", label: "Yêu thích", icon: Heart },
];
