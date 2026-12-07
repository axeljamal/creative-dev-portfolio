// /api/crew/*: the Crew, a players' community grown from zero around Pinisi Yard.
// Members: join (Turnstile-checked), stay signed in on their device with an httpOnly cookie, work through welcome
// quests, post on the deck, leave playtest feedback and report anything unkind. They can leave and take their data.
// Team (behind requireAdmin, like the inbox): health numbers, a one-page brief per playtest wave, the report queue.
import { requireAdmin } from "./access";
import { canSelfReport, isActivated, questsFor, type QuestKey } from "../src/crew/logic/quests";
import { checkFeedback, checkJoin, checkMaker, checkPost, checkReport } from "../src/crew/logic/validate";
import { keywordTheme, parseModelTag, scoreMood, TAG_PROMPT, type Mood, type Theme } from "../src/crew/logic/tagging";
import { health, type MemberRow } from "../src/crew/logic/health";
import { waveBrief, type TaggedFeedback } from "../src/crew/logic/brief";
import { acceptInvite, handleTeams, invitePage } from "./crew-teams";
import { handleCanvas } from "./crew-canvas";
import { handleIcm } from "./crew-icm";
import { handleMessages } from "./crew-messages";
import { handleProjects, listProjects, projectHealth, teamProject, teamProjects, teamSetLead } from "./crew-projects";
import { confirmMail, devMail, mailReady, sendMail, signinMail, type Mail, type MailEnv } from "./crew-mail";
import { canSendMore, LINK_MINUTES, linkExpiry, linkUsable } from "../src/crew/logic/signin";

const TAG_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const COOKIE = "crew";
const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
const now = () => new Date().toISOString();

export type Member = {
  id: string; display_name: string; role: string; activated_at: string | null; created_at: string; is_demo: number;
  is_player: number; is_maker: number;
};
type VerifyHuman = (token: string, ip: string | null) => Promise<boolean>;

export async function handleCrew(request: Request, env: Env, pathname: string, verifyHuman: VerifyHuman) {
  const path = pathname.slice("/api/crew".length);
  const method = request.method;

  if (path.startsWith("/team/")) {
    const denied = await requireAdmin(request, env);
    if (denied) return denied;
    return team(request, env, path.slice("/team".length), method);
  }

  // public reads
  if (path === "/deck" && method === "GET") return json({ posts: await deck(env) });
  if (path === "/waves" && method === "GET") return json({ waves: await openWaves(env) });
  if (path === "/now" && method === "GET") return json(await crewNow(env));
  if (path === "/join" && method === "POST") return join(request, env, verifyHuman);

  if (path === "/projects" && method === "GET") return listProjects(env, await member(request, env));
  if (path === "/mail" && method === "GET") return json({ ready: mailReady(env, request) });
  if (path === "/signin" && method === "POST") return askForLink(request, env);
  const linkToken = path.match(/^\/signin\/([\w-]+)$/)?.[1];
  // opening a link only shows a button (mail scanners open links too); the button's POST does the work
  if (linkToken && method === "GET") return linkPage(env, linkToken);
  if (linkToken && method === "POST") {
    const from = request.headers.get("Origin");
    if (from !== new URL(request.url).origin) return linkBack("signin?expired=1");
    return openLink(env, linkToken);
  }

  // a team invite: opening it shows a form; the form's POST makes the account (or signs in) and joins the team
  const inviteToken = path.match(/^\/invite\/([\w-]+)$/)?.[1];
  if (inviteToken && method === "GET") return invitePage(env, inviteToken);
  if (inviteToken && method === "POST") return acceptInvite(request, env, inviteToken);

  // everything else needs a member
  const me = await member(request, env);
  if (!me) return json({ error: "Join the crew first." }, 401);

  const messageReply = await handleMessages(request, env, path, method, me);
  if (messageReply) return messageReply;
  const icmReply = await handleIcm(request, env, path, method, me);
  if (icmReply) return icmReply;
  const canvasReply = await handleCanvas(request, env, path, method, me);
  if (canvasReply) return canvasReply;
  const projectReply = await handleProjects(request, env, path, method, me);
  if (projectReply) return projectReply;
  const teamReply = await handleTeams(request, env, path, method, me);
  if (teamReply) return teamReply;

  if (path === "/me" && method === "GET") {
    await env.DB.prepare("UPDATE crew_members SET last_seen_at = ? WHERE id = ?").bind(now(), me.id).run();
    // the member's own details: only ever sent to themselves
    const own = await env.DB.prepare("SELECT skills, wants, email, email_confirmed_at FROM crew_members WHERE id = ?").bind(me.id)
      .first<{ skills: string; wants: string; email: string | null; email_confirmed_at: string | null }>();
    return json({
      member: { ...publicMember(me), skills: own?.skills ?? "", wants: own?.wants ?? "", email: own?.email ?? null, emailConfirmed: !!own?.email_confirmed_at },
      quests: await questsDone(env, me),
      myFeedback: await myFeedback(env, me.id),
    });
  }
  if (path === "/me/email" && method === "POST") return addEmail(request, env, me);
  if (path === "/me" && method === "PATCH") {
    const checked = checkMaker(await request.json<Record<string, unknown>>().catch(() => null));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const c = checked.value;
    const isPlayer = c.isPlayer ?? !!me.is_player, isMaker = c.isMaker ?? !!me.is_maker;
    if (!isPlayer && !isMaker) return json({ error: "Keep at least one: play the game, or make projects." }, 400);
    await env.DB.prepare(
      "UPDATE crew_members SET is_player = ?, is_maker = ?, skills = COALESCE(?, skills), wants = COALESCE(?, wants) WHERE id = ?",
    ).bind(isPlayer ? 1 : 0, isMaker ? 1 : 0, c.skills ?? null, c.wants ?? null, me.id).run();
    return json({ ok: true });
  }
  if (path === "/leave" && method === "GET") {
    return json({
      deletes: ["your profile and sign-ins", "your posts on the deck", "your playtest feedback", "your quests", "your place on projects, your join requests and your votes"],
      keeps: ["what you added to projects (notes, ideas, prototypes, findings, playbacks, moves), shown as by a former member"],
      blockers: await leaveBlockers(env, me.id),
    });
  }
  if (path.startsWith("/quests/") && method === "POST") {
    const key = path.slice("/quests/".length);
    if (!canSelfReport(key)) return json({ error: "That quest ticks itself." }, 400);
    return json({ quests: await tick(env, me, key) });
  }
  if (path === "/deck" && method === "POST") {
    const body = await request.json<Record<string, unknown>>().catch(() => null);
    const post = checkPost(body);
    if (!post.ok) return json({ error: post.error }, 400);
    await env.DB.prepare("INSERT INTO crew_posts (id, member_id, body) VALUES (?, ?, ?)").bind(crypto.randomUUID(), me.id, post.value).run();
    return json({ posts: await deck(env), quests: await tick(env, me, "hello") }, 201);
  }
  const waveId = path.match(/^\/waves\/([\w-]+)\/feedback$/)?.[1];
  if (waveId && method === "POST") return feedback(request, env, me, waveId);
  if (path === "/report" && method === "POST") return report(request, env, me);
  if (path === "/leave" && method === "POST") {
    // a project's lead or safeguarding lead hands that on first, so no project is left without one
    const blockers = await leaveBlockers(env, me.id);
    if (blockers.length) return json({ error: "Hand on the projects you lead first.", blockers }, 409);
    // a team they lead passes to whoever has been in it longest, so no team is left without a lead
    await env.DB.prepare(
      `UPDATE crew_team_members SET role = 'lead' WHERE (team_id, member_id) IN (
         SELECT t.team_id, (SELECT o.member_id FROM crew_team_members o WHERE o.team_id = t.team_id AND o.member_id <> ? ORDER BY o.joined_at LIMIT 1)
         FROM crew_team_members t WHERE t.member_id = ? AND t.role = 'lead')`,
    ).bind(me.id, me.id).run();
    // project work stays (its author goes NULL: "Former member"); memberships, requests and votes go with the member
    await env.DB.prepare("DELETE FROM crew_members WHERE id = ?").bind(me.id).run(); // posts, feedback, quests, sessions cascade
    return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
  }
  return json({ error: "Not found" }, 404);
}

// ---------- members ----------

async function join(request: Request, env: Env, verifyHuman: VerifyHuman) {
  const body = await request.json<Record<string, unknown>>().catch(() => null);
  if (body?.company) return json({ ok: true }); // the hidden field only bots fill
  const checked = checkJoin(body);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const human = await verifyHuman(typeof body?.token === "string" ? body.token : "", request.headers.get("CF-Connecting-IP"));
  if (!human) return json({ error: "The spam check failed. Please try again." }, 403);

  const j = checked.value;
  const id = crypto.randomUUID();
  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO crew_members (id, display_name, email, plays, hangouts, would_build, is_player, is_maker, skills, wants, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, j.displayName, j.email, j.plays, JSON.stringify(j.hangouts), j.wouldBuild, j.isPlayer ? 1 : 0, j.isMaker ? 1 : 0, j.skills, j.wants, now()),
    env.DB.prepare("INSERT INTO crew_sessions (token_hash, member_id) VALUES (?, ?)").bind(await sha256(token), id),
  ]);
  return json({ ok: true }, 201, { "Set-Cookie": cookie(token, 60 * 60 * 24 * 365) });
}

async function member(request: Request, env: Env): Promise<Member | null> {
  const token = request.headers.get("Cookie")?.match(/(?:^|;\s*)crew=([\w-]+)/)?.[1];
  if (!token) return null;
  return env.DB.prepare(
    `SELECT m.id, m.display_name, m.role, m.activated_at, m.created_at, m.is_demo, m.is_player, m.is_maker FROM crew_sessions s
     JOIN crew_members m ON m.id = s.member_id WHERE s.token_hash = ? AND m.removed_at IS NULL`,
  ).bind(await sha256(token)).first<Member>();
}

const publicMember = (m: Member) => ({
  id: m.id, displayName: m.display_name, role: m.role, activated: !!m.activated_at, joined: m.created_at,
  isPlayer: !!m.is_player, isMaker: !!m.is_maker,
});

// ---------- email sign-in ----------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const notReady = () => json({ error: "Email isn't switched on yet." }, 503);
const HOUR_AGO = () => new Date(Date.now() - 3_600_000).toISOString();

/** makes a one-time link, stores its hash, sends it; on localhost with CREW_MAIL_DEV=log the link comes back in a header */
async function sendLink(request: Request, env: MailEnv, memberId: string, email: string, purpose: "confirm" | "signin"): Promise<Record<string, string> | null> {
  const sent = await env.DB.prepare("SELECT COUNT(*) AS n FROM crew_signin_tokens WHERE email = ? AND created_at > ?").bind(email, HOUR_AGO()).first<{ n: number }>();
  if (!canSendMore(sent?.n ?? 0)) return null;
  const token = randomToken();
  await env.DB.prepare("INSERT INTO crew_signin_tokens (token_hash, member_id, email, purpose, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha256(token), memberId, email, purpose, linkExpiry(new Date())).run();
  const url = `${new URL(request.url).origin}/api/crew/signin/${token}`;
  const mail: Mail = purpose === "confirm" ? confirmMail(email, url) : signinMail(email, url);
  await sendMail(env, request, mail);
  return devMail(env, request) ? { "X-Dev-Link": url } : {};
}

async function addEmail(request: Request, env: MailEnv, me: Member) {
  if (!mailReady(env, request)) return notReady();
  const raw = (await request.json<Record<string, unknown>>().catch(() => null))?.email;
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 320) return json({ error: "That email address doesn't look right." }, 400);
  const taken = await env.DB.prepare("SELECT 1 FROM crew_members WHERE email = ? AND email_confirmed_at IS NOT NULL AND removed_at IS NULL AND id <> ?")
    .bind(email, me.id).first();
  // the same answer as a free address, so this form can't be used to find out who is a member
  if (taken) return json({ ok: true });
  await env.DB.prepare("UPDATE crew_members SET email = ?, email_confirmed_at = CASE WHEN email = ? THEN email_confirmed_at ELSE NULL END WHERE id = ?")
    .bind(email, email, me.id).run();
  const headers = await sendLink(request, env, me.id, email, "confirm");
  if (!headers) return json({ error: "That's a lot of emails for one hour. Try again later." }, 429);
  return json({ ok: true }, 200, headers);
}

/** always the same answer, so the form never tells anyone whether an address belongs to a member */
async function askForLink(request: Request, env: MailEnv) {
  if (!mailReady(env, request)) return notReady();
  const raw = (await request.json<Record<string, unknown>>().catch(() => null))?.email;
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  let headers: Record<string, string> = {};
  if (EMAIL_RE.test(email)) {
    const m = await env.DB.prepare("SELECT id FROM crew_members WHERE email = ? AND email_confirmed_at IS NOT NULL AND removed_at IS NULL")
      .bind(email).first<{ id: string }>();
    if (m) headers = (await sendLink(request, env, m.id, email, "signin").catch((err) => (console.error("crew sign-in mail", err), null))) ?? {};
  }
  return json({ ok: true }, 200, headers);
}

const linkBack = (hash: string, headers: Record<string, string> = {}) =>
  new Response(null, { status: 303, headers: { Location: `/crew/#/${hash}`, ...headers } });

/** the page a sign-in or confirm link opens: one button, nothing spent until it is pressed */
async function linkPage(env: MailEnv, token: string) {
  const row = await env.DB.prepare("SELECT purpose, expires_at, used_at FROM crew_signin_tokens WHERE token_hash = ?")
    .bind(await sha256(token)).first<{ purpose: string; expires_at: string; used_at: string | null }>();
  const usable = linkUsable(row, new Date());
  const confirm = row?.purpose === "confirm";
  const title = !usable ? "That link has expired" : confirm ? "Confirm your email" : "Sign in to The Crew";
  const body = !usable
    ? `<p>Links work once, for ${LINK_MINUTES} minutes.</p><p><a href="/crew/#/signin">Ask for a new one</a></p>`
    : `<form method="post"><button type="submit">${confirm ? "Confirm my email" : "Sign in on this device"}</button></form>`;
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{font:18px/1.5 system-ui,sans-serif;background:#dff0fb;color:#1b1b1b;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}main{background:#fff;border:3px solid #1b1b1b;border-radius:16px;box-shadow:0 5px 0 #1b1b1b;padding:28px;max-width:420px}h1{margin:0 0 16px;font-size:26px}button{font:700 18px system-ui,sans-serif;background:#ffd400;border:3px solid #1b1b1b;border-radius:12px;padding:12px 20px;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #0057d9;outline-offset:3px}a{color:#0047b3}</style></head>
<body><main><h1>${title}</h1>${body}</main></body></html>`;
  return new Response(html, {
    // same-origin, not no-referrer: with no-referrer browsers send "Origin: null" on the form post and the button fails
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" },
  });
}

async function openLink(env: MailEnv, token: string) {
  const back = linkBack;
  const hash = await sha256(token);
  const row = await env.DB.prepare("SELECT member_id, email, purpose, expires_at, used_at FROM crew_signin_tokens WHERE token_hash = ?")
    .bind(hash).first<{ member_id: string; email: string; purpose: string; expires_at: string; used_at: string | null }>();
  if (!linkUsable(row, new Date()) || !row) return back("signin?expired=1");
  // mark it used first; if two tabs race, only one wins
  const used = await env.DB.prepare("UPDATE crew_signin_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").bind(now(), hash).run();
  if (!used.meta.changes) return back("signin?expired=1");
  const m = await env.DB.prepare("SELECT id, email, email_confirmed_at FROM crew_members WHERE id = ? AND removed_at IS NULL")
    .bind(row.member_id).first<{ id: string; email: string | null; email_confirmed_at: string | null }>();
  if (!m || m.email !== row.email) return back("signin?expired=1");
  if (row.purpose === "confirm") {
    await env.DB.prepare("UPDATE crew_members SET email_confirmed_at = ? WHERE id = ?").bind(now(), m.id).run();
    return back("me");
  }
  if (!m.email_confirmed_at) return back("signin?expired=1");
  const session = randomToken();
  await env.DB.prepare("INSERT INTO crew_sessions (token_hash, member_id) VALUES (?, ?)").bind(await sha256(session), m.id).run();
  return back("", { "Set-Cookie": cookie(session, 60 * 60 * 24 * 365) });
}

async function leaveBlockers(env: Env, memberId: string) {
  const { results } = await env.DB.prepare(
    `SELECT id, title, 'lead' AS "as" FROM crew_projects WHERE lead_id = ?1 AND status NOT IN ('closed', 'done')
     UNION ALL
     SELECT id, title, 'safeguarding lead' AS "as" FROM crew_projects WHERE safeguarding_lead_id = ?1 AND status NOT IN ('closed', 'done')`,
  ).bind(memberId).all<{ id: string; title: string; as: string }>();
  return results;
}

async function questsDone(env: Env, me: Member) {
  const { results } = await env.DB.prepare("SELECT quest FROM crew_quests WHERE member_id = ?").bind(me.id).all<{ quest: string }>();
  const done = new Set(results.map((r) => r.quest));
  return questsFor(me).map((q) => ({ ...q, done: done.has(q.key) }));
}

/** ticks a quest, and marks the member activated once one of their tracks is done; activation is never taken back */
export async function tick(env: Env, me: Member, key: QuestKey) {
  await env.DB.prepare("INSERT OR IGNORE INTO crew_quests (member_id, quest) VALUES (?, ?)").bind(me.id, key).run();
  const { results } = await env.DB.prepare("SELECT quest FROM crew_quests WHERE member_id = ?").bind(me.id).all<{ quest: string }>();
  if (isActivated(results.map((r) => r.quest), me)) {
    await env.DB.prepare("UPDATE crew_members SET activated_at = COALESCE(activated_at, ?) WHERE id = ?").bind(now(), me.id).run();
  }
  return questsDone(env, me);
}

async function deck(env: Env) {
  const [posts, playbacks] = await Promise.all([
    env.DB.prepare(
      `SELECT 'post' AS type, p.id, p.created_at, p.body, p.is_demo, m.display_name, m.role FROM crew_posts p
       JOIN crew_members m ON m.id = p.member_id
       WHERE p.hidden_at IS NULL AND m.removed_at IS NULL AND p.is_demo = 0 AND p.team_id IS NULL ORDER BY p.created_at DESC LIMIT 60`,
    ).all<{ created_at: string }>(),
    // project playbacks sit on the deck so the whole crew sees projects move, with a way in for a wanted role
    env.DB.prepare(
      `SELECT 'playback' AS type, b.id, b.created_at, b.learned, b.decided, b.next, b.role_wanted, b.stage, b.is_demo,
         p.id AS project_id, p.title AS project_title,
         CASE WHEN m.id IS NULL OR m.removed_at IS NOT NULL THEN 'Former member' ELSE m.display_name END AS display_name
       FROM crew_playbacks b JOIN crew_projects p ON p.id = b.project_id LEFT JOIN crew_members m ON m.id = b.member_id
       WHERE b.hidden_at IS NULL AND b.is_demo = 0 ORDER BY b.created_at DESC LIMIT 60`,
    ).all<{ created_at: string; project_id: string; project_title: string; stage: string; role_wanted: string | null }>(),
  ]);
  const cards = playbacks.results.map(({ project_id, project_title, stage, role_wanted, ...b }) => ({
    ...b, stage, roleWanted: role_wanted, project: { id: project_id, title: project_title, stage },
  }));
  return [...posts.results, ...cards].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 60);
}

/** the table each reportable thing lives in */
const REPORT_TABLE = { post: "crew_posts", feedback: "crew_feedback", item: "crew_items", playback: "crew_playbacks", chat: "crew_team_messages", dm: "crew_direct_messages" } as const;

/** Home's numbers: real rows only, counted the same way the deck, playtest and projects pages list them */
async function crewNow(env: Env) {
  const [members, projects, waves, posts] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM crew_members WHERE is_demo = 0 AND removed_at IS NULL").first<{ n: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS open, COALESCE(SUM((SELECT COUNT(*) FROM crew_project_members WHERE project_id = p.id) = 0), 0) AS needLead
       FROM crew_projects p WHERE p.is_demo = 0 AND p.status IN ('active', 'paused')`,
    ).first<{ open: number; needLead: number }>(),
    openWaves(env),
    deck(env),
  ]);
  return {
    members: members?.n ?? 0,
    projects: { open: projects?.open ?? 0, needLead: projects?.needLead ?? 0 },
    wave: waves[0] ?? null,
    posts: posts.length,
  };
}

async function openWaves(env: Env) {
  const { results } = await env.DB.prepare(
    "SELECT id, title, build, ask, play_url FROM crew_waves WHERE status = 'open' AND is_demo = 0 ORDER BY created_at DESC",
  ).all();
  return results;
}

async function myFeedback(env: Env, memberId: string) {
  const { results } = await env.DB.prepare("SELECT wave_id FROM crew_feedback WHERE member_id = ?").bind(memberId).all<{ wave_id: string }>();
  return results.map((r) => r.wave_id);
}

async function feedback(request: Request, env: Env, me: Member, waveId: string) {
  const wave = await env.DB.prepare("SELECT id FROM crew_waves WHERE id = ? AND status = 'open'").bind(waveId).first();
  if (!wave) return json({ error: "That playtest has closed." }, 404);
  const body = await request.json<Record<string, unknown>>().catch(() => null);
  const checked = checkFeedback(body);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const { score, liked, blocked } = checked.value;
  // tagged by keyword at once, so the brief is never empty; the team can re-tag with the model later
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO crew_feedback (id, wave_id, member_id, score, liked, blocked, theme, mood, tagged_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'keywords')",
  ).bind(crypto.randomUUID(), waveId, me.id, score, liked, blocked, keywordTheme(liked, blocked), scoreMood(score, blocked)).run();
  if (!result.meta.changes) return json({ error: "You've already given feedback on this build. Thank you!" }, 409);
  return json({ quests: await tick(env, me, "feedback") }, 201);
}

async function report(request: Request, env: Env, me: Member) {
  const body = await request.json<Record<string, unknown>>().catch(() => null);
  const checked = checkReport(body);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const r = checked.value;
  const table = REPORT_TABLE[r.targetType];
  // a message can be reported only by someone who could read it: the person it was sent to, or someone in the team
  const target = r.targetType === "dm"
    ? await env.DB.prepare("SELECT id, ? AS is_demo FROM crew_direct_messages WHERE id = ? AND to_id = ?").bind(me.is_demo, r.targetId, me.id).first<{ is_demo: number }>()
    : r.targetType === "chat"
      ? await env.DB.prepare(
          "SELECT c.id, ? AS is_demo FROM crew_team_messages c JOIN crew_team_members tm ON tm.team_id = c.team_id AND tm.member_id = ? WHERE c.id = ?",
        ).bind(me.is_demo, me.id, r.targetId).first<{ is_demo: number }>()
      : await env.DB.prepare(`SELECT id, is_demo FROM ${table} WHERE id = ?`).bind(r.targetId).first<{ is_demo: number }>();
  if (!target) return json({ error: "That's no longer there." }, 404);
  // a report on demo content is demo too, so it never lands in the real queue or the real numbers
  await env.DB.prepare("INSERT OR IGNORE INTO crew_reports (id, reporter_id, target_type, target_id, reason, note, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), me.id, r.targetType, r.targetId, r.reason, r.note, target.is_demo).run();
  return json({ ok: true }, 201);
}

// ---------- team ----------

async function team(request: Request, env: Env, path: string, method: string) {
  const demo = new URL(request.url).searchParams.get("demo") === "1" ? 1 : 0;

  if (path === "/health" && method === "GET") {
    const [members, fb, reports, places] = await Promise.all([
      env.DB.prepare("SELECT created_at, last_seen_at, activated_at, is_player, is_maker FROM crew_members WHERE is_demo = ? AND removed_at IS NULL").bind(demo).all<MemberRow>(),
      env.DB.prepare("SELECT member_id FROM crew_feedback WHERE is_demo = ?").bind(demo).all<{ member_id: string }>(),
      env.DB.prepare("SELECT status FROM crew_reports WHERE is_demo = ?").bind(demo).all<{ status: string }>(),
      env.DB.prepare("SELECT hangouts FROM crew_members WHERE is_demo = ? AND removed_at IS NULL").bind(demo).all<{ hangouts: string }>(),
    ]);
    const hangouts: Record<string, number> = {};
    for (const h of places.results) for (const place of safeList(h.hangouts)) hangouts[place] = (hangouts[place] ?? 0) + 1;
    return json({ health: health(members.results, fb.results, reports.results, new Date()), hangouts, projects: await projectHealth(env, demo), demo: !!demo });
  }

  if (path === "/projects" && method === "GET") return json(await teamProjects(env, demo));
  const teamProjectId = path.match(/^\/projects\/([\w-]+)$/)?.[1];
  if (teamProjectId && method === "GET") {
    const one = await teamProject(env, teamProjectId, demo);
    return one ? json(one) : json({ error: "That project isn't here." }, 404);
  }
  const leadFor = path.match(/^\/projects\/([\w-]+)\/lead$/)?.[1];
  if (leadFor && method === "POST") return teamSetLead(request, env, leadFor, demo);

  if (path === "/waves" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT w.id, w.title, w.build, w.ask, w.play_url, w.status, w.created_at, COUNT(f.id) AS responses
       FROM crew_waves w LEFT JOIN crew_feedback f ON f.wave_id = w.id AND f.hidden_at IS NULL
       WHERE w.is_demo = ? GROUP BY w.id ORDER BY w.created_at DESC`,
    ).bind(demo).all();
    return json({ waves: results });
  }
  if (path === "/waves" && method === "POST") {
    const b = await request.json<Record<string, unknown>>().catch(() => null);
    const title = str(b?.title, 80), build = str(b?.build, 40), ask = str(b?.ask, 400), playUrl = str(b?.playUrl, 300);
    if (!title || !build || !ask || !/^\/[\w\-/?=&.]*$/.test(playUrl)) return json({ error: "Fill in the title, build, ask and a link on this site (starting with /)." }, 400);
    await env.DB.batch([
      // one open wave at a time, within demo or real: a demo wave never closes a real one
      env.DB.prepare("UPDATE crew_waves SET status = 'closed' WHERE status = 'open' AND is_demo = ?").bind(demo),
      env.DB.prepare("INSERT INTO crew_waves (id, title, build, ask, play_url, is_demo) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), title, build, ask, playUrl, demo),
    ]);
    return json({ ok: true }, 201);
  }

  const waveId = path.match(/^\/waves\/([\w-]+)$/)?.[1];
  if (waveId && method === "GET") {
    const items = await taggedFeedback(env, waveId);
    const tagged = items.filter((f): f is typeof f & TaggedFeedback => !!f.theme && !!f.mood);
    return json({ brief: waveBrief(tagged), byModel: tagged.filter((f) => f.tagged_by === "model").length, items });
  }
  const retagId = path.match(/^\/waves\/([\w-]+)\/retag$/)?.[1];
  if (retagId && method === "POST") return retag(env, retagId);

  if (path === "/reports" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT MIN(r.id) AS id, MAX(r.created_at) AS created_at, r.target_type, r.target_id, COUNT(*) AS reports,
         GROUP_CONCAT(DISTINCT r.reason) AS reason, GROUP_CONCAT(NULLIF(r.note, ''), ' · ') AS note,
         COALESCE(p.body, TRIM(f.liked || ' / ' || f.blocked), i.body, TRIM(b.learned || ' / ' || b.decided || ' / ' || b.next), tc.body, dm.body) AS target_text,
         COALESCE(pm.display_name, fm.display_name, im.display_name, bm.display_name, tcm.display_name, dmm.display_name) AS author
       FROM crew_reports r
       LEFT JOIN crew_posts p ON r.target_type = 'post' AND p.id = r.target_id
       LEFT JOIN crew_members pm ON pm.id = p.member_id
       LEFT JOIN crew_feedback f ON r.target_type = 'feedback' AND f.id = r.target_id
       LEFT JOIN crew_members fm ON fm.id = f.member_id
       LEFT JOIN crew_items i ON r.target_type = 'item' AND i.id = r.target_id
       LEFT JOIN crew_members im ON im.id = i.member_id
       LEFT JOIN crew_playbacks b ON r.target_type = 'playback' AND b.id = r.target_id
       LEFT JOIN crew_members bm ON bm.id = b.member_id
       LEFT JOIN crew_team_messages tc ON r.target_type = 'chat' AND tc.id = r.target_id
       LEFT JOIN crew_members tcm ON tcm.id = tc.member_id
       LEFT JOIN crew_direct_messages dm ON r.target_type = 'dm' AND dm.id = r.target_id
       LEFT JOIN crew_members dmm ON dmm.id = dm.member_id
       WHERE r.status = 'open' AND r.is_demo = ?
       GROUP BY r.target_type, r.target_id ORDER BY COUNT(*) DESC, MIN(r.created_at)`,
    ).bind(demo).all();
    return json({ reports: results });
  }
  const reportId = path.match(/^\/reports\/([\w-]+)$/)?.[1];
  if (reportId && method === "POST") {
    const b = await request.json<{ action?: string }>().catch(() => null);
    const action = b?.action;
    if (action !== "kept" && action !== "hidden" && action !== "removed") return json({ error: "Keep, hide or remove." }, 400);
    // a report is decided only in its own mode, so ?demo=1 can never touch a real row (or the other way round)
    const r = await env.DB.prepare("SELECT target_type, target_id FROM crew_reports WHERE id = ? AND is_demo = ?").bind(reportId, demo).first<{ target_type: string; target_id: string }>();
    if (!r) return json({ error: "Not found" }, 404);
    const table = REPORT_TABLE[r.target_type as keyof typeof REPORT_TABLE];
    const author = (await env.DB.prepare(`SELECT member_id FROM ${table} WHERE id = ?`).bind(r.target_id).first<{ member_id: string | null }>())?.member_id ?? null;
    const steps = [
      env.DB.prepare("UPDATE crew_reports SET status = ?, decided_at = ? WHERE target_type = ? AND target_id = ? AND status = 'open'").bind(action, now(), r.target_type, r.target_id),
    ];
    if (action !== "kept") {
      // a project item may be a resident's words: taking it down deletes it, as withdrawal does
      steps.push(r.target_type === "item"
        ? env.DB.prepare("DELETE FROM crew_items WHERE id = ?").bind(r.target_id)
        : env.DB.prepare(`UPDATE ${table} SET hidden_at = ? WHERE id = ?`).bind(now(), r.target_id));
    }
    if (action === "removed" && author) {
      // removing the author: signed out everywhere, off every project, and cannot sign back in;
      // a project they led pauses until someone takes the lead
      steps.push(
        env.DB.prepare("UPDATE crew_members SET removed_at = ? WHERE id = ?").bind(now(), author),
        env.DB.prepare("DELETE FROM crew_sessions WHERE member_id = ?").bind(author),
        env.DB.prepare("UPDATE crew_projects SET status = CASE WHEN status = 'active' THEN 'paused' ELSE status END, lead_id = NULL, updated_at = ? WHERE lead_id = ?").bind(now(), author),
        env.DB.prepare("UPDATE crew_projects SET safeguarding_lead_id = NULL WHERE safeguarding_lead_id = ?").bind(author),
        env.DB.prepare("DELETE FROM crew_project_members WHERE member_id = ?").bind(author),
      );
    }
    await env.DB.batch(steps);
    return json({ ok: true });
  }
  return json({ error: "Not found" }, 404);
}

async function taggedFeedback(env: Env, waveId: string) {
  const { results } = await env.DB.prepare(
    "SELECT id, score, liked, blocked, theme, mood, tagged_by, created_at FROM crew_feedback WHERE wave_id = ? AND hidden_at IS NULL ORDER BY created_at DESC",
  ).bind(waveId).all<{ id: string; score: number; liked: string; blocked: string; theme: Theme | null; mood: Mood | null; tagged_by: string | null; created_at: string }>();
  return results;
}

/** asks the model to tag up to 20 not-yet-model-tagged responses; keeps the keyword tag when the model can't answer */
async function retag(env: Env, waveId: string) {
  const { results } = await env.DB.prepare(
    "SELECT id, score, liked, blocked FROM crew_feedback WHERE wave_id = ? AND hidden_at IS NULL AND COALESCE(tagged_by, '') <> 'model' LIMIT 20",
  ).bind(waveId).all<{ id: string; score: number; liked: string; blocked: string }>();
  const updates = [];
  for (const f of results) {
    const tag = await modelTag(env, f).catch((err) => (console.error("crew tag", err), null));
    if (tag) updates.push(env.DB.prepare("UPDATE crew_feedback SET theme = ?, mood = ?, tagged_by = 'model' WHERE id = ?").bind(tag.theme, tag.mood, f.id));
  }
  if (updates.length) await env.DB.batch(updates);
  return json({ checked: results.length, byModel: updates.length });
}

async function modelTag(env: Env, f: { score: number; liked: string; blocked: string }) {
  const out = (await env.AI.run(TAG_MODEL as Parameters<Ai["run"]>[0], {
    messages: [
      { role: "system", content: TAG_PROMPT },
      { role: "user", content: `Score: ${f.score} out of 5\nWhat felt good: ${f.liked || "(nothing)"}\nWhat got in the way: ${f.blocked || "(nothing)"}` },
    ],
    max_completion_tokens: 40,
    temperature: 0,
    chat_template_kwargs: { enable_thinking: false },
  } as never)) as { response?: string; choices?: { message?: { content?: string } }[] };
  return parseModelTag(out.response ?? out.choices?.[0]?.message?.content ?? "");
}

// ---------- helpers ----------

export function cookie(value: string, maxAge: number) {
  return `${COOKIE}=${value}; Path=/api/crew; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim().length <= max ? v.trim() : "");

function safeList(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
