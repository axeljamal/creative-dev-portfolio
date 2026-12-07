// The project that is open (#/projects/<id>), shared by crew-project, crew-stage and crew-participants:
// each subscribes when it connects and redraws when this changes. Stage names come from the same file the Worker uses.
import { api } from "./api.js";
import { STAGES } from "./logic/projects.ts";

export { STAGES };
export const stageOf = (key) => STAGES.find((s) => s.key === key) ?? STAGES[0];
export const DIAMOND = { widen: "Widen: gather more", narrow: "Narrow: choose", "widen→narrow": "Widen, then narrow" };
export const ROLE_LABELS = {
  lead: "Lead", interviewer: "Interviewer", "note-taker": "Note-taker", maker: "Maker", "test-lead": "Test lead", member: "Member",
};
export const JOINABLE = ["interviewer", "note-taker", "maker", "test-lead", "member"];
export const QUADRANTS = [["says", "Says"], ["thinks", "Thinks"], ["does", "Does"], ["feels", "Feels"]];
export const CELLS = [["likes", "Likes"], ["criticisms", "Criticisms"], ["questions", "Questions"], ["ideas", "Ideas"]];
export const HMW_CHECKS = [
  "Based on a finding", "Doesn't name a solution", "Broad enough for many ideas", "Narrow enough to act on", "Says it positively",
];
export const CONSENT_GUIDE = "Consent must be free, informed and ongoing. For anyone under 18 you need the young person's agreement and a parent's consent; if the young person says no, that's the answer. Check with a safeguarding adviser before working with young people. This is guidance, not legal advice.";

let state = { id: "", data: null, tab: "", wave: null, error: "" };
const listeners = new Set();

export const getProject = () => state;

export function subscribeProject(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

export function setProject(partial) {
  state = { ...state, ...partial };
  for (const fn of listeners) fn(state);
}

export async function openProject(id) {
  if (id !== state.id) setProject({ id, data: null, tab: "", wave: null, error: "" });
  await reloadProject();
}

export async function reloadProject() {
  if (!state.id) return;
  try {
    const data = await api.projects.get(state.id);
    setProject({ data, tab: state.tab || data.project.stage, error: "" });
    if (data.project.wave_id && data.viewer === "project") {
      api.projects.wave(state.id).then((wave) => setProject({ wave })).catch(() => setProject({ wave: null }));
    }
  } catch (err) {
    setProject({ data: null, error: err.message });
  }
}
