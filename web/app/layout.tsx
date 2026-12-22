import type { Metadata, Viewport } from "next";
import { STAGE_BOOT } from "@/components/landing/boot";
import "./globals.css";
import { mono, sans } from "./fonts";
import { Providers } from "@/components/Providers";
import { HOME_DESCRIPTION, HOME_TITLE, KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: "%s · Parity" },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  category: "technology",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { type: "website", url: "/", siteName: SITE_NAME, locale: "en_US", title: HOME_TITLE, description: HOME_DESCRIPTION },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESCRIPTION },
  formatDetection: { telephone: false, email: false, address: false },
};
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#edf1f0" }, { media: "(prefers-color-scheme: dark)", color: "#0c1c20" }],
};

// Sets the resolved theme before first paint: the saved choice, else the system's, and follows the system while nothing is saved.
const themeScript = `(function(){var d=document.documentElement,q=matchMedia('(prefers-color-scheme: dark)');function s(){var t=null;try{t=localStorage.getItem('ma-theme')}catch(e){}d.setAttribute('data-theme',t==='light'||t==='dark'?t:q.matches?'dark':'light')}s();q.addEventListener('change',s)})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + STAGE_BOOT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
