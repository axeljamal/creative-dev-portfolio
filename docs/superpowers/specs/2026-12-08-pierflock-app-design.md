# Pierflock.ai app: design (2026-12-08)

Supersedes the brighter.ai parts of `2026-12-07-crew-teams-design.md`.

## Intent

brighter.ai was a team inside The Crew (the community app built for the LEGO application). The name clashed with an
existing company, so the studio is now **Pierflock.ai** ("AI for the independents", AI studio · Brighton & Hove). The
user wants it **separated from The Crew completely** as **a real client-facing business tool**: the studio's own place
to run client projects. It keeps the three tools brighter.ai had (Value Proposition Canvas, ICM workspace export, team
chat) and brings **projects** along.

"Client-facing" means the work is for clients, not that clients sign in: **only the Pierflock team uses the app**.
Clients never see it; the team sends them exports and files.

## Goals

- One private workspace for the Pierflock team. Everyone signed in sees everything.
- Client projects that move through the six design-thinking stages (Empathise → Define → Ideate → Prototype → Test →
  Implement), forward or back, each move logged with a reason, as in The Crew.
- Value Proposition Canvases, on a project or on their own.
- ICM workspace export (zip) for any project.
- One team chat.
- Sign-in by email link, invites by email. No passwords.
- The Pierflock.ai brand (light and dark mode) and voice.

## Non-goals

- Client accounts, client portals, per-project permissions.
- The Crew's community parts: the deck, quests, Pinisi Yard, playtest waves, the public project board, join requests,
  suggested projects, team ideas, moderation queue, reports and blocking.
- Direct messages and the Messages inbox. One team chat only.
- A marketing website. This is the work tool; the public site is a separate job.
- Payments, invoicing, time tracking.

## Anti-goals (a failure even if it works)

- Breaking The Crew, which is live and part of the LEGO application.
- Any client data visible to anyone outside the team, or sent anywhere but D1 and the zip a team member downloads.
- Copy that breaks the voice guide (jargon, "solutions", invented proof, Title Case buttons).
- Any use of the names brighter.ai or Sturnus.

## Constraints

- Name and look: **Pierflock.ai**; logo = the starling silhouetted against the sun on a pier, its flock overhead
  (SVG on the canvas below). Wordmark in lower case, `pierflock.ai`, with `.ai` in the accent colour.
  - Light: Field Paper `#EFE8D6`, Plumage `#1F2421`, Beak `#E8B53A`, Hedgerow `#4A5D3A`.
  - Dark: Night Sea `#0F1A2B`, Iron White `#EFE8DA`, Pier Lamp `#F2C94C`, Tide Teal `#4FA3A5`.
  - Outfit (display and body), Martian Mono (labels and numbers).
  - Source: Design canvas https://claude.ai/artifact/6a6aCHEjmJpi432tTe45S5, page "Pierflock.ai"
    (`SturnusLight.dc.html`, `SturnusCombined.dc.html`, `VoiceGuide.dc.html`).
- Voice: the guide on that canvas. All UI text, errors and emails follow it: British spelling, sentence case, plain
  English, calm human errors ("Pop your email in so we can reply."), email sign-off "Talk soon".
- Accessibility: WCAG 2.2 AA contrast in both modes, real buttons and links, 44 px targets, works on a phone.
- Hosting on the user's Cloudflare account (Workers Paid), like the other Next.js apps.
- The domain pierflock.ai is not registered yet. Until it is, the app lives at **pierflock.marea-dvipa.uk**.

## Approaches considered

1. **Copy The Crew's code into a new app and cut it down** (Worker + LEGO.js pages). Fastest; already tested. But it
   carries LEGO.js, whose compiler silently drops some template parts, into every future change of a business tool.
2. **A new Next.js app that reuses The Crew's core logic** (chosen). Rebuild the pages in React; bring the pure
   modules across with their tests. About twice the work of 1, but a clean base for a tool the studio will keep
   growing, in a framework already used for crew-team, windfall-impact and hospitality-next.
3. Keep it inside The Crew's Worker on its own route. Rejected: not separate.

The user picked 2.

## The how (decided)

- **Repo:** `~/Apps/pierflock`, GitHub `axeljamal/pierflock`, private.
- **Stack:** Next.js (App Router, TypeScript) on Cloudflare Workers via OpenNext, as in `~/Apps/crew-team`
  (`npm run deploy`). Cache Components off (`use cache` hangs on Workers, crew-team f0e7d4a).
- **Data:** its own D1 database `pierflock`, its own migrations. Nothing shared with The Crew's database.
- **Mail:** Cloudflare Email Sending binding, sender on marea-dvipa.uk (for example `pierflock@marea-dvipa.uk`) until
  pierflock.ai has its own mail set up.

## What it does

### People and sign-in
- `members`: id, name, email (unique, the sign-in), role `lead` or `member`, created_at, removed_at.
- Sign-in: enter email → one-time link (SHA-256 of the token stored, 15-minute life, single use) → session cookie
  (random token, only its hash stored; HttpOnly, Secure, SameSite=Lax). Unknown emails get the same "check your inbox"
  answer and no mail, so the form never says who is on the team.
- Invites: any member invites by email; a 7-day one-time link makes the invitee's account with that email and signs
  them in. Rate limit: 20 invites a day per sender. A failed send removes the invite and says so.
- The lead can remove a member (their sessions end; their work stays, shown as "Former member").
- Every page and API route except sign-in requires a session. Nothing is public.

### Projects
- `projects`: id, title, client (free text: the client's name), goal, challenge, description, plan (JSON: steps per
  stage, edited on the project page; each stage shows a placeholder prompt as in The Crew's `IDEA_PROMPTS`), stage,
  status (`active`, `paused`, `closed`, `done`), lead_id, created/updated/ended. *(Builder's call: description and
  plan added so the ICM brief and stage plans have a source now that suggestions are gone.)*
- `participants` (user's decision: keep): interviewees as codes only (for example P-07), never names or contacts;
  how and when they consented, parent consent for a child, keep-until date, withdrawn_at. Evidence can be tied to a
  participant. Withdrawing one deletes every item linked to them (cascade). A list shows participants past their
  keep-until date, due for deletion. Same rules as The Crew (`checkParticipant` in `validate.ts`).
- `moves`: every stage change, pause, close, reopen or done, with a reason and who did it.
- `items`: what each stage holds, as in The Crew: evidence, point-of-view statements, How Might We questions, ideas,
  prototypes, test rounds and grid notes, findings, handovers (`kind`, `body`, `data` JSON, `parent_id`, links).
- `votes`: dot votes (1 to 3) on ideas in a round, as in The Crew.
- `playbacks`: learned / decided / next, per stage.
- Everyone on the team can see and add to every project.
- Editing and deleting (user's decision): any member can edit and delete items, canvases, canvas items and
  playbacks. Only the lead can delete a whole project, and that is a hard delete: the project and everything under it
  (moves, items, links, votes, playbacks, participants, its canvases) cascade out of D1, for client erasure requests.
  The page asks for the project's title to be typed before it deletes. Nothing uses `hidden_at`.

### Value Proposition Canvas
- As in The Crew (`src/crew/logic/canvas.ts`): one canvas = one customer group; value map (products and services,
  pain relievers, gain creators) beside the customer profile (jobs, pains, gains); mark pains and gains that matter
  most; link a reliever to a pain, a creator to a gain; fit = how many marked pains and gains are answered, listing
  the ones nothing answers yet; guide tips in a fold, Kaizenko credited and linked.
- A canvas sits on a project or on its own (workspace canvases).

### ICM export
- `GET /api/projects/:id/icm` zips one project as an ICM workspace, as `src/crew/logic/icm.ts` and `zip.ts` do now:
  CLAUDE.md, CONTEXT.md, brief, evidence and sources, voice, the project's canvases, `stages/01-empathise …
  06-implement` with plan steps and notes. Brief = goal, challenge, description; sources = the links on evidence
  items; plan steps = the project's plan. Missing data is a `[To write: …]` placeholder.
- Names: the brief names the client (user's decision). Team members' names and participant codes' consent details
  stay out; notes go in without authors.
- The voice file in the export uses the Pierflock voice guide.

### Team chat
- One chat for the whole team: latest 100 messages, oldest first; polls every 4 seconds while the page is open and
  visible (no socket); Enter sends, Shift+Enter new line; members delete their own, the lead any. Sender's name shown
  on each run of messages, yours included (Crew 18d1e8a).

### Look
- Light and dark mode, following the device, with a toggle that is remembered.
- Header: mark + `pierflock.ai`, nav Projects · Canvases · Chat, account menu.

## Reused from The Crew (copied, with their tests)

`src/crew/logic/canvas.ts`, `icm.ts`, `zip.ts`, `projects.ts` (stages and moves), `signin.ts`, `validate.ts`, and the
chat rules from `messages.ts`, plus `canvas.test.ts`, `icm.test.ts`, `zip.test.ts`, `projects.test.ts`,
`signin.test.ts`, `messages.test.ts` (trimmed to what applies). Renamed away from "crew"; Crew-only fields dropped.

## Leaving The Crew

- Live data on 2026-12-08: brighter.ai has 3 members, 2 chat messages, 7 unused invites, and no projects, canvases or
  ideas. So no migration script: the 3 members are added to the new app by email (the user's account as lead), and
  the 2 messages are copied by hand if wanted.
- After the new app is live and the members can sign in: delete the brighter-ai team from The Crew's database
  (cascades its members, invites and messages), remove `scripts/crew-sql/brighter-ai.sql` and
  `public/teams/brighter-ai-mark.svg`, and change Crew copy that names brighter.ai. Take a D1 bookmark first.

## Tests

- Unit tests for the copied logic (Vitest).
- Route tests: every API route returns 401 without a session; sign-in never reveals whether an email is a member.
- A smoke script against the deployed app: sign-in link, create project, move stage, add canvas item, export zip
  (unzips, has CLAUDE.md), send chat message.

## Left to the builder

- Page layouts within the brand and voice above.
- Table and column names (keep the meanings above).
- How stage work is laid out on a project page.

## Calls made by Claude (check these)

- Project `description` and per-stage `plan` added (see Projects), so the ICM export has real content.
- Sessions last 30 days and end on sign-out or removal. A removed member can be invited again.
- No Cloudflare Access in front: the app's own sign-in guards every route. Access can be added later.
- The design doc lives in the portfolio repo (it also changes The Crew) and is copied into `~/Apps/pierflock/docs`
  when that repo is made.
