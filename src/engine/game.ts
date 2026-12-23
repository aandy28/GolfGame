import {
  CHANGES_SCORE, CHAOS, FORMATS, PERSONALS, clash, formatCard, isChaos, personalCard, suitsPar,
  type ChaosId, type FormatId, type PersonalId, type Timing,
} from './cards';
import { handicapShots, holesFor, holesFrom, type Course, type Hole, type Length } from './course';
import { next, shuffle } from './rng';

/** Position on the card, from 0. Rounds have two, three or four players. */
export type Player = number;
export const MAX_PLAYERS = 4;
export const HAND_LIMIT = 3;

export type Entry =
  | { kind: 'strokes'; strokes: number[] }
  | { kind: 'exact'; exact: boolean[] }
  | { kind: 'nearest'; winner: Player | null }
  | { kind: 'allies'; strokes: number }
  | { kind: 'bid'; bidder: Player; made: boolean };

export interface Play {
  player: Player;
  card: PersonalId;
  /** The card whose effect applies. Differs from card only for Copycat. */
  effect: PersonalId;
  /** Who a complaint is against. Rounds saved before there could be more than two players don't have it. */
  target?: Player;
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
  /** Who actually drew a slip when the hole was signed for. */
  drew?: boolean[];
}

/** notice: before teeing off. playing: teed off. signed: scores in, ready for the next hole. */
export type Step = 'notice' | 'playing' | 'signed' | 'finished';

export interface Round {
  version: 1;
  /** Rounds saved before results were kept don't have one. */
  id?: string;
  names: string[];
  handicaps: number[];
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
  hands: PersonalId[][];
  /** How things stood as each hole began, so it can be cancelled. Rounds saved before this existed have gaps. */
  starts?: (HoleStart | null)[];
}

/** Everything a hole can change. */
type HoleStart = Pick<Round, 'seed' | 'formatPile' | 'formatDiscard' | 'personalPile' | 'personalDiscard' | 'hands'> & { record: HoleRecord };

export interface NewRound {
  names: string[]; handicaps: number[]; course: Course; length: Length; teeName: string | null; seed: number;
  /** Cards seen last time. They go to the bottom of the piles so the next round feels different. */
  recent?: readonly string[];
  /** Cards to leave out altogether: struck off, or too slow for quick play. */
  leaveOut?: readonly string[];
  id?: string;
}

/** Any other business shuffled into the notices: about two over nine holes and four over eighteen. */
const CHAOS_IN_PLAY = { short: 7, long: 8 };

export const players = (r: Round): Player[] => r.names.map((_, p) => p);
export const isGroup = (r: Round) => r.names.length > 2;
export const rivalsOf = (r: Round, p: Player): Player[] => players(r).filter((x) => x !== p);

const copy = (r: Round): Round => JSON.parse(JSON.stringify(r)) as Round;

export function startRound(o: NewRound): Round {
  const picked = holesFor(o.course, o.length);
  const tee = o.course.tees.find((t) => t.name === o.teeName) ?? o.course.tees[0] ?? null;
  let seed = o.seed;
  let chaos: ChaosId[], formatPile: (FormatId | ChaosId)[], personalPile: PersonalId[];
  const freshFirst = <T extends string>(ids: T[]) => [...ids.filter((id) => !o.recent?.includes(id)), ...ids.filter((id) => o.recent?.includes(id))];
  const wanted = <T extends { id: string }>(cards: readonly T[]): T['id'][] => cards.filter((c) => !o.leaveOut?.includes(c.id)).map((c) => c.id);
  [chaos, seed] = shuffle(wanted(CHAOS) as ChaosId[], seed);
  const used = freshFirst(chaos).slice(0, picked.length >= 18 ? CHAOS_IN_PLAY.long : CHAOS_IN_PLAY.short);
  [formatPile, seed] = shuffle<FormatId | ChaosId>([...wanted(FORMATS) as FormatId[], ...used], seed);
  [personalPile, seed] = shuffle(wanted(PERSONALS) as PersonalId[], seed);
  formatPile = freshFirst(formatPile);
  personalPile = freshFirst(personalPile);
  const r: Round = {
    version: 1, ...(o.id ? { id: o.id } : {}), names: o.names, handicaps: o.handicaps, courseName: o.course.name, courseId: o.course.id, length: o.length,
    tee: tee && { name: tee.name, colour: tee.colour },
    holes: picked.map((i) => ({ ...holesFrom(o.course, tee?.name)[i]!, ...(tee?.yards[i] ? { yards: tee.yards[i]! } : {}) })),
    records: [], step: 'notice', seed, formatPile, formatDiscard: [], personalPile, personalDiscard: [], hands: o.names.map(() => []),
  };
  for (let i = 0; i < 2; i++) players(r).forEach((p) => drawPersonal(r, p));
  turnOver(r);
  markStart(r);
  return r;
}

function markStart(r: Round) {
  const { seed, formatPile, formatDiscard, personalPile, personalDiscard, hands } = r;
  const starts = r.starts ?? [];
  while (starts.length < currentIndex(r)) starts.push(null);
  starts[currentIndex(r)] = JSON.parse(JSON.stringify({ seed, formatPile, formatDiscard, personalPile, personalDiscard, hands, record: currentRecord(r) })) as HoleStart;
  r.starts = starts;
}

/** The hole that cancelling would go back to the start of: this one, or the one before if nothing has happened on this one yet. */
export function holeToCancel(r: Round): number | null {
  const at = currentIndex(r), rec = currentRecord(r), start = r.starts?.[at];
  if (start && (r.step !== 'notice' || rec.plays.length > 0 || (!!start.record.choices && !rec.choices))) return at;
  return r.step === 'notice' && !rec.plays.length && at > 0 && r.starts?.[at - 1] ? at - 1 : null;
}

/** Every card that came out in a round. */
export const cardsSeen = (r: Round): string[] => [
  ...r.records.flatMap((x) => [x.format, ...(x.chaos ? [x.chaos] : [])]), ...r.personalDiscard, ...r.hands.flat(),
];

function drawPersonal(r: Round, p: Player) {
  if (!r.personalPile.length) {
    [r.personalPile, r.seed] = shuffle(r.personalDiscard, r.seed);
    r.personalDiscard = [];
  }
  const card = r.personalPile.shift();
  if (card) r.hands[p]!.push(card);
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
  if (rec.chaos === 'pass-it-on') r.hands = [r.hands[r.hands.length - 1]!, ...r.hands.slice(0, -1)];
  if (rec.chaos === 'jackpot') {
    const { totals } = scoreRound(r);
    if (new Set(totals).size > 1) rec.choices = [format, drawFormat(r, hole.par, allowed), drawFormat(r, hole.par, allowed)];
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
  const { totals } = scoreRound(r), least = Math.min(...totals);
  // If several are level at the back, the highest handicap among them picks.
  return players(r).filter((p) => totals[p] === least).sort((a, b) => r.handicaps[b]! - r.handicaps[a]! || a - b)[0]!;
}

// ---------- scoring ----------

export interface HoleScore {
  /** Points each player gained or lost, including any carry-over won. */
  points: number[];
  winner: Player | null;
  /** Points left waiting after this hole. */
  carry: number;
  /** Who is due a slip. */
  draws: boolean[];
}
export interface Scores { holes: HoleScore[]; totals: number[]; carry: number; /** Points nobody won, once the round is over. */ unclaimed: number; }

const active = (rec: HoleRecord, p: Player, effect: PersonalId) =>
  rec.plays.some((x) => x.player === p && x.effect === effect && !x.cancelled);

/** Who a slip was handed in against. With two players it can only be the other one. */
const against = (x: Play): Player => x.target ?? (x.player === 0 ? 1 : 0);

function scoreHole(rec: HoleRecord, par: number, shots: number[], carryIn: number, before: number[]): HoleScore {
  const f = formatCard(rec.format), e = rec.entry!, everyone = before.map((_, p) => p);
  const times = rec.chaos === 'jackpot' ? 2 : 1;
  const own = everyone.map(() => 0);
  let winner: Player | null = null, value = f.points, single = true;
  let draws = everyone.map(() => true);

  if (e.kind === 'strokes') {
    const net = everyone.map((p) => {
      const n = e.strokes[p]! - (f.shots ? shots[p]! : 0);
      return f.fullScore && active(rec, p, 'safety-net') ? Math.min(n, par + 1) : n;
    });
    const best = Math.min(...net), tied = everyone.filter((p) => net[p] === best);
    const votes = tied.filter((p) => active(rec, p, 'casting-vote'));
    const least = Math.min(...tied.map((p) => before[p]!)), behind = tied.filter((p) => before[p] === least);
    if (tied.length === 1) winner = tied[0]!;
    else if (votes.length === 1) winner = votes[0]!;
    else if (rec.chaos === 'underdog' && behind.length === 1) winner = behind[0]!;
    if (f.id === 'duel' && tied.length === 1 && Math.min(...net.filter((_, p) => p !== winner)) - best >= 2) value += 1;
  } else if (e.kind === 'nearest') winner = e.winner;
  else if (e.kind === 'bid') {
    if (e.made) winner = e.bidder;
    else if (everyone.length === 2) winner = everyone.find((p) => p !== e.bidder)!;
    else {
      // In a group a missed bid pays everyone else a point, and anything carried over keeps waiting.
      single = false;
      everyone.forEach((p) => { if (p !== e.bidder) own[p] = times; });
      draws = everyone.map((p) => p === e.bidder);
    }
  } else {
    single = false;
    if (e.kind === 'exact') {
      e.exact.forEach((ok, p) => { if (ok) own[p] = value * times; });
      if (new Set(e.exact).size > 1) draws = e.exact.map((ok) => !ok);
    } else draws = everyone.map(() => e.strokes <= par + 1);
  }

  let carry = carryIn;
  if (single) {
    if (winner === null) carry += value * times;
    else {
      own[winner] = value * times;
      draws = everyone.map((p) => p !== winner);
      carry = 0;
    }
  }
  const points = [...own];
  if (winner !== null && f.id === 'heist') everyone.forEach((p) => { if (p !== winner) points[p]! -= times; });
  if (f.entry !== 'allies') {
    for (const p of everyone) {
      if (!active(rec, p, 'double-down')) continue;
      if (own[p]! > 0) points[p]! *= 2; else points[p]! -= 1;
    }
    for (const p of everyone) {
      const taxes = rec.plays.filter((x) => x.effect === 'function-tax' && !x.cancelled && against(x) === p).length;
      if (own[p]! > 0) points[p] = Math.max(0, points[p]! - taxes);
      if (winner !== null && winner !== p && active(rec, p, 'runner-up')) points[p]! += 1;
    }
  }
  if (winner !== null) points[winner]! += carryIn;
  return { points, winner, carry, draws };
}

export function scoreRound(r: Round): Scores {
  const shots = handicapShots(r.handicaps, r.holes);
  let totals = r.names.map(() => 0);
  const holes: HoleScore[] = [];
  let carry = 0, unclaimed = 0;
  r.records.forEach((rec, i) => {
    if (!rec.entry) return;
    const s = scoreHole(rec, r.holes[i]!.par, shots.map((x) => x[i]!), carry, totals);
    carry = s.carry;
    totals = totals.map((t, p) => t + s.points[p]!);
    holes.push(s);
  });
  if (holes.length === r.holes.length && carry) {
    // Two players split what's left. It doesn't divide neatly between more, and couldn't change the order.
    if (isGroup(r)) unclaimed = carry; else totals = totals.map((t) => t + carry / 2);
    carry = 0;
  }
  return { holes, totals, carry, unclaimed };
}

/** Heavy Crown: whoever is ahead when the hole begins, or the lowest handicap if it's level. */
export function onTheSpot(r: Round, hole: number): Player {
  const { totals } = scoreRound({ ...r, records: r.records.slice(0, hole) }), most = Math.max(...totals);
  return players(r).filter((p) => totals[p] === most).sort((a, b) => r.handicaps[a]! - r.handicaps[b]! || a - b)[0]!;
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

/** What a slip does: itself, or for a Copycat the last slip handed in. */
const effectOf = (r: Round, card: PersonalId): PersonalId | null => (card === 'copycat' ? lastPlayed(r) : card);

/** In a group, a complaint needs someone to be against. Not So Fast always answers the last slip. */
export function needsTarget(r: Round, card: PersonalId): boolean {
  const effect = effectOf(r, card);
  return isGroup(r) && !!effect && effect !== 'not-so-fast' && personalCard(effect).type === 'complaint';
}

/** Why a complaint can't be made against this player, or null if it can. One a hole each, so nobody is ganged up on. */
export function untouchable(r: Round, player: Player, card: PersonalId, target: Player): string | null {
  if (target === player || !r.names[target]) return 'Pick a rival.';
  if (isGroup(r) && currentRecord(r).plays.some((x) => x.target === target && !x.cancelled)) return 'Had one this hole';
  if (card === 'blind-swap' && !r.hands[target]!.length) return 'Has no slips';
  return null;
}

/** The slip a Not So Fast would overrule. Only ever the latest, because later slips build on what came before. */
function overrulable(rec: HoleRecord): Play | null {
  const latest = rec.plays.filter((p) => p.effect !== 'not-so-fast').pop();
  return latest && !latest.cancelled ? latest : null;
}

/** Why a slip can't be handed in right now, or null if it can. */
export function blockedReason(r: Round, player: Player, card: PersonalId): string | null {
  if (r.step === 'signed' || r.step === 'finished') return 'This hole is signed for.';
  const rec = currentRecord(r), rivals = rivalsOf(r, player), f = formatCard(rec.format), group = isGroup(r);
  if (rec.choices) return 'Choose the notice first.';
  if (rec.plays.some((p) => p.player === player)) return 'One slip per hole.';
  if (card === 'not-so-fast') return overrulable(rec) ? null : group ? 'Nobody has handed anything in.' : 'Your rival has not handed anything in.';
  const closed = rec.plays.find((p) => p.effect === 'office-closed' && !p.cancelled && p.player !== player && against(p) === player);
  if (closed) return group ? `${r.names[closed.player]} has closed your office.` : 'Your rival has closed the office.';
  if (card === 'fresh-paper') return r.hands[player]!.length < 2 ? 'You have no other slips to throw away.' : null;
  if (card === 'blind-swap' && r.hands[player]!.length < 2) return 'You have no other slip to give up.';
  if (card === 'blind-swap' && !rivals.some((p) => r.hands[p]!.length)) return group ? 'Nobody has a slip to swap.' : 'Your rival has nothing to swap.';
  if (needsTarget(r, card) && rivals.every((p) => untouchable(r, player, card, p))) return 'Everyone has had a complaint.';
  if (card === 'blind-swap') return null;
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
  | { type: 'play'; player: Player; card: PersonalId; give?: PersonalId; /** Needed when needsTarget() says so. */ target?: Player }
  | { type: 'sign'; entry: Entry }
  | { type: 'correct'; hole: number; entry: Entry }
  | { type: 'discard'; player: Player; card: PersonalId }
  | { type: 'next' }
  | { type: 'cancelHole' };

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
      const { player, card } = a, hand = r.hands[player]!;
      if (!hand.includes(card) || blockedReason(r, player, card)) return round;
      const play: Play = { player, card, effect: effectOf(r, card)! };
      if (needsTarget(r, card)) {
        if (a.target === undefined || untouchable(r, player, card, a.target)) return round;
        play.target = a.target;
      }
      const rival = against(play);
      removeOne(hand, card);
      if (card === 'blind-swap') {
        const theirs = r.hands[rival]!;
        if (!a.give || !removeOne(hand, a.give)) return round;
        let v: number;
        [v, r.seed] = next(r.seed);
        const got = theirs.splice(Math.floor(v * theirs.length), 1)[0]!;
        hand.push(got);
        theirs.push(a.give);
        play.swap = { gave: a.give, got };
      }
      if (card === 'not-so-fast') {
        const target = overrulable(rec)!;
        const culprit = target.player;
        target.cancelled = true;
        if (target.undo) {
          r.hands[culprit] = target.undo.hand;
          r.personalPile = target.undo.pile;
          r.personalDiscard = target.undo.discard;
          delete target.undo;
        }
        if (target.swap) {
          const victim = r.hands[against(target)]!, theirs = r.hands[culprit]!;
          if (removeOne(theirs, target.swap.got)) victim.push(target.swap.got);
          if (removeOne(victim, target.swap.gave)) theirs.push(target.swap.gave);
        }
      }
      r.personalDiscard.push(card);
      if (card === 'fresh-paper') {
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
        rec.drew = players(r).map((p) => {
          let drew = false;
          for (let n = extra + (draws[p] ? 1 : 0); n > 0; n--) {
            // In a group a full envelope simply draws nothing, so the phone isn't passed round to give slips back.
            if (isGroup(r) && r.hands[p]!.length >= HAND_LIMIT) break;
            drawPersonal(r, p);
            drew = true;
          }
          return drew;
        });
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
      if (r.hands[a.player]!.length <= HAND_LIMIT || !removeOne(r.hands[a.player]!, a.card)) return round;
      r.personalDiscard.push(a.card);
      return r;
    case 'next':
      if (r.step !== 'signed' || mustDiscard(r) !== null) return round;
      if (isLastHole(r)) r.step = 'finished'; else { turnOver(r); markStart(r); }
      return r;
    case 'cancelHole': {
      const hole = holeToCancel(r);
      if (hole === null) return round;
      // Earlier holes keep any corrections made since.
      const { record, ...before } = r.starts![hole]!;
      return copy({ ...r, ...before, records: [...r.records.slice(0, hole), record], starts: r.starts!.slice(0, hole + 1), step: 'notice' });
    }
  }
}

/** The first player holding too many slips, or null. */
export function mustDiscard(r: Round): Player | null {
  const p = r.hands.findIndex((h) => h.length > HAND_LIMIT);
  return p < 0 ? null : p;
}
