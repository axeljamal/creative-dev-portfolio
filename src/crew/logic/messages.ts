// Messages in The Crew, laid out like Gasphere's: an inbox of conversations, each a full-screen thread.
// Two kinds: a team's chat ("team:<teamId>", for teams with the "chat" tool) and one-to-one messages ("dm:<memberId>")
// between members who work together: they share a team or a project. Either side can block the other.
// The rules here are pure; worker/crew-messages.ts applies them to D1 (migration 0012).

export type ChatKind = "team" | "dm";

/** one conversation between two members, the same from either side */
export const pairKey = (a: string, b: string) => (a < b ? `${a}:${b}` : `${b}:${a}`);

export const chatKey = (kind: ChatKind, id: string) => `${kind}:${id}`;

export function readKey(key: string): { kind: ChatKind; id: string } | null {
  const m = /^(team|dm):([\w-]{1,64})$/.exec(key);
  return m ? { kind: m[1] as ChatKind, id: m[2] } : null;
}

/** newest conversation first; ones where nothing has been said yet go last, in the order given */
export function inboxOrder<T extends { last: { created_at: string } | null }>(chats: T[]): T[] {
  return chats
    .map((c, i) => ({ c, i }))
    .sort((x, y) => {
      const a = x.c.last?.created_at ?? "", b = y.c.last?.created_at ?? "";
      return a === b ? x.i - y.i : !a ? 1 : !b ? -1 : b.localeCompare(a);
    })
    .map(({ c }) => c);
}

/** other people's messages after the time you last opened the conversation */
export const unreadCount = (msgs: { created_at: string; mine: boolean }[], seenAt: string | null) =>
  msgs.filter((m) => !m.mine && (!seenAt || m.created_at > seenAt)).length;

/** as in Gasphere: in a group, name the sender when it changes; never on your own messages */
export const showSender = (msgs: { member: string; mine: boolean }[], i: number, group: boolean) =>
  group && !msgs[i].mine && msgs[i - 1]?.member !== msgs[i].member;

/** a message's time: "09:05" today, "Yesterday 21:30", "Thu 08:00" within the week, then "20 Nov" */
export function clock(iso: string, now = new Date()): string {
  const t = new Date(iso);
  const hm = t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(t)) / 86_400_000);
  if (days <= 0) return hm;
  if (days === 1) return `Yesterday ${hm}`;
  if (days < 7) return `${t.toLocaleDateString("en-GB", { weekday: "short" })} ${hm}`;
  return t.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
