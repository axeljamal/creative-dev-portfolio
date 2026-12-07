-- Pinisi Yard as a real project in The Crew, led by the game's creator.
-- Run after the creator has joined and been marked role = 'creator' (done by email in a one-off command, so the
-- address never sits in the repo). If there is no creator, nothing is inserted: the project is never left
-- leaderless, where the first maker to join would take it.
-- Everything here comes from what exists: the game's own description and its open playtest wave (wave-yard-01).

INSERT OR IGNORE INTO crew_projects (id, title, hill, challenge, area, kind, participation, stage, status, lead_id, wave_id, is_demo)
SELECT 'pinisi-yard', 'Pinisi Yard',
  'Players can build a wooden pinisi from parts, paint it with batik motifs and race it round two islands.',
  'Pinisi Yard 0.1 is open for playtesting: players build a boat from the parts in the yard, paint it and launch it. What is fun, and what gets in the way?',
  'Online', 'game', 'consult', 'test', 'active', m.id,
  (SELECT id FROM crew_waves WHERE id = 'wave-yard-01'), 0
FROM crew_members m WHERE m.role = 'creator' AND m.is_demo = 0 AND m.removed_at IS NULL
ORDER BY m.created_at LIMIT 1;

INSERT OR IGNORE INTO crew_project_members (project_id, member_id, role)
SELECT p.id, p.lead_id, 'lead' FROM crew_projects p WHERE p.id = 'pinisi-yard' AND p.lead_id IS NOT NULL;
