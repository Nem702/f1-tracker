/**
 * Everything the /car page says, with where it comes from. Checked 2026-12-16.
 *
 * Text is `Rich`: plain strings with the sources between them, so a source sits right after the
 * claim it backs. `scripts/carFacts.test.ts` checks that every number on the page is followed by
 * a source, that every source is used, and that the dots sit inside the drawing.
 *
 * Wording must stay true after 2026: "2026" as a year, never "this season" or "last year".
 */

export type SourceId =
  | "fia"
  | "aero"
  | "rules12"
  | "tyres"
  | "pirelli"
  | "rims"
  | "unveil"
  | "split"
  | "wmsc"
  | "openf1"
  | "jolpica"
  | "teams";

/** A piece of text: strings, and after a claim, the sources that back it. */
export type Rich = (string | SourceId[])[];

export interface Source {
  id: SourceId;
  title: string;
  site: string;
  /** As the source gives it; left out when the page shows none. */
  date?: string;
  url: string;
}

/** In the order the page first cites them, so the numbers run 1, 2, 3 down the page. */
export const SOURCES: Source[] = [
  {
    id: "fia",
    title: "2026 Formula 1 Technical Regulations, Section C, Issue 21",
    site: "FIA",
    date: "19 Oct 2026",
    url: "https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_21_-_2026-10-19.pdf",
  },
  {
    id: "aero",
    title: "2026 regulations explained: all you need to know about F1's new aerodynamics",
    site: "formula1.com",
    date: "27 Jan 2026",
    url: "https://www.formula1.com/en/latest/article/2026-regulations-explained-all-you-need-to-know-about-f1s-new-aerodynamics.7IAt0auc32UkCEFE5ypkTB",
  },
  {
    id: "rules12",
    title: "From smaller cars to a bigger budget cap: 12 rule changes you need to know in 2026",
    site: "formula1.com",
    date: "3 Mar 2026",
    url: "https://www.formula1.com/en/latest/article/from-smaller-cars-to-a-bigger-budget-cap-12-rule-changes-you-need-to-know-in.56uUTFhB0z5j3iZfhC0rGP",
  },
  {
    id: "tyres",
    title: "The beginner's guide to F1 tyres",
    site: "formula1.com",
    url: "https://www.formula1.com/en/latest/article/the-beginners-guide-to-f1-tyres.61SvF0Kfg29UR2SPhakDqd",
  },
  {
    id: "pirelli",
    title: "F1 2026 Here we go! What's changing on track",
    site: "Pirelli",
    date: "12 Feb 2026",
    url: "https://www.pirelli.com/global/en-ww/race/racingspot/formula-1/new-2026-f1-rules-187730/",
  },
  {
    id: "rims",
    title: "Formula 1's under-the-radar changes for 2026",
    site: "Raceteq",
    date: "4 Mar 2026",
    url: "https://www.raceteq.com/articles/2026/03/f1-under-the-radar-changes-for-2026-explained",
  },
  {
    id: "unveil",
    title: "FIA unveils Formula 1 regulations for 2026 and beyond featuring more agile cars and active aerodynamics",
    site: "formula1.com",
    date: "6 Jun 2024",
    url: "https://www.formula1.com/en/latest/article/fia-unveils-formula-1-regulations-for-2026-and-beyond-featuring-more-agile.75qJiYOHXgeJqsVQtDr2UB",
  },
  {
    id: "split",
    title: "Agreement reached on proposed F1 regulatory changes for 2027 and 2028",
    site: "formula1.com",
    date: "10 Jun 2026",
    url: "https://www.formula1.com/en/latest/article/agreement-reached-on-proposed-f1-regulatory-changes-for-2027-and-2028.dlv3dZcWoXsXGbhw2WWyb",
  },
  {
    id: "wmsc",
    title: "FIA's WMSC ratifies F1 regulatory changes for 2027 and 2028",
    site: "formula1.com",
    date: "23 Jun 2026",
    url: "https://www.formula1.com/en/latest/article/fias-wmsc-ratifies-f1-regulatory-changes-for-2027-and-2028.ACyRcPvBKo8LRiOleCSJU",
  },
  {
    id: "openf1",
    title: "OpenF1 API: car data and laps",
    site: "OpenF1",
    url: "https://openf1.org/docs/#car-data",
  },
  {
    id: "jolpica",
    title: "Jolpica F1 API: race results",
    site: "Jolpica F1",
    url: "https://github.com/jolpica/jolpica-f1/blob/main/docs/endpoints/results.md",
  },
  {
    id: "teams",
    title: "The family tree of Formula 1's 11 teams and how they came to be",
    site: "formula1.com",
    date: "1 Mar 2026",
    url: "https://www.formula1.com/en/latest/article/the-family-tree-f1-11-teams-and-how-they-came-to-be.2QBA1PPMf0bC8mp2xxqZeq",
  },
];

/** A source's number on the page, from 1. */
export const sourceNumber = (id: SourceId) => SOURCES.findIndex((s) => s.id === id) + 1;

// ---------- the drawing ----------

export const LEAD: Rich = [
  "A generic car built to Formula 1's 2026 rules, drawn to scale.",
  ["fia"],
  " It isn't any one team's car, but it should look close to all of them. Switch the wings between Corner and Straight mode, look inside with See-through, or turn it to see it from above. The numbered dots mark what changed; the list under the car explains each one.",
];

export const CAPTION: Record<"corner" | "straight", Rich> = {
  corner: ["Corner mode: the flaps stand steep, pressing the car onto the road for grip.", ["aero"]],
  straight: ["Straight mode: the flaps lie flatter, so the car slips through the air faster.", ["aero"]],
};

/** A point in the drawing's own units: millimetres, x back from the front axle, y down (minus
 *  height). The side view's box is -1420 -1150 5740 1260, the top view's -1420 -1040 5740 2080. */
export type Point = [number, number];

export interface Part {
  name: string;
  text: Rich;
  /** Where its dot goes in each view; left out where the part can't be seen. */
  side?: Point;
  top?: Point;
}

/** Outside the car, front to back, so the numbers run along it. Dots show without See-through. */
export const OUTSIDE: Part[] = [
  {
    name: "Front wing",
    text: ["Simpler, with fewer elements.", ["aero"], " Its upper flaps now move too, together with the rear wing's.", ["rules12"]],
    side: [-1090, -235],
    top: [-1010, -560],
  },
  {
    name: "Tyres",
    text: [
      "25 mm narrower at the front and 30 mm at the rear, and slightly smaller across: 15 mm at the front, 10 mm at the rear. The wheels are still 18 inches.",
      ["tyres", "pirelli"],
    ],
    side: [-225, -520],
    top: [0, -810],
  },
  {
    name: "Bargeboards",
    text: ["The boards behind the front wheels are back, and the small winglets above the front wheels are gone.", ["aero"]],
    side: [960, -235],
    top: [1010, -800],
  },
  {
    name: "Floor",
    text: ["Flatter: the tunnels under the car that sucked it to the road are gone.", ["aero"], " It's narrower, too.", ["rules12"]],
    side: [1720, -88],
    top: [2700, -690],
  },
  {
    name: "Wheels",
    text: ["The standard wheel covers are gone, which saves weight.", ["rules12"], " Each team now designs its own rims.", ["rims"]],
    side: [3400, -285],
  },
  {
    name: "Diffuser",
    text: ["Much larger.", ["aero"], " It's the upswept back of the floor, where the air from under the car comes out."],
    side: [3790, -110],
  },
  {
    name: "No beam wing",
    text: ["The small extra wing that sat below the rear wing is gone.", ["aero"]],
    side: [4000, -390],
  },
  {
    name: "Rear wing",
    text: ["Its flaps open in Straight Mode, much as DRS did, but now for every car, on every lap, in every zone marked for it.", ["rules12"]],
    side: [3880, -870],
    top: [3860, -330],
  },
];

/** Under the engine cover, with See-through. Only the side view has the window. */
export const INSIDE: Part[] = [
  {
    name: "Battery",
    text: ["Stores the energy the electric motor uses."],
    side: [1800, -215],
  },
  {
    name: "Electric motor",
    text: ["Nearly three times as powerful: 350 kW, up from 120 kW.", ["rules12"]],
    side: [2180, -165],
  },
  {
    name: "Engine",
    text: ["Still a V6 turbo hybrid, but down to around 400 kW,", ["rules12"], " from 550–560 kW in 2025.", ["unveil"]],
    side: [2490, -300],
  },
  {
    name: "Turbo",
    text: ["Without its own electric motor: the MGU-H is gone.", ["rules12"]],
    side: [2880, -460],
  },
  {
    name: "Fuel tank",
    text: ["Holds Advanced Sustainable Fuel, used for the first time in 2026, made to replace fossil fuel without changes to the engine.", ["rules12"]],
    side: [2030, -560],
  },
  {
    name: "Gearbox",
    text: ["Eight forward gears, as the rules require.", ["fia"], " The rear tyre hides about half of it."],
    side: [2860, -190],
  },
];

export const INSIDE_NOTE = "Shapes under the cover are simplified from photos of real cars.";

/** Every part, numbered from 1: the outside first, then the inside. */
export const PARTS = [...OUTSIDE.map((p) => ({ ...p, group: "outside" as const })), ...INSIDE.map((p) => ({ ...p, group: "inside" as const }))].map(
  (p, i) => ({ ...p, n: i + 1 }),
);
export type NumberedPart = (typeof PARTS)[number];

/** The engine close-up on phones, in the side view's units. */
export const CLOSE_BOX = { x: 1470, y: -1010, w: 1640, h: 1010 };

// ---------- facts ----------

export interface Fact {
  name: string;
  before: string;
  after: string;
  cite: SourceId[];
}

export const FACTS: Fact[] = [
  { name: "Wheelbase", before: "3,600 mm", after: "3,400 mm", cite: ["rules12"] },
  { name: "Width", before: "2,000 mm", after: "1,900 mm", cite: ["unveil", "fia"] },
  { name: "Minimum weight", before: "800 kg", after: "768 kg", cite: ["rules12"] },
  { name: "Electric motor", before: "120 kW", after: "350 kW", cite: ["rules12"] },
  { name: "Overtaking aid", before: "DRS", after: "Overtake Mode", cite: ["rules12"] },
];

export interface Split {
  year: number;
  /** Peak power in kW: a range where the source gives one. */
  engine: number | [number, number];
  electric: number;
  /** Engine's share in percent, as the source gives it; left out when worked out here. */
  stated?: number;
  cite: SourceId[];
}

export const SPLITS: Split[] = [
  { year: 2025, engine: [550, 560], electric: 120, cite: ["unveil", "rules12"] },
  { year: 2026, engine: 400, electric: 350, stated: 53, cite: ["split"] },
  { year: 2027, engine: 420, electric: 300, stated: 58, cite: ["split"] },
  { year: 2028, engine: 450, electric: 300, stated: 60, cite: ["split"] },
];

/** The engine's share in percent, from its power: the middle of a range. */
export const engineShare = (s: Split) => {
  const engine = typeof s.engine === "number" ? s.engine : (s.engine[0] + s.engine[1]) / 2;
  return Math.round((100 * engine) / (engine + s.electric));
};

export const SPLIT_LEAD: Rich = [
  "Each one's peak power. 2026 moved close to an even split.",
  ["rules12"],
  " From 2027 the balance tips back toward the engine, as agreed in June 2026.",
  ["split", "wmsc"],
];

export const SPLIT_NOTE: Rich = [
  "2025 is worked out from each one's power.",
  ["unveil", "rules12"],
  " 2026 to 2028 are Formula 1's own figures.",
  ["split"],
];

export const OVERTAKE: { title: string; text: Rich }[] = [
  {
    title: "Overtake Mode replaces DRS",
    text: [
      "DRS, the flap a chasing driver could open in the rear wing, is gone. Its replacement is electric: a driver within one second of the car ahead at the detection point gets Overtake Mode on the next lap, with an extra 0.5 MJ of energy to hold a higher speed for longer.",
      ["rules12"],
      " From 2027 the electric motor's limit drops to 300 kW, but Overtake Mode keeps 350 kW.",
      ["split"],
    ],
  },
  {
    title: "Straight Mode isn't DRS",
    text: [
      "The moving wings aren't an overtaking aid. In the dry, every car uses Straight Mode on every lap, in every zone marked for it, with no gap needed. When race control declares low grip, the zones are shorter and only the front wing moves.",
      ["rules12"],
    ],
  },
];

// ---------- top speed ----------
// The figures are in speedData.ts, written by scripts/car-speeds.ts. scripts/carSpeeds.test.ts
// checks the counts in SPEED_LEAD against them.

export const SPEED_TITLE = "Top speed, circuit by circuit";

export const SPEED_LEAD: Rich = [
  "The fastest each team went in the race, at the 21 circuits that held one in both 2025 and 2026. The typical team was faster at 15 of them and slower at 5.",
  ["openf1"],
];

export const SPEED_NOTE: Rich = [
  "Each team's number is the faster of its two cars, at any point from the start to the chequered flag. A car reports its speed about 3.7 times a second.",
  ["openf1"],
  " The typical team is the middle one when the teams are ranked by speed. Slipstream behind another car, the wind and the weather all change a top speed, so a few km/h either way means little. Teams and drivers are as each race's official result lists them.",
  ["jolpica"],
  " Audi bought Sauber, so its 2025 row is Sauber's. Cadillac's first season was 2026.",
  ["teams"],
];

export const DRAWING_NOTE: Rich = [
  "The drawing stays inside the limits of the FIA's 2026 Technical Regulations, and a test checks it.",
  ["fia"],
  " Shapes the rules leave open, like the halo's curve, the brake ducts and everything under the engine cover, are drawn from photos of real cars and simplified.",
];
