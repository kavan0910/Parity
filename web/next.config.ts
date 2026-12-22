import type { NextConfig } from "next";

// PAGES=1 builds the static showcase for GitHub Pages (scripts/build-pages.sh): the landing and legal pages only,
// exported as files under PAGES_BASE_PATH. Response headers cannot be set there, so they apply to the server build only.
const pages = process.env.PAGES === "1";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(pages
    ? { output: "export", basePath: process.env.PAGES_BASE_PATH || "", trailingSlash: true, images: { unoptimized: true } }
    : {
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "X-Frame-Options", value: "DENY" },
                { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
              ],
            },
          ];
        },
      }),
};

export default config;
