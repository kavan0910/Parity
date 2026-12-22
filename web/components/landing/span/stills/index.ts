/* Frames of the scene itself by day and (…-dark) by night, for first paint, reduced motion, browsers without WebGL, the auth pages and the share image.
   Imported as modules so their addresses respect the base path. Captured as described in components/landing/README.md. */
import fog from "./fog.webp"; import fogTall from "./fog-tall.webp";
import understand from "./understand.webp"; import understandTall from "./understand-tall.webp";
import approve from "./approve.webp"; import approveTall from "./approve-tall.webp";
import migrate from "./migrate.webp"; import migrateTall from "./migrate-tall.webp";
import prove from "./prove.webp"; import proveTall from "./prove-tall.webp";
import cutover from "./cutover.webp"; import cutoverTall from "./cutover-tall.webp";
import night from "./night.webp"; import nightTall from "./night-tall.webp";
import fogDark from "./fog-dark.webp"; import fogDarkTall from "./fog-dark-tall.webp";
import understandDark from "./understand-dark.webp"; import understandDarkTall from "./understand-dark-tall.webp";
import approveDark from "./approve-dark.webp"; import approveDarkTall from "./approve-dark-tall.webp";
import migrateDark from "./migrate-dark.webp"; import migrateDarkTall from "./migrate-dark-tall.webp";
import proveDark from "./prove-dark.webp"; import proveDarkTall from "./prove-dark-tall.webp";
import cutoverDark from "./cutover-dark.webp"; import cutoverDarkTall from "./cutover-dark-tall.webp";

export const still = { fog, understand, approve, migrate, prove, cutover, night, fogDark, understandDark, approveDark, migrateDark, proveDark, cutoverDark };
export const stillTall: typeof still = { fog: fogTall, understand: understandTall, approve: approveTall, migrate: migrateTall, prove: proveTall, cutover: cutoverTall, night: nightTall, fogDark: fogDarkTall, understandDark: understandDarkTall, approveDark: approveDarkTall, migrateDark: migrateDarkTall, proveDark: proveDarkTall, cutoverDark: cutoverDarkTall };
