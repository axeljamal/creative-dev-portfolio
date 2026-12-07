-- The team chat, a team tool ("chat" in crew_teams.tools; brighter.ai): a running conversation private to the team.
-- Messages go with the team; a member who leaves The Crew takes their messages with them.

CREATE TABLE crew_team_messages (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES crew_teams (id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX crew_team_messages_team ON crew_team_messages (team_id, created_at);
