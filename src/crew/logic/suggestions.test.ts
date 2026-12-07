import { describe, expect, it } from "vitest";
import { stillNeeded, suggestionById, SUGGESTIONS } from "./suggestions";
import { STAGES } from "./projects";
import { checkProject } from "./validate";

describe("suggested projects", () => {
  it("shows one real Brighton and Hove problem at each of the six stages, in order", () => {
    expect(SUGGESTIONS.map((s) => s.stage)).toEqual(STAGES.map((s) => s.key));
    expect(new Set(SUGGESTIONS.map((s) => s.id)).size).toBe(SUGGESTIONS.length);
  });

  it("names a published source for every problem", () => {
    for (const s of SUGGESTIONS) {
      expect(s.source.url).toMatch(/^https:\/\/[\w.-]+\.(gov\.uk|ac\.uk|org\.uk)\//);
      expect(s.source.label.length).toBeGreaterThan(0);
      expect(s.problem).toMatch(/\d/); // a figure, not a feeling
    }
  });

  it("fills the start form with values the API accepts", () => {
    for (const s of SUGGESTIONS) {
      const r = checkProject({ title: s.title, hill: s.hill, challenge: s.challenge, area: s.area, kind: "community", participation: "consult" });
      expect(r.ok, s.id).toBe(true);
      expect(s.challenge).toContain(s.source.label);
    }
  });
});

describe("what a suggested project brings with it", () => {
  it("says who it is for, which local groups to approach, and a starting level of say", () => {
    for (const s of SUGGESTIONS) {
      expect(s.whoFor.length, s.id).toBeGreaterThan(10);
      expect(s.partners.length, s.id).toBeGreaterThanOrEqual(2);
      expect(checkProject({ title: s.title, participation: s.participation }).ok, s.id).toBe(true);
    }
    expect(suggestionById("room-to-grow")?.mayIncludeChildren).toBe(true);
    expect(suggestionById("nope")).toBeUndefined();
  });
});

describe("still needed", () => {
  const base = { hill: "A goal", host_name: "", safeguarding_lead_id: null, facilitators_checked: 0 };
  const s = suggestionById("room-to-grow")!;

  it("lists what a new project still has to add, with how to add it", () => {
    const list = stillNeeded({ project: base, roles: ["lead"], participants: 0, suggestion: s });
    expect(list.filter((n) => !n.done).map((n) => n.key)).toEqual(["host", "team", "roles", "safeguarding", "consent"]);
    expect(list.every((n) => n.label && n.how)).toBe(true);
  });

  it("ticks things off as the team adds them", () => {
    const list = stillNeeded({
      project: { ...base, host_name: "Family hub", safeguarding_lead_id: "m2", facilitators_checked: 1 },
      roles: ["lead", "interviewer", "note-taker"],
      participants: 1,
      suggestion: s,
    });
    expect(list.every((n) => n.done)).toBe(true);
  });

  it("asks for a safeguarding lead only where children may take part, and leaves consent out for outsiders", () => {
    const adults = suggestionById("not-on-my-own")!;
    const keys = stillNeeded({ project: base, roles: ["lead"], participants: null, suggestion: adults }).map((n) => n.key);
    expect(keys).not.toContain("safeguarding");
    expect(keys).not.toContain("consent");
    expect(keys).toContain("goal");
  });
});

describe("each suggested project is written and ready", () => {
  it("has a description and a plan for every stage", () => {
    for (const s of SUGGESTIONS) {
      expect(s.description.length, s.id).toBeGreaterThan(80);
      for (const st of STAGES) expect(s.plan[st.key]?.length, `${s.id} ${st.key}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("separates the figures we have from the data still needed, and says where to get it", () => {
    for (const s of SUGGESTIONS) {
      expect(s.have.length, s.id).toBeGreaterThanOrEqual(1);
      for (const h of s.have) expect(h.source.url, `${s.id}: ${h.fact}`).toMatch(/^https:\/\//);
      expect(s.needed.length, s.id).toBeGreaterThanOrEqual(2);
      for (const n of s.needed) {
        expect(n.what && n.how, `${s.id}: ${n.what}`).toBeTruthy();
        if (n.where) expect(n.where.url).toMatch(/^https:\/\//);
      }
    }
  });
});
