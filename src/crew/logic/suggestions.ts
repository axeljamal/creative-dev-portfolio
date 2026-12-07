// Suggested projects: real Brighton and Hove problems, each shown at one of the six stages as an example
// of what that stage looks like. Every figure comes from a published source, kept with it.
// Research notes: ~/research_notes/Design Thinking stages for teams/brighton_hove_community.md
import type { PARTICIPATION, StageKey } from "./projects";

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
  whoFor: string; // the people the project is with
  partners: string[]; // kinds of local group that already work with them
  participation: (typeof PARTICIPATION)[number]; // a sensible starting level of say
  mayIncludeChildren: boolean; // under-18s are likely to take part, so a safeguarding lead comes first
  description: string; // what the project is, in a few sentences
  plan: Record<StageKey, string[]>; // what the team does at each stage
  have: { fact: string; source: { label: string; url: string } }[]; // published figures, each with its source
  needed: {
    what: string;
    how: string;
    where?: { label: string; url: string };
  }[]; // data still to find or collect
};

const JSNA = {
  label: "Brighton & Hove JSNA, August 2025",
  url: "https://www.brighton-hove.gov.uk/sites/default/files/2025-08/BH%20JSNA%20executive%20summary%20August%202025.pdf",
};

const make = (s: Omit<Suggestion, "challenge">): Suggestion => ({
  ...s,
  challenge: `${s.problem} Source: ${s.source.label}.`,
});

export const SUGGESTIONS: Suggestion[] = [
  make({
    id: "fresh-food",
    description:
      "Find out how families in Moulsecoomb and Whitehawk get fresh food today, what gets in the way, and work with them and a local food group on one change they want: a market stall, a shared shopping run, a cooking club or something they suggest.",
    plan: {
      empathise: [
        "Join a community meal, food bank session or pantry shift and listen.",
        "Interview 6 to 10 people about one week of food shopping: where, how they get there, what it costs.",
        "Map the shops and food projects people actually use.",
      ],
      define: [
        "Write one point of view for the group facing the most barriers.",
        "Turn it into one or two “How might we…” questions.",
      ],
      ideate: [
        "Run an ideas session with residents and the food group.",
        "Dot-vote, then choose one idea with a reason.",
      ],
      prototype: [
        "Make the cheapest version to try: a one-off stall, a shared shopping trip, a printed map.",
        "Do a trial run with the team first.",
      ],
      test: [
        "Try it with about five households.",
        "Note what worked and what didn't on the grid, and decide: keep, change or drop.",
      ],
      implement: [
        "Hand it over to the food group or residents who will run it.",
        "Tell everyone who took part what happened.",
      ],
    },
    have: [
      {
        fact: "More than 5,800 people a week needed food support in 2025, 14% more than in 2022. 27% are children and 14% are pensioners.",
        source: {
          label:
            "Brighton & Hove Food Partnership, Emergency Food Network report 2025",
          url: "https://bhfood.org.uk/5800-people-a-week-seek-food-help-in-brighton-hove-new-report/",
        },
      },
      {
        fact: "50 organisations give food support from at least 60 places in the city.",
        source: {
          label:
            "Brighton & Hove Food Partnership, Emergency Food Network report 2025",
          url: "https://bhfood.org.uk/5800-people-a-week-seek-food-help-in-brighton-hove-new-report/",
        },
      },
      {
        fact: "7.6% of residents (2022) live in the areas at highest risk of food insecurity. This measures areas, not how many people go without.",
        source: {
          label: "OHID Fingertips",
          url: "https://fingertips.phe.org.uk/",
        },
      },
    ],
    needed: [
      {
        what: "Which streets have the worst access to food.",
        how: "Download the Priority Places for Food Index for the city's neighbourhoods (free login) and pick out Moulsecoomb and Whitehawk.",
        where: {
          label: "Priority Places for Food Index",
          url: "https://hasp.ac.uk/project/priority-places-for-food-index-la/",
        },
      },
      {
        what: "Where the nearest fresh-food shops are, and how far that is on foot.",
        how: "Filter the Food Standards Agency's open list of food businesses to shops, then walk 1 km from each estate centre and note who sells fresh fruit and veg, and when.",
        where: {
          label: "FSA food hygiene open data",
          url: "https://www.food.gov.uk/uk-food-hygiene-rating-data-api",
        },
      },
      {
        what: "What a basic basket costs locally.",
        how: "Price the same 10 items each month in the estate shops and at the nearest large supermarket. Compare with the ONS national prices.",
        where: {
          label: "ONS shopping prices comparison tool",
          url: "https://www.ons.gov.uk/economy/inflationandpriceindices/articles/shoppingpricescomparisontool/latest",
        },
      },
      {
        what: "How many people in these two areas go short of food.",
        how: "No local figure exists. Ask the Food Partnership for a split by postcode district (BN2 4, BN2 5), and ask a short, anonymous screening question at the pantry or children's centre, with consent.",
        where: {
          label: "Brighton & Hove Food Partnership",
          url: "https://bhfood.org.uk/directory/",
        },
      },
    ],
    whoFor:
      "Families and older people who find it hard to buy fresh food nearby",
    partners: [
      "a food bank, community pantry or community kitchen",
      "a residents' association",
      "a local school or GP surgery",
    ],
    participation: "involve",
    mayIncludeChildren: false,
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
    example:
      "The team listens first: they help at a community meal, talk to people shopping, and fill the empathy map with what people say, think, do and feel.",
  }),
  make({
    id: "room-to-grow",
    description:
      "Work with families living in temporary accommodation, and the services around them, to give children a quiet place to do homework most evenings. That could mean using spaces that already exist, like libraries and homework clubs, better.",
    plan: {
      empathise: [
        "Name a safeguarding lead and check facilitators before meeting any children.",
        "Talk with parents and support workers first; children only with a parent's agreement.",
        "List the places near temporary accommodation where children could study, and when they are open.",
      ],
      define: [
        "Write a point of view for one family's evening.",
        "Ask “How might we…” about the gap between school and bedtime.",
      ],
      ideate: [
        "Gather ideas with parents, support workers and library or school staff.",
        "Choose one to try, with a reason.",
      ],
      prototype: [
        "Try a small version, like a weekly homework hour in one library.",
        "Plan who is there, what it costs and how families hear about it.",
      ],
      test: [
        "Run it for a few weeks with a handful of families.",
        "Ask parents and children what worked, and decide what to change.",
      ],
      implement: [
        "Hand it to the library, school or charity that will keep it going.",
        "Share what you learned with the council's temporary accommodation team.",
      ],
    },
    have: [
      {
        fact: "2,294 households in temporary accommodation on 30 June 2026; 953 with children, 1,679 children in all, 538 of them lone-parent households.",
        source: {
          label: "MHCLG homelessness live tables, Apr–Jun 2026",
          url: "https://www.gov.uk/government/statistical-data-sets/live-tables-on-homelessness",
        },
      },
      {
        fact: "About 1,061 of the children are aged 5 to 15. Families stay a median of 1,702 days in leased private homes and 267 days in nightly-paid rooms.",
        source: {
          label: "MHCLG homelessness live tables, Apr–Jun 2026",
          url: "https://www.gov.uk/government/statistical-data-sets/live-tables-on-homelessness",
        },
      },
      {
        fact: "Hollingbury and Westdene libraries closed from April 2026. Moulsecoomb and Whitehawk libraries stay open, with staffed and self-service hours. (Confirm the hours before relying on them.)",
        source: {
          label: "Brighton & Hove libraries and opening times",
          url: "https://www.brighton-hove.gov.uk/libraries-leisure-and-arts/libraries/directories/our-libraries-and-their-opening-times?page=0",
        },
      },
    ],
    needed: [
      {
        what: "Where the families are placed, and how many are outside the city.",
        how: "The national tables don't say. Ask the council for counts of households with children by accommodation type and postcode district, and how many are placed out of area.",
        where: {
          label: "Council Freedom of Information request",
          url: "https://www.brighton-hove.gov.uk/council-and-democracy/brighton-hove-city-council-plan-2023-2027/freedom-information",
        },
      },
      {
        what: "Which schools the children go to and how far they travel.",
        how: "Ask the council for counts by school phase (counts only), and ask head teachers or family-support workers at 2 or 3 nearby primaries.",
        where: {
          label: "Council Freedom of Information request",
          url: "https://www.brighton-hove.gov.uk/council-and-democracy/brighton-hove-city-council-plan-2023-2027/freedom-information",
        },
      },
      {
        what: "Whether children have anywhere to study at home.",
        how: "No data exists. Run a five-question parent survey (table, quiet room, wifi, printer, where homework happens) through a family-support charity or the council's support team, on paper and by QR code.",
      },
      {
        what: "Places open between 3:30 and 7 pm near each cluster.",
        how: "Build a weekday grid of libraries, youth clubs and community centres within 15 minutes' walk, and ask the library service which run homework clubs.",
        where: {
          label: "Brighton & Hove libraries",
          url: "https://www.brighton-hove.gov.uk/libraries-leisure-and-arts/libraries/directories/our-libraries-and-their-opening-times?page=0",
        },
      },
    ],
    whoFor: "Families with children living in temporary accommodation",
    partners: [
      "the council's temporary accommodation team",
      "a family support charity",
      "local libraries and schools",
    ],
    participation: "co-design",
    mayIncludeChildren: true,
    stage: "define",
    title: "Room to grow: families in temporary accommodation",
    area: "Brighton & Hove",
    problem:
      "2,294 households were in temporary accommodation on 30 June 2026, 18.3 per 1,000 households against 5.5 across England. 953 of them have children: 1,679 children in all.",
    source: {
      label: "MHCLG homelessness live tables, Apr\u2013Jun 2026",
      url: "https://www.gov.uk/government/statistical-data-sets/live-tables-on-homelessness",
    },
    hill: "Children living in temporary accommodation have a quiet place nearby to do homework most evenings.",
    example:
      "The team turns what they heard into one sentence about one person and what they need, then asks a “How might we…” question.",
  }),
  make({
    id: "not-on-my-own",
    description:
      "Help older people who live alone in Hollingbury and Woodingdean find company they can get to without a car, by listening to them and building on the lunch clubs, groups and helpers already there.",
    plan: {
      empathise: [
        "Visit lunch clubs and community centres and listen to older people living alone.",
        "Ask about a usual week: who they see, how they get about, what stops them going out.",
        "List the groups that exist now, where they meet and how to get there by bus.",
      ],
      define: [
        "Write a point of view for someone who goes days without a conversation.",
        "Turn it into a “How might we…” question about getting there or feeling welcome.",
      ],
      ideate: [
        "Collect ideas with older people and group organisers.",
        "Dot-vote and choose one, with a reason.",
      ],
      prototype: [
        "Make a simple version: a buddy to the first visit, a phone call before a meet-up, a printed guide.",
        "Trial run it inside the team.",
      ],
      test: [
        "Try it with about five people.",
        "Record what worked and decide what to change.",
      ],
      implement: [
        "Hand it to a group or social prescriber who will keep it going.",
        "Thank everyone and tell them what changed.",
      ],
    },
    have: [
      {
        fact: "13,875 households in the city are one person aged 66 or over (Census 2021).",
        source: {
          label: "Nomis, Census 2021 TS003",
          url: "https://www.nomisweb.co.uk/datasets/c2021ts003",
        },
      },
      {
        fact: "By ward (2021 boundaries): Woodingdean 547 (14.0% of households), Patcham 815 (14.2%), Hollingdean & Stanmer 591 (11.3%); city 11.4%. Hollingbury is split between Patcham and Hollingdean & Stanmer.",
        source: {
          label: "Nomis, Census 2021 TS003",
          url: "https://www.nomisweb.co.uk/datasets/c2021ts003",
        },
      },
      {
        fact: "43.6% of adult social care users have as much social contact as they want (2024/25), against 45.4% in England. For carers it is 29.4%.",
        source: {
          label: "OHID Fingertips",
          url: "https://fingertips.phe.org.uk/",
        },
      },
      {
        fact: "6.3% of adults feel lonely often or always, against 6.9% in England.",
        source: {
          label: "OHID Fingertips",
          url: "https://fingertips.phe.org.uk/",
        },
      },
    ],
    needed: [
      {
        what: "Counts for the current wards and for the streets you'll work on.",
        how: "Wards changed in May 2023. Take the same table at output-area level and add up the areas inside your project's boundary.",
        where: {
          label: "Nomis, Census 2021 TS003",
          url: "https://www.nomisweb.co.uk/datasets/c2021ts003",
        },
      },
      {
        what: "Lunch clubs and meet-ups in Woodingdean and Hollingbury, with days and times.",
        how: "None turned up online. Ring the churches, GP surgeries and community centres and log day, time, cost, step-free access and transport. Start with the Ageing Well hub and the Warm Welcome directory.",
        where: {
          label: "Ageing Well hub",
          url: "https://www.brighton-hove.gov.uk/directory-entry/ageing-well",
        },
      },
      {
        what: "Whether people can get there and back by bus.",
        how: "Check the routes and times from each area to each meet-up, for an 11 am start and home by 3 pm.",
        where: {
          label: "Brighton & Hove Buses, times and maps",
          url: "https://buses.co.uk/services",
        },
      },
      {
        what: "How lonely people feel locally.",
        how: "Use the ONS loneliness questions at a lunch club, pharmacy or by phone through a befriending charity, with consent.",
        where: {
          label: "ONS measuring loneliness",
          url: "https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/methodologies/measuringlonelinessguidanceforuseofthenationalindicatorsonsurveys",
        },
      },
    ],
    whoFor: "People aged 66 and over who live alone",
    partners: [
      "lunch clubs and day centres",
      "a GP surgery's social prescribers",
      "faith and community centres",
    ],
    participation: "co-design",
    mayIncludeChildren: false,
    stage: "ideate",
    title: "Not on my own: older people living alone",
    area: "Hollingbury and Woodingdean",
    problem:
      "38% of residents aged 66 and over live alone (13,875 people in 2021), against 31% across England.",
    source: JSNA,
    hill: "An older person living alone can find a friendly weekly meet-up they can reach without a car.",
    example:
      "The team comes up with many ideas, such as a lunch club, a street connector or a phone buddy, then votes with dots and picks one.",
  }),
  make({
    id: "safer-walk",
    description:
      "With one primary school, its parents and children, find the dangerous points on the walk to school and work with the council and residents on changes that make one route feel safe.",
    plan: {
      empathise: [
        "Name a safeguarding lead and check facilitators before working with children.",
        "Walk the routes to school with parents at drop-off and pick-up time.",
        "Collect where crashes and near misses happen, from published data and from families.",
      ],
      define: [
        "Write a point of view for one family's walk.",
        "Ask “How might we…” about the most dangerous point.",
      ],
      ideate: [
        "Run an ideas session with parents, children and school staff.",
        "Choose one idea with a reason.",
      ],
      prototype: [
        "Make a cheap test: a walking bus, a marked route map, a temporary crossing helper.",
        "Agree it with the school and, if it touches the road, the council.",
      ],
      test: [
        "Try it for a few weeks with a handful of families.",
        "Ask what felt safer, and decide what to keep.",
      ],
      implement: [
        "Hand it to the school or parents' group to run.",
        "Send what you found to the council's road safety team.",
      ],
    },
    have: [
      {
        fact: "216.9 people killed or seriously injured per billion vehicle miles in 2025 (167 people), 206.8 in 2024; England 89.6.",
        source: {
          label: "OHID Fingertips",
          url: "https://fingertips.phe.org.uk/",
        },
      },
      {
        fact: "20.2 children under 16 killed or seriously injured per 100,000 in 2021–23 (25 children), against 19.7 in England.",
        source: {
          label: "OHID Fingertips",
          url: "https://fingertips.phe.org.uk/",
        },
      },
      {
        fact: "The city has 15 School Streets, all at primaries; three have been camera-enforced since 2 September 2026.",
        source: {
          label: "Brighton & Hove School Streets",
          url: "https://www.brighton-hove.gov.uk/travel-and-road-safety/travel-transport-and-road-safety/school-streets",
        },
      },
    ],
    needed: [
      {
        what: "Where crashes happen near the school.",
        how: "Filter the national collision records to within 500 m of the school, ages 0 to 16, on weekday school-run hours. CrashMap shows the same on a map.",
        where: {
          label: "DfT road safety open data",
          url: "https://www.gov.uk/government/statistical-data-sets/road-safety-open-data",
        },
      },
      {
        what: "How children get to this school now.",
        how: "Ask the council's school travel team, or send a request for the 2024–2026 hands-up survey results by school.",
        where: {
          label: "Council Freedom of Information request",
          url: "https://www.brighton-hove.gov.uk/council-and-democracy/brighton-hove-city-council-plan-2023-2027/freedom-information",
        },
      },
      {
        what: "Speed limits on the roads around the school.",
        how: "No current 20 mph map was found. Ask the council, and check OpenStreetMap speed tags against what you see on the ground.",
      },
      {
        what: "What the walk is really like.",
        how: "Walk it with parents and children on two school mornings: count cars at the gate, note crossings, pavement width and corners, and mark the spots children say feel scary.",
      },
    ],
    whoFor: "Children and parents on their way to one primary school",
    partners: [
      "a primary school and its parents",
      "the council's road safety team",
      "a residents' association",
    ],
    participation: "involve",
    mayIncludeChildren: true,
    stage: "prototype",
    title: "A safer walk to school",
    area: "Brighton & Hove",
    problem:
      "In 2025 the city had 216.9 people killed or seriously injured on its roads per billion vehicle miles (167 people), more than twice the England rate of 89.6.",
    source: {
      label: "OHID Fingertips, road casualties (DfT STATS19)",
      url: "https://fingertips.phe.org.uk/",
    },
    hill: "Parents and children on one street can name a route to school they feel safe walking.",
    example:
      "The team makes a cheap first version to try, like a paper map of one route, and walks it once with a few families.",
  }),
  make({
    id: "warm-winter",
    description:
      "Help people who can't afford to heat their home find a warm, welcoming place nearby this winter, and the energy advice they're entitled to, by working with the warm spaces and advice services already in the city.",
    plan: {
      empathise: [
        "Visit warm spaces and talk to the people who use them and run them.",
        "Ask how people found out, what stopped them coming, and what they need.",
        "List the warm spaces, their opening times and the advice services.",
      ],
      define: [
        "Write a point of view for someone sitting in a cold home.",
        "Ask “How might we…” about finding or getting to a warm space.",
      ],
      ideate: ["Gather ideas with users and organisers.", "Choose one to try."],
      prototype: [
        "Make a first version: a one-page guide, a text message list, a sign on the bus route.",
        "Check it with one warm space.",
      ],
      test: [
        "Try it with about five people.",
        "Note what worked and decide what to change.",
      ],
      implement: [
        "Hand it to the warm spaces network or an advice charity.",
        "Share what you learned with everyone who took part.",
      ],
    },
    have: [
      {
        fact: "10.9% of households (14,143 of 129,968) were in fuel poverty in 2024; England 9.9%, South East 8.2%.",
        source: {
          label: "DESNZ sub-regional fuel poverty, 2026 report (2024 data)",
          url: "https://www.gov.uk/government/statistics/sub-regional-fuel-poverty-data-2026-2024-data",
        },
      },
      {
        fact: "Across the city's 165 neighbourhoods the rate runs from 4.4% to 18.7%.",
        source: {
          label: "DESNZ sub-regional fuel poverty, 2026 report (2024 data)",
          url: "https://www.gov.uk/government/statistics/sub-regional-fuel-poverty-data-2026-2024-data",
        },
      },
      {
        fact: "The council lists warm spaces in its Warm Welcome directory; some entries give opening hours, and it shows no date last updated.",
        source: {
          label: "Warm Welcome directory",
          url: "https://www.brighton-hove.gov.uk/cost-living-support/directories/warm-welcome-directory-indoor-activities-and-places-go",
        },
      },
    ],
    needed: [
      {
        what: "Which neighbourhoods the highest rates are in.",
        how: "Match the neighbourhood codes in the fuel poverty tables (such as 030B and 015D) to ward names with the ONS lookup.",
        where: {
          label: "ONS Open Geography Portal",
          url: "https://geoportal.statistics.gov.uk/",
        },
      },
      {
        what: "Which homes are hardest to heat.",
        how: "Download energy certificates for the city (code E06000043) and count homes rated E to G by postcode. Homes without a certificate are missing.",
        where: {
          label: "Energy performance of buildings data",
          url: "https://get-energy-performance-data.communities.gov.uk/",
        },
      },
      {
        what: "Warm spaces open this winter, and when.",
        how: "Ring or visit each directory entry in your area and log days, hours, hot drink or food, step-free access and whether children are welcome. Publish it as one weekly grid.",
      },
      {
        what: "Who gets energy advice, and where they live.",
        how: "Ask Citizens Advice Brighton & Hove for counts of Energyworks clients by postcode district for 2025/26, and confirm the advice phone lines are still current.",
        where: {
          label: "Help with energy bills",
          url: "https://www.brighton-hove.gov.uk/cost-living-support/help-energy-bills",
        },
      },
    ],
    whoFor: "People who can't afford to heat their home",
    partners: [
      "libraries, churches and community centres that open warm spaces",
      "an energy advice charity",
      "a GP surgery or community health team",
    ],
    participation: "consult",
    mayIncludeChildren: false,
    stage: "test",
    title: "Warm and well this winter",
    area: "Brighton & Hove",
    problem:
      "10.9% of households (14,143) were in fuel poverty in 2024, against 9.9% across England and 8.2% across the South East.",
    source: {
      label: "DESNZ sub-regional fuel poverty, 2026 report (2024 data)",
      url: "https://www.gov.uk/government/statistics/sub-regional-fuel-poverty-data-2026-2024-data",
    },
    hill: "People who can't afford to heat their home know where a warm, welcoming space is open near them this week.",
    example:
      "The team tries its warm-space guide with real visitors, asks a few set questions, and decides what to keep and what to change.",
  }),
  make({
    id: "good-neighbours",
    description:
      "On one street where students and long-time residents live side by side, find out what each side wishes the other knew, and work with both, the students' unions and residents' groups on a way to get to know each other and sort out problems early.",
    plan: {
      empathise: [
        "Talk to students and long-time residents on one street.",
        "Ask what's good, what goes wrong, and who they'd go to about a problem.",
        "List what the universities, students' unions and residents' groups already do.",
      ],
      define: [
        "Write a point of view for each side.",
        "Ask one “How might we…” both sides would sign up to.",
      ],
      ideate: [
        "Run a mixed ideas session with students and residents.",
        "Choose one idea together.",
      ],
      prototype: [
        "Make a first version: a welcome note, a street get-together, a contact card.",
        "Trial run it with a few houses.",
      ],
      test: [
        "Try it on the street for a term.",
        "Ask both sides what changed, and decide what to keep.",
      ],
      implement: [
        "Hand it to the residents' group and students' union to repeat each year.",
        "Tell the street what came of it.",
      ],
    },
    have: [
      {
        fact: "People aged 19 to 22 make up 10% of the city (27,250), against 5% in England.",
        source: {
          label: "Brighton & Hove JSNA, August 2025",
          url: "https://www.brighton-hove.gov.uk/sites/default/files/2025-08/BH%20JSNA%20executive%20summary%20August%202025.pdf",
        },
      },
      {
        fact: "32,797 full-time students aged 16+ (13.9%) in 2021. Hollingdean & Stanmer is 40.0% students, Moulsecoomb & Bevendean 33.6%. The census was taken during COVID, so these may be low.",
        source: {
          label: "Nomis, Census 2021 TS062",
          url: "https://www.nomisweb.co.uk/datasets/c2021ts062",
        },
      },
    ],
    needed: [
      {
        what: "Noise and anti-social behaviour complaints by ward, 2023 to 2026.",
        how: "The newest published figures are from 2015/16. Ask the council for complaints by ward and month, so term-time peaks show, and check police reports by street.",
        where: {
          label: "Council Freedom of Information request",
          url: "https://www.brighton-hove.gov.uk/council-and-democracy/brighton-hove-city-council-plan-2023-2027/freedom-information",
        },
      },
      {
        what: "Which streets have most student households.",
        how: "Take the census at output-area level, and ask the council for licensed shared houses (HMOs) by ward.",
        where: {
          label: "Nomis, Census 2021 TS062",
          url: "https://www.nomisweb.co.uk/datasets/c2021ts062",
        },
      },
      {
        what: "What the universities and students' unions already do.",
        how: "Ask each for the scheme, the streets it covers and how many people it reached in 2025/26. Check whether Sussex's community ambassadors still run.",
        where: {
          label: "University of Brighton community partnerships",
          url: "https://www.brighton.ac.uk/community-partnerships/",
        },
      },
      {
        what: "How residents and students feel about each other.",
        how: "Two matched six-question surveys, one at a residents' meeting and one at the students' union: belonging, contact, top irritants, interest in a street event.",
      },
    ],
    whoFor: "Students and long-time residents who share a street",
    partners: [
      "a residents' association",
      "the students' unions",
      "the universities' community teams",
    ],
    participation: "co-produce",
    mayIncludeChildren: false,
    stage: "implement",
    title: "Good neighbours: students and residents",
    area: "Brighton & Hove",
    problem:
      "People aged 19 to 22 make up 10% of the city (27,250), twice the England share of 5%, so many streets mix students and long-time residents.",
    source: JSNA,
    hill: "Students and residents on the same street know each other's names and how to sort out a problem.",
    example:
      "The team hands over what works, say a welcome pack, to a residents' group and the students' union, and thanks everyone who took part.",
  }),
];

export const suggestionById = (id: string | null | undefined) =>
  SUGGESTIONS.find((s) => s.id === id);

export type Needed = { key: string; label: string; how: string; done: boolean };

/**
 * What a project started from a suggestion still has to add before it goes out to meet people.
 * `participants` is null when the viewer is not on the team (they can't see participants).
 */
export function stillNeeded(x: {
  project: {
    hill: string | null;
    host_name: string | null;
    safeguarding_lead_id: string | null;
    facilitators_checked: number;
  };
  roles: string[];
  participants: number | null;
  suggestion: Suggestion;
}): Needed[] {
  const { project, roles, participants, suggestion } = x;
  const list: Needed[] = [
    {
      key: "goal",
      label: "A goal: who will be able to do what",
      how: "The lead writes it under Project details.",
      done: !!project.hill?.trim(),
    },
    {
      key: "host",
      label: "A local group that already works with these people",
      how: `The lead adds it under Project details. Try ${suggestion.partners[0]}.`,
      done: !!project.host_name?.trim(),
    },
    {
      key: "team",
      label: "At least three people on the team",
      how: "Share the project on the deck and accept requests to join.",
      done: roles.length >= 3,
    },
    {
      key: "roles",
      label: "Someone to interview and someone to take notes",
      how: "The lead gives team members these roles.",
      done: roles.includes("interviewer") && roles.includes("note-taker"),
    },
  ];
  if (suggestion.mayIncludeChildren)
    list.push({
      key: "safeguarding",
      label:
        "A safeguarding lead, with checks done for everyone who meets under-18s",
      how: "The lead names them under Safeguarding.",
      done: !!project.safeguarding_lead_id && !!project.facilitators_checked,
    });
  if (participants !== null)
    list.push({
      key: "consent",
      label: "The first person taking part, added with their consent",
      how: "Add them by code under People taking part.",
      done: participants > 0,
    });
  return list;
}
