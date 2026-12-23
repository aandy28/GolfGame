export interface Hole { number: number; par: number; index: number; }
export interface Tee { name: string; colour: string; yards: number[]; }
export interface Course { id: string; name: string; holes: Hole[]; tees: Tee[]; builtIn?: boolean; }
export type Length = 'front' | 'back' | 'full';

const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 3, 4, 4, 3, 4, 4];
const INDEX = [5, 17, 11, 1, 7, 15, 9, 13, 3, 14, 4, 10, 16, 8, 2, 12, 18, 6];

/** Copied from the club's printed card, December 2026. Red tees have their own par and index and aren't included. */
export const CRICKET_ST_THOMAS: Course = {
  id: 'cricket-st-thomas',
  name: 'Cricket St Thomas',
  builtIn: true,
  holes: PAR.map((par, i) => ({ number: i + 1, par, index: INDEX[i]! })),
  tees: [
    { name: 'White', colour: '#ffffff', yards: [382, 290, 204, 356, 491, 294, 335, 114, 398, 335, 329, 169, 108, 348, 366, 154, 275, 298] },
    { name: 'Yellow', colour: '#f8cf73', yards: [340, 271, 155, 350, 491, 273, 321, 114, 380, 326, 321, 169, 105, 348, 362, 154, 263, 286] },
    { name: 'Blue', colour: '#b5dfe8', yards: [340, 263, 182, 342, 449, 270, 280, 122, 380, 338, 318, 162, 104, 307, 352, 144, 243, 266] },
  ],
};

/** Positions in course.holes that a round of this length covers. */
export function holesFor(course: Course, length: Length): number[] {
  const all = course.holes.map((_, i) => i);
  if (course.holes.length <= 9 || length === 'full') return all;
  return length === 'front' ? all.slice(0, 9) : all.slice(9);
}

/** Problems that stop a typed-in course being used, in plain words. */
export function courseProblems(name: string, holes: Hole[]): string[] {
  const problems: string[] = [];
  if (!name.trim()) problems.push('Give the course a name.');
  const n = holes.length;
  const bad = holes.filter((h) => !Number.isInteger(h.index) || h.index < 1 || h.index > 18);
  if (bad.length) problems.push(`Add an index from 1 to 18 for hole ${bad.map((h) => h.number).join(', ')}.`);
  const seen = new Map<number, number[]>();
  holes.filter((h) => !bad.includes(h)).forEach((h) => seen.set(h.index, [...(seen.get(h.index) ?? []), h.number]));
  for (const [ix, at] of seen) if (at.length > 1) problems.push(`Index ${ix} is on holes ${at.join(' and ')}.`);
  if (n !== 9 && n !== 18) problems.push('A course needs 9 or 18 holes.');
  return problems;
}

/** Handicap shots each player receives on each hole of the round. */
export function handicapShots(handicaps: readonly [number, number], holes: readonly Hole[]): [number[], number[]] {
  const gap = Math.abs(handicaps[0] - handicaps[1]);
  const total = holes.length >= 18 ? gap : Math.round(gap / 2);
  const order = holes.map((_, i) => i).sort((a, b) => holes[a]!.index - holes[b]!.index);
  const given = holes.map(() => Math.floor(total / holes.length));
  order.slice(0, total % holes.length).forEach((i) => { given[i]! += 1; });
  const none = holes.map(() => 0);
  return handicaps[0] >= handicaps[1] ? [given, none] : [none, given];
}
