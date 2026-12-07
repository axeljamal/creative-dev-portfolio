// Suggested projects: real Brighton and Hove problems, each shown at one of the six stages as an example
// of what that stage looks like. Every figure comes from a published source, kept with it.
// Research notes: ~/research_notes/Design Thinking stages for teams/brighton_hove_community.md
import type { StageKey } from "./projects";

export type Suggestion = {
  id: string;
  stage: StageKey; // the stage this suggestion is shown at
  title: string;
  area: string;
  problem: string; // the real problem, with its figure
  source: { label: string; url: string };
  hill: string; // a goal the team could start from
  example: string; // what the team would have at this stage
  challenge: string; // fills the start form: the problem and where it comes from
};

const JSNA = {
  label: "Brighton & Hove JSNA, August 2025",
  url: "https://www.brighton-hove.gov.uk/sites/default/files/2025-08/BH%20JSNA%20executive%20summary%20August%202025.pdf",
};

const make = (s: Omit<Suggestion, "challenge">): Suggestion => ({ ...s, challenge: `${s.problem} Source: ${s.source.label}.` });

export const SUGGESTIONS: Suggestion[] = [
  make({
    id: "fresh-food",
    stage: "empathise",
    title: "Fresh food close to home",
    area: "Moulsecoomb and Whitehawk",
    problem:
      "The city's 2025-30 food plan says food poverty has soared because of the cost of living. In some areas poor transport and few large supermarkets make fresh food hard to get.",
    source: {
      label: "Brighton & Hove Food Strategy Action Plan 2025-30",
      url: "https://democracy.brighton-hove.gov.uk/documents/s204814/Brighton%20and%20Hove%20Food%20Strategy%20Action%20Plan%202025-30.pdf",
    },
    hill: "Families in Moulsecoomb can buy fresh fruit and vegetables within a short walk, at a price they can afford.",
    example: "The team listens first: they help at a community meal, talk to people shopping, and fill the empathy map with what people say, think, do and feel.",
  }),
  make({
    id: "room-to-grow",
    stage: "define",
    title: "Room to grow: families in temporary accommodation",
    area: "Brighton & Hove",
    problem:
      "About 2,150 households were in temporary accommodation at the end of November 2025, around 40% of them with children. Children often have no room to play or study.",
    source: {
      label: "Brighton & Hove Homelessness and Rough Sleeping Strategy 2025-30",
      url: "https://www.brighton-hove.gov.uk/housing/housing-strategies-policies-reports-and-other-supporting-documents/homelessness-and-rough-sleeping-strategy-2025-2030",
    },
    hill: "Children living in temporary accommodation have a quiet place nearby to do homework most evenings.",
    example: "The team turns what they heard into one sentence about one person and what they need, then asks a “How might we…” question.",
  }),
  make({
    id: "not-on-my-own",
    stage: "ideate",
    title: "Not on my own: older people living alone",
    area: "Hollingbury and Woodingdean",
    problem: "38% of residents aged 66 and over live alone (13,875 people in 2021), against 31% across England.",
    source: JSNA,
    hill: "An older person living alone can find a friendly weekly meet-up they can reach without a car.",
    example: "The team comes up with many ideas, such as a lunch club, a street connector or a phone buddy, then votes with dots and picks one.",
  }),
  make({
    id: "safer-walk",
    stage: "prototype",
    title: "A safer walk to school",
    area: "Brighton & Hove",
    problem:
      "In 2023 the city had 203 people killed or seriously injured on its roads per billion vehicle miles, more than twice the England rate of 92.",
    source: JSNA,
    hill: "Parents and children on one street can name a route to school they feel safe walking.",
    example: "The team makes a cheap first version to try, like a paper map of one route, and walks it once with a few families.",
  }),
  make({
    id: "warm-winter",
    stage: "test",
    title: "Warm and well this winter",
    area: "Brighton & Hove",
    problem: "13.2% of households (16,527) were in fuel poverty in 2022, against 9.7% across the South East.",
    source: JSNA,
    hill: "People who can't afford to heat their home know where a warm, welcoming space is open near them this week.",
    example: "The team tries its warm-space guide with real visitors, asks a few set questions, and decides what to keep and what to change.",
  }),
  make({
    id: "good-neighbours",
    stage: "implement",
    title: "Good neighbours: students and residents",
    area: "Brighton & Hove",
    problem: "People aged 19 to 22 make up 10% of the city (27,250), twice the England share of 5%, so many streets mix students and long-time residents.",
    source: JSNA,
    hill: "Students and residents on the same street know each other's names and how to sort out a problem.",
    example: "The team hands over what works, say a welcome pack, to a residents' group and the students' union, and thanks everyone who took part.",
  }),
];
