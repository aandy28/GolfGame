import { CHAOS, FORMATS, PERSONALS, formatCard, suitsPar, type ChaosId, type FormatId, type PersonalId } from '../engine/cards';
import { CRICKET_ST_THOMAS as CST, courseProblems, handicapShots, holesFor } from '../engine/course';
import {
  HAND_LIMIT, act, blockedReason, chooser, currentHole, currentRecord, isLastHole, mustDiscard, scoreRound, stake, startRound,
  type Entry, type Play, type Player, type Round,
} from '../engine/game';

const start = (over: Partial<Parameters<typeof startRound>[0]> = {}) =>
  startRound({ names: ['Sam', 'Alex'], handicaps: [0, 0], course: CST, length: 'front', teeName: 'Yellow', seed: 1, ...over });

/** A round with chosen formats and entries, for checking the scoring alone. */
function scored(holes: { format: FormatId; entry: Entry; chaos?: ChaosId; plays?: Play[] }[], over = {}): Round {
  const r = start(over);
  r.records = holes.map((h) => ({ format: h.format, entry: h.entry, chaos: h.chaos ?? null, plays: h.plays ?? [] }));
  return r;
}
const strokes = (a: number, b: number): Entry => ({ kind: 'strokes', strokes: [a, b] });
const play = (player: Player, card: PersonalId, effect = card): Play => ({ player, card, effect });
const totals = (r: Round) => scoreRound(r).totals;

describe('the deck', () => {
  it('has 12 formats, 14 personal cards and 4 chaos cards', () => {
    expect([FORMATS.length, PERSONALS.length, CHAOS.length]).toEqual([12, 14, 4]);
    expect(new Set([...FORMATS, ...PERSONALS, ...CHAOS].map((c) => c.id)).size).toBe(30);
  });
});

describe('Cricket St Thomas', () => {
  it('matches the totals printed on the club card', () => {
    const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
    expect(sum(CST.holes.map((h) => h.par))).toBe(68);
    expect(CST.tees.map((t) => [sum(t.yards.slice(0, 9)), sum(t.yards.slice(9)), sum(t.yards)])).toEqual([[2864, 2382, 5246], [2695, 2334, 5029], [2628, 2234, 4862]]);
    expect(courseProblems(CST.name, CST.holes)).toEqual([]);
  });
  it('reports repeated and missing indexes', () => {
    const holes = CST.holes.map((h) => ({ ...h }));
    holes[1]!.index = 5; holes[2]!.index = 0;
    expect(courseProblems('', holes)).toHaveLength(3);
  });
});

describe('handicap shots', () => {
  it.each([0, 1, 12, 18, 28])('gives all %i shots over 18 holes', (gap) => {
    const [a, b] = handicapShots([gap, 0], CST.holes);
    expect(a.reduce((x, y) => x + y, 0)).toBe(gap);
    expect(b.every((x) => x === 0)).toBe(true);
    expect(Math.max(...a) - Math.min(...a)).toBeLessThanOrEqual(1);
  });
  it('halves the gap over 9 and gives them on the hardest holes', () => {
    const front = holesFor(CST, 'front').map((i) => CST.holes[i]!);
    expect(handicapShots([12, 24], front)).toEqual([Array(9).fill(0), [1, 0, 1, 1, 1, 0, 1, 0, 1]]);
    expect(handicapShots([1, 0], front)[0].reduce((x, y) => x + y)).toBe(1);
  });
});

describe('scoring', () => {
  it('carries two ties to the next winner', () => {
    const r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'light-bag', entry: strokes(5, 5) }, { format: 'straight-fight', entry: strokes(3, 4) }]);
    expect(totals(r)).toEqual([6, 0]);
  });
  it('counts net scores, except where the notice says not to', () => {
    const hc = { handicaps: [36, 0] as [number, number] };
    expect(totals(scored([{ format: 'straight-fight', entry: strokes(5, 4) }], hc))).toEqual([2, 0]);
    expect(totals(scored([{ format: 'last-fifty', entry: strokes(3, 2) }], hc))).toEqual([0, 2]);
  });
  it('scores Old Faithful, Duel and The Heist', () => {
    expect(totals(scored([{ format: 'old-faithful', entry: strokes(5, 6) }]))).toEqual([3, 0]);
    expect(totals(scored([{ format: 'duel', entry: strokes(4, 5) }]))).toEqual([2, 0]);
    expect(totals(scored([{ format: 'duel', entry: strokes(6, 4) }]))).toEqual([0, 3]);
    expect(totals(scored([{ format: 'heist', entry: strokes(4, 5) }]))).toEqual([1, -1]);
    expect(scoreRound(scored([{ format: 'heist', entry: strokes(4, 4) }])).carry).toBe(1);
  });
  it('scores Pin Hunter and Bidding War', () => {
    expect(totals(scored([{ format: 'pin-hunter', entry: { kind: 'nearest', winner: 1 } }]))).toEqual([0, 2]);
    expect(scoreRound(scored([{ format: 'pin-hunter', entry: { kind: 'nearest', winner: null } }])).carry).toBe(2);
    expect(totals(scored([{ format: 'bidding-war', entry: { kind: 'bid', bidder: 0, made: true } }]))).toEqual([3, 0]);
    expect(totals(scored([{ format: 'bidding-war', entry: { kind: 'bid', bidder: 0, made: false } }]))).toEqual([0, 3]);
  });
  it('makes carried points wait through Call It and Unlikely Allies', () => {
    const r = scored([
      { format: 'straight-fight', entry: strokes(4, 4) },
      { format: 'call-it', entry: { kind: 'exact', exact: [true, false] } },
      { format: 'allies', entry: { kind: 'allies', strokes: 4 } },
      { format: 'straight-fight', entry: strokes(5, 4) },
    ]);
    expect(totals(r)).toEqual([2, 4]);
    expect(scoreRound(r).holes[1]!.draws).toEqual([false, true]);
    expect(scoreRound(r).holes[2]!.draws).toEqual([true, true]);
  });
  it('doubles the hole for Jackpot but not the carry-over', () => {
    const r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'straight-fight', chaos: 'jackpot', entry: strokes(4, 5) }]);
    expect(totals(r)).toEqual([6, 0]);
  });
  it('doubles only what Double Down earns from the hole, and costs 1 otherwise', () => {
    const tie = { format: 'straight-fight' as const, entry: strokes(4, 4) };
    expect(totals(scored([tie, { format: 'straight-fight', entry: strokes(3, 4), plays: [play(0, 'double-down')] }]))).toEqual([6, 0]);
    expect(totals(scored([{ format: 'straight-fight', entry: strokes(5, 4), plays: [play(0, 'double-down')] }]))).toEqual([-1, 2]);
    expect(totals(scored([{ ...tie, plays: [play(1, 'double-down')] }]))).toEqual([0, -1]);
    expect(totals(scored([{ format: 'straight-fight', entry: strokes(3, 4), plays: [play(0, 'double-down'), play(1, 'copycat', 'double-down')] }]))).toEqual([4, -1]);
    expect(totals(scored([{ format: 'straight-fight', entry: strokes(3, 4), plays: [{ ...play(0, 'double-down'), cancelled: true }] }]))).toEqual([2, 0]);
  });
  it('caps a score at net bogey with Safety Net', () => {
    expect(totals(scored([{ format: 'straight-fight', entry: strokes(9, 6), plays: [play(0, 'safety-net')] }]))).toEqual([2, 0]);
  });
  it('splits carried points if the last hole is tied', () => {
    const nine = Array.from({ length: 9 }, () => ({ format: 'straight-fight' as const, entry: strokes(4, 4) }));
    expect(scoreRound(scored(nine))).toMatchObject({ totals: [9, 9], carry: 0 });
  });
});

const entryFor = (r: Round, n: number): Entry => {
  switch (formatCard(currentRecord(r).format).entry) {
    case 'strokes': return strokes(3 + (n % 4), 3 + ((n >> 2) % 4));
    case 'exact': return { kind: 'exact', exact: [n % 2 === 0, n % 3 === 0] };
    case 'nearest': return { kind: 'nearest', winner: ([0, 1, null] as const)[n % 3]! };
    case 'allies': return { kind: 'allies', strokes: 3 + (n % 5) };
    case 'bid': return { kind: 'bid', bidder: (n % 2) as Player, made: n % 3 === 0 };
  }
};
const cardsIn = (r: Round) => [...r.personalPile, ...r.personalDiscard, ...r.hands[0], ...r.hands[1]].sort();

describe('whole rounds', () => {
  it.each(['front', 'back', 'full'] as const)('plays 200 %s rounds without breaking a rule', (length) => {
    const all = PERSONALS.map((c) => c.id).sort();
    for (let seed = 1; seed <= 200; seed++) {
      let r = start({ seed, length, handicaps: [seed % 40, (seed * 7) % 40] });
      let n = seed, chaos = 0;
      while (r.step !== 'finished') {
        const rec = currentRecord(r);
        if (rec.chaos) chaos++;
        if (rec.choices) { expect(chooser(r)).not.toBeNull(); expect(new Set(rec.choices).size).toBe(3); r = act(r, { type: 'choose', format: rec.choices[n % 3]! }); }
        expect(suitsPar(formatCard(currentRecord(r).format), currentHole(r).par)).toBe(true);
        for (const step of ['notice', 'playing']) {
          for (const p of [0, 1] as Player[]) for (const c of [...r.hands[p]]) {
            if (n++ % 3) continue;
            const why = blockedReason(r, p, c), after = act(r, { type: 'play', player: p, card: c, give: r.hands[p].find((x) => x !== c) });
            expect(after === r).toBe(why !== null);
            r = after;
            expect(cardsIn(r)).toEqual(all);
          }
          if (step === 'notice') r = act(r, { type: 'teeOff' });
        }
        r = act(r, { type: 'sign', entry: entryFor(r, n++) });
        expect(r.step).toBe('signed');
        for (let p = mustDiscard(r); p !== null; p = mustDiscard(r)) {
          expect(act(r, { type: 'next' })).toBe(r);
          r = act(r, { type: 'discard', player: p, card: r.hands[p][0]! });
        }
        expect(Math.max(...r.hands.map((h) => h.length))).toBeLessThanOrEqual(HAND_LIMIT);
        expect(cardsIn(r)).toEqual(all);
        r = act(r, { type: 'next' });
      }
      expect(isLastHole(r)).toBe(true);
      if (length !== 'full') expect(chaos).toBeLessThanOrEqual(4);
      const s = scoreRound(r);
      expect(s.holes).toHaveLength(r.holes.length);
      expect(JSON.parse(JSON.stringify(r))).toEqual(r);
    }
  });
});

describe('slips', () => {
  const holding = (a: PersonalId[], b: PersonalId[], format: FormatId = 'straight-fight') => {
    const r = start(); r.hands = [a, b]; r.records = [{ format, chaos: null, plays: [], entry: null }]; return r;
  };
  it('enforces timing and one slip per hole', () => {
    let r = holding(['club-thief', 'nudge'], ['head-start']);
    expect(blockedReason(r, 0, 'nudge')).toMatch(/Wait/);
    r = act(r, { type: 'play', player: 0, card: 'club-thief' });
    expect(blockedReason(r, 0, 'nudge')).toMatch(/One slip/);
    r = act(r, { type: 'teeOff' });
    expect(blockedReason(r, 1, 'head-start')).toMatch(/Too late/);
  });
  it('lets Not So Fast cancel a slip, and undo a Blind Swap', () => {
    let r = holding(['blind-swap', 'nudge'], ['not-so-fast', 'forgiven']);
    r.seed = 3;
    const before = r;
    for (let seed = 1; seed < 30; seed++) {
      r = act({ ...before, seed }, { type: 'play', player: 0, card: 'blind-swap', give: 'nudge' });
      if (r.hands[1].includes('not-so-fast')) break;
    }
    expect(r.hands).toEqual([['forgiven'], ['not-so-fast', 'nudge']]);
    r = act(r, { type: 'play', player: 1, card: 'not-so-fast' });
    expect(r.hands).toEqual([['nudge'], ['forgiven']]);
    expect(currentRecord(r).plays[0]!.cancelled).toBe(true);
  });
  it('makes Copycat copy the last slip', () => {
    let r = holding(['double-down'], ['copycat']);
    expect(blockedReason(r, 1, 'copycat')).toMatch(/Nothing/);
    r = act(r, { type: 'play', player: 0, card: 'double-down' });
    r = act(r, { type: 'play', player: 1, card: 'copycat' });
    expect(currentRecord(r).plays[1]!.effect).toBe('double-down');
  });
  it('blocks slips that would do nothing on this notice', () => {
    expect(blockedReason(holding(['double-down'], [], 'allies'), 0, 'double-down')).toMatch(/no points/);
    expect(blockedReason(holding(['safety-net'], [], 'last-fifty'), 0, 'safety-net')).toMatch(/no effect/);
  });
});

it('recalculates later totals when an earlier hole is corrected', () => {
  let r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'straight-fight', entry: strokes(4, 5) }]);
  expect(totals(r)).toEqual([4, 0]);
  r = act(r, { type: 'correct', hole: 0, entry: strokes(5, 4) });
  expect(totals(r)).toEqual([2, 2]);
});

it('shows carried points in the stake', () => {
  const r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'duel', entry: strokes(4, 4) }]);
  r.records[1]!.entry = null;
  expect(stake(r)).toEqual({ hole: 2, carried: 2 });
});
