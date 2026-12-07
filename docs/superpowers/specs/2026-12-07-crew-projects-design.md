# The Crew · Projects (Design Thinking) — design

Date: 2026-12-07 · Status: draft for approval (builder check done; user answered 3 questions)
Research: `~/reports/Design Thinking stages for teams.md` (notes in `~/research_notes/Design Thinking stages for teams/`)

## Intent

A small group of Software Development Bootcamp alumni wants to work together on real projects. The Crew (`/crew/` in this repo) becomes their home: members start **projects** that move through the Design Thinking stages, with **Brighton & Hove community challenges** as the focus and starting point. The scope may widen later (other places, other kinds of project), so nothing in the model is tied to one city or to the game.

Why: give alumni real, credited, team experience on problems that matter locally, and keep them taking part over time. The Crew already has what keeps people coming back (welcome quests, a deck, playtest waves with briefs, health numbers, moderation); Projects reuse it.

Decided by the user:
- Projects live in **The Crew** (not Bootcamp Connect).
- **Approach A**: any signed-in member can start a project; others join with a role; each stage has its own page; the Next.js Team view (`~/Apps/crew-team`) is the group's dashboard.
- Brighton & Hove community as focus and starting point; scope can expand.
- **Players and makers share The Crew**, chosen at join (after the builder check).
- **The project lead approves who joins.**
- **Add an email sign-in link** so an account (and its credit) follows a member across devices.

## Goals

1. A member can start a project and others can join it with a role.
2. Each project moves through six stages, forward or back, with every move logged with a reason.
3. Each stage has its own structured content that matches the methods in the research.
4. Game projects can link a Pinisi Yard playtest wave to their Test stage.
5. Resident evidence is handled safely: pseudonymous, consented, withdrawable.
6. The Team view shows every project's stage, activity and whether it has stalled.
7. Members get visible credit for what they did (decisions, stages finished, shipped results).

## Non-goals (v1)

- Resident accounts (residents never sign in; members record evidence on their behalf).
- Email or push notifications, realtime updates, file uploads (links only).
- Exporting credit to Bootcamp Connect CVs (later; the credit page is built so it can be exported).
- AI tagging of evidence (the wave tagger stays as is).
- Changes to Bootcamp Connect itself.

## Anti-goals (failure even if it works)

- **Post-it theatre**: counting ideas, posts or sticky notes as progress. No points, no progress bar, no idea leaderboard.
- Storing residents' real names, contact details or anything that identifies a child.
- Claiming more resident power than a project has (each project states its participation level honestly).
- Any LEGO / LEGOLAND name, logo or minifigure (existing Crew rule).

## Approaches considered

- **A. Projects as a members' area in The Crew (chosen by the user).** Members own and run projects; Team view is the dashboard. Each alumnus has their own account, roles and credit, which is what keeps people involved.
- B. Team-only projects created in the Team view behind the admin token; members contribute. Rejected: everyone would share one admin token and no one gets personal credit.
- C. Projects in the Next.js Team view with its own sign-in. Rejected: a second set of accounts beside The Crew's.

## The stages

NN/g's six stage names (research recommendation), British spelling:

| # | Stage | Diamond hint | What the page holds | Exit check (advisory, from the research) |
|---|---|---|---|---|
| 1 | **Empathise** | widen | Evidence: quotes and observations, each tagged Says / Thinks / Does / Feels and linked to a participant code and source (interview, observation, playtest, survey, desk research with URL). | No empty empathy-map quadrant; every note traces to a source. |
| 2 | **Define** | narrow | Point-of-view statements ("[user] needs [need] because [insight]") linked to the evidence behind them; How Might We questions with NN/g's five checks as ticks. | At least one POV linked to evidence; at least one HMW passing all five checks. |
| 3 | **Ideate** | widen | Ideas linked to an HMW; a vote (each member up to 3 dots per round); the chosen idea(s) with a reason. | A recorded vote and a chosen idea with a reason. |
| 4 | **Prototype** | narrow | Prototype(s): link, fidelity (paper / clickable / working / Wizard of Oz), a 5–15 step storyboard as numbered text, the question it must answer. | A storyboard and a trial run marked done. |
| 5 | **Test** | widen→narrow | Test rounds: date, number of participants (≈5 per round), feedback grid (Likes / Criticisms / Questions / Ideas), a yes/no scorecard per question, findings each with a decision (keep / change / drop / investigate). Game projects can link a playtest wave instead of a manual round. | Every finding has a decision; the next move is chosen. |
| 6 | **Implement** | narrow | Handover: what shipped or was handed over, to whom (host organisation), date, link, and a "you said, we did" share-back note to the participants. | Share-back sent; shipped or handed-over link recorded. |

Exit checks are **hints shown on the move screen, not blocks** (my call), except the safeguarding gate below. No framework publishes official exit criteria; the page says so in one line.

### Moving between stages

- The project's **lead** (decision owner) moves it. A move records from, to, reason (required, ≤ 280 chars), who, when.
- Any stage can move back to any earlier stage. From Test the move screen offers: back to Prototype, Ideate, Define or Empathise, or on to Implement.
- A project can be **paused** or **closed** (with a reason) and reopened.
- Content from every stage stays visible after moving on.
- Game projects: the lead links a wave from the list of waves (waves are still created by the team). Project members see that wave's **aggregate** brief only (response count, average score, mood split, top things to fix and keep **without player quotes**); individual responses stay team-only. The playtest page gets one line saying aggregated results are shared with the project team. (My call.)

## Projects

Fields: title (≤ 80), **Hill** (IBM-style goal: who, what they can do, wow, ≤ 280), challenge (≤ 600), **area** (default "Brighton & Hove"; free text, ≤ 60, so scope can widen), **kind** (`community` | `game`), **participation level** (council 2024 scale: inform, consult, involve, co-design, co-produce, empower), optional **host organisation** (name + link), stage, status (`active` | `paused` | `closed` | `done`), lead.

Roles in a project (my call, from the Design Sprint roles): **lead**, **interviewer**, **note-taker**, **maker**, **test lead**, **member**. A member holds one role per project; the lead can change roles; anyone can leave. A lead must hand the lead role to someone first (or close the project) before leaving.

## Playbacks (the rhythm that keeps people involved)

- Any project member posts a **playback**: what we learned, what we decided, what's next, and optionally a role wanted. ≤ 600 chars.
- Playbacks appear on the Crew deck with the project's name and stage, so the whole group sees progress weekly. A "role wanted" line shows a **Join as …** button.
- Suggested rhythm: one playback a week per active project. No enforcement; the Team view flags projects with no playback for 14 days.

## Credit

Each member gets a **My work** page listing, per project: role(s), stages they took part in, decisions they recorded, playbacks they posted, and Implement results of projects they were in. Built so it can be exported later (plain JSON shape) for Bootcamp Connect CVs.

## Members: players and makers (user's decision)

- At join a member picks **I play** (Pinisi Yard playtests), **I make projects**, or both. Stored as two flags on the member; changeable later in their profile.
- The join form asks only what fits: players keep "What do you play / Where do you hang out / First boat"; makers are asked "What do you work with?" (skills, ≤ 200) and "What would you like to work on?" (≤ 200). Both get display name and optional email.
- Home page and header copy speak to both ("Play the build, or build something for Brighton & Hove").

## Quests

Two welcome tracks; a member does the track(s) for what they picked:
- **Player track** (unchanged): Say hello on the deck, Build your first boat, Give your first feedback.
- **Maker track**: Say hello on the deck, Join a project (approved), Add your first contribution (evidence, idea, vote, prototype or test round).
- A member is **activated** when they finish at least one whole track. Members already activated keep `activated_at` (my call: no backfill or reset, so past numbers don't change); existing members are marked as players.
- Health numbers split by track: players joined / activated, makers joined / activated, plus the combined figure as today.

## Joining a project (user's decision)

- "Ask to join as …" (from the project page or a playback's role-wanted line) creates a **request** with the wanted role and an optional note (≤ 280).
- The lead sees pending requests on the project page and accepts (choosing the role) or declines. The requester sees "requested", then the result on their My work page.
- Only accepted members see members-only content. The lead can remove a project member.

## Sign-in across devices (user's decision)

- A member can add and confirm an email. On a new device, "Sign in with email" sends a **one-time link** (valid 15 minutes, single use, only the SHA-256 of the token stored, same as sessions). Opening it creates a normal device session.
- Requests for a link are rate-limited (e.g. 3 per email per hour) and the response never says whether the email exists.
- Sending email: the worker gets a small `sendMail(to, subject, text)` adapter. **Which service sends it (Cloudflare Email Sending on marea-dvipa.uk, or Resend) is the user's setup step**: today's `ALERTS` binding can only send to verified addresses, so it can't reach members. Until a sender is configured, the email option is hidden.
- Email stays private: never shown to other members or in the Team view.

## Residents, consent and safeguarding

- Residents are recorded as **participants** with a code (e.g. `P-07`) per project; no names or contacts are stored. Fields: code, adult/child, how consent was given (written / spoken), date, parent consent (child only, required), retention date (default 12 months after project end), withdrawn date.
- Evidence and test rounds link to participant codes. **Withdrawing a participant deletes every linked evidence item and their rows in test rounds** (links, not copies, so nothing lingers).
- **Safeguarding gate**: a child participant cannot be added until the project records a named safeguarding lead (a member) and ticks "facilitators checked". This is the one hard block.
- Evidence, participants and test rounds are visible **to project members only**. Everything else (project summary, stage, Hill, ideas, playbacks, moves) is visible to all signed-in Crew members; signed-out visitors see the project list and playbacks only. (My call.)
- A one-screen **consent guide** on the Empathise page summarises the research (free, informed, ongoing; child + parent; child's refusal wins) and says to check with a safeguarding adviser before working with young people. Guidance, not legal advice.
- Evidence, ideas and playbacks are reportable through the existing report flow (new target types). The team queue shows reported evidence text (needed to judge it); for evidence, "hide" **deletes** it (like withdrawal), and "remove" also removes the author from The Crew. (My call.)
- **Retention** (my call): a project's end date is when it was last closed or marked done (cleared if reopened). When a participant's retention date passes, the Team view lists them under **Due for deletion** and the project lead sees a banner with a one-click delete. No automatic deletion in v1 (no cron yet).

## Leaving The Crew and removed members (my call)

- Project content is **kept and shown as "Former member"**: author fields are nullable and set to null on leave (no cascade) for moves, evidence, POVs, HMWs, ideas, votes, prototypes, test rounds, findings, playbacks.
- A member who leads a project, or is its safeguarding lead, must hand those roles on (or close the project) before leaving The Crew; the leave screen says so and lists the projects.
- The leave screen states plainly what is deleted (profile, sessions, deck posts, playtest feedback, quests, project memberships) and what stays anonymised (project contributions).
- Removal by a moderator anonymises the same way and also removes them from all projects. If they led a project, it is paused until the team or a member takes the lead (Team view flags it).

## Team view (Next.js dashboard, `~/Apps/crew-team`)

- **Projects** `/projects`: every project with stage, kind, area, participation level, members, members active in the last 14 days, last playback date, and a **stalled** flag (no move, entry or playback for 14 days).
- **Project** `/projects/[id]`: stage history (moves with reasons), counts per stage, playbacks. Read-only.
- **Overview** gains a projects tile row: active, stalled, done this month.
- Same rules as today: server components, admin token server-only, `?demo=1` unless `CREW_REAL=1`.

## Demo seed

Three demo projects (is_demo = 1), each tied to a figure in the research, at different stages, with demo members, evidence, playbacks and moves:
1. Families in temporary accommodation (≈2,150 households, ~40% with children, Nov 2025) — Define.
2. Older people living alone (38% of 66+, JSNA 2025) — Ideate.
3. Pinisi Yard harbour quest (game project) — Test, linked to an existing demo wave.
Each seed cites its source in the challenge text.

## Fix found while looking (ship with this work)

Two existing team routes ignore demo mode: `POST /team/waves` always writes a real wave, and `POST /team/reports/:id` acts on any id. Both must respect `demo` (demo writes touch only demo rows; real writes only real rows).

## Constraints

- Lives in this repo: D1 migration `0005_crew_projects.sql`, routes in `worker/crew.ts`, logic + tests in `src/crew/logic/`, pages as LEGO.js bricks in `src/crew/bricks/`, brick-signage look (`shared.css`, Fredoka).
- Every new table carries `is_demo`; demo rows never count as real.
- Text limits validated on the server (`validate.ts` pattern).
- Deploys (portfolio and Team view) and remote D1 migrations need the user's go each time; nothing is pushed without asking.
- Accessibility as the Team view README: AA contrast, one h1, labelled forms, visible focus, reduced motion.

## Left to the builder

Table and column names, route shapes, how bricks are split, the exact copy, how stage pages lay out within the existing Crew style, test structure, and how the Team view fetches project data (new `/api/crew/team/projects*` routes following the existing pattern).
