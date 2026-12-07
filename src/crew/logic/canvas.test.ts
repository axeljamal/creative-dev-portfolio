import { describe, expect, it } from "vitest";
import { BOXES, CANVAS_GUIDE, checkCanvas, checkItem, fitOf, hasTool } from "./canvas";

describe("value proposition canvas", () => {
  it("has the six boxes, customer profile then value map", () => {
    expect(BOXES.map((b) => b.key)).toEqual(["jobs", "pains", "gains", "products", "relievers", "creators"]);
    expect(BOXES.filter((b) => b.side === "customer").map((b) => b.key)).toEqual(["jobs", "pains", "gains"]);
    for (const b of BOXES) expect(b.prompt.length).toBeGreaterThan(20);
  });

  it("credits the guide it follows", () => {
    expect(CANVAS_GUIDE.url).toBe("https://www.kaizenko.com/value-proposition-canvas-essential-guide-for-product-market-fit/");
  });

  it("is a tool a team switches on; teams without it keep the default stages only", () => {
    expect(hasTool('["vpc"]', "vpc")).toBe(true);
    expect(hasTool("[]", "vpc")).toBe(false);
    expect(hasTool("not json", "vpc")).toBe(false);
  });

  it("needs one customer group per canvas", () => {
    expect(checkCanvas({ segment: " Independent cafés in Brighton " })).toEqual({ ok: true, value: { segment: "Independent cafés in Brighton" } });
    expect(checkCanvas({ segment: "" }).ok).toBe(false);
    expect(checkCanvas({ segment: "x".repeat(121) }).ok).toBe(false);
  });

  it("takes an item for a known box; a reliever or creator may say which pain or gain it answers", () => {
    expect(checkItem({ box: "pains", body: "Rotas take 3 hours a week" })).toEqual({ ok: true, value: { box: "pains", body: "Rotas take 3 hours a week", answers: null } });
    expect(checkItem({ box: "relievers", body: "Rota drafted in 10 minutes", answers: "p1" })).toEqual({ ok: true, value: { box: "relievers", body: "Rota drafted in 10 minutes", answers: "p1" } });
    // only relievers and creators answer something
    expect(checkItem({ box: "pains", body: "x", answers: "g1" })).toEqual({ ok: true, value: { box: "pains", body: "x", answers: null } });
    expect(checkItem({ box: "nowhere", body: "x" }).ok).toBe(false);
    expect(checkItem({ box: "jobs", body: "" }).ok).toBe(false);
  });

  it("checks fit: which top pains and gains nothing answers yet", () => {
    const items = [
      { id: "p1", box: "pains", body: "Rotas take 3 hours", top: 1, answers: null },
      { id: "p2", box: "pains", body: "No-shows", top: 1, answers: null },
      { id: "p3", box: "pains", body: "Printer jams", top: 0, answers: null },
      { id: "g1", box: "gains", body: "Evenings free", top: 1, answers: null },
      { id: "r1", box: "relievers", body: "Rota in 10 minutes", top: 0, answers: "p1" },
    ];
    const fit = fitOf(items);
    expect(fit.answered).toBe(1);
    expect(fit.top).toBe(3);
    expect(fit.open.map((o) => o.id)).toEqual(["p2", "g1"]);
  });

  it("with nothing marked top, fit asks the team to choose what matters most", () => {
    const fit = fitOf([{ id: "p1", box: "pains", body: "x", top: 0, answers: null }]);
    expect(fit.top).toBe(0);
    expect(fit.open).toEqual([]);
  });
});
