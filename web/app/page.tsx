import type { CSSProperties, ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { Logo } from "@/components/Brand";
import { Arch } from "@/components/Viaduct";
import { Evidence } from "@/components/landing/Evidence";
import { Motion } from "@/components/landing/Motion";
import { NightBay, Stage } from "@/components/landing/Stage";
import { still, stillTall } from "@/components/landing/span/stills";
import { CONTACT_EMAIL, FAQ, HOME_DESCRIPTION, HOME_TITLE, JOURNEY, PATHS, REPO_URL, STATIC_SITE, jsonLd } from "@/lib/site";
import "./landing.css";

/* This page is always the bay by day, so the browser bar stays light when the system is dark. */
export const viewport: Viewport = { colorScheme: "light", themeColor: "#edf1f0" };
export const metadata: Metadata = { title: { absolute: HOME_TITLE }, description: HOME_DESCRIPTION, alternates: { canonical: "/" } };

/*
 * Soul: you do not close a bridge people are using. You build the new one beside it, prove it carries the same load, then
 * move the traffic. World: a foggy bay with an old granite viaduct and a new orange one. Signature: the stage at the top
 * (components/landing/Stage.tsx), where scrolling builds the second span and, seen from above, the two decks become "=".
 * Orange is only ever the new app. Granite is the old one.
 */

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

/** The stacks as they are written on the page: the old name, the new name, and what moves along with them. */
const VERS: Record<string, { from: string; to: string; also?: string }> = {
  "java-spring": { from: "Java 8", to: "Java 21", also: "Spring Boot 2 to 3" },
  django: { from: "Django 3", to: "Django 5", also: "Python 3.8 to 3.12" },
  "express-fastify": { from: "Express", to: "Fastify" },
  "js-go": { from: "JavaScript", to: "Go" },
};

const NAV = [["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Stacks"], ["#results", "Results"], ["#security", "Security"], ["#faq", "FAQ"]] as const;

const ACCESS = [
  ["Create a workspace", "Sign up and connect your legacy app: a public git URL or an archive."],
  ["Get the map", "See the estimated cost first, then read the cited map and review the findings."],
  ["Approve and migrate", "Continue in the command-line tool: approve, migrate slice by slice, prove, cut over."],
] as const;

// The second sentence of each step, taken from what the page already states further down.
const STEP_MORE = [
  "The map is built from a read-only copy. Your code is never run to make it.",
  "An approval goes stale if the evidence behind it changes.",
  "Deterministic tools do the mechanical rewrite first; the model is left only the parts that need judgement.",
  "The old app is the oracle: inputs run against it twice, noise is masked, its answers become the expectation.",
  "A router and a rollback for every step, so traffic moves one approved slice at a time.",
] as const;

const BEAT_STILLS = ["understand", "approve", "migrate", "prove", "cutover"] as const;
const TITLES = ["Understand the old app", "Approve the map", "Build the new one beside it", "Prove they are equal", "Move the traffic"] as const;
/** Real rules from the map of our sample Spring library service. */
const TAGS = [["Suspended member borrow restriction", "LoanService.java:21"], ["Maximum loan limit check", "LoanService.java:24"], ["Book copy availability check", "LoanService.java:28"]] as const;
const css = (o: Record<string, string | number>) => o as CSSProperties;

/* The main call to action. In the static showcase (GitHub Pages) there is no app to sign up to, so it opens the repository. */
function Cta({ className = "lp-btn" }: { className?: string }) {
  return STATIC_SITE ? <a href={REPO_URL} className={className}>View on GitHub</a> : <Link href="/signup" className={className}>Get early access</Link>;
}

/** One frame of the scene: a landscape crop and a portrait one. */
function Bay({ name, first, className = "" }: { name: keyof typeof still; first?: boolean; className?: string }) {
  const w = still[name], t = stillTall[name];
  return (
    <picture className={`bay ${className}`}>
      <source media="(max-aspect-ratio: 19/20)" srcSet={t.src} width={t.width} height={t.height} />
      <img src={w.src} width={w.width} height={w.height} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} decoding="async" />
    </picture>
  );
}

/** Words that clear one after the other, like the bridge coming out of the fog. */
const Words = ({ children, from = 0 }: { children: string; from?: number }) => children.split(" ").map((w, i) => <span key={i}>{i > 0 && " "}<span className="w" style={css({ "--w": from + i })}>{w}</span></span>);

function Section({ id, title, lead, children, className = "" }: { id: string; title: string; lead?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`shell lp-sec ${className}`}>
      <div className="lp-head"><h2 id={`${id}-h`} data-split className="display lp-h2">{title}</h2>{lead && <p className="lp-lead">{lead}</p>}</div>
      {children}
    </section>
  );
}

export default function Landing() {
  return (
    <div className="lp day">
      {jsonLd().map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />)}

      <header className="lp-bar" data-over="scene">
        <div className="shell">
          <Logo />
          <nav aria-label="Primary">{NAV.map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
          <div className="lp-act">{!STATIC_SITE && <Link href="/login" className="lp-link">Log in</Link>}<Cta className="lp-btn small" /></div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        <section id="run" className="stage" aria-labelledby="hero-h">
          <span id="how" className="how" />
          <div className="pin">
            <div className="hero" data-hero>
              <Bay name="fog" first />
              <Stage />
              <div className="shell hero-copy">
                <h1 id="hero-h" className="display"><span><Words>Migrate legacy apps.</Words></span>{" "}<span><Words from={3}>Prove parity.</Words></span></h1>
                <div className="hero-row">
                  <p>Upgrade to the latest version or move to a new stack, one slice at a time. Parity records how your running app behaves and shows, case by case, that the new one answers the same way.</p>
                  <div>
                    <div className="lp-ctas"><Cta /><a href="#how" className="lp-link">See how it works</a></div>
                    <p className="hero-note">{STATIC_SITE ? "In beta. The code, the user guide and sample runs are on GitHub." : "Free during early access. No card needed."}</p>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="how-h display">Five steps from the app you have to the app you want.</h2>
            <ol className="chapters">
              {JOURNEY.map((s, i) => (
                <li key={s.t} data-ch={i} className="ch">
                  <Bay name={BEAT_STILLS[i]!} className="ch-still" />
                  <div className="shell ch-copy">
                    <h3 className="display">{TITLES[i]}</h3>
                    <div><p className="ch-lead">{s.d}</p><p>{STEP_MORE[i]}</p><p className="ch-where">Step {i + 1} of 5. {s.where === "app" ? "Runs in the web app." : "Runs in the command-line tool."}</p></div>
                  </div>
                </li>
              ))}
            </ol>

            {/* labels hung in the scene: positioned by Stage.tsx, left out when the page is still (the map section shows them) */}
            <ul className="tags" aria-label="Three rules from the map of our sample library service">
              {TAGS.map(([t, at], i) => (
                <li key={t} data-tag data-state="off" style={css({ "--i": i })}><div className="tag"><span className="tag-t">{t}</span><span className="tag-at">{at}</span><span className="tag-ok"><Check size={13} strokeWidth={3} aria-hidden />Approved</span></div></li>
              ))}
            </ul>
            <div className="live-only" aria-hidden="true">
              <div className="slice" data-slice data-state="off"><b className="tnum">Slice 1 of 5</b></div>
              <p className="end" data-end="old" data-state="off"><span>Old app</span></p>
              <p className="end end-new" data-end="new" data-state="off"><span>New app</span></p>
              <p className="tally tally-pairs"><b className="figure"><span data-pairs>0</span>/24</b><span>recorded cases answered the same, in a straight port of our Express sample</span></p>
              <p className="tally tally-moved"><b className="figure"><span data-moved>0</span>/5</b><span>slices moved to the new app. The old one stays up, ready to take them back.</span></p>
            </div>

            <div className="rail" data-rail data-state="off" role="group" aria-label="Jump to a step">
              {JOURNEY.map((s, i) => <button key={s.t} type="button" data-go={i} aria-label={`Step ${i + 1}: ${s.t}`}><i aria-hidden="true" /><span>{s.t}</span></button>)}
            </div>
          </div>
        </section>

        <section className="shell lp-two" aria-label="Why it works in this order">
          <div data-rise>
            <div><h2 className="title">The map comes first</h2><p>The plan, the test cases and the review of every generated slice point back to items in this map. Each item cites a file and a line, so a claim that cannot be checked is dropped before it can steer the migration.</p></div>
            <div><h2 className="title">Recorded behaviour decides</h2><p>The old app is the oracle. Test inputs are run against it twice, noise is masked, and its answers become the expected result. Where you decided to fix a bug instead of keeping it, you approve the corrected expectation.</p></div>
          </div>
          <p className="lp-note">The bridges are an illustration. <span className="if-live">The rules on the tags come from the map of our sample Spring library. </span>The 24 pairs in step 4 are the recorded cases of our Express sample.</p>
        </section>

        <Section id="why" title="Legacy migrations fail quietly. Parity makes every difference visible.">
          <div className="cmp">
            <div className="cmp-decks" aria-hidden="true"><span /><i data-deck /><b data-deck /></div>
            <table>
              <caption className="sr-only">Manual legacy rewrite compared with migrating with Parity</caption>
              <thead><tr><th scope="col"><span className="sr-only">Question</span></th><th scope="col">Manual rewrite</th><th scope="col">With Parity</th></tr></thead>
              <tbody>{COMPARE.map(([q, a, b]) => <tr key={q}><th scope="row">{q}</th><td data-label="Manual rewrite">{a}</td><td data-label="With Parity">{b}</td></tr>)}</tbody>
            </table>
          </div>
        </Section>

        <Section id="map" title="A map you can check, not a summary you have to trust." lead="Every business rule the migration must preserve points at real lines. Pick one from our sample library service.">
          <Evidence />
          <div className="clash">
            <div className="clash-copy">
              <h3 className="title">It catches a wrong requirement before it is migrated</h3>
              <p>A Verifier that never sees your code compares the map with your own docs. You decide which is right, and the migration then preserves the right behaviour.</p>
            </div>
            <div className="clash-pair" data-rise>
              <figure className="quote"><figcaption>The document says<span>docs/user-guide.md:41</span></figcaption><blockquote>Search results for owners are displayed 10 per page.</blockquote></figure>
              <span className="clash-ne" role="img" aria-label="does not equal">&ne;</span>
              <figure className="quote"><figcaption>The code says<span>OwnerController.java:122</span></figcaption><blockquote><code>int pageSize = 5;</code></blockquote></figure>
            </div>
          </div>
        </Section>

        <Section id="stacks" title="Upgrade to the latest version, or move to a different stack." lead="Deterministic tools do the mechanical rewrite first, so the AI model is left only with the parts that need judgement, and every result is compared with the running app.">
          <ul className="paths">
            {PATHS.map((p) => { const v = VERS[p.id]!; return (
              <li key={p.id} id={p.id} data-arch>
                <h3><span className="sr-only">{p.name}</span>
                  <span aria-hidden="true" className="path-names"><span className="path-old">{v.from}</span>
                    <svg viewBox="0 0 120 44" fill="none"><path pathLength={1} d="M4 42a56 38 0 0 1 112 0" /><path pathLength={1} d="M0 3h120" /><path pathLength={1} d="M22 3v12M41 3v3M79 3v3M98 3v12" /></svg>
                    <span data-new>{v.to}</span></span></h3>
                <div>{v.also && <p className="path-also">{v.also}</p>}<p>{p.text}</p></div>
              </li>
            ); })}
          </ul>
          <p className="lp-note">Need a different stack? {CONTACT_EMAIL ? <>Tell us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "Tell us when you create your workspace."} Other moves are not covered yet.</p>
        </Section>

        <section id="results" aria-labelledby="results-h" className="night lp-results">
          <div className="shell">
            <div className="lp-head"><h2 id="results-h" data-split className="display lp-h2">Less guesswork, no silent regressions, and a bill you control.</h2><p className="lp-lead">Here is what we have actually measured so far, on our reference apps.</p></div>
            <figure className="res">
              <div className="res-n"><p className="figure"><span data-count="24">24</span>/24</p><p>recorded cases answered the same by the old Express app and a straight port of it</p></div>
              <div className="res-pairs" data-pairs-run aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i}><i /><i className="new" /></span>)}</div>
              <div className="res-n"><p className="figure"><span data-count="90">90</span>/90</p><p>fuzz variants compared with no difference on identical code</p></div>
              <div className="res-dots" data-dots aria-hidden="true">{Array.from({ length: 90 }, (_, i) => <i key={i} />)}</div>
              <div className="res-n"><p className="figure">1/1</p><p>deliberately changed status code caught and reported as different</p></div>
              <div className="res-diff"><code>404</code><span role="img" aria-label="does not equal">&ne;</span><code>410</code></div>
            </figure>
            <dl className="res-more" data-rise>
              <div><dt>to map Spring PetClinic (4,297 lines) in 51 seconds</dt><dd className="figure" data-count="0.077" data-dec="3" data-pre="$">$0.077</dd></div>
              <div><dt>of cited evidence checked against a real file and line range</dt><dd className="figure" data-count="100" data-suf="%">100%</dd></div>
              <div><dt>changes to your repository</dt><dd className="figure">0</dd></div>
            </dl>
            <p className="lp-note">Measured on our reference apps with no AI model in the migration steps, and with a hard budget that stops a run gracefully. Treat these as a regression guide, not a benchmark. Accuracy on large real repositories is not measured yet.</p>
          </div>
        </section>

        <Section id="security" title="Built for teams that cannot afford a surprise.">
          <ul className="sec-list" data-rise>{SECURITY.map(([t, d]) => <li key={t}><h3 className="title">{t}</h3><p>{d}</p></li>)}</ul>
          <div className="claim">
            <h3 className="title">What we do not claim</h3>
            <p>Parity is not certified or audited. Excerpts of your code, redacted on a best-effort basis, are sent to the AI model provider during analysis, and there is no zero-retention agreement with a provider yet. No migration step has run with a real AI model so far, so the quality of model-written code is unmeasured. Read the <Link href="/privacy">privacy page</Link> for what is stored and how deletion works.</p>
          </div>
        </Section>

        <Section id="who" title="For the people who own the app nobody wants to touch.">
          <ul className="who" data-rise>{WHO.map(([t, d]) => <li key={t}><h3 className="title">{t}</h3><p>{d}</p></li>)}</ul>
        </Section>

        <Section id="access" title="Start in minutes. See your legacy app mapped today." lead="Parity is in early access. Billing is not enabled yet, so workspaces run on the internal plan with a hard spending cap. The first step runs here; approval and migration run in the command-line tool.">
          <ol className="access" data-spans>{ACCESS.map(([t, d], i) => <li key={t}><Arch state="new" i={i} /><h3 className="title"><span className="sr-only">Step {i + 1}: </span>{t}</h3><p>{d}</p></li>)}</ol>
          <div className="lp-ctas"><Cta />{CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className="lp-link">Talk to us</a>}</div>
        </Section>

        <section id="faq" aria-labelledby="faq-h" className="shell lp-sec faq">
          <h2 id="faq-h" data-split className="display lp-h2">Questions about migrating a legacy app</h2>
          <div>{FAQ.map((f) => <details key={f.q} name="faq"><summary><h3>{f.q}</h3><ChevronDown size={20} aria-hidden /></summary><p>{f.a}</p></details>)}</div>
        </section>

        <section aria-labelledby="cta-h" className="night closing">
          <Bay name="night" /><NightBay />
          <div className="shell">
            <h2 id="cta-h" data-split className="display">Migrate the app you have put off longest.</h2>
            <p>{STATIC_SITE ? "Parity is in beta. The code, the user guide and the sample migrations are on GitHub." : "Create a workspace, connect your legacy app and get the cited map. Early access is free while billing is not enabled."}</p>
            <div className="lp-ctas"><Cta /><a href="#how" className="lp-link">See how it works</a></div>
          </div>
        </section>
      </main>

      <footer className="night lp-foot">
        <div className="shell">
          <div><Logo /><p>Migrate legacy apps. Prove parity.</p></div>
          <nav aria-label="Product"><p>Product</p>{[["#why", "Why Parity"], ["#how", "How it works"], ["#stacks", "Supported stacks"], ["#results", "Results"]].map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
          <nav aria-label="Trust"><p>Trust</p><a href="#security">Security and control</a><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
          <nav aria-label="Account"><p>Get started</p><Cta className="" />{!STATIC_SITE && <Link href="/login">Log in</Link>}{CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a>}</nav>
          <p className="lp-foot-end">Early access. Your source is read in a sandbox, secrets are redacted at ingest, and migration code runs only in locked-down Docker containers.</p>
        </div>
      </footer>
      <Motion />
    </div>
  );
}
