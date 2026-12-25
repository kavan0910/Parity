# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/).
The version lives in `pyproject.toml` only.



## Unreleased: agent map

- New `parity map build|find|note|show`: a token-cheap index of a service for coding agents, in TOON, plus
  checkpoints (answers already found, with a hash of the lines they point at so changed code is flagged stale).
- Built automatically after `extract` (legacy, `facts/agentmap/`), seeded with evidenced business rules after
  `analyze`, and after `generate` (`target_code/.agent/` + `AGENTS.md` section, its own agent commit, excluded from
  slice diffs). Optional graphify code graph (`.[agentmap]` extra) for chapters, hubs and class usage; it runs on a
  temporary copy without API keys. The automatic builds start no other program (the offline pipeline's
  no-subprocess guarantee), so they run graphify only with `PARITY_GRAPHIFY=1`; `parity map build` uses it when
  installed. `PARITY_AGENTMAP=0` disables the automatic builds.
- Map lookups never read outside the mapped folder, even when a repository ships its own checkpoints.

## Unreleased: landing page redesign

- Web landing page restyled to a dark "lime aurora" look, inspired by a reference design video: flowing neon ribbons on a
  canvas behind the page (dims as you scroll, still frame for reduced motion), a floating glass pill nav with a beta status
  pill, an animated slice-run card in the hero, a scrolling strip of supported migrations, a bento "results" section with
  small live visuals (progress rings, fuzz bars, cost bar), italic serif accent words in headings and a lime closing card.
- Second pass: "How it works" is now a scroll-driven story (a pinned stage swaps between five scenes as each step passes:
  a graph being read, an approval, a Spring Boot 2 to 3 diff, an equivalence table with fuzz bars, a router flipping slices;
  stacked inline on small screens and without JavaScript). Also a pointer spotlight on glass cards, film grain, a blurred
  word-by-word headline reveal and a shine on the primary button.
- The static `landing/` page got the same ribbons canvas, glass pill nav, lime accent and grain (dark theme; the light theme is
  unchanged). The HTML docs got a faint ribbon backdrop in the dark theme only; their palette and layout are unchanged.
- The theme is scoped to the landing wrapper (`web/app/landing.css`, `.lp`), so the signed-in app keeps its paper theme.
  Copy, claims, SEO metadata and JSON-LD are unchanged; the animated figures are the ones already measured on the
  reference apps, and the hero card is labelled illustrative.

## Unreleased: product rename in code

- The CLI is now `parity`, the Python package `parity_migrate` and the distribution `parity-migrate`. `migration-agent`
  stays as a deprecated command alias. Docker tags are `parity`, `parity-backend` and `parity-web`. Environment variables
  (`MA_*`) and the GitHub repository name are unchanged.
- Static `landing/` page: nav now matches the web landing page (Why Parity, How it works, Migration paths, Results, Proof,
  FAQ), plus motion-safe 3D pointer tilt on the hero visual and card grids and a slow parallax on the floating shapes.

## [Unreleased] - 0.3.0

### Added: hosted platform scaffolding
- `deploy/` compose stack (postgres, API, hardened worker behind an allowlisting egress proxy, web, optional MinIO),
  `Dockerfile.backend`, `Dockerfile.web`, `.env.example`, `smoke.sh` (see `docs/platform-contract.md`).
- CI workflows for backend, web and security (pip-audit, npm audit, Trivy, gitleaks, compose validation).
- `docs/security/` (data handling and retention draft, subprocessor template, incident response outline, secure SDLC,
  hosted threat model, SOC 2 readiness checklist, customer security overview draft), `SECURITY.md`,
  `docs/operations-runbook.md`.

### Added: Phase 1 exit gate (approval)
- `migration-agent decide PROJECT ITEM_ID (--preserve|--fix) [--note]`: migration decision per quirk / suspected bug
  in `feedback/decisions.json` (default preserve); the document is re-rendered offline and section 12 shows
  `Migration decision: ...`.
- `deferred` resolution status for Verifier findings (`resolve --status deferred`, review UI): no re-analysis, does
  not block approval, listed in the contract.
- `migration-agent status PROJECT` (readiness blockers and warnings, approval state) and
  `migration-agent approve PROJECT --by NAME [--note]`: appends to `feedback/approvals.json`, writes the read-only
  `docs/understanding.vN.approved.md` and `docs/migration_contract.json` (`MigrationContract`). The approval becomes
  stale when the graph snapshot or the document changes.
- `MigrationContract` schema 2 adds `source_hash` (from `ingest_report.json`; empty plus a warning when missing).
- Review server: `/api/state` includes readiness, approval and decisions; token-protected `POST /api/decisions` and
  `POST /api/approve`; Approval tab.
- `analyze` persists gap-fill coverage exclusions in `facts/coverage_exclusions.json`; readiness, approval, the
  offline re-render and targeted re-analysis use them, so all compute the coverage `analyze` rendered.

### Added: Phase 2, migrate and prove equivalence (`src/migration_agent/migrate/`, M0 to M7)
- M0 foundation: shared models, ID allocator (`SLICE-`, `CT-`, `RISK-`, `EQ-`, `RUN-`), folder layout v2 (project
  schema 2, Phase 2 folders created lazily), slice state machine, cumulative cost ledger across sessions,
  `contract check PROJECT [--pin-contract] [--accept-unmapped]`, `contract schema`, `doctor PROJECT`.
- M1 exec sandbox: `DockerBackend` (fixed-argv `docker run`, `--network none` for tests, mirror-only builds through a
  per-run Squid proxy, cap-drop ALL, non-root, read-only rootfs, limits, images never pulled, gVisor when installed;
  `harness/mirror.json`, `MA_MIRROR_HOSTS`, `MA_EXEC_RUNTIME`), job and argv policy checks (`exec/policy.py`),
  `harness import-source|build|up|down|status`, runnable fixtures in `eval/repos/*/harness/`, red-team tests.
- M2 target fit: `target init|show|fit|resolve`, libmap tables (Java 8 to 21, Spring Boot 2 to 3, Django 3 to 5,
  Express to Fastify, JS to Go), model risks kept only with verified evidence.
- M3 characterization tests: `tests generate|record|run|coverage|mark-untestable|approve-spec`, language-neutral
  runner (http and job cases; origin jail, JSON-semantic compare, masks), stub server, double recording with noise
  masks, runtime findings, in-network runs against the harness.
- M4 planner and generation loop: `plan` (ordered slices, every in-scope node in exactly one slice),
  `generate [--slice|--all] [--dry-run] [--from-comments] [--offline]` with validated edits (path jail, build-file
  allowlist, exact apply, secret scan, dependency allow/deny), `target_code/` as a hardened git repo, fresh-session
  reviewer plus static deny checks, codemod adapters (OpenRewrite for Maven and Gradle, django-upgrade + pyupgrade, lebab for
  JavaScript), per-run and per-slice budget caps, resume after a crash.
- M5 equivalence and approvals: `equivalence [run] (--slice|--all)`, `equivalence approve-mask`, optional triage with
  verified quotes, fix requests back into the loop, `approve-slice`, `reject-slice`,
  `slice comment|decide|accept-observed`, human-commit detection; review UI Target fit, Plan, Slice and Comments tabs
  and `/api/p2/*` routes.
- M6 config, data and strangler router: `config map|set|schema-check|schema-blockers` (secrets as references only),
  declared expand/contract schema changes on synthetic data, `harness build|up|down --new|--composite`, stdlib router,
  `harness flip|unflip|routes`, `equivalence composite`.
- M7 cut-over and eval: `cutover [--approve]` (readiness gate, deterministic `cutover/plan.md`, approval with hashes),
  `metrics`, `service.run_stage` stages `target_fit`, `plan`, `tests`, `generate`, `equivalence`, `cutover` plus
  `service.metrics()`, `evalharness.score_migration` / `compare_migration`, `eval/targets/` (three pairs),
  `scripts/eval_phase2.py` and the CI job `eval-phase2`.
- Docs: `docs/phase2-plan.md` (with implementation status), `docs/phase2-architecture.md`, user guide section 9,
  architecture, API reference, platform contract, threat model section 9 (T19 to T37), eval, deployment and runbook.

### Added: Phase 2 completion pass
- Review UI Cut-over tab: every readiness check, the approval and whether its hashes still match, and a token-protected
  approve action (`GET /api/p2/cutover`, `POST /api/p2/cutover-approve`).
- Reviewer precision: `slice review-finding PROJECT SLICE K:I --accept|--dismiss --by NAME` (and Accept/Dismiss buttons in
  the Slice tab, `POST /api/p2/review-mark`) store a human's verdict in `slices/SLICE-NNNN/review_marks.json`; `metrics`
  reports precision as accepted over marked.
- Latency comparison (`migrate/differential.py`): every equivalence run records each side's response time per case and a
  p50/p95 summary, and flags cases where the new service is more than x2 and 50 ms slower (advisory, in
  `equivalence/report.md` and as cut-over warnings).
- Differential fuzzing: `equivalence fuzz PROJECT (--slice|--all) [--max-variants N]` applies deterministic mutations
  (query values, JSON fields, body shape, unknown field or parameter) to recorded HTTP cases, asks legacy twice to mask its
  own noise, and reports where the new service answers differently (`equivalence/fuzz/SLICE-NNNN.json`; exit 1 on a
  high-severity divergence). Advisory: never blocks `approve-slice`.
- Supply chain (`migrate/supplychain.py`): every successful `harness build` writes `runs/RUN-NNNN/supply_chain.json` and
  `sbom.cdx.json` (CycloneDX 1.5) with lockfile sha256 hashes; warns about manifests with no lockfile, lockfiles the build
  generated instead of the source containing them, and unpinned dependencies; `cutover` lists them as warnings.
- Codemods: OpenRewrite for Gradle (init script, `gradle:8.10-jdk21`), a shared package cache mount for codemod jobs,
  and a real JavaScript adapter (lebab: `let`, `template`, `obj-shorthand`) replacing the jscodeshift stub
  (`JscodeshiftAdapter` remains as an alias). A crashed tool now fails the job instead of reading as "no changes".
- Authenticated and stateful services: a service may declare `request_headers` (values may use `{secret:NAME}` for a
  synthetic secret generated at `harness up`), which the in-network runner adds to every request; a case header with
  an empty value removes an injected one. `seed_requests` (HTTP seeds for in-memory databases) are now replayed after
  `harness up` for legacy, new and both composite services; a failing seed stops `up` and tears the harness down.
  `equivalence` and `equivalence fuzz` restart both harness services first (`--no-reset` keeps state), so both start
  from the same seeded data. Two ISO-8601 timestamps no more than 5 minutes apart compare equal everywhere.
- `MA_LIVE_E2E=1` live end-to-end test (`tests/test_p2_live_e2e.py`) and live tests for the mirror proxy and the
  workdir-masking guard.
- Docs: `docs/remaining-work.md` (what is built, verified and left, against every plan).

### Changed: motion in the HTML docs
- Every HTML doc (generated pages, tutorial, hosted guide, handbook) gets the same useful motion: a reading-progress bar, a
  back-to-top button, blocks that ease in as you reach them, table rows that follow their table, numbered-step connectors
  that draw down the list, pipeline stages that light up in order, diagrams that animate while visible, a flash on the
  heading you jump to, a contents list that follows your position, and copy-button feedback. Content is fully visible
  without JavaScript, and nothing moves for `prefers-reduced-motion`.
- Source: `scripts/docs_motion.css` and `scripts/docs_motion.js`. `scripts/build_docs_html.py` includes them in generated
  pages; run `python scripts/apply_docs_motion.py` to refresh the three hand-built pages (it is idempotent).

### Changed: acquisition landing page (web app)
- Customer-facing sections and navigation: Why Parity, How it works, Stacks, Results, Security, FAQ (replacing "The MVP",
  "What you get", "Measured"), plus "Who it is for", an early-access section, and a footer with product, trust and
  account links. Copy is benefit-led and every claim is either a measured number or a stated property; there are no
  invented testimonials, logos or prices.
- 3D effects in CSS only (no 3D library, so no load-time or SEO cost): a swaying isometric stack of five slices that light up
  one after another, a pointer-tracking tilt with a glare on the hero and evidence cards, perspective scroll reveals and
  hover lift on cards. All of it is off for `prefers-reduced-motion`, on touch, and without JavaScript.
- `/privacy` and `/terms` pages (early-access wording drawn from `docs/security/data-handling-and-retention.md`), a branded
  404 and error page, legal pages in the sitemap. Optional `NEXT_PUBLIC_CONTACT_EMAIL` adds "Talk to us" and contact links.
- Section-specific motion, each tied to what its section says: tiny live demos on the four problems (fog resolving into a
  file:line citation, a 404/410 mismatch flagged, slices flipping one at a time, a spend bar stopping at its cap); a rail that
  fills across the five steps as each lights up; old versions struck through while the new ones slide in; counters that
  count up (server-rendered final values, so crawlers see them); comparison rows arriving in order; cited code lines
  highlighting one by one with a pulsing mismatch; security icons that draw themselves; orbiting markers for personas;
  connectors drawn between the early-access steps; an aurora behind the closing call to action; a scroll-progress bar.
  All of it is off for `prefers-reduced-motion`.
- `npm audit --omit=dev`: 0 vulnerabilities.

### Changed: product name and headline
- The product is now called **Parity** ("Migrate legacy apps. Prove parity."). Updated in prose, every HTML page, both
  landing pages, the web app (UI, metadata, social image, JSON-LD) and the CLI help. The command-line tool, the Python
  package (`migration_agent`), the Docker tags and the `MA_*` environment variables keep their names. Title is now
  "Parity: Legacy App Migration, Upgrade or Replatform, Proven" (59 characters). Parity is a working name: check
  trademark and domain availability before publishing.

### Changed: landing page SEO and impact
- Both landing pages: paraphrased title and H1 ("Legacy App Migration: Upgrade or Replatform, With Proof"; "Upgrade or
  replatform your legacy app, and prove it still works the same"), title under 60 characters and description under 160,
  canonical, Open Graph and Twitter tags, JSON-LD (Organization, WebSite, WebPage, SoftwareApplication, HowTo, FAQPage), one
  H1 and an unbroken heading outline, an impact section made only of measured numbers, a manual-versus-Parity
  comparison, one section per migration path, `robots.txt` and `sitemap.xml`.
- Web app: generated 1200x630 social image, manifest and icon, `noindex` for the signed-in pages, and all SEO text in
  one module (`web/lib/site.ts`) that the visible FAQ and the structured data both render from.
- Set the real origin before publishing: `NEXT_PUBLIC_SITE_URL` for the web app, the `{{site url}}` placeholder for `landing/`.

### Changed: positioning (the product is the migration)
- Everything now states the MVP: take an existing legacy app, choose the target (a newer version or a different stack),
  and get a migrated app plus proof that it behaves like the original. Understanding the legacy app is step 1 of five
  (understand, approve, migrate, prove, cut over), not the product. Updated: README, package description, CLI help,
  every doc, the three hand-built HTML pages, `docs/product-architecture.md` (which had argued for selling "verified
  understanding"; withdrawn), both landing pages, and the web app (landing, a migration-journey component, the dashboard
  now titled "Your migrations", the new-project and project pages). Status labels are unchanged and honest: the hosted
  app runs step 1; steps 2 to 5 run in the CLI (beta).

### Changed: landing pages
- Both landing pages (`landing/` and the web app's `/`) describe the whole product: understand and approve (Phase 1), then
  migrate with proof (Phase 2, a command-line beta), what runs where (the hosted app runs Phase 1 only), the sandbox
  trial and the change it missed, and that no migration stage has run with a real model.

### Fixed: found by the first runs on a real Docker daemon
All of these passed every offline test.
- The allowlisting build proxy (Squid) died on start (`FATAL: Cannot open '/dev/stdout'`), so every build through a package
  mirror failed with `EAI_AGAIN`. Its log tmpfs was not writable by Squid's user, its access log was unreadable (the egress
  audit file was empty), and its ICMP helper logged a `FATAL` on every start.
- The strangler router never started and neither did the schema probe: a tmpfs at the job's working directory (`/app`)
  hid the image's own script. Both use `/tmp` now, and the Docker backend refuses a job whose workdir tmpfs would mask a
  path in its command.
- Codemods in the sandbox: no writable `HOME`, no package cache, `/tmp` is `noexec` (tools are started through their
  interpreter), Maven ignores `HTTPS_PROXY` (proxy settings are generated), OpenRewrite resolves POMs with its own HTTP
  client (`~/.m2/settings.xml` and JVM proxy properties are provided).
- The spring-lite eval fixture did not compile (`Member.getId()` missing).
- Authenticated services recorded only `401`s: nothing sent the synthetic API token, and the documented `seed_requests`
  replay was never implemented. State skew between a used legacy service and a fresh new one, and creation timestamps of
  rows seeded at different moments, produced false regressions and false fuzz divergences; both are handled now.

### Verified on a real Docker daemon (Docker Desktop 29.9, linux/arm64, runc, no gVisor, no model)
- express-crud: legacy build and start, API seeds replayed with the synthetic token, 24 authenticated cases recorded
  twice, identity port as the new service, equivalence 24/24, 90 fuzz variants with no divergence, composite with the
  router (flip, 15 cases through the router, rollback), and a seeded status-code regression caught. A second seeded
  change (a price boundary) was not caught by the offline cases or the fuzzer. django-lite and spring-lite build and start; spring-lite recorded 6 cases.
- django-upgrade, pyupgrade, lebab and OpenRewrite (Maven) transformed real code in the sandbox.

### Known gaps
- Platform: no certification or audit of any kind. Stack and images not yet built or run end to end; no TLS ingress;
  worker is long-lived and holds database credentials; no billing by design. Repository Actions runs end in
  `startup_failure`, so no CI job (including `eval-phase2`) is verified.
- **No Phase 2 stage has run with a real model** (target fit, test generation, code generation, review, triage, slice
  naming); the live runs above used `--offline`, whose cases are shallow and miss boundary changes. The eval's hidden
  reference suite (`eval/targets/*/expected_cases`) disagrees with the live legacy service (0 of 9 express-crud cases
  pass: it assumes pre-seeded state and ordering) and has not been reconciled. Eval baselines are hand-written reference runs, not agent output; no
  nightly real-model run. The `django-lite__fastapi` and `express-crud__go-chi` eval pairs are not built.
- gRPC and message characterization cases return `not_implemented`. gVisor and OpenRewrite through Gradle have not run.
  Mirror resolution of new dependencies is a hook only: lockfile hashes and an SBOM are recorded, but a package whose hash
  differs is not refused.
- The composite with `sqlite` or `none` DB engines gives each service a private database (an in-memory database cannot be
  shared); use postgres or mysql to test a shared database.
- Images are referenced by tag; each run records the digest it used.
- Phase 2 is CLI/self-hosted only (P2-Q13); the hosted worker must not run it.
- Phase 0 accuracy on large real repositories is unmeasured.

## [0.2.0] - 2026-11-09

### Added
- Production Docker image (`docker/Dockerfile`): multi-stage, digest-pinnable base, non-root, read-only rootfs,
  OCI labels, project folder mount at `/project`.
- `MA_*` environment configuration (`migration_agent.config_env`): per-task models, custom endpoint, retries, budget, log level.
- Compose: `MA_*` pass-through, configurable model endpoint host for the egress proxy, `PROJECT_DIR` mount.
- Release tooling (`scripts/release.py`), CI workflow (tests, wheel check, image build, keyless cosign signing and SBOM on tags).
- Documentation: user guide, architecture, API reference, deployment guide.
- `migration_agent.__version__` from package metadata.
- `migration-agent --version`, `MA_*` config applied in the CLI, and `MA_LLM_API_BASE` honoured by the LLM client.
- Framework/schema/spec extractors, incremental runs and error recovery; review patches persist across analyze; stable edge IDs.

### Changed
- Package metadata (readme, classifiers); sdist now includes docs and docker files.

### Known gaps
- Image is built and smoke-tested locally (read-only rootfs, no network) but not yet digest-pinned, scanned or signed; CI does that on tag.

## [0.1.0]
- Phases A to C: ingest, extraction, analysis pipeline, Verifier, review server, resolutions, changelog.
