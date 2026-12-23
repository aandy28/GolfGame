import { CHAOS, FORMATS, PERSONALS, type ChaosId, type FormatId, type PersonalId } from './cards';
import type { HoleRecord, Round } from './game';

export type CardId = FormatId | ChaosId | PersonalId;
export type Verdict = 'keep' | 'strike';
/** What the players made of each card they've been asked about. */
export type Verdicts = Partial<Record<CardId, Verdict>>;

/** Left out of quick play: extra shots, extra putts, or a lot of standing about. */
export const SLOW: readonly CardId[] = [
  'best-of-two', 'second-opinion', 'extra-business', 'three-motions', 'bidding-war', 'merger',
  'do-over', 'again-please', 'rehearsal', 'proof-required', 'second-reading',
];

/** Fewest cards that still make a good eighteen holes for four, with quick play on. */
const LEAST = { notices: 18, parThrees: 12, slips: 26, telegrams: 8 };

export const struckOff = (v: Verdicts): CardId[] => (Object.keys(v) as CardId[]).filter((id) => v[id] === 'strike');

export function canStrike(v: Verdicts, id: CardId): boolean {
  const out = new Set<CardId>([...SLOW, ...struckOff(v), id]);
  const notices = FORMATS.filter((f) => !out.has(f.id));
  if (FORMATS.some((f) => f.id === id)) return notices.length >= LEAST.notices && notices.filter((f) => f.pars.includes(3)).length >= LEAST.parThrees;
  if (CHAOS.some((c) => c.id === id)) return CHAOS.filter((c) => !out.has(c.id)).length >= LEAST.telegrams;
  return PERSONALS.filter((p) => !out.has(p.id)).length >= LEAST.slips;
}

/** Cards used on a hole that nobody has given a verdict on, the notice first. */
export const toJudge = (rec: HoleRecord, v: Verdicts): CardId[] =>
  [...new Set<CardId>([rec.format, ...(rec.chaos ? [rec.chaos] : []), ...rec.plays.map((p) => p.card)])].filter((id) => !v[id]);

/** Takes a struck card out of the round in progress too, so it can't come round again. */
export function strikeFromRound(r: Round, id: CardId): Round {
  const without = <T extends CardId>(ids: T[]) => ids.filter((x) => x !== id);
  const piles = <P extends Pick<Round, 'formatPile' | 'formatDiscard' | 'personalPile' | 'personalDiscard'>>(p: P): P => ({
    ...p, formatPile: without(p.formatPile), formatDiscard: without(p.formatDiscard), personalPile: without(p.personalPile), personalDiscard: without(p.personalDiscard),
  });
  return { ...piles(r), ...(r.starts ? { starts: r.starts.map((s) => s && piles(s)) } : {}) };
}
