import { still } from "./landing/span/stills";

/** The finished span as a still, by day or by night with the theme. Decorative.
 *  Lazy, because the 404 page is part of every route and would otherwise preload the picture there. */
export function BayPicture({ className }: { className?: string }) {
  return (
    <div className={`bay-picture ${className ?? ""}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element -- plain images: they are already sized and must work in the static export */}
      <img className="only-day" loading="lazy" src={still.cutover.src} width={still.cutover.width} height={still.cutover.height} alt="" />
      <img className="only-night" loading="lazy" src={still.night.src} width={still.night.width} height={still.night.height} alt="" />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
