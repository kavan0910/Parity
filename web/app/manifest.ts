import type { MetadataRoute } from "next";

export const dynamic = "force-static";   // generated once at build (also required by the static Pages export)

export default function manifest(): MetadataRoute.Manifest {
  // relative addresses resolve against the manifest itself, so they hold under a base path too
  return {
    name: "Parity",
    short_name: "Parity",
    description: "Migrate a legacy app to the newest version or a different stack, and prove the new one behaves like the old one.",
    start_url: ".",
    display: "standalone",
    background_color: "#edf1f0",
    theme_color: "#edf1f0",
    icons: [{ src: "./icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
