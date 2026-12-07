# The Crew · Projects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Members of The Crew start and run Design Thinking projects (Brighton & Hove first) through six stages, with players and makers sharing the community, lead-approved joining, safe resident evidence, email sign-in links, and a Projects dashboard in the Team view.

**Architecture:** Pure rules live in `src/crew/logic/*.ts` (tested with Vitest, shared by Worker and tests). The Worker gets a new `worker/crew-projects.ts` (member + team project routes) and `worker/crew-mail.ts` (sign-in links), called from `worker/crew.ts`. D1 migrations `0005` (schema) and `0006` (demo seed). The member UI is new LEGO.js bricks in `src/crew/bricks/`. The Next.js Team view (`~/Apps/crew-team`) reads new `/api/crew/team/projects*` routes.

**Tech Stack:** Cloudflare Workers + D1 (SQLite, foreign keys on), TypeScript, Vitest, LEGO.js (`@polight/lego`, `npm run crew:bricks`), Vite; Next.js 16 on OpenNext/Workers for the Team view.

**Spec:** `docs/superpowers/specs/2026-12-07-crew-projects-design.md` (read it first; this plan argues from it). Research: `~/reports/Design Thinking stages for teams.md`.

## Global Constraints

- Every new table has `is_demo INTEGER NOT NULL DEFAULT 0`; demo rows never count or show as real; a row created by a member inherits `is_demo` from the member (`me.is_demo`).
- Stage keys and labels, in order: `empathise` Empathise, `define` Define, `ideate` Ideate, `prototype` Prototype, `test` Test, `implement` Implement.
- Project status: `active | paused | closed | done`. Kind: `community | game`. Participation: `inform | consult | involve | co-design | co-produce | empower`. Area default `"Brighton & Hove"`.
- Roles: `lead | interviewer | note-taker | maker | test-lead | member`; one role per member per project.
- Limits: title 80, Hill 280, challenge 600, area 60, move reason 280, playback 600, join note 280, skills 200, wants 200, item body 600, host name 80, URLs 300 (`https?://` or `/`).
- No points, progress bars or idea counts as progress (anti-goal). No resident names or contacts stored. No LEGO/LEGOLAND names, logos or minifigures.
- Server validates every limit (`validate.ts` pattern: return `{ ok, value } | { ok, error }` with a human sentence).
- Copy is plain British English; brick-signage look (`shared.css`, Fredoka); AA contrast, labelled controls, visible focus, reduced motion.
- Nothing is pushed, deployed, or migrated remotely without the user's explicit go at that moment (Task 13 asks).

## Review Focus

1. A non-member (or a member who isn't on the project) asking for members-only project content (evidence, participants, test rounds, grid notes, findings) must get it omitted or 403, never the data. → `canSee` tests in Task 3 and smoke section `projects` in Task 5.
2. Withdrawing a participant must remove every evidence item and grid note linked to them, including from POV links. → Task 5 smoke.
3. Demo and real must never mix on writes: a demo member writing to a real project, or the team acting on a real row with `?demo=1`, must fail. → Task 1 and Task 5 smoke.
4. A lead (or safeguarding lead) leaving The Crew is blocked with the list of projects; a removed lead pauses the project. → Task 6 and Task 7 smoke.
5. Sign-in link reuse, expiry and an unknown email must all answer the same neutral way, and a used or expired link must not sign in. → Task 8 tests and smoke.

---

### Task 1: Team write routes respect demo mode

**Files:**
- Modify: `worker/crew.ts` (team(): `POST /waves`, `POST /reports/:id`)
- Create: `scripts/crew-smoke.mjs` (HTTP smoke runner used by later tasks)

**Interfaces:**
- Produces: `node scripts/crew-smoke.mjs <section…>` against `CREW_BASE` (default `http://localhost:5288`); helpers `join(name, opts) -> { cookie, member }` (posts `/api/crew/join` with `token: "XXXX.DUMMY.TOKEN.XXXX"`, `adult: true`; local `.dev.vars` uses Turnstile's always-pass test secret), `team(path, opts)` (no token on localhost: `ADMIN_DEV_BYPASS`), `expect(cond, label)`; exits non-zero on first failure. Later tasks add sections.

- [ ] **Step 1:** Write section `demo-writes`: with `?demo=1`, `POST /team/waves` creates a wave visible in `GET /team/waves?demo=1` and not in `GET /team/waves`, and does not close the real open wave. `POST /team/reports/<real report id>?demo=1` → 404.
- [ ] **Step 2:** Run `npm run db:migrate:local && npm run dev` (other shell), then `node scripts/crew-smoke.mjs demo-writes`. Expected: FAIL (wave lands as real).
- [ ] **Step 3:** In `POST /waves` insert with `is_demo = demo` and close only `status='open' AND is_demo = demo`. In `POST /reports/:id` select with `AND is_demo = ?` so other-mode ids are 404.
- [ ] **Step 4:** Re-run the section. Expected: PASS.
- [ ] **Step 5:** Commit `fix(crew): team wave and report actions stay inside demo or real`.

### Task 2: Schema migration 0005

**Files:**
- Create: `migrations/0005_crew_projects.sql`

**Interfaces:**
- Produces:
  - `crew_members` + `is_player INTEGER NOT NULL DEFAULT 1`, `is_maker INTEGER NOT NULL DEFAULT 0`, `skills TEXT NOT NULL DEFAULT ''`, `wants TEXT NOT NULL DEFAULT ''`, `email_confirmed_at TEXT`.
  - `crew_projects(id, created_at, updated_at, title, hill, challenge, area DEFAULT 'Brighton & Hove', kind CHECK, participation CHECK, host_name, host_url, stage CHECK six keys DEFAULT 'empathise', status CHECK DEFAULT 'active', lead_id → crew_members ON DELETE SET NULL, safeguarding_lead_id → crew_members ON DELETE SET NULL, facilitators_checked INTEGER DEFAULT 0, vote_round INTEGER DEFAULT 1, wave_id → crew_waves ON DELETE SET NULL, ended_at TEXT, is_demo)`.
  - `crew_project_members(project_id → projects CASCADE, member_id → members CASCADE, role CHECK six roles, joined_at, PRIMARY KEY(project_id, member_id))`.
  - `crew_join_requests(id, project_id CASCADE, member_id CASCADE, role, note, status CHECK('pending','accepted','declined') DEFAULT 'pending', created_at, decided_at, is_demo)` + partial unique index on `(project_id, member_id) WHERE status = 'pending'`.
  - `crew_moves(id, project_id CASCADE, from_stage, to_stage, kind CHECK('stage','pause','close','reopen','done'), reason, member_id → members SET NULL, created_at, is_demo)`.
  - `crew_participants(id, project_id CASCADE, code, is_child INTEGER, consent_how CHECK('written','spoken'), consent_on TEXT, parent_consent INTEGER DEFAULT 0, retain_until TEXT, withdrawn_at TEXT, created_by → members SET NULL, is_demo, UNIQUE(project_id, code))`.
  - `crew_items(id, project_id CASCADE, stage, kind CHECK('evidence','pov','hmw','idea','prototype','test_round','grid_note','finding','handover'), body, data TEXT NOT NULL DEFAULT '{}' (JSON), parent_id → crew_items CASCADE, participant_id → crew_participants CASCADE, member_id → members SET NULL, hidden_at, created_at, is_demo)`.
  - `crew_item_links(from_id → items CASCADE, to_id → items CASCADE, PRIMARY KEY(from_id, to_id))`.
  - `crew_votes(project_id CASCADE, round INTEGER, item_id → items CASCADE, member_id → members CASCADE, dots INTEGER CHECK(dots BETWEEN 1 AND 3), PRIMARY KEY(project_id, round, item_id, member_id))`.
  - `crew_playbacks(id, project_id CASCADE, member_id → members SET NULL, learned, decided, next, role_wanted (NULL or a role), stage, hidden_at, created_at, is_demo)`.
  - `crew_signin_tokens(token_hash PRIMARY KEY, member_id CASCADE, email, purpose CHECK('confirm','signin'), expires_at, used_at, created_at)`.
  - `crew_reports` rebuilt (SQLite can't alter a CHECK): `target_type IN ('post','feedback','item','playback')`; copy rows; drop; rename; recreate index `crew_reports_status`.
  - Existing members keep `activated_at`; existing rows get `is_player = 1` by default. No other backfill.
- Indexes: items(project_id, stage), moves(project_id, created_at), playbacks(created_at DESC), join_requests(project_id, status), participants(retain_until).

- [ ] **Step 1:** Write the migration, with a header comment in the style of 0003 explaining demo handling and that author columns go NULL on leave (shown as "Former member").
- [ ] **Step 2:** Run `npm run db:migrate:local`. Expected: 0005 applies; `npx wrangler d1 execute creative-dev-portfolio --local --command "SELECT count(*) FROM crew_reports"` equals the count before.
- [ ] **Step 3:** Run `npm run cf-typegen && npm run build`. Expected: passes.
- [ ] **Step 4:** Commit `feat(crew): projects schema (stages, members, items, participants, playbacks, sign-in tokens)`.

### Task 3: Project rules (pure logic)

**Files:**
- Create: `src/crew/logic/projects.ts`, `src/crew/logic/projects.test.ts`
- Modify: `src/crew/logic/validate.ts`, `src/crew/logic/crew.test.ts`

**Interfaces:**
- Produces (`projects.ts`):
  - `STAGES: { key: StageKey; label: string; diamond: "widen" | "narrow" | "widen→narrow"; holds: string }[]` (six, order above); `type StageKey`.
  - `ROLES`/`type Role`, `PARTICIPATION`, `KINDS`, `STATUSES`.
  - `canMove(from: StageKey, to: StageKey): boolean` — to any earlier stage, or exactly the next stage; never the same stage.
  - `exitHints(stage: StageKey, items: HintItem[], votesThisRound: number): { ok: boolean; text: string }[]`, `HintItem = { kind: string; data: Record<string, unknown>; links: number }`. Per spec table: empathise — each quadrant (`data.quadrant` says/thinks/does/feels) has ≥1 evidence, every evidence has `data.source`; define — ≥1 pov with links ≥1, ≥1 hmw with all five `data.checks` true; ideate — votesThisRound ≥1 and ≥1 idea with `data.chosen` and `data.reason`; prototype — ≥1 prototype with 5–15 `data.steps` and `data.trialRun === true`; test — every finding has `data.decision` in keep/change/drop/investigate (and ≥1 finding); implement — ≥1 handover with `data.link` and `data.shareBack === true`.
  - `type Viewer = "public" | "crew" | "project"`; `MEMBERS_ONLY_KINDS = ["evidence","test_round","grid_note","finding"]`; `canSee(kind: string, viewer: Viewer): boolean` (public sees nothing beyond the list).
  - `canAddParticipant(p: { is_child: boolean; parent_consent: boolean }, project: { safeguarding_lead_id: string | null; facilitators_checked: boolean }): string | null` — error sentence or null.
  - `retainUntil(endedAt: string | null, consentOn: string): string` — ISO date 12 months after `endedAt` if set, else after `consentOn`.
  - `stalled(lastActivity: string, now: Date): boolean` — more than 14 days.
  - `votesLeft(used: number): number` — `max(0, 3 − used)`.
- Produces (`validate.ts`): `checkProject`, `checkMove({ to?, kind?, reason })`, `checkJoinRequest({ role, note })`, `checkItem(kind, body)` with per-kind `data`: evidence {quadrant, source interview|observation|playtest|survey|desk, url?}; pov {user, need, insight}; hmw {checks: boolean[5]}; idea {}; prototype {link?, fidelity paper|clickable|working|wizard, steps: string[] 5–15, question, trialRun}; test_round {date, participants 1–50, questions: string[] 1–10}; grid_note {cell likes|criticisms|questions|ideas, answers?: boolean[]}; finding {decision?}; handover {to, date, link, shareBack, shareBackNote}. `checkPlayback`, `checkParticipant`, `checkMaker({ skills, wants })`. `checkJoin` gains `plays: boolean`, `makes: boolean` (at least one true; missing `plays` defaults to true so existing tests pass) plus `skills`, `wants`. `checkReport` accepts `item` and `playback`.

- [ ] **Step 1:** Write failing tests in `projects.test.ts`:
  - `canMove("test","define")` true; `canMove("define","prototype")` false; `canMove("ideate","prototype")` true; `canMove("ideate","ideate")` false.
  - `exitHints("empathise", [says, thinks, does evidence with sources], 0)` contains a not-ok hint whose text includes "Feels".
  - `canSee("evidence","crew")` false; `canSee("evidence","project")` true; `canSee("idea","public")` false; `canSee("idea","crew")` true.
  - `canAddParticipant({is_child:true,parent_consent:true},{safeguarding_lead_id:null,facilitators_checked:false})` is a string; with lead set and checked → null; child without parent consent → string.
  - `retainUntil("2026-12-01T00:00:00Z","2026-06-01")` = `"2027-12-01"`; `retainUntil(null,"2026-06-01")` = `"2027-06-01"`.
  - `stalled` true at 15 days, false at 13.
  - `checkProject` rejects an 81-char title; `checkItem("prototype", 4 steps)` error; `checkItem("hmw", 4 checks)` error; `checkMove({to:"define", reason:""})` error; `checkJoin({...good, plays:false, makes:false})` error containing "at least one"; `checkReport({targetType:"item",…})` ok.
- [ ] **Step 2:** Run `npx vitest run src/crew/logic`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `projects.ts` and the `validate.ts` additions.
- [ ] **Step 4:** Run `npx vitest run src/crew/logic`. Expected: PASS, old tests included.
- [ ] **Step 5:** Commit `feat(crew): stage, visibility, safeguarding and validation rules for projects`.

### Task 4: Two quest tracks and split health

**Files:**
- Modify: `src/crew/logic/quests.ts`, `src/crew/logic/health.ts`, `src/crew/logic/crew.test.ts`, `worker/crew.ts` (`Member`, `member()`, `join()`, `tick`, `questsDone`, `/team/health`)

**Interfaces:**
- `QUESTS` entries gain `track: "player" | "maker" | "both"`; new keys `join_project` ("Join a project": "Ask to join a project and get accepted.") and `contribute` ("Add your first contribution": "Add evidence, an idea, a vote, a prototype or a test round."), maker track, not self-report; `hello` is `both`. `questsFor(member: { is_player: boolean; is_maker: boolean })`. `isActivated(done: Iterable<string>, member)` — true when every quest of at least one chosen track is done.
- `MemberRow` gains `is_player`, `is_maker`; `Health` gains `players`, `playersActivated`, `makers`, `makersActivated`.
- Worker: `join()` stores `is_player`, `is_maker`, `skills`, `wants`; `tick` uses `isActivated(done, me)` and never clears `activated_at`; export `tick`.

- [ ] **Step 1:** Tests: maker with hello+join_project+contribute is activated; player-only with those is not; player track activates as before; `health()` counts makers and players separately.
- [ ] **Step 2:** Run `npx vitest run src/crew/logic`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests and `npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(crew): player and maker welcome tracks; health split by track`.

### Task 5: Member project routes

**Files:**
- Create: `worker/crew-projects.ts`
- Modify: `worker/crew.ts` (dispatch `/projects*` and `/me/work`; `GET /projects` before the member check), `src/crew/api.js`, `scripts/crew-smoke.mjs` (section `projects`)

**Interfaces:**
- Consumes: Task 3 rules, Task 2 tables, `tick` from `worker/crew.ts`.
- Routes (errors `{ error }` with 400/401/403/404/409):
  - `GET /projects` (public) → `{ projects: [{ id, title, hill, area, kind, stage, status, members, lastPlayback }] }`; demo rows only for demo members, real rows otherwise.
  - `POST /projects` (member with `is_maker`) → creator is lead (`crew_project_members` role `lead`) → `{ id }` 201.
  - `GET /projects/:id` (member) → `{ project, viewer, role, members, requests (lead only), moves, items (filtered by canSee), links, votes: { round, mine, left, totals }, participants (project only), hints, playbacks }`.
  - `PATCH /projects/:id` (lead) → title, hill, challenge, area, participation, host, safeguarding lead (must be a project member), facilitators_checked, wave_id (game projects; any wave of the same is_demo).
  - `POST /projects/:id/requests` `{ role, note }` (member not on project) → 201; a pending one already → 409.
  - `POST /projects/:id/requests/:rid` (lead) `{ decision: "accept"|"decline", role? }` → accept inserts membership and ticks `join_project` for the requester.
  - `POST /projects/:id/members/:mid` (lead) `{ role }` (not `lead`); `DELETE /projects/:id/members/:mid` (lead removes, or self leaves; the lead → 409 "Hand the lead to someone first.").
  - `POST /projects/:id/lead` (lead) `{ memberId }` → hands lead to a project member (old lead becomes `member`).
  - `POST /projects/:id/moves` (lead) `{ to, reason }` (`canMove`) or `{ kind: "pause"|"close"|"reopen"|"done", reason }`; close/done set `ended_at` and recompute participants' `retain_until`; reopen clears `ended_at`.
  - `POST /projects/:id/items` (project member) `{ kind, body, data, parentId?, participantId?, links?: string[] }` → stage = project's current stage; ticks `contribute`.
  - `PATCH /projects/:id/items/:iid` (author or lead) → updates `data` (chosen + reason, decision, trialRun, shareBack).
  - `POST /projects/:id/votes` `{ itemId, dots }` (project member; total this round ≤ 3 via `votesLeft`); ticks `contribute`. `POST /projects/:id/votes/next-round` (lead).
  - `POST /projects/:id/participants` (project member) → `canAddParticipant`, `retainUntil`. `POST /projects/:id/participants/:pid/withdraw` → deletes the participant row (its items cascade). `DELETE /projects/:id/participants/:pid` (lead).
  - `GET /me/work` → `{ projects: [{ id, title, roles, stages, decisions, playbacks, handovers }] }` (also the later export shape).
- Names: `CASE WHEN m.id IS NULL OR m.removed_at IS NOT NULL THEN 'Former member' ELSE m.display_name END`.
- A member may touch only projects with their own `is_demo`; otherwise 404.

- [ ] **Step 1:** Smoke section `projects`: maker A creates a project; player-only B → 403 on create; maker C requests to join as interviewer, A accepts; C adds evidence; outsider D sees the project without `participants` and evidence; D `POST items` → 403; A moves empathise→ideate → 400, empathise→define with reason → 200; child participant without safeguarding lead → 400 with sentence; withdrawing a participant removes its evidence (count before/after).
- [ ] **Step 2:** Run `node scripts/crew-smoke.mjs projects`. Expected: FAIL.
- [ ] **Step 3:** Implement `worker/crew-projects.ts`; extend `api.js` with `projects.{list,get,create,update,request,decide,setRole,removeMember,handLead,move,addItem,updateItem,vote,nextRound,addParticipant,withdraw,deleteParticipant}`, `myWork`.
- [ ] **Step 4:** Run the smoke section and `npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(crew): member routes for projects, joining, stages, items, votes and participants`.

### Task 6: Playbacks on the deck, reports, wave link

**Files:**
- Modify: `worker/crew-projects.ts`, `worker/crew.ts` (`deck()`, `report()`, team reports query and decide), `scripts/crew-smoke.mjs` (section `playbacks`)

**Interfaces:**
- `POST /projects/:id/playbacks` (project member) `{ learned, decided, next, roleWanted? }` → 201.
- `GET /deck` → `{ posts }`, each with `type: "post" | "playback"`; playbacks carry `project: { id, title, stage }`, `roleWanted`; merged by `created_at`, limit 60.
- Reports on `item` and `playback`; team queue `target_text` from them. Decide: `item` + `hidden` → DELETE the item; `playback` + `hidden` → `hidden_at`; `removed` → existing removal plus `DELETE FROM crew_project_members WHERE member_id = ?` and projects they led → `status = 'paused', lead_id = NULL`.
- `GET /projects/:id/wave` (crew viewer of a game project) → `{ responses, averageScore, moods, fixFirst: [{ label, players }], keep: [{ label, players }] }` — `waveBrief` without quotes.

- [ ] **Step 1:** Smoke `playbacks`: a playback shows on `/deck` as type playback; reporting evidence then team "hidden" deletes the item; `/projects/:id/wave` response has no `quotes` key (`JSON.stringify` check); removing a lead pauses their project.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run sections `demo-writes projects playbacks` and `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(crew): playbacks on the deck, reports on project content, aggregate wave briefs`.

### Task 7: Profile and leaving

**Files:**
- Modify: `worker/crew.ts` (`/me`, `PATCH /me`, `GET`/`POST /leave`), `scripts/crew-smoke.mjs` (section `leaving`)

**Interfaces:**
- `PATCH /me` `{ plays?, makes?, skills?, wants? }` (`checkMaker`; at least one track).
- `GET /me` adds `member.isPlayer`, `member.isMaker`, `member.skills`, `member.wants`, `member.email` (own only), `member.emailConfirmed`.
- `GET /leave` → `{ deletes: string[], keeps: string[], blockers: [{ id, title, as: "lead"|"safeguarding lead" }] }`.
- `POST /leave`: blockers present → 409 `{ error, blockers }`; else delete the member (memberships, votes, requests cascade; authored project content goes NULL).

- [ ] **Step 1:** Smoke `leaving`: lead can't leave (409 listing the project); after handing lead, leaving works; their evidence now shows "Former member"; their votes are gone.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run all smoke sections. Expected: PASS.
- [ ] **Step 5:** Commit `feat(crew): profile tracks and safe leaving with anonymised project work`.

### Task 8: Email sign-in links

**Files:**
- Create: `worker/crew-mail.ts`, `src/crew/logic/signin.ts`, `src/crew/logic/signin.test.ts`
- Modify: `worker/crew.ts` (routes), `src/crew/api.js`, `.dev.vars.example` (`CREW_MAIL_DEV=log`)

**Interfaces:**
- `signin.ts`: `LINK_MINUTES = 15`, `MAX_PER_HOUR = 3`; `linkUsable(row: { expires_at: string; used_at: string | null } | null, now: Date): boolean`; `canSendMore(sentInLastHour: number): boolean`.
- `crew-mail.ts`: `mailReady(env): boolean` (binding `CREW_MAIL`, or `RESEND_API_KEY`, plus `CREW_MAIL_FROM`; or `CREW_MAIL_DEV === "log"` on localhost); `sendMail(env, { to, subject, text }): Promise<void>` — `CREW_MAIL` binding first, else Resend, else (dev) `console.log`; throws on failure.
- Routes: `GET /mail` → `{ ready }`. `POST /me/email` `{ email }` → saves unconfirmed, sends confirm link. `POST /signin` `{ email }` → always `{ ok: true }`; sends only to a confirmed, non-removed member when `canSendMore`. `GET /signin/:token` → usable: mark used; confirm → set `email_confirmed_at`; signin → new session cookie; 302 to `/crew/#/`. Not usable → 302 `/crew/#/signin?expired=1`. Not ready → `/me/email` and `/signin` return 503 "Email isn't switched on yet."
- Tokens: `randomToken()` + `sha256` (as sessions). URL: `${origin}/api/crew/signin/${token}`. On localhost with `CREW_MAIL_DEV=log`, responses add header `X-Dev-Link` for the smoke test.
- Exact email copy: subject "Your sign-in link for The Crew", body "Open this link within 15 minutes to sign in to The Crew on this device:\n\n{url}\n\nIf you didn't ask for it, you can ignore this email." Confirm: subject "Confirm your email for The Crew", body "Open this link within 15 minutes to confirm your email for The Crew:\n\n{url}\n\nIf you didn't ask for it, you can ignore this email."

- [ ] **Step 1:** Tests: `linkUsable` false for null, used, 16 minutes old; true at 14 minutes; `canSendMore(3)` false, `canSendMore(2)` true.
- [ ] **Step 2:** Run `npx vitest run src/crew/logic/signin.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement logic, mailer and routes.
- [ ] **Step 4:** Tests PASS; smoke `signin`: unknown email → `{ ok: true }` and no `X-Dev-Link`; confirmed member gets a link; opening it signs in (cookie set); opening again → redirect with `expired=1`; a fourth request in an hour sends nothing.
- [ ] **Step 5:** Commit `feat(crew): email sign-in links (one-time, 15 minutes, hidden until a sender is set up)`.

### Task 9: Join, home, quests, profile and sign-in UI

**Files:**
- Modify: `src/crew/bricks/crew-join.html`, `crew-home.html`, `crew-quests.html`, `crew-app.html`, `crew/index.html` (title, description), `src/crew/store.js`
- Create: `src/crew/bricks/crew-signin.html`, `src/crew/bricks/crew-profile.html`

**Interfaces:**
- Consumes: Task 4 (quests from `/me`), Task 7 (`PATCH /me`, `/leave`), Task 8 (`/mail`, `/signin`, `/me/email`).
- Join form: "I play the game" / "I make projects" (at least one); player fields show when play is ticked; "What do you work with?" (`skills`) and "What would you like to work on?" (`wants`) when make is ticked.
- Header kicker "Pinisi Yard · Brighton & Hove"; nav: Home, Deck, Projects, Playtest, Me, Team. Routes `#/projects`, `#/projects/:id`, `#/projects/:id/:stage`, `#/me`, `#/signin`.
- Home line: "Play the build, or build something for Brighton & Hove."
- `#/me`: tracks, skills/wants, email add/confirm (hidden when not ready), My work (Task 10 brick), leave flow from the `GET /leave` preview.
- `#/signin`: email → "If that email belongs to a crew member, a link is on its way."; `?expired=1` → "That link has expired or was used. Ask for a new one."

- [ ] **Step 1:** `npm run crew:bricks && npm run build`. Expected: PASS.
- [ ] **Step 2:** Browser (`npm run dev`, `/crew/`): join as maker only, player only, both; quests show the right tracks; profile switch works; sign-in messages show. Screenshots at 390 px and 1280 px.
- [ ] **Step 3:** Commit `feat(crew): players and makers at join, maker quests, profile and sign-in pages`.

### Task 10: Projects UI

**Files:**
- Create: `src/crew/bricks/crew-projects.html` (list + start form), `crew-project.html` (header, stage tabs, members, requests, move dialog, playbacks), `crew-stage.html` (one stage's items and forms by kind), `crew-participants.html` (participants, consent guide, safeguarding settings), `crew-work.html` (My work)
- Modify: `crew-app.html` (routes), `crew-deck.html` (playback cards with "Join as …"), `crew-playtest.html` (notice), `src/crew/shared.css` (stage tabs, hint list)

**Interfaces:**
- Consumes: `api.projects.*`, `api.myWork`.
- Stage tabs in order, current one marked "Now"; Diamond hint under the heading ("Widen: gather more" / "Narrow: choose" / "Widen, then narrow"); exit hints as ✓/○ list with "These are hints from design-thinking practice, not rules."
- Stage forms (fields from `checkItem`):
  - Empathise: quote/observation, quadrant, source + URL, participant code; consent guide panel, exact copy: "Consent must be free, informed and ongoing. For anyone under 18 you need the young person's agreement and a parent's consent; if the young person says no, that's the answer. Check with a safeguarding adviser before working with young people. This is guidance, not legal advice."
  - Define: POV builder → "[user] needs [need] because [insight]" with evidence picker; HMW with five tickboxes: "Based on a finding", "Doesn't name a solution", "Broad enough for many ideas", "Narrow enough to act on", "Says it positively".
  - Ideate: ideas under an HMW; dots with "Dots left: n"; lead "Choose" with reason; lead "Start a new vote".
  - Prototype: link, fidelity, numbered steps (5–15), question, "Trial run done".
  - Test: round (date, participants, questions); grid notes in four cells; yes/no scorecard per question per participant; findings with decision; game projects show "Linked playtest" aggregate.
  - Implement: handover form, "Share-back sent" with note.
- Move dialog (lead): from Test offers the five targets; reason required.
- Members-only parts absent for non-members, with "Ask to join to see resident evidence."
- Playtest page notice: "If this build is linked to a project, its team sees the totals and themes, never your words."
- Participants panel: lead sees a "Due for deletion" banner for participants past `retain_until`, each with a Delete button.
- Every item and playback has a "Report" control (reasons as the deck has).
- No counts of ideas or posts as progress anywhere.

- [ ] **Step 1:** `npm run crew:bricks && npm run build`. Expected: PASS.
- [ ] **Step 2:** Browser walk-through with two members (normal + private window): start, request + accept, evidence across four quadrants (hints turn ✓), move to Define, POV + HMW, vote, Prototype, Test round + finding, Implement handover; outsider view hides evidence. Screenshots at 390 px and 1280 px; keyboard-only pass on the move dialog; contrast check on new tags.
- [ ] **Step 3:** Commit `feat(crew): projects pages: six stages, joining, moves, participants, playbacks, my work`.

### Task 11: Demo seed 0006

**Files:**
- Create: `migrations/0006_crew_projects_seed.sql`

**Interfaces:**
- Three demo projects (is_demo = 1), ids `demo-p01..03`, using existing demo members (set some `is_maker = 1`), each with moves, items, votes and a playback:
  1. `demo-p01` "Room to grow: families in temporary accommodation" — community, `define`, `involve`; challenge ends "About 2,150 households were in temporary accommodation in November 2025, around 40% with children (Brighton & Hove City Council)."
  2. `demo-p02` "Not on my own: older people living alone" — community, `ideate`, `co-design`; challenge ends "38% of residents aged 66 and over live alone (Brighton & Hove JSNA, August 2025)."
  3. `demo-p03` "Harbour quest" — game, `test`, `wave_id = 'demo-wave-01'`.
- Participants are adult codes only (`P-01`…). Header comment: how to remove all demo project rows. Make `demo-p02`'s latest activity 16 days old so one shows as stalled.

- [ ] **Step 1:** Write the seed; `npm run db:migrate:local`. Expected: applies.
- [ ] **Step 2:** Smoke `projects playbacks` still PASS; `GET /api/crew/projects` signed out lists none of the demo projects.
- [ ] **Step 3:** Commit `feat(crew): demo projects seeded from Brighton & Hove figures`.

### Task 12: Team API and Team view Projects

**Files:**
- Modify (portfolio): `worker/crew-projects.ts` (team handlers), `worker/crew.ts` (dispatch `/team/projects*`; `/team/health` adds projects and track counts)
- Modify (`~/Apps/crew-team`): `src/lib/types.ts`, `src/lib/crew-api.ts` (`getProjects`, `getProject(id)` with the id-in-list guard used by `getWaveBrief`), `src/lib/shape.ts`, `src/lib/shape.test.ts`, `src/components/Nav.tsx`, `src/app/page.tsx`, `src/app/layout.tsx` (subtitle "For the people running The Crew's playtests and projects."), `README.md`
- Create (`~/Apps/crew-team`): `src/app/projects/page.tsx`, `src/app/projects/[id]/page.tsx`

**Interfaces:**
- `GET /team/projects?demo=` → `{ projects: [{ id, title, stage, kind, area, participation, status, members, activeMembers14d, lastPlayback, lastActivity, stalled, leadMissing }], dueForDeletion: [{ projectId, title, code, retainUntil }] }`.
- `GET /team/projects/:id?demo=` → `{ project, moves, countsByStage: Record<StageKey, number>, playbacks }`; demo mismatch → 404.
- `/team/health` adds `projects: { active, stalled, doneThisMonth }` and the Task 4 counts.
- `shape.ts`: `stageLabel(key: string): string` (unknown → key), `projectTiles(p: { active; stalled; doneThisMonth }): { label: string; value: number }[]`.

- [ ] **Step 1:** `shape.test.ts`: `stageLabel("define")` = "Define", `stageLabel("x")` = "x"; `projectTiles` labels are "Active", "Stalled", "Done this month".
- [ ] **Step 2:** `cd ~/Apps/crew-team && npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the worker team routes, then the pages (server components, `await connection()`, tables; stage history as plain text; "Stalled 14+ days" tag; "No playback 14+ days" tag; "Lead needed" tag; "Due for deletion" table).
- [ ] **Step 4:** `npm test && npm run build` in crew-team; run both dev servers; open `http://localhost:3102/projects`. Expected: three demo projects, `demo-p02` stalled; screenshots.
- [ ] **Step 5:** Commit in both repos: `feat(crew): team routes for projects` / `feat: Projects pages in the Team view`.

### Task 13: Email sender, migrations, deploy (each step needs the user's go)

**Files:**
- Modify: `wrangler.jsonc` (`send_email` binding `CREW_MAIL` without `destination_address`; var `CREW_MAIL_FROM = "The Crew <crew@marea-dvipa.uk>"`)

- [ ] **Step 1:** Check Cloudflare's current docs for sending to any address from a Worker (Cloudflare Email Service / Email Sending) and onboard `marea-dvipa.uk` for sending in the dashboard (Cloudflare adds SPF/DKIM; the domain already uses Email Routing). If it isn't available on the account, use Resend: create a key, verify the domain, `printf %s "$KEY" | npx wrangler secret put RESEND_API_KEY`, set `CREW_MAIL_FROM`.
- [ ] **Step 2:** With the user's go: `npm run db:migrate` (remote 0005, 0006). Expected: applied; `crew_reports` count unchanged.
- [ ] **Step 3:** With the user's go: `npm run deploy` (portfolio) and `cd ~/Apps/crew-team && npm run deploy`. Expected: `/crew/#/projects` shows no demo projects signed out; sign-in page offers email; one sign-in link to the user's own confirmed address arrives and works.
- [ ] **Step 4:** Ask before `git push` in either repo. Update memory notes (`lego-crew-yard`, `nextjs-apps`) with versions and what's live.
