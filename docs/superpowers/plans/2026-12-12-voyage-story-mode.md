# The Voyage of Sawérigading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A story mode of seven race duels on a new sea-road map, from Luwuq to Cina, live at voyage.collective.eu.com.

**Architecture:** The Regatta's race rules (`src/race/rules/`) and race world (`src/race/world.ts`) are reused. Two seams
are opened in shared code: the island list behind `heightAt` can be swapped (`setIslands`), and the race world can be
handed a sea area and ship builders in place of the Dua Pulau islands and pinisi. Everything new lives in `src/voyage/`
(data, pure rules, the duel session, screens), built by its own Vite config and deployed by its own wrangler config.
Python prepares assets and source passages; C++ (WebAssembly) only if a phone measurement asks for it (Task 14).

**Tech Stack:** TypeScript, React 19, three.js 0.180, Vite 8, Vitest, Cloudflare Workers (static assets), Python 3 (Pillow).

**Spec:** `docs/superpowers/specs/2026-12-12-voyage-story-mode-design.md` (approved by Axelle 2026-12-12). Read it first.

## Global Constraints

- Nothing random: every person, ship, object and event comes from Kern 1939, Pelras, film v9, the Gallery, or the cards
  in `~/Apps/la-galigo/art/voyage-cards/set-flat/` (its README gives each card's source). Every story line carries `src`.
- No combat on screen or in text: no beheading, boarding, killing, heads, skins, slurs. A lost duel: "he bars your way".
- No Pip, Windfall, Dua Pulau town, brick or LEGO look in this mode.
- Names spelled as the cards: Sawérigading, Wélenréng, Wé Tenriabéng, I Wé Cudaiq, La Pananrang, Panrita Ugiq,
  La Ma'saguni, Jemmu ri Cina, I La Gongko, Banynyaq Paguling, La Tuppu Soloq To Apung, La Tuppu Gellang, La Togeng Tana,
  La Tenripulang, La Tenrinyiwiq, La Punna Langiq, Settia Bonga, La Dunrung Sereng, La Tanété, Luwuq, Cina.
- Credits (chart footer and ending): "The Voyage of Sawérigading is an English retelling from I La Galigo, the heritage
  of the Bugis people, after the manuscript NBG 188 (Colliq Pujié) and R. A. Kern's summaries (1939)."
- The Regatta (`/race/`), the bricks race and the home page behave exactly as before: `npm test` stays green.
- Story text is drafted by Claude and approved by Axelle per chapter. A chapter with `approved: false` shows on the chart
  as "coming soon" and cannot be played. Chapter 7's text stays empty until Kern p. 177 is read.
- Deploy is outward-facing: Task 13 stops before `wrangler deploy` and asks Axelle.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Branch `voyage`, from `main`.

## Review Focus

1. Site data blocked (`localStorage` throws or is null): the game still plays; progress just isn't kept. Test in Task 9.
2. One chapter after another without reloading: the old sea's islands, pads and meshes are gone and the heights are the
   new chapter's. Tests in Task 1 (heights) and Task 6 (dispose).
3. A phone held upright: the chart and story cards fit 375×667 with no text cut off. Check in Task 10.
4. The tab hidden or the phone locked mid-duel: the race pauses, as the Regatta does. Test in Task 8.
5. Chapter 5's penalty counts only the player's *first* touch, not the rival touching her. Test in Task 4.

---

### Task 1: The island list can be swapped

**Files:**
- Modify: `src/dua-pulau/world/terrain.ts`
- Test: `src/dua-pulau/world/terrain.test.ts` (create)

**Interfaces:**
- Produces: `Island.id: string` (was `"md" | "wf"`); `setIslands(list: Island[]): void` replaces the contents of the
  exported `ISLANDS` array in place (importers keep their reference) and empties the pads and clears lists;
  `resetIslands(): void` restores the two Dua Pulau islands; `nearestIsland(x: number, z?: number): Island` picks by
  distance when `z` is given (without it, today's `x < 0` rule, so callers are unchanged);
  `buildTerrain(box?: { w: number; d: number })` defaults to today's 580×360.

- [ ] **Step 1: Write the failing tests**

```ts
// terrain.test.ts
import { ISLANDS, heightAt, resetIslands, setIslands } from "./terrain";
const DUA = [[-125, 0], [125, 8], [0, 0], [-200, 60], [300, -150]] as const;
const RECORDED = [/* heightAt at DUA, recorded on main before this task, toFixed(4) */];
test("Dua Pulau heights are unchanged", () => {
  expect(DUA.map(([x, z]) => +heightAt(x, z).toFixed(4))).toEqual(RECORDED);
});
test("a swapped sea has the new islands and none of the old", () => {
  setIslands([{ id: "a", x: 0, z: 0, r: 50, peak: 10, seed: 1 }]);
  expect(heightAt(0, 0)).toBeGreaterThan(0);
  expect(heightAt(-125, 0)).toBeLessThan(-3.6);
  expect(ISLANDS).toHaveLength(1);
  resetIslands();
  expect(heightAt(-125, 0)).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run** `npx vitest run src/dua-pulau/world/terrain.test.ts`. Expected: FAIL, `setIslands` is not exported.
- [ ] **Step 3: Implement** `setIslands`, `resetIslands`, the wider `Island.id`, `nearestIsland(x, z?)` and `buildTerrain(box?)`.
- [ ] **Step 4: Run** `npx vitest run && npx tsc --noEmit`. Expected: all PASS, no type errors.
- [ ] **Step 5: Commit** `feat(world): islands behind heightAt can be swapped`

### Task 2: Chapters and sea areas

**Files:**
- Modify: `src/race/rules/types.ts` (add `ChapterId`; `Course.id: CourseId | ChapterId`)
- Create: `src/voyage/data/types.ts`, `src/voyage/data/chapters.ts`
- Test: `src/voyage/data/chapters.test.ts`

**Interfaces:**
- Produces:
  - `type ChapterId = "prologue" | "c1" | "c2" | "c3" | "c4" | "c5" | "c6" | "c7" | "ending"` (in `rules/types.ts`).
  - `type ShipId = "welenreng" | "war-plain" | "war-fleet" | "war-gellang" | "war-black" | "war-white" | "land-ship" | "war-settia"`.
  - `type RuleId = "fleet" | "night" | "first-touch" | "sky-turn"`.
  - `type SeaArea = { islands: Island[]; course: Course; sun: { elev: number; az: number } }`.
  - `type Chapter = { id: ChapterId; title: string; kern: string; place: string; card: string | null; rival: (Rival & { ship: ShipId }) | null; rules: RuleId[]; sea: SeaArea; turnLeg?: number; fleet?: Vec[]; approved: boolean }`.
  - `CHAPTERS: Chapter[]` in story order; `chapter(id: ChapterId): Chapter`.
- Values from the spec: c1 Banynyaq Paguling, day; c2 La Tuppu Soloq, dawn, `fleet` (6 positions along the course
  edges); c3 La Tuppu Gellang, daybreak, the longest course; c4 La Togeng Tana, `night` (sun elev below `NIGHT`, -5);
  c5 La Tenripulang, `first-touch`; c6 La Tenrinyiwiq, `night` then `sky-turn`, `turnLeg` = the leg after rounding the
  land-ship; c7 Settia Bonga, `night`. Cards: prologue `02`, c1 `14`, c2 `15`, c3 `16`, c4 `05`, c5 `06`, c6 `07`, c7 `17`,
  ending `18`. Rival pace c1 0.84 rising to c7 0.97 (c6's pace is set by Task 4). Every chapter `approved: false`.

- [ ] **Step 1: Write the failing tests:** `"nine chapters in story order"`; `"every course point is in water in its own
  sea"` (per chapter `setIslands(ch.sea.islands)`, each start/finish end and mark `heightAt < -3.6`, `resetIslands()` after);
  `"rival pace rises chapter by chapter"` (c1..c7 without c6, strictly rising); `"duel chapters name a rival and a card"`
  (c1..c7 have `rival`, and `card` in `05 06 07 14 15 16 17`).
- [ ] **Step 2: Run** `npx vitest run src/voyage/data`. Expected: FAIL (no module).
- [ ] **Step 3: Implement** the types and `CHAPTERS`; island layouts and courses (1–3 marks each) are the builder's, inside
  `buildTerrain`'s default box.
- [ ] **Step 4: Run** `npx vitest run && npx tsc --noEmit`. Expected: PASS (where Regatta code indexes `COURSES` by a
  course's id, type that id as `CourseId`).
- [ ] **Step 5: Commit** `feat(voyage): chapters and sea areas`

### Task 3: Story text from Kern, with sources

**Files:**
- Create: `scripts/voyage/kern_passages.py`, `src/voyage/data/story.ts`, `docs/voyage/STORY-REVIEW.md`
- Test: `src/voyage/data/story.test.ts`

**Interfaces:**
- Produces: `type StoryLine = { who: string; text: string; src: string }`;
  `type Beat = "intro" | "lookout" | "meeting" | "win" | "lose" | "outro"`;
  `STORY: Record<ChapterId, Partial<Record<Beat, StoryLine[]>>>`; `heldFor: Partial<Record<ChapterId, string>>`
  (c7: `"Kern p. 177 not yet read"`).

- [ ] **Step 1: Write** `kern_passages.py`: reads `~/Apps/la-galigo/sources/kern-1939/kern-1939-ocr.txt` (each line
  starts with its page number) and writes `docs/voyage/kern-passages.md` with one section per chapter: prologue and c1
  p. 172; c2 and c3 p. 173; c4 and c5 pp. 173–174; c6 pp. 174–176; c7 p. 176 (p. 177 missing); ending p. 178 and OCR lines
  249–258 (the bird). Run `python3 -I scripts/voyage/kern_passages.py`. Expected: nine sections; c7 notes p. 177 missing.
- [ ] **Step 2: Write the failing tests:** `"every line has a source"` (`src` names Kern, Pelras or film); `"no violence
  words"` (no line matches `/behead|head|kill|blood|skin|savage|slay|corpse/i`, so La Tenripulang is "of sky descent");
  `"chapter 7 is held"` (no c7 lines, `heldFor.c7` set); `"each duel has lookout, meeting, win and lose"`.
- [ ] **Step 3: Draft** `story.ts` from `kern-passages.md`: 2–4 plain English lines per beat; the twins said once, gently,
  in the prologue. Write `STORY-REVIEW.md` with every chapter's lines for Axelle.
- [ ] **Step 4: Run** `npx vitest run src/voyage/data`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(voyage): story text with sources (for review)`. **Then ask Axelle to approve, chapter by
  chapter;** set `approved: true` in `chapters.ts` only for the chapters she approves (one commit each time).

### Task 4: Chapter rules (pure)

**Files:**
- Create: `src/voyage/rules/chapterRules.ts`
- Test: `src/voyage/rules/chapterRules.test.ts`

**Interfaces:**
- Consumes: `Chapter` (Task 2); `WindField`, `makeField` (`race/rules/wind.ts`); `Boat` (`race/rules/race.ts`).
- Produces:
  - `FIRST_TOUCH_S = 5`; `faultOf(player: Boat, rival: Boat): "player" | "rival"` (whose bow is nearer the contact);
    `firstTouch(): { onBump(fault: "player" | "rival"): void; penalty(): number }`: `FIRST_TOUCH_S` if the first contact
    was the player's fault, else 0; never more than once.
  - `skyTurn(ch: Chapter, before: WindField): { turned(leg: number): boolean; fieldAt(leg: number): WindField; paceAt(leg: number): number }`:
    before `ch.turnLeg` the rival's pace is 1.06 (he cannot be caught); from it the wind's `from` turns 120° and his pace is 0.9.

- [ ] **Step 1: Write the failing tests:** `"only the player's first touch costs time"` (rival then player → 0; player
  first → 5; player twice → 5); `"the sky turns the wind at the turn leg"` (`turned(turnLeg - 1)` false, `turned(turnLeg)`
  true; `fieldAt(turnLeg).from` = `before.from` ± 120 mod 360; `paceAt` 1.06 then 0.9).
- [ ] **Step 2: Run** `npx vitest run src/voyage/rules`. Expected: FAIL.
- [ ] **Step 3: Implement** `chapterRules.ts`.
- [ ] **Step 4: Run** the same. Expected: PASS.
- [ ] **Step 5: Commit** `feat(voyage): chapter rules (first touch, sky turn)`

### Task 5: Ships

**Files:**
- Modify: `src/dua-pulau/world/galigo.ts` (`buildWarBoat(opts?: { sail?: number; hull?: number; rail?: number })`, defaults are today's colours)
- Create: `src/voyage/ships.ts`
- Test: `src/voyage/ships.test.ts`

**Interfaces:**
- Produces: `buildLandShip(): Built` (card 07: a hull many times a pinisi's length, an earthen deck with tamarind trees,
  a cockpit ring, a stilt palace with crossed ridge finials, tripod masts with patola sails); `LAND_SHIP_ROCK: Rock` (its
  capsule in the ship's own frame); `shipFor(id: ShipId): () => Built` (`welenreng` → `buildWelenrengShip`; `war-*` →
  `buildWarBoat` with colours: `war-plain` default, `war-black` all `0x15161a`, `war-white` sails `0xf2efe6`, the others
  from their card's cloth colour).

- [ ] **Step 1: Write the failing tests:** `"every ship id builds"` (each returns `boat` and at least one sail);
  `"the black ship is black"` (every sail colour of `war-black` has luminance < 0.08); `"the land-ship is far bigger than
  a pinisi"` (bounding-box length > 4 × 28).
- [ ] **Step 2: Run** `npx vitest run src/voyage/ships.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Each builder's comment names its reference (card, film 10b, Pelras), as `galigo.ts` does.
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS; the Dua Pulau tests are unchanged.
- [ ] **Step 5: Commit** `feat(voyage): rival ships and the land-ship`

### Task 6: The lean sea area

**Files:**
- Create: `src/voyage/sea.ts`
- Test: `src/voyage/sea.test.ts`

**Interfaces:**
- Consumes: `setIslands`, `resetIslands`, `buildTerrain`, `buildShore`, `scatter` (Task 1); `SeaArea` (Task 2); `LAND_SHIP_ROCK` (Task 5).
- Produces: `type RaceIsles = Pick<Isles, "rocks" | "near2" | "update" | "lighten">`;
  `buildSea(stage: Stage, area: SeaArea, extra?: { landShipAt?: Pose; fleet?: Vec[] }): RaceIsles & { dispose(): void }`:
  sets the islands, adds terrain, shore and beach trees (no town, huts or pier); `rocks` hold the land-ship's capsule and
  the fleet boats when given; `dispose()` removes and frees every mesh it added and calls `resetIslands()`.

- [ ] **Step 1: Write the failing test** `"dispose leaves nothing behind"`: build into a bare scene, `dispose()`, the
  scene has as many children as before and `ISLANDS` is Dua Pulau again.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement** `buildSea`.
- [ ] **Step 4: Run** `npx vitest run src/voyage`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(voyage): sea areas without the town`

### Task 7: The race world takes a sea and ships

**Files:**
- Modify: `src/race/world.ts`

**Interfaces:**
- Consumes: `RaceIsles` (Task 6).
- Produces: `createRaceWorld(canvas, opts)` gains `sea?: { isles(stage: Stage): RaceIsles & { dispose(): void }; sun: { elev: number; az: number } }`
  (when given: no `buildIsles`, the sun set from `sun`); `vessel(id, opts)` gains `build?: () => Built` (overrides
  `design`); `dispose()` also disposes the sea.

- [ ] **Step 1:** Make the change. The Regatta passes neither option, so its path is untouched.
- [ ] **Step 2: Run** `npx vitest run && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 3: Check by eye:** `npm run dev`, open `/race/`: the Regatta looks and sails as before.
- [ ] **Step 4: Commit** `feat(race): the race world can be handed a sea and ship builders`

### Task 8: The duel session

**Files:**
- Create: `src/voyage/duel.ts`
- Test: `src/voyage/duel.test.ts`

**Interfaces:**
- Consumes: `createRace`, `moveFor`, `gridFor`, `recover` (`race/rules/race.ts`); the rival helms (`race/rules/rivals.ts`);
  `recorder`, `poseAt`, `Run` (`race/rules/ghost.ts`); Tasks 2, 4, 6, 7.
- Produces: `type DuelResult = { won: boolean; time: number; rivalTime: number | null; penalty: number }`;
  `createDuel(world: RaceWorld, ch: Chapter, mode: Mode, ghost: Run | null): { begin(): void; pause(on: boolean): void; recover(): void; leg(): number; onFinish(cb: (r: DuelResult, run: Run) => void): void; dispose(): void }`.
  The player sails `welenreng`, the rival his `ship`; c2's fleet are obstacles, not racers. The prologue and ending have
  no rival: a solo sail, won by finishing (`rivalTime: null`). Won = the player finishes
  first with `penalty` added to her time. A hidden tab calls `pause(true)`, as the Regatta's App does.

- [ ] **Step 1: Write the failing tests** (headless, like `race/rules/rivals.test.ts`): `"each duel rival finishes its
  course"` (c1..c7, Easy and Sailing, never on ground: `heightAt < -1.5`); `"chapter 6 cannot be won before the sky
  turns"` (the dev autopilot at pace 1 is behind the rival when `leg()` reaches `turnLeg`) and `"can be won after"`
  (the autopilot finishes first); `"a hidden tab pauses the duel"` (with `document.hidden` true and `visibilitychange`
  dispatched, race time does not advance over 1 s of steps).
- [ ] **Step 2: Run** `npx vitest run src/voyage/duel.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `duel.ts`, with `firstTouch` (c5) and `skyTurn` (c6) from Task 4.
- [ ] **Step 4: Run.** Expected: PASS. If a rival grounds, move its course or numbers in `chapters.ts`.
- [ ] **Step 5: Commit** `feat(voyage): duels`

### Task 9: Saving progress

**Files:**
- Create: `src/voyage/save.ts`
- Test: `src/voyage/save.test.ts`

**Interfaces:**
- Consumes: `Kv` (`race/rules/store.ts`), `Run`, `DuelResult` (Task 8).
- Produces: `openVoyage(kv: Kv | null): { reached(): ChapterId; best(id: ChapterId, mode: Mode): number | null; ghost(id: ChapterId, mode: Mode): Run | null; record(id: ChapterId, mode: Mode, r: DuelResult, run: Run): void }`.
  Key `voyage:v1`. A win moves `reached` to the next chapter.

- [ ] **Step 1: Write the failing tests:** `"a win opens the next chapter"`; `"a better time replaces the best and its
  ghost, a worse one does not"`; `"no storage: plays, keeps nothing"` (`openVoyage(null)` and a `Kv` whose methods throw
  both work and report `prologue` and null).
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(voyage): saved progress`

### Task 10: Screens: chart, story cards, crew, credits

**Files:**
- Create: `voyage/index.html`, `src/voyage/main.tsx`, `src/voyage/App.tsx`, `src/voyage/Chart.tsx`,
  `src/voyage/StoryCard.tsx`, `src/voyage/Aboard.tsx`, `src/voyage/voyage.css`, `src/voyage/chartView.ts`,
  `scripts/voyage/prepare_assets.py`
- Create (generated): `public/voyage/cards/*.webp`, `public/voyage/chart.webp`, `public/voyage/theme.m4a`
- Test: `src/voyage/chartView.test.ts`

**Interfaces:**
- Consumes: Tasks 2, 3, 8, 9; the Regatta's `Hud`, `Pause`, `device`, `sfx`.
- Produces: `chartView(chapters: Chapter[], save: ReturnType<typeof openVoyage>): { id: ChapterId; state: "done" | "next" | "locked" | "soon"; best: number | null }[]`
  (`soon` = not approved). Flow: chart → intro / lookout → meeting → duel (Hud) → win or lose → chart. "Who's aboard"
  shows cards 09–13 and the rivals met so far; the credits line from Global Constraints.

- [ ] **Step 1: Write** `prepare_assets.py` (Pillow): the 18 set-flat cards to WebP, 900 px on the long side, as
  `public/voyage/cards/NN-name.webp`; `~/Apps/la-galigo/art/concept/map/v6/map-v6-b.png` to `public/voyage/chart.webp`
  at 1600 px wide; copies `~/Apps/repos/marea-dvipa/public/gallery/music/i-la-galigo-theme.m4a` to
  `public/voyage/theme.m4a`. Run `python3 -I scripts/voyage/prepare_assets.py`. Expected: 18 cards, chart and theme written.
- [ ] **Step 2: Write the failing tests** for `chartView`: `"the next chapter glows"`, `"later ones are locked"`,
  `"an unapproved chapter says soon and is never next"`.
- [ ] **Step 3: Run.** Expected: FAIL. **Step 4: Implement** `chartView` and the screens (stops as SVG over the chart image).
- [ ] **Step 5: Run** `npx vitest run src/voyage`. Expected: PASS.
- [ ] **Step 6: Check by eye** at 1440×900 and 375×667 (Chrome device mode): chart, every card and the Hud fit, no text cut off.
- [ ] **Step 7: Commit** `feat(voyage): chart, story cards and crew`

### Task 11: Night chapters and the rainbow

**Files:**
- Create: `src/voyage/rainbow.ts`
- Modify: `src/voyage/duel.ts`

**Interfaces:**
- Produces: `addRainbow(scene: THREE.Scene, from: Vec, to: Vec): { show(t: number): void; dispose(): void }`: a seven-band
  arc (red, orange, yellow, green, blue, indigo, violet) from the sky onto the Wélenréng, fading in over 2 s. `duel.ts`
  calls it, and shows card 08 with its story line, the first time `skyTurn.turned(leg())` is true.

- [ ] **Step 1: Implement.** The night chapters already take their light from each chapter's `sun` (Task 2).
- [ ] **Step 2: Check by eye:** c4 (the black ship readable against the moonlit sea) and c6 (the rainbow lands on the
  ship at the turn, card 08 shows, the wind arrow swings).
- [ ] **Step 3: Run** `npx vitest run`. Expected: PASS. **Step 4: Commit** `feat(voyage): night and the sky's help`

### Task 12: Phone performance check

**Files:** `docs/voyage/PERF.md` (create).

- [ ] **Step 1:** On a mid-range phone, or Chrome at 4× CPU throttle, 375×667, quality `medium`: play c1 and c6 for 60 s
  each. Pass: median frame ≤ 22 ms, sea-area load ≤ 3 s.
- [ ] **Step 2:** Record the numbers in `PERF.md`. If both pass, skip Task 14.

### Task 13: Build and deploy to voyage.collective.eu.com

**Files:**
- Create: `vite.voyage.config.ts`, `wrangler.voyage.jsonc`
- Modify: `package.json` (scripts `build:voyage`, `deploy:voyage`)

**Interfaces:**
- `vite.voyage.config.ts`: React plugin only; input `voyage/index.html`; `outDir: "dist-voyage"`; the page served at `/`.
- `wrangler.voyage.jsonc`: `name: "pinisi-voyage"`, assets only (`assets.directory: "./dist-voyage"`,
  `not_found_handling: "single-page-application"`), `routes: [{ "pattern": "voyage.collective.eu.com", "custom_domain": true }]`.

- [ ] **Step 1:** Add both files and the scripts (`build:voyage`: `tsc --noEmit && vite build -c vite.voyage.config.ts`;
  `deploy:voyage`: `npm run build:voyage && wrangler deploy -c wrangler.voyage.jsonc`).
- [ ] **Step 2: Run** `npm run build:voyage`. Expected: `dist-voyage/index.html` and the voyage assets. Then `npm run build`
  (the main site) still succeeds, with no voyage page in its output.
- [ ] **Step 3:** `npx vite preview -c vite.voyage.config.ts`: the chart loads at `/` and an approved chapter plays.
- [ ] **Step 4: Commit** `build(voyage): own build and Worker for voyage.collective.eu.com`
- [ ] **Step 5: Stop and ask Axelle** before `npm run deploy:voyage` (it publishes the site). After her yes, deploy and
  open https://voyage.collective.eu.com to check the chart and one chapter.

### Task 14 (only if Task 12 fails): the heightfield in C++ / WebAssembly

**Files:**
- Create: `native/heightfield.cpp`, `scripts/voyage/build_wasm.sh`, `src/voyage/heightWasm.ts`
- Test: `src/voyage/heightWasm.test.ts`

**Interfaces:**
- Produces: `loadHeightfield(): Promise<{ heightAt(x: number, z: number): number; grid(box: { x: number; z: number; w: number; d: number }, step: number): Float32Array }>`:
  the same `islandHeight` and `fbm` as `terrain.ts`, compiled with Emscripten (`-O3 -sMODULARIZE`), used by `buildSea`
  for the terrain and shore grids only.

- [ ] **Step 1: Write the failing test** `"matches heightAt within 1e-4"` at 10,000 points over each chapter's sea.
- [ ] **Step 2:** Implement and build (`bash scripts/voyage/build_wasm.sh`). **Step 3: Run** the test. Expected: PASS.
- [ ] **Step 4:** Repeat Task 12 and record in `PERF.md`. **Step 5: Commit** `perf(voyage): heightfield in WebAssembly`

## Outside the code

- Get Kern 1939 p. 177 (the Leiden scan of the catalogue), then write chapter 7's text (Task 3 again, for c7).
- Axelle approves each chapter's text (Task 3) before it shows as playable.
