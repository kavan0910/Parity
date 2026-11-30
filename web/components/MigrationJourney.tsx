const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** The product in one picture: a legacy app goes in, a migrated app plus proof comes out. */
export const TARGETS = [
  "Java 8 → Java 21",
  "Spring Boot 2 → 3",
  "Django 3 → 5",
  "Express → Fastify",
  "JavaScript → Go",
] as const;

export const STEPS = [
  { n: "01", t: "Understand", d: "Read the legacy app. Every claim cites a file and a line.", where: "app" },
  { n: "02", t: "Approve", d: "You sign off the map and decide, per quirk, to keep or fix it.", where: "cli" },
  { n: "03", t: "Migrate", d: "Generate the new app slice by slice, in a sandbox.", where: "cli" },
  { n: "04", t: "Prove", d: "Compare it with the running legacy app, case by case.", where: "cli" },
  { n: "05", t: "Cut over", d: "Move traffic slice by slice, with a plan you approve.", where: "cli" },
] as const;

/** Five steps in a row, joined by a hairline. Only the status is stated; the goal sentence lives in the page copy. */
export function MigrationJourney({ done = 0, compact = false, className, level = 2 }: { done?: number; compact?: boolean; className?: string; level?: 2 | 3 }) {
  const S = (level === 2 ? "h3" : "h4") as "h3" | "h4";
  return (
    <section aria-label="The migration journey" className={cx(className)}>
      <ol className="-mx-4 flex gap-6 overflow-x-auto border-t border-line-strong px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-0 sm:overflow-visible sm:px-0">
        {STEPS.map((s, i) => {
          const isDone = i < done;
          const status = isDone ? "Done" : s.where === "app" ? "In this app" : "CLI beta";
          return (
            <li key={s.n} className="relative min-w-[8rem] shrink-0 py-4 sm:min-w-0 sm:pr-4">
              <span className={cx("absolute inset-x-0 -top-px h-px", isDone || s.where === "app" ? "bg-accent" : "bg-transparent")} aria-hidden="true" />
              <div className="flex items-baseline gap-2 text-sm text-muted"><span className="tnum">{s.n}</span><span className={cx(isDone ? "text-ok" : s.where === "app" ? "text-accent" : "")}>{status}</span></div>
              <S className="mt-1.5 text-lg font-medium">{s.t}</S>
              {!compact && <p className="mt-1 text-sm text-muted">{s.d}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
