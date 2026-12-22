import { Martian_Mono, Mona_Sans } from "next/font/google";

/* One family with a width axis: titles are set wide, like a deck between two piers, and text at its normal width.
   Martian Mono is kept for what was cited or measured: file and line, code, figures in tables.
   Both are downloaded at build time and served from this site. */
export const sans = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona", display: "swap" });
export const mono = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], variable: "--font-martian", display: "swap" });
