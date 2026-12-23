import { CHAOS, FORMATS, PERSONALS, clash, formatCard, ruleFor, suitsPar, whenFor, type ChaosId, type FormatId, type PersonalId } from '../engine/cards';
import { courseProblems, handicapShots, holesFor } from '../engine/course';
import {
  HAND_LIMIT, act, blockedReason, cardsSeen, chooser, currentHole, currentRecord, isLastHole, mustDiscard, onTheSpot, scoreRound, stake, startRound,
  holeToCancel, needsTarget, untouchable, type Entry, type Play, type Player, type Round,
} from '../engine/game';
import { drawLabel, pointsLabel, stampLabel } from '../ui/words';
import { SAMPLE_COURSE as CST } from './fixtures/course';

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
  const all = [...FORMATS, ...PERSONALS, ...CHAOS];
  it('plays a tee with its own indexes from those, and the rest from the main ones', () => {
    const own = CST.holes.map((h) => ({ ...h, index: 19 - h.index }));
    const course = { ...CST, tees: CST.tees.map((t) => (t.name === 'Blue' ? { ...t, holes: own } : t)) };
    const at = (teeName: string) => startRound({ names: ['Sam', 'Alex'], handicaps: [9, 0], course, length: 'full', teeName, seed: 1 }).holes.map((h) => h.index);
    expect(at('Blue')).toEqual(own.map((h) => h.index));
    expect(at('White')).toEqual(CST.holes.map((h) => h.index));
  });
  it('has 36 formats, 48 personal cards and 16 chaos cards, all different', () => {
    expect([FORMATS.length, PERSONALS.length, CHAOS.length]).toEqual([36, 48, 16]);
    expect(new Set(all.map((c) => c.id)).size).toBe(100);
    expect(new Set(all.map((c) => c.name)).size).toBe(100);
    expect(new Set(PERSONALS.map((c) => c.number)).size).toBe(48);
  });
  it('fits on the signs and slips', () => {
    all.forEach((c) => { expect(c.name.length).toBeLessThanOrEqual(16); expect(Math.max(...c.name.split(/[ -]/).map((w) => w.length))).toBeLessThanOrEqual(10); });
    FORMATS.forEach((f) => { expect(f.rule.length).toBeLessThanOrEqual(135); expect((f.prompt ?? '').length).toBeLessThanOrEqual(9); });
    PERSONALS.forEach((p) => expect(p.rule.length).toBeLessThanOrEqual(135));
    CHAOS.forEach((c) => { expect(c.rule.length).toBeLessThanOrEqual(100); expect(c.joke.length).toBeLessThanOrEqual(40); });
  });
  it('never says both, neither or your rival picks when three or four are playing', () => {
    FORMATS.forEach((f) => { const t = ruleFor(f, 4); expect(t).not.toMatch(/\bboth\b|\bneither\b|rival/i); expect(t.length).toBeLessThanOrEqual(135); });
    PERSONALS.forEach((p) => { expect(`${ruleFor(p, 3)} ${whenFor(p, 3)}`).not.toMatch(/\bboth\b|\bneither\b|\beither\b/i); if (p.type === 'permit') expect(ruleFor(p, 3)).not.toMatch(/your rival/i); });
    CHAOS.forEach((c) => { const t = ruleFor(c, 4); expect(t).not.toMatch(/\bboth\b|rival/i); expect(t.length).toBeLessThanOrEqual(100); });
    FORMATS.forEach((f) => expect(ruleFor(f, 2)).toBe(f.rule));
  });
  it('has plenty of notices for every par', () => {
    [3, 4, 5].forEach((par) => expect(FORMATS.filter((f) => suitsPar(f, par)).length).toBeGreaterThanOrEqual(24));
  });
});

describe('courses', () => {
  it('has a sample that matches its printed totals', () => {
    const sum = (x: (number | null)[]) => x.reduce<number>((a, b) => a + (b ?? 0), 0);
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
    const [a, b] = handicapShots([gap, 0], CST.holes) as [number[], number[]];
    expect(a.reduce((x, y) => x + y, 0)).toBe(gap);
    expect(b.every((x) => x === 0)).toBe(true);
    expect(Math.max(...a) - Math.min(...a)).toBeLessThanOrEqual(1);
  });
  it('halves the gap over 9 and gives them on the hardest holes', () => {
    const front = holesFor(CST, 'front').map((i) => CST.holes[i]!);
    expect(handicapShots([12, 24], front)).toEqual([Array(9).fill(0), [1, 0, 1, 1, 1, 0, 1, 0, 1]]);
    expect(handicapShots([1, 0], front)[0]!.reduce((x, y) => x + y)).toBe(1);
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
  it('applies the slips that change points', () => {
    const win = { format: 'straight-fight' as const, entry: strokes(3, 4) }, tie = { format: 'straight-fight' as const, entry: strokes(4, 4) };
    expect(totals(scored([{ ...win, plays: [play(1, 'runner-up')] }]))).toEqual([2, 1]);
    expect(totals(scored([{ ...win, plays: [play(1, 'function-tax')] }]))).toEqual([1, 0]);
    expect(totals(scored([tie, { ...win, plays: [play(0, 'double-down'), play(1, 'function-tax')] }]))).toEqual([5, 0]);
    expect(totals(scored([tie, { ...tie, plays: [play(1, 'casting-vote')] }]))).toEqual([0, 4]);
    expect(scoreRound(scored([{ ...tie, plays: [play(1, 'casting-vote'), play(0, 'copycat', 'casting-vote')] }])).carry).toBe(2);
  });
  it('gives a tied Underdog hole to the player behind', () => {
    const r = scored([{ format: 'straight-fight', entry: strokes(3, 4) }, { format: 'duel', chaos: 'underdog', entry: strokes(4, 4) }]);
    expect(totals(r)).toEqual([2, 2]);
    expect(scoreRound(scored([{ format: 'duel', chaos: 'underdog', entry: strokes(4, 4) }])).carry).toBe(2);
  });
  it('puts the leader on the spot for Heavy Crown', () => {
    const r = scored([{ format: 'straight-fight', entry: strokes(5, 4) }, { format: 'heavy-crown', entry: { kind: 'bid', bidder: 1, made: false } }], { handicaps: [4, 4] });
    expect([onTheSpot(r, 0), onTheSpot(r, 1)]).toEqual([0, 1]);
    expect(onTheSpot(start({ handicaps: [20, 9] }), 0)).toBe(1);
  });
  it('splits carried points if the last hole is tied', () => {
    const nine = Array.from({ length: 9 }, () => ({ format: 'straight-fight' as const, entry: strokes(4, 4) }));
    expect(scoreRound(scored(nine))).toMatchObject({ totals: [9, 9], carry: 0 });
  });
});

const entryFor = (r: Round, n: number): Entry => {
  switch (formatCard(currentRecord(r).format).entry) {
    case 'strokes': return { kind: 'strokes', strokes: r.names.map((_, p) => 3 + ((n >> (2 * p)) % 4)) };
    case 'exact': return { kind: 'exact', exact: r.names.map((_, p) => n % (p + 2) === 0) };
    case 'nearest': return { kind: 'nearest', winner: [...r.names.keys(), null][n % (r.names.length + 1)]! };
    case 'allies': return { kind: 'allies', strokes: 3 + (n % 5) };
    case 'bid': return { kind: 'bid', bidder: n % r.names.length, made: n % 3 === 0 };
  }
};
const cardsIn = (r: Round) => [...r.personalPile, ...r.personalDiscard, ...r.hands.flat()].sort();

describe('whole rounds', () => {
  it.each([2, 3, 4].flatMap((n) => (['front', 'back', 'full'] as const).map((length) => [n, length] as const)))('plays 200 rounds for %i, %s, without breaking a rule', (size, length) => {
    const names = ['Sam', 'Alex', 'Jo', 'Lee'].slice(0, size);
    const all = PERSONALS.map((c) => c.id).sort();
    const chaosPerRound: number[] = [];
    let chaos = 0;
    for (let seed = 1; seed <= 200; seed++) {
      let r = start({ names, seed, length, handicaps: names.map((_, p) => (seed * (p * 6 + 1)) % 40) });
      let n = seed;
      while (r.step !== 'finished') {
        const rec = currentRecord(r), began = r;
        if (rec.chaos) { chaos++; expect(clash(rec.chaos, rec.format)).toBe(false); }
        if (rec.choices) { expect(chooser(r)).not.toBeNull(); expect(new Set(rec.choices).size).toBe(3); r = act(r, { type: 'choose', format: rec.choices[n % 3]! }); }
        expect(suitsPar(formatCard(currentRecord(r).format), currentHole(r).par)).toBe(true);
        for (const step of ['notice', 'playing']) {
          for (const p of names.keys()) for (const c of [...r.hands[p]!]) {
            if (n++ % 3 || !r.hands[p]!.includes(c)) continue;
            const target = needsTarget(r, c) ? [...names.keys()].filter((x) => !untouchable(r, p, c, x))[0] : undefined;
            const why = blockedReason(r, p, c), after = act(r, { type: 'play', player: p, card: c, give: r.hands[p]!.find((x) => x !== c), target });
            expect(after === r).toBe(why !== null);
            r = after;
            expect(cardsIn(r)).toEqual(all);
            const hit = currentRecord(r).plays.filter((x) => !x.cancelled && x.target !== undefined).map((x) => x.target);
            expect(new Set(hit).size).toBe(hit.length);
          }
          if (step === 'notice') r = act(r, { type: 'teeOff' });
        }
        r = act(r, { type: 'sign', entry: entryFor(r, n++) });
        expect(r.step).toBe('signed');
        if (seed % 10 === 0) {
          const undone = act(r, { type: 'cancelHole' });
          expect(undone).toEqual(began);
          expect(cardsIn(undone)).toEqual(all);
        }
        if (size > 2) expect(mustDiscard(r)).toBeNull();
        for (let p = mustDiscard(r); p !== null; p = mustDiscard(r)) {
          expect(act(r, { type: 'next' })).toBe(r);
          r = act(r, { type: 'discard', player: p, card: r.hands[p]![0]! });
        }
        expect(Math.max(...r.hands.map((h) => h.length))).toBeLessThanOrEqual(HAND_LIMIT);
        expect(cardsIn(r)).toEqual(all);
        r = act(r, { type: 'next' });
      }
      expect(isLastHole(r)).toBe(true);
      chaosPerRound.push(chaos);
      chaos = 0;
      const s = scoreRound(r);
      expect(s.holes).toHaveLength(r.holes.length);
      expect(s.totals).toHaveLength(size);
      expect(s.totals.every(Number.isFinite)).toBe(true);
      expect(JSON.parse(JSON.stringify(r))).toEqual(r);
    }
    // A little chaos: any other business comes up about twice over nine holes, and four times over eighteen.
    const mean = chaosPerRound.reduce((a, b) => a + b, 0) / chaosPerRound.length;
    expect(mean).toBeGreaterThan(length === 'full' ? 3 : 1.2);
    expect(mean).toBeLessThan(length === 'full' ? 5.5 : 2.8);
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
      if (r.hands[1]!.includes('not-so-fast')) break;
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
  it('lets Fresh Paper replace the other slips, and be overruled', () => {
    const before = holding(['fresh-paper', 'nudge', 'forgiven'], ['not-so-fast']);
    before.personalPile = PERSONALS.map((c) => c.id).filter((c) => !['fresh-paper', 'nudge', 'forgiven', 'not-so-fast'].includes(c));
    let r = act(before, { type: 'play', player: 0, card: 'fresh-paper' });
    expect(r.hands[0]).toEqual(before.personalPile.slice(0, 2));
    r = act(r, { type: 'play', player: 1, card: 'not-so-fast' });
    expect(r.hands).toEqual([['nudge', 'forgiven'], []]);
    expect(cardsIn(r)).toEqual(PERSONALS.map((c) => c.id).sort());
  });
  it('lets Office Closed stop everything except Not So Fast', () => {
    let r = act(holding(['office-closed'], ['head-start', 'not-so-fast']), { type: 'play', player: 0, card: 'office-closed' });
    expect(blockedReason(r, 1, 'head-start')).toMatch(/closed the office/);
    r = act(r, { type: 'play', player: 1, card: 'not-so-fast' });
    expect(currentRecord(r).plays[0]!.cancelled).toBe(true);
  });
  it('draws an extra slip each for Extra Post', () => {
    let r = holding([], []); r.records[0]!.chaos = 'extra-post';
    r = act(act(r, { type: 'teeOff' }), { type: 'sign', entry: strokes(3, 4) });
    expect(r.hands.map((h) => h.length)).toEqual([1, 2]);
  });
  it('blocks slips that would do nothing on this notice', () => {
    expect(blockedReason(holding(['good-conduct'], [], 'pin-hunter'), 0, 'good-conduct')).toMatch(/not compared/);
    expect(blockedReason(holding(['function-tax'], [], 'merger'), 0, 'function-tax')).toMatch(/no points/);
    expect(blockedReason(holding(['double-down'], [], 'allies'), 0, 'double-down')).toMatch(/no points/);
    expect(blockedReason(holding(['safety-net'], [], 'last-fifty'), 0, 'safety-net')).toMatch(/not compared/);
  });
});

it('recalculates later totals when an earlier hole is corrected', () => {
  let r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'straight-fight', entry: strokes(4, 5) }]);
  expect(totals(r)).toEqual([4, 0]);
  r = act(r, { type: 'correct', hole: 0, entry: strokes(5, 4) });
  expect(totals(r)).toEqual([2, 2]);
});

it('keeps back the cards seen last time', () => {
  for (let seed = 1; seed < 40; seed++) {
    let first = start({ seed });
    while (first.step !== 'finished') {
      if (currentRecord(first).choices) first = act(first, { type: 'choose', format: currentRecord(first).choices![0]! });
      first = act(first, { type: 'teeOff' });
      first = act(first, { type: 'sign', entry: entryFor(first, seed) });
      for (let p = mustDiscard(first); p !== null; p = mustDiscard(first)) first = act(first, { type: 'discard', player: p, card: first.hands[p]![0]! });
      first = act(first, { type: 'next' });
    }
    const seen = cardsSeen(first), again = start({ seed: seed + 500, recent: seen });
    expect(again.hands.flat().some((c) => seen.includes(c))).toBe(false);
    expect(seen).not.toContain(again.records[0]!.format);
  }
});

it('shows carried points in the stake', () => {
  const r = scored([{ format: 'straight-fight', entry: strokes(4, 4) }, { format: 'duel', entry: strokes(4, 4) }]);
  r.records[1]!.entry = null;
  expect(stake(r)).toEqual({ hole: 2, carried: 2 });
});

describe('three and four players', () => {
  const four = { names: ['Sam', 'Alex', 'Jo', 'Lee'], handicaps: [0, 0, 0, 0] };
  const all = (...n: number[]): Entry => ({ kind: 'strokes', strokes: n });
  const fight = (...n: number[]) => ({ format: 'straight-fight' as const, entry: all(...n) });
  it('gives shots off the lowest handicap', () => {
    const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
    expect(handicapShots([24, 12, 30, 12], CST.holes).map(sum)).toEqual([12, 0, 18, 0]);
  });
  it('needs one outright winner, and carries a tie for the lead', () => {
    expect(totals(scored([fight(5, 4, 6, 5)], four))).toEqual([0, 2, 0, 0]);
    const r = scored([fight(4, 4, 6, 5), fight(5, 5, 3, 5)], four);
    expect(totals(r)).toEqual([0, 0, 4, 0]);
    expect(scoreRound(r).holes[1]!.draws).toEqual([true, true, false, true]);
  });
  it('pays everyone else when a bid is missed, and leaves the carry-over waiting', () => {
    const r = scored([fight(4, 4, 4, 4), { format: 'bidding-war', entry: { kind: 'bid', bidder: 2, made: false } }, fight(3, 4, 4, 4)], four);
    expect(totals(r)).toEqual([5, 1, 0, 1]);
    expect(scoreRound(r).holes[1]!).toMatchObject({ winner: null, carry: 2, draws: [false, false, true, false] });
    expect(totals(scored([{ format: 'heavy-crown', chaos: 'jackpot', entry: { kind: 'bid', bidder: 0, made: true } }], four))).toEqual([4, 0, 0, 0]);
  });
  it('takes a point from everyone else for The Heist', () => {
    expect(totals(scored([{ format: 'heist', entry: all(5, 3, 4, 4) }], four))).toEqual([-1, 1, -1, -1]);
  });
  it('measures a Duel against the next best score', () => {
    expect(totals(scored([{ format: 'duel', entry: all(3, 4, 7, 7) }], four))).toEqual([2, 0, 0, 0]);
    expect(totals(scored([{ format: 'duel', entry: all(3, 5, 7, 7) }], four))).toEqual([3, 0, 0, 0]);
  });
  it('settles ties only among those who tied', () => {
    expect(totals(scored([{ ...fight(4, 4, 6, 6), plays: [play(2, 'casting-vote')] }], four))).toEqual([0, 0, 0, 0]);
    expect(totals(scored([{ ...fight(4, 4, 6, 6), plays: [play(1, 'casting-vote')] }], four))).toEqual([0, 2, 0, 0]);
    expect(totals(scored([fight(3, 4, 4, 4), { format: 'duel', chaos: 'underdog', entry: all(4, 4, 6, 6) }], four))).toEqual([2, 2, 0, 0]);
    expect(scoreRound(scored([{ format: 'duel', chaos: 'underdog', entry: all(4, 4, 6, 6) }], four)).carry).toBe(2);
  });
  it('taxes only the player named', () => {
    const tax = (target: Player): Play => ({ ...play(3, 'function-tax'), target });
    expect(totals(scored([{ ...fight(3, 4, 4, 4), plays: [tax(0)] }], four))).toEqual([1, 0, 0, 0]);
    expect(totals(scored([{ ...fight(3, 4, 4, 4), plays: [tax(1)] }], four))).toEqual([2, 0, 0, 0]);
  });
  it('reports points nobody won at the end', () => {
    const r = scored(Array.from({ length: 9 }, () => fight(4, 4, 4)), { names: ['Sam', 'Alex', 'Jo'], handicaps: [0, 0, 0] });
    expect(scoreRound(r)).toMatchObject({ totals: [0, 0, 0], unclaimed: 18, carry: 0 });
  });

  const holding = (...hands: PersonalId[][]) => { const r = start(four); r.hands = hands; r.records = [{ format: 'straight-fight', chaos: null, plays: [], entry: null }]; return r; };
  it('makes a complaint name its target, once each a hole', () => {
    let r = holding(['club-thief'], ['sand-levy'], ['function-tax'], ['office-closed']);
    expect(needsTarget(r, 'club-thief')).toBe(true);
    expect(act(r, { type: 'play', player: 0, card: 'club-thief' })).toBe(r);
    expect(act(r, { type: 'play', player: 0, card: 'club-thief', target: 0 })).toBe(r);
    r = act(r, { type: 'play', player: 0, card: 'club-thief', target: 2 });
    expect(untouchable(r, 1, 'sand-levy', 2)).toMatch(/Had one/);
    expect(act(r, { type: 'play', player: 1, card: 'sand-levy', target: 2 })).toBe(r);
    expect(act(r, { type: 'play', player: 1, card: 'sand-levy', target: 0 })).not.toBe(r);
  });
  it('closes the office only for the player named', () => {
    const r = act(holding(['office-closed'], ['head-start'], ['head-start'], []), { type: 'play', player: 0, card: 'office-closed', target: 1 });
    expect(blockedReason(r, 1, 'head-start')).toMatch(/Sam has closed/);
    expect(blockedReason(r, 2, 'head-start')).toBeNull();
  });
  it('lets anyone overrule the latest slip, and only that one', () => {
    let r = holding(['fresh-paper', 'nudge'], ['head-start'], ['not-so-fast'], ['copycat', 'not-so-fast']);
    r = act(r, { type: 'play', player: 0, card: 'fresh-paper' });
    r = act(r, { type: 'play', player: 1, card: 'head-start' });
    r = act(r, { type: 'play', player: 2, card: 'not-so-fast' });
    expect(currentRecord(r).plays.map((x) => !!x.cancelled)).toEqual([false, true, false]);
    expect(blockedReason(r, 3, 'not-so-fast')).toMatch(/Nobody/);
  });
  it('swaps with the player named, and puts it back if overruled', () => {
    let r = holding(['blind-swap', 'nudge'], ['forgiven'], ['do-over'], ['not-so-fast']);
    r = act(r, { type: 'play', player: 0, card: 'blind-swap', give: 'nudge', target: 2 });
    expect(r.hands).toEqual([['do-over'], ['forgiven'], ['nudge'], ['not-so-fast']]);
    r = act(r, { type: 'play', player: 3, card: 'not-so-fast' });
    expect(r.hands).toEqual([['nudge'], ['forgiven'], ['do-over'], []]);
  });
  it('gives nothing to a full envelope, and says so', () => {
    let r = holding(['nudge', 'forgiven', 'do-over'], [], [], []);
    r = act(act(r, { type: 'teeOff' }), { type: 'sign', entry: all(5, 4, 5, 5) });
    expect(currentRecord(r).drew).toEqual([false, false, true, true]);
    expect(mustDiscard(r)).toBeNull();
    expect(drawLabel(scoreRound(r).holes[0]!, currentRecord(r).drew, r.names, false)).toBe("Jo and Lee each draw a slip. Sam's envelope is full.");
  });
  it('sums up a hole in words', () => {
    const say = (h: Parameters<typeof scored>[0][0]) => { const r = scored([h], four), x = scoreRound(r).holes[0]!; return [stampLabel(x, formatCard(h.format), h.entry, r.names), pointsLabel(x, r.names)]; };
    expect(say({ format: 'heist', entry: all(3, 4, 4, 4) })).toEqual(['Sam +1', 'Sam +1, others \u22121']);
    expect(say({ format: 'bidding-war', entry: { kind: 'bid', bidder: 2, made: false } })).toEqual(['Jo missed', 'All but Jo +1']);
    expect(say({ format: 'call-it', entry: { kind: 'exact', exact: [true, false, true, false] } })).toEqual(['2 right', 'Sam, Jo +2']);
    expect(say(fight(4, 4, 5, 5))).toEqual(['Tied', 'Tied']);
  });
});

describe('cancelling a hole', () => {
  const signHole = (r: Round) => { const picked = currentRecord(r).choices ? act(r, { type: 'choose', format: currentRecord(r).choices![0]! }) : r; return act(act(picked, { type: 'teeOff' }), { type: 'sign', entry: entryFor(picked, 1) }); };
  const settle = (r: Round) => { let x = r; for (let p = mustDiscard(x); p !== null; p = mustDiscard(x)) x = act(x, { type: 'discard', player: p, card: x.hands[p]![0]! }); return act(x, { type: 'next' }); };
  it('offers nothing before anything has happened', () => {
    const r = start({});
    expect(holeToCancel(r)).toBeNull();
    expect(act(r, { type: 'cancelHole' })).toBe(r);
  });
  it('goes back to the previous hole from a fresh notice, and keeps going back', () => {
    const one = start({}), two = settle(signHole(one)), three = settle(signHole(two));
    expect(holeToCancel(three)).toBe(1);
    const back = act(three, { type: 'cancelHole' });
    expect(back).toEqual(two);
    expect(act(back, { type: 'cancelHole' })).toEqual(one);
  });
  it('keeps corrections made to earlier holes', () => {
    const two = settle(signHole(start({ seed: 5 }))), entry = entryFor({ ...two, records: two.records.slice(0, 1) }, 2);
    const fixed = act(act(two, { type: 'teeOff' }), { type: 'correct', hole: 0, entry });
    const back = act(fixed, { type: 'cancelHole' });
    expect(back.records[0]!.entry).toEqual(entry);
    expect(back.step).toBe('notice');
  });
  it('reopens the last hole of a finished round', () => {
    let r = start({});
    while (r.step !== 'finished') r = settle(signHole(r));
    expect(holeToCancel(r)).toBe(8);
    const back = act(r, { type: 'cancelHole' });
    expect(back).toMatchObject({ step: 'notice' });
    expect(scoreRound(back).holes).toHaveLength(8);
  });
  it('copes with a round saved before holes could be cancelled', () => {
    const { starts, ...old } = settle(signHole(start({})));
    expect(starts).toHaveLength(2);
    expect(holeToCancel(old)).toBeNull();
    const later = settle(signHole(old));
    expect(holeToCancel(later)).toBeNull();
    expect(holeToCancel(signHole(later))).toBe(2);
  });
});
