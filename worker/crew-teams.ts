// /api/crew/teams*: teams in The Crew (src/crew/logic/teams.ts, migrations/0009_crew_teams.sql).
// A team is a group of members with a private deck. Any team member invites people by email; the invite link makes
// the invitee's own account (their email is their sign-in) and puts them in the team and on every project it runs.
// The team lead takes on a suggested project, or starts one of the team's own ideas; either way the team runs it:
// the team lead leads it and every team member is on it.
import { cookie, randomToken, sha256, tick, type Member } from "./crew";
import { devMail, inviteMail, mailReady, sendMail, type MailEnv } from "./crew-mail";
import { checkPost } from "../src/crew/logic/validate";
import { suggestionById } from "../src/crew/logic/suggestions";
import { hasTool } from "../src/crew/logic/canvas";
import {
  canStartIdea, CHAT_LIMITS, checkIdea, checkInvite, checkMessage, checkTeam, ideaStillNeeded, inviteExpiry, MAX_INVITES_PER_DAY, readPlan, teamTitle,
} from "../src/crew/logic/teams";

const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
const now = () => new Date().toISOString();
const body = (request: Request) => request.json<Record<string, unknown>>().catch(() => null);
const RUNNING = "('active', 'paused')";

type Team = { id: string; name: string; about: string; theme: string; tools?: string; created_at: string };
type IdeaDb = {
  id: string; title: string; area: string; problem: string; source_label: string; source_url: string; description: string;
  plan: string; project_id: string | null; created_by: string | null; updated_at: string;
};

const readTheme = (raw: string) => {
  try {
    const t = JSON.parse(raw || "{}");
    return t && typeof t === "object" ? t : {};
  } catch {
    return {};
  }
};

async function teamRole(env: Env, teamId: string, memberId: string) {
  const r = await env.DB.prepare("SELECT role FROM crew_team_members WHERE team_id = ? AND member_id = ?").bind(teamId, memberId).first<{ role: string }>();
  return (r?.role as "lead" | "member" | undefined) ?? null;
}

/** puts one member, or every team member, on every project the team runs */
const joinTeamProjects = (env: Env, teamId: string, memberId: string) =>
  env.DB.prepare(
    `INSERT OR IGNORE INTO crew_project_members (project_id, member_id, role)
     SELECT id, ?, 'member' FROM crew_projects WHERE team_id = ? AND status IN ${RUNNING}`,
  ).bind(memberId, teamId);
const teamOntoProject = (env: Env, teamId: string, projectId: string) =>
  env.DB.prepare(
    `INSERT OR IGNORE INTO crew_project_members (project_id, member_id, role)
     SELECT ?, member_id, CASE role WHEN 'lead' THEN 'lead' ELSE 'member' END FROM crew_team_members WHERE team_id = ?`,
  ).bind(projectId, teamId);

/** member routes under /teams*; null when the path isn't one of them */
export async function handleTeams(request: Request, env: MailEnv, path: string, method: string, me: Member): Promise<Response | null> {
  if (path === "/teams" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT t.id, t.name, t.about, t.theme, tm.role, (SELECT COUNT(*) FROM crew_team_members WHERE team_id = t.id) AS members,
         (SELECT COUNT(*) FROM crew_projects WHERE team_id = t.id AND status IN ${RUNNING}) AS projects
       FROM crew_team_members tm JOIN crew_teams t ON t.id = tm.team_id WHERE tm.member_id = ? ORDER BY tm.joined_at`,
    ).bind(me.id).all<Team & { role: string }>();
    return json({ teams: results.map((t) => ({ ...t, theme: readTheme(t.theme), title: teamTitle(t.name) })) });
  }
  if (path === "/teams" && method === "POST") {
    const checked = checkTeam(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const id = crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO crew_teams (id, name, about, created_by, is_demo) VALUES (?, ?, ?, ?, ?)").bind(id, checked.value.name, checked.value.about, me.id, me.is_demo),
      env.DB.prepare("INSERT INTO crew_team_members (team_id, member_id, role) VALUES (?, ?, 'lead')").bind(id, me.id),
    ]);
    return json({ id }, 201);
  }

  const m = path.match(/^\/teams\/([\w-]+)(\/.*)?$/);
  if (!m) return null;
  const teamId = m[1], rest = m[2] ?? "";
  const role = await teamRole(env, teamId, me.id);
  // a team is private: to anyone outside it, it isn't there
  if (!role) return json({ error: "That team isn't here." }, 404);
  const team = await env.DB.prepare("SELECT id, name, about, theme, tools, created_at FROM crew_teams WHERE id = ?").bind(teamId).first<Team>();
  if (!team) return json({ error: "That team isn't here." }, 404);

  if (rest === "" && method === "GET") return json(await teamView(env, team, role));

  if (rest === "/posts" && method === "POST") {
    const post = checkPost(await body(request));
    if (!post.ok) return json({ error: post.error }, 400);
    await env.DB.prepare("INSERT INTO crew_posts (id, member_id, body, team_id, is_demo) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), me.id, post.value, teamId, me.is_demo).run();
    return json({ posts: await teamPosts(env, teamId) }, 201);
  }

  // the team chat (a team tool): GET reads the latest messages, or only those after ?after=<created_at>
  if (rest === "/chat" || rest.startsWith("/chat/")) {
    const on = hasTool(team.tools, "chat");
    if (rest === "/chat" && method === "GET") {
      if (!on) return json({ enabled: false });
      const after = new URL(request.url).searchParams.get("after");
      const rows = after
        ? await env.DB.prepare(
            `SELECT c.id, c.body, c.created_at, c.member_id, m.display_name AS name FROM crew_team_messages c JOIN crew_members m ON m.id = c.member_id
             WHERE c.team_id = ? AND c.created_at > ? ORDER BY c.created_at LIMIT ?`,
          ).bind(teamId, after, CHAT_LIMITS.page).all<ChatRow>()
        : await env.DB.prepare(
            `SELECT * FROM (SELECT c.id, c.body, c.created_at, c.member_id, m.display_name AS name FROM crew_team_messages c
             JOIN crew_members m ON m.id = c.member_id WHERE c.team_id = ? ORDER BY c.created_at DESC LIMIT ?) ORDER BY created_at`,
          ).bind(teamId, CHAT_LIMITS.page).all<ChatRow>();
      return json({ enabled: true, messages: rows.results.map((r) => chatOut(r, me.id)) });
    }
    if (!on) return json({ error: "This team hasn't switched the chat on." }, 403);
    if (rest === "/chat" && method === "POST") {
      const checked = checkMessage(await body(request));
      if (!checked.ok) return json({ error: checked.error }, 400);
      const row: ChatRow = { id: crypto.randomUUID(), body: checked.value, created_at: now(), member_id: me.id, name: me.display_name };
      await env.DB.prepare("INSERT INTO crew_team_messages (id, team_id, member_id, body, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(row.id, teamId, me.id, row.body, row.created_at).run();
      return json({ message: chatOut(row, me.id) }, 201);
    }
    const mid = rest.match(/^\/chat\/([\w-]+)$/)?.[1];
    if (mid && method === "DELETE") {
      const msg = await env.DB.prepare("SELECT member_id FROM crew_team_messages WHERE id = ? AND team_id = ?").bind(mid, teamId).first<{ member_id: string }>();
      if (!msg) return json({ error: "That message isn't here." }, 404);
      if (msg.member_id !== me.id && role !== "lead") return json({ error: "You can delete your own messages. The team lead can delete any." }, 403);
      await env.DB.prepare("DELETE FROM crew_team_messages WHERE id = ?").bind(mid).run();
      return json({ ok: true });
    }
  }

  if (rest === "/invites" && method === "POST") {
    if (!mailReady(env, request)) return json({ error: "Email isn't switched on yet, so invites can't be sent." }, 503);
    const checked = checkInvite(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const email = checked.value;
    const sent = await env.DB.prepare("SELECT COUNT(*) AS n FROM crew_team_invites WHERE invited_by = ? AND created_at > ?")
      .bind(me.id, new Date(Date.now() - 86_400_000).toISOString()).first<{ n: number }>();
    if ((sent?.n ?? 0) >= MAX_INVITES_PER_DAY) return json({ error: `That's ${MAX_INVITES_PER_DAY} invites today. Try again tomorrow.` }, 429);
    const inTeam = await env.DB.prepare(
      `SELECT 1 FROM crew_team_members tm JOIN crew_members m ON m.id = tm.member_id
       WHERE tm.team_id = ? AND m.email = ? AND m.email_confirmed_at IS NOT NULL AND m.removed_at IS NULL`,
    ).bind(teamId, email).first();
    if (inTeam) return json({ error: "They're already in the team." }, 409);
    const token = randomToken();
    await env.DB.prepare("INSERT INTO crew_team_invites (token_hash, team_id, email, invited_by, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256(token), teamId, email, me.id, inviteExpiry(new Date())).run();
    const url = `${new URL(request.url).origin}/api/crew/invite/${token}`;
    try {
      await sendMail(env, request, inviteMail(email, me.display_name, teamTitle(team.name), url));
    } catch (err) {
      // no email went out, so no invite stays waiting (and it doesn't count towards the day's invites)
      console.error(`[crew invite] send failed: ${(err as Error).message}`);
      await env.DB.prepare("DELETE FROM crew_team_invites WHERE token_hash = ?").bind(await sha256(token)).run();
      return json({ error: "We couldn't send the email to that address, so no invite was made. Check the address, or try again later." }, 502);
    }
    return json({ ok: true }, 201, devMail(env, request) ? { "X-Dev-Link": url } : {});
  }

  const memberId = rest.match(/^\/members\/([\w-]+)$/)?.[1];
  if (memberId && method === "DELETE") {
    if (memberId === me.id && role === "lead") return json({ error: "The lead stays with the team. Make someone else lead first." }, 409);
    if (memberId !== me.id && role !== "lead") return json({ error: "Only the team lead can take someone off the team." }, 403);
    await env.DB.prepare("DELETE FROM crew_team_members WHERE team_id = ? AND member_id = ? AND role <> 'lead'").bind(teamId, memberId).run();
    return json({ ok: true });
  }

  if (rest === "/ideas" && method === "POST") {
    const checked = checkIdea(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const i = checked.value, id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO crew_team_ideas (id, team_id, created_by, title, area, problem, source_label, source_url, description, plan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, teamId, me.id, i.title, i.area, i.problem, i.sourceLabel, i.sourceUrl, i.description, JSON.stringify(i.plan)).run();
    return json({ id }, 201);
  }

  const im = rest.match(/^\/ideas\/([\w-]+)(\/start)?$/);
  if (im) {
    const idea = await env.DB.prepare("SELECT * FROM crew_team_ideas WHERE id = ? AND team_id = ?").bind(im[1], teamId).first<IdeaDb>();
    if (!idea) return json({ error: "That idea isn't here." }, 404);
    if (idea.project_id) return json({ error: "This idea is a project now.", projectId: idea.project_id }, 409);
    if (!im[2] && method === "PATCH") {
      const checked = checkIdea(await body(request));
      if (!checked.ok) return json({ error: checked.error }, 400);
      const i = checked.value;
      await env.DB.prepare(
        `UPDATE crew_team_ideas SET title = ?, area = ?, problem = ?, source_label = ?, source_url = ?, description = ?, plan = ?, updated_at = ?
         WHERE id = ? AND project_id IS NULL`,
      ).bind(i.title, i.area, i.problem, i.sourceLabel, i.sourceUrl, i.description, JSON.stringify(i.plan), now(), idea.id).run();
      return json({ ok: true });
    }
    if (!im[2] && method === "DELETE") {
      if (role !== "lead" && idea.created_by !== me.id) return json({ error: "Only the lead or whoever wrote it can delete an idea." }, 403);
      await env.DB.prepare("DELETE FROM crew_team_ideas WHERE id = ? AND project_id IS NULL").bind(idea.id).run();
      return json({ ok: true });
    }
    if (im[2] && method === "POST") {
      const lead = leadCheck(role, me);
      if (lead) return lead;
      const row = { ...idea, plan: readPlan(idea.plan) };
      if (!canStartIdea(row)) return json({ error: "Write the problem, where it comes from and what the project is first.", needed: ideaStillNeeded(row) }, 409);
      const projectId = crypto.randomUUID();
      const challenge = `${idea.problem} Source: ${idea.source_label}.`;
      // one transaction: the project, the idea pointing at it, and the team on it
      const done = await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO crew_projects (id, title, hill, challenge, area, kind, participation, stage, status, lead_id, team_id, description, plan, is_demo)
           VALUES (?, ?, '', ?, ?, 'community', 'consult', 'empathise', 'active', ?, ?, ?, ?, ?)`,
        ).bind(projectId, idea.title, challenge, idea.area, me.id, teamId, idea.description, JSON.stringify(row.plan), me.is_demo),
        env.DB.prepare("UPDATE crew_team_ideas SET project_id = ?, updated_at = ? WHERE id = ? AND project_id IS NULL").bind(projectId, now(), idea.id),
        teamOntoProject(env, teamId, projectId),
      ]);
      // two presses at once: the one whose idea update found it already started takes its project back out
      if (!done[1].meta.changes) {
        await env.DB.prepare("DELETE FROM crew_projects WHERE id = ?").bind(projectId).run();
        return json({ error: "This idea is a project now." }, 409);
      }
      await tick(env, me, "join_project");
      return json({ projectId }, 201);
    }
  }

  if (rest === "/take" && method === "POST") {
    const lead = leadCheck(role, me);
    if (lead) return lead;
    const suggestion = suggestionById(String((await body(request))?.suggestionId ?? ""));
    if (!suggestion) return json({ error: "That isn't one of the suggested projects." }, 400);
    const projectId = `sug-${suggestion.id}`;
    // only a project nobody runs yet; if two teams race, one wins
    const taken = await env.DB.prepare(
      `UPDATE crew_projects SET lead_id = ?, team_id = ?, updated_at = ?
       WHERE id = ? AND lead_id IS NULL AND team_id IS NULL AND status IN ${RUNNING} AND is_demo = 0`,
    ).bind(me.id, teamId, now(), projectId).run();
    if (!taken.meta.changes) return json({ error: "Someone already runs this project. You can ask to join it.", projectId }, 409);
    await teamOntoProject(env, teamId, projectId).run();
    await env.DB.prepare("UPDATE crew_project_members SET role = 'lead' WHERE project_id = ? AND member_id = ?").bind(projectId, me.id).run();
    await tick(env, me, "join_project");
    return json({ projectId });
  }

  return json({ error: "Not found" }, 404);
}

type ChatRow = { id: string; body: string; created_at: string; member_id: string; name: string };
const chatOut = (r: ChatRow, meId: string) => ({ id: r.id, body: r.body, created_at: r.created_at, name: r.name, mine: r.member_id === meId });

/** starting or taking on a project: the team lead, who (like every project lead) makes projects */
function leadCheck(role: string, me: Member) {
  if (role !== "lead") return json({ error: "Only the team lead can do that." }, 403);
  if (!me.is_maker) return json({ error: "Project leads make projects. Turn on “I make projects” in your profile first." }, 403);
  return null;
}

async function teamPosts(env: Env, teamId: string) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.body, p.created_at, m.display_name FROM crew_posts p JOIN crew_members m ON m.id = p.member_id
     WHERE p.team_id = ? AND p.hidden_at IS NULL AND m.removed_at IS NULL ORDER BY p.created_at DESC LIMIT 60`,
  ).bind(teamId).all();
  return results;
}

async function teamView(env: Env, team: Team, role: string) {
  const [members, invites, ideas, projects, suggested, posts] = await Promise.all([
    env.DB.prepare(
      `SELECT tm.member_id AS id, tm.role, tm.joined_at, m.display_name AS name, m.skills FROM crew_team_members tm
       JOIN crew_members m ON m.id = tm.member_id WHERE tm.team_id = ? AND m.removed_at IS NULL ORDER BY tm.role = 'lead' DESC, tm.joined_at`,
    ).bind(team.id).all(),
    env.DB.prepare(
      "SELECT email, created_at, expires_at FROM crew_team_invites WHERE team_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC",
    ).bind(team.id, now()).all(),
    env.DB.prepare("SELECT * FROM crew_team_ideas WHERE team_id = ? ORDER BY project_id IS NOT NULL, updated_at DESC").bind(team.id).all<IdeaDb>(),
    env.DB.prepare(`SELECT id, title, stage, status FROM crew_projects WHERE team_id = ? ORDER BY status IN ${RUNNING} DESC, updated_at DESC`).bind(team.id).all(),
    // where each suggested project stands: free to take on, or run by someone
    env.DB.prepare(
      `SELECT p.id, p.suggestion_id, p.stage, p.status, p.lead_id, p.team_id, (SELECT name FROM crew_teams WHERE id = p.team_id) AS team_name
       FROM crew_projects p WHERE p.id LIKE 'sug-%' AND p.is_demo = 0`,
    ).all(),
    teamPosts(env, team.id),
  ]);
  return {
    team: { ...team, theme: readTheme(team.theme), title: teamTitle(team.name), canvas: hasTool(team.tools, "vpc"), icm: hasTool(team.tools, "icm"), chat: hasTool(team.tools, "chat") },
    role,
    members: members.results,
    invites: invites.results,
    ideas: ideas.results.map((i) => {
      const plan = readPlan(i.plan);
      const row = { ...i, plan };
      return { ...i, plan, needed: ideaStillNeeded(row), canStart: canStartIdea(row) };
    }),
    projects: projects.results,
    suggested: suggested.results,
    posts,
  };
}

// ---------- the invite link (public: the invitee may not have an account yet) ----------

type InviteRow = { team_id: string; email: string; expires_at: string; used_at: string | null; name: string };

async function inviteRow(env: Env, token: string) {
  return env.DB.prepare(
    `SELECT i.team_id, i.email, i.expires_at, i.used_at, t.name FROM crew_team_invites i JOIN crew_teams t ON t.id = i.team_id WHERE i.token_hash = ?`,
  ).bind(await sha256(token)).first<InviteRow>();
}
const usable = (row: InviteRow | null): row is InviteRow => !!row && !row.used_at && row.expires_at > now();
const existingMember = (env: Env, email: string) =>
  env.DB.prepare("SELECT id FROM crew_members WHERE email = ? AND email_confirmed_at IS NOT NULL AND removed_at IS NULL").bind(email).first<{ id: string }>();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

function page(title: string, inner: string, status = 200) {
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{font:18px/1.5 system-ui,sans-serif;background:#dff0fb;color:#1b1b1b;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}main{background:#fff;border:3px solid #1b1b1b;border-radius:16px;box-shadow:0 5px 0 #1b1b1b;padding:28px;max-width:440px}h1{margin:0 0 12px;font-size:26px;line-height:1.15}label{display:block;font-weight:600;margin:0 0 14px}input[type=text]{display:block;width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:3px solid #1b1b1b;border-radius:10px;margin-top:6px}.inline{display:flex;gap:10px;align-items:center;font-weight:400}.hint{font-weight:400;font-size:15px;color:#4a4a4a}.error{color:#b00020;font-weight:600}button{font:700 18px system-ui,sans-serif;background:#ffd400;border:3px solid #1b1b1b;border-radius:12px;padding:12px 20px;cursor:pointer}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #0057d9;outline-offset:3px}a{color:#0047b3}</style></head>
<body><main><h1>${esc(title)}</h1>${inner}</main></body></html>`;
  return new Response(html, {
    status,
    // same-origin, not no-referrer: with no-referrer browsers send "Origin: null" on the form post and the button fails
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" },
  });
}

/** opening the link only shows the form (mail scanners open links too); pressing the button does the work */
export async function invitePage(env: Env, token: string, error = "") {
  const row = await inviteRow(env, token);
  if (!usable(row)) return page("That invite has expired", `<p>Invites work once, for 7 days. Ask the team for a new one.</p>`, error ? 400 : 200);
  const crew = teamTitle(row.name);
  const known = await existingMember(env, row.email);
  const err = error ? `<p class="error" role="alert">${esc(error)}</p>` : "";
  const form = known
    ? `<p>You're invited to join <b>${esc(crew)}</b>. You already have a crew account with ${esc(row.email)}: join the team and sign in on this device.</p>
       ${err}<form method="post"><button type="submit">Join the team</button></form>`
    : `<p>You're invited to join <b>${esc(crew)}</b>, a team in The Crew. Your email, ${esc(row.email)}, becomes your sign-in.</p>${err}
       <form method="post">
         <label>Crew name <span class="hint">what your team sees</span><input type="text" name="displayName" maxlength="40" required autocomplete="nickname"></label>
         <label class="inline"><input type="checkbox" name="adult" value="yes" required> I'm 18 or over</label>
         <button type="submit">Join the team</button>
       </form>`;
  return page(`Join ${crew}`, form, error ? 400 : 200);
}

export async function acceptInvite(request: Request, env: Env, token: string) {
  const back = (hash: string, headers: Record<string, string> = {}) => new Response(null, { status: 303, headers: { Location: `/crew/#/${hash}`, ...headers } });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return back("signin?expired=1");
  const row = await inviteRow(env, token);
  if (!usable(row)) return invitePage(env, token);
  const form = await request.formData().catch(() => null);
  let memberId = (await existingMember(env, row.email))?.id;
  const displayName = String(form?.get("displayName") ?? "").trim().replace(/\s+/g, " ");
  if (!memberId) {
    if (form?.get("adult") !== "yes") return invitePage(env, token, "The crew is for people aged 18 and over for now.");
    if (displayName.length < 2 || displayName.length > 40) return invitePage(env, token, "Pick a crew name of 2 to 40 characters.");
  }
  // spend the invite first; if two tabs race, only one wins
  const spent = await env.DB.prepare("UPDATE crew_team_invites SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?")
    .bind(now(), await sha256(token), now()).run();
  if (!spent.meta.changes) return invitePage(env, token);
  if (!memberId) {
    memberId = crypto.randomUUID();
    // the link proved the email, so it is confirmed; team members make projects, and can change that under Me
    await env.DB.prepare(
      "INSERT INTO crew_members (id, display_name, email, email_confirmed_at, is_player, is_maker, last_seen_at) VALUES (?, ?, ?, ?, 0, 1, ?)",
    ).bind(memberId, displayName, row.email, now(), now()).run();
  }
  const session = randomToken();
  await env.DB.batch([
    env.DB.prepare("UPDATE crew_team_invites SET used_by = ? WHERE token_hash = ?").bind(memberId, await sha256(token)),
    env.DB.prepare("INSERT OR IGNORE INTO crew_team_members (team_id, member_id, role) VALUES (?, ?, 'member')").bind(row.team_id, memberId),
    joinTeamProjects(env, row.team_id, memberId),
    env.DB.prepare("INSERT INTO crew_sessions (token_hash, member_id) VALUES (?, ?)").bind(await sha256(session), memberId),
  ]);
  return back(`teams/${row.team_id}`, { "Set-Cookie": cookie(session, 60 * 60 * 24 * 365) });
}
