import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("kham-pha", "routes/discover.tsx"),
  route("mon/:slug", "routes/food.tsx"),
  route("mien/:slug", "routes/region.tsx"),
  route("ban-do", "routes/map.tsx"),
  route("tinh/:slug", "routes/province.tsx"),
  route("gan-toi", "routes/nearby.tsx"),
  route("vong-quay", "routes/roulette.tsx"),
  route("nhau", "routes/nhau.tsx"),
  route("hanh-trinh", "routes/journey.tsx"),
  route("yeu-thich", "routes/favorites.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
