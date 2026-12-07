// /api/crew/canvases*: the Value Proposition Canvas, a team tool on top of the default stages (src/crew/logic/canvas.ts,
// migrations/0010_crew_canvas.sql). It exists only for teams with "vpc" in crew_teams.tools (brighter.ai).
// A canvas belongs to a team. Without a project it is the team's own: team members only. On a project the team runs,
// everyone on that project sees it and adds to it.
import type { Member } from "./crew";
import { ANSWERS, checkCanvas, checkItem, fitOf, hasTool, CANVAS_LIMITS, type BoxKey, type CanvasItem } from "../src/crew/logic/canvas";

const json = (data: unknown, status = 200) => Response.json(data, { status });
const now = () => new Date().toISOString();
const body = (request: Request) => request.json<Record<string, unknown>>().catch(() => null);

type Canvas = { id: string; team_id: string; project_id: string | null; segment: string; created_by: string | null; updated_at: string };

const inTeam = async (env: Env, teamId: string, memberId: string) =>
  !!(await env.DB.prepare("SELECT 1 FROM crew_team_members WHERE team_id = ? AND member_id = ?").bind(teamId, memberId).first());
const onProject = async (env: Env, projectId: string, memberId: string) =>
  !!(await env.DB.prepare("SELECT 1 FROM crew_project_members WHERE project_id = ? AND member_id = ?").bind(projectId, memberId).first());
const toolOn = async (env: Env, teamId: string) => {
  const t = await env.DB.prepare("SELECT tools FROM crew_teams WHERE id = ?").bind(teamId).first<{ tools: string }>();
  return !!t && hasTool(t.tools, "vpc");
};

/** may this member see and add to this canvas? the team always; a project's members when it sits on their project */
async function canUse(env: Env, c: Canvas, me: Member) {
  if (!(await toolOn(env, c.team_id))) return false;
  if (await inTeam(env, c.team_id, me.id)) return true;
  return !!c.project_id && (await onProject(env, c.project_id, me.id));
}

async function withItems(env: Env, canvases: (Canvas & { project_title?: string | null })[]) {
  if (!canvases.length) return [];
  const ids = canvases.map((c) => c.id);
  const { results } = await env.DB.prepare(
    `SELECT id, canvas_id, box, body, top, answers, created_at FROM crew_canvas_items WHERE canvas_id IN (${ids.map(() => "?").join(",")}) ORDER BY created_at`,
  ).bind(...ids).all<CanvasItem & { canvas_id: string }>();
  return canvases.map((c) => {
    const items = results.filter((i) => i.canvas_id === c.id);
    return { ...c, items, fit: fitOf(items) };
  });
}

/** member routes under /canvases*; null when the path isn't one of them */
export async function handleCanvas(request: Request, env: Env, path: string, method: string, me: Member): Promise<Response | null> {
  if (path === "/canvases" && method === "GET") {
    const q = new URL(request.url).searchParams;
    const teamId = q.get("team"), projectId = q.get("project");
    if (teamId) {
      if (!(await inTeam(env, teamId, me.id))) return json({ error: "That team isn't here." }, 404);
      if (!(await toolOn(env, teamId))) return json({ enabled: false });
      const [{ results }, projects] = await Promise.all([
        env.DB.prepare(
          `SELECT c.*, p.title AS project_title FROM crew_canvases c LEFT JOIN crew_projects p ON p.id = c.project_id
           WHERE c.team_id = ? ORDER BY c.project_id IS NOT NULL, c.updated_at DESC`,
        ).bind(teamId).all<Canvas & { project_title: string | null }>(),
        env.DB.prepare("SELECT id, title FROM crew_projects WHERE team_id = ? AND status IN ('active', 'paused') ORDER BY title").bind(teamId).all(),
      ]);
      return json({ enabled: true, teamId, projects: projects.results, canvases: await withItems(env, results) });
    }
    if (projectId) {
      const p = await env.DB.prepare("SELECT team_id FROM crew_projects WHERE id = ?").bind(projectId).first<{ team_id: string | null }>();
      // hidden, not refused: the project page is public, its canvas is for the people on it
      if (!p?.team_id || !(await toolOn(env, p.team_id))) return json({ enabled: false });
      if (!(await onProject(env, projectId, me.id)) && !(await inTeam(env, p.team_id, me.id))) return json({ enabled: false });
      const { results } = await env.DB.prepare("SELECT * FROM crew_canvases WHERE project_id = ? ORDER BY updated_at DESC").bind(projectId).all<Canvas>();
      return json({ enabled: true, teamId: p.team_id, projectId, canvases: await withItems(env, results) });
    }
    return json({ error: "Say which team or project." }, 400);
  }

  if (path === "/canvases" && method === "POST") {
    const b = await body(request);
    const teamId = String(b?.teamId ?? "");
    if (!(await inTeam(env, teamId, me.id))) return json({ error: "That team isn't here." }, 404);
    if (!(await toolOn(env, teamId))) return json({ error: "This team hasn't switched the canvas on." }, 403);
    const checked = checkCanvas(b);
    if (!checked.ok) return json({ error: checked.error }, 400);
    const projectId = b?.projectId ? String(b.projectId) : null;
    if (projectId) {
      const runs = await env.DB.prepare("SELECT 1 FROM crew_projects WHERE id = ? AND team_id = ?").bind(projectId, teamId).first();
      if (!runs) return json({ error: "A canvas can only sit on a project this team runs." }, 400);
    }
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO crew_canvases (id, team_id, project_id, segment, created_by) VALUES (?, ?, ?, ?, ?)")
      .bind(id, teamId, projectId, checked.value.segment, me.id).run();
    return json({ id }, 201);
  }

  const m = path.match(/^\/canvases\/([\w-]+)(?:\/items(?:\/([\w-]+))?)?$/);
  if (!m) return null;
  const canvas = await env.DB.prepare("SELECT * FROM crew_canvases WHERE id = ?").bind(m[1]).first<Canvas>();
  // a canvas you can't use isn't there
  if (!canvas || !(await canUse(env, canvas, me))) return json({ error: "That canvas isn't here." }, 404);
  const itemsPath = path.includes("/items"), itemId = m[2];
  const touch = env.DB.prepare("UPDATE crew_canvases SET updated_at = ? WHERE id = ?").bind(now(), canvas.id);

  if (!itemsPath && method === "PATCH") {
    const checked = checkCanvas(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    await env.DB.prepare("UPDATE crew_canvases SET segment = ?, updated_at = ? WHERE id = ?").bind(checked.value.segment, now(), canvas.id).run();
    return json({ ok: true });
  }
  if (!itemsPath && method === "DELETE") {
    const lead = await env.DB.prepare("SELECT 1 FROM crew_team_members WHERE team_id = ? AND member_id = ? AND role = 'lead'").bind(canvas.team_id, me.id).first();
    if (!lead && canvas.created_by !== me.id) return json({ error: "Only the team lead or whoever started it can delete a canvas." }, 403);
    await env.DB.prepare("DELETE FROM crew_canvases WHERE id = ?").bind(canvas.id).run();
    return json({ ok: true });
  }

  if (itemsPath && !itemId && method === "POST") {
    const checked = checkItem(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM crew_canvas_items WHERE canvas_id = ?").bind(canvas.id).first<{ n: number }>();
    if ((count?.n ?? 0) >= CANVAS_LIMITS.perCanvas) return json({ error: "This canvas is full. Start another for a different customer group." }, 409);
    const answers = checked.value.answers;
    if (answers && !(await answerable(env, canvas.id, checked.value.box, answers))) {
      return json({ error: checked.value.box === "relievers" ? "Pick a pain on this canvas." : "Pick a gain on this canvas." }, 400);
    }
    const id = crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO crew_canvas_items (id, canvas_id, box, body, answers, created_by) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, canvas.id, checked.value.box, checked.value.body, answers, me.id),
      touch,
    ]);
    return json({ id }, 201);
  }

  if (itemsPath && itemId) {
    const item = await env.DB.prepare("SELECT id, box, body FROM crew_canvas_items WHERE id = ? AND canvas_id = ?").bind(itemId, canvas.id).first<{ id: string; box: BoxKey; body: string }>();
    if (!item) return json({ error: "That item isn't here." }, 404);
    if (method === "DELETE") {
      await env.DB.batch([env.DB.prepare("DELETE FROM crew_canvas_items WHERE id = ?").bind(item.id), touch]);
      return json({ ok: true });
    }
    if (method === "PATCH") {
      const b = await body(request);
      const sets: string[] = [], binds: unknown[] = [];
      if (b && "body" in b) {
        const checked = checkItem({ box: item.box, body: b.body });
        if (!checked.ok) return json({ error: checked.error }, 400);
        sets.push("body = ?"); binds.push(checked.value.body);
      }
      if (b && "top" in b) { sets.push("top = ?"); binds.push(b.top ? 1 : 0); }
      if (b && "answers" in b && ANSWERS[item.box]) {
        const to = b.answers ? String(b.answers) : null;
        if (to && !(await answerable(env, canvas.id, item.box, to))) return json({ error: "Pick one on this canvas." }, 400);
        sets.push("answers = ?"); binds.push(to);
      }
      if (!sets.length) return json({ error: "Nothing to change." }, 400);
      await env.DB.batch([env.DB.prepare(`UPDATE crew_canvas_items SET ${sets.join(", ")} WHERE id = ?`).bind(...binds, item.id), touch]);
      return json({ ok: true });
    }
  }
  return json({ error: "Not found" }, 404);
}

/** a reliever answers a pain, a creator a gain, on the same canvas */
async function answerable(env: Env, canvasId: string, box: BoxKey, targetId: string) {
  const want = ANSWERS[box];
  if (!want) return false;
  return !!(await env.DB.prepare("SELECT 1 FROM crew_canvas_items WHERE id = ? AND canvas_id = ? AND box = ?").bind(targetId, canvasId, want).first());
}
