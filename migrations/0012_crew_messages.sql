-- Messages like Gasphere's (src/crew/logic/messages.ts): one-to-one messages between members who work together,
-- blocking, a read mark per conversation for unread counts, and reporting a message to the Team view.

CREATE TABLE crew_direct_messages (
  id TEXT PRIMARY KEY,
  pair TEXT NOT NULL,                -- pairKey(a, b): the two members, sorted
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,   -- who sent it
  to_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  hidden_at TEXT                     -- taken down after a report
);
CREATE INDEX crew_direct_messages_pair ON crew_direct_messages (pair, created_at);
CREATE INDEX crew_direct_messages_to ON crew_direct_messages (to_id, created_at);

-- a block works both ways: neither can message the other, and the blocker stops seeing the other's team chat messages
CREATE TABLE crew_blocks (
  blocker_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (blocker_id, blocked_id)
);

-- when a member last opened a conversation ("team:<id>" or "dm:<memberId>")
CREATE TABLE crew_chat_reads (
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  chat_key TEXT NOT NULL,
  seen_at TEXT NOT NULL,
  PRIMARY KEY (member_id, chat_key)
);

ALTER TABLE crew_team_messages ADD COLUMN hidden_at TEXT;

-- reports may now be on a team chat message ('chat') or a direct message ('dm'); SQLite needs the table rebuilt,
-- every row copied across first (as 0005 did)
CREATE TABLE crew_reports_new (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reporter_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'feedback', 'item', 'playback', 'chat', 'dm')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('unkind', 'spam', 'unsafe', 'other')),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'kept', 'hidden', 'removed')),
  decided_at TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  UNIQUE (reporter_id, target_type, target_id)
);
INSERT INTO crew_reports_new SELECT id, created_at, reporter_id, target_type, target_id, reason, note, status, decided_at, is_demo FROM crew_reports;
DROP TABLE crew_reports;
ALTER TABLE crew_reports_new RENAME TO crew_reports;
CREATE INDEX crew_reports_status ON crew_reports (status, created_at);
