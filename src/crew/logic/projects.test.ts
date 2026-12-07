import { describe, expect, it } from "vitest";
import { canAddParticipant, canMove, canSee, exitHints, retainUntil, stageOfKind, stalled, STAGES, votesLeft } from "./projects";
import { checkItem, checkJoin, checkMove, checkProject, checkReport } from "./validate";

const ev = (quadrant: string, source = "interview") => ({ kind: "evidence", data: { quadrant, source }, links: 0 });

describe("stages", () => {
  it("runs Empathise to Implement in order", () => {
    expect(STAGES.map((s) => s.key)).toEqual(["empathise", "define", "ideate", "prototype", "test", "implement"]);
  });
  it("moves forward one stage, or back to any earlier one", () => {
    expect(canMove("test", "define")).toBe(true);
    expect(canMove("ideate", "prototype")).toBe(true);
    expect(canMove("define", "prototype")).toBe(false);
    expect(canMove("ideate", "ideate")).toBe(false);
  });
});

describe("exit hints", () => {
  it("asks for the missing empathy-map quadrant", () => {
    const hints = exitHints("empathise", [ev("says"), ev("thinks"), ev("does")], 0);
    expect(hints.some((h) => !h.ok && h.text.includes("Feels"))).toBe(true);
  });
  it("is all ticks when every quadrant has sourced evidence", () => {
    const hints = exitHints("empathise", [ev("says"), ev("thinks"), ev("does"), ev("feels")], 0);
    expect(hints.every((h) => h.ok)).toBe(true);
  });
  it("wants a linked POV and a HMW passing all five checks in Define", () => {
    const pov = { kind: "pov", data: {}, links: 1 };
    const weak = { kind: "hmw", data: { checks: [true, true, true, true, false] }, links: 0 };
    expect(exitHints("define", [pov, weak], 0).every((h) => h.ok)).toBe(false);
    const strong = { kind: "hmw", data: { checks: [true, true, true, true, true] }, links: 0 };
    expect(exitHints("define", [pov, strong], 0).every((h) => h.ok)).toBe(true);
  });
  it("wants every finding decided in Test", () => {
    const open = { kind: "finding", data: {}, links: 0 };
    const decided = { kind: "finding", data: { decision: "change" }, links: 0 };
    expect(exitHints("test", [decided, open], 0).every((h) => h.ok)).toBe(false);
    expect(exitHints("test", [decided], 0).every((h) => h.ok)).toBe(true);
  });
});

describe("who sees what", () => {
  it("keeps resident evidence to the project team", () => {
    expect(canSee("evidence", "crew")).toBe(false);
    expect(canSee("evidence", "project")).toBe(true);
    expect(canSee("grid_note", "crew")).toBe(false);
  });
  it("shows ideas to the crew but not to the public", () => {
    expect(canSee("idea", "crew")).toBe(true);
    expect(canSee("idea", "public")).toBe(false);
  });
});

describe("safeguarding", () => {
  const child = { is_child: true, parent_consent: true };
  it("refuses a child until a safeguarding lead is named and facilitators are checked", () => {
    expect(typeof canAddParticipant(child, { safeguarding_lead_id: null, facilitators_checked: false })).toBe("string");
    expect(typeof canAddParticipant(child, { safeguarding_lead_id: "m1", facilitators_checked: false })).toBe("string");
    expect(canAddParticipant(child, { safeguarding_lead_id: "m1", facilitators_checked: true })).toBeNull();
  });
  it("refuses a child without a parent's consent", () => {
    expect(typeof canAddParticipant({ is_child: true, parent_consent: false }, { safeguarding_lead_id: "m1", facilitators_checked: true })).toBe("string");
  });
  it("lets an adult in without a safeguarding lead", () => {
    expect(canAddParticipant({ is_child: false, parent_consent: false }, { safeguarding_lead_id: null, facilitators_checked: false })).toBeNull();
  });
});

describe("dates and dots", () => {
  it("keeps resident records 12 months after the project ends, or after consent while it runs", () => {
    expect(retainUntil("2026-12-01T00:00:00Z", "2026-06-01")).toBe("2027-12-01");
    expect(retainUntil(null, "2026-06-01")).toBe("2027-06-01");
  });
  it("calls a project stalled after 14 days of quiet", () => {
    const now = new Date("2026-12-20T12:00:00Z");
    expect(stalled("2026-12-05T12:00:00Z", now)).toBe(true);
    expect(stalled("2026-12-07T12:00:00Z", now)).toBe(false);
  });
  it("gives each member three dots a round", () => {
    expect(votesLeft(0)).toBe(3);
    expect(votesLeft(2)).toBe(1);
    expect(votesLeft(5)).toBe(0);
  });
});

describe("project validation", () => {
  const good = { title: "Room to grow", hill: "", challenge: "", kind: "community", participation: "involve" };
  it("accepts a good project with Brighton & Hove as the default area", () => {
    const r = checkProject(good);
    expect(r.ok && r.value.area).toBe("Brighton & Hove");
  });
  it("rejects a title over 80 characters", () => {
    expect(checkProject({ ...good, title: "x".repeat(81) }).ok).toBe(false);
  });
  it("needs 5 to 15 storyboard steps on a prototype", () => {
    const steps = (n: number) => Array.from({ length: n }, (_, i) => `step ${i}`);
    const base = { fidelity: "paper", question: "Does it work?", trialRun: false };
    expect(checkItem("prototype", { body: "Card", data: { ...base, steps: steps(4) } }).ok).toBe(false);
    expect(checkItem("prototype", { body: "Card", data: { ...base, steps: steps(5) } }).ok).toBe(true);
  });
  it("needs exactly five checks on a How Might We", () => {
    expect(checkItem("hmw", { body: "How might we…", data: { checks: [true, true, true, true] } }).ok).toBe(false);
  });
  it("needs a reason for every move", () => {
    expect(checkMove({ to: "define", reason: "" }).ok).toBe(false);
    expect(checkMove({ to: "define", reason: "We have enough quotes." }).ok).toBe(true);
  });
  it("needs at least one of play or make at join", () => {
    const r = checkJoin({ adult: true, displayName: "Sea Gull", player: false, maker: false });
    expect(!r.ok && r.error).toContain("at least one");
  });
  it("lets members report project items and playbacks", () => {
    expect(checkReport({ targetType: "item", targetId: "abc", reason: "unkind" }).ok).toBe(true);
    expect(checkReport({ targetType: "playback", targetId: "abc", reason: "spam" }).ok).toBe(true);
  });
});

describe("notes belong to their own stage", () => {
  it("files each kind of note under the stage it belongs to, whatever stage the project is at", () => {
    expect(stageOfKind("evidence")).toBe("empathise");
    expect(stageOfKind("pov")).toBe("define");
    expect(stageOfKind("hmw")).toBe("define");
    expect(stageOfKind("idea")).toBe("ideate");
    expect(stageOfKind("prototype")).toBe("prototype");
    expect(stageOfKind("test_round")).toBe("test");
    expect(stageOfKind("grid_note")).toBe("test");
    expect(stageOfKind("finding")).toBe("test");
    expect(stageOfKind("handover")).toBe("implement");
  });
});
