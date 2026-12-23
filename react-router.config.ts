import type { Config } from "@react-router/dev/config";

export default {
  // SPA mode: runtime server rendering is disabled. The root route is still
  // pre-rendered once at build time into build/client/index.html, so route
  // modules must not touch browser-only APIs during their first render.
  ssr: false,
} satisfies Config;
