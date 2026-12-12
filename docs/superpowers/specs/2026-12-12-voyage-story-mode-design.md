# The Voyage of Sawérigading: story mode on a new sea-road map

Date: 2026-12-12. Status: draft for Axelle's approval.
Builds on: `2026-11-24-sailing-race-design.md` (the Regatta), the business report "Pinisi Regatta: market, business and plan"
(claude.ai/artifact/DM9ZqVCAhwfnrbAQBT46mu) and the La Galigo research in `~/Apps/la-galigo`.

## Intent

A story mode for the sailing game. Sawérigading sails the Wélenréng from Luwuq to Cina to find I Wé Cudaiq. On the way
seven sea lords bar his road, as in the epic (Kern 1939 pp. 172–176). Each meeting is a **race duel**, not a fight: you win
by outsailing the rival. The epic gives every meeting the same shape. The lookout sees a ship, La Pananrang asks who he is,
explains the voyage is peaceful and offers a ransom. The rival refuses. That shape becomes the game's loop: card, ransom
refused, duel, result.

**Why:** the La Galigo art (18 character cards, film v9) becomes the playable heart of the commercial sailing game. The
business plan puts a Steam release near 7 Dec 2027; the story mode is what sets it apart from other sailing games.
Axelle chose race duels over sea combat, and the full sea-road map (option B) over reusing the Dua Pulau islands.

## Goals

- Seven duel chapters, plus a prologue (setting out from Luwuq) and an ending (arrival at Cina). Each chapter has its own
  sea area, time of day, wind and rival ship.
- Every chapter carries one rule taken from the text (table below), so the meetings feel different, not just harder.
- The 18 cards in `~/Apps/la-galigo/art/voyage-cards/set-flat/` are the story art: before and after each duel, and in a
  "who's aboard" gallery of crew and rivals.
- The player sails the Wélenréng: the 3D ship already in the Dua Pulau world (film panel 12, three gold masts as Axelle chose).
- Phone and desktop, web first (Easy and Sailing modes as in the Regatta), later packaged for Steam.
- Live at **voyage.collective.eu.com**.
- Progress saves locally. Each chapter keeps your best time and a ghost.

## Non-goals

- No combat, boarding, beheading or killing on screen. The epic's violence (heads hung at the ship's side) is not shown or
  told. A lost duel is simply "he bars your way": you retry.
- No weapons mechanics.
- No Pip, no Windfall, no Dua Pulau town, no brick/LEGO look in this mode.
- No online play, accounts or payments in this design (the business plan's later phases).
- Not a full retelling of the epic: only episodes 18–20 (felling, voyage, arrival).

## Anti-goals (a failure even if it works)

- **Anything random.** Every person, ship, object and event comes from a reference (Kern, Pelras, the edition, film v9, the
  Gallery). Each line of story text keeps its source in the data. Where we chose a look the text does not give (faces and
  colours of cards 09–17, the sky lord's dress), it is recorded as our choice (README in voyage-cards).
- Treating La Galigo as a fantasy backdrop. It is Bugis communal heritage (Mendila 2024). Credits name the manuscript
  (NBG 188, Colliq Pujié) and the Bugis people, as the film does.
- The sensitive material made visible: the twins' forbidden love is said once and gently (he may not marry his twin; she
  tells him of a cousin in Cina who looks like her); no dead man's skin disguise; no slur. The black-clad crew of chapter 4
  read as mourners in black, not as dark-skinned people.
- A world that runs badly on a mid-range phone.

## Constraints

- Code: the creative-dev-portfolio repo (Vite, React 19, TypeScript, three.js 0.180), in `src/voyage/` beside `src/race/`,
  so it reuses the race engine.
- Hosting: its own Vite entry and build, deployed as its own Cloudflare Worker (static assets) on the custom domain
  `voyage.collective.eu.com`. The zone is already on Cloudflare (it serves `brighton-ai.collective.eu.com`). Not under
  axelle.marea-dvipa.uk, so the game stands as its own product.
- **The island terrain is global today.** `dua-pulau/world/terrain.ts` holds a module-level `ISLANDS` list of two islands, and
  `heightAt` (used by the hull, the pilot, the rivals and the shore) reads it; `buildIsles` builds the whole Dua Pulau town.
  A new map needs a seascape the world can be given, without changing the home page's world or the Regatta.
- Reuse the Regatta's rules where possible: `rules/wind.ts` (polar model), `rules/course.ts` (marks, rounding rays,
  progress), `rules/race.ts` (phases, countdown, order), `rules/rivals.ts` (`Rival` with pace / wide / stand, its helms),
  `rules/ghost.ts`, `rules/store.ts`, `rules/bump.ts` (the `onBump` hook).
- The stage already has a day clock (`stage.ts`, DAY_S / NIGHT_S), so night chapters use the existing lighting.
- No outside cultural review (Axelle, 2026-12-12: "no need bugis adviser, we created this english version"). The game is
  our own English version of the story; credits still name the manuscript and the Bugis people. It can go live free as soon
  as a chapter is ready.

## Approaches considered

| | What | Trade-off |
|---|---|---|
| A | Voyage chapters inside the Regatta, on the Dua Pulau waters | Quickest (2–3 weeks), but the sea is the wrong place |
| **B (chosen)** | **A new sea-road map: each chapter in its own sea area along a chart from Luwuq to Cina** | **Truest to the story and the strongest Steam version; 6–10 weeks** |
| C | Rename the Cup's three rivals as epic rivals | About a week, but only three meetings, so the arc is lost |

Axelle chose B on 2026-12-12.

## The story

| Step | Kern | Place on the chart | Time, wind | Rival and ship | The rule from the text |
|---|---|---|---|---|---|
| Prologue | ep. 18; p. 172 | Luwuq, the river mouth | Morning, light | None | Learn to sail the Wélenréng out of Luwuq. Wé Tenriabéng's farewell card (amulets and ring, card 02). |
| 1 | p. 172 | Open sea, seven days out | Day, steady | Banynyaq Paguling of Majapahit (card 14) | The first duel, a short course. |
| 2 | p. 173 | Off a coast | Dawn | La Tuppu Soloq To Apung (15) and "a numerous fleet" | His fleet lines the course. Only the captain must be beaten; the other boats are obstacles. |
| 3 | p. 173 n.3 | Jawa ri Lauq | Daybreak | La Tuppu Gellang (16); his sisters aboard | La Pananrang reminds him Luwuq once beat his father. A longer course. |
| 4 | pp. 173–174 | Open water | Night | La Togeng Tana (05), the black ship | Night race against a ship you can barely see; its sails show only against the moon. |
| 5 | p. 174 | Off Jawa ri Aseq | Daybreak | La Tenripulang (06), "white blood" | **Do not touch him first.** A first bump from you costs time (La Ma'saguni was scolded for striking first). |
| 6 | pp. 174–176 | Near Malaka | Midnight to noon | La Tenrinyiwiq on the *wakka tana* (07) | The land-ship is a huge mark you must round. You cannot win alone: halfway, La Punna Langiq comes down the rainbow (08) and the wind turns your way. |
| 7 | pp. 176–177 | Near Cina | Midnight | Settia Bonga (17), Wé Cudaiq's betrothed | A race through the dark to the coast of Cina. **Kern p. 177 is missing from our scan**; it must be read before this chapter's text is written. |
| Ending | pp. 177–178 | Cina, below La Tanété | Evening | None | La Dunrung Sereng (18) flies ahead to see Wé Cudaiq (03); the Wélenréng comes in to Cina. |

The crew appear on the cards and in the gallery: La Pananrang (09) speaks at every meeting, Panrita Ugiq (10),
La Ma'saguni (11), Jemmu ri Cina (12), and the lookout I La Gongko (13), who sights each rival.

Each chapter: **lookout card** (I La Gongko sees a sail) → **meeting card** (the rival's card; La Pananrang's offer and the
refusal in 2–4 short lines, each with its source) → **duel** → **result card** (win: the rival yields and the road opens;
lose: retry). Plain English with Bugis names.

## The map

- A **chart screen**: an illustrated sea road from Luwuq to Cina in the style of the film's map (`map/v6`), with a stop per
  chapter. Finished stops show the best time; the next one glows. The chart is a picture, not 3D.
- **One sea area per chapter**, loaded on its own, not one continuous ocean (phones). A sea area is data: islands (position,
  radius, height, shore type), rocks, the course (start, marks, finish), wind (from, speed, seed), time of day, and the rival
  ship(s).
- The chart follows the epic, not a modern atlas. The research places Cina in the Bugis heartland (La Tanété near Sengkang);
  Majapahit, Jawa ri Lauq and Malaka are drawn as the epic's places, not as real coastlines.

## Engine work

1. **A seascape the world can be handed.** Put the island list behind a setter (or pass a seascape to the world) so
   `heightAt` reads the current seascape. Dua Pulau stays the default; the home page and the Regatta do not change. Tests show
   the Regatta's fixtures give the same heights as before.
2. **A lean sea-area builder**: water, sky, islands with beaches and trees, rocks. No town, huts or pier.
3. **The Wélenréng** (player): the existing `buildWelenrengShip()` (see "Settled" below), given handling stats like the yard
   boats (`yard/design.ts` handling()).
4. **Rival ships**: Banynyaq Paguling's plain-sailed ship; La Tuppu Soloq's fleet (cheap boats); La Tuppu Gellang's ship; the
   black ship; La Tenripulang's white-sailed ship; the land-ship (big, slow, mostly still, with tamarind trees, a cockpit and a
   palace; a mark and an obstacle); Settia Bonga's ship.
5. **Duel race**: `createRace` with the player and one rival (plus non-racing fleet boats in chapter 2). Each rival's pace,
   wide and stand rise chapter by chapter.
6. **Chapter rules** as small hooks: first-touch penalty (chapter 5, via `onBump`); the wind turning from a given leg
   (chapter 6, a second wind field); night (chapters 4, 6, 7, via the stage clock).
7. **Rainbow descent**: a short scripted moment in chapter 6 (rainbow arc, light, card 08), not a cutscene system.
8. **Story cards**: React overlays like the Regatta's `Card.tsx`. Story text lives in one data file, with a source per line.
9. **Save**: chapter reached, best time and ghost per chapter, through `rules/store.ts`.
10. **Sound**: the I La Galigo theme from the Lab for the chart and cards; the Regatta's sea sounds in duels.
11. **Deploy**: a wrangler config for the voyage Worker with the `voyage.collective.eu.com` custom domain.

## Settled after the builder check (2026-12-12)

- **The Wélenréng is the existing model**, `buildWelenrengShip()` in `dua-pulau/world/galigo.ts`: Axelle already chose the
  painting's three gold masts over the text's tripod mast. Engine item 3 becomes giving that model the yard handling stats,
  not building a new ship. (Card 04 shows four masts; the 3D ship keeps her approved three.) *Already decided by Axelle.*
- **Rival ships** reuse `buildWarBoat()` (film painting 10b, the seven fleets) for Banynyaq Paguling, La Tuppu Soloq's fleet,
  La Tuppu Gellang and Settia Bonga, each in its own cloth colours from its card. The black ship (card 05) is the war boat
  all in black; La Tenripulang's (card 06) with white sails; the land-ship (card 07) is the one new model. *Our call.*
- **Chapter 7** is built (sea area and duel), with its story text held back until Kern p. 177 is read (the Leiden scan of
  the catalogue). *Our call.*
- **Story text**: Claude drafts every line from Kern with its source; Axelle approves each chapter's text before it goes
  live. *Our call.*
- **Chapter 6**: before the rainbow the rival cannot be caught (his pace is set above the Wélenréng's); the wind turns at a
  fixed leg, when La Punna Langiq comes down, and from then he can be beaten. Fleet tests check both halves. *Our call.*

## Testing

As the Regatta: pure rules under vitest (seascape heights, chapter rules, duel results, save), and fleet tests that each
chapter's rival can finish its course in Easy and Sailing. Play on a real phone before each chapter is called done.

## Left to the builder

Course layouts and island shapes per sea area (within the table); the rivals' numbers; the Wélenréng's handling numbers;
how the chart is drawn (one painted image, or SVG over the film map); card layout; file structure under `src/voyage/`.
