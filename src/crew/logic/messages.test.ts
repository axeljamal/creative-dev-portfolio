import { describe, expect, it } from "vitest";
import { chatKey, clock, inboxOrder, pairKey, readKey, showSender, unreadCount } from "./messages";

describe("messages", () => {
  it("names a one-to-one conversation the same way from either side", () => {
    expect(pairKey("b-2", "a-1")).toBe("a-1:b-2");
    expect(pairKey("a-1", "b-2")).toBe(pairKey("b-2", "a-1"));
  });

  it("reads and writes conversation keys", () => {
    expect(chatKey("team", "brighter-ai")).toBe("team:brighter-ai");
    expect(chatKey("dm", "m-1")).toBe("dm:m-1");
    expect(readKey("team:brighter-ai")).toEqual({ kind: "team", id: "brighter-ai" });
    expect(readKey("dm:m-1")).toEqual({ kind: "dm", id: "m-1" });
    expect(readKey("dm:")).toBeNull();
    expect(readKey("group:x")).toBeNull();
    expect(readKey("dm:a b")).toBeNull();
  });

  it("puts the newest conversation first, then ones with nothing said yet", () => {
    const order = inboxOrder([
      { key: "a", last: { created_at: "2026-12-07T10:00:00Z" } },
      { key: "b", last: null },
      { key: "c", last: { created_at: "2026-12-07T12:00:00Z" } },
    ]);
    expect(order.map((c) => c.key)).toEqual(["c", "a", "b"]);
  });

  it("counts other people's messages since you last looked", () => {
    const msgs = [
      { created_at: "2026-12-07T10:00:00Z", mine: false },
      { created_at: "2026-12-07T11:00:00Z", mine: true },
      { created_at: "2026-12-07T12:00:00Z", mine: false },
    ];
    expect(unreadCount(msgs, null)).toBe(2);
    expect(unreadCount(msgs, "2026-12-07T10:30:00Z")).toBe(1);
    expect(unreadCount(msgs, "2026-12-07T12:00:00Z")).toBe(0);
  });

  it("shows a sender's name only in a group, when the sender changes, and never on your own", () => {
    const msgs = [
      { member: "x", mine: false }, { member: "x", mine: false }, { member: "me", mine: true }, { member: "x", mine: false },
    ];
    expect(msgs.map((_, i) => showSender(msgs, i, true))).toEqual([true, false, false, true]);
    expect(msgs.map((_, i) => showSender(msgs, i, false))).toEqual([false, false, false, false]);
  });

  it("writes times as Gasphere does: the clock today, the day this week, the date before that", () => {
    const now = new Date(2026, 11, 7, 18, 0);
    expect(clock(new Date(2026, 11, 7, 9, 5).toISOString(), now)).toBe("09:05");
    expect(clock(new Date(2026, 11, 6, 21, 30).toISOString(), now)).toBe("Yesterday 21:30");
    expect(clock(new Date(2026, 11, 3, 8, 0).toISOString(), now)).toBe("Thu 08:00");
    expect(clock(new Date(2026, 10, 20, 8, 0).toISOString(), now)).toBe("20 Nov");
  });
});
