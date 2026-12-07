// /api/crew/projects*: Design Thinking projects inside The Crew (see docs/superpowers/specs/2026-12-07-crew-projects-design.md).
// Anyone can see the list; signed-in members open a project; the project team (accepted members) adds to it and sees
// the resident material; the lead decides who joins and moves the project between stages, always with a reason.
// A member only ever touches projects in their own world: demo members demo projects, real members real ones.
import { tick, type Member } from "./crew";
import {
  canAddParticipant, canMove, canSee, exitHints, isStage, retainUntil, ROLES, STAGE_KEYS, stageOfKind, stalled, votesLeft,
  type Role, type StageKey, type Viewer,
} from "../src/crew/logic/projects";
import { checkItem, checkJoinRequest, checkMove, checkParticipant, checkPlayback, checkProject } from "../src/crew/logic/validate";
import { waveBrief, type TaggedFeedback } from "../src/crew/logic/brief";
import { stillNeeded, suggestionById } from "../src/crew/logic/suggestions";

const json = (data: unknown, status = 200) => Response.json(data, { status });
const now = () => new Date().toISOString();
const NAME = "CASE WHEN m.id IS NULL OR m.removed_at IS NOT NULL THEN 'Former member' ELSE m.display_name END";

type Project = {
  id: string; title: string; hill: string; challenge: string; area: string; kind: string; participation: string;
  host_name: string; host_url: string; stage: StageKey; status: string; lead_id: string | null;
  safeguarding_lead_id: string | null; facilitators_checked: number; vote_round: number; wave_id: string | null;
  ended_at: string | null; created_at: string; updated_at: string; is_demo: number; suggestion_id: string | null;
  team_id: string | null; description: string; plan: string;
};
type ItemRow = {
  id: string; stage: string; kind: string; body: string; data: string; parent_id: string | null;
  participant_id: string | null; member_id: string | null; author: string; created_at: string;
};

const body = (request: Request) => request.json<Record<string, unknown>>().catch(() => null);
const parse = (raw: string) => {
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

/** the public list: anyone, signed in or not, sees which projects exist and how they're going */
export async function listProjects(env: Env, me: Member | null) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.title, p.hill, p.area, p.kind, p.stage, p.status, p.updated_at, p.is_demo, p.suggestion_id, p.team_id,
       (SELECT name FROM crew_teams WHERE id = p.team_id) AS team_name,
       (SELECT COUNT(*) FROM crew_project_members WHERE project_id = p.id) AS members,
       (SELECT MAX(created_at) FROM crew_playbacks WHERE project_id = p.id AND hidden_at IS NULL) AS lastPlayback
     FROM crew_projects p WHERE p.is_demo = ? ORDER BY p.status = 'active' DESC, p.updated_at DESC`,
  ).bind(me?.is_demo ?? 0).all();
  return json({ projects: results });
}

/** member routes under /projects/* and /me/work; null when the path isn't one of them */
export async function handleProjects(request: Request, env: Env, path: string, method: string, me: Member): Promise<Response | null> {
  if (path === "/me/work" && method === "GET") return myWork(env, me);
  if (path === "/projects" && method === "POST") return createProject(request, env, me);

  const m = path.match(/^\/projects\/([\w-]+)(\/.*)?$/);
  if (!m) return null;
  const project = await env.DB.prepare("SELECT * FROM crew_projects WHERE id = ? AND is_demo = ?").bind(m[1], me.is_demo).first<Project>();
  if (!project) return json({ error: "That project isn't here." }, 404);
  const rest = m[2] ?? "";
  const role = await roleOf(env, project.id, me.id);
  const isLead = role === "lead";
  const leadOnly = () => json({ error: "Only the project's lead can do that." }, 403);
  const teamOnly = () => json({ error: "Ask to join the project first." }, 403);

  if (rest === "" && method === "GET") return getProject(env, project, me, role);
  if (rest === "" && method === "PATCH") return isLead ? updateProject(request, env, project) : leadOnly();

  if (rest === "/requests" && method === "POST") return askToJoin(request, env, project, me, role);
  const rid = rest.match(/^\/requests\/([\w-]+)$/)?.[1];
  if (rid && method === "POST") return isLead ? decideRequest(request, env, project, rid) : leadOnly();

  const mid = rest.match(/^\/members\/([\w-]+)$/)?.[1];
  if (mid && method === "POST") return isLead ? setRole(request, env, project, mid) : leadOnly();
  if (mid && method === "DELETE") {
    if (mid === me.id && isLead) return json({ error: "Hand the lead to someone first." }, 409);
    if (mid !== me.id && !isLead) return leadOnly();
    // whoever does the removing, the safeguarding lead has to be someone on the team
    if (project.safeguarding_lead_id === mid) return json({ error: "Name another safeguarding lead first." }, 409);
    await env.DB.prepare("DELETE FROM crew_project_members WHERE project_id = ? AND member_id = ? AND role <> 'lead'").bind(project.id, mid).run();
    return json({ ok: true });
  }
  if (rest === "/lead" && method === "POST") return isLead ? handLead(request, env, project, me) : leadOnly();
  if (rest === "/moves" && method === "POST") return isLead ? move(request, env, project, me) : leadOnly();

  if (rest === "/wave" && method === "GET") return linkedWave(env, project);

  if (!role) return method === "GET" ? null : teamOnly();
  if (rest === "/playbacks" && method === "POST") return playback(request, env, project, me);
  if (rest === "/items" && method === "POST") return addItem(request, env, project, me);
  const iid = rest.match(/^\/items\/([\w-]+)$/)?.[1];
  if (iid && method === "PATCH") return updateItem(request, env, project, me, iid, isLead);
  if (rest === "/votes" && method === "POST") return vote(request, env, project, me);
  if (rest === "/votes/next-round" && method === "POST") {
    if (!isLead) return leadOnly();
    await env.DB.prepare("UPDATE crew_projects SET vote_round = vote_round + 1, updated_at = ? WHERE id = ?").bind(now(), project.id).run();
    return json({ ok: true });
  }
  if (rest === "/participants" && method === "POST") return addParticipant(request, env, project, me);
  const pw = rest.match(/^\/participants\/([\w-]+)\/withdraw$/)?.[1];
  const pd = rest.match(/^\/participants\/([\w-]+)$/)?.[1];
  if ((pw && method === "POST") || (pd && method === "DELETE")) {
    if (pd && !isLead) return leadOnly();
    // the participant row goes, and with it (by cascade) every item that quoted them
    const gone = await env.DB.prepare("DELETE FROM crew_participants WHERE id = ? AND project_id = ?").bind(pw ?? pd, project.id).run();
    return gone.meta.changes ? json({ ok: true }) : json({ error: "That record isn't here." }, 404);
  }
  return null;
}

async function roleOf(env: Env, projectId: string, memberId: string) {
  const r = await env.DB.prepare("SELECT role FROM crew_project_members WHERE project_id = ? AND member_id = ?").bind(projectId, memberId).first<{ role: Role }>();
  return r?.role ?? null;
}

const touch = (env: Env, id: string) => env.DB.prepare("UPDATE crew_projects SET updated_at = ? WHERE id = ?").bind(now(), id);

async function createProject(request: Request, env: Env, me: Member) {
  if (!me.is_maker) return json({ error: "Projects are for makers. Turn on “I make projects” in your profile." }, 403);
  const raw = await body(request);
  const checked = checkProject(raw);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const p = checked.value;
  // started from a suggested project: it must be a real suggestion, and only one runs at a time
  const suggestionId = typeof raw?.suggestionId === "string" && raw.suggestionId ? raw.suggestionId : null;
  if (suggestionId && !suggestionById(suggestionId)) return json({ error: "That isn't one of the suggested projects." }, 400);
  if (suggestionId) {
    const running = await env.DB.prepare(
      "SELECT id FROM crew_projects WHERE suggestion_id = ? AND is_demo = ? AND status IN ('active', 'paused') LIMIT 1",
    ).bind(suggestionId, me.is_demo).first<{ id: string }>();
    if (running) return json({ error: "Someone has already started this one. Ask to join their team instead.", projectId: running.id }, 409);
  }
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO crew_projects (id, title, hill, challenge, area, kind, participation, host_name, host_url, lead_id, is_demo, suggestion_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, p.title, p.hill, p.challenge, p.area, p.kind, p.participation, p.hostName, p.hostUrl, me.id, me.is_demo, suggestionId),
    env.DB.prepare("INSERT INTO crew_project_members (project_id, member_id, role) VALUES (?, ?, 'lead')").bind(id, me.id),
  ]);
  return json({ id }, 201);
}

async function getProject(env: Env, project: Project, me: Member, role: Role | null) {
  const viewer: Viewer = role ? "project" : "crew";
  const [members, moves, items, links, votes, playbacks] = await Promise.all([
    env.DB.prepare(
      `SELECT pm.member_id AS id, pm.role, pm.joined_at, ${NAME} AS name FROM crew_project_members pm
       LEFT JOIN crew_members m ON m.id = pm.member_id WHERE pm.project_id = ? ORDER BY pm.joined_at`,
    ).bind(project.id).all(),
    env.DB.prepare(
      `SELECT mv.id, mv.kind, mv.from_stage, mv.to_stage, mv.reason, mv.created_at, ${NAME} AS name FROM crew_moves mv
       LEFT JOIN crew_members m ON m.id = mv.member_id WHERE mv.project_id = ? ORDER BY mv.created_at DESC`,
    ).bind(project.id).all(),
    env.DB.prepare(
      `SELECT i.id, i.stage, i.kind, i.body, i.data, i.parent_id, i.participant_id, i.member_id, i.created_at, ${NAME} AS author
       FROM crew_items i LEFT JOIN crew_members m ON m.id = i.member_id
       WHERE i.project_id = ? AND i.hidden_at IS NULL ORDER BY i.created_at`,
    ).bind(project.id).all<ItemRow>(),
    env.DB.prepare("SELECT l.from_id, l.to_id FROM crew_item_links l JOIN crew_items i ON i.id = l.from_id WHERE i.project_id = ?").bind(project.id).all<{ from_id: string; to_id: string }>(),
    env.DB.prepare("SELECT item_id, member_id, dots FROM crew_votes WHERE project_id = ? AND round = ?").bind(project.id, project.vote_round).all<{ item_id: string; member_id: string; dots: number }>(),
    env.DB.prepare(
      `SELECT pb.id, pb.stage, pb.learned, pb.decided, pb.next, pb.role_wanted, pb.created_at, ${NAME} AS name FROM crew_playbacks pb
       LEFT JOIN crew_members m ON m.id = pb.member_id WHERE pb.project_id = ? AND pb.hidden_at IS NULL ORDER BY pb.created_at DESC`,
    ).bind(project.id).all(),
  ]);

  const visible = items.results.filter((i) => canSee(i.kind, viewer));
  const visibleIds = new Set(visible.map((i) => i.id));
  const linksFrom = (id: string) => links.results.filter((l) => l.from_id === id);
  const shaped = visible.map((i) => ({
    ...i,
    data: parse(i.data),
    links: linksFrom(i.id).map((l) => l.to_id).filter((t) => visibleIds.has(t)),
    linkCount: linksFrom(i.id).length,
    // who a note came from is resident material: only the team sees the participant link
    participant_id: viewer === "project" ? i.participant_id : null,
  }));
  const totals: Record<string, number> = {};
  for (const v of votes.results) totals[v.item_id] = (totals[v.item_id] ?? 0) + v.dots;
  const used = votes.results.filter((v) => v.member_id === me.id).reduce((n, v) => n + v.dots, 0);
  const stageItems = items.results
    .filter((i) => i.stage === project.stage)
    .map((i) => ({ kind: i.kind, data: parse(i.data), links: linksFrom(i.id).length }));

  const team = project.team_id ? await env.DB.prepare("SELECT id, name FROM crew_teams WHERE id = ?").bind(project.team_id).first() : null;
  const out: Record<string, unknown> = {
    project,
    team,
    viewer,
    role,
    members: members.results,
    moves: moves.results,
    items: shaped,
    votes: {
      round: project.vote_round,
      mine: Object.fromEntries(votes.results.filter((v) => v.member_id === me.id).map((v) => [v.item_id, v.dots])),
      left: votesLeft(used),
      totals,
    },
    hints: exitHints(project.stage, stageItems, votes.results.length),
    playbacks: playbacks.results,
  };
  if (role === "lead") {
    out.requests = (await env.DB.prepare(
      `SELECT r.id, r.member_id, r.role, r.note, r.created_at, ${NAME} AS name, m.skills, m.wants FROM crew_join_requests r
       LEFT JOIN crew_members m ON m.id = r.member_id WHERE r.project_id = ? AND r.status = 'pending' ORDER BY r.created_at`,
    ).bind(project.id).all()).results;
  }
  if (role) {
    out.participants = (await env.DB.prepare(
      "SELECT id, code, is_child, consent_how, consent_on, parent_consent, retain_until, created_at FROM crew_participants WHERE project_id = ? ORDER BY code",
    ).bind(project.id).all()).results;
  } else {
    out.myRequest = await env.DB.prepare("SELECT role, status FROM crew_join_requests WHERE project_id = ? AND member_id = ? ORDER BY created_at DESC LIMIT 1")
      .bind(project.id, me.id).first();
  }
  return json(out);
}

async function updateProject(request: Request, env: Env, project: Project) {
  const b = (await body(request)) ?? {};
  const checked = checkProject({
    title: project.title, hill: project.hill, challenge: project.challenge, area: project.area, kind: project.kind,
    participation: project.participation, hostName: project.host_name, hostUrl: project.host_url, ...b,
  });
  if (!checked.ok) return json({ error: checked.error }, 400);
  const p = checked.value;

  let safeguarding = project.safeguarding_lead_id;
  if (b.safeguardingLeadId !== undefined) {
    safeguarding = typeof b.safeguardingLeadId === "string" && b.safeguardingLeadId ? b.safeguardingLeadId : null;
    if (safeguarding && !(await roleOf(env, project.id, safeguarding))) return json({ error: "The safeguarding lead must be on the project team." }, 400);
  }
  let wave = project.wave_id;
  if (b.waveId !== undefined) {
    wave = typeof b.waveId === "string" && b.waveId ? b.waveId : null;
    if (wave && !(await env.DB.prepare("SELECT 1 FROM crew_waves WHERE id = ? AND is_demo = ?").bind(wave, project.is_demo).first())) {
      return json({ error: "That playtest isn't here." }, 400);
    }
  }
  const facilitators = b.facilitatorsChecked === undefined ? project.facilitators_checked : b.facilitatorsChecked === true ? 1 : 0;
  await env.DB.prepare(
    `UPDATE crew_projects SET title = ?, hill = ?, challenge = ?, area = ?, kind = ?, participation = ?, host_name = ?, host_url = ?,
       safeguarding_lead_id = ?, facilitators_checked = ?, wave_id = ?, updated_at = ? WHERE id = ?`,
  ).bind(p.title, p.hill, p.challenge, p.area, p.kind, p.participation, p.hostName, p.hostUrl, safeguarding, facilitators, wave, now(), project.id).run();
  return json({ ok: true });
}

async function askToJoin(request: Request, env: Env, project: Project, me: Member, role: Role | null) {
  if (role) return json({ error: "You're already on this project." }, 409);
  if (project.status === "closed" || project.status === "done") return json({ error: "This project has finished." }, 409);
  const checked = checkJoinRequest(await body(request));
  if (!checked.ok) return json({ error: checked.error }, 400);
  // an open project with no lead yet: the first maker to join leads it
  if (!project.lead_id) {
    if (!me.is_maker) return json({ error: "This project needs a lead first, and leads make projects. Turn on “I make projects” in your profile to lead it." }, 403);
    const taken = await env.DB.prepare("UPDATE crew_projects SET lead_id = ?, status = 'active', updated_at = ? WHERE id = ? AND lead_id IS NULL")
      .bind(me.id, now(), project.id).run();
    if (taken.meta.changes) {
      await env.DB.prepare("INSERT INTO crew_project_members (project_id, member_id, role) VALUES (?, ?, 'lead')").bind(project.id, me.id).run();
      return json({ id: null, lead: true, quests: await tick(env, me, "join_project") }, 201);
    }
  }
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO crew_join_requests (id, project_id, member_id, role, note, is_demo) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, project.id, me.id, checked.value.role, checked.value.note, me.is_demo).run();
  } catch (err) {
    if (String(err).includes("UNIQUE")) return json({ error: "You've already asked. The lead will answer soon." }, 409);
    throw err;
  }
  return json({ id }, 201);
}

async function decideRequest(request: Request, env: Env, project: Project, rid: string) {
  const b = await body(request);
  const r = await env.DB.prepare("SELECT id, member_id, role FROM crew_join_requests WHERE id = ? AND project_id = ? AND status = 'pending'")
    .bind(rid, project.id).first<{ id: string; member_id: string; role: Role }>();
  if (!r) return json({ error: "That request has already been answered." }, 404);
  if (b?.decision === "decline") {
    await env.DB.prepare("UPDATE crew_join_requests SET status = 'declined', decided_at = ? WHERE id = ?").bind(now(), r.id).run();
    return json({ ok: true });
  }
  if (b?.decision !== "accept") return json({ error: "Accept or decline." }, 400);
  const role = b.role === undefined ? r.role : (b.role as Role);
  if (!ROLES.includes(role) || role === "lead") return json({ error: "Pick a role." }, 400);
  await env.DB.batch([
    env.DB.prepare("UPDATE crew_join_requests SET status = 'accepted', decided_at = ? WHERE id = ?").bind(now(), r.id),
    env.DB.prepare("INSERT OR IGNORE INTO crew_project_members (project_id, member_id, role) VALUES (?, ?, ?)").bind(project.id, r.member_id, role),
    touch(env, project.id),
  ]);
  const joiner = await env.DB.prepare("SELECT id, display_name, role, activated_at, created_at, is_demo, is_player, is_maker FROM crew_members WHERE id = ?")
    .bind(r.member_id).first<Member>();
  if (joiner) await tick(env, joiner, "join_project");
  return json({ ok: true });
}

async function setRole(request: Request, env: Env, project: Project, mid: string) {
  const role = (await body(request))?.role as Role;
  if (!ROLES.includes(role) || role === "lead") return json({ error: "Pick a role. To hand over the lead, use Hand the lead." }, 400);
  const r = await env.DB.prepare("UPDATE crew_project_members SET role = ? WHERE project_id = ? AND member_id = ? AND role <> 'lead'").bind(role, project.id, mid).run();
  return r.meta.changes ? json({ ok: true }) : json({ error: "They aren't on the team." }, 404);
}

async function handLead(request: Request, env: Env, project: Project, me: Member) {
  const to = (await body(request))?.memberId;
  if (typeof to !== "string" || to === me.id || !(await roleOf(env, project.id, to))) return json({ error: "Pick someone on the team." }, 400);
  await env.DB.batch([
    env.DB.prepare("UPDATE crew_project_members SET role = 'member' WHERE project_id = ? AND member_id = ?").bind(project.id, me.id),
    env.DB.prepare("UPDATE crew_project_members SET role = 'lead' WHERE project_id = ? AND member_id = ?").bind(project.id, to),
    env.DB.prepare("UPDATE crew_projects SET lead_id = ?, updated_at = ? WHERE id = ?").bind(to, now(), project.id),
  ]);
  return json({ ok: true });
}

async function move(request: Request, env: Env, project: Project, me: Member) {
  const checked = checkMove(await body(request));
  if (!checked.ok) return json({ error: checked.error }, 400);
  const mv = checked.value;
  const steps: D1PreparedStatement[] = [];
  const log = (kind: string, from: string | null, to: string | null) =>
    env.DB.prepare("INSERT INTO crew_moves (id, project_id, kind, from_stage, to_stage, reason, member_id, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), project.id, kind, from, to, mv.reason, me.id, project.is_demo);

  if (mv.kind === "stage") {
    if (project.status !== "active") return json({ error: "Reopen the project first." }, 409);
    if (!canMove(project.stage, mv.to)) return json({ error: "Move on one stage at a time, or back to any earlier stage." }, 400);
    steps.push(env.DB.prepare("UPDATE crew_projects SET stage = ?, updated_at = ? WHERE id = ?").bind(mv.to, now(), project.id), log("stage", project.stage, mv.to));
  } else {
    const allowed: Record<string, string[]> = { pause: ["active"], close: ["active", "paused"], done: ["active", "paused"], reopen: ["paused", "closed", "done"] };
    if (!allowed[mv.kind].includes(project.status)) return json({ error: `A ${project.status} project can't do that.` }, 409);
    const status = { pause: "paused", close: "closed", done: "done", reopen: "active" }[mv.kind];
    const ended = mv.kind === "close" || mv.kind === "done" ? now() : mv.kind === "reopen" ? null : project.ended_at;
    steps.push(env.DB.prepare("UPDATE crew_projects SET status = ?, ended_at = ?, updated_at = ? WHERE id = ?").bind(status, ended, now(), project.id), log(mv.kind, null, null));
    // resident records are kept 12 months from the end of the project, or from consent while it runs
    const { results } = await env.DB.prepare("SELECT id, consent_on FROM crew_participants WHERE project_id = ?").bind(project.id).all<{ id: string; consent_on: string }>();
    for (const p of results) steps.push(env.DB.prepare("UPDATE crew_participants SET retain_until = ? WHERE id = ?").bind(retainUntil(ended, p.consent_on), p.id));
  }
  await env.DB.batch(steps);
  return json({ ok: true });
}

async function sameProject(env: Env, table: "crew_items" | "crew_participants", id: unknown, projectId: string) {
  if (typeof id !== "string") return false;
  return !!(await env.DB.prepare(`SELECT 1 FROM ${table} WHERE id = ? AND project_id = ?`).bind(id, projectId).first());
}

async function addItem(request: Request, env: Env, project: Project, me: Member) {
  if (project.status === "closed" || project.status === "done") return json({ error: "This project has finished. Reopen it to add more." }, 409);
  const b = await body(request);
  const checked = checkItem(String(b?.kind ?? ""), b);
  if (!checked.ok) return json({ error: checked.error }, 400);
  const parentId = b?.parentId ?? null, participantId = b?.participantId ?? null;
  if (parentId && !(await sameProject(env, "crew_items", parentId, project.id))) return json({ error: "That isn't part of this project." }, 400);
  if (participantId && !(await sameProject(env, "crew_participants", participantId, project.id))) return json({ error: "That participant isn't on this project." }, 400);
  const links = Array.isArray(b?.links) ? [...new Set(b.links.filter((l): l is string => typeof l === "string"))].slice(0, 20) : [];
  for (const l of links) if (!(await sameProject(env, "crew_items", l, project.id))) return json({ error: "A linked note isn't part of this project." }, 400);

  const id = crypto.randomUUID();
  const it = checked.value;
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO crew_items (id, project_id, stage, kind, body, data, parent_id, participant_id, member_id, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, project.id, stageOfKind(it.kind) ?? project.stage, it.kind, it.body, JSON.stringify(it.data), parentId, participantId, me.id, me.is_demo),
    ...links.map((l) => env.DB.prepare("INSERT OR IGNORE INTO crew_item_links (from_id, to_id) VALUES (?, ?)").bind(id, l)),
    touch(env, project.id),
  ]);
  return json({ id, quests: await tick(env, me, "contribute") }, 201);
}

async function updateItem(request: Request, env: Env, project: Project, me: Member, iid: string, isLead: boolean) {
  const row = await env.DB.prepare("SELECT id, kind, body, data, member_id FROM crew_items WHERE id = ? AND project_id = ?")
    .bind(iid, project.id).first<{ id: string; kind: string; body: string; data: string; member_id: string | null }>();
  if (!row) return json({ error: "That isn't here." }, 404);
  if (row.member_id !== me.id && !isLead) return json({ error: "Only who added it, or the lead, can change it." }, 403);
  const b = (await body(request)) ?? {};
  const incoming = b.data && typeof b.data === "object" ? (b.data as Record<string, unknown>) : {};
  const checked = checkItem(row.kind, { body: b.body ?? row.body, data: { ...parse(row.data), ...incoming } });
  if (!checked.ok) return json({ error: checked.error }, 400);
  await env.DB.batch([
    env.DB.prepare("UPDATE crew_items SET body = ?, data = ? WHERE id = ?").bind(checked.value.body, JSON.stringify(checked.value.data), row.id),
    touch(env, project.id),
  ]);
  return json({ ok: true });
}

async function vote(request: Request, env: Env, project: Project, me: Member) {
  const b = await body(request);
  const dots = Number(b?.dots);
  if (!Number.isInteger(dots) || dots < 0 || dots > 3) return json({ error: "Up to three dots." }, 400);
  const idea = await env.DB.prepare("SELECT id FROM crew_items WHERE id = ? AND project_id = ? AND kind = 'idea'").bind(b?.itemId ?? "", project.id).first<{ id: string }>();
  if (!idea) return json({ error: "Vote on an idea in this project." }, 400);
  const other = await env.DB.prepare("SELECT COALESCE(SUM(dots), 0) AS n FROM crew_votes WHERE project_id = ? AND round = ? AND member_id = ? AND item_id <> ?")
    .bind(project.id, project.vote_round, me.id, idea.id).first<{ n: number }>();
  if (dots > votesLeft(other?.n ?? 0)) return json({ error: "You've only three dots a round." }, 400);
  if (dots === 0) {
    await env.DB.prepare("DELETE FROM crew_votes WHERE project_id = ? AND round = ? AND item_id = ? AND member_id = ?").bind(project.id, project.vote_round, idea.id, me.id).run();
  } else {
    await env.DB.prepare(
      `INSERT INTO crew_votes (project_id, round, item_id, member_id, dots) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (project_id, round, item_id, member_id) DO UPDATE SET dots = excluded.dots`,
    ).bind(project.id, project.vote_round, idea.id, me.id, dots).run();
    await tick(env, me, "contribute");
  }
  return json({ ok: true });
}

async function addParticipant(request: Request, env: Env, project: Project, me: Member) {
  const checked = checkParticipant(await body(request));
  if (!checked.ok) return json({ error: checked.error }, 400);
  const p = checked.value;
  const refused = canAddParticipant(
    { is_child: p.isChild, parent_consent: p.parentConsent },
    { safeguarding_lead_id: project.safeguarding_lead_id, facilitators_checked: !!project.facilitators_checked },
  );
  if (refused) return json({ error: refused }, 400);
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(
      `INSERT INTO crew_participants (id, project_id, code, is_child, consent_how, consent_on, parent_consent, retain_until, created_by, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, project.id, p.code, p.isChild ? 1 : 0, p.consentHow, p.consentOn, p.parentConsent ? 1 : 0, retainUntil(project.ended_at, p.consentOn), me.id, me.is_demo).run();
  } catch (err) {
    if (String(err).includes("UNIQUE")) return json({ error: "That code is already used on this project." }, 409);
    throw err;
  }
  return json({ id }, 201);
}

/** a member's own record of what they did, per project: the credit page, and later the CV export */
async function myWork(env: Env, me: Member) {
  const { results: projects } = await env.DB.prepare(
    `SELECT p.id, p.title, p.stage, p.status, pm.role FROM crew_project_members pm JOIN crew_projects p ON p.id = pm.project_id
     WHERE pm.member_id = ? ORDER BY p.updated_at DESC`,
  ).bind(me.id).all<{ id: string; title: string; stage: string; status: string; role: string }>();
  const out = [];
  for (const p of projects) {
    const [stages, decisions, playbacks, handovers] = await Promise.all([
      env.DB.prepare("SELECT DISTINCT stage FROM crew_items WHERE project_id = ? AND member_id = ?").bind(p.id, me.id).all<{ stage: string }>(),
      env.DB.prepare("SELECT kind, from_stage, to_stage, reason, created_at FROM crew_moves WHERE project_id = ? AND member_id = ? ORDER BY created_at").bind(p.id, me.id).all(),
      env.DB.prepare("SELECT COUNT(*) AS n FROM crew_playbacks WHERE project_id = ? AND member_id = ? AND hidden_at IS NULL").bind(p.id, me.id).first<{ n: number }>(),
      env.DB.prepare("SELECT body, data FROM crew_items WHERE project_id = ? AND kind = 'handover' AND hidden_at IS NULL").bind(p.id).all<{ body: string; data: string }>(),
    ]);
    out.push({
      id: p.id, title: p.title, stage: p.stage, status: p.status, roles: [p.role],
      stages: stages.results.map((s) => s.stage).filter(isStage),
      decisions: decisions.results,
      playbacks: playbacks?.n ?? 0,
      handovers: handovers.results.map((h) => ({ body: h.body, link: parse(h.data).link ?? "" })),
    });
  }
  return json({ projects: out });
}

async function playback(request: Request, env: Env, project: Project, me: Member) {
  const checked = checkPlayback(await body(request));
  if (!checked.ok) return json({ error: checked.error }, 400);
  const p = checked.value;
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO crew_playbacks (id, project_id, member_id, stage, learned, decided, next, role_wanted, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, project.id, me.id, project.stage, p.learned, p.decided, p.next, p.roleWanted, me.is_demo),
    touch(env, project.id),
  ]);
  return json({ id }, 201);
}

/** a game project's linked playtest, as totals and themes only: players' own words stay with the team view */
async function linkedWave(env: Env, project: Project) {
  if (!project.wave_id) return json({ error: "No playtest is linked." }, 404);
  const { results } = await env.DB.prepare(
    "SELECT id, score, liked, blocked, theme, mood FROM crew_feedback WHERE wave_id = ? AND hidden_at IS NULL AND theme IS NOT NULL AND mood IS NOT NULL",
  ).bind(project.wave_id).all<TaggedFeedback>();
  const b = waveBrief(results);
  const strip = (list: typeof b.fixFirst) => list.map(({ label, players }) => ({ label, players }));
  return json({ responses: b.responses, averageScore: b.averageScore, moods: b.moods, fixFirst: strip(b.fixFirst), keep: strip(b.keep) });
}

// ---------- team view (admin token; ?demo=1 picks demo or real rows, never both) ----------

const DAYS_14 = () => new Date(Date.now() - 14 * 86_400_000).toISOString();

type TeamProjectRow = {
  id: string; title: string; stage: string; kind: string; area: string; participation: string; status: string;
  lead_id: string | null; updated_at: string; members: number; activeMembers14d: number; lastPlayback: string | null;
  suggestion_id: string | null; hill: string; host_name: string; safeguarding_lead_id: string | null; facilitators_checked: number;
  roles: string | null; participants: number;
};

/** every project with what a lead or the team needs to spot one going quiet, plus records past their keep date */
export async function teamProjects(env: Env, demo: number) {
  const since = DAYS_14();
  const [{ results }, due] = await Promise.all([
    env.DB.prepare(
      `SELECT p.id, p.title, p.stage, p.kind, p.area, p.participation, p.status, p.lead_id, p.updated_at,
         p.suggestion_id, p.hill, p.host_name, p.safeguarding_lead_id, p.facilitators_checked,
         (SELECT GROUP_CONCAT(role) FROM crew_project_members WHERE project_id = p.id) AS roles,
         (SELECT COUNT(*) FROM crew_participants WHERE project_id = p.id) AS participants,
         (SELECT COUNT(*) FROM crew_project_members WHERE project_id = p.id) AS members,
         (SELECT COUNT(DISTINCT member_id) FROM (
            SELECT member_id FROM crew_items WHERE project_id = p.id AND created_at > ?1
            UNION ALL SELECT member_id FROM crew_playbacks WHERE project_id = p.id AND created_at > ?1
            UNION ALL SELECT member_id FROM crew_moves WHERE project_id = p.id AND created_at > ?1
          ) WHERE member_id IN (SELECT member_id FROM crew_project_members WHERE project_id = p.id)) AS activeMembers14d,
         (SELECT MAX(created_at) FROM crew_playbacks WHERE project_id = p.id AND hidden_at IS NULL) AS lastPlayback
       FROM crew_projects p WHERE p.is_demo = ?2 ORDER BY p.status = 'active' DESC, p.updated_at DESC`,
    ).bind(since, demo).all<TeamProjectRow>(),
    env.DB.prepare(
      `SELECT pt.project_id AS projectId, p.title, pt.code, pt.retain_until AS retainUntil FROM crew_participants pt
       JOIN crew_projects p ON p.id = pt.project_id WHERE p.is_demo = ? AND pt.retain_until < date('now') ORDER BY pt.retain_until`,
    ).bind(demo).all(),
  ]);
  const now = new Date();
  const projects = results.map(({ lead_id, updated_at, hill, host_name, safeguarding_lead_id, facilitators_checked, roles, participants, ...p }) => {
    const suggestion = suggestionById(p.suggestion_id);
    // for a project started from a suggestion: what it still has to add before meeting people
    const stillToAdd = suggestion
      ? stillNeeded({ project: { hill, host_name, safeguarding_lead_id, facilitators_checked }, roles: (roles ?? "").split(",").filter(Boolean), participants, suggestion })
          .filter((n) => !n.done).map((n) => n.label)
      : [];
    return {
    ...p,
    suggestion: suggestion ? { id: suggestion.id, title: suggestion.title, source: suggestion.source } : null,
    stillToAdd,
    lastActivity: updated_at,
    stalled: p.status === "active" && stalled(updated_at, now),
    playbackDue: p.status === "active" && (!p.lastPlayback || stalled(p.lastPlayback, now)),
    leadMissing: !lead_id && (p.status === "active" || p.status === "paused"),
    };
  });
  return { projects, dueForDeletion: due.results };
}

/** one project for the team view: its story, how much was added at each stage, and its playbacks */
export async function teamProject(env: Env, id: string, demo: number) {
  const project = await env.DB.prepare("SELECT * FROM crew_projects WHERE id = ? AND is_demo = ?").bind(id, demo).first<Project>();
  if (!project) return null;
  const [moves, counts, playbacks] = await Promise.all([
    env.DB.prepare(
      `SELECT mv.kind, mv.from_stage, mv.to_stage, mv.reason, mv.created_at, ${NAME} AS name FROM crew_moves mv
       LEFT JOIN crew_members m ON m.id = mv.member_id WHERE mv.project_id = ? ORDER BY mv.created_at`,
    ).bind(id).all(),
    env.DB.prepare("SELECT stage, COUNT(*) AS n FROM crew_items WHERE project_id = ? AND hidden_at IS NULL GROUP BY stage").bind(id).all<{ stage: string; n: number }>(),
    env.DB.prepare(
      `SELECT pb.stage, pb.learned, pb.decided, pb.next, pb.role_wanted, pb.created_at, ${NAME} AS name FROM crew_playbacks pb
       LEFT JOIN crew_members m ON m.id = pb.member_id WHERE pb.project_id = ? AND pb.hidden_at IS NULL ORDER BY pb.created_at DESC`,
    ).bind(id).all(),
  ]);
  const countsByStage = Object.fromEntries(STAGE_KEYS.map((k) => [k, 0])) as Record<StageKey, number>;
  for (const c of counts.results) if (isStage(c.stage)) countsByStage[c.stage] = c.n;
  return { project, moves: moves.results, countsByStage, playbacks: playbacks.results };
}

/** the projects block of the health snapshot */
export async function projectHealth(env: Env, demo: number) {
  const { results } = await env.DB.prepare("SELECT status, updated_at, ended_at FROM crew_projects WHERE is_demo = ?").bind(demo)
    .all<{ status: string; updated_at: string; ended_at: string | null }>();
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  return {
    active: results.filter((p) => p.status === "active").length,
    stalled: results.filter((p) => p.status === "active" && stalled(p.updated_at, now)).length,
    doneThisMonth: results.filter((p) => p.status === "done" && p.ended_at?.startsWith(month)).length,
  };
}

/** the team names a new lead for a project that lost its lead (a moderator removed them); only someone already on the project */
export async function teamSetLead(request: Request, env: Env, id: string, demo: number) {
  const project = await env.DB.prepare("SELECT id FROM crew_projects WHERE id = ? AND is_demo = ?").bind(id, demo).first<{ id: string }>();
  if (!project) return json({ error: "That project isn't here." }, 404);
  const memberId = (await request.json<{ memberId?: unknown }>().catch(() => null))?.memberId;
  const onTeam = typeof memberId === "string" && await env.DB.prepare(
    `SELECT 1 FROM crew_project_members pm JOIN crew_members m ON m.id = pm.member_id
     WHERE pm.project_id = ? AND pm.member_id = ? AND m.removed_at IS NULL AND m.is_demo = ?`,
  ).bind(id, memberId, demo).first();
  if (!onTeam) return json({ error: "Pick someone already on the project." }, 409);
  await env.DB.batch([
    env.DB.prepare("UPDATE crew_project_members SET role = 'member' WHERE project_id = ? AND role = 'lead'").bind(id),
    env.DB.prepare("UPDATE crew_project_members SET role = 'lead' WHERE project_id = ? AND member_id = ?").bind(id, memberId),
    env.DB.prepare("UPDATE crew_projects SET lead_id = ?, updated_at = ? WHERE id = ?").bind(memberId, new Date().toISOString(), id),
  ]);
  return json({ ok: true });
}
