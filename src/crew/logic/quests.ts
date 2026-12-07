// The welcome quests a new crew member works through. Players and makers share the crew, each with a track:
// players build and playtest Pinisi Yard, makers join a project and add something to it. Finishing every quest
// of one chosen track marks a member activated; the activation rate on the health page is the share who got there.

export type QuestKey = "hello" | "build" | "feedback" | "join_project" | "contribute";
export type Track = "player" | "maker" | "both";
export type Tracks = { is_player: boolean | number; is_maker: boolean | number };

export const QUESTS: { key: QuestKey; title: string; how: string; selfReport: boolean; track: Track }[] = [
  { key: "hello", title: "Say hello on the deck", how: "Post a line about what you'd like to make or build.", selfReport: false, track: "both" },
  { key: "build", title: "Build your first boat", how: "Open the current Pinisi Yard build and launch a boat.", selfReport: true, track: "player" },
  { key: "feedback", title: "Give your first feedback", how: "Tell the team what felt good and what got in the way.", selfReport: false, track: "player" },
  { key: "join_project", title: "Join a project", how: "Ask to join a project and get accepted.", selfReport: false, track: "maker" },
  { key: "contribute", title: "Add your first contribution", how: "Add evidence, an idea, a vote, a prototype or a test round.", selfReport: false, track: "maker" },
];

export const QUEST_KEYS = QUESTS.map((q) => q.key);

const onTrack = (track: Track, t: "player" | "maker") => track === "both" || track === t;

/** the quests a member sees: those of the tracks they chose, in order */
export function questsFor(m: Tracks) {
  return QUESTS.filter((q) => (m.is_player && onTrack(q.track, "player")) || (m.is_maker && onTrack(q.track, "maker")));
}

/** a member is activated once every quest of at least one of their tracks is done */
export function isActivated(done: Iterable<string>, m: Tracks) {
  const have = new Set(done);
  const complete = (t: "player" | "maker") => QUESTS.filter((q) => onTrack(q.track, t)).every((q) => have.has(q.key));
  return (!!m.is_player && complete("player")) || (!!m.is_maker && complete("maker"));
}

/** quests a member may tick off themselves; the others tick when they post, give feedback, join or contribute */
export function canSelfReport(key: string): key is QuestKey {
  return QUESTS.some((q) => q.key === key && q.selfReport);
}
