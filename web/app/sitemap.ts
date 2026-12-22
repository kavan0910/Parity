import type { MetadataRoute } from "next";
import { SITE_URL, STATIC_SITE } from "@/lib/site";

export const dynamic = "force-static";   // generated once at build (also required by the static Pages export)

// Public, indexable pages only. The signed-in app is disallowed in robots.ts and marked noindex.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...(STATIC_SITE ? [] : [{ url: `${SITE_URL}/signup`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 }]),
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
