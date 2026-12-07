// Calls to /api/crew. Members are known by an httpOnly cookie the Worker sets; the team pages send the
// admin token the /admin inbox already keeps for this tab.

const TOKEN_KEY = "admin-token";
export const teamToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) ?? ""; } catch { return ""; } };
export const setTeamToken = (t) => { try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function call(path, { method = "GET", body, team = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = team && teamToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api/crew${path}`, { method, headers, credentials: "same-origin", body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Something went wrong (${res.status}).`, res.status);
  return data;
}

export const api = {
  me: () => call("/me"),
  join: (body) => call("/join", { method: "POST", body }),
  leave: () => call("/leave", { method: "POST" }),
  leavePreview: () => call("/leave"),
  updateMe: (body) => call("/me", { method: "PATCH", body }),
  mailReady: () => call("/mail"),
  setEmail: (email) => call("/me/email", { method: "POST", body: { email } }),
  signin: (email) => call("/signin", { method: "POST", body: { email } }),
  tickQuest: (key) => call(`/quests/${key}`, { method: "POST" }),
  deck: () => call("/deck"),
  post: (body) => call("/deck", { method: "POST", body: { body } }),
  report: (targetType, targetId, reason) => call("/report", { method: "POST", body: { targetType, targetId, reason } }),
  waves: () => call("/waves"),
  now: () => call("/now"),
  feedback: (waveId, body) => call(`/waves/${waveId}/feedback`, { method: "POST", body }),
  myWork: () => call("/me/work"),
  icmEnabled: (projectId) => call(`/projects/${encodeURIComponent(projectId)}/icm?check=1`),
  canvas: {
    forTeam: (teamId) => call(`/canvases?team=${encodeURIComponent(teamId)}`),
    forProject: (projectId) => call(`/canvases?project=${encodeURIComponent(projectId)}`),
    create: (body) => call("/canvases", { method: "POST", body }),
    remove: (cid) => call(`/canvases/${cid}`, { method: "DELETE" }),
    addItem: (cid, body) => call(`/canvases/${cid}/items`, { method: "POST", body }),
    updateItem: (cid, iid, body) => call(`/canvases/${cid}/items/${iid}`, { method: "PATCH", body }),
    removeItem: (cid, iid) => call(`/canvases/${cid}/items/${iid}`, { method: "DELETE" }),
  },
  // Messages (worker/crew-messages.ts): kind is "team" or "dm", id a team or a member
  messages: {
    inbox: () => call("/messages"),
    thread: (kind, id, after) => call(`/messages/${kind}/${encodeURIComponent(id)}${after ? `?after=${encodeURIComponent(after)}` : ""}`),
    send: (kind, id, body) => call(`/messages/${kind}/${encodeURIComponent(id)}`, { method: "POST", body: { body } }),
    remove: (kind, id, mid) => call(`/messages/${kind}/${encodeURIComponent(id)}/${mid}`, { method: "DELETE" }),
    block: (memberId) => call("/blocks", { method: "POST", body: { memberId } }),
    unblock: (memberId) => call(`/blocks/${encodeURIComponent(memberId)}`, { method: "DELETE" }),
  },
  teams: {
    list: () => call("/teams"),
    create: (body) => call("/teams", { method: "POST", body }),
    get: (id) => call(`/teams/${id}`),
    post: (id, body) => call(`/teams/${id}/posts`, { method: "POST", body: { body } }),
    invite: (id, email) => call(`/teams/${id}/invites`, { method: "POST", body: { email } }),
    removeMember: (id, mid) => call(`/teams/${id}/members/${mid}`, { method: "DELETE" }),
    addIdea: (id, body) => call(`/teams/${id}/ideas`, { method: "POST", body }),
    saveIdea: (id, iid, body) => call(`/teams/${id}/ideas/${iid}`, { method: "PATCH", body }),
    deleteIdea: (id, iid) => call(`/teams/${id}/ideas/${iid}`, { method: "DELETE" }),
    startIdea: (id, iid) => call(`/teams/${id}/ideas/${iid}/start`, { method: "POST" }),
    take: (id, suggestionId) => call(`/teams/${id}/take`, { method: "POST", body: { suggestionId } }),
  },
  projects: {
    list: () => call("/projects"),
    get: (id) => call(`/projects/${id}`),
    create: (body) => call("/projects", { method: "POST", body }),
    update: (id, body) => call(`/projects/${id}`, { method: "PATCH", body }),
    request: (id, role, note) => call(`/projects/${id}/requests`, { method: "POST", body: { role, note } }),
    decide: (id, rid, decision, role) => call(`/projects/${id}/requests/${rid}`, { method: "POST", body: { decision, role } }),
    setRole: (id, mid, role) => call(`/projects/${id}/members/${mid}`, { method: "POST", body: { role } }),
    removeMember: (id, mid) => call(`/projects/${id}/members/${mid}`, { method: "DELETE" }),
    handLead: (id, memberId) => call(`/projects/${id}/lead`, { method: "POST", body: { memberId } }),
    move: (id, body) => call(`/projects/${id}/moves`, { method: "POST", body }),
    addItem: (id, body) => call(`/projects/${id}/items`, { method: "POST", body }),
    updateItem: (id, iid, body) => call(`/projects/${id}/items/${iid}`, { method: "PATCH", body }),
    vote: (id, itemId, dots) => call(`/projects/${id}/votes`, { method: "POST", body: { itemId, dots } }),
    nextRound: (id) => call(`/projects/${id}/votes/next-round`, { method: "POST" }),
    addParticipant: (id, body) => call(`/projects/${id}/participants`, { method: "POST", body }),
    withdraw: (id, pid) => call(`/projects/${id}/participants/${pid}/withdraw`, { method: "POST" }),
    deleteParticipant: (id, pid) => call(`/projects/${id}/participants/${pid}`, { method: "DELETE" }),
    playback: (id, body) => call(`/projects/${id}/playbacks`, { method: "POST", body }),
    wave: (id) => call(`/projects/${id}/wave`),
  },
  team: {
    health: (demo) => call(`/team/health${demo ? "?demo=1" : ""}`, { team: true }),
    waves: (demo) => call(`/team/waves${demo ? "?demo=1" : ""}`, { team: true }),
    openWave: (body) => call("/team/waves", { method: "POST", body, team: true }),
    wave: (id) => call(`/team/waves/${id}`, { team: true }),
    retag: (id) => call(`/team/waves/${id}/retag`, { method: "POST", team: true }),
    reports: (demo) => call(`/team/reports${demo ? "?demo=1" : ""}`, { team: true }),
    decide: (id, action) => call(`/team/reports/${id}`, { method: "POST", body: { action }, team: true }),
  },
};

/** "3 days ago", "just now": short and kind to read */
export function ago(iso) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 90) return "just now";
  const m = s / 60, h = m / 60, d = h / 24;
  if (m < 60) return `${Math.round(m)} min ago`;
  if (h < 24) return `${Math.round(h)} h ago`;
  if (d < 30) return `${Math.round(d)} day${Math.round(d) === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export const pct = (v) => (v === null || v === undefined ? "–" : `${Math.round(v * 100)}%`);
