import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { JOURNEY } from "@/lib/site";
import { ViaductScene } from "./Viaduct";

/**
 * The migration as a viaduct: five steps, five arches. A finished step is a bay of the new span. `first` replaces the
 * status under step 1 where the page knows more than "in this app"; `children` stand in the sky above.
 */
export function MigrationJourney({ done = 0, first, children, className }: { done?: number; first?: string; children?: ReactNode; className?: string }) {
  return (
    <section aria-label="The migration journey" className={className}>
      <ViaductScene states={JOURNEY.map((_, i) => (i < done ? "new" : "old"))}
        bay={(i) => {
          const s = JOURNEY[i]!, ok = i < done;
          return (
            <div className="px-1 pb-4 pt-3 text-center sm:pb-6 sm:pt-4">
              <p className="text-[clamp(.72rem,.5rem+.8vw,1.15rem)] font-semibold leading-tight [font-stretch:92%] sm:[font-stretch:108%]"><span className="sr-only">Step {i + 1}: </span>{s.t}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium leading-tight [font-stretch:84%] sm:text-sm sm:[font-stretch:100%]">
                {ok && <Check size={14} strokeWidth={2.8} className="hidden sm:block" aria-hidden />}{i === 0 && first ? first : ok ? "Done" : s.where === "app" ? "In this app" : "CLI beta"}
              </p>
            </div>
          );
        }}>
        {children ?? <div className="h-8 sm:h-12" />}
      </ViaductScene>
    </section>
  );
}
