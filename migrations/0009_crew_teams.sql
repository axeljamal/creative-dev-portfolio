-- Teams: a group of crew members with a private deck, who run projects together (src/crew/logic/teams.ts).
-- Any team member can invite people by email; an invite is a one-time link that lasts 7 days. A team takes on a
-- suggested project, or writes its own idea (problem, source, description, plan per stage) and starts it.

CREATE TABLE crew_teams (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT '{}',          -- JSON: the team's own colours, fonts and mark for its page
  created_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  is_demo INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE crew_team_members (
  team_id TEXT NOT NULL REFERENCES crew_teams (id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('lead', 'member')),
  joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (team_id, member_id)
);
CREATE INDEX crew_team_members_member ON crew_team_members (member_id);

CREATE TABLE crew_team_invites (
  token_hash TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES crew_teams (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  used_at TEXT,
  used_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL
);
CREATE INDEX crew_team_invites_by ON crew_team_invites (invited_by, created_at);
CREATE INDEX crew_team_invites_team ON crew_team_invites (team_id, used_at);

CREATE TABLE crew_team_ideas (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES crew_teams (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT 'Brighton & Hove',
  problem TEXT NOT NULL DEFAULT '',
  source_label TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT '{}',           -- JSON: steps per stage
  project_id TEXT REFERENCES crew_projects (id) ON DELETE SET NULL  -- set once the team starts it
);
CREATE INDEX crew_team_ideas_team ON crew_team_ideas (team_id);

-- a team's private deck: posts with a team; the crew's own deck (Pinisi Yard · The Crew) is posts without one
ALTER TABLE crew_posts ADD COLUMN team_id TEXT REFERENCES crew_teams (id) ON DELETE CASCADE;
CREATE INDEX crew_posts_team ON crew_posts (team_id, created_at);

-- the team that runs a project, and the description and plan a project started from a team idea carries
ALTER TABLE crew_projects ADD COLUMN team_id TEXT REFERENCES crew_teams (id) ON DELETE SET NULL;
ALTER TABLE crew_projects ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE crew_projects ADD COLUMN plan TEXT NOT NULL DEFAULT '{}';
