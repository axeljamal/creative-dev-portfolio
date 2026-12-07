// Teams: a group of crew members with their own private deck, who run projects together. A team takes on one of the
// suggested projects, or writes its own project idea (problem, source, description, a plan per stage) and starts it.
// Shared by the Worker and the bricks.
import { STAGE_KEYS, type StageKey } from "./projects";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const TEAM_LIMITS = { name: 60, about: 300, title: 80, area: 60, problem: 600, source: 160, url: 300, description: 800, steps: 8, step: 200 };
export const INVITE_DAYS = 7;
export const MAX_INVITES_PER_DAY = 20;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
const longText = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\n{3,}/g, "\n\n") : "");
const tooLong = (what: string, max: number) => ({ ok: false as const, error: `Keep the ${what} under ${max} characters.` });

/** how a team's crew and deck are named, e.g. "brighter.ai · The Crew" */
export const teamTitle = (name: string) => `${name} · The Crew`;

export const inviteExpiry = (sentAt: Date) => new Date(sentAt.getTime() + INVITE_DAYS * 86_400_000).toISOString();

export function checkTeam(body: Record<string, unknown> | null): Result<{ name: string; about: string }> {
  const name = text(body?.name), about = longText(body?.about);
  if (name.length < 2) return { ok: false, error: "Give the team a name." };
  if (name.length > TEAM_LIMITS.name) return tooLong("name", TEAM_LIMITS.name);
  if (about.length > TEAM_LIMITS.about) return tooLong("description", TEAM_LIMITS.about);
  return { ok: true, value: { name, about } };
}

export function checkInvite(body: Record<string, unknown> | null): Result<string> {
  const email = text(body?.email).toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 320) return { ok: false, error: "That email address doesn't look right." };
  return { ok: true, value: email };
}

/** the team chat: private to the team, a few seconds behind live */
export const CHAT_LIMITS = { body: 1000, page: 100, pollMs: 4000 };

export function checkMessage(body: Record<string, unknown> | null): Result<string> {
  const value = longText(body?.body);
  if (!value) return { ok: false, error: "Write a message first." };
  if (value.length > CHAT_LIMITS.body) return tooLong("message", CHAT_LIMITS.body);
  return { ok: true, value };
}

/** what to write at each stage of a team's own idea: shown as the placeholder until the team fills it in */
export const IDEA_PROMPTS: Record<StageKey, string> = {
  empathise: "Who will you listen to, where, and how many people? What will you ask them?",
  define: "Whose point of view will you write, and what “How might we…” question could come out of it?",
  ideate: "Who comes to the ideas session, and how will you choose one idea?",
  prototype: "What is the cheapest version you could try, and who will check it first?",
  test: "Who will try it, how many, and how will you decide what to keep?",
  implement: "Who will run it after the team, and how will you tell everyone what happened?",
};

export type Plan = Partial<Record<StageKey, string[]>>;
export type IdeaInput = {
  title: string; area: string; problem: string; sourceLabel: string; sourceUrl: string; description: string; plan: Plan;
};

/** steps come in as one per line (a textarea) or as a list */
function steps(v: unknown): string[] {
  const lines = Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [];
  return lines.map(text).filter(Boolean).slice(0, TEAM_LIMITS.steps).map((s) => s.slice(0, TEAM_LIMITS.step));
}

export function checkPlan(raw: unknown): Plan {
  const plan: Plan = {};
  if (!raw || typeof raw !== "object") return plan;
  for (const k of STAGE_KEYS) {
    const s = steps((raw as Record<string, unknown>)[k]);
    if (s.length) plan[k] = s;
  }
  return plan;
}

export function checkIdea(body: Record<string, unknown> | null): Result<IdeaInput> {
  const title = text(body?.title), area = text(body?.area) || "Brighton & Hove";
  const problem = longText(body?.problem), description = longText(body?.description);
  const sourceLabel = text(body?.sourceLabel), sourceUrl = text(body?.sourceUrl);
  if (title.length < 3) return { ok: false, error: "Give the idea a title." };
  if (title.length > TEAM_LIMITS.title) return tooLong("title", TEAM_LIMITS.title);
  if (area.length > TEAM_LIMITS.area) return tooLong("area", TEAM_LIMITS.area);
  if (problem.length > TEAM_LIMITS.problem) return tooLong("problem", TEAM_LIMITS.problem);
  if (description.length > TEAM_LIMITS.description) return tooLong("description", TEAM_LIMITS.description);
  if (sourceLabel.length > TEAM_LIMITS.source) return tooLong("source", TEAM_LIMITS.source);
  if (sourceUrl && (!/^https:\/\/[^\s]+$/.test(sourceUrl) || sourceUrl.length > TEAM_LIMITS.url)) {
    return { ok: false, error: "The source link should start with https://." };
  }
  return { ok: true, value: { title, area, problem, sourceLabel, sourceUrl, description, plan: checkPlan(body?.plan) } };
}

export type IdeaRow = { title: string; problem: string; source_label: string; source_url: string; description: string; plan: Plan };
export type IdeaNeed = { key: string; label: string; done: boolean };

/** what a team's idea still needs; the first three must be written before it can start */
export function ideaStillNeeded(idea: IdeaRow): IdeaNeed[] {
  const planned = STAGE_KEYS.filter((k) => (idea.plan[k] ?? []).length).length;
  return [
    { key: "problem", label: "The problem, with a figure or what people told you", done: !!idea.problem.trim() },
    { key: "source", label: "Where that comes from: a published source, or your own count or interviews", done: !!idea.source_label.trim() },
    { key: "description", label: "What the project is, in a few sentences", done: !!idea.description.trim() },
    { key: "plan", label: `A plan step for every stage (${planned} of ${STAGE_KEYS.length} so far)`, done: planned === STAGE_KEYS.length },
  ];
}

export const canStartIdea = (idea: IdeaRow) => ideaStillNeeded(idea).slice(0, 3).every((n) => n.done);

/** a stored plan (JSON text) back to steps per stage; anything unreadable is an empty plan */
export function readPlan(raw: string | null | undefined): Plan {
  try {
    return checkPlan(JSON.parse(raw || "{}"));
  } catch {
    return {};
  }
}
