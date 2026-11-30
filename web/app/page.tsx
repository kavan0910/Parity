import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Brand";
import "./landing.css";
import { ConfidenceMeter, TypeGlyph } from "@/components/ui";
import { STEPS } from "@/components/MigrationJourney";
import { ScrollStory } from "@/components/ScrollStory";
import { StoryPanel } from "@/components/StoryPanels";
import { BlueprintReveal } from "@/components/BlueprintReveal";
import { Reveal } from "@/components/Reveal";
import { CONTACT_EMAIL, FAQ, HOME_DESCRIPTION, HOME_TITLE, PATHS, jsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
};

/*
 * Direction: evidential, unhurried, accountable. The world is a side-by-side test record: legacy and new, a verdict
 * per case. Signature: the hero is a blueprint of the legacy code that the pointer peels back to the migrated code. Colour on this page only ever means a verdict (green match, red differs);
 * everything else is a cool graphite ramp with an off-white primary action.
 */

const CODE = [
  [16, "def cancel(registration):"],
  [17, "    workshop = registration.workshop"],
  [18, "    if not registration.waitlisted:"],
  [19, "        nxt = workshop.registrations.filter(waitlisted=True).first()"],
  [20, "        if nxt:"],
  [21, "            nxt.waitlisted = False"],
  [22, "            nxt.save()"],
] as const;

const SECURITY: readonly (readonly [string, string])[] = [
  ["Your repository is never touched", "Source is copied into a project. The migrated app is written to its own folder."],
  ["Analysis never runs your code", "The model reads a path-jailed, read-only copy. It has no shell and no network tool."],
  ["Generated code runs only in a sandbox", "Locked-down Docker containers: tests with no network, builds only through the mirror you allow."],
  ["Secrets are redacted at ingest", "Credential files are withheld and secret patterns removed before anything reaches a model."],
  ["You approve every gate", "The map, each slice and the cut-over need a person's sign-off, and an approval goes stale if the evidence changes."],
  ["Spend is capped", "A hard budget stops a run gracefully, and re-running unchanged code makes no model calls."],
];

const WHO = [
  ["Platform and engineering leads", "Your Java 8, Django 3 or aging Node service is a risk, and a rewrite you cannot verify is a bigger one."],
  ["Agencies and consultancies", "Deliver modernisation projects with a defensible, case-by-case record of what changed and what did not."],
  ["Teams who inherited an app", "Nobody who wrote it is left. Get a cited map of what it does before anyone touches it."],
] as const;

const COMPARE = [
  ["Do we know what the app does?", "Reverse-engineered from memory and stale docs.", "A map where every business rule cites a file and line, checked against your own docs."],
  ["Did anything change in behaviour?", "Found by users, after release.", "The same recorded cases run against the old and the new app, and every difference is listed before cut-over."],
  ["Can we move gradually?", "Often a big-bang switch.", "One approved slice at a time, with a router and a rollback for every step."],
  ["What will it cost?", "Unknown until the project is over.", "Estimated before each run, and capped with a hard budget that stops it gracefully."],
  ["Who decides?", "Whoever merges last.", "You approve the map, every slice and the cut-over."],
] as const;

const VERS: Record<string, readonly (readonly [string, string])[]> = {
  "java-spring": [["Java 8", "Java 21"], ["Spring Boot 2", "Spring Boot 3"]],
  django: [["Django 3", "Django 5"], ["Python 3.8", "Python 3.12"]],
  "express-fastify": [["Express", "Fastify"]],
  "js-go": [["JavaScript", "Go"]],
};

const NAV = [["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Stacks"], ["#results", "Results"], ["#security", "Security"], ["#faq", "FAQ"]] as const;

// Hero proof strip: real figures from the reference runs (detailed in Results)
const HERO_STATS = [
  ["24 / 24", "recorded cases matched after migration"],
  ["$0.077", "to map a 4,297-line Spring app"],
  ["0", "changes made to your repository"],
] as const;

const ACCESS = [
  ["Create a workspace", "Sign up and connect your legacy app: a public git URL or an archive."],
  ["Get the map", "See the estimated cost first, then read the cited map and review the findings."],
  ["Approve and migrate", "Continue in the command-line tool: approve, migrate slice by slice, prove, cut over."],
] as const;

const CASES = Array.from({ length: 24 }, (_, k) => k);
const VARIANTS = Array.from({ length: 90 }, (_, k) => k);
const css = (o: Record<string, string | number>) => o as React.CSSProperties;

export default function Landing() {
  return (
    <div className="lp">
      <Reveal />
      {jsonLd().map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
      ))}
      <header className="lp-nav">
        <div>
          <Logo />
          <nav aria-label="Primary" className="flex items-center gap-1">
            {NAV.map(([h, l]) => (
              <a key={h} href={h} className="link hidden lg:block">{l}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="link lp-nav-login">Log in</Link>
            <Link href="/signup" className="lp-btn primary h-9 px-4 text-sm">Get early access</Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero: blueprint reveal. The legacy code is the drawing; the pointer uncovers the migrated code, same place, same answers. */}
        <BlueprintReveal
          footer={
            <dl className="bp-stats" aria-label="Measured on our reference apps">
              {HERO_STATS.map(([v, k], i) => (
                <div key={k} className="bp-in" style={css({ "--d": `${1.1 + i * 0.14}s` })}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          }
        >
          <h1 id="hero-h" className="display hero-h">
            <span className="hl"><span style={css({ "--d": ".2s" })}>Migrate</span></span>
            <span className="hl"><span style={css({ "--d": ".34s" })}>legacy apps.</span></span>
            <span className="hl"><span style={css({ "--d": ".48s" })}>Prove parity.</span></span>
          </h1>
          <p className="bp-in bp-sub mt-6 text-lg leading-7" style={css({ "--d": ".7s" })}>
            Upgrade to the latest version or move to a new stack, one slice at a time. Parity records how your running app behaves and shows, case by case, that the new one answers the same way.
          </p>
          <div className="bp-in mt-8 flex flex-wrap items-center gap-3" style={css({ "--d": ".84s" })}>
            <Link href="/signup" className="lp-btn primary min-h-12 px-6 text-base">Get early access</Link>
            <a href="#how" className="lp-btn ghost min-h-12 px-6 text-base">See how it works</a>
          </div>
          <p className="bp-in bp-sub mt-4 text-sm" style={css({ "--d": ".96s" })}>Free during early access. No card needed.</p>
        </BlueprintReveal>

        {/* Why: the comparison is the argument */}
        <section id="why" aria-labelledby="why-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 pt-20 sm:px-6">
          <h2 data-reveal id="why-h" className="display lp-h1 max-w-3xl">Legacy migrations fail quietly. Parity makes every difference visible.</h2>
          <div data-reveal className="mt-10">
            <table className="cmp w-full text-left">
              <caption className="sr-only">Manual legacy rewrite compared with migrating with Parity</caption>
              <thead><tr><th scope="col" className="w-[28%]"><span className="sr-only">Question</span></th><th scope="col" className="w-[30%]">Manual rewrite</th><th scope="col">With Parity</th></tr></thead>
              <tbody>
                {COMPARE.map(([q, a, b]) => (
                  <tr key={q}><th scope="row">{q}</th><td className="text-muted" data-label="Manual rewrite">{a}</td><td data-label="With Parity">{b}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="how" aria-labelledby="how-h" className="bp-band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-28 sm:px-6">
            <h2 data-reveal id="how-h" className="display lp-h1 max-w-3xl">Five steps from the app you have to the app you want.</h2>
            <p data-reveal className="mt-4 max-w-2xl text-muted">You cannot migrate safely what you cannot describe, so step 1 maps the legacy app. Everything after it is built on that approved map.</p>
            <div className="mt-12">
              <ScrollStory
                steps={STEPS}
                stage={([0, 1, 2, 3, 4] as const).map((n) => <StoryPanel key={n} n={n} />)}
                inline={([0, 1, 2, 3, 4] as const).map((n) => <StoryPanel key={n} n={n} />)}
              />
            </div>
            <div data-stagger="120" className="mt-16 grid gap-8 md:grid-cols-2 md:gap-12">
              <div data-reveal className="border-t border-line-strong pt-5">
                <h3 className="font-medium">Why the map comes first</h3>
                <p className="mt-2 text-sm leading-6 text-muted">The plan, the test cases and the review of every generated slice point back to items in this map. Each item cites a file and a line, so a claim that cannot be checked is dropped before it can steer the migration.</p>
              </div>
              <div data-reveal className="border-t border-line-strong pt-5">
                <h3 className="font-medium">Why recorded behaviour decides</h3>
                <p className="mt-2 text-sm leading-6 text-muted">The old app is the oracle. Test inputs are run against it twice, noise is masked, and its answers become the expected result. Where you decided to fix a bug instead of keeping it, you approve the corrected expectation.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Stacks: each path is a legacy → new pair */}
        <section id="stacks" aria-labelledby="stacks-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-28 pt-20 sm:px-6">
          <h2 data-reveal id="stacks-h" className="display lp-h2 max-w-3xl">Upgrade to the latest version, or move to a different stack.</h2>
          <p data-reveal className="mt-4 max-w-2xl text-muted">Deterministic tools do the mechanical rewrite first, so the AI model is left only with the parts that need judgement, and every result is compared with the running app.</p>
          <ul data-stagger="110" className="stack-list mt-10">
            {PATHS.map((p) => (
              <li data-reveal key={p.id} id={p.id} className="stack-row scroll-mt-24">
                <h3 className="pair">
                  <span className="sr-only">{p.name}</span>
                  <span aria-hidden="true">
                    {(VERS[p.id] ?? []).map(([a, b]) => (
                      <span key={a} className="pair-line"><span className="old">{a}</span><span className="arrow">→</span><span className="new">{b}</span></span>
                    ))}
                  </span>
                </h3>
                <p className="text-sm leading-6 text-muted">{p.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">Need a different stack? {CONTACT_EMAIL ? <>Tell us at <a className="underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "Tell us when you create your workspace."} Other moves are not covered yet.</p>
        </section>

        {/* Results: the evidence is the surface. One square per real case, at full width. */}
        <section id="results" aria-labelledby="results-h" className="proof">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-28 sm:px-6">
            <h2 data-reveal id="results-h" className="display lp-h1 max-w-3xl">Less guesswork, no silent regressions, and a bill you control.</h2>
            <p data-reveal className="mt-4 max-w-2xl text-muted">Here is what we have actually measured so far, on our reference apps.</p>

            <figure data-reveal className="proof-field xh mt-16" aria-labelledby="proof-cap">
              <div className="proof-row">
                <p className="proof-fig"><span>24</span><span className="text-muted"> / 24</span></p>
                <p className="proof-k">recorded cases matched between the old and the new Express app</p>
              </div>
              <div className="cells c24" aria-hidden="true">{CASES.map((k) => <i key={k} />)}</div>
              <div className="proof-row mt-12">
                <p className="proof-fig sm"><span>90</span><span className="text-muted"> / 90</span></p>
                <p className="proof-k">fuzz variants compared with no difference on identical code</p>
              </div>
              <div className="cells c90" aria-hidden="true">{VARIANTS.map((k) => <i key={k} />)}</div>
              <p className="proof-caught"><i aria-hidden="true">≠</i>A deliberately changed status code was caught and reported as differs.</p>
              <figcaption id="proof-cap" className="mt-6 max-w-2xl text-sm leading-6 text-muted">From the sandbox trial. Each square is one case; green means the new app answered like the old one.</figcaption>
            </figure>
          </div>
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6">
            <dl data-stagger="150" className="stats">
              <div data-reveal className="stat"><dt>to map Spring PetClinic (4,297 lines) in 51 seconds</dt><dd>$0.077</dd></div>
              <div data-reveal className="stat"><dt>of cited evidence checked against a real file and line range</dt><dd>100%</dd></div>
              <div data-reveal className="stat"><dt>changes to your repository</dt><dd>0</dd></div>
            </dl>
            <p className="mt-8 max-w-2xl text-xs leading-5 text-muted">Measured on our reference apps with no AI model in the migration steps, and with a hard budget that stops a run gracefully. Treat these as a regression guide, not a benchmark. Accuracy on large real repositories is not measured yet.</p>
          </div>
        </section>

        <section aria-labelledby="map-h" className="mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-6">
          <p className="mb-3 text-sm text-muted">Step 1, in detail</p>
          <h2 data-reveal id="map-h" className="display lp-h2 max-w-3xl">A map of what the app does that you can check, not a summary you have to trust.</h2>
          <div data-stagger="150" className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-16">
            <figure data-reveal className="min-w-0" aria-label="A claim linked to the lines of code that prove it">
              <div className="xh rounded-xl border border-line-strong bg-surface p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-medium"><TypeGlyph type="business_rule" size={16} />Waitlist promotion</span>
                  <ConfidenceMeter value="medium" />
                </div>
                <p className="mt-2 text-sm text-muted">When a non-waitlisted registration is cancelled, the first waitlisted person moves to active.</p>
                <p className="cite mt-4">library/services.py:18-22</p>
              </div>
              <div className="quote ml-6 mt-4 overflow-x-auto sm:ml-12">
                <div className="w-max min-w-full px-4 py-3 font-mono text-[12.5px] leading-6">
                  {CODE.map(([n, line]) => (
                    <div key={n} className={`flex gap-4 ${n >= 18 ? "cite-line -mx-4 px-4" : "text-muted"}`}>
                      <span className="w-5 select-none text-right opacity-60">{n}</span>
                      <code className="whitespace-pre">{line}</code>
                    </div>
                  ))}
                </div>
              </div>
              <figcaption className="mt-3 text-sm text-muted">Every business rule the migration must preserve points at real lines.</figcaption>
            </figure>
            <div data-reveal className="xh space-y-4 self-start rounded-xl border border-line-strong bg-surface p-5">
              <h3 className="font-medium">Catching a wrong requirement before it is migrated</h3>
              <div className="flex items-center justify-between gap-3"><span className="text-sm">Owner search page size</span><span className="rounded bg-danger-soft px-2 py-0.5 text-xs text-danger">High severity</span></div>
              <blockquote className="quote px-4 py-3 text-sm"><span className="cite mb-1 block">docs/user-guide.md:41</span>Search results for owners are displayed 10 per page.</blockquote>
              <blockquote className="quote px-4 py-3"><span className="cite mb-1 block">OwnerController.java:122</span><code className="font-mono text-[12.5px]">int pageSize = 5;</code></blockquote>
              <p className="text-sm leading-6 text-muted">A Verifier that never sees your code compares the map with your own docs. You decide which is right, and the migration then preserves the right behaviour.</p>
            </div>
          </div>
        </section>

        <section id="security" aria-labelledby="security-h" className="band">
          <div className="mx-auto grid max-w-6xl scroll-mt-20 gap-12 px-4 py-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 data-reveal id="security-h" className="display lp-h2">Built for teams that cannot afford a surprise.</h2>
              <p className="mt-4 text-muted">Six things Parity guarantees, and what it does not claim yet.</p>
            </div>
            <div>
              <ul data-stagger="100" className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                {SECURITY.map(([t, d]) => (
                  <li data-reveal key={t} className="border-t border-line-strong pt-5">
                    <h3 className="font-medium">{t}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
                  </li>
                ))}
              </ul>
              <div data-reveal className="mt-12 border-l-2 border-line-strong pl-6">
                <h3 className="font-medium">What we do not claim</h3>
                <p className="mt-2 text-sm leading-6 text-muted">Parity is not certified or audited. Excerpts of your code, redacted on a best-effort basis, are sent to the AI model provider during analysis, and there is no zero-retention agreement with a provider yet. No migration step has run with a real AI model so far, so the quality of model-written code is unmeasured. Read the <Link href="/privacy" className="text-ink underline underline-offset-4">privacy page</Link> for what is stored and how deletion works.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="who" aria-labelledby="who-h" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-28 pt-20 sm:px-6">
          <h2 data-reveal id="who-h" className="display lp-h2 max-w-3xl">For the people who own the app nobody wants to touch.</h2>
          <ul data-stagger="120" className="mt-10 grid gap-8 md:grid-cols-3 md:gap-12">
            {WHO.map(([t, d]) => (
              <li data-reveal key={t} className="border-t border-line-strong pt-5">
                <h3 className="text-lg font-medium">{t}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="access" aria-labelledby="access-h" className="band">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-28 sm:px-6">
            <h2 data-reveal id="access-h" className="display lp-h2 max-w-3xl">Start in minutes. See your legacy app mapped today.</h2>
            <p data-reveal className="mt-4 max-w-2xl text-muted">Parity is in early access. Billing is not enabled yet, so workspaces run on the internal plan with a hard spending cap. The first step runs here; approval and migration run in the command-line tool.</p>
            <ol data-stagger="150" className="seq mt-12">
              {ACCESS.map(([t, d], i) => (
                <li data-reveal key={t}>
                  <span className="seq-n" aria-hidden="true">{i + 1}</span>
                  <h3 className="text-lg font-medium"><span className="sr-only">Step {i + 1}: </span>{t}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="lp-btn primary min-h-12 px-6 text-base">Get early access</Link>
              {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="lp-btn ghost min-h-12 px-6 text-base">Talk to us</a>}
            </div>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-h" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 data-reveal id="faq-h" className="display lp-h2">Questions about migrating a legacy app</h2>
          <div data-reveal className="faq mt-8">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>
                  <h3>{f.q}</h3>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing sheet: back on the blueprint the page opened with */}
        <section aria-labelledby="cta-h" className="bp-cta">
          <div className="mx-auto max-w-6xl px-4 py-28 sm:px-6">
            <div data-reveal className="cta-sheet xh">
              <h2 data-reveal id="cta-h" className="display lp-h1 max-w-2xl">Migrate the app you have put off longest.</h2>
              <p className="bp-sub mt-4 max-w-md">Create a workspace, connect your legacy app and get the cited map. Early access is free while billing is not enabled.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="lp-btn primary min-h-12 px-6 text-base">Get early access</Link>
                <a href="#how" className="lp-btn ghost min-h-12 px-6 text-base">See how it works</a>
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
            <p className="font-medium">Product</p>
            {[["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Supported stacks"], ["#results", "Results"]].map(([h, l]) => <a key={h} href={h} className="block text-muted hover:text-ink">{l}</a>)}
          </nav>
          <nav aria-label="Trust" className="space-y-2">
            <p className="font-medium">Trust</p>
            <a href="#security" className="block text-muted hover:text-ink">Security and control</a>
            <Link href="/privacy" className="block text-muted hover:text-ink">Privacy</Link>
            <Link href="/terms" className="block text-muted hover:text-ink">Terms</Link>
          </nav>
          <nav aria-label="Account" className="space-y-2">
            <p className="font-medium">Get started</p>
            <Link href="/signup" className="block text-muted hover:text-ink">Get early access</Link>
            <Link href="/login" className="block text-muted hover:text-ink">Log in</Link>
            {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="block text-muted hover:text-ink">Contact</a>}
          </nav>
        </div>
        <div className="border-t border-line px-4 py-5 text-center text-xs text-muted">Early access. Your source is read in a sandbox, secrets are redacted at ingest, and migration code runs only in locked-down Docker containers.</div>
      </footer>
    </div>
  );
}
