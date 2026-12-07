-- Demo projects for The Crew, so the projects pages and the team view have something to show before real makers
-- arrive. Every row is is_demo = 1 and uses the demo members from 0004; signed-out visitors and real members never
-- see them (members only see projects matching their own is_demo).
-- Residents appear as adult codes only (P-01 ...), never names. The figures in the challenges are the council's.
-- demo-p02's latest activity is 16 days old, so the team view shows one stalled project.
--
-- To remove every demo project row (items, links, votes, moves, members, requests, participants and playbacks
-- cascade with their project):
--   DELETE FROM crew_projects WHERE is_demo = 1;
--   UPDATE crew_members SET is_maker = 0 WHERE is_demo = 1;

UPDATE crew_members SET is_maker = 1, skills = 'User interviews, Figma', wants = 'Something useful near home'
  WHERE id IN ('demo-m01', 'demo-m02', 'demo-m04', 'demo-m06', 'demo-m08', 'demo-m09', 'demo-m10', 'demo-m11');

INSERT INTO crew_projects (id, created_at, updated_at, title, hill, challenge, area, kind, participation, stage, lead_id, vote_round, wave_id, is_demo) VALUES
  ('demo-p01', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'),
   'Room to grow: families in temporary accommodation',
   'Families in temporary accommodation can find a quiet place for children to play and do homework within a short walk.',
   'Children in temporary accommodation often have no room to play or study, and families move often. About 2,150 households were in temporary accommodation in November 2025, around 40% with children (Brighton & Hove City Council).',
   'Brighton & Hove', 'community', 'involve', 'define', 'demo-m08', 1, NULL, 1),
  ('demo-p02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-16 days'),
   'Not on my own: older people living alone',
   'An older person living alone in Hove can find a friendly weekly meet-up they can reach without a car.',
   'Many older people here go days without a conversation, and winter makes it worse. 38% of residents aged 66 and over live alone (Brighton & Hove JSNA, August 2025).',
   'Hove', 'community', 'co-design', 'ideate', 'demo-m01', 1, NULL, 1),
  ('demo-p03', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'),
   'Harbour quest',
   'A new player can build and launch their first boat in Pinisi Yard in under ten minutes without help.',
   'First-time players get lost between the parts tray and the slipway. The first playtest wave says the launch step is hard to find.',
   'Brighton & Hove', 'game', 'consult', 'test', 'demo-m06', 1, 'demo-wave-01', 1);

INSERT INTO crew_project_members (project_id, member_id, role, joined_at) VALUES
  ('demo-p01', 'demo-m08', 'lead',        strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-9 days')),
  ('demo-p01', 'demo-m10', 'interviewer', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 days')),
  ('demo-p01', 'demo-m06', 'note-taker',  strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')),
  ('demo-p02', 'demo-m01', 'lead',        strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 days')),
  ('demo-p02', 'demo-m02', 'interviewer', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-22 days')),
  ('demo-p02', 'demo-m04', 'maker',       strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-18 days')),
  ('demo-p03', 'demo-m06', 'lead',        strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days')),
  ('demo-p03', 'demo-m09', 'test-lead',   strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 days')),
  ('demo-p03', 'demo-m11', 'maker',       strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days'));

INSERT INTO crew_join_requests (id, project_id, member_id, role, note, status, created_at, is_demo) VALUES
  ('demo-r01', 'demo-p01', 'demo-m09', 'maker', 'I can build a simple map page.', 'pending', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1);

INSERT INTO crew_moves (id, project_id, kind, from_stage, to_stage, reason, member_id, created_at, is_demo) VALUES
  ('demo-mv01', 'demo-p01', 'stage', 'empathise', 'define', 'Six conversations with parents and two with a family support worker: the same need keeps coming up.', 'demo-m08', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 days'), 1),
  ('demo-mv02', 'demo-p02', 'stage', 'empathise', 'define', 'We heard from eight people at two lunch clubs.', 'demo-m01', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-20 days'), 1),
  ('demo-mv03', 'demo-p02', 'stage', 'define', 'ideate', 'Our question passes all five checks.', 'demo-m01', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-18 days'), 1),
  ('demo-mv04', 'demo-p03', 'stage', 'empathise', 'define', 'The playtest themes are clear enough.', 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 days'), 1),
  ('demo-mv05', 'demo-p03', 'stage', 'define', 'ideate', 'One question: how might we make launching obvious?', 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-4 days'), 1),
  ('demo-mv06', 'demo-p03', 'stage', 'ideate', 'prototype', 'Chose the glowing slipway.', 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days'), 1),
  ('demo-mv07', 'demo-p03', 'stage', 'prototype', 'test', 'Trial run with two of us went fine.', 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 days'), 1);

INSERT INTO crew_participants (id, project_id, code, is_child, consent_how, consent_on, parent_consent, retain_until, created_by, created_at, is_demo) VALUES
  ('demo-pt01', 'demo-p01', 'P-01', 0, 'written', date('now', '-8 days'), 0, date('now', '+357 days'), 'demo-m10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-8 days'), 1),
  ('demo-pt02', 'demo-p01', 'P-02', 0, 'spoken',  date('now', '-7 days'), 0, date('now', '+358 days'), 'demo-m10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days'), 1),
  ('demo-pt03', 'demo-p02', 'P-01', 0, 'written', date('now', '-22 days'), 0, date('now', '+343 days'), 'demo-m02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-22 days'), 1),
  ('demo-pt04', 'demo-p02', 'P-02', 0, 'written', date('now', '-21 days'), 0, date('now', '+344 days'), 'demo-m02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-21 days'), 1),
  ('demo-pt05', 'demo-p03', 'P-01', 0, 'written', date('now', '-2 days'), 0, date('now', '+363 days'), 'demo-m09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 days'), 1);

INSERT INTO crew_items (id, project_id, stage, kind, body, data, parent_id, participant_id, member_id, created_at, is_demo) VALUES
  -- Room to grow: an empathy map, then a point of view and a question
  ('demo-i01', 'demo-p01', 'empathise', 'evidence', '“There''s nowhere for her to do homework. The bed is the table.”', '{"quadrant":"says","source":"interview","url":""}', NULL, 'demo-pt01', 'demo-m10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-8 days'), 1),
  ('demo-i02', 'demo-p01', 'empathise', 'evidence', 'Worries the children will fall behind at school after each move.', '{"quadrant":"thinks","source":"interview","url":""}', NULL, 'demo-pt02', 'demo-m10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days'), 1),
  ('demo-i03', 'demo-p01', 'empathise', 'evidence', 'Takes the children to the library after school most days, until it closes.', '{"quadrant":"does","source":"observation","url":""}', NULL, 'demo-pt01', 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-6 days'), 1),
  ('demo-i04', 'demo-p01', 'empathise', 'evidence', 'Embarrassed to invite friends over.', '{"quadrant":"feels","source":"interview","url":""}', NULL, 'demo-pt02', 'demo-m10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 days'), 1),
  ('demo-i05', 'demo-p01', 'define', 'pov', 'A parent in temporary accommodation needs a quiet place nearby for their children to study because the room they live in has no space for it', '{"user":"A parent in temporary accommodation","need":"a quiet place nearby for their children to study","insight":"the room they live in has no space for it"}', NULL, NULL, 'demo-m08', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  ('demo-i06', 'demo-p01', 'define', 'hmw', 'How might we help families find a warm, quiet place for homework within a short walk?', '{"checks":[true,true,true,true,false]}', NULL, NULL, 'demo-m08', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  -- Not on my own: evidence, a question, ideas under it
  ('demo-i11', 'demo-p02', 'empathise', 'evidence', '“Some weeks the only person I talk to is the bus driver.”', '{"quadrant":"says","source":"interview","url":""}', NULL, 'demo-pt03', 'demo-m02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-22 days'), 1),
  ('demo-i12', 'demo-p02', 'empathise', 'evidence', 'Stopped going to the lunch club when the bus route changed.', '{"quadrant":"does","source":"interview","url":""}', NULL, 'demo-pt04', 'demo-m02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-21 days'), 1),
  ('demo-i13', 'demo-p02', 'define', 'hmw', 'How might we make it easy to get to a weekly meet-up without a car?', '{"checks":[true,true,true,true,true]}', NULL, NULL, 'demo-m01', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-19 days'), 1),
  ('demo-i14', 'demo-p02', 'ideate', 'idea', 'A walking buddy rota from the same street', '{}', 'demo-i13', NULL, 'demo-m04', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-17 days'), 1),
  ('demo-i15', 'demo-p02', 'ideate', 'idea', 'Hold the meet-up at the stop where the old bus route ends', '{}', 'demo-i13', NULL, 'demo-m02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-17 days'), 1),
  ('demo-i16', 'demo-p02', 'ideate', 'idea', 'A printed map of meet-ups by bus route, left at GP surgeries', '{}', 'demo-i13', NULL, 'demo-m01', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-16 days'), 1),
  -- Harbour quest: a prototype, a test round, the grid and a finding
  ('demo-i21', 'demo-p03', 'prototype', 'prototype', 'Glowing slipway after the hull is complete', '{"steps":["Open the yard","Pick a hull","Add a mast","Add a sail","The slipway glows","Drag the boat to it","Launch"],"fidelity":"working","link":"/yard/","question":"Can a new player launch without being told how?","trialRun":true}', NULL, NULL, 'demo-m11', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days'), 1),
  ('demo-i22', 'demo-p03', 'test', 'test_round', 'First round with new players', '{"date":"' || date('now', '-1 days') || '","participants":5,"questions":["Launched without help?","Under ten minutes?"]}', NULL, NULL, 'demo-m09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  ('demo-i23', 'demo-p03', 'test', 'grid_note', 'Spotted the glow straight away and dragged the boat over.', '{"cell":"likes","answers":[true,true]}', 'demo-i22', 'demo-pt05', 'demo-m09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  ('demo-i24', 'demo-p03', 'test', 'grid_note', 'Asked whether the sail has to be on before launching.', '{"cell":"questions","answers":[true,false]}', 'demo-i22', NULL, 'demo-m09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  ('demo-i25', 'demo-p03', 'test', 'finding', 'The glow works; the order of parts is still unclear.', '{"decision":"change"}', NULL, NULL, 'demo-m06', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1);

INSERT INTO crew_item_links (from_id, to_id) VALUES ('demo-i05', 'demo-i01'), ('demo-i05', 'demo-i04');

INSERT INTO crew_votes (project_id, round, item_id, member_id, dots) VALUES
  ('demo-p02', 1, 'demo-i14', 'demo-m01', 2), ('demo-p02', 1, 'demo-i15', 'demo-m01', 1),
  ('demo-p02', 1, 'demo-i15', 'demo-m02', 3),
  ('demo-p02', 1, 'demo-i14', 'demo-m04', 1), ('demo-p02', 1, 'demo-i16', 'demo-m04', 2);

INSERT INTO crew_playbacks (id, project_id, member_id, stage, learned, decided, next, role_wanted, created_at, is_demo) VALUES
  ('demo-pb01', 'demo-p01', 'demo-m08', 'define', 'Homework space matters more to parents than play space.', 'Focus the question on a quiet place to study.', 'Check the question against all five tests.', 'maker', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1),
  ('demo-pb02', 'demo-p02', 'demo-m01', 'ideate', 'Transport, not interest, keeps people away.', 'Ideas must work without a car.', 'Dot vote, then choose one to try.', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-16 days'), 1),
  ('demo-pb03', 'demo-p03', 'demo-m06', 'test', 'The glowing slipway gets people launching.', 'Keep the glow; change how parts are ordered.', 'A second round with five new players.', 'test-lead', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 days'), 1);
