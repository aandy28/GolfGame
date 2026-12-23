import { CHAOS, FORMATS, PERSONALS } from '../engine/cards';
import { SLOW, canStrike, strikeFromRound, struckOff, toJudge, type CardId, type Verdicts } from '../engine/deck';
import { act, currentRecord, mustDiscard, startRound, type Entry, type Round } from '../engine/game';
import { record, standing, type Result } from '../engine/history';
import { resultOf, standingText } from '../ui/result';
import { cardName, cardText } from '../ui/words';
import { SAMPLE_COURSE as CST } from './fixtures/course';

const ALL: CardId[] = [...FORMATS, ...PERSONALS, ...CHAOS].map((c) => c.id);
const start = (over = {}) => startRound({ names: ['Sam', 'Alex'], handicaps: [0, 0], course: CST, length: 'full', teeName: null, seed: 3, id: 'r1', ...over });
const entry = (r: Round, n: number): Entry => {
  const kind = FORMATS.find((f) => f.id === currentRecord(r).format)!.entry, p = r.names.map((_, i) => i);
  return kind === 'strokes' ? { kind, strokes: p.map((i) => 4 + ((n + i) % 3)) } : kind === 'exact' ? { kind, exact: p.map((i) => (n + i) % 2 === 0) }
    : kind === 'nearest' ? { kind, winner: n % p.length } : kind === 'allies' ? { kind, strokes: 4 } : { kind, bidder: 0, made: n % 2 === 0 };
};
function hole(r: Round, n: number): Round {
  const c = currentRecord(r).choices;
  const x = act(c ? act(r, { type: 'choose', format: c[0]! }) : r, { type: 'teeOff' });
  return act(x, { type: 'sign', entry: entry(x, n) });
}
function onward(r: Round): Round {
  let x = r;
  for (let p = mustDiscard(x); p !== null; p = mustDiscard(x)) x = act(x, { type: 'discard', player: p, card: x.hands[p]![0]! });
  return act(x, { type: 'next' });
}
const seen = (r: Round) => [...r.records.flatMap((x) => [x.format, x.chaos]), ...r.personalPile, ...r.personalDiscard, ...r.hands.flat()];

describe('verdicts', () => {
  it('never lets the pack get too thin, however much is struck off', () => {
    const v: Verdicts = {};
    for (const id of ALL) if (canStrike(v, id)) v[id] = 'strike';
    const out = [...SLOW, ...struckOff(v)];
    expect(struckOff(v).length).toBeGreaterThan(20);
    for (let seed = 1; seed <= 60; seed++) {
      let r = start({ names: ['Sam', 'Alex', 'Jo', 'Lee'], handicaps: [0, 9, 18, 27], seed, leaveOut: out });
      for (let n = seed; r.step !== 'finished'; n++) {
        const c = currentRecord(r).choices;
        if (c) expect(new Set(c).size).toBe(3);
        r = onward(hole(r, n));
      }
      expect(r.records).toHaveLength(18);
      expect(seen(r).filter((id) => id && out.includes(id as CardId))).toEqual([]);
    }
  });
  it('asks about each card used on a hole, once', () => {
    const rec = { ...currentRecord(start()), format: 'heist' as const, chaos: 'jackpot' as const, plays: [{ player: 0, card: 'nudge' as const, effect: 'nudge' as const }, { player: 1, card: 'nudge' as const, effect: 'nudge' as const }] };
    expect(toJudge(rec, {})).toEqual(['heist', 'jackpot', 'nudge']);
    expect(toJudge(rec, { heist: 'keep', nudge: 'strike' })).toEqual(['jackpot']);
  });
  it('takes a struck card out of the round being played, even after cancelling the hole', () => {
    const signed = hole(start(), 1), id = signed.records[0]!.format;
    let r = strikeFromRound(signed, id);
    for (let n = 2; r.step !== 'finished'; n++) { r = onward(r); if (r.step !== 'finished') r = hole(r, n); }
    expect(r.records.slice(1).map((x) => x.format)).not.toContain(id);
    const back = act(strikeFromRound(signed, id), { type: 'cancelHole' });
    expect([...back.formatPile, ...back.formatDiscard]).not.toContain(id);
  });
  it('leaves the slow cards out of quick play', () => {
    expect(SLOW.every((id) => ALL.includes(id))).toBe(true);
    for (let seed = 1; seed <= 40; seed++) expect([...start({ seed, leaveOut: SLOW }).formatPile, ...seen(start({ seed, leaveOut: SLOW }))].filter((id) => id && SLOW.includes(id as CardId))).toEqual([]);
  });
  it('can name and describe every card', () => {
    ALL.forEach((id) => { expect(cardName(id)).toBeTruthy(); expect(cardText(id)).toMatch(/^[A-Z].*\.$/); });
    CHAOS.forEach((c) => expect(cardText(c.id)).not.toMatch(/stop/i));
  });
});

describe('the record between players', () => {
  const won = (id: string, names: string[], points: number[]): Result => ({ id, names, points, course: 'X' });
  const say = (r: Result[], names: string[]) => { const s = standing(r, names); return s && standingText(s, names); };
  it('counts rounds between the same people, in any order or capitals', () => {
    const r = [won('1', ['Andy', 'Jason'], [9, 4]), won('2', ['jason ', 'ANDY'], [2, 7]), won('3', ['Andy', 'Jason'], [1, 6]), won('4', ['Andy', 'Jason'], [5, 5]), won('5', ['Andy', 'Jo'], [0, 9])];
    expect(say(r, ['Andy', 'Jason'])).toBe('Andy leads Jason 2\u20131, with 1 halved.');
    expect(say(r, ['Jason', 'Andy'])).toBe('Andy leads Jason 2\u20131, with 1 halved.');
    expect(say(r, ['Andy', 'Sam'])).toBeNull();
  });
  it('covers level scores, halves, groups and nobody in particular', () => {
    expect(say([won('1', ['A', 'B'], [2, 1]), won('2', ['A', 'B'], [1, 2])], ['A', 'B'])).toBe('A and B are level at 1\u20131.');
    expect(say([won('1', ['A', 'B'], [2, 2])], ['A', 'B'])).toBe('A and B have halved their only round.');
    expect(say([won('1', ['A', 'B', 'C'], [2, 1, 0])], ['C', 'A', 'B'])).toBe('Rounds won: C 0, A 1, B 0.');
    expect(say([won('1', ['Player A', 'Player B'], [2, 1])], ['Player A', 'Player B'])).toBeNull();
  });
  it('records a round once, follows corrections, and drops it if reopened', () => {
    let r = start({ length: 'front' }), results: Result[] = [];
    for (let n = 1; r.step !== 'finished'; n++) { r = onward(hole(r, n)); results = record(results, r); }
    expect(results).toHaveLength(1);
    const before = results[0]!.points;
    const i = r.records.findIndex((x) => x.entry!.kind === 'strokes'), fixed = act(r, { type: 'correct', hole: i, entry: { kind: 'strokes', strokes: [1, 12] } });
    results = record(results, fixed);
    expect(results).toHaveLength(1);
    expect(results[0]!.points[0]).toBeGreaterThanOrEqual(before[0]!);
    expect(record(results, act(fixed, { type: 'cancelHole' }))).toEqual([]);
    expect(resultOf(fixed).table).toHaveLength(2);
  });
});
