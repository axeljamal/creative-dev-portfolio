import { describe, expect, it } from "vitest";
import { STAGE_KEYS } from "./projects";
import { canStartIdea, CHAT_LIMITS, checkIdea, checkInvite, checkMessage, checkTeam, IDEA_PROMPTS, ideaStillNeeded, INVITE_DAYS, inviteExpiry, teamTitle } from "./teams";
import { hasTool } from "./canvas";

describe("teams", () => {
  it("names a team's crew the way the deck shows it", () => {
    expect(teamTitle("Brighter AI")).toBe("Brighter AI · The Crew");
  });

  it("checks a new team", () => {
    expect(checkTeam({ name: "Brighter AI", about: "Design thinking for the city" })).toEqual({
      ok: true,
      value: { name: "Brighter AI", about: "Design thinking for the city" },
    });
    expect(checkTeam({ name: "A" }).ok).toBe(false);
    expect(checkTeam({ name: "x".repeat(61) }).ok).toBe(false);
  });

  it("takes an email to invite, lower-cased", () => {
    expect(checkInvite({ email: " Sam@Example.com " })).toEqual({ ok: true, value: "sam@example.com" });
    expect(checkInvite({ email: "not an email" }).ok).toBe(false);
  });

  it("gives an invite a week before it expires", () => {
    expect(INVITE_DAYS).toBe(7);
    expect(inviteExpiry(new Date("2026-12-07T10:00:00Z"))).toBe("2026-12-14T10:00:00.000Z");
  });
});

describe("team project ideas", () => {
  it("has a prompt for every stage, so an empty plan still shows what to write", () => {
    for (const k of STAGE_KEYS) expect(IDEA_PROMPTS[k].length).toBeGreaterThan(20);
  });

  it("keeps a plan as steps per stage, one per line, and drops unknown stages", () => {
    const r = checkIdea({ title: "Bus stop seats", plan: { empathise: "Ride the 7 at rush hour\n\nTalk to 6 people", nowhere: "x" } });
    expect(r.ok && r.value.plan).toEqual({ empathise: ["Ride the 7 at rush hour", "Talk to 6 people"] });
  });

  it("needs a title, and a source link that is https", () => {
    expect(checkIdea({ title: "" }).ok).toBe(false);
    expect(checkIdea({ title: "Bus stop seats", sourceUrl: "http://example.com" }).ok).toBe(false);
    expect(checkIdea({ title: "Bus stop seats", sourceUrl: "https://example.gov.uk/x" }).ok).toBe(true);
  });

  it("lists what an idea still needs before it can start", () => {
    const empty = { title: "Bus stop seats", problem: "", source_label: "", source_url: "", description: "", plan: {} };
    const needed = ideaStillNeeded(empty);
    expect(needed.map((n) => n.key)).toEqual(["problem", "source", "description", "plan"]);
    expect(needed.every((n) => !n.done)).toBe(true);
    expect(canStartIdea(empty)).toBe(false);
  });

  it("can start once the problem, its source and the description are written", () => {
    const ready = {
      title: "Bus stop seats",
      problem: "Older people stand for 15 minutes at stops with no seat.",
      source_label: "Our count at 10 stops, November 2026",
      source_url: "",
      description: "Find the stops where a seat matters most, with the people who wait there.",
      plan: {},
    };
    expect(canStartIdea(ready)).toBe(true);
    // the plan can grow as the team goes; it shows as still needed, not as a blocker
    expect(ideaStillNeeded(ready).find((n) => n.key === "plan")?.done).toBe(false);
  });
});

describe("team chat", () => {
  it("is a team tool, switched on per team", () => {
    expect(hasTool('["vpc","icm","chat"]', "chat")).toBe(true);
    expect(hasTool('["vpc"]', "chat")).toBe(false);
  });

  it("keeps a message's line breaks but trims it", () => {
    expect(checkMessage({ body: "  Morning all\nStand-up at 10?  " })).toEqual({ ok: true, value: "Morning all\nStand-up at 10?" });
    expect(checkMessage({ body: "a\n\n\n\nb" })).toEqual({ ok: true, value: "a\n\nb" });
  });

  it("refuses an empty or overlong message", () => {
    expect(checkMessage({ body: "   " }).ok).toBe(false);
    expect(checkMessage({ body: "x".repeat(CHAT_LIMITS.body + 1) }).ok).toBe(false);
  });
});
