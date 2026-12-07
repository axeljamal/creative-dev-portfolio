-- Real data only. Removes every sample (is_demo = 1) row: the made-up members, deck posts, playtest wave and
-- feedback, reports and sample projects (their notes, votes, moves, participants and playbacks go with them).
-- Then puts the six suggested projects on the board as real, open projects: real Brighton and Hove problems with
-- sources (src/crew/logic/suggestions.ts), at Empathise, with no lead yet. The first maker to join leads.
-- Real rows (is_demo = 0) are not touched.

DELETE FROM crew_reports WHERE is_demo = 1;
DELETE FROM crew_playbacks WHERE is_demo = 1;
DELETE FROM crew_items WHERE is_demo = 1;
DELETE FROM crew_participants WHERE is_demo = 1;
DELETE FROM crew_join_requests WHERE is_demo = 1;
DELETE FROM crew_moves WHERE is_demo = 1;
DELETE FROM crew_projects WHERE is_demo = 1;
DELETE FROM crew_feedback WHERE is_demo = 1;
DELETE FROM crew_waves WHERE is_demo = 1;
DELETE FROM crew_posts WHERE is_demo = 1;
DELETE FROM crew_members WHERE is_demo = 1;

INSERT INTO crew_projects (id, title, hill, challenge, area, kind, participation, stage, status, lead_id, is_demo, suggestion_id) VALUES
  ('sug-fresh-food', 'Fresh food close to home', 'Families in Moulsecoomb can buy fresh fruit and vegetables within a short walk, at a price they can afford.', 'The city''s 2025-30 food plan says food poverty has soared because of the cost of living. In some areas poor transport and few large supermarkets make fresh food hard to get. Source: Brighton & Hove Food Strategy Action Plan 2025-30.', 'Moulsecoomb and Whitehawk', 'community', 'involve', 'empathise', 'active', NULL, 0, 'fresh-food'),
  ('sug-room-to-grow', 'Room to grow: families in temporary accommodation', 'Children living in temporary accommodation have a quiet place nearby to do homework most evenings.', '2,294 households were in temporary accommodation on 30 June 2026, 18.3 per 1,000 households against 5.5 across England. 953 of them have children: 1,679 children in all. Source: MHCLG homelessness live tables, Apr–Jun 2026.', 'Brighton & Hove', 'community', 'co-design', 'empathise', 'active', NULL, 0, 'room-to-grow'),
  ('sug-not-on-my-own', 'Not on my own: older people living alone', 'An older person living alone can find a friendly weekly meet-up they can reach without a car.', '38% of residents aged 66 and over live alone (13,875 people in 2021), against 31% across England. Source: Brighton & Hove JSNA, August 2025.', 'Hollingbury and Woodingdean', 'community', 'co-design', 'empathise', 'active', NULL, 0, 'not-on-my-own'),
  ('sug-safer-walk', 'A safer walk to school', 'Parents and children on one street can name a route to school they feel safe walking.', 'In 2025 the city had 216.9 people killed or seriously injured on its roads per billion vehicle miles (167 people), more than twice the England rate of 89.6. Source: OHID Fingertips, road casualties (DfT STATS19).', 'Brighton & Hove', 'community', 'involve', 'empathise', 'active', NULL, 0, 'safer-walk'),
  ('sug-warm-winter', 'Warm and well this winter', 'People who can''t afford to heat their home know where a warm, welcoming space is open near them this week.', '10.9% of households (14,143) were in fuel poverty in 2024, against 9.9% across England and 8.2% across the South East. Source: DESNZ sub-regional fuel poverty, 2026 report (2024 data).', 'Brighton & Hove', 'community', 'consult', 'empathise', 'active', NULL, 0, 'warm-winter'),
  ('sug-good-neighbours', 'Good neighbours: students and residents', 'Students and residents on the same street know each other''s names and how to sort out a problem.', 'People aged 19 to 22 make up 10% of the city (27,250), twice the England share of 5%, so many streets mix students and long-time residents. Source: Brighton & Hove JSNA, August 2025.', 'Brighton & Hove', 'community', 'co-produce', 'empathise', 'active', NULL, 0, 'good-neighbours');
