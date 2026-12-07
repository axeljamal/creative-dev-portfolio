-- brighter.ai as a team in The Crew, led by the creator (run after the creator is marked role = 'creator').
-- Name, line and look come from the brighter.ai visual identity, Pier Pop v1: Seaside Cream ground, Ink text and
-- outlines, Sun Yellow fills and buttons, Pier Pink accents (fills only, never text on cream), Bricolage Grotesque
-- display and body, Space Mono labels, 3px outlines, hard offset shadows. The ".ai" tag always travels with the name.
-- If there is no creator, nothing is inserted.

INSERT OR IGNORE INTO crew_teams (id, name, about, theme, tools, created_by, is_demo)
SELECT 'brighter-ai', 'brighter.ai',
  'AI for the independents. We consult, design, build and ship bespoke software and data analytics.',
  '{"ground":"#F3EEE2","ink":"#0E0E0E","accent":"#FFC400","accent2":"#FF3D7F","card":"#FFFFFF","display":"Bricolage Grotesque","mono":"Space Mono","mark":"/teams/brighter-ai-mark.svg","tag":".ai"}',
  '["vpc","icm","chat"]', m.id, 0
FROM crew_members m WHERE m.role = 'creator' AND m.is_demo = 0 AND m.removed_at IS NULL
ORDER BY m.created_at LIMIT 1;

INSERT OR IGNORE INTO crew_team_members (team_id, member_id, role)
SELECT t.id, t.created_by, 'lead' FROM crew_teams t WHERE t.id = 'brighter-ai' AND t.created_by IS NOT NULL;

-- brighter.ai's tools on top of the default stages: the Value Proposition Canvas, the ICM workspace export and the team chat (also switches it on if the team exists)
UPDATE crew_teams SET tools = '["vpc","icm","chat"]' WHERE id = 'brighter-ai';
