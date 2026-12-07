// Checks on what members send, shared by the Worker and the tests. Each returns clean values or an error to show.
import { isStage, KINDS, PARTICIPATION, ROLES, type Role, type StageKey } from "./projects";

export const HANGOUTS = ["discord", "reddit", "tiktok", "youtube", "twitch", "other"] as const;
export type Hangout = (typeof HANGOUTS)[number];

export const LIMITS = { name: 40, email: 320, plays: 200, build: 200, post: 500, feedback: 1000, note: 300, skills: 200, wants: 200 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
const longText = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\n{3,}/g, "\n\n") : "");

export type Join = {
  displayName: string; email: string | null; plays: string; hangouts: Hangout[]; wouldBuild: string;
  isPlayer: boolean; isMaker: boolean; skills: string; wants: string;
};

export function checkJoin(body: Record<string, unknown> | null): Result<Join> {
  if (!body) return { ok: false, error: "Something went wrong. Please try again." };
  if (body.adult !== true) return { ok: false, error: "The crew is for people aged 18 and over for now." };
  // players and makers share the crew; someone who doesn't say plays the game, as before makers existed
  const isPlayer = body.player === undefined ? true : body.player === true;
  const isMaker = body.maker === true;
  if (!isPlayer && !isMaker) return { ok: false, error: "Pick at least one: play the game, or make projects." };
  const displayName = text(body.displayName);
  if (displayName.length < 2 || displayName.length > LIMITS.name) {
    return { ok: false, error: `Pick a crew name of 2 to ${LIMITS.name} characters.` };
  }
  const rawEmail = text(body.email);
  if (rawEmail && (!EMAIL_RE.test(rawEmail) || rawEmail.length > LIMITS.email)) {
    return { ok: false, error: "That email address doesn't look right. You can leave it empty." };
  }
  const plays = text(body.plays).slice(0, LIMITS.plays);
  const wouldBuild = text(body.wouldBuild).slice(0, LIMITS.build);
  const hangouts = Array.isArray(body.hangouts)
    ? [...new Set(body.hangouts.filter((h): h is Hangout => HANGOUTS.includes(h as Hangout)))]
    : [];
  const skills = text(body.skills).slice(0, LIMITS.skills);
  const wants = text(body.wants).slice(0, LIMITS.wants);
  return {
    ok: true,
    value: { displayName, email: rawEmail ? rawEmail.toLowerCase() : null, plays, hangouts, wouldBuild, isPlayer, isMaker, skills, wants },
  };
}

export function checkPost(body: Record<string, unknown> | null): Result<string> {
  const post = longText(body?.body);
  if (!post) return { ok: false, error: "Write something first." };
  if (post.length > LIMITS.post) return { ok: false, error: `Keep it under ${LIMITS.post} characters.` };
  return { ok: true, value: post };
}

export type Feedback = { score: number; liked: string; blocked: string };

export function checkFeedback(body: Record<string, unknown> | null): Result<Feedback> {
  const score = Number(body?.score);
  if (!Number.isInteger(score) || score < 1 || score > 5) return { ok: false, error: "Pick a score from 1 to 5." };
  const liked = longText(body?.liked), blocked = longText(body?.blocked);
  if (!liked && !blocked) return { ok: false, error: "Tell us at least one thing: what felt good, or what got in the way." };
  if (liked.length > LIMITS.feedback || blocked.length > LIMITS.feedback) {
    return { ok: false, error: `Keep each answer under ${LIMITS.feedback} characters.` };
  }
  return { ok: true, value: { score, liked, blocked } };
}

export const REASONS = ["unkind", "spam", "unsafe", "other"] as const;
export type Reason = (typeof REASONS)[number];

export const REPORT_TARGETS = ["post", "feedback", "item", "playback", "chat", "dm"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export function checkReport(body: Record<string, unknown> | null): Result<{ targetType: ReportTarget; targetId: string; reason: Reason; note: string }> {
  const targetType = body?.targetType as ReportTarget;
  const targetId = text(body?.targetId);
  const reason = body?.reason;
  if (!REPORT_TARGETS.includes(targetType) || !/^[\w-]{1,64}$/.test(targetId)) {
    return { ok: false, error: "That can't be reported." };
  }
  if (!REASONS.includes(reason as Reason)) return { ok: false, error: "Pick a reason." };
  return { ok: true, value: { targetType, targetId, reason: reason as Reason, note: text(body?.note).slice(0, LIMITS.note) } };
}

// ---------- projects ----------


export const PROJECT_LIMITS = { title: 80, hill: 280, challenge: 600, area: 60, reason: 280, playback: 600, joinNote: 280, item: 600, host: 80, url: 300 };
const URL_RE = /^(https?:\/\/\S+|\/\S*)$/;
const okUrl = (v: string) => !v || (v.length <= PROJECT_LIMITS.url && URL_RE.test(v));
const tooLong = (label: string, max: number) => ({ ok: false as const, error: `Keep the ${label} under ${max} characters.` });

export type ProjectInput = {
  title: string; hill: string; challenge: string; area: string; kind: (typeof KINDS)[number];
  participation: (typeof PARTICIPATION)[number]; hostName: string; hostUrl: string;
};

export function checkProject(body: Record<string, unknown> | null): Result<ProjectInput> {
  const title = text(body?.title), hill = longText(body?.hill), challenge = longText(body?.challenge);
  const area = text(body?.area) || "Brighton & Hove";
  const hostName = text(body?.hostName), hostUrl = text(body?.hostUrl);
  const kind = (body?.kind ?? "community") as ProjectInput["kind"];
  const participation = (body?.participation ?? "consult") as ProjectInput["participation"];
  if (title.length < 3) return { ok: false, error: "Give the project a title." };
  if (title.length > PROJECT_LIMITS.title) return tooLong("title", PROJECT_LIMITS.title);
  if (hill.length > PROJECT_LIMITS.hill) return tooLong("goal", PROJECT_LIMITS.hill);
  if (challenge.length > PROJECT_LIMITS.challenge) return tooLong("challenge", PROJECT_LIMITS.challenge);
  if (area.length > PROJECT_LIMITS.area) return tooLong("area", PROJECT_LIMITS.area);
  if (hostName.length > PROJECT_LIMITS.host) return tooLong("host's name", PROJECT_LIMITS.host);
  if (!okUrl(hostUrl)) return { ok: false, error: "The host's link should start with https://." };
  if (!KINDS.includes(kind)) return { ok: false, error: "Pick community or game." };
  if (!PARTICIPATION.includes(participation)) return { ok: false, error: "Pick how much say people have." };
  return { ok: true, value: { title, hill, challenge, area, kind, participation, hostName, hostUrl } };
}

export type MoveInput = { to: StageKey; kind: "stage"; reason: string } | { kind: "pause" | "close" | "reopen" | "done"; reason: string };

export function checkMove(body: Record<string, unknown> | null): Result<MoveInput> {
  const reason = longText(body?.reason);
  if (!reason) return { ok: false, error: "Say why: the reason is part of the project's story." };
  if (reason.length > PROJECT_LIMITS.reason) return tooLong("reason", PROJECT_LIMITS.reason);
  const kind = body?.kind ?? "stage";
  if (kind === "stage") {
    if (!isStage(body?.to)) return { ok: false, error: "Pick a stage." };
    return { ok: true, value: { kind: "stage", to: body.to, reason } };
  }
  if (kind === "pause" || kind === "close" || kind === "reopen" || kind === "done") return { ok: true, value: { kind, reason } };
  return { ok: false, error: "That isn't a move." };
}

const JOINABLE = ROLES.filter((r) => r !== "lead");

export function checkJoinRequest(body: Record<string, unknown> | null): Result<{ role: Exclude<Role, "lead">; note: string }> {
  const role = (body?.role ?? "member") as Exclude<Role, "lead">;
  if (!JOINABLE.includes(role)) return { ok: false, error: "Pick a role." };
  const note = longText(body?.note);
  if (note.length > PROJECT_LIMITS.joinNote) return tooLong("note", PROJECT_LIMITS.joinNote);
  return { ok: true, value: { role, note } };
}

export const ITEM_KINDS = ["evidence", "pov", "hmw", "idea", "prototype", "test_round", "grid_note", "finding", "handover"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
const oneOf = (v: unknown, list: readonly string[]) => typeof v === "string" && list.includes(v);
const strList = (v: unknown) => (Array.isArray(v) ? v.map(longText).filter(Boolean) : null);

/** checks an item's text and its kind-specific fields; returns clean data (only the known fields) */
export function checkItem(kind: string, body: Record<string, unknown> | null): Result<{ kind: ItemKind; body: string; data: Record<string, unknown> }> {
  if (!ITEM_KINDS.includes(kind as ItemKind)) return { ok: false, error: "That can't be added here." };
  const k = kind as ItemKind;
  const text1 = longText(body?.body);
  if (text1.length > PROJECT_LIMITS.item) return tooLong("text", PROJECT_LIMITS.item);
  const d = (body?.data && typeof body.data === "object" ? body.data : {}) as Record<string, unknown>;
  // a POV builds its text from its three parts; everything else needs words of its own
  if (k !== "pov" && !text1) return { ok: false, error: "Write something first." };
  const out = (data: Record<string, unknown>) => ({ ok: true as const, value: { kind: k, body: text1, data } });

  switch (k) {
    case "evidence": {
      if (!oneOf(d.quadrant, ["says", "thinks", "does", "feels"])) return { ok: false, error: "Pick Says, Thinks, Does or Feels." };
      if (!oneOf(d.source, ["interview", "observation", "playtest", "survey", "desk"])) return { ok: false, error: "Say where this came from." };
      const url = text(d.url);
      if (!okUrl(url)) return { ok: false, error: "The source link should start with https://." };
      return out({ quadrant: d.quadrant, source: d.source, url });
    }
    case "pov": {
      const user = text(d.user), need = text(d.need), insight = text(d.insight);
      if (!user || !need || !insight) return { ok: false, error: "Fill in who, what they need, and why." };
      if (`${user}${need}${insight}`.length > PROJECT_LIMITS.item) return tooLong("point of view", PROJECT_LIMITS.item);
      return { ok: true, value: { kind: k, body: `${user} needs ${need} because ${insight}`, data: { user, need, insight } } };
    }
    case "hmw": {
      if (!Array.isArray(d.checks) || d.checks.length !== 5) return { ok: false, error: "Go through the five checks." };
      return out({ checks: d.checks.map((c) => c === true) });
    }
    case "idea": {
      const reason = longText(d.reason);
      if (reason.length > PROJECT_LIMITS.reason) return tooLong("reason", PROJECT_LIMITS.reason);
      return out(d.chosen === true ? { chosen: true, reason } : {});
    }
    case "prototype": {
      const steps = strList(d.steps);
      if (!steps || steps.length < 5 || steps.length > 15) return { ok: false, error: "A storyboard has 5 to 15 steps." };
      if (!oneOf(d.fidelity, ["paper", "clickable", "working", "wizard"])) return { ok: false, error: "Pick how finished it is." };
      const link = text(d.link), question = longText(d.question);
      if (!okUrl(link)) return { ok: false, error: "The link should start with https:// or /." };
      if (!question) return { ok: false, error: "Say what this prototype should answer." };
      return out({ steps, fidelity: d.fidelity, link, question, trialRun: d.trialRun === true });
    }
    case "test_round": {
      const participants = Number(d.participants);
      const questions = strList(d.questions);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text(d.date))) return { ok: false, error: "Pick the date of the round." };
      if (!Number.isInteger(participants) || participants < 1 || participants > 50) return { ok: false, error: "How many people took part (1 to 50)?" };
      if (!questions || questions.length < 1 || questions.length > 10) return { ok: false, error: "Add 1 to 10 questions the round answers." };
      return out({ date: text(d.date), participants, questions });
    }
    case "grid_note": {
      if (!oneOf(d.cell, ["likes", "criticisms", "questions", "ideas"])) return { ok: false, error: "Pick a box in the grid." };
      const answers = Array.isArray(d.answers) ? d.answers.map((a) => a === true) : [];
      return out({ cell: d.cell, answers });
    }
    case "finding": {
      if (d.decision !== undefined && !oneOf(d.decision, ["keep", "change", "drop", "investigate"])) return { ok: false, error: "Pick keep, change, drop or investigate." };
      return out(d.decision ? { decision: d.decision } : {});
    }
    case "handover": {
      const to = text(d.to), link = text(d.link), note = longText(d.shareBackNote);
      if (!to) return { ok: false, error: "Say who it was handed to." };
      if (!okUrl(link)) return { ok: false, error: "The link should start with https:// or /." };
      if (note.length > PROJECT_LIMITS.item) return tooLong("share-back note", PROJECT_LIMITS.item);
      return out({ to, date: text(d.date), link, shareBack: d.shareBack === true, shareBackNote: note });
    }
  }
}

export function checkPlayback(body: Record<string, unknown> | null): Result<{ learned: string; decided: string; next: string; roleWanted: Exclude<Role, "lead"> | null }> {
  const learned = longText(body?.learned), decided = longText(body?.decided), next = longText(body?.next);
  if (!learned && !decided && !next) return { ok: false, error: "Share at least one thing: learned, decided or next." };
  if (learned.length + decided.length + next.length > PROJECT_LIMITS.playback) return tooLong("playback", PROJECT_LIMITS.playback);
  const role = body?.roleWanted;
  if (role && !JOINABLE.includes(role as Exclude<Role, "lead">)) return { ok: false, error: "Pick a role, or none." };
  return { ok: true, value: { learned, decided, next, roleWanted: (role as Exclude<Role, "lead">) || null } };
}

export function checkParticipant(body: Record<string, unknown> | null): Result<{ code: string; isChild: boolean; consentHow: "written" | "spoken"; consentOn: string; parentConsent: boolean }> {
  const code = text(body?.code).toUpperCase();
  if (!/^[A-Z0-9-]{1,12}$/.test(code)) return { ok: false, error: "Use a short code like P-07, never a name." };
  if (!oneOf(body?.consentHow, ["written", "spoken"])) return { ok: false, error: "Say how they gave consent." };
  const consentOn = text(body?.consentOn);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(consentOn)) return { ok: false, error: "Pick the date they gave consent." };
  return { ok: true, value: { code, isChild: body?.isChild === true, consentHow: body?.consentHow as "written" | "spoken", consentOn, parentConsent: body?.parentConsent === true } };
}

export function checkMaker(body: Record<string, unknown> | null): Result<{ isPlayer?: boolean; isMaker?: boolean; skills?: string; wants?: string }> {
  const out: { isPlayer?: boolean; isMaker?: boolean; skills?: string; wants?: string } = {};
  if (body?.player !== undefined) out.isPlayer = body.player === true;
  if (body?.maker !== undefined) out.isMaker = body.maker === true;
  if (body?.skills !== undefined) {
    out.skills = text(body.skills);
    if (out.skills.length > LIMITS.skills) return tooLong("skills", LIMITS.skills);
  }
  if (body?.wants !== undefined) {
    out.wants = text(body.wants);
    if (out.wants.length > LIMITS.wants) return tooLong("answer", LIMITS.wants);
  }
  return { ok: true, value: out };
}
