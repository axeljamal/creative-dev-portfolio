-- Team tools on top of the default Design Thinking stages (src/crew/logic/canvas.ts). A team switches a tool on in
-- crew_teams.tools (a JSON list); the first is "vpc", the Value Proposition Canvas, for brighter.ai.
-- One canvas is one customer group, kept on the team page or on a project the team runs.

ALTER TABLE crew_teams ADD COLUMN tools TEXT NOT NULL DEFAULT '[]';

CREATE TABLE crew_canvases (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES crew_teams (id) ON DELETE CASCADE,
  project_id TEXT REFERENCES crew_projects (id) ON DELETE SET NULL, -- NULL: the team's own, private to the team
  segment TEXT NOT NULL,                                            -- the customer group
  created_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX crew_canvases_team ON crew_canvases (team_id);
CREATE INDEX crew_canvases_project ON crew_canvases (project_id);

CREATE TABLE crew_canvas_items (
  id TEXT PRIMARY KEY,
  canvas_id TEXT NOT NULL REFERENCES crew_canvases (id) ON DELETE CASCADE,
  box TEXT NOT NULL CHECK (box IN ('jobs', 'pains', 'gains', 'products', 'relievers', 'creators')),
  body TEXT NOT NULL,
  top INTEGER NOT NULL DEFAULT 0,                                   -- marked as mattering most
  answers TEXT REFERENCES crew_canvas_items (id) ON DELETE SET NULL, -- a reliever's pain or a creator's gain
  created_by TEXT REFERENCES crew_members (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX crew_canvas_items_canvas ON crew_canvas_items (canvas_id);
