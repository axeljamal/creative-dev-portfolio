-- The Crew · Projects: members start Design Thinking projects (Brighton & Hove first) that move through six stages,
-- Empathise → Define → Ideate → Prototype → Test → Implement, forward or back, every move logged with a reason.
-- Players and makers share The Crew (two flags on the member). Joining a project needs the lead's yes.
-- Residents are never members: they are participant codes with consent records, and withdrawing one deletes
-- everything linked to them (items cascade from the participant).
-- Authorship columns are ON DELETE SET NULL: when a member leaves, their project work stays, shown as "Former member".
-- As in 0003, every table carries is_demo so seeded sample rows are never counted, or shown, as real ones.

ALTER TABLE crew_members ADD COLUMN is_player INTEGER NOT NULL DEFAULT 1;
ALTER TABLE crew_members ADD COLUMN is_maker INTEGER NOT NULL DEFAULT 0;
ALTER TABLE crew_members ADD COLUMN skills TEXT NOT NULL DEFAULT '';      -- makers: what they work with
ALTER TABLE crew_members ADD COLUMN wants TEXT NOT NULL DEFAULT '';       -- makers: what they'd like to work on
ALTER TABLE crew_members ADD COLUMN email_confirmed_at TEXT;              -- set by an emailed confirm link

CREATE TABLE crew_projects (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  title TEXT NOT NULL,
  hill TEXT NOT NULL DEFAULT '',            -- the goal: who, what they can do, wow
  challenge TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT 'Brighton & Hove',
  kind TEXT NOT NULL DEFAULT 'community' CHECK (kind IN ('community', 'game')),
  participation TEXT NOT NULL DEFAULT 'consult'
    CHECK (participation IN ('inform', 'consult', 'involve', 'co-design', 'co-produce', 'empower')),
  host_name TEXT NOT NULL DEFAULT '',
  host_url TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'empathise'
    CHECK (stage IN ('empathise', 'define', 'ideate', 'prototype', 'test', 'implement')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'closed', 'done')),
  lead_id TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  safeguarding_lead_id TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  facilitators_checked INTEGER NOT NULL DEFAULT 0,
  vote_round INTEGER NOT NULL DEFAULT 1,
  wave_id TEXT REFERENCES crew_waves (id) ON DELETE SET NULL,   -- game projects: the playtest wave their Test stage uses
  ended_at TEXT,                                                 -- last closed or marked done; cleared on reopen
  is_demo INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE crew_project_members (
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member'
    CHECK (role IN ('lead', 'interviewer', 'note-taker', 'maker', 'test-lead', 'member')),
  joined_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (project_id, member_id)
);

CREATE TABLE crew_join_requests (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member'
    CHECK (role IN ('interviewer', 'note-taker', 'maker', 'test-lead', 'member')),
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  decided_at TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX crew_join_requests_pending ON crew_join_requests (project_id, member_id) WHERE status = 'pending';
CREATE INDEX crew_join_requests_project ON crew_join_requests (project_id, status);

CREATE TABLE crew_moves (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'stage' CHECK (kind IN ('stage', 'pause', 'close', 'reopen', 'done')),
  from_stage TEXT,
  to_stage TEXT,
  reason TEXT NOT NULL,
  member_id TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX crew_moves_project ON crew_moves (project_id, created_at);

-- residents taking part: a code per project, never a name or contact
CREATE TABLE crew_participants (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  code TEXT NOT NULL,                       -- e.g. P-07
  is_child INTEGER NOT NULL DEFAULT 0,
  consent_how TEXT NOT NULL CHECK (consent_how IN ('written', 'spoken')),
  consent_on TEXT NOT NULL,                 -- date (YYYY-MM-DD)
  parent_consent INTEGER NOT NULL DEFAULT 0,
  retain_until TEXT NOT NULL,               -- date; listed as due for deletion after this
  withdrawn_at TEXT,
  created_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  UNIQUE (project_id, code)
);
CREATE INDEX crew_participants_retain ON crew_participants (retain_until);

-- everything a stage holds: evidence, point-of-view statements, How Might We questions, ideas, prototypes,
-- test rounds and their grid notes, findings, handovers. Kind-specific fields live in data (JSON).
CREATE TABLE crew_items (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('empathise', 'define', 'ideate', 'prototype', 'test', 'implement')),
  kind TEXT NOT NULL
    CHECK (kind IN ('evidence', 'pov', 'hmw', 'idea', 'prototype', 'test_round', 'grid_note', 'finding', 'handover')),
  body TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL DEFAULT '{}',
  parent_id TEXT REFERENCES crew_items (id) ON DELETE CASCADE,
  participant_id TEXT REFERENCES crew_participants (id) ON DELETE CASCADE,
  member_id TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  hidden_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX crew_items_project ON crew_items (project_id, stage);

-- links between items: a POV to the evidence behind it, an idea to its HMW
CREATE TABLE crew_item_links (
  from_id TEXT NOT NULL REFERENCES crew_items (id) ON DELETE CASCADE,
  to_id TEXT NOT NULL REFERENCES crew_items (id) ON DELETE CASCADE,
  PRIMARY KEY (from_id, to_id)
);

CREATE TABLE crew_votes (
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  item_id TEXT NOT NULL REFERENCES crew_items (id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  dots INTEGER NOT NULL CHECK (dots BETWEEN 1 AND 3),
  PRIMARY KEY (project_id, round, item_id, member_id)
);

-- the weekly rhythm: what we learned, decided, do next, and who we need
CREATE TABLE crew_playbacks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES crew_projects (id) ON DELETE CASCADE,
  member_id TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  stage TEXT NOT NULL,
  learned TEXT NOT NULL DEFAULT '',
  decided TEXT NOT NULL DEFAULT '',
  next TEXT NOT NULL DEFAULT '',
  role_wanted TEXT CHECK (role_wanted IS NULL OR role_wanted IN ('interviewer', 'note-taker', 'maker', 'test-lead', 'member')),
  hidden_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  is_demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX crew_playbacks_created ON crew_playbacks (created_at DESC);

-- one-time email links (confirm an address, or sign in on a new device); only the SHA-256 of the token is kept
CREATE TABLE crew_signin_tokens (
  token_hash TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('confirm', 'signin')),
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX crew_signin_tokens_email ON crew_signin_tokens (email, created_at);

-- reports can now point at project items and playbacks too. SQLite can't change a CHECK, so rebuild the table.
CREATE TABLE crew_reports_new (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reporter_id TEXT NOT NULL REFERENCES crew_members (id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'feedback', 'item', 'playback')),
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
