import { describe, expect, it } from "vitest";
import { SUGGESTIONS } from "./suggestions";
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
