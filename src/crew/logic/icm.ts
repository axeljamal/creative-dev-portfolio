// A project as an Interpretable Context Methodology (ICM) workspace: a team tool on top of the default stages, switched
// on per team ("icm" in crew_teams.tools; brighter.ai). ICM (Van Clief & McDermott, 2026, arXiv:2603.16021) runs AI work
// from folders instead of a framework: CLAUDE.md (where am I), CONTEXT.md (where do I go), one numbered folder per stage
// with its own CONTEXT.md contract (inputs, process, outputs), reference files that stay fixed, and output/ folders the
// team reviews before the next stage runs. Everything here comes from the project's own data; anything missing is a
// "[To write: …]" placeholder saying what it's for. No names: notes go in without their authors.
import { STAGES, type StageKey } from "./projects";
import { BOXES, CANVAS_GUIDE, type CanvasItem } from "./canvas";

export type IcmInput = {
  team: string;
  teamAbout?: string;
  project: { id: string; title: string; area: string; stage: string; challenge: string; description: string; plan: Partial<Record<StageKey, string[]>> };
  suggestion: {
    whoFor: string; partners: string[]; plan: Record<StageKey, string[]>;
    have: { fact: string; source: { label: string; url: string } }[];
    needed: { what: string; how: string; where?: { label: string; url: string } }[];
  } | null;
  notes: { stage: string; kind: string; body: string; data?: Record<string, unknown> }[];
  canvases: { segment: string; items: CanvasItem[] }[];
  exportedAt: string;
};
type File = { path: string; content: string };

export const ICM_SOURCE = { label: "Van Clief & McDermott, “Interpretable Context Methodology: Folder Structure as Agent Architecture”, 2026", url: "https://arxiv.org/abs/2603.16021" };

const KIND_LABELS: Record<string, string> = {
  evidence: "Evidence", pov: "Point of view", hmw: "How might we", idea: "Idea", prototype: "Prototype",
  test_round: "Test round", grid_note: "Feedback grid note", finding: "Finding", handover: "Handover",
};
/** what each stage writes to its output/ folder */
const OUTPUTS: Record<StageKey, { artifact: string; file: string; format: string }> = {
  empathise: { artifact: "Empathy notes", file: "empathy-notes.md", format: "Says / thinks / does / feels, each note with its source" },
  define: { artifact: "Point of view and How Might We questions", file: "point-of-view.md", format: "One point of view; 3 to 5 How Might We questions" },
  ideate: { artifact: "Ideas and the one chosen", file: "ideas.md", format: "Ideas for one How Might We; the choice and why" },
  prototype: { artifact: "Prototype plan", file: "prototype-plan.md", format: "A storyboard of 5 to 15 steps and a trial run" },
  test: { artifact: "Test findings", file: "test-findings.md", format: "Rounds of about 5 people, feedback grid, a decision per finding" },
  implement: { artifact: "Handover and share-back", file: "handover.md", format: "What shipped or was handed over, to whom; the share-back" },
};
/** stages that read the Value Proposition Canvas */
const READS_CANVAS: StageKey[] = ["empathise", "define", "ideate", "prototype"];

const folder = (i: number) => `${String(i + 1).padStart(2, "0")}-${STAGES[i].key}`;
const todo = (what: string) => `[To write: ${what}]`;

export function icmWorkspace(x: IcmInput): File[] {
  const p = x.project;
  const at = Math.max(0, STAGES.findIndex((s) => s.key === p.stage));
  const planFor = (k: StageKey) => (p.plan[k]?.length ? p.plan[k]! : x.suggestion?.plan[k] ?? []);
  const files: File[] = [];
  const add = (path: string, lines: string[]) => files.push({ path, content: lines.join("\n") + "\n" });

  // Layer 0: where am I?
  add("CLAUDE.md", [
    `# ${p.title} — ${x.team} · The Crew`,
    "",
    `An Interpretable Context Methodology (ICM) workspace for one project, exported from The Crew on ${x.exportedAt.slice(0, 10)}.`,
    `Method: ${ICM_SOURCE.label} (${ICM_SOURCE.url}).`,
    "",
    "## What is here",
    "- `CONTEXT.md`: where to go next.",
    "- `_config/`: the brief, the evidence with its sources, and how to write. Reference: fixed during a run.",
    "- `shared/value-proposition-canvas.md`: the team's canvases for this project. Reference.",
    "- `stages/01-empathise` … `stages/06-implement`: one folder per design thinking stage. Each has a `CONTEXT.md`",
    "  contract, `references/crew-notes.md` (what the team recorded at that stage) and `output/` (what the stage writes).",
    "",
    "## Rules",
    "1. One stage, one job. Work in one stage folder at a time.",
    "2. Read only what that stage's `CONTEXT.md` lists.",
    "3. Write only to that stage's `output/`.",
    "4. Every figure needs its source, from `_config/evidence.md` or the crew notes. If you don't have one, write",
    "   `[To find: what, and where it could come from]`. Never make a figure up.",
    "5. No personal data. People in the notes are codes; keep them that way.",
    "6. Stop at the end of each stage. The team reviews and edits `output/` before the next stage runs.",
    "7. Don't change `_config/` or `shared/` during a run. Changes go into The Crew, then export again.",
  ]);

  // Layer 1: where do I go?
  add("CONTEXT.md", [
    `# Where to go: ${p.title}`,
    "",
    `The project is at **${STAGES[at].label}** now. Start with \`stages/${folder(at)}/CONTEXT.md\`.`,
    "",
    "| Stage | Folder | Status |",
    "| --- | --- | --- |",
    ...STAGES.map((s, i) => `| ${s.label} | \`stages/${folder(i)}/CONTEXT.md\` | ${i < at ? "done in The Crew" : i === at ? "now" : "later"} |`),
    "",
    "Shared by every stage: `_config/brief.md`, `_config/evidence.md`, `_config/voice.md`.",
    "When a stage's output has been reviewed, record what the team keeps as notes on that stage in The Crew.",
  ]);

  // Layer 3: reference (the factory)
  add("_config/brief.md", [
    `# Brief: ${p.title}`,
    "",
    `- Run by: ${x.team}`,
    `- Area: ${p.area || todo("the area, so work stays local")}`,
    ...(x.suggestion ? [`- With: ${x.suggestion.whoFor}`, `- Local groups that already work with them: ${x.suggestion.partners.join(", ")}`] : []),
    "",
    "## The problem, with its source",
    p.challenge || todo("the problem with a figure or what people said, and where that comes from; every stage checks its work against it"),
    "",
    "## What the project is",
    p.description || todo("what the project is, in a few sentences, so every stage aims at the same thing"),
  ]);
  const have = x.suggestion?.have ?? [], needed = x.suggestion?.needed ?? [];
  add("_config/evidence.md", [
    "# Evidence",
    "",
    "## What we know, with sources",
    ...(have.length
      ? have.map((h) => `- ${h.fact} (${h.source.label}, ${h.source.url})`)
      : [todo("published figures for this problem, each with its source; record them as evidence notes in The Crew")]),
    "",
    "## Data we still need",
    ...(needed.length
      ? needed.map((n) => `- ${n.what.replace(/\.\s*$/, "")}. How: ${n.how}${n.where ? ` Where: ${n.where.label} (${n.where.url})` : ""}`)
      : [todo("data the project still needs, how to collect it and where from")]),
  ]);
  add("_config/voice.md", [
    `# How ${x.team} writes`,
    "",
    ...(x.teamAbout ? [x.teamAbout, ""] : []),
    "- Plain British English. Short sentences. Say who, what and how many.",
    "- Name the source beside every figure.",
    "- No marketing claims and no jargon in anything people outside the team will read.",
    "- Where something is missing, leave a placeholder that says what it is for.",
  ]);
  add("shared/value-proposition-canvas.md", [
    "# Value Proposition Canvas",
    "",
    `Following ${CANVAS_GUIDE.label} (${CANVAS_GUIDE.url}). ★ marks what matters most.`,
    "",
    ...(x.canvases.length ? x.canvases.flatMap(canvasLines) : [todo("a canvas for each customer group in The Crew, so stages can check the fit between what we offer and what people need")]),
  ]);

  // Layer 2 + 4: a contract and the working material for each stage
  STAGES.forEach((s, i) => {
    const out = OUTPUTS[s.key], steps = planFor(s.key);
    const inputs = [
      "| Team brief | `../../_config/brief.md` | Full file | The problem, its source and what the project is |",
      "| Evidence | `../../_config/evidence.md` | Full file | Figures to use, each with its source |",
      "| Voice | `../../_config/voice.md` | Full file | How to write |",
      ...(i > 0 ? [`| Previous stage | \`../${folder(i - 1)}/output/\` | Files the team reviewed | What was kept from ${STAGES[i - 1].label} |`] : []),
      `| Crew notes | \`references/crew-notes.md\` | Full file | What the team already recorded at ${s.label} |`,
      ...(READS_CANVAS.includes(s.key) ? ["| Canvas | `../../shared/value-proposition-canvas.md` | Full file | Jobs, pains and gains to design for |"] : []),
    ];
    const process = [
      "Read only the inputs above.",
      ...(steps.length ? steps : [todo(`the team's plan for ${s.label}, added to the project's plan in The Crew; until then: ${s.holds}`)]),
      `Write the outputs below. Mark anything not backed by a source as an assumption.`,
      "Stop. The team reviews and edits `output/`, then records what it keeps in The Crew.",
    ];
    add(`stages/${folder(i)}/CONTEXT.md`, [
      `# ${String(i + 1).padStart(2, "0")} ${s.label}${i === at ? " (the project is here now)" : ""}`,
      "",
      `One job: ${s.holds}`,
      "",
      "## Inputs",
      "| Source | File/Location | Section/Scope | Why |",
      "| --- | --- | --- | --- |",
      ...inputs,
      "",
      "## Process",
      ...process.map((step, n) => `${n + 1}. ${step}`),
      "",
      "## Outputs",
      "| Artifact | Location | Format |",
      "| --- | --- | --- |",
      `| ${out.artifact} | \`output/${out.file}\` | ${out.format} |`,
    ]);
    const notes = x.notes.filter((n) => n.stage === s.key);
    add(`stages/${folder(i)}/references/crew-notes.md`, [
      `# Crew notes: ${s.label}`,
      "",
      ...(notes.length ? notes.map((n) => `- ${noteLabel(n)}: ${n.body.replace(/\s+/g, " ").trim()}`) : ["No notes recorded at this stage yet."]),
    ]);
    add(`stages/${folder(i)}/output/README.md`, [
      `# ${s.label} output`,
      "",
      `Empty until this stage runs. It writes \`${out.file}\` here for the team to review.`,
    ]);
  });
  return files;
}

/** an evidence note says which quadrant and where it came from: "Evidence (says, interview)" */
function noteLabel(n: { kind: string; data?: Record<string, unknown> }) {
  const label = KIND_LABELS[n.kind] ?? n.kind;
  const bits = [n.data?.quadrant, n.data?.source].filter((v): v is string => typeof v === "string" && !!v);
  return bits.length ? `${label} (${bits.join(", ")})` : label;
}

function canvasLines(c: { segment: string; items: CanvasItem[] }) {
  const byId = Object.fromEntries(c.items.map((i) => [i.id, i]));
  return [
    `## ${c.segment}`,
    ...BOXES.flatMap((b) => {
      const items = c.items.filter((i) => i.box === b.key);
      return [
        `### ${b.label}`,
        ...(items.length
          ? items.map((i) => `- ${i.top ? "★ " : ""}${i.body}${i.answers && byId[i.answers] ? ` (answers: ${byId[i.answers].body})` : ""}`)
          : ["- (none yet)"]),
      ];
    }),
    "",
  ];
}
