import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";   // generated once at build (also required by the static Pages export)

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/projects", "/usage", "/members"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
