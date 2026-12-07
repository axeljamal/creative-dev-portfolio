import { describe, expect, it } from "vitest";
import { icmWorkspace, type IcmInput } from "./icm";

const base: IcmInput = {
  team: "brighter.ai",
  project: {
    id: "p1", title: "Rotas for cafés", area: "Brighton & Hove", stage: "define",
    challenge: "Café owners spend 3 hours a week on rotas. Source: Our interviews, Dec 2026.",
    description: "Cut rota time for independent cafés.", plan: { empathise: ["Talk to 6 café owners"], define: ["Write a point of view"] },
  },
  suggestion: null,
  notes: [
    { stage: "empathise", kind: "evidence", body: "Owner A: Sunday nights go on the rota" },
    { stage: "define", kind: "pov", body: "Owners need rotas done fast because evenings matter" },
  ],
  canvases: [
    { segment: "Café owners", items: [{ id: "x", box: "pains", body: "Rotas take 3 hours", top: 1, answers: null }] },
  ],
  exportedAt: "2026-12-07T12:00:00.000Z",
};
const byPath = (files: { path: string; content: string }[]) => Object.fromEntries(files.map((f) => [f.path, f.content]));

describe("ICM workspace export", () => {
  const files = byPath(icmWorkspace(base));

  it("has the ICM layers: CLAUDE.md, CONTEXT.md, reference files and a numbered folder per stage", () => {
    for (const p of ["CLAUDE.md", "CONTEXT.md", "_config/brief.md", "_config/evidence.md", "_config/voice.md", "shared/value-proposition-canvas.md"]) {
      expect(files[p], p).toBeTruthy();
    }
    const stages = ["01-empathise", "02-define", "03-ideate", "04-prototype", "05-test", "06-implement"];
    for (const s of stages) {
      expect(files[`stages/${s}/CONTEXT.md`], s).toBeTruthy();
      expect(files[`stages/${s}/output/README.md`], s).toBeTruthy();
    }
  });

  it("gives each stage a contract: inputs table, numbered process, outputs table, a review checkpoint", () => {
    const define = files["stages/02-define/CONTEXT.md"];
    expect(define).toContain("| Source | File/Location | Section/Scope | Why |");
    expect(define).toContain("../01-empathise/output/");
    expect(define).toMatch(/\n1\. /);
    expect(define).toContain("Write a point of view");
    expect(define).toContain("| Artifact | Location | Format |");
    expect(define.toLowerCase()).toContain("stop");
  });

  it("keeps every CONTEXT.md under 80 lines", () => {
    for (const [p, c] of Object.entries(files)) if (p.endsWith("CONTEXT.md")) expect(c.split("\n").length, p).toBeLessThan(80);
  });

  it("routes to the stage the project is at", () => {
    expect(files["CONTEXT.md"]).toContain("stages/02-define/CONTEXT.md");
    expect(files["CONTEXT.md"]).toMatch(/Define.*now/i);
  });

  it("files the team's notes under their own stage, without names", () => {
    expect(files["stages/01-empathise/references/crew-notes.md"]).toContain("Sunday nights go on the rota");
    expect(files["stages/02-define/references/crew-notes.md"]).toContain("evenings matter");
    expect(files["stages/01-empathise/references/crew-notes.md"]).not.toContain("evenings matter");
  });

  it("carries the problem with its source, and the canvas", () => {
    expect(files["_config/brief.md"]).toContain("Our interviews, Dec 2026");
    expect(files["shared/value-proposition-canvas.md"]).toContain("Rotas take 3 hours");
    expect(files["shared/value-proposition-canvas.md"]).toContain("kaizenko.com");
  });

  it("writes a placeholder with its purpose where data is missing, never a made-up figure", () => {
    const bare = byPath(icmWorkspace({ ...base, project: { ...base.project, description: "", plan: {} }, notes: [], canvases: [] }));
    expect(bare["_config/brief.md"]).toContain("[To write:");
    expect(bare["stages/03-ideate/CONTEXT.md"]).toContain("[To write:");
    expect(bare["shared/value-proposition-canvas.md"]).toContain("[To write:");
  });

  it("uses a suggested project's plan, figures and data still needed", () => {
    const sug = byPath(icmWorkspace({
      ...base,
      project: { ...base.project, plan: {} },
      suggestion: {
        whoFor: "Families", partners: ["Food banks"], plan: { empathise: ["Visit 3 food banks"], define: [], ideate: [], prototype: [], test: [], implement: [] },
        have: [{ fact: "1 in 5 households", source: { label: "JSNA 2025", url: "https://example.gov.uk/jsna" } }],
        needed: [{ what: "Shop counts by ward", how: "Count from OSM", where: { label: "OpenStreetMap", url: "https://www.openstreetmap.org" } }],
      },
    }));
    expect(sug["stages/01-empathise/CONTEXT.md"]).toContain("Visit 3 food banks");
    expect(sug["_config/evidence.md"]).toContain("1 in 5 households");
    expect(sug["_config/evidence.md"]).toContain("Shop counts by ward");
  });
});
