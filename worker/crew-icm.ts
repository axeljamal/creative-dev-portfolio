// GET /api/crew/projects/:id/icm: a project as an Interpretable Context Methodology workspace, downloaded as a zip
// (src/crew/logic/icm.ts). A team tool: only for projects run by a team with "icm" in crew_teams.tools (brighter.ai),
// and only for people on the project or in the team. ?check=1 answers whether the export is there, without it.
import type { Member } from "./crew";
import { icmWorkspace } from "../src/crew/logic/icm";
import { hasTool, type CanvasItem } from "../src/crew/logic/canvas";
import { readPlan } from "../src/crew/logic/teams";
import { suggestionById } from "../src/crew/logic/suggestions";
import { zip } from "../src/crew/logic/zip";

const json = (data: unknown, status = 200) => Response.json(data, { status });
const slug = (s: string) => s.toLowerCase().replace(/\./g, "-").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 50) || "project";

type Row = {
  id: string; title: string; area: string; stage: string; challenge: string; description: string; plan: string;
  suggestion_id: string | null; team_id: string | null; team_name: string | null; team_about: string | null; tools: string | null;
};

export async function handleIcm(request: Request, env: Env, path: string, method: string, me: Member): Promise<Response | null> {
  const m = path.match(/^\/projects\/([\w-]+)\/icm$/);
  if (!m || method !== "GET") return null;
  const check = new URL(request.url).searchParams.has("check");
  const p = await env.DB.prepare(
    `SELECT p.id, p.title, p.area, p.stage, p.challenge, p.description, p.plan, p.suggestion_id, p.team_id,
       t.name AS team_name, t.about AS team_about, t.tools
     FROM crew_projects p LEFT JOIN crew_teams t ON t.id = p.team_id WHERE p.id = ? AND p.is_demo = ?`,
  ).bind(m[1], me.is_demo).first<Row>();
  const allowed = !!p?.team_id && hasTool(p.tools, "icm") && !!(await env.DB.prepare(
    `SELECT 1 FROM crew_project_members WHERE project_id = ? AND member_id = ?
     UNION SELECT 1 FROM crew_team_members WHERE team_id = ? AND member_id = ?`,
  ).bind(p.id, me.id, p.team_id, me.id).first());
  if (check) return json({ enabled: allowed });
  if (!allowed || !p) return json({ error: "Not found" }, 404);

  const [notes, canvases] = await Promise.all([
    env.DB.prepare("SELECT stage, kind, body, data FROM crew_items WHERE project_id = ? AND hidden_at IS NULL ORDER BY created_at")
      .bind(p.id).all<{ stage: string; kind: string; body: string; data: string }>(),
    env.DB.prepare("SELECT id, segment FROM crew_canvases WHERE project_id = ? ORDER BY created_at").bind(p.id).all<{ id: string; segment: string }>(),
  ]);
  const items = canvases.results.length
    ? (await env.DB.prepare(
        `SELECT id, canvas_id, box, body, top, answers FROM crew_canvas_items WHERE canvas_id IN (${canvases.results.map(() => "?").join(",")}) ORDER BY created_at`,
      ).bind(...canvases.results.map((c) => c.id)).all<CanvasItem & { canvas_id: string }>()).results
    : [];
  const parse = (raw: string) => { try { return JSON.parse(raw || "{}"); } catch { return {}; } };

  const files = icmWorkspace({
    team: p.team_name ?? "", teamAbout: p.team_about ?? "",
    project: { id: p.id, title: p.title, area: p.area, stage: p.stage, challenge: p.challenge, description: p.description ?? "", plan: readPlan(p.plan) },
    suggestion: suggestionById(p.suggestion_id) ?? null,
    notes: notes.results.map((n) => ({ stage: n.stage, kind: n.kind, body: n.body, data: parse(n.data) })),
    canvases: canvases.results.map((c) => ({ segment: c.segment, items: items.filter((i) => i.canvas_id === c.id) })),
    exportedAt: new Date().toISOString(),
  });
  const name = `${slug(p.team_name ?? "team")}-${slug(p.title)}-icm`;
  return new Response(zip(files.map((f) => ({ path: `${name}/${f.path}`, content: f.content }))), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
