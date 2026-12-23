import { scoreRound, type Round } from './game';

/** A finished round, kept for the record between players. */
export interface Result { id: string; names: string[]; points: number[]; course: string; }

const same = (name: string) => name.trim().toLowerCase();
const company = (names: readonly string[]) => names.map(same).sort().join('\n');

/** Adds or updates a finished round. One that's been reopened is taken off until it's finished again. */
export function record(results: readonly Result[], round: Round): Result[] {
  if (!round.id) return [...results];
  const others = results.filter((r) => r.id !== round.id);
  return round.step === 'finished' ? [...others, { id: round.id, names: round.names, points: scoreRound(round).totals, course: round.courseName }].slice(-500) : others;
}
export const strikeResult = (results: readonly Result[], round: Round | null) => results.filter((r) => r.id !== round?.id);

export interface Standing { played: number; /** Rounds nobody won outright. */ halved: number; wins: number[]; }

/** How these players stand against each other, whatever order they're listed in. Null if they've not finished a round together. */
export function standing(results: readonly Result[], names: readonly string[]): Standing | null {
  // Unnamed players could be anybody.
  if (names.some((n) => /^player [a-d]$/.test(same(n))) || new Set(names.map(same)).size < names.length) return null;
  const met = results.filter((r) => company(r.names) === company(names));
  if (!met.length) return null;
  const wins = names.map(() => 0);
  let halved = 0;
  for (const r of met) {
    const best = Math.max(...r.points), top = r.names.filter((_, i) => r.points[i] === best);
    if (top.length > 1) halved++; else wins[names.findIndex((n) => same(n) === same(top[0]!))]! += 1;
  }
  return { played: met.length, halved, wins };
}
