# Pierflock.ai App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private, team-only Next.js app for the Pierflock.ai studio: client projects through six design-thinking stages, Value Proposition Canvases, ICM export, one team chat, email-link sign-in.

**Architecture:** New repo `~/Apps/pierflock`. Pure logic in `src/lib/` (copied from The Crew's `src/crew/logic/` with its tests, renamed and trimmed). Server-only code in `src/server/` (D1 access, sessions, mail). Next.js App Router pages plus route handlers under `src/app/api/`, deployed to Cloudflare Workers with OpenNext, data in D1 `pierflock`.

**Tech Stack:** Next.js 16.4.6, React 19.3, TypeScript, @opennextjs/cloudflare ^1.20, wrangler ^4.168, Tailwind 4.3.3, Vitest ^4.1, better-sqlite3 (tests only), mimetext (mail).

**Spec:** `docs/superpowers/specs/2026-12-08-pierflock-app-design.md` (portfolio repo; Task 1 copies it to `~/Apps/pierflock/docs/`). Crew source to copy from: `~/Apps/repos/creative-dev-portfolio` (CREW below). Setup to copy: `~/Apps/crew-team`.

## Global Constraints

- Name: Pierflock.ai in text; wordmark `pierflock` + `.ai` in the accent colour, lower case. Never "brighter", "Brighter AI" or "Sturnus" anywhere.
- Light tokens: paper `#EFE8D6`, card `#F8F4EA`, ink `#1F2421`, accent `#E8B53A`, accent2 `#4A5D3A`. Dark tokens: paper `#0F1A2B`, card `#18263D`, ink `#EFE8DA`, accent `#F2C94C`, accent2 `#4FA3A5`, line `#4A5872`. Fonts: Outfit 400/600/800, Martian Mono 400/500 (`next/font/google`).
- Theme follows `prefers-color-scheme`; a toggle stores `light` / `dark` / `system` in a `theme` cookie so the server renders the right `data-theme` on `<html>`.
- Copy follows the voice guide: British spelling, sentence case, contractions, no exclamation marks in headings, no "solutions/leverage/seamless/empower". Errors calm and human. Email sign-off "Talk soon".
- Accessibility: WCAG 2.2 AA contrast in both themes, real `<button>`/`<a>`/`<label>`, 44 px targets, works at 375 px wide.
- Every page and every `/api/*` route except `/signin`, `/api/signin`, `/api/signin/[token]`, `/invite/[token]`, `/api/invite/[token]`, `/link-expired` requires a session (401 JSON for API, redirect to `/signin` for pages).
- Every state-changing request (POST/PATCH/DELETE) must have an `Origin` equal to `APP_ORIGIN`, else 403.
- Tokens: 32 random bytes, base64url; only the `sha256` hex is stored. Session cookie `pf_session`: HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age 30 days.
- Limits: sign-in link 15 min, single use, 3 per email per hour; invite 7 days, single use, 20 per sender per day; chat 100 latest, poll 4000 ms, message ≤ 2000 chars.
- D1 timestamps: ISO strings via `strftime('%Y-%m-%dT%H:%M:%fZ','now')`. The test shim turns foreign keys on.
- Domain `pierflock.marea-dvipa.uk`. Mail from `Pierflock.ai <pierflock@marea-dvipa.uk>`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Repo private; never make it public.

## Review Focus

- A removed member whose cookie is still in the browser: the next request gets 401 / redirect, and their session rows are gone. (Task 4 test `removed member is signed out`)
- A sign-in or invite link opened a second time, or after expiry: a calm "That link has expired or been used. Ask for a new one." page, no session. (Task 4 tests)
- Lead deletes a project: its canvases, items, votes, moves, playbacks and participants are gone; workspace canvases are untouched. (Task 5 test `hard delete cascades`)
- A participant is withdrawn: every item tied to them is gone and none of it appears in the ICM export. (Task 6 and Task 8 tests)
- The lead tries to remove themselves, or demote the last lead: refused with "A team needs a lead. Make someone else lead first." (Task 10 test)

---

### Task 1: Repo, Next.js on Workers, brand shell

**Files:**
- Create in `~/Apps/pierflock/` from crew-team's setup: `package.json` (name `pierflock`, dev port 3110, crew-team's scripts plus `"db:migrate:local": "wrangler d1 migrations apply pierflock --local"`), `next.config.ts`, `open-next.config.ts`, `tsconfig.json` (alias `@/*` → `src/*`), `vitest.config.mts`, `eslint.config.mjs`, `.gitignore` (plus `.dev.vars`), `wrangler.jsonc` (name `pierflock`, route `pierflock.marea-dvipa.uk` custom_domain, `WORKER_SELF_REFERENCE` service `pierflock`, D1 binding `DB` name `pierflock` (id in Task 11), `migrations_dir: "migrations"`, vars `MAIL_FROM`, `APP_ORIGIN`).
- Create: `src/app/layout.tsx`, `src/app/globals.css` (tokens as CSS variables under `[data-theme=light]`, `[data-theme=dark]`, and a `prefers-color-scheme` block for `system`), `src/components/Mark.tsx` (logo SVG copied from canvas file `SturnusLight.dc.html`, fills from CSS variables), `src/components/Wordmark.tsx`, `src/app/page.tsx` (redirect to `/projects`).
- Create: `docs/specs/2026-12-08-pierflock-app-design.md`, `docs/plans/2026-12-08-pierflock-app.md` (copies), `README.md`.

**Interfaces:**
- Produces: `<Mark size={number} />`, `<Wordmark />`, CSS variables `--paper --card --ink --accent --accent2 --line`, font variables `--font-outfit --font-mono`.

- [ ] **Step 1:** `mkdir ~/Apps/pierflock && cd ~/Apps/pierflock && git init -b main`; copy the config files; `npm install`; add `mimetext`, dev `better-sqlite3 @types/better-sqlite3`.
- [ ] **Step 2:** Write layout, globals, Mark, Wordmark, page. Logo SVG read with claude-artifacts `read_file` (slug `2d1cabf9-5628-4869-9144-25df82dcc386`, path `project/SturnusLight.dc.html`); fills become `var(--ink)`, `var(--accent)`, `var(--card)`.
- [ ] **Step 3:** `npm run build` → succeeds. `npx vitest run --passWithNoTests` → exit 0.
- [ ] **Step 4:** `gh repo create axeljamal/pierflock --private --source . --remote origin`; commit `chore: Next.js on Workers shell with the Pierflock.ai brand`; push.

### Task 2: Pure logic, copied from The Crew

**Files:**
- Create: `src/lib/result.ts`, `stages.ts`, `validate.ts`, `canvas.ts`, `zip.ts`, `tokens.ts`, `chat.ts`, `prompts.ts` (all in `src/lib/`)
- Test: `src/lib/stages.test.ts`, `validate.test.ts`, `canvas.test.ts`, `zip.test.ts`, `tokens.test.ts`, `chat.test.ts`

**Interfaces:**
- Produces:
  - `type Result<T> = { ok: true; value: T } | { ok: false; error: string }`
  - stages.ts: `STAGES`, `StageKey`, `STAGE_KEYS`, `isStage`, `canMove(from, to)`, `STATUSES`, `exitHints(stage, items, votesThisRound)`, `votesLeft(used)`, `retainUntil(endedAt, consentOn)` — from CREW `projects.ts`, dropping `ROLES`, `PARTICIPATION`, `KINDS`, `Viewer`, `canSee`, `MEMBERS_ONLY_KINDS`, `canAddParticipant`, `stalled`.
  - validate.ts: `checkName(v): Result<string>` (1–40), `checkEmail(v): Result<string>` (trimmed, lower-cased, ≤ 320), `checkProject(body): Result<{ title; client; goal; challenge; description }>` (title required ≤ 80, client ≤ 80, goal ≤ 280, challenge ≤ 600, description ≤ 2000), `checkPlan(body): Result<Partial<Record<StageKey, string[]>>>` (≤ 12 steps a stage, each ≤ 200), and from CREW `validate.ts`: `checkMove`, `ITEM_KINDS`, `checkItem(kind, body)`, `checkPlayback(body): Result<{ learned; decided; next }>` (no `roleWanted`), `checkParticipant`.
  - canvas.ts: CREW `canvas.ts` minus `TOOLS`, `hasTool`.
  - zip.ts: CREW `zip.ts` unchanged.
  - tokens.ts: `LINK_MINUTES = 15`, `MAX_LINKS_PER_HOUR = 3`, `INVITE_DAYS = 7`, `MAX_INVITES_PER_DAY = 20`, `SESSION_DAYS = 30`, `linkExpiry(now)`, `inviteExpiry(now)`, `sessionExpiry(now)`, `linkUsable(row, now)`, `randomToken(): string`, `sha256Hex(s): Promise<string>`.
  - chat.ts: `CHAT_LIMITS = { latest: 100, pollMs: 4000, body: 2000 }`, `checkMessage(body): Result<string>`, `showSender(msgs, i)`, `clock(iso, now)`.
  - prompts.ts: `STAGE_PROMPTS: Record<StageKey, string>` = CREW `teams.ts` `IDEA_PROMPTS`.

- [ ] **Step 1:** Copy the matching CREW tests (`projects.test.ts`, `canvas.test.ts`, `zip.test.ts`, `signin.test.ts`, the move/item/playback/participant cases, the chat cases of `messages.test.ts` and `teams.test.ts`), imports to `@/lib/*`, cases for dropped exports deleted. Add:

```ts
test("checkProject needs a title and keeps the client", () => {
  expect(checkProject({ title: "", client: "Kemptown Bakery" }).ok).toBe(false);
  const r = checkProject({ title: "Online orders", client: "Kemptown Bakery" });
  expect(r.ok && r.value.client).toBe("Kemptown Bakery");
});
test("checkPlan caps steps", () => {
  expect(checkPlan({ empathise: Array(13).fill("x") }).ok).toBe(false);
  expect(checkPlan({ define: ["Write the point of view"] })).toEqual({ ok: true, value: { define: ["Write the point of view"] } });
});
test("tokens are random and hashed", async () => {
  expect(randomToken()).not.toBe(randomToken());
  expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
test("checkEmail lower-cases", () => expect(checkEmail(" Hello@Example.com ")).toEqual({ ok: true, value: "hello@example.com" }));
```

- [ ] **Step 2:** `npx vitest run` → fails (modules missing).
- [ ] **Step 3:** Copy and trim the modules.
- [ ] **Step 4:** `npx vitest run` → pass; `grep -riE "crew|brighter" src/lib` → nothing.
- [ ] **Step 5:** Commit `feat: stage, canvas, zip, token and chat logic from The Crew`.

### Task 3: Schema, D1 access, test database

**Files:**
- Create: `migrations/0001_init.sql`, `src/server/db.ts`, `src/test/d1.ts`
- Test: `src/test/schema.test.ts`

**Interfaces:**
- Produces:
  - Tables: `members(id, name, email UNIQUE, role CHECK lead|member DEFAULT member, created_at, removed_at)`; `sessions(token_hash PK, member_id → members CASCADE, created_at, expires_at)`; `signin_links(token_hash PK, email, created_at, expires_at, used_at)`; `invites(token_hash PK, email, invited_by → members SET NULL, created_at, expires_at, used_at, used_by)`; `projects(id, title, client, goal, challenge, description, plan DEFAULT '{}', stage CHECK STAGE_KEYS DEFAULT 'empathise', status CHECK STATUSES DEFAULT 'active', lead_id → members SET NULL, vote_round DEFAULT 1, created_at, updated_at, ended_at)`; `moves(id, project_id CASCADE, kind CHECK stage|pause|close|reopen|done, from_stage, to_stage, reason, member_id SET NULL, created_at)`; `participants` as CREW 0005 without `is_demo` (`project_id CASCADE`, `UNIQUE(project_id, code)`); `items(id, project_id CASCADE, stage, kind CHECK ITEM_KINDS, body, data DEFAULT '{}', parent_id → items CASCADE, participant_id → participants CASCADE, member_id SET NULL, created_at, updated_at)`; `item_links(from_id CASCADE, to_id CASCADE, PK both)`; `votes(project_id CASCADE, round, item_id CASCADE, member_id CASCADE, dots 1–3, PK)`; `playbacks(id, project_id CASCADE, member_id SET NULL, stage, learned, decided, next, created_at)`; `canvases(id, project_id → projects CASCADE, NULL = workspace, segment, created_by SET NULL, created_at, updated_at)`; `canvas_items(id, canvas_id CASCADE, box CHECK six boxes, body, top DEFAULT 0, answers → canvas_items SET NULL, created_by SET NULL, created_at)`; `messages(id, member_id → members SET NULL, body, created_at)`. Indexes as CREW 0005, 0010, 0011.
  - db.ts: `getDb(): D1Database` (`getCloudflareContext().env.DB`), `newId()` (`crypto.randomUUID()`).
  - d1.ts: `testDb(): D1Database` — better-sqlite3 in memory, `PRAGMA foreign_keys = ON`, applies every `migrations/*.sql` in order, wraps with `prepare().bind().first()/all()/run()` and `batch()` returning D1's shapes (`all` → `{ results }`, `run` → `{ meta: { changes } }`).

- [ ] **Step 1:** Write `schema.test.ts`:

```ts
test("deleting a project removes its canvases but not workspace canvases", async () => {
  const db = testDb();
  await db.prepare("INSERT INTO projects (id, title) VALUES ('p1','A')").run();
  await db.batch([
    db.prepare("INSERT INTO canvases (id, project_id, segment) VALUES ('c1','p1','Bakers')"),
    db.prepare("INSERT INTO canvases (id, project_id, segment) VALUES ('c2',NULL,'Cafés')"),
  ]);
  await db.prepare("DELETE FROM projects WHERE id='p1'").run();
  expect((await db.prepare("SELECT id FROM canvases").all()).results).toEqual([{ id: "c2" }]);
});
test("withdrawing a participant removes their items", async () => {
  // project p1, participant pa1, items i1 (participant pa1) and i2 (none); delete pa1 → only i2 left
});
```

- [ ] **Step 2:** `npx vitest run src/test` → fails.
- [ ] **Step 3:** Write the migration, `db.ts`, `d1.ts`.
- [ ] **Step 4:** `npx vitest run` → pass; `npm run db:migrate:local` → applies 0001.
- [ ] **Step 5:** Commit `feat: database schema and D1 test shim`.

### Task 4: Sign-in, sessions, invites, mail

**Files:**
- Create: `src/server/auth.ts`, `src/server/mail.ts`, `src/server/http.ts`, `src/middleware.ts`, `src/app/api/signin/route.ts`, `src/app/api/signin/[token]/route.ts`, `src/app/api/signout/route.ts`, `src/app/api/invites/route.ts`, `src/app/api/invite/[token]/route.ts`, `src/app/signin/page.tsx`, `src/app/invite/[token]/page.tsx`, `src/app/link-expired/page.tsx`
- Test: `src/server/auth.test.ts`, `src/app/api/signin/route.test.ts`, `src/app/api/invites/route.test.ts`

**Interfaces:**
- Consumes: `testDb`, `getDb`, tokens.ts, `checkEmail`, `checkName`.
- Produces:
  - http.ts: `json(data, status = 200)`, `sameOrigin(req)`, `guard(req): Promise<{ member: Member } | Response>` (403 on a cross-origin state change, 401 `{ error: "Please sign in." }` without a live session).
  - auth.ts: `type Member = { id: string; name: string; email: string; role: "lead" | "member" }`, `currentMember(db, cookie)`, `startSession(db, memberId, now): Promise<string>`, `endSessions(db, memberId)`, `sendSigninLink(db, email, now): Promise<"sent" | "ignored" | "limited">`, `useSigninLink(db, token, now): Promise<Member | null>`, `createInvite(db, by, email, now): Promise<{ token: string } | "limited" | "member">`, `acceptInvite(db, token, name, now): Promise<Member | null>`.
  - mail.ts: `sendMail(to, subject, text): Promise<void>` via the `MAIL` binding, following CREW `worker/crew-mail.ts` (`MAIL_DEV=log` on localhost prints instead).
  - middleware.ts: non-public pages redirect to `/signin` without a `pf_session` cookie.
- Copy: heading "Sign in", label "Email", button "Send me a link"; after sending "Check your inbox. If you're on the team, a sign-in link is on its way." Mail subjects "Your Pierflock.ai sign-in link" and "You're invited to Pierflock.ai"; bodies end "Talk soon,\nPierflock.ai".

- [ ] **Step 1:** Write tests (route tests call the handler with a `Request`, `vi.mock("@/server/db", () => ({ getDb: () => db, newId: () => crypto.randomUUID() }))`, `vi.mock("@/server/mail")`):
  - `unknown email gets the same answer and no mail` → 200 `{ ok: true }`, `sendMail` not called, no `signin_links` row.
  - `a link works once` → first `useSigninLink` returns the member, second `null`.
  - `an expired link fails` → at now + 16 min, `null`.
  - `three links an hour, then limited` → fourth call `"limited"`.
  - `removed member is signed out` → after `removed_at` is set, `currentMember` → `null` and their `sessions` rows are deleted by `endSessions`.
  - `invite makes an account and signs in once` → role `member`, email from the invite; second accept `null`.
  - `API needs a session` → `GET /api/projects` without cookie → 401 (route stub from Task 5 may be a placeholder until then).
  - `POST from another origin is refused` → `Origin: https://evil.example` → 403.
- [ ] **Step 2:** Run → fail.
- [ ] **Step 3:** Implement. Successful link/invite sets the cookie and redirects to `/projects`; failures redirect to `/link-expired` ("That link has expired or been used. Ask for a new one."). A failed invite send deletes the row and returns 502 `{ error: "We couldn't send that invite. Check the address and try again." }`.
- [ ] **Step 4:** `npx vitest run` → pass.
- [ ] **Step 5:** Commit `feat: email sign-in, sessions and invites`.

### Task 5: Projects

**Files:**
- Create: `src/server/projects.ts`; routes `src/app/api/projects/route.ts` (GET, POST), `src/app/api/projects/[id]/route.ts` (GET, PATCH, DELETE), `src/app/api/projects/[id]/moves/route.ts`, `.../[id]/items/route.ts`, `.../[id]/votes/route.ts`, `.../[id]/playbacks/route.ts`, `src/app/api/items/[id]/route.ts` (PATCH, DELETE), `src/app/api/playbacks/[id]/route.ts` (PATCH, DELETE); pages `src/app/projects/page.tsx`, `src/app/projects/new/page.tsx`, `src/app/projects/[id]/page.tsx`; components `StageTrack.tsx`, `PlanEditor.tsx`, `DeleteProject.tsx`
- Test: `src/server/projects.test.ts`

**Interfaces:**
- Consumes: `guard`, `Member`, stages.ts, validate.ts, `STAGE_PROMPTS`.
- Produces: `listProjects(db)`, `getProject(db, id)` (with moves, items, links, current-round votes, playbacks, participants), `createProject(db, by, input)` (creator becomes `lead_id`), `updateProject(db, id, patch)` (checkProject fields plus `plan`), `moveProject(db, id, by, move)` (`canMove`; sets `ended_at` on close/done, clears it on reopen), `addItem`, `updateItem`, `deleteItem`, `vote(db, projectId, by, itemId, dots)`, `addPlayback`, `updatePlayback`, `deletePlayback`, `deleteProject(db, id, by, typedTitle): Promise<"deleted" | "not-lead" | "title-mismatch">`. Here "lead" means `members.role = 'lead'`.

- [ ] **Step 1:** Tests: create → listed; move empathise→define logs a move with its reason; an empty reason fails; any member edits and deletes an item; `deleteProject` by a member → `"not-lead"`; by the lead with the wrong title → `"title-mismatch"`; `hard delete cascades` → with the exact title, the project's items, votes, moves, playbacks, participants and canvases are gone and a workspace canvas stays.
- [ ] **Step 2:** Run → fail. **Step 3:** Implement functions and routes (DELETE body `{ title }`).
- [ ] **Step 4:** Pages: list (title, client, stage, status; "New project"); project page with the stage track, editable goal/challenge/description, plan editor per stage with `STAGE_PROMPTS[stage]` as the placeholder, items by kind, dot votes in Ideate, playbacks, a move dialog asking "Why are you moving it?", and for the lead "Delete project" asking for the title ("This deletes the project and everything in it. It can't be undone.").
- [ ] **Step 5:** `npx vitest run` and `npm run build` → pass. Commit `feat: client projects through six stages`.

### Task 6: Participants

**Files:**
- Create: `src/server/participants.ts`, `src/app/api/projects/[id]/participants/route.ts`, `src/app/api/participants/[id]/route.ts` (DELETE = withdraw), `src/components/Participants.tsx`
- Test: `src/server/participants.test.ts`

**Interfaces:**
- Produces: `addParticipant(db, projectId, by, input)` (`checkParticipant`, `retainUntil`), `withdrawParticipant(db, id)` (deletes the row; items cascade), `dueForDeletion(db, today)`.

- [ ] **Step 1:** Tests: a duplicate code in one project fails; withdrawing removes that participant's items and keeps the rest; `dueForDeletion` lists only rows past keep-until.
- [ ] **Step 2–4:** Fail, implement, pass. The evidence form gets an optional participant picker. Copy: "Interviewees are codes, never names." Withdraw asks "This deletes everything this person told you. Carry on?"
- [ ] **Step 5:** Commit `feat: interviewee codes with consent and withdrawal`.

### Task 7: Value Proposition Canvases

**Files:**
- Create: `src/server/canvases.ts`, `src/app/api/canvases/route.ts` (GET, POST `{ segment, projectId? }`), `src/app/api/canvases/[id]/route.ts` (GET, PATCH, DELETE), `.../[id]/items/route.ts`, `src/app/api/canvas-items/[id]/route.ts` (PATCH body/top/answers, DELETE), `src/app/canvases/page.tsx`, `src/app/canvases/[id]/page.tsx`, `src/components/Canvas.tsx`
- Test: `src/server/canvases.test.ts`

**Interfaces:**
- Consumes: canvas.ts (`BOXES`, `ANSWERS`, `checkCanvas`, `checkItem`, `fitOf`, `CANVAS_TIPS`, `CANVAS_GUIDE`, `CANVAS_LIMITS`).
- Produces: `listCanvases(db, projectId?: string | null)`, `getCanvas`, `createCanvas`, `addCanvasItem` (rejects `answers` from another canvas or the wrong box, and more than `CANVAS_LIMITS.perCanvas` items), `updateCanvasItem`, `deleteCanvasItem`, `deleteCanvas`.

- [ ] **Step 1:** Tests: a reliever may answer a pain on the same canvas only; fit counts marked pains and gains answered (CREW cases); deleting a pain clears its reliever's `answers`.
- [ ] **Step 2–4:** Fail, implement, pass. Canvas page: value map left, customer profile right (stacked on phones), fit line, tips fold crediting and linking the Kaizenko guide. Project page lists its canvases with "New canvas".
- [ ] **Step 5:** Commit `feat: Value Proposition Canvases`.

### Task 8: ICM export

**Files:**
- Create: `src/lib/icm.ts`, `src/lib/voice.ts`, `src/app/api/projects/[id]/icm/route.ts`
- Test: `src/lib/icm.test.ts`, `src/app/api/projects/[id]/icm/route.test.ts`

**Interfaces:**
- Consumes: zip.ts, canvas.ts, stages.ts, `getProject`, `listCanvases`.
- Produces: `type IcmInput = { studio: "Pierflock.ai"; project: { id; title; client; goal; challenge; description; stage; plan }; sources: { label: string; url: string }[]; notes: { stage; kind; body; data? }[]; canvases: { segment; items: CanvasItem[] }[]; exportedAt: string }`; `icmWorkspace(x): { path: string; content: string }[]` adapted from CREW `icm.ts`: no `suggestion`; brief = client, goal, challenge, description; sources from evidence items' `data.source`; stage steps from `project.plan`; `shared/voice.md` = `VOICE_MD` (voice guide sections 1, 2, 10, 11). Route GET → `zip()` with `Content-Disposition: attachment; filename="<title-slug>-icm.zip"`.

- [ ] **Step 1:** Copy CREW `icm.test.ts` and adapt; add: the brief names the client; no member's name appears anywhere in the files; a withdrawn participant's evidence is absent; a stage with no plan steps shows `[To write:`; the route returns 401 without a session and a zip listing `CLAUDE.md` and `stages/01-empathise/CONTEXT.md` (read back with `unzip -l` as CREW `zip.test.ts` does).
- [ ] **Step 2–4:** Fail, implement, pass. Project page gets "Export for ICM".
- [ ] **Step 5:** Commit `feat: ICM workspace export`.

### Task 9: Team chat

**Files:**
- Create: `src/server/chat.ts`, `src/app/api/messages/route.ts` (GET `?after=<iso>`, POST), `src/app/api/messages/[id]/route.ts` (DELETE), `src/app/chat/page.tsx`, `src/components/Chat.tsx`
- Test: `src/server/chat.test.ts`

**Interfaces:**
- Produces: `latest(db, after?)` (≤ 100, oldest first, sender name or "Former member"), `postMessage(db, by, body)`, `deleteMessage(db, id, by): Promise<"deleted" | "forbidden">` (own, or any for the lead).

- [ ] **Step 1:** Tests: 101 messages → the newest 100, oldest first; a member can't delete someone else's; the lead can.
- [ ] **Step 2–4:** Fail, implement, pass. UI polls every `CHAT_LIMITS.pollMs` only while the page is visible; Enter sends, Shift+Enter new line; sender's name on each run (`showSender`), yours included.
- [ ] **Step 5:** Commit `feat: team chat`.

### Task 10: Team page, header, account

**Files:**
- Create: `src/server/team.ts`, `src/app/api/members/route.ts` (GET), `src/app/api/members/[id]/route.ts` (PATCH role, DELETE = remove), `src/app/api/me/route.ts` (PATCH name), `src/app/team/page.tsx`, `src/components/Header.tsx`, `src/components/ThemeToggle.tsx`
- Test: `src/server/team.test.ts`

**Interfaces:**
- Produces: `listMembers(db)`, `removeMember(db, id, by): Promise<"removed" | "not-lead" | "needs-lead">` (sets `removed_at`, calls `endSessions`), `setRole(db, id, role, by)` (same rules), `rename(db, id, name)`.

- [ ] **Step 1:** Tests: a member can't remove anyone; the lead can't remove themselves or demote the last lead ("A team needs a lead. Make someone else lead first."); removing ends sessions.
- [ ] **Step 2–4:** Fail, implement, pass. Header: Mark + Wordmark, nav Projects · Canvases · Chat · Team, theme toggle (System / Light / Dark → `theme` cookie), sign out. Team page: members, "Invite someone" (email), pending invites.
- [ ] **Step 5:** `npm run build`; commit `feat: team page, header and theme toggle`.

### Task 11: Deploy and seed

**Files:**
- Modify: `wrangler.jsonc` (D1 id; `send_email` binding `MAIL` with `allowed_sender_addresses: ["pierflock@marea-dvipa.uk"]`; vars `MAIL_FROM = "Pierflock.ai <pierflock@marea-dvipa.uk>"`, `APP_ORIGIN = "https://pierflock.marea-dvipa.uk"`)
- Create: `scripts/smoke.mjs`

- [ ] **Step 1:** `npx wrangler d1 create pierflock`; id into wrangler.jsonc; `npx wrangler d1 migrations apply pierflock --remote`.
- [ ] **Step 2:** `npm run deploy` → https://pierflock.marea-dvipa.uk/signin loads in light and dark.
- [ ] **Step 3:** Seed the lead: name "Axelle", email read from The Crew's member `364da25d…` with a remote query and passed on the command line (never written into the repo): `INSERT INTO members (id, name, email, role) VALUES (?, 'Axelle', ?, 'lead')`. Ask the user to sign in from their inbox and confirm.
- [ ] **Step 4:** `node scripts/smoke.mjs` with a session cookie from that sign-in: create project, move stage, add canvas item, export zip (has `CLAUDE.md`), post a chat message, then delete the smoke project as lead. Every step prints `ok`.
- [ ] **Step 5:** Ask the user, then invite the other two brighter.ai members from the Team page (emails from The Crew's `crew_team_members` for `brighter-ai`). Commit and push `chore: deploy config`.

### Task 12: Leave The Crew (portfolio repo, branch `crew-projects`)

**Files:**
- Delete: `scripts/crew-sql/brighter-ai.sql`, `public/teams/brighter-ai-mark.svg`
- Modify: Crew files naming brighter.ai (`grep -ril brighter src worker scripts docs`); the team-tool code stays (dormant once no team has the tools).

- [ ] **Step 1:** Only after the user confirms all three members can sign in to Pierflock: record the D1 bookmark (`npx wrangler d1 time-travel info creative-dev-portfolio`).
- [ ] **Step 2:** Ask the user, then run `DELETE FROM crew_teams WHERE id='brighter-ai'` remotely; `SELECT count(*) FROM crew_team_messages WHERE team_id='brighter-ai'` → 0.
- [ ] **Step 3:** Remove the files and wording; `npm test` and the Crew smoke `teams` section pass.
- [ ] **Step 4:** Deploy the portfolio; commit `chore(crew): brighter.ai moves out to its own app (Pierflock.ai)`; push `crew-projects`.
