import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: false,
  swMinify: true,
  disable: process.env.NODE_ENV === "development",
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      {
        // Match documents only: App Router RSC responses must not share this cache.
        urlPattern: ({ url, request, sameOrigin }) =>
          sameOrigin && url.pathname === "/" && request.mode === "navigate",
        handler: "NetworkFirst",
        options: {
          cacheName: "dashboard-page",
          networkTimeoutSeconds: 3,
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 10, maxAgeSeconds: 7 * 24 * 60 * 60 },
        },
      },
      {
        urlPattern: /^https:\/\/fonts\.(?:gstatic|googleapis)\.com\/.*/i,
        handler: "CacheFirst",
        options: {
          cacheName: "google-fonts",
          expiration: {
            maxEntries: 4,
            maxAgeSeconds: 365 * 24 * 60 * 60, // 365 days
          },
        },
      },
      {
        urlPattern: ({ url, request, sameOrigin }) =>
          sameOrigin &&
          (url.pathname === "/pos" || url.pathname === "/sales/offline") &&
          request.mode === "navigate",
        handler: "NetworkFirst",
        options: {
          cacheName: "pos-page",
          networkTimeoutSeconds: 3,
          cacheableResponse: { statuses: [200] },
          expiration: {
            maxEntries: 20,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours
          },
        },
      },
      {
        urlPattern: /\/api\/auth\/session.*/i,
        handler: "NetworkFirst",
        options: {
          cacheName: "auth-session",
          expiration: {
            maxEntries: 1,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours
          },
        },
      },
      {
        urlPattern:
          /\/api\/v1\/(?:products|customers|distributors|users|branches|promotions|settings).*/i,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "api-data",
          expiration: {
            maxEntries: 150,
            maxAgeSeconds: 24 * 60 * 60, // 24 hours
          },
        },
      },
      {
        urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "static-font-assets",
        },
      },
      {
        urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "static-image-assets",
        },
      },
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "date-fns",
      "date-fns-tz",
      "@radix-ui/react-icons",
      "@tanstack/react-table",
      "embla-carousel-react",
    ],
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "app.codesk.lk",
      },
      {
        protocol: "https",
        hostname: "api-pos.inzeedo.lk",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
    ],
  },
};

export default withPWA(nextConfig);
