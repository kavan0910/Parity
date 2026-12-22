# Landing page

The public page at `/` (`app/page.tsx`). One idea carries it: **the second span**. You do not close a bridge people are
using. You build the new one beside it, prove it carries the same load, then move the traffic. The old granite viaduct is
the legacy app, the orange one is the migrated app, and seen from above the two decks are an equals sign.

Granite is only ever the old app and orange (`--span`) only the new one, progress or what is live. Orange is never an error
(`--danger` is crimson) and never a plain button at rest.

```bash
npm run dev:mock      # the page needs no backend
```

## Files

| File | What it does |
|---|---|
| `app/page.tsx` | The page: copy, section order, JSON-LD. FAQ, steps and paths come from `lib/site.ts`. |
| `app/landing.css` | Layout of the page. Colours, type classes and tokens come from `app/globals.css`. |
| `components/landing/span/scene.ts` | The three.js scene. A pure function of a beat from 0 to 6, so it plays backwards and any frame can be captured. |
| `components/landing/span/glsl.ts` | Sky, fog and noise shared by the scene's shaders. |
| `components/landing/span/stills/` | Frames of the scene (landscape and portrait), plus `share.jpg` for the social image. |
| `components/landing/Stage.tsx` | `Stage`: turns scroll into a beat, drives the scene, the chapter copy and the labels that hang in it. `NightBay`: the closing scene. |
| `components/landing/Motion.tsx` | Smooth scroll and every scroll effect below the stage (Lenis, GSAP ScrollTrigger, SplitText). |
| `components/landing/Evidence.tsx` | Pick a business rule, see the lines it cites. |

## The beats

0 hero, in fog · 1 understand, the fog lifts · 2 approve, the tags are signed · 3 migrate, the new span is built ·
4 prove, overhead · 5 cut over, requests move across. `told(b)` in `scene.ts` gives the numbers the labels show, so the
labels and the picture cannot disagree. Copy timing is `SHOW` in `Stage.tsx`; camera keys are `WIDE` and `TALL` in `scene.ts`.

## Day and night

The page follows the site theme (the system's, or the choice saved by the toggle in the bar). Light is the bay by day, dark is
the same story by moonlight (`MOON` in `scene.ts`), with lamps that come on as each new span is built. On a theme change
`Stage.tsx` rebuilds the scene in the new light before the next paint, or when it is next on screen. The closing scene
(`finale`) is night in both themes. In stills mode CSS picks the day or `-dark` frame.

## Live or still

`STAGE_BOOT` in `boot.ts` runs before first paint (from `app/layout.tsx`) and sets `data-stage` on `<html>`:

* `live`: one pinned scene, driven by scroll.
* `still`: the same copy as a sequence of screens, each with its own frame. Used for reduced motion, save-data, no WebGL,
  low-end touch devices and short windows. A lost WebGL context switches to it as well. Without JavaScript the page is this.

## New stills

After changing the scene, capture the frames again: mount `createSpan(canvas)` on a temporary page, call `set(beat)` then
`frame()`, and save a screenshot. Landscape is 1680 x 1050, portrait 774 x 1620, `share.jpg` 1200 x 630. Beats: fog 0,
understand 1.5, approve 2.5, migrate 3.62, prove 4.7, cutover and share 5.9; the `-dark` frames are the same beats with
`{ night: true }`; `night` is `{ night: true, finale: true }` at 5.9. Every still is WebP, quality 80.

## Motion attributes

`Motion.tsx` picks these up. None run under reduced motion, and the markup is the end state.

| Attribute | Effect |
|---|---|
| `data-split` | A heading's lines rise out of a mask |
| `data-rise` | The group's children arrive one after the other |
| `data-deck` | A bar is laid from left to right |
| `data-arch` | A stack's arch is drawn, then the new name settles |
| `data-count="24"` | Counts up once; `data-dec`, `data-pre`, `data-suf` format it |
| `data-pairs-run` | The migrated half of the 24 cases lands as you scroll |
| `data-dots` | Dots appear in order |

## Rules

* Only figures that were measured, only code that exists, with its real line numbers. The 24 cases come from a straight port of
  the Express sample, and the copy says so. The bridges are labelled as an illustration.
* Do not import from `app/(app)` or `app/(auth)`: the static build (`scripts/build-pages.sh`) leaves those folders out.
* Import images as modules, never by a `/path`: the static site lives under a base path.
* `motion` (the React library) is for the signed-in app; keep it out of this page's bundle.

## Share image font

`span/mona-sans-og.ttf` holds only the letters used in `app/opengraph-image.tsx` (Mona Sans, SIL Open Font License, weight 560, width 114). If those words change, make a new subset with fontTools, or the new letters will be missing.
