import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Brand";
import { Aurora } from "@/components/Aurora";
import "./landing.css";
import { ConfidenceMeter, LinkButton, TypeGlyph } from "@/components/ui";
import { STEPS, TARGETS } from "@/components/MigrationJourney";
import { ScrollStory } from "@/components/ScrollStory";
import { StoryPanel } from "@/components/StoryPanels";
import { Spotlight } from "@/components/Spotlight";
import { Reveal3D } from "@/components/Reveal3D";
import { Tilt3D } from "@/components/Tilt3D";
import { CountUp } from "@/components/CountUp";
import { ScrollProgress } from "@/components/ScrollProgress";
import { PainViz, SecurityIcon, type IconKind } from "@/components/SectionArt";
import { CONTACT_EMAIL, FAQ, HOME_DESCRIPTION, HOME_TITLE, PATHS, jsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
};

const CODE = [
  [16, "def cancel(registration):"],
  [17, "    workshop = registration.workshop"],
  [18, "    if not registration.waitlisted:"],
  [19, "        nxt = workshop.registrations.filter(waitlisted=True).first()"],
  [20, "        if nxt:"],
  [21, "            nxt.waitlisted = False"],
  [22, "            nxt.save()"],
] as const;

const PAINS = [
  ["Nobody knows what the old app really does", "Parity maps it first. Every business rule it finds cites a file and a line, and is checked against your own docs.", "map"],
  ["A rewrite changes behaviour and nobody notices", "The same recorded cases run against the old and the new app, and every difference is listed before you cut over.", "diff"],
  ["A big-bang cut-over is a gamble", "Move one approved slice at a time, with a router and a rollback for every step.", "slices"],
  ["The bill is unknown until the project is over", "Each run is estimated first and capped with a hard budget that stops it gracefully.", "budget"],
] as const;

const SECURITY: readonly (readonly [string, string, IconKind])[] = [
  ["Your repository is never touched", "Source is copied into a project. The migrated app is written to its own folder.", "repo"],
  ["Analysis never runs your code", "The model reads a path-jailed, read-only copy. It has no shell and no network tool.", "noexec"],
  ["Generated code runs only in a sandbox", "Locked-down Docker containers: tests with no network, builds only through the mirror you allow.", "sandbox"],
  ["Secrets are redacted at ingest", "Credential files are withheld and secret patterns removed before anything reaches a model.", "lock"],
  ["You approve every gate", "The map, each slice and the cut-over need a person's sign-off, and an approval goes stale if the evidence changes.", "approve"],
  ["Spend is capped", "A hard budget stops a run gracefully, and re-running unchanged code makes no model calls.", "gauge"],
];

const WHO = [
  ["Platform and engineering leads", "Your Java 8, Django 3 or aging Node service is a risk, and a rewrite you cannot verify is a bigger one."],
  ["Agencies and consultancies", "Deliver modernisation projects with a defensible, case-by-case record of what changed and what did not."],
  ["Teams who inherited an app", "Nobody who wrote it is left. Get a cited map of what it does before anyone touches it."],
] as const;

const RESULTS: readonly { to: number; pre?: string; post?: string; dec?: number; text: string }[] = [
  { to: 24, post: " / 24", text: "recorded cases matched between the old and the new Express app in the sandbox trial; a deliberately changed status code was caught." },
  { to: 90, text: "fuzz variants compared between old and new in that trial, with no difference on identical code." },
  { to: 100, post: "%", text: "of cited evidence is checked against a real file and line range before it can steer the migration." },
  { to: 0.077, pre: "$", dec: 3, text: "to map Spring PetClinic (4,297 lines) in 51 seconds, with a hard budget that stops a run gracefully." },
  { to: 5, text: "migration paths covered: Java 8 to 21, Spring Boot 2 to 3, Django 3 to 5, Express to Fastify, JavaScript to Go." },
  { to: 0, text: "changes to your repository. Your source is copied; the new app is written to its own folder." },
];

const COMPARE = [
  ["Do we know what the app does?", "Reverse-engineered from memory and stale docs.", "A map where every claim cites a file and line, checked against your own docs."],
  ["Did anything change in behaviour?", "Found by users, after release.", "Every difference between old and new listed, case by case, before cut-over."],
  ["Can we move gradually?", "Often a big-bang switch.", "Slice by slice, with a router and a rollback per step."],
  ["What will it cost?", "Unknown until it is over.", "Estimated before each run, capped with a hard budget."],
  ["Who decides?", "Whoever merges last.", "You approve the map, every slice and the cut-over."],
] as const;

const VERS: Record<string, readonly (readonly [string, string])[]> = {
  "java-spring": [["Java 8", "Java 21"], ["Spring Boot 2", "Spring Boot 3"]],
  django: [["Django 3", "Django 5"], ["Python 3.8", "Python 3.12"]],
  "express-fastify": [["Express", "Fastify"]],
  "js-go": [["JavaScript", "Go"]],
};

const NAV = [["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Stacks"], ["#results", "Results"], ["#security", "Security"], ["#faq", "FAQ"]] as const;

const RUN = [
  ["record the old app, twice", "100%", "24 cases"],
  ["replay on the new app", "100%", "24 cases"],
  ["compare every answer", "100%", "24 / 24"],
  ["fuzz variants", "92%", "90 \u00b7 0 diff"],
] as const;

const FUZZ = Array.from({ length: 90 }, (_, n) => 34 + ((n * 37) % 58));

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="pill mb-4"><i aria-hidden="true" />{children}</p>;
}

export default function Landing() {
  return (
    <div className="lp">
      <Aurora />
      <div className="lp-veil" aria-hidden="true" />
      <div className="lp-body">
      <ScrollProgress />
      <Spotlight />
      {jsonLd().map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
      ))}
      <header className="lp-nav">
        <div className="glass">
          <Logo />
          <nav aria-label="Primary" className="flex items-center gap-0.5">
            {NAV.map(([h, l]) => (
              <a key={h} href={h} className="link hidden lg:block">{l}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="pill xlonly"><i aria-hidden="true" />beta · 3 reference apps</span>
            <Link href="/login" className="link lp-nav-login rounded-full px-3 py-2 text-sm text-muted hover:text-ink">Log in</Link>
            <Link href="/signup" className="lp-btn lime px-4 py-2.5 text-sm">Get early access</Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="relative">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 pb-24 pt-32 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-44">
            <div>
              <p className="pill rise mb-6"><i aria-hidden="true" />legacy application migration · early access</p>
              <h1 className="display rise rise-1 text-[3rem] sm:text-6xl lg:text-[4.6rem]">
                {["Migrate", "legacy", "apps."].map((w, i) => (
                  <span key={w}><span className="w" style={{ "--i": i } as React.CSSProperties}>{w}</span>{" "}</span>
                ))}
                <em className="grad">
                  {["Prove", "parity."].map((w, i) => (
                    <span key={w}><span className="w" style={{ "--i": i + 3 } as React.CSSProperties}>{w}</span>{i === 0 ? " " : ""}</span>
                  ))}
                </em>
              </h1>
              <p className="rise rise-2 mt-6 max-w-xl text-lg text-muted">
                Upgrade to the latest version or move to a new stack, one slice at a time. Parity records how your running app behaves and shows, case by case, that the new one answers the same way.
              </p>
              <div className="rise rise-3 mt-9 flex flex-wrap gap-3">
                <Link href="/signup" className="lp-btn lime min-h-12 px-7 text-base">Get early access <span aria-hidden="true">{"→"}</span></Link>
                <a href="#how" className="lp-btn ghost min-h-12 px-6 text-base">See how it works</a>
              </div>
              <p className="rise rise-4 mt-4 font-mono text-xs text-muted">free during early access · no card</p>
              <ul className="rise rise-4 mt-8 space-y-1.5 text-sm text-muted" aria-label="Guarantees">
                {["Your repository is never modified", "Analysis never executes your code", "You approve the map, every slice and the cut-over"].map((t) => (
                  <li key={t} className="flex items-center gap-2"><span className="text-accent" aria-hidden="true">{"✓"}</span>{t}</li>
                ))}
              </ul>
            </div>

            <figure className="rise rise-2" aria-label="An illustrative migration run: the old app's recorded answers are replayed on the new app and compared">
              <Tilt3D max={5}>
                <div className="runcard glass">
                  <div className="rc-head"><span>slice run · orders-service</span><span className="live">comparing</span></div>
                  <div className="mt-4 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                    <div className="rounded-xl border border-line bg-surface p-3">
                      <p className="font-mono text-[11px] text-muted">legacy app</p>
                      <p className="mt-0.5 text-sm font-semibold">orders-service</p>
                      <p className="font-mono text-xs text-muted">Java 8 · Spring Boot 2</p>
                    </div>
                    <span className="mx-auto font-mono text-lg text-accent" aria-hidden="true">{"→"}</span>
                    <div className="rounded-xl border border-accent/60 bg-accent-soft p-3" style={{ transform: "translateZ(30px)" }}>
                      <p className="font-mono text-[11px] text-accent">new app</p>
                      <p className="mt-0.5 text-sm font-semibold">orders-service</p>
                      <p className="font-mono text-xs text-muted">Java 21 · Spring Boot 3</p>
                    </div>
                  </div>
                  <div className="rc-rows" style={{ transform: "translateZ(16px)" }}>
                    {RUN.map(([t, w, ms], i) => (
                      <div key={t} className="rc-row" style={{ "--i": i } as React.CSSProperties}>
                        <span className="ck" aria-hidden="true">{"✓"}</span>
                        <span className="t">{t}</span>
                        <span className="bar" aria-hidden="true"><i style={{ "--w": w } as React.CSSProperties} /></span>
                        <span className="ms">{ms}</span>
                      </div>
                    ))}
                  </div>
                  <div className="rc-flip"><span>slice ready for cut-over</span><span>you approve</span></div>
                  <div className="rc-foot"><span>illustrative · figures from the Express sandbox trial</span></div>
                </div>
              </Tilt3D>
              <figcaption className="mt-3 pl-1 text-xs text-muted">The old app&apos;s own answers are recorded, never written by the model. A slice moves on only when the new app matches.</figcaption>
            </figure>
          </div>
          <div className="marq pb-14" aria-label="Supported migrations">
            <div className="track" aria-hidden="true">
              {[...TARGETS, ...TARGETS].map((t, i) => <span key={i} className="chip">{t}</span>)}
            </div>
            <ul className="sr-only">{TARGETS.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </section>

        <section id="why" aria-labelledby="why-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <Reveal3D>
            <Eyebrow>Why Parity</Eyebrow>
            <h2 id="why-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Legacy migrations fail <em>quietly.</em> Parity makes every difference visible.</h2>
          </Reveal3D>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {PAINS.map(([p, a, kind], i) => (
              <Reveal3D key={p} delay={i * 0.08}>
                <article className="card3d h-full rounded-2xl border border-line bg-surface p-6">
                  <p className="font-mono text-xs uppercase text-danger">The problem</p>
                  <h3 className="mt-2 text-lg font-semibold">{p}</h3>
                  <p className="mt-3 font-mono text-xs uppercase text-accent">With Parity</p>
                  <p className="mt-1 text-sm text-muted">{a}</p>
                  <PainViz kind={kind} />
                </article>
              </Reveal3D>
            ))}
          </div>
        </section>

        <section id="how" aria-labelledby="how-h" className="band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <Reveal3D>
              <Eyebrow>How it works</Eyebrow>
              <h2 id="how-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Five steps from the app you have to the app <em>you want.</em></h2>
              <p className="mt-4 max-w-2xl text-muted">You cannot migrate safely what you cannot describe, so step 1 maps the legacy app. Everything after it is built on that approved map.</p>
            </Reveal3D>
            <div className="mt-12">
              <ScrollStory
                steps={STEPS}
                stage={([0, 1, 2, 3, 4] as const).map((n) => <StoryPanel key={n} n={n} />)}
                inline={([0, 1, 2, 3, 4] as const).map((n) => <StoryPanel key={n} n={n} />)}
              />
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Reveal3D>
                <div className="card3d h-full rounded-2xl border border-line bg-surface p-6">
                  <p className="eyebrow mb-2">Why the map comes first</p>
                  <p className="text-sm text-muted">The plan, the test cases and the review of every generated slice point back to items in this map. Each item cites a file and a line, so a claim that cannot be checked is dropped before it can steer the migration.</p>
                </div>
              </Reveal3D>
              <Reveal3D delay={0.08}>
                <div className="card3d h-full rounded-2xl border border-line bg-surface p-6">
                  <p className="eyebrow mb-2">Why recorded behaviour decides</p>
                  <p className="text-sm text-muted">The old app is the oracle. Test inputs are run against it twice, noise is masked, and its answers become the expected result. Where you decided to fix a bug instead of keeping it, you approve the corrected expectation.</p>
                </div>
              </Reveal3D>
            </div>
          </div>
        </section>

        <section id="stacks" aria-labelledby="stacks-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <Reveal3D>
            <Eyebrow>Supported stacks</Eyebrow>
            <h2 id="stacks-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Upgrade to the latest version, or move to a <em>different stack.</em></h2>
            <p className="mt-4 max-w-2xl text-muted">Deterministic tools do the mechanical rewrite first, so the AI model is left only with the parts that need judgement, and every result is compared with the running app.</p>
          </Reveal3D>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {PATHS.map((p, i) => (
              <Reveal3D key={p.id} delay={i * 0.08}>
                <article id={p.id} className="card3d h-full rounded-2xl border border-line-strong bg-surface p-6">
                  <h3 className="display text-2xl">{p.name}</h3>
                  <p className="mt-2 text-sm text-muted">{p.text}</p>
                  <div className="ver" aria-hidden="true">
                    {(VERS[p.id] ?? []).map(([a, b], n) => (
                      <p key={a} className="line" style={{ "--p": n } as React.CSSProperties}><span className="old">{a}</span><span className="arrow">{"→"}</span><span className="new">{b}</span></p>
                    ))}
                  </div>
                </article>
              </Reveal3D>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">Need a different stack? {CONTACT_EMAIL ? <>Tell us at <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "Tell us when you create your workspace."} Other moves are not covered yet.</p>
        </section>

        <section id="results" aria-labelledby="results-h" className="band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <Reveal3D>
              <Eyebrow>Results</Eyebrow>
              <h2 id="results-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Less guesswork, no silent regressions, and a bill <em>you control.</em></h2>
              <p className="mt-4 max-w-2xl text-muted">Migrations fail quietly: behaviour drifts and nobody notices until production. Here is what changes, with the numbers we have actually measured.</p>
            </Reveal3D>
            <div className="bento mt-10">
              <Reveal3D className="s3">
                <div className="card3d glass h-full rounded-3xl p-6">
                  <p className="pill"><i aria-hidden="true" />recorded cases</p>
                  <div className="mt-5 flex items-center gap-5">
                    <div className="prog" aria-hidden="true"><svg viewBox="0 0 100 100"><circle className="bg" cx="50" cy="50" r="46" /><circle className="fg" cx="50" cy="50" r="46" /></svg><span className="val">24/24</span></div>
                    <div>
                      <p className="display tnum text-5xl text-accent"><CountUp to={24} post=" / 24" /></p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-muted">{RESULTS[0]?.text}</p>
                  <div className="dotgrid24" aria-hidden="true">{Array.from({ length: 24 }, (_, k) => <i key={k} style={{ "--k": k } as React.CSSProperties} />)}</div>
                </div>
              </Reveal3D>
              <Reveal3D className="s4" delay={0.08}>
                <div className="card3d glass h-full rounded-3xl p-6">
                  <p className="pill"><i aria-hidden="true" />fuzz variants</p>
                  <p className="display tnum mt-4 text-5xl text-accent"><CountUp to={90} /></p>
                  <p className="mt-2 max-w-md text-sm text-muted">{RESULTS[1]?.text}</p>
                  <div className="fuzz" aria-hidden="true">{FUZZ.map((h, k) => <i key={k} style={{ "--h": `${h}%`, "--k": k } as React.CSSProperties} />)}</div>
                </div>
              </Reveal3D>
              <Reveal3D className="s3" delay={0.04}>
                <div className="card3d glass h-full rounded-3xl p-6">
                  <p className="pill"><i aria-hidden="true" />cost to map an app</p>
                  <p className="display tnum mt-4 text-5xl text-accent"><CountUp to={0.077} pre="$" decimals={3} /></p>
                  <p className="mt-2 text-sm text-muted">{RESULTS[3]?.text}</p>
                  <div className="costbar" aria-hidden="true"><i /><s /></div>
                  <p className="mt-2 flex justify-between font-mono text-[11px] text-muted" aria-hidden="true"><span>spent</span><span>hard cap</span></p>
                </div>
              </Reveal3D>
              <Reveal3D className="s3" delay={0.1}>
                <div className="card3d glass h-full rounded-3xl p-6">
                  <p className="pill"><i aria-hidden="true" />cited evidence</p>
                  <div className="mt-4 flex items-center gap-4">
                    <div className="prog" style={{ width: 96, height: 96 }} aria-hidden="true"><svg viewBox="0 0 100 100"><circle className="bg" cx="50" cy="50" r="46" /><circle className="fg" cx="50" cy="50" r="46" /></svg></div>
                    <p className="display tnum text-5xl text-accent"><CountUp to={100} post="%" /></p>
                  </div>
                  <p className="mt-3 text-sm text-muted">{RESULTS[2]?.text}</p>
                </div>
              </Reveal3D>
              <Reveal3D className="s3" delay={0.16}>
                <div className="card3d glass h-full rounded-3xl p-6">
                  <p className="pill"><i aria-hidden="true" />migration paths</p>
                  <p className="display tnum mt-4 text-5xl text-accent"><CountUp to={5} /></p>
                  <p className="mt-2 text-sm text-muted">{RESULTS[4]?.text}</p>
                  <div className="chips" aria-hidden="true">{TARGETS.slice(0, 5).map((t) => <span key={t}>{t}</span>)}</div>
                </div>
              </Reveal3D>
              <Reveal3D delay={0.1}>
                <div className="card3d glass flex flex-wrap items-center gap-x-8 gap-y-2 rounded-3xl p-6">
                  <p className="display tnum text-5xl text-accent"><CountUp to={0} /></p>
                  <p className="max-w-2xl text-sm text-muted">{RESULTS[5]?.text}</p>
                </div>
              </Reveal3D>
            </div>
            <p className="mt-4 max-w-2xl text-xs text-muted">Measured on our reference apps with no AI model in the migration steps. Treat these as a regression guide, not a benchmark. Accuracy on large real repositories is not measured yet.</p>

            <Reveal3D className="mt-14">
              <h3 className="display text-3xl">Rewriting by hand versus migrating with Parity</h3>
              <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-surface">
                <table className="cmp w-full min-w-[640px] text-left text-sm">
                  <caption className="sr-only">Manual legacy rewrite compared with Parity</caption>
                  <thead className="border-b border-line bg-surface-2 font-mono text-[11px] uppercase text-muted"><tr><th scope="col" className="px-4 py-3 font-normal">Question</th><th scope="col" className="px-4 py-3 font-normal">Manual rewrite</th><th scope="col" className="px-4 py-3 font-normal text-accent">Parity</th></tr></thead>
                  <tbody>
                    {COMPARE.map(([q, a, b], i) => (
                      <tr key={q} style={{ "--i": i } as React.CSSProperties} className="border-b border-line last:border-0"><th scope="row" className="px-4 py-3 font-medium">{q}</th><td className="px-4 py-3 text-muted">{a}</td><td className="px-4 py-3">{b}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal3D>
          </div>
        </section>

        <section aria-labelledby="map-h" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal3D>
            <Eyebrow>Step 1, in detail</Eyebrow>
            <h2 id="map-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">A map of what the app does that you can <em>check,</em> not a summary you have to trust.</h2>
          </Reveal3D>
          <div className="mt-12 grid gap-12 lg:grid-cols-2">
            <Reveal3D>
              <figure aria-label="A claim linked to the lines of code that prove it">
                <Tilt3D max={5}>
                  <div className="rounded-2xl border border-line-strong bg-surface p-5 shadow-[var(--shadow)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm font-medium"><TypeGlyph type="business_rule" size={16} />Waitlist promotion</span>
                      <ConfidenceMeter value="medium" />
                    </div>
                    <p className="mt-2 text-sm text-muted">When a non-waitlisted registration is cancelled, the first waitlisted person moves to active.</p>
                    <div className="mt-4 flex items-center gap-2 font-mono text-xs text-accent">
                      <span aria-hidden="true">{"└─"}</span> library/services.py:18-22
                    </div>
                  </div>
                </Tilt3D>
                <div className="quote ml-6 mt-4 overflow-hidden sm:ml-12">
                  <div className="px-4 py-3 font-mono text-[12.5px] leading-6">
                    {CODE.map(([n, line]) => (
                      <div key={n} style={{ "--i": n - 18 } as React.CSSProperties} className={`flex gap-4 ${n >= 18 ? "cite-line bg-accent-soft -mx-4 px-4" : "text-muted"}`}>
                        <span className="w-5 select-none text-right opacity-60">{n}</span>
                        <code className="whitespace-pre">{line}</code>
                      </div>
                    ))}
                  </div>
                </div>
                <figcaption className="mt-3 pl-1 text-xs text-muted">Every business rule the migration must preserve points at real lines.</figcaption>
              </figure>
            </Reveal3D>
            <Reveal3D delay={0.1}>
              <div className="card3d space-y-3 rounded-2xl border border-line-strong bg-surface p-5">
                <p className="eyebrow">Catching a wrong requirement before it is migrated</p>
                <div className="flex items-center justify-between"><strong>Owner search page size</strong><span className="sev rounded bg-danger-soft px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-danger">high</span></div>
                <blockquote style={{ "--i": 0 } as React.CSSProperties} className="qL quote px-4 py-2 text-sm"><span className="eyebrow block">docs/user-guide.md:41</span>Search results for owners are displayed 10 per page.</blockquote>
                <blockquote style={{ "--i": 1 } as React.CSSProperties} className="qR quote px-4 py-2"><span className="eyebrow block">OwnerController.java:122</span><code className="font-mono text-[12.5px]">int pageSize = 5;</code></blockquote>
                <p className="text-sm text-muted">A Verifier that never sees your code compares the map with your own docs. You decide which is right, and the migration then preserves the right behaviour.</p>
              </div>
            </Reveal3D>
          </div>
        </section>

        <section id="security" aria-labelledby="security-h" className="band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <Reveal3D>
              <Eyebrow>Security and control</Eyebrow>
              <h2 id="security-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Built for teams that cannot afford a <em>surprise.</em></h2>
            </Reveal3D>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {SECURITY.map(([t, d, icon], i) => (
                <Reveal3D key={t} delay={(i % 3) * 0.08}>
                  <article className="card3d h-full rounded-2xl border border-line bg-surface p-6">
                    <SecurityIcon kind={icon} i={i} />
                    <h3 className="font-semibold">{t}</h3>
                    <p className="mt-2 text-sm text-muted">{d}</p>
                  </article>
                </Reveal3D>
              ))}
            </div>
            <Reveal3D className="mt-6">
              <div className="rounded-2xl border border-line-strong bg-surface p-6">
                <p className="eyebrow mb-2">What we do not claim</p>
                <p className="text-sm text-muted">Parity is not certified or audited. Excerpts of your code, redacted on a best-effort basis, are sent to the AI model provider during analysis, and there is no zero-retention agreement with a provider yet. No migration step has run with a real AI model so far, so the quality of model-written code is unmeasured. Read the <Link href="/privacy" className="underline">privacy page</Link> for what is stored and how deletion works.</p>
              </div>
            </Reveal3D>
          </div>
        </section>

        <section id="who" aria-labelledby="who-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <Reveal3D>
            <Eyebrow>Who it is for</Eyebrow>
            <h2 id="who-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">For the people who own the app <em>nobody wants to touch.</em></h2>
          </Reveal3D>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {WHO.map(([t, d], i) => (
              <Reveal3D key={t} delay={i * 0.08}>
                <article className="card3d h-full rounded-2xl border border-line bg-surface p-6">
                  <span className="orb" aria-hidden="true" />
                  <h3 className="display text-2xl">{t}</h3>
                  <p className="mt-2 text-sm text-muted">{d}</p>
                </article>
              </Reveal3D>
            ))}
          </div>
        </section>

        <section id="access" aria-labelledby="access-h" className="band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <Reveal3D>
              <Eyebrow>Early access</Eyebrow>
              <h2 id="access-h" className="display max-w-3xl text-4xl sm:text-[3.4rem]">Start in minutes. See your legacy app <em>mapped today.</em></h2>
              <p className="mt-4 max-w-2xl text-muted">Parity is in early access. Billing is not enabled yet, so workspaces run on the internal plan with a hard spending cap. The first step runs here; approval and migration run in the command-line tool.</p>
            </Reveal3D>
            <Reveal3D className="mt-10"><ol className="grid gap-4 md:grid-cols-3">
              {[
                ["1", "Create a workspace", "Sign up and connect your legacy app: a public git URL or an archive."],
                ["2", "Get the map", "See the estimated cost first, then read the cited map and review the findings."],
                ["3", "Approve and migrate", "Continue in the command-line tool: approve, migrate slice by slice, prove, cut over."],
              ].map(([n, t, d], i) => (
                <li key={n} className="astep card3d relative rounded-2xl border border-line bg-surface p-6" style={{ "--i": i } as React.CSSProperties}>
                  <span className="anum font-mono text-sm text-accent">{n}</span>
                  <h3 className="display mt-4 text-2xl">{t}</h3>
                  <p className="mt-2 text-sm text-muted">{d}</p>
                </li>
              ))}
            </ol></Reveal3D>
            <Reveal3D className="mt-8 flex flex-wrap items-center gap-3">
              <LinkButton href="/signup" variant="primary" className="min-h-12 px-8 text-base">Get early access</LinkButton>
              {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-12 items-center rounded-lg border border-line-strong px-6 text-base hover:bg-surface">Talk to us</a>}
            </Reveal3D>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-h" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-20 sm:px-6">
          <Reveal3D>
            <Eyebrow>FAQ</Eyebrow>
            <h2 id="faq-h" className="display text-4xl sm:text-5xl">Questions about migrating a <em>legacy app</em></h2>
          </Reveal3D>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-medium"><h3 className="inline text-base">{f.q}</h3></summary>
                <p className="mt-2 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-4 pb-24 sm:px-6">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-[1fr_1.3fr]">
            <div className="glass relative hidden overflow-hidden rounded-[28px] p-8 md:flex md:flex-col md:justify-between">
              <Logo />
              <span className="chevmark absolute -right-6 top-1/2 -translate-y-1/2" aria-hidden="true">{"»"}</span>
              <p className="relative mt-24 max-w-[16rem] text-lg text-muted">Migrate legacy apps. Prove parity.</p>
            </div>
            <div className="lime-card">
              <div className="relative">
                <p className="pill mb-5"><i aria-hidden="true" />what now</p>
                <h2 className="display text-4xl sm:text-[3.4rem]">Migrate the app you have put off <em className="ital">longest.</em></h2>
                <p className="mt-4 max-w-md text-[#26340a]">Create a workspace, connect your legacy app and get the cited map. Early access is free while billing is not enabled.</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/signup" className="lp-btn btn-dark min-h-12 px-8 text-base">Get early access <span aria-hidden="true">{"→"}</span></Link>
                  <a href="#how" className="lp-btn min-h-12 px-5 text-base text-[#0b1200] underline underline-offset-4">See how it works</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-muted">Migrate legacy apps. Prove parity.</p>
          </div>
          <nav aria-label="Product" className="space-y-2">
            <p className="eyebrow">Product</p>
            {[["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Supported stacks"], ["#results", "Results"]].map(([h, l]) => <a key={h} href={h} className="block text-muted hover:text-ink">{l}</a>)}
          </nav>
          <nav aria-label="Trust" className="space-y-2">
            <p className="eyebrow">Trust</p>
            <a href="#security" className="block text-muted hover:text-ink">Security and control</a>
            <Link href="/privacy" className="block text-muted hover:text-ink">Privacy</Link>
            <Link href="/terms" className="block text-muted hover:text-ink">Terms</Link>
          </nav>
          <nav aria-label="Account" className="space-y-2">
            <p className="eyebrow">Get started</p>
            <Link href="/signup" className="block text-muted hover:text-ink">Get early access</Link>
            <Link href="/login" className="block text-muted hover:text-ink">Log in</Link>
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="block text-muted hover:text-ink">Contact</a>}
          </nav>
        </div>
        <div className="border-t border-line px-4 py-5 text-center text-xs text-muted">Early access. Your source is read in a sandbox, secrets are redacted at ingest, and migration code runs only in locked-down Docker containers.</div>
      </footer>
      </div>
    </div>
  );
}
