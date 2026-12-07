-- Projects started from a suggested project (src/crew/logic/suggestions.ts) remember which one,
-- so the next maker is pointed at the project under way instead of starting a copy.
ALTER TABLE crew_projects ADD COLUMN suggestion_id TEXT;
CREATE INDEX crew_projects_suggestion ON crew_projects (suggestion_id, is_demo) WHERE suggestion_id IS NOT NULL;

-- the two sample projects built on suggested problems point at them
UPDATE crew_projects SET suggestion_id = 'room-to-grow' WHERE id = 'demo-p01' AND is_demo = 1;
UPDATE crew_projects SET suggestion_id = 'not-on-my-own' WHERE id = 'demo-p02' AND is_demo = 1;
