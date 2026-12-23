import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useNavigation,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { Footer } from "~/features/layout/footer";
import { Header } from "~/features/layout/header";
import { MobileTabs } from "~/features/layout/mobile-tabs";
import { VietnamFlag } from "~/shared/components/brand";
import { Toaster } from "~/shared/components/toast";
import { ButtonLink } from "~/shared/components/ui";
import { EASE } from "~/shared/motion/tokens";
import { THEME_BOOT_SCRIPT, THEME_COLOR } from "~/shared/theme";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "preconnect", href: "https://upload.wikimedia.org", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,300..800,0..100,0..1;1,9..144,300..800,0..100,0..1&display=swap&subset=vietnamese",
  },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={THEME_COLOR.light} />
        {/* sets the theme class before first paint, so dark mode never flashes light */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** Branded splash rendered into index.html at build time while the SPA boots. */
export function HydrateFallback() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <div className="flex flex-col items-center gap-5">
        <VietnamFlag className="w-16 animate-pulse" />
        <p className="display text-3xl">
          Ẩm thực <span className="display-italic text-matcha-500">Việt Nam</span>
        </p>
        <p className="text-sm text-ink-mute">Đang dọn mâm…</p>
      </div>
    </div>
  );
}

function NavigationProgress() {
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  return (
    <AnimatePresence>
      {busy && (
        <motion.div
          key="progress"
          className="fixed inset-x-0 top-0 z-[90] h-[3px] origin-left bg-gradient-to-r from-matcha-500 via-turmeric-400 to-matcha-500"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 0.85, transition: { duration: 2.5, ease: EASE.outExpo } }}
          exit={{ scaleX: 1, opacity: 0, transition: { duration: 0.3 } }}
        />
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const location = useLocation();
  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden className="page-backdrop" />
      <NavigationProgress />
      <Header />
      <motion.main
        id="main"
        key={location.pathname}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE.outExpo }}
        className="min-h-dvh"
      >
        <Outlet />
      </motion.main>
      <Footer />
      <MobileTabs />
      <Toaster />
    </MotionConfig>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Có gì đó chưa ổn";
  let details = "Đã xảy ra lỗi không mong muốn. Bạn thử tải lại trang nhé.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      title = "Món này chưa có trên thực đơn";
      details = "Trang bạn tìm không tồn tại hoặc đã được dời đi nơi khác.";
    } else {
      details = error.statusText || details;
    }
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-6 text-center">
      <VietnamFlag className="w-14" />
      <h1 className="display mt-8 text-5xl md:text-7xl">{title}</h1>
      <p className="mt-5 text-lg text-ink-soft">{details}</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink to="/" tone="ink">Về trang chủ</ButtonLink>
        <ButtonLink to="/kham-pha" tone="outline">Khám phá món ăn</ButtonLink>
      </div>
      {stack && (
        <pre className="mt-10 w-full overflow-x-auto rounded-2xl bg-paper-2 p-4 text-left text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
