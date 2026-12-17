import { Suspense, useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Scripts,
  createRootRouteWithContext,
  type ErrorComponentProps,
  useRouter,
} from "@tanstack/react-router";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import ScrollToTop from "@/components/ScrollToTop";
import PageTransition from "@/components/PageTransition";
import NotFound from "@/pages/NotFound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { ORGANIZATION_JSON_LD, SITE_NAVIGATION_JSON_LD, WEBSITE_JSON_LD } from "@/lib/siteStructuredData";
import appCss from "../styles.css?url";

const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300;1,9..40,400&display=swap";

// ported from main.tsx: on the published lovable.app address, send real visitors
// to the custom domain before the page paints, so Google's cached lovable.app
// result is replaced by texascemeterybrokers.com. The id-preview-* host is the
// in-editor preview and is never redirected.
const CANONICAL_HOST_REDIRECT =
  '(function(){var h=location.hostname;if(/lovable\\.app$/i.test(h)&&!/^id-preview--/i.test(h)&&h.indexOf("lovableproject.com")<0){location.replace("https://texascemeterybrokers.com"+location.pathname+location.search+location.hash);}})();';

const GTAG_INIT =
  "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'AW-18210545326');";

// OpenAI pixel (ChatGPT referral conversion tracking)
const OPENAI_PIXEL =
  '!function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f)}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");oaiq("init",{pixelId:"QHnaywJ91HT1GtGKD2UTg5"});';

const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

const HOME_TITLE = "Texas Cemetery Brokers | Buy and Sell Cemetery Plots in TX";
const OG_IMAGE = "https://texascemeterybrokers.com/images/og-default.jpg";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Sitewide defaults. Each public route replaces the title, description,
  // canonical address and sharing tags with its own (src/lib/routeHead.ts).
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "theme-color", content: "#4a6741" },
      { name: "format-detection", content: "telephone=yes" },
      { name: "geo.region", content: "US-TX" },
      { name: "geo.placename", content: "Dallas, Texas" },
      { title: HOME_TITLE },
      {
        name: "description",
        content:
          "Texas Cemetery Brokers is a Texas cemetery plot broker, helping families buy and sell grave plots, mausoleum crypts and cremation niches across the state.",
      },
      { name: "author", content: "Texas Cemetery Brokers" },
      { name: "google-site-verification", content: "DEw4KTsUpxhmVAN0ecC16ZWpn8O7PxRyNZt-8wvXBYY" },
      {
        name: "keywords",
        content:
          "Texas cemetery plots, Dallas burial plots, Houston cemetery plots, sell cemetery plot Texas, buy cemetery plot, cemetery resale, mausoleum, niche, crypt, burial plots for sale Texas",
      },
      { name: "robots", content: "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Texas Cemetery Brokers" },
      { property: "og:locale", content: "en_US" },
      { property: "og:url", content: "https://texascemeterybrokers.com/" },
      { property: "og:title", content: HOME_TITLE },
      {
        property: "og:description",
        content:
          "Trusted Texas cemetery plot resale across Dallas, Houston, Austin & San Antonio. Below-market plots; concierge selling service. In partnership with Bayer Cemetery Brokers.",
      },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: HOME_TITLE },
      {
        name: "twitter:description",
        content:
          "Trusted Texas cemetery plot resale across Dallas, Houston, Austin & San Antonio. Below-market plots; concierge selling service.",
      },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", type: "image/png", sizes: "180x180", href: "/favicon.png" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      // Performance: preconnects
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://mceguxfdoikjthsrbmzx.supabase.co" },
      { rel: "dns-prefetch", href: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev" },
      { rel: "stylesheet", href: FONTS_URL },
      { rel: "stylesheet", href: appCss },
    ],
    scripts: [
      { children: CANONICAL_HOST_REDIRECT },
      // Google tag (gtag.js)
      { src: "https://www.googletagmanager.com/gtag/js?id=AW-18210545326", defer: true },
      { children: GTAG_INIT },
      { children: OPENAI_PIXEL },
      // Sitewide structured data. Claims kept narrow & verifiable.
      { type: "application/ld+json", children: jsonLd(ORGANIZATION_JSON_LD) },
      { type: "application/ld+json", children: jsonLd(WEBSITE_JSON_LD) },
      { type: "application/ld+json", children: jsonLd(SITE_NAVIGATION_JSON_LD) },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const RouteFallback = () => (
  <div className="min-h-screen bg-background" aria-busy="true" aria-live="polite" />
);

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // ported from main.tsx: the lovable.app addresses are never indexed.
  useEffect(() => {
    if (!/lovable\.app$/i.test(window.location.hostname)) return;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex,nofollow");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ScrollToTop />
          <Suspense fallback={<RouteFallback />}>
            <PageTransition />
          </Suspense>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl">This page didn't load</h1>
        <p className="mt-3 text-muted-foreground">
          Something went wrong on our side. Please try again, or call us on (214) 230-4740.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
          <Link to="/" className="rounded-md border border-border px-4 py-2 text-sm font-medium">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
