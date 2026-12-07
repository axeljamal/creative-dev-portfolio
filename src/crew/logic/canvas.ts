// The Value Proposition Canvas, a team tool on top of the default Design Thinking stages. Only teams that switch it on
// (crew_teams.tools contains "vpc"; brighter.ai) see it: on their team page, and on each project they run.
// One canvas is one customer group. The customer profile (jobs, pains, gains) is what you observe; the value map
// (products and services, pain relievers, gain creators) is what you design. Fit = the value map answers the pains and
// gains that matter most. Follows Kaizenko's guide (Fadi Stephan, 5 August 2025). Shared by the Worker and the bricks.

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const CANVAS_GUIDE = {
  label: "Kaizenko, “Value Proposition Canvas: Essential Guide for Product-Market Fit”, Fadi Stephan, 5 August 2025",
  url: "https://www.kaizenko.com/value-proposition-canvas-essential-guide-for-product-market-fit/",
};

export const BOXES = [
  { key: "jobs", side: "customer", label: "Customer jobs", prompt: "What are they trying to get done, at work or in life? Include how they want to feel and be seen, not only the task." },
  { key: "pains", side: "customer", label: "Pains", prompt: "What gets in the way, frustrates them or feels risky before, during or after the job?" },
  { key: "gains", side: "customer", label: "Gains", prompt: "What outcomes and benefits do they want, expect or would be delighted by?" },
  { key: "products", side: "value", label: "Products and services", prompt: "What we offer: the features, services and parts of the project that help with their jobs." },
  { key: "relievers", side: "value", label: "Pain relievers", prompt: "How what we offer removes, reduces or makes a pain easier to live with. Say which pain." },
  { key: "creators", side: "value", label: "Gain creators", prompt: "How what we offer produces, increases or adds a gain. Say which gain." },
] as const;

export type BoxKey = (typeof BOXES)[number]["key"];
const BOX_KEYS = BOXES.map((b) => b.key) as BoxKey[];
/** what each value-map box answers on the customer side */
export const ANSWERS: Partial<Record<BoxKey, BoxKey>> = { relievers: "pains", creators: "gains" };

/** reminders from the guide, shown beside the canvas */
export const CANVAS_TIPS = [
  "One customer group per canvas. Two groups with different jobs need two canvases.",
  "Look past the functional job: emotional and social jobs matter too.",
  "You can't answer every pain and gain. Mark the ones that matter most and design for those.",
  "Fill the customer side from what people told you or what you saw, not from guesses.",
];

export const CANVAS_LIMITS = { segment: 120, body: 300, perCanvas: 120 };
export const TOOLS = ["vpc", "icm", "chat"] as const;

const text = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");

/** a team's tools, stored as a JSON list; anything unreadable means none */
export function hasTool(raw: string | null | undefined, tool: (typeof TOOLS)[number]) {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) && list.includes(tool);
  } catch {
    return false;
  }
}

export function checkCanvas(body: Record<string, unknown> | null): Result<{ segment: string }> {
  const segment = text(body?.segment);
  if (!segment) return { ok: false, error: "Name the customer group this canvas is for." };
  if (segment.length > CANVAS_LIMITS.segment) return { ok: false, error: `Keep the customer group under ${CANVAS_LIMITS.segment} characters.` };
  return { ok: true, value: { segment } };
}

export function checkItem(body: Record<string, unknown> | null): Result<{ box: BoxKey; body: string; answers: string | null }> {
  const box = body?.box as BoxKey;
  if (!BOX_KEYS.includes(box)) return { ok: false, error: "That isn't one of the canvas boxes." };
  const t = text(body?.body);
  if (!t) return { ok: false, error: "Write something first." };
  if (t.length > CANVAS_LIMITS.body) return { ok: false, error: `Keep it under ${CANVAS_LIMITS.body} characters.` };
  const answers = ANSWERS[box] && typeof body?.answers === "string" && body.answers ? body.answers : null;
  return { ok: true, value: { box, body: t, answers } };
}

export type CanvasItem = { id: string; box: string; body: string; top: number; answers: string | null };

/** fit: how many of the pains and gains marked as mattering most something in the value map answers */
export function fitOf(items: CanvasItem[]) {
  const answeredIds = new Set(items.filter((i) => ANSWERS[i.box as BoxKey] && i.answers).map((i) => i.answers));
  const top = items.filter((i) => (i.box === "pains" || i.box === "gains") && i.top);
  const open = top.filter((i) => !answeredIds.has(i.id));
  return { top: top.length, answered: top.length - open.length, open };
}
