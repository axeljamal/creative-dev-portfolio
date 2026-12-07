// /api/crew/messages* and /api/crew/blocks*: Messages, laid out like Gasphere's (src/crew/logic/messages.ts, migration 0012).
//   GET    /messages                          the inbox: team chats + one-to-one conversations, newest first, unread counts,
//                                             and the people you can start a conversation with
//   GET    /messages/team/:teamId[?after=]    a team's chat (team members, teams with the "chat" tool); marks it read
//   GET    /messages/dm/:memberId[?after=]    a one-to-one conversation; marks it read
//   POST   /messages/team/:teamId | /messages/dm/:memberId   {body}
//   DELETE /messages/team/:teamId/:mid | /messages/dm/:memberId/:mid   your own; a team lead any in their team
//   POST   /blocks {memberId}, DELETE /blocks/:memberId
// One-to-one messages are only between people who work together: they share a team or a project, and neither has
// blocked the other. Someone who is blocked isn't told; their messages just can't be sent.
import type { Member } from "./crew";
import { hasTool } from "../src/crew/logic/canvas";
import { CHAT_LIMITS, checkMessage } from "../src/crew/logic/teams";
import { chatKey, inboxOrder, pairKey } from "../src/crew/logic/messages";

const json = (data: unknown, status = 200) => Response.json(data, { status });
const now = () => new Date().toISOString();
const body = (request: Request) => request.json<Record<string, unknown>>().catch(() => null);

type Row = { id: string; body: string; created_at: string; member_id: string; name: string };
const out = (r: Row, meId: string) => ({ id: r.id, body: r.body, created_at: r.created_at, name: r.name, member: r.member_id, mine: r.member_id === meId });

/** members who share a team or a project with me (not me, not removed) */
const WORK_TOGETHER = `
  SELECT o.id, o.display_name AS name FROM crew_members o
  WHERE o.id <> ?1 AND o.removed_at IS NULL AND o.is_demo = ?2 AND (
    EXISTS (SELECT 1 FROM crew_team_members a JOIN crew_team_members b ON b.team_id = a.team_id WHERE a.member_id = ?1 AND b.member_id = o.id)
    OR EXISTS (SELECT 1 FROM crew_project_members a JOIN crew_project_members b ON b.project_id = a.project_id WHERE a.member_id = ?1 AND b.member_id = o.id))`;

export async function handleMessages(request: Request, env: Env, path: string, method: string, me: Member): Promise<Response | null> {
  if (path === "/blocks" && method === "POST") {
    const id = String((await body(request))?.memberId ?? "");
    if (!/^[\w-]{1,64}$/.test(id) || id === me.id) return json({ error: "Pick someone to block." }, 400);
    const exists = await env.DB.prepare("SELECT 1 FROM crew_members WHERE id = ?").bind(id).first();
    if (!exists) return json({ error: "That member isn't here." }, 404);
    await env.DB.prepare("INSERT OR IGNORE INTO crew_blocks (blocker_id, blocked_id) VALUES (?, ?)").bind(me.id, id).run();
    return json({ ok: true }, 201);
  }
  const unblock = path.match(/^\/blocks\/([\w-]+)$/)?.[1];
  if (unblock && method === "DELETE") {
    await env.DB.prepare("DELETE FROM crew_blocks WHERE blocker_id = ? AND blocked_id = ?").bind(me.id, unblock).run();
    return json({ ok: true });
  }

  if (path === "/messages" && method === "GET") return json(await inbox(env, me));

  const m = path.match(/^\/messages\/(team|dm)\/([\w-]+)(?:\/([\w-]+))?$/);
  if (!m) return null;
  const [, kind, id, mid] = m;
  const thread = kind === "team" ? await teamThread(env, id, me) : await dmThread(env, id, me);
  if (!thread) return json({ error: "That conversation isn't here." }, 404);

  if (!mid && method === "GET") {
    const after = new URL(request.url).searchParams.get("after");
    const messages = await thread.read(after);
    await env.DB.prepare(
      "INSERT INTO crew_chat_reads (member_id, chat_key, seen_at) VALUES (?, ?, ?) ON CONFLICT (member_id, chat_key) DO UPDATE SET seen_at = excluded.seen_at",
    ).bind(me.id, chatKey(kind as "team" | "dm", id), now()).run();
    return json({ key: chatKey(kind as "team" | "dm", id), kind, id, title: thread.title, group: kind === "team", canSend: thread.canSend, blocked: thread.blocked, messages: messages.map((r) => out(r, me.id)) });
  }

  if (!mid && method === "POST") {
    if (kind === "dm" && id === me.id) return json({ error: "That's you." }, 400);
    if (!thread.canSend) return json({ error: thread.blocked ? `You blocked ${thread.title}. Unblock them to send a message.` : `You can't message ${thread.title} right now.` }, 403);
    const checked = checkMessage(await body(request));
    if (!checked.ok) return json({ error: checked.error }, 400);
    const row: Row = { id: crypto.randomUUID(), body: checked.value, created_at: now(), member_id: me.id, name: me.display_name };
    await (kind === "team"
      ? env.DB.prepare("INSERT INTO crew_team_messages (id, team_id, member_id, body, created_at) VALUES (?, ?, ?, ?, ?)").bind(row.id, id, me.id, row.body, row.created_at)
      : env.DB.prepare("INSERT INTO crew_direct_messages (id, pair, member_id, to_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(row.id, pairKey(me.id, id), me.id, id, row.body, row.created_at)
    ).run();
    return json({ message: out(row, me.id) }, 201);
  }

  if (mid && method === "DELETE") {
    const table = kind === "team" ? "crew_team_messages" : "crew_direct_messages";
    const where = kind === "team" ? "team_id = ?" : "pair = ?";
    const msg = await env.DB.prepare(`SELECT member_id FROM ${table} WHERE id = ? AND ${where}`).bind(mid, kind === "team" ? id : pairKey(me.id, id)).first<{ member_id: string }>();
    if (!msg) return json({ error: "That message isn't here." }, 404);
    if (msg.member_id !== me.id && !thread.lead) return json({ error: "You can delete your own messages." }, 403);
    await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(mid).run();
    return json({ ok: true });
  }
  return null;
}

type Thread = { title: string; canSend: boolean; blocked: boolean; lead: boolean; read: (after: string | null) => Promise<Row[]> };

/** newest page, oldest first; or everything after a time, for a page that's open */
async function page(env: Env, sql: string, binds: unknown[], after: string | null): Promise<Row[]> {
  if (after) return (await env.DB.prepare(`${sql} AND c.created_at > ? ORDER BY c.created_at LIMIT ?`).bind(...binds, after, CHAT_LIMITS.page).all<Row>()).results;
  const { results } = await env.DB.prepare(`${sql} ORDER BY c.created_at DESC LIMIT ?`).bind(...binds, CHAT_LIMITS.page).all<Row>();
  return results.reverse();
}

async function teamThread(env: Env, teamId: string, me: Member): Promise<Thread | null> {
  const t = await env.DB.prepare(
    "SELECT t.name, t.tools, tm.role FROM crew_teams t JOIN crew_team_members tm ON tm.team_id = t.id AND tm.member_id = ? WHERE t.id = ?",
  ).bind(me.id, teamId).first<{ name: string; tools: string; role: string }>();
  if (!t || !hasTool(t.tools, "chat")) return null;
  return {
    title: t.name, canSend: true, blocked: false, lead: t.role === "lead",
    // messages from people I've blocked are hidden from me, as in Gasphere
    read: (after) => page(env,
      `SELECT c.id, c.body, c.created_at, c.member_id, m.display_name AS name FROM crew_team_messages c JOIN crew_members m ON m.id = c.member_id
       WHERE c.team_id = ? AND c.hidden_at IS NULL AND c.member_id NOT IN (SELECT blocked_id FROM crew_blocks WHERE blocker_id = ?)`,
      [teamId, me.id], after),
  };
}

async function dmThread(env: Env, otherId: string, me: Member): Promise<Thread | null> {
  const other = await env.DB.prepare("SELECT id, display_name, removed_at FROM crew_members WHERE id = ? AND is_demo = ?")
    .bind(otherId, me.is_demo).first<{ id: string; display_name: string; removed_at: string | null }>();
  if (!other) return null;
  const pair = pairKey(me.id, otherId);
  const [works, history, blocks] = await Promise.all([
    env.DB.prepare(`SELECT 1 FROM (${WORK_TOGETHER}) WHERE id = ?3`).bind(me.id, me.is_demo, otherId).first(),
    env.DB.prepare("SELECT 1 FROM crew_direct_messages WHERE pair = ? LIMIT 1").bind(pair).first(),
    env.DB.prepare("SELECT blocker_id FROM crew_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)")
      .bind(me.id, otherId, otherId, me.id).all<{ blocker_id: string }>(),
  ]);
  if (!works && !history && otherId !== me.id) return null;
  const iBlocked = blocks.results.some((b) => b.blocker_id === me.id);
  return {
    title: other.display_name, blocked: iBlocked, lead: false,
    canSend: !!works && !other.removed_at && blocks.results.length === 0,
    read: (after) => page(env,
      `SELECT c.id, c.body, c.created_at, c.member_id, m.display_name AS name FROM crew_direct_messages c JOIN crew_members m ON m.id = c.member_id
       WHERE c.pair = ? AND c.hidden_at IS NULL`,
      [pair], after),
  };
}

async function inbox(env: Env, me: Member) {
  const seen = `COALESCE((SELECT seen_at FROM crew_chat_reads r WHERE r.member_id = ?1 AND r.chat_key = `;
  const [teams, dms, people] = await Promise.all([
    env.DB.prepare(
      `SELECT t.id, t.name, t.tools, t.theme,
         (SELECT json_object('body', c.body, 'created_at', c.created_at, 'name', m.display_name, 'mine', c.member_id = ?1)
            FROM crew_team_messages c JOIN crew_members m ON m.id = c.member_id
            WHERE c.team_id = t.id AND c.hidden_at IS NULL AND c.member_id NOT IN (SELECT blocked_id FROM crew_blocks WHERE blocker_id = ?1)
            ORDER BY c.created_at DESC LIMIT 1) AS last,
         (SELECT COUNT(*) FROM crew_team_messages c WHERE c.team_id = t.id AND c.hidden_at IS NULL AND c.member_id <> ?1
            AND c.member_id NOT IN (SELECT blocked_id FROM crew_blocks WHERE blocker_id = ?1)
            AND c.created_at > ${seen}'team:' || t.id), '')) AS unread
       FROM crew_teams t JOIN crew_team_members tm ON tm.team_id = t.id AND tm.member_id = ?1`,
    ).bind(me.id).all<{ id: string; name: string; tools: string; theme: string; last: string | null; unread: number }>(),
    env.DB.prepare(
      `WITH mine AS (
         SELECT CASE WHEN c.member_id = ?1 THEN c.to_id ELSE c.member_id END AS other, c.body, c.created_at, c.member_id
         FROM crew_direct_messages c WHERE (c.member_id = ?1 OR c.to_id = ?1) AND c.hidden_at IS NULL)
       SELECT x.other, m.display_name AS name, x.body, x.created_at, x.member_id, x.unread FROM (
         SELECT other, body, created_at, member_id,
           ROW_NUMBER() OVER (PARTITION BY other ORDER BY created_at DESC) AS n,
           SUM(CASE WHEN member_id <> ?1 AND created_at > ${seen}'dm:' || other), '') THEN 1 ELSE 0 END) OVER (PARTITION BY other) AS unread
         FROM mine) x JOIN crew_members m ON m.id = x.other WHERE x.n = 1`,
    ).bind(me.id).all<{ other: string; name: string; body: string; created_at: string; member_id: string; unread: number }>(),
    env.DB.prepare(`SELECT w.id, w.name FROM (${WORK_TOGETHER}) w WHERE w.id NOT IN (SELECT blocked_id FROM crew_blocks WHERE blocker_id = ?1) ORDER BY w.name COLLATE NOCASE`)
      .bind(me.id, me.is_demo).all<{ id: string; name: string }>(),
  ]);
  const mark = (theme: string) => { try { return (JSON.parse(theme || "{}") as { mark?: string }).mark ?? null; } catch { return null; } };
  const chats = inboxOrder([
    ...teams.results.filter((t) => hasTool(t.tools, "chat")).map((t) => {
      const last = t.last ? (JSON.parse(t.last) as { body: string; created_at: string; name: string; mine: number }) : null;
      return { key: chatKey("team", t.id), kind: "team", id: t.id, title: t.name, mark: mark(t.theme), group: true, unread: t.unread,
        last: last && { body: last.body, created_at: last.created_at, name: last.name, mine: !!last.mine } };
    }),
    ...dms.results.map((d) => ({
      key: chatKey("dm", d.other), kind: "dm", id: d.other, title: d.name, mark: null, group: false, unread: d.unread,
      last: { body: d.body, created_at: d.created_at, name: d.name, mine: d.member_id === me.id },
    })),
  ]);
  return { chats, people: people.results, unread: chats.reduce((n, c) => n + c.unread, 0) };
}
