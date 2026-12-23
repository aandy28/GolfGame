export interface Hole { number: number; par: number; index: number; }
/** yards has null where the scorecard couldn't be read. holes is set only when this tee has its own pars or indexes. */
export interface Tee { name: string; colour: string; yards: (number | null)[]; holes?: Hole[]; }
export interface Course { id: string; name: string; holes: Hole[]; tees: Tee[]; }
export type Length = 'front' | 'back' | 'full';

/** The pars and indexes to play from a tee. Many cards give the red tees their own. */
export const holesFrom = (course: Course, teeName: string | null | undefined): Hole[] => course.tees.find((t) => t.name === teeName)?.holes ?? course.holes;

/** Length of the round from a tee, or null if any hole is missing. */
export function teeYards(course: Course, tee: Tee, length: Length): number | null {
  const yards = holesFor(course, length).map((i) => tee.yards[i] ?? null);
  return yards.some((y) => y === null) ? null : yards.reduce<number>((a, y) => a + y!, 0);
}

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
