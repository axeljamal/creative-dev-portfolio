import { describe, expect, it } from "vitest";
import { canSendMore, linkExpiry, linkUsable, LINK_MINUTES, MAX_PER_HOUR } from "./signin";

describe("sign-in links", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const sent = (minutesAgo: number) => linkExpiry(new Date(now.getTime() - minutesAgo * 60_000));

  it("lasts 15 minutes and allows 3 a hour", () => {
    expect(LINK_MINUTES).toBe(15);
    expect(MAX_PER_HOUR).toBe(3);
  });
  it("works once, within 15 minutes", () => {
    expect(linkUsable({ expires_at: sent(14), used_at: null }, now)).toBe(true);
  });
  it("doesn't work after 15 minutes", () => {
    expect(linkUsable({ expires_at: sent(16), used_at: null }, now)).toBe(false);
  });
  it("doesn't work twice", () => {
    expect(linkUsable({ expires_at: sent(1), used_at: "2026-12-07T11:59:30Z" }, now)).toBe(false);
  });
  it("doesn't work when there's no such link", () => {
    expect(linkUsable(null, now)).toBe(false);
  });
  it("stops sending after three links in an hour", () => {
    expect(canSendMore(2)).toBe(true);
    expect(canSendMore(3)).toBe(false);
  });
});
