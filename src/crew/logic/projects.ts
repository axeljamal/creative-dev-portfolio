// The rules of a Crew project, shared by the Worker and the tests: the six Design Thinking stages, how a project
// moves between them, what the team should have before moving on (hints, never blocks), who may see what, and
// the one hard rule: no child takes part until a safeguarding lead is named and the facilitators are checked.
// Stage names follow NN/g's six phases; the widen/narrow hint is the Double Diamond's.

export const STAGES = [
  { key: "empathise", label: "Empathise", diamond: "widen", holds: "What people say, think, do and feel, each note traced to a source." },
  { key: "define", label: "Define", diamond: "narrow", holds: "Point-of-view statements built on the evidence, and How Might We questions." },
  { key: "ideate", label: "Ideate", diamond: "widen", holds: "Ideas for a How Might We, a dot vote, and the idea chosen with a reason." },
  { key: "prototype", label: "Prototype", diamond: "narrow", holds: "Something to try: a storyboard of 5 to 15 steps and a trial run." },
  { key: "test", label: "Test", diamond: "widen→narrow", holds: "Test rounds of about five people, a feedback grid, findings and a decision on each." },
  { key: "implement", label: "Implement", diamond: "narrow", holds: "What shipped or was handed over, to whom, and the share-back to the people who took part." },
] as const;

export type StageKey = (typeof STAGES)[number]["key"];
export const STAGE_KEYS = STAGES.map((s) => s.key) as StageKey[];
export const isStage = (v: unknown): v is StageKey => STAGE_KEYS.includes(v as StageKey);

export const ROLES = ["lead", "interviewer", "note-taker", "maker", "test-lead", "member"] as const;
export type Role = (typeof ROLES)[number];
export const PARTICIPATION = ["inform", "consult", "involve", "co-design", "co-produce", "empower"] as const;
export const KINDS = ["community", "game"] as const;
export const STATUSES = ["active", "paused", "closed", "done"] as const;

/** forward exactly one stage, or back to any earlier one */
export function canMove(from: StageKey, to: StageKey): boolean {
  const a = STAGE_KEYS.indexOf(from), b = STAGE_KEYS.indexOf(to);
  if (a < 0 || b < 0 || a === b) return false;
  return b < a || b === a + 1;
}

export type HintItem = { kind: string; data: Record<string, unknown>; links: number };
export type Hint = { ok: boolean; text: string };

const QUADRANTS = [["says", "Says"], ["thinks", "Thinks"], ["does", "Does"], ["feels", "Feels"]] as const;
const DECISIONS = ["keep", "change", "drop", "investigate"];

/** what the research suggests a team has before moving on; shown as a checklist, never enforced */
export function exitHints(stage: StageKey, items: HintItem[], votesThisRound: number): Hint[] {
  const of = (kind: string) => items.filter((i) => i.kind === kind);
  switch (stage) {
    case "empathise": {
      const evidence = of("evidence");
      return [
        ...QUADRANTS.map(([key, label]) => ({
          ok: evidence.some((e) => e.data.quadrant === key),
          text: `At least one note in ${label}`,
        })),
        { ok: evidence.length > 0 && evidence.every((e) => !!e.data.source), text: "Every note says where it came from" },
      ];
    }
    case "define":
      return [
        { ok: of("pov").some((p) => p.links > 0), text: "A point of view linked to the evidence behind it" },
        {
          ok: of("hmw").some((h) => Array.isArray(h.data.checks) && h.data.checks.length === 5 && h.data.checks.every(Boolean)),
          text: "A How Might We question that passes all five checks",
        },
      ];
    case "ideate":
      return [
        { ok: votesThisRound > 0, text: "A dot vote in this round" },
        { ok: of("idea").some((i) => i.data.chosen === true && !!i.data.reason), text: "An idea chosen, with the reason" },
      ];
    case "prototype":
      return [
        {
          ok: of("prototype").some((p) => Array.isArray(p.data.steps) && p.data.steps.length >= 5 && p.data.steps.length <= 15),
          text: "A storyboard of 5 to 15 steps",
        },
        { ok: of("prototype").some((p) => p.data.trialRun === true), text: "A trial run before testing" },
      ];
    case "test": {
      const findings = of("finding");
      return [
        { ok: findings.length > 0, text: "At least one finding" },
        { ok: findings.length > 0 && findings.every((f) => DECISIONS.includes(f.data.decision as string)), text: "A decision on every finding" },
      ];
    }
    case "implement":
      return [
        { ok: of("handover").some((h) => !!h.data.link), text: "A link to what shipped or was handed over" },
        { ok: of("handover").some((h) => h.data.shareBack === true), text: "A share-back to the people who took part" },
      ];
  }
}

export type Viewer = "public" | "crew" | "project";
export const MEMBERS_ONLY_KINDS = ["evidence", "test_round", "grid_note", "finding"];

/** the public sees only the project list; the crew sees ideas and progress; resident material stays with the project team */
export function canSee(kind: string, viewer: Viewer): boolean {
  if (viewer === "public") return false;
  if (viewer === "project") return true;
  return !MEMBERS_ONLY_KINDS.includes(kind);
}

export function canAddParticipant(
  p: { is_child: boolean; parent_consent: boolean },
  project: { safeguarding_lead_id: string | null; facilitators_checked: boolean },
): string | null {
  if (!p.is_child) return null;
  if (!project.safeguarding_lead_id || !project.facilitators_checked) {
    return "Before a young person takes part, name a safeguarding lead and confirm the facilitators are checked.";
  }
  if (!p.parent_consent) return "A young person needs a parent's consent as well as their own.";
  return null;
}

/** 12 months after the project ended, or after consent while it's still running (YYYY-MM-DD) */
export function retainUntil(endedAt: string | null, consentOn: string): string {
  const from = new Date(endedAt ?? `${consentOn.slice(0, 10)}T00:00:00Z`);
  from.setUTCFullYear(from.getUTCFullYear() + 1);
  return from.toISOString().slice(0, 10);
}

const DAY = 86_400_000;
export const stalled = (lastActivity: string, now: Date) => now.getTime() - Date.parse(lastActivity) > 14 * DAY;
export const votesLeft = (used: number) => Math.max(0, 3 - used);

/** the stage each kind of note belongs to, so a team can add to any stage, not only the one the project is at */
const KIND_STAGE: Record<string, StageKey> = {
  evidence: "empathise",
  pov: "define",
  hmw: "define",
  idea: "ideate",
  prototype: "prototype",
  test_round: "test",
  grid_note: "test",
  finding: "test",
  handover: "implement",
};
export const stageOfKind = (kind: string): StageKey | null => KIND_STAGE[kind] ?? null;
