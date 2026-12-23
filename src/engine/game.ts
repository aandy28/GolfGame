import {
  CHANGES_SCORE, CHAOS, FORMATS, PERSONALS, clash, formatCard, isChaos, personalCard, suitsPar,
  type ChaosId, type FormatId, type PersonalId, type Timing,
} from './cards';
import { handicapShots, holesFor, holesFrom, type Course, type Hole, type Length } from './course';
import { next, shuffle } from './rng';

export type Player = 0 | 1;
export type Pair<T> = [T, T];
export const rivalOf = (p: Player): Player => (p === 0 ? 1 : 0);
export const HAND_LIMIT = 3;

export type Entry =
  | { kind: 'strokes'; strokes: Pair<number> }
  | { kind: 'exact'; exact: Pair<boolean> }
  | { kind: 'nearest'; winner: Player | null }
  | { kind: 'allies'; strokes: number }
  | { kind: 'bid'; bidder: Player; made: boolean };

export interface Play {
  player: Player;
  card: PersonalId;
  /** The card whose effect applies. Differs from card only for Copycat. */
  effect: PersonalId;
  cancelled?: boolean;
  swap?: { gave: PersonalId; got: PersonalId };
  /** Fresh Paper: everything as it was before, in case it is overruled. */
  undo?: { hand: PersonalId[]; pile: PersonalId[]; discard: PersonalId[] };
}

export interface HoleRecord {
  format: FormatId;
  chaos: ChaosId | null;
  /** Jackpot: formats the trailing player is choosing from. */
  choices?: FormatId[];
  plays: Play[];
  entry: Entry | null;
}

/** notice: before teeing off. playing: teed off. signed: scores in, ready for the next hole. */
export type Step = 'notice' | 'playing' | 'signed' | 'finished';

export interface Round {
  version: 1;
  names: Pair<string>;
  handicaps: Pair<number>;
  courseName: string;
  courseId: string;
  length: Length;
  tee: { name: string; colour: string } | null;
  holes: (Hole & { yards?: number })[];
  records: HoleRecord[];
  step: Step;
  seed: number;
  formatPile: (FormatId | ChaosId)[];
  formatDiscard: (FormatId | ChaosId)[];
  personalPile: PersonalId[];
  personalDiscard: PersonalId[];
  hands: Pair<PersonalId[]>;
}

export interface NewRound {
  names: Pair<string>; handicaps: Pair<number>; course: Course; length: Length; teeName: string | null; seed: number;
  /** Cards seen last time. They go to the bottom of the piles so the next round feels different. */
  recent?: readonly string[];
}

/** Telegrams shuffled into the notices: about two over nine holes and four over eighteen. */
const CHAOS_IN_PLAY = { short: 7, long: 8 };

const copy = (r: Round): Round => JSON.parse(JSON.stringify(r)) as Round;

export function startRound(o: NewRound): Round {
  const picked = holesFor(o.course, o.length);
  const tee = o.course.tees.find((t) => t.name === o.teeName) ?? o.course.tees[0] ?? null;
  let seed = o.seed;
  let chaos: ChaosId[], formatPile: (FormatId | ChaosId)[], personalPile: PersonalId[];
  const freshFirst = <T extends string>(ids: T[]) => [...ids.filter((id) => !o.recent?.includes(id)), ...ids.filter((id) => o.recent?.includes(id))];
  [chaos, seed] = shuffle(CHAOS.map((c) => c.id), seed);
  const used = freshFirst(chaos).slice(0, picked.length >= 18 ? CHAOS_IN_PLAY.long : CHAOS_IN_PLAY.short);
  [formatPile, seed] = shuffle([...FORMATS.map((f) => f.id), ...used], seed);
  [personalPile, seed] = shuffle(PERSONALS.map((c) => c.id), seed);
  formatPile = freshFirst(formatPile);
  personalPile = freshFirst(personalPile);
  const r: Round = {
    version: 1, names: o.names, handicaps: o.handicaps, courseName: o.course.name, courseId: o.course.id, length: o.length,
    tee: tee && { name: tee.name, colour: tee.colour },
    holes: picked.map((i) => ({ ...holesFrom(o.course, tee?.name)[i]!, ...(tee?.yards[i] ? { yards: tee.yards[i]! } : {}) })),
    records: [], step: 'notice', seed, formatPile, formatDiscard: [], personalPile, personalDiscard: [], hands: [[], []],
  };
  for (let i = 0; i < 2; i++) { drawPersonal(r, 0); drawPersonal(r, 1); }
  turnOver(r);
  return r;
}

/** Every card that came out in a round. */
export const cardsSeen = (r: Round): string[] => [
  ...r.records.flatMap((x) => [x.format, ...(x.chaos ? [x.chaos] : [])]), ...r.personalDiscard, ...r.hands[0], ...r.hands[1],
];

function drawPersonal(r: Round, p: Player) {
  if (!r.personalPile.length) {
    [r.personalPile, r.seed] = shuffle(r.personalDiscard, r.seed);
    r.personalDiscard = [];
  }
  const card = r.personalPile.shift();
  if (card) r.hands[p].push(card);
}

/** Next format that suits the par. Unsuitable ones go back in the pile; chaos is reported through onChaos. */
function drawFormat(r: Round, par: number, allowed: (id: FormatId) => boolean, onChaos?: (id: ChaosId) => boolean): FormatId {
  const skipped: (FormatId | ChaosId)[] = [];
  let found: FormatId | undefined;
  for (let pass = 0; pass < 2 && !found; pass++) {
    while (r.formatPile.length) {
      const id = r.formatPile.shift()!;
      if (isChaos(id)) { if (!onChaos?.(id)) skipped.push(id); continue; }
      if (suitsPar(formatCard(id), par) && allowed(id)) { found = id; break; }
      skipped.push(id);
    }
    if (!found) { [r.formatPile, r.seed] = shuffle(r.formatDiscard, r.seed); r.formatDiscard = []; }
  }
  r.formatPile.push(...skipped);
  return found ?? 'straight-fight';
}

function turnOver(r: Round) {
  const hole = r.holes[r.records.length]!;
  let chaos: ChaosId | null = null;
  const take = (id: ChaosId) => (chaos ? false : ((chaos = id), true));
  // A Jackpot on a notice with no points would be a poor joke.
  const allowed = (id: FormatId) => !chaos || (!clash(chaos, id) && (chaos !== 'jackpot' || formatCard(id).points > 0));
  const format = drawFormat(r, hole.par, allowed, take);
  const rec: HoleRecord = { format, chaos, plays: [], entry: null };
  if (rec.chaos === 'pass-it-on') r.hands = [r.hands[1], r.hands[0]];
  if (rec.chaos === 'jackpot') {
    const { totals } = scoreRound(r);
    if (totals[0] !== totals[1]) rec.choices = [format, drawFormat(r, hole.par, allowed), drawFormat(r, hole.par, allowed)];
  }
  r.records.push(rec);
  r.step = 'notice';
}

export const currentIndex = (r: Round) => r.records.length - 1;
export const currentRecord = (r: Round) => r.records[currentIndex(r)]!;
export const currentHole = (r: Round) => r.holes[currentIndex(r)]!;
export const isLastHole = (r: Round) => r.records.length >= r.holes.length;

/** Who picks the notice after a Jackpot, or null when nobody has to. */
export function chooser(r: Round): Player | null {
  if (!currentRecord(r).choices) return null;
  const { totals } = scoreRound(r);
  return totals[0] < totals[1] ? 0 : 1;
}

// ---------- scoring ----------

export interface HoleScore {
  /** Points each player gained or lost, including any carry-over won. */
  points: Pair<number>;
  winner: Player | null;
  /** Points left waiting after this hole. */
  carry: number;
  /** Who draws a slip. */
  draws: Pair<boolean>;
}
export interface Scores { holes: HoleScore[]; totals: Pair<number>; carry: number; }

const active = (rec: HoleRecord, p: Player, effect: PersonalId) =>
  rec.plays.some((x) => x.player === p && x.effect === effect && !x.cancelled);

function scoreHole(rec: HoleRecord, par: number, shots: Pair<number>, carryIn: number, before: Pair<number>): HoleScore {
  const f = formatCard(rec.format), e = rec.entry!;
  const times = rec.chaos === 'jackpot' ? 2 : 1;
  const own: Pair<number> = [0, 0];
  let winner: Player | null = null, value = f.points, single = true;
  let draws: Pair<boolean> = [true, true];

  if (e.kind === 'strokes') {
    const net = ([0, 1] as Player[]).map((p) => {
      const n = e.strokes[p] - (f.shots ? shots[p] : 0);
      return f.fullScore && active(rec, p, 'safety-net') ? Math.min(n, par + 1) : n;
    }) as Pair<number>;
    const votes = active(rec, 0, 'casting-vote') !== active(rec, 1, 'casting-vote');
    if (net[0] !== net[1]) winner = net[0] < net[1] ? 0 : 1;
    else if (votes) winner = active(rec, 0, 'casting-vote') ? 0 : 1;
    else if (rec.chaos === 'underdog' && before[0] !== before[1]) winner = before[0] < before[1] ? 0 : 1;
    if (f.id === 'duel' && Math.abs(net[0] - net[1]) >= 2) value += 1;
  } else if (e.kind === 'nearest') winner = e.winner;
  else if (e.kind === 'bid') winner = e.made ? e.bidder : rivalOf(e.bidder);
  else {
    single = false;
    if (e.kind === 'exact') {
      e.exact.forEach((ok, p) => { if (ok) own[p as Player] = value * times; });
      if (e.exact[0] !== e.exact[1]) draws = [!e.exact[0], !e.exact[1]];
    } else draws = e.strokes <= par + 1 ? [true, true] : [false, false];
  }

  let carry = carryIn;
  if (single) {
    if (winner === null) carry += value * times;
    else {
      own[winner] = value * times;
      draws = [winner !== 0, winner !== 1];
      carry = 0;
    }
  }
  const points: Pair<number> = [own[0], own[1]];
  if (winner !== null && f.id === 'heist') points[rivalOf(winner)] -= times;
  if (f.entry !== 'allies') {
    for (const p of [0, 1] as Player[]) {
      if (!active(rec, p, 'double-down')) continue;
      if (own[p] > 0) points[p] *= 2; else points[p] -= 1;
    }
    for (const p of [0, 1] as Player[]) {
      if (active(rec, rivalOf(p), 'function-tax') && own[p] > 0 && points[p] > 0) points[p] -= 1;
      if (winner === rivalOf(p) && active(rec, p, 'runner-up')) points[p] += 1;
    }
  }
  if (winner !== null) points[winner] += carryIn;
  return { points, winner, carry, draws };
}

export function scoreRound(r: Round): Scores {
  const shots = handicapShots(r.handicaps, r.holes);
  const totals: Pair<number> = [0, 0];
  const holes: HoleScore[] = [];
  let carry = 0;
  r.records.forEach((rec, i) => {
    if (!rec.entry) return;
    const s = scoreHole(rec, r.holes[i]!.par, [shots[0][i]!, shots[1][i]!], carry, [totals[0], totals[1]]);
    carry = s.carry;
    totals[0] += s.points[0]; totals[1] += s.points[1];
    holes.push(s);
  });
  if (holes.length === r.holes.length && carry) { totals[0] += carry / 2; totals[1] += carry / 2; carry = 0; }
  return { holes, totals, carry };
}

/** Heavy Crown: whoever is ahead when the hole begins, or the lower handicap if it's level. */
export function onTheSpot(r: Round, hole: number): Player {
  const { totals: [a, b] } = scoreRound({ ...r, records: r.records.slice(0, hole) });
  if (a !== b) return a > b ? 0 : 1;
  return r.handicaps[0] <= r.handicaps[1] ? 0 : 1;
}

/** Points up for grabs on the current hole, including carry-overs. */
export function stake(r: Round): { hole: number; carried: number } {
  const rec = currentRecord(r), f = formatCard(rec.format), i = currentIndex(r);
  const before = i > 0 ? scoreRound({ ...r, records: r.records.slice(0, i) }).carry : 0;
  return { hole: f.points * (rec.chaos === 'jackpot' ? 2 : 1), carried: before };
}

// ---------- actions ----------

/** Slips the app carries out by rearranging hands, or that only answer other slips. A Copycat passes over them. */
const NOT_COPIED: readonly PersonalId[] = ['not-so-fast', 'blind-swap', 'fresh-paper'];

/** The slip a Copycat would copy: the last one handed in that can be copied. */
export function lastPlayed(r: Round): PersonalId | null {
  for (let i = r.records.length - 1; i >= 0; i--) {
    const plays = r.records[i]!.plays;
    for (let j = plays.length - 1; j >= 0; j--) {
      const e = plays[j]!.effect;
      if (!NOT_COPIED.includes(e)) return e;
    }
  }
  return null;
}

/** Why a slip can't be handed in right now, or null if it can. */
export function blockedReason(r: Round, player: Player, card: PersonalId): string | null {
  if (r.step === 'signed' || r.step === 'finished') return 'This hole is signed for.';
  const rec = currentRecord(r), rival = rivalOf(player), f = formatCard(rec.format);
  if (rec.choices) return 'Choose the notice first.';
  if (rec.plays.some((p) => p.player === player)) return 'One slip per hole.';
  if (card === 'not-so-fast') return rec.plays.some((p) => p.player === rival && !p.cancelled) ? null : 'Your rival has not handed anything in.';
  if (rec.plays.some((p) => p.player === rival && p.effect === 'office-closed' && !p.cancelled)) return 'Your rival has closed the office.';
  if (card === 'fresh-paper') return r.hands[player].length < 2 ? 'You have no other slips to throw away.' : null;
  if (card === 'blind-swap') {
    if (r.hands[player].length < 2) return 'You have no other slip to give up.';
    return r.hands[rival].length ? null : 'Your rival has nothing to swap.';
  }
  let effect: PersonalId = card;
  if (card === 'copycat') {
    const last = lastPlayed(r);
    if (!last) return 'Nothing has been handed in yet.';
    effect = last;
  }
  const timing: Timing = personalCard(effect).timing;
  if (timing === 'before' && r.step !== 'notice') return 'Too late. You have teed off.';
  if (timing === 'during' && r.step === 'notice') return 'Wait until you have teed off.';
  if ((effect === 'double-down' || effect === 'function-tax' || effect === 'runner-up') && f.entry === 'allies') return 'There are no points on this hole.';
  if (effect === 'runner-up' && f.entry === 'exact') return 'It has no effect on this notice.';
  if ((effect === 'safety-net' || effect === 'casting-vote') && f.entry !== 'strokes') return 'It has no effect on this notice.';
  if (CHANGES_SCORE.includes(effect) && !f.fullScore) return 'Scores are not compared on this notice.';
  if (effect === 'private-road' && currentHole(r).par < 4) return 'Not valid on a par 3.';
  return null;
}

const removeOne = (hand: PersonalId[], card: PersonalId) => { const i = hand.indexOf(card); if (i >= 0) hand.splice(i, 1); return i >= 0; };

export type Action =
  | { type: 'choose'; format: FormatId }
  | { type: 'teeOff' }
  | { type: 'play'; player: Player; card: PersonalId; give?: PersonalId }
  | { type: 'sign'; entry: Entry }
  | { type: 'correct'; hole: number; entry: Entry }
  | { type: 'discard'; player: Player; card: PersonalId }
  | { type: 'next' };

/** Applies an action. Anything not allowed leaves the round unchanged. */
export function act(round: Round, a: Action): Round {
  const r = copy(round);
  const rec = currentRecord(r);
  switch (a.type) {
    case 'choose': {
      if (!rec.choices?.includes(a.format)) return round;
      r.formatPile.push(...rec.choices.filter((c) => c !== a.format));
      rec.format = a.format;
      delete rec.choices;
      return r;
    }
    case 'teeOff':
      if (r.step !== 'notice' || rec.choices) return round;
      r.step = 'playing';
      return r;
    case 'play': {
      const { player, card } = a, rival = rivalOf(player);
      if (!r.hands[player].includes(card) || blockedReason(r, player, card)) return round;
      const play: Play = { player, card, effect: card === 'copycat' ? lastPlayed(r)! : card };
      removeOne(r.hands[player], card);
      if (card === 'blind-swap') {
        if (!a.give || !removeOne(r.hands[player], a.give)) return round;
        let v: number;
        [v, r.seed] = next(r.seed);
        const got = r.hands[rival].splice(Math.floor(v * r.hands[rival].length), 1)[0]!;
        r.hands[player].push(got);
        r.hands[rival].push(a.give);
        play.swap = { gave: a.give, got };
      }
      if (card === 'not-so-fast') {
        const target = [...rec.plays].reverse().find((p) => p.player === rival && !p.cancelled)!;
        target.cancelled = true;
        if (target.undo) {
          r.hands[rival] = target.undo.hand;
          r.personalPile = target.undo.pile;
          r.personalDiscard = target.undo.discard;
          delete target.undo;
        }
        if (target.swap) {
          if (removeOne(r.hands[rival], target.swap.got)) r.hands[player].push(target.swap.got);
          if (removeOne(r.hands[player], target.swap.gave)) r.hands[rival].push(target.swap.gave);
        }
      }
      r.personalDiscard.push(card);
      if (card === 'fresh-paper') {
        const hand = r.hands[player];
        play.undo = { hand: [...hand], pile: [...r.personalPile], discard: [...r.personalDiscard] };
        r.personalDiscard.push(...hand);
        r.hands[player] = [];
        hand.forEach(() => drawPersonal(r, player));
      }
      rec.plays.push(play);
      return r;
    }
    case 'sign': {
      if (r.step !== 'playing' || a.entry.kind !== formatCard(rec.format).entry) return round;
      rec.entry = a.entry;
      r.formatDiscard.push(rec.format, ...(rec.chaos ? [rec.chaos] : []));
      const i = currentIndex(r);
      const { draws } = scoreRound(r).holes[i]!;
      if (!isLastHole(r)) {
        const extra = (r.holes.length >= 18 && i === 8 ? 1 : 0) + (rec.chaos === 'extra-post' ? 1 : 0);
        for (const p of [0, 1] as Player[]) for (let n = extra + (draws[p] ? 1 : 0); n > 0; n--) drawPersonal(r, p);
      }
      rec.plays.forEach((p) => delete p.undo);
      r.step = 'signed';
      return r;
    }
    case 'correct': {
      const old = r.records[a.hole];
      if (!old?.entry || a.entry.kind !== formatCard(old.format).entry) return round;
      old.entry = a.entry;
      return r;
    }
    case 'discard':
      if (r.hands[a.player].length <= HAND_LIMIT || !removeOne(r.hands[a.player], a.card)) return round;
      r.personalDiscard.push(a.card);
      return r;
    case 'next':
      if (r.step !== 'signed' || mustDiscard(r) !== null) return round;
      if (isLastHole(r)) r.step = 'finished'; else turnOver(r);
      return r;
  }
}

/** The first player holding too many slips, or null. */
export function mustDiscard(r: Round): Player | null {
  return r.hands[0].length > HAND_LIMIT ? 0 : r.hands[1].length > HAND_LIMIT ? 1 : null;
}
