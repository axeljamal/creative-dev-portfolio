# Crew teams — design (2026-12-07)

Asked for: "Allow starting a team, choose from the suggested project, suggest project ideas with place holder based on
the plan structure, and add team members. Start with Brighter AI team. I should be able to send invitation to join with
their own login credentials and we have our own new deck."

## Decisions (the user's)
- **The team runs the project.** The team lead leads it; every team member is on it; people who join the team later are
  added to its running projects.
- **Team deck = "<team> · The Crew"**, private to team members. The main deck is "Pinisi Yard · The Crew" and stays open
  to everyone who joins.
- **Ideas are private until started.** Once the lead starts one it goes on the public projects board, run by the team.
- **Any team member can invite.**

## How it works
- Tables: `crew_teams`, `crew_team_members`, `crew_team_invites`, `crew_team_ideas` (migration 0009); `team_id` on posts
  and projects, `description` and `plan` on projects.
- Invite: a member sends an email; the link (`/api/crew/invite/<token>`, sha256-hashed, 7 days, once, 20 a day per
  sender) opens a page. Pressing the button (Origin checked) makes the invitee's own account with that email as its
  sign-in (crew name + 18+ asked), or joins an existing account, signs them in and opens the team.
- Suggested projects: the lead "takes on" a `sug-<id>` project nobody runs yet (atomic; a second team gets 409).
- Ideas: title, area, problem, source (label + https link), description, plan steps per stage with a placeholder prompt
  per stage (`IDEA_PROMPTS`). Problem, source and description are needed to start; the plan shows as still needed.
- Team pages are 404 to anyone outside the team. Team posts never appear on the main deck.
- A team lead who leaves The Crew hands the lead to the longest-standing member.
- A team's look comes from `crew_teams.theme` (colours, fonts, mark), applied as CSS variables on its page only.

## brighter.ai
`scripts/crew-sql/brighter-ai.sql` creates the team from the Pier Pop v1 identity (Seaside Cream ground, Ink, Sun Yellow,
Pier Pink fills only, Bricolage Grotesque + Space Mono, sun mark `public/teams/brighter-ai-mark.svg`), led by the creator.

## Tests
`src/crew/logic/teams.test.ts` (9) and the smoke section `teams` (27 checks).

## Team tools: the Value Proposition Canvas (brighter.ai)
Asked for: the Kaizenko guide added to brighter.ai, as "1 and 2, the design thinking is kept on default, canvas tool
specific addition to Brighter AI" — a canvas on the team page and on each project the team runs; every other team keeps
only the default stages.
- `crew_teams.tools` (JSON list, migration 0010) switches tools on per team; brighter.ai has `["vpc"]`.
- One canvas = one customer group. Value map (products and services, pain relievers, gain creators) beside the customer
  profile (jobs, pains, gains), each box with a prompt. Pains and gains can be marked as mattering most; a reliever links
  to a pain and a creator to a gain on the same canvas. Fit = how many of the marked pains and gains something answers,
  listing the ones nothing answers yet. Tips from the guide sit in a fold, with the guide credited and linked.
- A canvas with no project is private to the team. One on a project the team runs is seen and added to by everyone on
  that project; people not on it see nothing (the project page stays public).
- Tests: `src/crew/logic/canvas.test.ts` (7) and the smoke section `canvas` (18 checks).

## Team tools: ICM workspace export (brighter.ai)
Asked for: "implement interpretable context methodology to Brighter AI"; chosen: export from The Crew.
- ICM (Van Clief & McDermott, 2026, arXiv:2603.16021) runs AI agent work from folders: `CLAUDE.md` (where am I),
  `CONTEXT.md` (where do I go), one numbered folder per stage with a `CONTEXT.md` contract (Inputs table
  Source | File/Location | Section/Scope | Why; numbered Process; Outputs table Artifact | Location | Format), reference
  files that stay fixed, and `output/` folders a person reviews before the next stage.
- `GET /api/crew/projects/:id/icm` zips one project as that workspace (`src/crew/logic/icm.ts`, `zip.ts`): the brief
  (problem and source), evidence with sources and data still needed, voice, the project's canvases, and
  `stages/01-empathise … 06-implement`, each with the plan's steps for that stage and the team's notes from it.
  Missing data is a `[To write: …]` placeholder saying what it is for. No names: notes go in without authors.
- Only for projects run by a team with `icm` in `crew_teams.tools` (brighter.ai has `["vpc","icm"]`), and only for
  people on the project or in the team; others get 404, and `?check=1` says `enabled: false`.
- Tests: `icm.test.ts` (8), `zip.test.ts` (2, read back with `unzip`), smoke section `icm` (14).

## Team chat (brighter.ai, added 2026-12-07)

Asked for as "add team members group chat for Brighter AI". A team tool like the canvas and the ICM export: "chat" in
`crew_teams.tools`, switched on for brighter.ai only (scripts/crew-sql/brighter-ai.sql). Messages live in
`crew_team_messages` (migration 0011), are private to the team (404 to anyone outside it) and never reach the crew's deck.
The page asks for anything newer every 4 seconds while it is open and visible (`CHAT_LIMITS.pollMs`), not a live socket:
for a small team that is simpler and needs nothing beyond the Worker and D1. The latest 100 messages load, oldest first;
members delete their own, the team lead any (API). Enter sends, Shift+Enter starts a new line.

## Messages like Gasphere (added 2026-12-07)

Asked for as "i want it to be a message like Gasphere", choosing both the Gasphere look with an inbox and direct
messages ("1 and 2"). Modelled on gastronosphere src/app/chat/index.tsx and chat/[id].tsx.

- **Messages tab** with an unread count; **inbox** (`crew-messages`): one row per conversation (team mark or initials,
  name, last message with "You:" or the sender's first name in a group, clock time, unread badge), newest first;
  **New message** lists the people you can message.
- **Conversation** (`crew-conversation`, `#/messages/team/<id>` or `#/messages/dm/<memberId>`): round bubbles, yours
  in The Crew's blue on the right; in a team chat the sender's name when it changes; a clock time under each; a glass
  pill message bar with a round ➤, held at the bottom (Enter sends, Shift+Enter a new line); new messages every 4 s.
  Press and hold (or right-click, or Enter on a focused message): your own to delete, someone else's to report.
  ⋯ on a one-to-one conversation blocks or unblocks.
- **Team page**: the chat box became a card with the last message and unread count that opens the conversation;
  each teammate has a **Message** link.
- **Who can message whom** (my call, standing in for Gasphere's friends and requests, which The Crew doesn't have):
  people who work together, sharing a team or a project. Anyone else gets "not here" (404), so the person isn't
  revealed. A block stops both sides; the blocked person is only told they can't message right now; the blocker no
  longer sees their team chat messages. Removed members can't be messaged.
- **Reports**: team chat messages (by team members) and direct messages (by the person they were sent to) go to the
  Team view's report queue with their text and sender, labelled "Team chat message" / "Direct message"; hiding sets
  `hidden_at`, removing the sender works as for posts.
- Data: migration 0012 (crew_direct_messages, crew_blocks, crew_chat_reads, crew_team_messages.hidden_at, crew_reports
  rebuilt to accept 'chat' and 'dm'); routes in worker/crew-messages.ts; rules in src/crew/logic/messages.ts.
