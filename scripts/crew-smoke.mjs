// Smoke checks for The Crew's API, run over HTTP against a local dev server (npx vite --port 5288).
// Usage: node scripts/crew-smoke.mjs <section…>   (CREW_BASE overrides http://localhost:5288)
// Locally, .dev.vars uses Turnstile's always-pass test secret and ADMIN_DEV_BYPASS, so joins and team calls need no secrets.
// Every run makes new members with random names; they are real rows in the LOCAL database only.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";

const BASE = process.env.CREW_BASE ?? "http://localhost:5288";
const run = Math.random().toString(36).slice(2, 7);

export function expect(cond, label) {
  if (!cond) {
    console.error(`✗ ${label}`);
    process.exit(1);
  }
  console.log(`✓ ${label}`);
}

async function call(path, { method = "GET", body, cookie, raw = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}/api/crew${path}`, { method, headers, body: body && JSON.stringify(body), redirect: "manual" });
  if (raw) return res;
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

/** joins a new member; returns their cookie, /me, and a caller that sends their cookie */
export async function join(name, opts = {}) {
  const res = await call("/join", {
    method: "POST",
    raw: true,
    body: { displayName: `${name} ${run}`, adult: true, token: "XXXX.DUMMY.TOKEN.XXXX", player: true, maker: false, ...opts },
  });
  if (res.status !== 201) throw new Error(`join ${name}: ${res.status} ${await res.text()}`);
  const cookie = res.headers.get("set-cookie").split(";")[0];
  const me = await call("/me", { cookie });
  return { cookie, member: me.data.member, as: (path, o = {}) => call(path, { ...o, cookie }) };
}

export const team = (path, opts) => call(`/team${path}`, opts);
export const pub = (path, opts) => call(path, opts);
export const tag = run;

const sections = {
  async "demo-writes"() {
    const realOpen = (await team("/waves")).data.waves.filter((w) => w.status === "open").map((w) => w.id);
    const title = `Demo wave ${run}`;
    const made = await team("/waves?demo=1", { method: "POST", body: { title, build: "Yard 0.2", ask: "Try it", playUrl: "/yard/" } });
    expect(made.status === 201, "team can start a demo wave");
    expect((await team("/waves?demo=1")).data.waves.some((w) => w.title === title), "demo wave is in the demo list");
    const real = (await team("/waves")).data.waves;
    expect(!real.some((w) => w.title === title), "demo wave is not in the real list");
    expect(realOpen.every((id) => real.find((w) => w.id === id)?.status === "open"), "real open waves stay open");

    const author = await join("Author");
    await author.as("/deck", { method: "POST", body: { body: `hello ${run}` } });
    const post = (await pub("/deck")).data.posts.find((p) => p.body === `hello ${run}`);
    const reporter = await join("Reporter");
    await reporter.as("/report", { method: "POST", body: { targetType: "post", targetId: post.id, reason: "spam" } });
    const report = (await team("/reports")).data.reports.find((r) => r.target_id === post.id);
    expect(!!report, "a real report is in the real queue");
    const wrong = await team(`/reports/${report.id}?demo=1`, { method: "POST", body: { action: "kept" } });
    expect(wrong.status === 404, "deciding a real report in demo mode is refused");
    const right = await team(`/reports/${report.id}`, { method: "POST", body: { action: "kept" } });
    expect(right.status === 200, "deciding it in real mode works");
  },

  async projects() {
    const a = await join("Lead", { player: false, maker: true });
    const b = await join("Player");
    const c = await join("Interviewer", { maker: true });
    const d = await join("Outsider", { maker: true });

    const made = await a.as("/projects", { method: "POST", body: { title: `Warm spaces ${run}`, hill: "Older people find a warm, friendly room nearby", challenge: "Winter loneliness", kind: "community", participation: "involve" } });
    expect(made.status === 201 && made.data.id, "a maker starts a project");
    const id = made.data.id;
    expect((await b.as("/projects", { method: "POST", body: { title: "Nope project", kind: "community" } })).status === 403, "a player-only member can't start one");
    expect((await pub("/projects")).data.projects.some((p) => p.id === id), "the public list shows it");
    expect((await pub(`/projects/${id}`)).status === 401, "the public can't open it");

    const asked = await c.as(`/projects/${id}/requests`, { method: "POST", body: { role: "interviewer", note: "I can run interviews" } });
    expect(asked.status === 201, "a member asks to join");
    expect((await c.as(`/projects/${id}/requests`, { method: "POST", body: { role: "interviewer" } })).status === 409, "asking twice is refused");
    const asLead = (await a.as(`/projects/${id}`)).data;
    expect(asLead.viewer === "project" && asLead.role === "lead", "the creator is the lead");
    const req = asLead.requests.find((r) => r.role === "interviewer");
    expect(!!req, "the lead sees the request");
    expect((await c.as(`/projects/${id}/requests/${req.id}`, { method: "POST", body: { decision: "accept" } })).status === 403, "only the lead decides");
    expect((await a.as(`/projects/${id}/requests/${req.id}`, { method: "POST", body: { decision: "accept" } })).status === 200, "the lead accepts");
    expect((await c.as("/me")).data.quests.find((q) => q.key === "join_project")?.done, "joining ticks the quest");

    const part = await c.as(`/projects/${id}/participants`, { method: "POST", body: { code: "P-01", consentHow: "spoken", consentOn: "2026-12-07" } });
    expect(part.status === 201, "the team records an adult participant by code");
    const kid = await c.as(`/projects/${id}/participants`, { method: "POST", body: { code: "P-02", consentHow: "written", consentOn: "2026-12-07", isChild: true, parentConsent: true } });
    expect(kid.status === 400 && /safeguarding/i.test(kid.data.error), "a young person needs a safeguarding lead first");

    const evidence = await c.as(`/projects/${id}/items`, { method: "POST", body: { kind: "evidence", body: "The library is warm but closes at five", data: { quadrant: "says", source: "interview" }, participantId: part.data.id } });
    expect(evidence.status === 201, "a project member adds evidence");
    expect((await c.as("/me")).data.quests.find((q) => q.key === "contribute")?.done, "contributing ticks the quest");
    expect((await d.as(`/projects/${id}/items`, { method: "POST", body: { kind: "idea", body: "x" } })).status === 403, "an outsider can't add anything");

    const asOutsider = (await d.as(`/projects/${id}`)).data;
    expect(asOutsider.viewer === "crew", "an outsider sees it as crew");
    expect(!asOutsider.items.some((i) => i.kind === "evidence"), "an outsider sees no evidence");
    expect(asOutsider.participants === undefined, "an outsider sees no participants");

    expect((await a.as(`/projects/${id}/moves`, { method: "POST", body: { to: "ideate", reason: "skip" } })).status === 400, "can't skip a stage");
    expect((await a.as(`/projects/${id}/moves`, { method: "POST", body: { to: "define", reason: "" } })).status === 400, "a move needs a reason");
    expect((await c.as(`/projects/${id}/moves`, { method: "POST", body: { to: "define", reason: "Enough notes" } })).status === 403, "only the lead moves");
    expect((await a.as(`/projects/${id}/moves`, { method: "POST", body: { to: "define", reason: "Enough notes to frame it" } })).status === 200, "the lead moves to Define");
    const after = (await a.as(`/projects/${id}`)).data;
    expect(after.project.stage === "define" && after.moves.some((m) => m.reason === "Enough notes to frame it"), "the move is logged with its reason");

    const idea = await c.as(`/projects/${id}/items`, { method: "POST", body: { kind: "idea", body: "Warm-space map on the library noticeboard" } });
    expect((await c.as(`/projects/${id}/votes`, { method: "POST", body: { itemId: idea.data.id, dots: 3 } })).status === 200, "three dots on one idea");
    expect((await c.as(`/projects/${id}/votes`, { method: "POST", body: { itemId: idea.data.id, dots: 4 } })).status === 400, "no more than three dots");

    const before = (await a.as(`/projects/${id}`)).data.items.filter((i) => i.kind === "evidence").length;
    expect((await c.as(`/projects/${id}/participants/${part.data.id}/withdraw`, { method: "POST" })).status === 200, "a participant withdraws");
    const left = (await a.as(`/projects/${id}`)).data;
    expect(left.items.filter((i) => i.kind === "evidence").length === before - 1 && !left.participants.some((p) => p.code === "P-01"), "their evidence and record are gone");

    const demo = await d.as(`/projects/demo-p01`);
    expect(demo.status === 404, "a real member can't open a demo project");
  },

  async playbacks() {
    const a = await join("Lead", { player: false, maker: true });
    const c = await join("Maker", { maker: true });
    const d = await join("Reporter");
    const { data: made } = await a.as("/projects", { method: "POST", body: { title: `Harbour quest ${run}`, kind: "game" } });
    const id = made.id;
    const req = await c.as(`/projects/${id}/requests`, { method: "POST", body: { role: "maker" } });
    await a.as(`/projects/${id}/requests/${req.data.id}`, { method: "POST", body: { decision: "accept" } });

    const pb = await c.as(`/projects/${id}/playbacks`, { method: "POST", body: { learned: `Players miss the harbour ${run}`, next: "Try a map", roleWanted: "test-lead" } });
    expect(pb.status === 201, "a project member posts a playback");
    expect((await d.as(`/projects/${id}/playbacks`, { method: "POST", body: { learned: "x" } })).status === 403, "an outsider can't post one");
    const deck = (await pub("/deck")).data.posts;
    const card = deck.find((p) => p.type === "playback" && p.learned?.includes(run));
    expect(!!card && card.project?.id === id && card.roleWanted === "test-lead", "the playback is on the deck with its project and role wanted");
    expect(deck.some((p) => p.type === "post"), "posts are still on the deck");

    const ev = await c.as(`/projects/${id}/items`, { method: "POST", body: { kind: "evidence", body: `Hard to find the harbour ${run}`, data: { quadrant: "says", source: "playtest" } } });
    expect((await c.as("/report", { method: "POST", body: { targetType: "item", targetId: ev.data.id, reason: "unsafe" } })).status === 201, "a member reports a project item");
    const queued = (await team("/reports")).data.reports.find((r) => r.target_id === ev.data.id);
    expect(queued?.target_text?.includes(run), "the team queue shows the reported text");
    expect((await team(`/reports/${queued.id}`, { method: "POST", body: { action: "hidden" } })).status === 200, "the team hides it");
    expect(!(await a.as(`/projects/${id}`)).data.items.some((i) => i.id === ev.data.id), "hiding reported evidence deletes it");

    const waveId = (await team("/waves")).data.waves[0]?.id;
    await a.as(`/projects/${id}`, { method: "PATCH", body: { waveId } });
    const wave = await d.as(`/projects/${id}/wave`);
    expect(wave.status === 200 && typeof wave.data.responses === "number", "the linked playtest's totals are shown");
    expect(!JSON.stringify(wave.data).includes("quotes"), "and never players' words");

    expect((await d.as("/report", { method: "POST", body: { targetType: "playback", targetId: pb.data.id, reason: "spam" } })).status === 201, "a playback can be reported");
    const q2 = (await team("/reports")).data.reports.find((r) => r.target_id === pb.data.id);
    expect((await team(`/reports/${q2.id}`, { method: "POST", body: { action: "removed" } })).status === 200, "the team removes its author");
    const p = (await a.as(`/projects/${id}`)).data;
    expect(!p.members.some((m) => m.id === c.member.id), "a removed member leaves every project");
    const own = await a.as("/projects", { method: "POST", body: { title: `Led by ${run}`, kind: "community" } });
    await a.as("/deck", { method: "POST", body: { body: `lead post ${run}` } });
    const postId = (await pub("/deck")).data.posts.find((x) => x.body === `lead post ${run}`).id;
    await d.as("/report", { method: "POST", body: { targetType: "post", targetId: postId, reason: "unkind" } });
    const q3 = (await team("/reports")).data.reports.find((r) => r.target_id === postId);
    await team(`/reports/${q3.id}`, { method: "POST", body: { action: "removed" } });
    const list = (await pub("/projects")).data.projects;
    expect(list.find((x) => x.id === own.data.id)?.status === "paused", "a removed lead's project is paused");
  },

  async leaving() {
    const a = await join("Lead", { player: false, maker: true });
    const c = await join("Helper", { maker: true });
    const p = await join("Switcher");
    expect((await p.as("/me", { method: "PATCH", body: { maker: true, skills: "Figma, React" } })).status === 200, "a player turns on making");
    const me = (await p.as("/me")).data;
    expect(me.member.isMaker && me.member.isPlayer && me.member.skills === "Figma, React", "their profile shows both tracks and skills");
    expect((await p.as("/me", { method: "PATCH", body: { player: false, maker: false } })).status === 400, "they can't turn both off");

    const { data: made } = await a.as("/projects", { method: "POST", body: { title: `Leaving test ${run}`, kind: "community" } });
    const id = made.id;
    const req = await c.as(`/projects/${id}/requests`, { method: "POST", body: { role: "interviewer" } });
    await a.as(`/projects/${id}/requests/${req.data.id}`, { method: "POST", body: { decision: "accept" } });
    const idea = await a.as(`/projects/${id}/items`, { method: "POST", body: { kind: "idea", body: `Idea by the lead ${run}` } });
    await a.as(`/projects/${id}/votes`, { method: "POST", body: { itemId: idea.data.id, dots: 2 } });

    const preview = (await a.as("/leave")).data;
    expect(preview.blockers?.some((b) => b.id === id && b.as === "lead"), "the leave screen lists the project they lead");
    const blocked = await a.as("/leave", { method: "POST" });
    expect(blocked.status === 409 && blocked.data.blockers?.length, "a lead can't leave");
    expect((await a.as(`/projects/${id}/lead`, { method: "POST", body: { memberId: c.member.id } })).status === 200, "they hand the lead on");
    expect((await a.as("/leave", { method: "POST" })).status === 200, "then they can leave");

    const view = (await c.as(`/projects/${id}`)).data;
    const left = view.items.find((i) => i.id === idea.data.id);
    expect(left?.author === "Former member", "their idea stays, by a former member");
    expect(!view.votes.totals[idea.data.id], "their votes are gone");
    expect(view.role === "lead", "the new lead runs the project");
  },

  async signin() {
    expect((await pub("/mail")).data.ready === true, "email is ready (CREW_MAIL_DEV=log on localhost)");
    const m = await join("Mailer");
    const email = `mailer-${run}@example.com`;
    const set = await m.as("/me/email", { method: "POST", body: { email } });
    const confirmLink = set.headers.get("x-dev-link");
    expect(set.status === 200 && !!confirmLink, "adding an email sends a confirm link");
    const press = (url) => fetch(url, { method: "POST", redirect: "manual", headers: { Origin: new URL(url).origin } });
    const confirmed = await press(confirmLink);
    expect(confirmed.status === 303 && (await m.as("/me")).data.member.emailConfirmed, "opening it confirms the email");

    const unknown = await pub("/signin", { method: "POST", body: { email: `nobody-${run}@example.com` } });
    expect(unknown.status === 200 && unknown.data.ok && !unknown.headers.get("x-dev-link"), "an unknown email gets the same answer and no link");
    const asked = await pub("/signin", { method: "POST", body: { email: email.toUpperCase() } });
    const link = asked.headers.get("x-dev-link");
    expect(asked.data.ok && !!link, "a member's email gets a sign-in link");
    const opened = await press(link);
    const cookie = opened.headers.get("set-cookie")?.split(";")[0];
    expect(opened.status === 303 && !!cookie, "opening it signs in on this device");
    const me = await pub("/me", { cookie });
    expect(me.data.member?.id === m.member.id, "as the same member");
    const again = await press(link);
    expect(again.headers.get("location")?.includes("expired=1") && !again.headers.get("set-cookie"), "the link doesn't work twice");

    const third = await pub("/signin", { method: "POST", body: { email } });
    expect(!!third.headers.get("x-dev-link"), "a third link in the hour is sent");
    const fourth = await pub("/signin", { method: "POST", body: { email } });
    expect(fourth.data.ok && !fourth.headers.get("x-dev-link"), "a fourth isn't, with the same answer");
    const other = await join("Copycat");
    const copy = await other.as("/me/email", { method: "POST", body: { email } });
    expect(copy.status === 200 && copy.data.ok && !copy.headers.get("x-dev-link"), "a confirmed email gets the same answer and no link when someone else adds it");
    expect((await other.as("/me")).data.member.email !== email, "and it isn't put on their account");
  },

  async suggested() {
    // a made-up suggestion id isn't accepted
    const lead = await join("Starter", { maker: true });
    const bad = await lead.as("/projects", { method: "POST", body: { title: `Odd ${run}`, suggestionId: "not-a-suggestion" } });
    expect(bad.status === 400, "an unknown suggestion is refused");
    // the first maker starts a suggestion; the project remembers it
    const pick = ["fresh-food", "safer-walk", "warm-winter", "good-neighbours"][Math.floor(Math.random() * 4)];
    // earlier local runs may have started it already; then that project is the one under way
    const running = (await lead.as("/projects")).data.projects.find((p) => p.suggestion_id === pick && ["active", "paused"].includes(p.status));
    let firstId = running?.id;
    if (!firstId) {
      const first = await lead.as("/projects", { method: "POST", body: { title: `Suggested ${run}`, suggestionId: pick } });
      const listed = (await lead.as("/projects")).data.projects.find((p) => p.id === first.data.id);
      expect(first.status === 201 && listed?.suggestion_id === pick, "a project started from a suggestion is linked to it");
      firstId = first.data.id;
    }
    // a second maker is pointed at it instead of starting a copy
    const second = await join("Second", { maker: true });
    const again = await second.as("/projects", { method: "POST", body: { title: `Copy ${run}`, suggestionId: pick } });
    const under = (await lead.as("/projects")).data.projects.filter((p) => p.suggestion_id === pick && ["active", "paused"].includes(p.status)).map((p) => p.id);
    expect(again.status === 409 && under.includes(again.data.projectId) && !!firstId, "a second start points to the project under way");
  },

  async "open-projects"() {
    // the six suggested projects are real, open projects with no lead yet
    const { projects } = (await pub("/projects")).data;
    const open = projects.filter((p) => p.id.startsWith("sug-"));
    expect(open.length === 6 && open.every((p) => !p.is_demo && p.suggestion_id === p.id.slice(4)), "the six suggested projects are on the public board");
    expect(!projects.some((p) => p.is_demo), "no sample projects on the board");
    const leaderless = open.find((p) => p.members === 0);
    if (leaderless) {
      const player = await join("Player only");
      const asked = await player.as(`/projects/${leaderless.id}/requests`, { method: "POST", body: { role: "member" } });
      expect(asked.status === 403, "someone who doesn't make projects can't take the lead");
      const first = await join("First maker", { maker: true });
      const r = await first.as(`/projects/${leaderless.id}/requests`, { method: "POST", body: { role: "interviewer" } });
      const view = (await first.as(`/projects/${leaderless.id}`)).data;
      expect(r.status === 201 && r.data.lead === true && view.role === "lead", "the first maker to join a project with no lead leads it");
      const second = await join("Second maker", { maker: true });
      const r2 = await second.as(`/projects/${leaderless.id}/requests`, { method: "POST", body: { role: "interviewer" } });
      expect(r2.status === 201 && !r2.data.lead, "the next one asks the lead as usual");
    }
    // a team adds to any stage: a note files under its own stage
    const lead = await join("Any stage", { maker: true });
    const { data: made } = await lead.as("/projects", { method: "POST", body: { title: `Any stage ${run}` } });
    const idea = await lead.as(`/projects/${made.id}/items`, { method: "POST", body: { kind: "idea", body: "An early idea" } });
    const items = (await lead.as(`/projects/${made.id}`)).data.items;
    expect(idea.status === 201 && items.find((i) => i.id === idea.data.id)?.stage === "ideate", "an idea added at Empathise is filed under Ideate");
  },

  async "real-pages"() {
    // Home's numbers come from real rows only
    const now = await pub("/now");
    const { projects } = (await pub("/projects")).data;
    const waves = (await pub("/waves")).data.waves;
    const posts = (await pub("/deck")).data.posts;
    expect(now.status === 200 && Number.isInteger(now.data.members), "Home gets a real member count");
    const running = projects.filter((p) => p.status === "active" || p.status === "paused");
    expect(now.data.projects.open === running.length && now.data.projects.needLead === running.filter((p) => !p.members).length, "and the real project counts");
    expect((now.data.wave?.id ?? null) === (waves[0]?.id ?? null), "and the build that's open now, if any");
    expect(now.data.posts === posts.length && !posts.some((p) => p.is_demo), "and the deck, with no samples on it");
    // a lead sees what a joiner works with and wants to work on
    const lead = await join("Wants lead", { maker: true });
    const { data: made } = await lead.as("/projects", { method: "POST", body: { title: `Wants ${run}` } });
    const joiner = await join("Joiner", { maker: true, skills: "interviews", wants: `older neighbours ${run}` });
    await joiner.as(`/projects/${made.id}/requests`, { method: "POST", body: { role: "interviewer" } });
    const req = (await lead.as(`/projects/${made.id}`)).data.requests?.find((r) => r.member_id === joiner.member.id);
    expect(req?.skills === "interviews" && req?.wants === `older neighbours ${run}`, "the lead sees what they work with and want to work on");
  },

  async teams() {
    // a member starts a team and leads it
    const lead = await join("Team lead", { maker: true });
    const made = await lead.as("/teams", { method: "POST", body: { name: `Lighthouse ${run}`, about: "A test team" } });
    expect(made.status === 201, "a member starts a team");
    const id = made.data.id;
    const view = (await lead.as(`/teams/${id}`)).data;
    expect(view.role === "lead" && view.members.length === 1, "and leads it");
    const outsider = await join("Not in team");
    expect((await outsider.as(`/teams/${id}`)).status === 404, "someone outside the team can't open it");

    // any team member invites by email; the link shows a page, the button does the work
    const email = `invitee-${run}@example.com`;
    const sent = await lead.as(`/teams/${id}/invites`, { method: "POST", body: { email } });
    const link = sent.headers.get("x-dev-link");
    expect(sent.status === 201 && !!link, "a team member sends an invite");
    expect((await lead.as(`/teams/${id}`)).data.invites.some((i) => i.email === email), "the team sees it waiting");
    const page = await fetch(link, { redirect: "manual" });
    expect(page.status === 200 && (await page.text()).includes("Crew name"), "the invite opens a page asking for a crew name");
    const origin = new URL(link).origin;
    const accept = (form, from = origin) =>
      fetch(link, { method: "POST", redirect: "manual", headers: { Origin: from, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form) });
    expect(!(await accept({ displayName: `Invitee ${run}` })).headers.get("set-cookie"), "nobody joins without saying they're 18 or over");
    expect(!(await accept({ displayName: `Invitee ${run}`, adult: "yes" }, "https://elsewhere.example")).headers.get("set-cookie"), "a form on another site can't use it");
    const joined = await accept({ displayName: `Invitee ${run}`, adult: "yes" });
    const cookie = joined.headers.get("set-cookie")?.split(";")[0];
    expect(joined.status === 303 && !!cookie, "accepting makes their own account and signs them in");
    const invitee = { as: (path, o = {}) => pub(path, { ...o, cookie }) };
    const me = (await invitee.as("/me")).data.member;
    expect(me.email === email && me.emailConfirmed, "their email is their login from now on");
    expect((await invitee.as(`/teams/${id}`)).data.role === "member", "and they're in the team");
    expect(!(await accept({ displayName: `Again ${run}`, adult: "yes" })).headers.get("set-cookie"), "an invite works once");

    // the team's own deck: team only, not on the crew's deck
    await invitee.as(`/teams/${id}/posts`, { method: "POST", body: { body: `team note ${run}` } });
    expect((await lead.as(`/teams/${id}`)).data.posts.some((p) => p.body === `team note ${run}`), "the team has its own deck");
    expect(!(await pub("/deck")).data.posts.some((p) => p.body === `team note ${run}`), "which stays off the crew's deck");
    expect((await outsider.as(`/teams/${id}/posts`, { method: "POST", body: { body: "hi" } })).status === 404, "outsiders can't post on it");

    // a team idea starts with an empty plan and placeholders, and can't start until it's written
    const idea = await invitee.as(`/teams/${id}/ideas`, { method: "POST", body: { title: `Seats at stops ${run}` } });
    expect(idea.status === 201, "any team member writes an idea");
    const ideaId = idea.data.id;
    expect((await lead.as(`/teams/${id}/ideas/${ideaId}/start`, { method: "POST" })).status === 409, "an idea without a problem, source and description can't start");
    await invitee.as(`/teams/${id}/ideas/${ideaId}`, {
      method: "PATCH",
      body: {
        title: `Seats at stops ${run}`, problem: "People stand at stops with no seat.", sourceLabel: "Our count at 10 stops",
        description: "Find the stops where a seat matters most.", plan: { empathise: "Wait at 10 stops\nTalk to 6 people" },
      },
    });
    expect((await invitee.as(`/teams/${id}/ideas/${ideaId}/start`, { method: "POST" })).status === 403, "only the team lead starts a project");
    const started = await lead.as(`/teams/${id}/ideas/${ideaId}/start`, { method: "POST" });
    expect(started.status === 201, "the lead starts it once it's written");
    const project = (await invitee.as(`/projects/${started.data.projectId}`)).data;
    expect(project.role === "member" && project.project.lead_id === lead.member.id && project.project.team_id === id, "the team runs it: lead leads, members are on it");
    expect(JSON.parse(project.project.plan).empathise.length === 2, "and it carries the team's plan");

    // the team takes on a suggested project with no lead
    const board = (await pub("/projects")).data.projects;
    const free = board.find((p) => p.id.startsWith("sug-") && !p.members);
    if (free) {
      const took = await lead.as(`/teams/${id}/take`, { method: "POST", body: { suggestionId: free.suggestion_id } });
      expect(took.status === 200, "the team takes on a suggested project");
      const sug = (await invitee.as(`/projects/${free.id}`)).data;
      expect(sug.role === "member" && sug.project.lead_id === lead.member.id, "and runs it");
      const other = await join("Other lead", { maker: true });
      const t2 = (await other.as("/teams", { method: "POST", body: { name: `Other ${run}` } })).data.id;
      expect((await other.as(`/teams/${t2}/take`, { method: "POST", body: { suggestionId: free.suggestion_id } })).status === 409, "a second team can't take it");
    }

    // an email that can't be sent: a clear message, and no dead invite left behind
    const failed = await lead.as(`/teams/${id}/invites`, { method: "POST", body: { email: `nobody-${run}@example.invalid` } });
    expect(failed.status === 502 && /couldn't send/i.test(failed.data.error ?? ""), "an invite email that can't be sent says so");
    expect(!(await lead.as(`/teams/${id}`)).data.invites.some((i) => i.email === `nobody-${run}@example.invalid`), "and leaves no invite waiting");

    // someone invited later joins the team's projects too
    const later = (await lead.as(`/teams/${id}/invites`, { method: "POST", body: { email: `later-${run}@example.com` } })).headers.get("x-dev-link");
    const r = await fetch(later, { method: "POST", redirect: "manual", headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ displayName: `Later ${run}`, adult: "yes" }) });
    const laterCookie = r.headers.get("set-cookie")?.split(";")[0];
    expect((await pub(`/projects/${started.data.projectId}`, { cookie: laterCookie })).data.role === "member", "someone who joins the team later is on its projects");
  },

  async canvas() {
    // the Value Proposition Canvas is a team tool: off unless the team has it switched on (brighter.ai does)
    const lead = await join("Canvas lead", { maker: true });
    const teamId = (await lead.as("/teams", { method: "POST", body: { name: `Canvas team ${run}` } })).data.id;
    expect((await lead.as(`/canvases?team=${teamId}`)).data.enabled === false, "a team without the tool keeps the default stages only");
    expect((await lead.as("/canvases", { method: "POST", body: { teamId, segment: "Cafés" } })).status === 403, "and can't make a canvas");
    localSql(`UPDATE crew_teams SET tools = '["vpc"]' WHERE id = '${teamId}'`);
    expect((await lead.as(`/canvases?team=${teamId}`)).data.enabled === true, "a team with the tool switched on gets the canvas");
    const outsider = await join("Canvas outsider");
    expect((await outsider.as(`/canvases?team=${teamId}`)).status === 404, "the team's canvases are private to the team");

    // one customer group per canvas; jobs, pains, gains, and what answers them
    const made = await lead.as("/canvases", { method: "POST", body: { teamId, segment: `Independent cafés ${run}` } });
    expect(made.status === 201, "a team member starts a canvas for one customer group");
    const cid = made.data.id;
    const add = (box, body, answers) => lead.as(`/canvases/${cid}/items`, { method: "POST", body: { box, body, answers } });
    const pain = (await add("pains", "Rotas take 3 hours a week")).data.id;
    const gain = (await add("gains", "Evenings free")).data.id;
    await lead.as(`/canvases/${cid}/items/${pain}`, { method: "PATCH", body: { top: true } });
    await lead.as(`/canvases/${cid}/items/${gain}`, { method: "PATCH", body: { top: true } });
    let c = (await lead.as(`/canvases?team=${teamId}`)).data.canvases.find((x) => x.id === cid);
    expect(c.fit.top === 2 && c.fit.answered === 0, "marking what matters most shows what nothing answers yet");
    expect((await add("relievers", "Rota drafted in 10 minutes", pain)).status === 201, "a pain reliever says which pain it answers");
    c = (await lead.as(`/canvases?team=${teamId}`)).data.canvases.find((x) => x.id === cid);
    expect(c.fit.answered === 1 && c.fit.open.length === 1 && c.fit.open[0].id === gain, "fit counts it as answered");
    expect((await add("creators", "Something", pain)).status === 400, "a gain creator can't answer a pain");
    const other = (await lead.as("/canvases", { method: "POST", body: { teamId, segment: `Other ${run}` } })).data.id;
    const elsewhere = (await lead.as(`/canvases/${other}/items`, { method: "POST", body: { box: "pains", body: "x" } })).data.id;
    expect((await add("relievers", "Something", elsewhere)).status === 400, "or a pain on another canvas");
    expect((await outsider.as(`/canvases/${cid}/items`, { method: "POST", body: { box: "jobs", body: "x" } })).status === 404, "outsiders can't write on it");
    expect((await lead.as(`/canvases/${cid}/items/${pain}`, { method: "DELETE" })).status === 200, "items can be taken off");

    // a canvas on a project the team runs: everyone on the project sees it, the team's own stay private
    const idea = (await lead.as(`/teams/${teamId}/ideas`, {
      method: "POST",
      body: { title: `Canvas project ${run}`, problem: "Cafés lose hours to rotas.", sourceLabel: "Our interviews, Dec 2026", description: "Cut rota time." },
    })).data.id;
    const projectId = (await lead.as(`/teams/${teamId}/ideas/${idea}/start`, { method: "POST" })).data.projectId;
    const onProject = await lead.as("/canvases", { method: "POST", body: { teamId, projectId, segment: `Café owners ${run}` } });
    expect(onProject.status === 201, "a canvas can sit on a project the team runs");
    const joiner = await join("Canvas joiner", { maker: true });
    expect((await joiner.as(`/canvases?project=${projectId}`)).data.enabled === false, "someone not on the project doesn't see it");
    await joiner.as(`/projects/${projectId}/requests`, { method: "POST", body: { role: "member" } });
    const req = (await lead.as(`/projects/${projectId}`)).data.requests.find((r) => r.member_id === joiner.member.id);
    await lead.as(`/projects/${projectId}/requests/${req.id}`, { method: "POST", body: { decision: "accept", role: "member" } });
    const seen = (await joiner.as(`/canvases?project=${projectId}`)).data;
    expect(seen.enabled && seen.canvases.length === 1 && seen.canvases[0].id === onProject.data.id, "everyone on the project sees its canvas, and only that one");
    expect((await joiner.as(`/canvases/${onProject.data.id}/items`, { method: "POST", body: { box: "jobs", body: "Plan the week" } })).status === 201, "and can add to it");
    expect((await joiner.as(`/canvases/${cid}/items`, { method: "POST", body: { box: "jobs", body: "x" } })).status === 404, "but not to the team's own canvases");
    const plain = (await (await join("Plain lead", { maker: true })).as("/projects", { method: "POST", body: { title: `Plain ${run}` } })).data.id;
    expect((await lead.as("/canvases", { method: "POST", body: { teamId, projectId: plain, segment: "x" } })).status === 400, "only on projects this team runs");
  },

  async icm() {
    // a project as an ICM workspace: a team tool, off unless the team has it switched on (brighter.ai does)
    const lead = await join("ICM lead", { maker: true });
    const teamId = (await lead.as("/teams", { method: "POST", body: { name: `ICM team ${run}` } })).data.id;
    const idea = (await lead.as(`/teams/${teamId}/ideas`, {
      method: "POST",
      body: {
        title: `ICM project ${run}`, problem: "Cafés lose 3 hours a week to rotas.", sourceLabel: "Our interviews, Dec 2026",
        description: "Cut rota time.", plan: { empathise: "Talk to 6 café owners", define: "Write one point of view" },
      },
    })).data.id;
    const pid = (await lead.as(`/teams/${teamId}/ideas/${idea}/start`, { method: "POST" })).data.projectId;
    expect((await lead.as(`/projects/${pid}/icm?check=1`)).data.enabled === false, "a team without the tool has no ICM export");
    expect((await lead.as(`/projects/${pid}/icm`, { raw: true })).status === 404, "and can't download one");
    localSql(`UPDATE crew_teams SET tools = '["vpc","icm"]' WHERE id = '${teamId}'`);
    expect((await lead.as(`/projects/${pid}/icm?check=1`)).data.enabled === true, "with the tool switched on, the project offers the export");

    const note = await lead.as(`/projects/${pid}/items`, {
      method: "POST", body: { kind: "evidence", body: `Owner A: Sunday nights go on the rota ${run}`, data: { quadrant: "says", source: "interview" } },
    });
    expect(note.status === 201, "the team records a note");
    const res = await lead.as(`/projects/${pid}/icm`, { raw: true });
    expect(res.status === 200 && res.headers.get("content-type") === "application/zip", "the download is a zip");
    expect(/attachment; filename="[\w.-]+\.zip"/.test(res.headers.get("content-disposition") ?? ""), "with a file name");
    const dir = mkdtempSync(joinPath(tmpdir(), "crew-icm-"));
    const file = joinPath(dir, "w.zip");
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    const list = execFileSync("unzip", ["-Z1", file]).toString();
    expect(/\/CLAUDE\.md\n/.test(list) && /\/CONTEXT\.md\n/.test(list), "it has CLAUDE.md and CONTEXT.md at the top");
    expect(["01-empathise", "02-define", "03-ideate", "04-prototype", "05-test", "06-implement"].every((st) => list.includes(`stages/${st}/CONTEXT.md`)), "and a numbered folder with a contract for each stage");
    execFileSync("unzip", ["-q", file, "-d", dir]);
    const root = joinPath(dir, list.split("\n")[0].split("/")[0]);
    const read = (f) => readFileSync(joinPath(root, f), "utf8");
    expect(read("stages/01-empathise/references/crew-notes.md").includes(`Sunday nights go on the rota ${run}`), "the team's notes are filed under their stage");
    expect(read("stages/01-empathise/CONTEXT.md").includes("Talk to 6 café owners"), "each stage carries the team's plan for it");
    expect(read("_config/brief.md").includes("Our interviews, Dec 2026"), "the brief carries the problem and its source");
    const all = list.split("\n").filter((f) => f && !f.endsWith("/")).map((f) => readFileSync(joinPath(dir, f), "utf8")).join("\n");
    expect(!all.includes(lead.member.displayName), "nobody's name is in it");

    const outsider = await join("ICM outsider");
    expect((await outsider.as(`/projects/${pid}/icm`, { raw: true })).status === 404, "someone not on the project can't download it");
    expect((await outsider.as(`/projects/${pid}/icm?check=1`)).data.enabled === false, "or see that it exists");
  },

  async messages() {
    // Messages like Gasphere's: an inbox of team chats and one-to-one messages; DMs only between people who work together
    const lead = await join("Msg lead", { maker: true });
    const teamId = (await lead.as("/teams", { method: "POST", body: { name: `Msg team ${run}` } })).data.id;
    const viaInvite = async (name) => {
      const link = (await lead.as(`/teams/${teamId}/invites`, { method: "POST", body: { email: `${name.toLowerCase()}-${run}@example.com` } })).headers.get("x-dev-link");
      const res = await fetch(link, { method: "POST", redirect: "manual", headers: { Origin: new URL(link).origin, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ displayName: `${name} ${run}`, adult: "yes" }) });
      const cookie = res.headers.get("set-cookie").split(";")[0];
      return { cookie, member: (await pub("/me", { cookie })).data.member, as: (path, o = {}) => pub(path, { ...o, cookie }) };
    };
    const mate = await viaInvite("Mate"), other = await viaInvite("Other");
    const stranger = await join("Msg stranger");

    // the team chat is a team tool
    expect((await lead.as(`/messages/team/${teamId}`)).status === 404, "a team without the chat tool has no team conversation");
    expect(!(await lead.as("/messages")).data.chats.some((c) => c.key === `team:${teamId}`), "and none in the inbox");
    localSql(`UPDATE crew_teams SET tools = '["chat"]' WHERE id = '${teamId}'`);
    expect((await lead.as(`/teams/${teamId}`)).data.team.chat === true, "the team page knows the chat is on");
    const first = await lead.as(`/messages/team/${teamId}`, { method: "POST", body: { body: `Morning ${run}\nStand-up at 10?` } });
    expect(first.status === 201 && first.data.message.body.includes("\n") && first.data.message.mine, "a team member posts to the team chat, line breaks kept");
    await mate.as(`/messages/team/${teamId}`, { method: "POST", body: { body: `On my way ${run}` } });
    const thread = (await other.as(`/messages/team/${teamId}`)).data;
    expect(thread.group === true && thread.canSend && thread.messages.length === 2 && thread.messages[1].name === `Mate ${run}` && thread.messages[1].member, "everyone in the team reads it, oldest first, with names");
    expect((await other.as(`/messages/team/${teamId}?after=${encodeURIComponent(first.data.message.created_at)}`)).data.messages.length === 1, "asking for what's new returns only newer messages");
    expect((await stranger.as(`/messages/team/${teamId}`)).status === 404, "someone outside the team can't read it");
    expect((await stranger.as(`/messages/team/${teamId}`, { method: "POST", body: { body: "hi" } })).status === 404, "or post to it");
    expect(!(await pub("/deck")).data.posts?.some((p) => p.body.includes(run) && p.body.includes("Stand-up")), "team chat never reaches the crew's deck");
    expect((await lead.as(`/messages/team/${teamId}`, { method: "POST", body: { body: "   " } })).status === 400, "an empty message is refused");

    // the inbox: unread counts, newest first, and who you can start a conversation with
    const inbox = (await lead.as("/messages")).data;
    const tc = inbox.chats.find((c) => c.key === `team:${teamId}`);
    expect(tc && tc.unread === 1 && tc.last.body === `On my way ${run}` && tc.title === `Msg team ${run}`, "the inbox shows the team chat, its last message and 1 unread");
    expect(inbox.people.some((p) => p.id === mate.member.id) && !inbox.people.some((p) => p.id === stranger.member.id), "you can start a message with teammates, not strangers");
    await lead.as(`/messages/team/${teamId}`);
    expect((await lead.as("/messages")).data.chats.find((c) => c.key === `team:${teamId}`).unread === 0, "opening the conversation marks it read");

    // one-to-one
    const dm = await lead.as(`/messages/dm/${mate.member.id}`, { method: "POST", body: { body: `Coffee at 3? ${run}` } });
    expect(dm.status === 201, "a member messages a teammate directly");
    const mateDm = (await mate.as(`/messages/dm/${lead.member.id}`)).data;
    expect(mateDm.group === false && mateDm.title === `Msg lead ${run}` && mateDm.messages.length === 1 && !mateDm.messages[0].mine, "the teammate reads it in their own conversation");
    const mateInbox = (await mate.as("/messages")).data;
    expect(mateInbox.chats[0].key === `dm:${lead.member.id}`, "the newest conversation is first in the inbox");
    expect((await other.as(`/messages/dm/${lead.member.id}`)).data.messages.length === 0, "a third person sees nothing of it");
    expect((await stranger.as(`/messages/dm/${lead.member.id}`, { method: "POST", body: { body: "hello" } })).status === 404, "someone who doesn't work with you can't message you (or see you there)");
    expect((await lead.as(`/messages/dm/${lead.member.id}`, { method: "POST", body: { body: "me" } })).status === 400, "nor can you message yourself");

    // reporting a message
    const dmId = dm.data.message.id;
    expect((await other.as("/report", { method: "POST", body: { targetType: "dm", targetId: dmId, reason: "unkind" } })).status === 404, "you can't report a message that wasn't sent to you");
    expect((await mate.as("/report", { method: "POST", body: { targetType: "dm", targetId: dmId, reason: "unkind" } })).status === 201, "the person it was sent to can report it");
    const chatMsg = thread.messages[1].id;
    expect((await stranger.as("/report", { method: "POST", body: { targetType: "chat", targetId: chatMsg, reason: "spam" } })).status === 404, "only team members can report a team chat message");
    expect((await other.as("/report", { method: "POST", body: { targetType: "chat", targetId: chatMsg, reason: "spam" } })).status === 201, "a team member can");
    const queued = (await team("/reports")).data.reports;
    expect(queued.some((r) => r.target_type === "dm" && r.target_text === `Coffee at 3? ${run}` && r.author === `Msg lead ${run}`), "reported messages reach the Team view with their text and sender");

    // blocking works both ways
    expect((await mate.as("/blocks", { method: "POST", body: { memberId: lead.member.id } })).status === 201, "a member blocks someone");
    const blockedView = (await mate.as(`/messages/dm/${lead.member.id}`)).data;
    expect(blockedView.blocked === true && blockedView.canSend === false, "they see they've blocked them, and can't send");
    expect((await lead.as(`/messages/dm/${mate.member.id}`, { method: "POST", body: { body: "still there?" } })).status === 403, "the blocked person can't message them");
    expect((await lead.as(`/messages/dm/${mate.member.id}`)).data.blocked === false, "and isn't told they were blocked");
    expect(!(await mate.as("/messages")).data.people.some((p) => p.id === lead.member.id), "a blocked person leaves the new-message list");
    expect(!(await mate.as(`/messages/team/${teamId}`)).data.messages.some((m) => m.name === `Msg lead ${run}`), "and their team chat messages are hidden from the blocker");
    expect((await mate.as(`/blocks/${lead.member.id}`, { method: "DELETE" })).status === 200, "unblocking");
    expect((await lead.as(`/messages/dm/${mate.member.id}`, { method: "POST", body: { body: `Back ${run}` } })).status === 201, "lets them message again");

    // deleting
    const leadMsg = first.data.message.id, mateMsg = thread.messages[1].id;
    expect((await mate.as(`/messages/team/${teamId}/${leadMsg}`, { method: "DELETE" })).status === 403, "a member can't delete someone else's team message");
    expect((await mate.as(`/messages/team/${teamId}/${mateMsg}`, { method: "DELETE" })).status === 200, "but can delete their own");
    expect((await lead.as(`/messages/dm/${mate.member.id}/${dmId}`, { method: "DELETE" })).status === 200, "and their own direct message");
    expect(!(await mate.as(`/messages/dm/${lead.member.id}`)).data.messages.some((m) => m.id === dmId), "which is gone for both");
  },

  async "review-fixes"() {
    // sign-in links: opening one (as a mail scanner would) spends nothing; the button on the page does the work
    const m = await join("Scanned");
    const email = `scanned-${run}@example.com`;
    const confirmLink = (await m.as("/me/email", { method: "POST", body: { email } })).headers.get("x-dev-link");
    const peek = await fetch(confirmLink, { redirect: "manual" });
    expect(peek.status === 200 && !peek.headers.get("set-cookie") && (await peek.text()).includes("<form"), "opening a link shows a page with a button");
    expect(!(await m.as("/me")).data.member.emailConfirmed, "just opening it confirms nothing");
    const origin = new URL(confirmLink).origin;
    const press = (url, from = origin) => fetch(url, { method: "POST", redirect: "manual", headers: { Origin: from } });
    expect((await press(confirmLink)).status === 303 && (await m.as("/me")).data.member.emailConfirmed, "pressing the button confirms");
    const link = (await pub("/signin", { method: "POST", body: { email } })).headers.get("x-dev-link");
    await fetch(link, { redirect: "manual" });
    const foreign = await press(link, "https://elsewhere.example");
    expect(!foreign.headers.get("set-cookie"), "a form on another site can't use a link");
    const signed = await press(link);
    expect(signed.status === 303 && !!signed.headers.get("set-cookie"), "pressing it on this site signs in, after a scanner opened it");

    // the safeguarding lead can't be taken off the team while they hold the role
    const lead = await join("Lead", { maker: true });
    const helper = await join("Helper");
    const { data: made } = await lead.as("/projects", { method: "POST", body: { title: `Safeguarding ${run}`, kind: "community" } });
    const id = made.id;
    const req = await helper.as(`/projects/${id}/requests`, { method: "POST", body: { role: "interviewer" } });
    await lead.as(`/projects/${id}/requests/${req.data.id}`, { method: "POST", body: { decision: "accept" } });
    await lead.as(`/projects/${id}`, { method: "PATCH", body: { safeguardingLeadId: helper.member.id } });
    const off = await lead.as(`/projects/${id}/members/${helper.member.id}`, { method: "DELETE" });
    expect(off.status === 409, "the lead can't remove the safeguarding lead from the team");

    // a moderator removes the lead: the team names a new one, but only someone on the project
    await lead.as("/deck", { method: "POST", body: { body: `bye ${run}` } });
    const post = (await pub("/deck")).data.posts.find((p) => p.body === `bye ${run}`);
    await helper.as("/report", { method: "POST", body: { targetType: "post", targetId: post.id, reason: "spam" } });
    const report = (await team("/reports")).data.reports.find((r) => r.target_id === post.id);
    await team(`/reports/${report.id}`, { method: "POST", body: { action: "removed" } });
    const outsider = await join("Outsider");
    expect((await team(`/projects/${id}/lead`, { method: "POST", body: { memberId: outsider.member.id } })).status === 409, "the team can't make an outsider the lead");
    expect((await team(`/projects/${id}/lead?demo=1`, { method: "POST", body: { memberId: helper.member.id } })).status === 404, "nor act on a real project in demo mode");
    expect((await team(`/projects/${id}/lead`, { method: "POST", body: { memberId: helper.member.id } })).status === 200, "the team names someone on the project as lead");
    const view = (await helper.as(`/projects/${id}`)).data;
    expect(view.role === "lead" && view.project.lead_id === helper.member.id, "they can run it again");
  },
};

export const register = (name, fn) => (sections[name] = fn);

const wanted = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const name of wanted.length ? wanted : Object.keys(sections)) {
    if (!sections[name]) {
      console.error(`no section "${name}"`);
      process.exit(2);
    }
    console.log(`— ${name}`);
    await sections[name]();
  }
  cleanUp();
}

/**
 * Deletes what this run made, so test members never pile up in the local database. Every name, title and wave
 * this script creates ends in the run tag. Local only: it never runs against a deployed site.
 */
/** runs SQL on the local database; the smoke tests never touch a deployed one this way */
function localSql(sql) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(BASE)) throw new Error("localSql is local only");
  execFileSync("npx", ["wrangler", "d1", "execute", "creative-dev-portfolio", "--local", "--command", sql], { stdio: "ignore" });
}

function cleanUp() {
  if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(BASE)) return;
  const sql = [
    `DELETE FROM crew_projects WHERE title LIKE '% ${run}'`,
    `DELETE FROM crew_waves WHERE title LIKE '% ${run}'`,
    `DELETE FROM crew_teams WHERE name LIKE '% ${run}'`,
    `DELETE FROM crew_members WHERE display_name LIKE '% ${run}'`, // their posts, feedback, votes and requests go with them
  ].join("; ");
  execFileSync("npx", ["wrangler", "d1", "execute", "creative-dev-portfolio", "--local", "--command", sql], { stdio: "ignore" });
  console.log(`cleaned up run ${run}`);
}
