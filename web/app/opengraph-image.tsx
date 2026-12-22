import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const dynamic = "force-static";   // generated once at build (also required by the static Pages export)

export const alt = "Parity: migrate legacy apps, upgrade or replatform, and prove parity with the old app";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The finished span, with the headline in the sky. The frame comes from the landing page's scene. */
export default async function Image() {
  const bay = await readFile(join(process.cwd(), "components/landing/span/stills/share.jpg"), "base64");
  // Only the letters of these two lines, at the title's weight and width (Mona Sans, SIL Open Font License). New words need a new subset.
  const mona = await readFile(join(process.cwd(), "components/landing/span/mona-sans-og.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#10262b", fontFamily: "Mona" }}>
        <img src={`data:image/jpeg;base64,${bay}`} width={1200} height={630} alt="" style={{ position: "absolute", inset: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", padding: "48px 60px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 600 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}><div style={{ width: 36, height: 10, borderRadius: 2, background: "#7f8e8c" }} /><div style={{ width: 36, height: 10, borderRadius: 2, background: "#ff5a2a" }} /></div>
            Parity
          </div>
          <div style={{ display: "flex", fontSize: 64, letterSpacing: -2.2, marginTop: 26, lineHeight: 1 }}>Migrate legacy apps. Prove parity.</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Mona", data: mona, weight: 600, style: "normal" }] },
  );
}
