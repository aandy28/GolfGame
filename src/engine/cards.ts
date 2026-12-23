export type FormatId =
  | 'straight-fight' | 'light-bag' | 'old-faithful' | 'big-stick-ban' | 'pin-hunter' | 'last-fifty'
  | 'call-it' | 'best-of-two' | 'duel' | 'heist' | 'allies' | 'bidding-war';

/** How a hole's outcome is entered on the scorecard. */
export type EntryKind = 'strokes' | 'exact' | 'nearest' | 'allies' | 'bid';

export interface FormatCard {
  id: FormatId;
  name: string;
  pars: readonly number[];
  points: number;
  entry: EntryKind;
  /** False when handicap shots don't apply. */
  shots: boolean;
  /** False when a player's full score for the hole isn't what is being compared. */
  fullScore: boolean;
  rule: string;
  joke: string;
}

const ANY = [3, 4, 5];

export const FORMATS: readonly FormatCard[] = [
  { id: 'straight-fight', name: 'Straight Fight', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Lowest net score wins. No tricks.', joke: 'The Committee apologises for the lack of interference.' },
  { id: 'light-bag', name: 'Light Bag', pars: [4, 5], points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Three clubs and a putter are permitted.', joke: 'The rest stay in the bag, however much you plead.' },
  { id: 'old-faithful', name: 'Old Faithful', pars: [5], points: 3, entry: 'strokes', shots: true, fullScore: true,
    rule: 'One club and a putter each.', joke: 'Choose wisely. No exchanges.' },
  { id: 'big-stick-ban', name: 'Big Stick Ban', pars: [4, 5], points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Drivers are prohibited on this hole.', joke: 'The greenkeeper has seen enough.' },
  { id: 'pin-hunter', name: 'Pin Hunter', pars: [3], points: 2, entry: 'nearest', shots: false, fullScore: false,
    rule: 'Nearest the pin from the tee wins, on or off the green.', joke: 'Pacing it out in small steps will be noticed.' },
  { id: 'last-fifty', name: 'Last Fifty', pars: ANY, points: 2, entry: 'strokes', shots: false, fullScore: false,
    rule: 'Count only shots from inside 50 yards. No handicap shots.', joke: 'What happened before is between you and the trees.' },
  { id: 'call-it', name: 'Call It', pars: ANY, points: 2, entry: 'exact', shots: true, fullScore: true,
    rule: 'Announce your net score before teeing off. Everyone who gets it exactly right scores.', joke: 'Optimism is not a defence.' },
  { id: 'best-of-two', name: 'Best of Two', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Hit two tee shots. Play the better one.', joke: 'The other never happened.' },
  { id: 'duel', name: 'Duel', pars: ANY, points: 2, entry: 'strokes', shots: true, fullScore: true,
    rule: 'Win by two or more net shots for an extra point.', joke: 'Seconds may hold the flag.' },
  { id: 'heist', name: 'The Heist', pars: ANY, points: 1, entry: 'strokes', shots: true, fullScore: true,
    rule: 'The winner scores a point and takes one from their rival.', joke: 'The Committee saw nothing.' },
  { id: 'allies', name: 'Unlikely Allies', pars: ANY, points: 0, entry: 'allies', shots: false, fullScore: false,
    rule: 'Share one ball and take alternate shots. Bogey or better and you each draw a slip.', joke: 'Blame shall be divided equally.' },
  { id: 'bidding-war', name: 'Bidding War', pars: ANY, points: 3, entry: 'bid', shots: true, fullScore: true,
    rule: 'Take turns bidding the net score you will make, going lower until someone passes. The last bidder must make it.', joke: 'Pride is not refundable.' },
];

export type PersonalId =
  | 'do-over' | 'nudge' | 'out-of-jail' | 'beach-pass' | 'forgiven' | 'good-enough' | 'head-start' | 'safety-net'
  | 'double-down' | 'copycat' | 'club-thief' | 'again-please' | 'not-so-fast' | 'blind-swap';

/** before: only before teeing off. during: only once play has started. any: either. */
export type Timing = 'before' | 'during' | 'any';

export interface PersonalCard {
  id: PersonalId;
  name: string;
  number: number;
  type: 'permit' | 'complaint';
  timing: Timing;
  rule: string;
  when: string;
}

export const PERSONALS: readonly PersonalCard[] = [
  { id: 'do-over', name: 'Do-Over', number: 13, type: 'permit', timing: 'during',
    rule: 'The last shot is struck from the record. Play it again. Putts are exempt.', when: 'Valid straight after your shot.' },
  { id: 'nudge', name: 'Nudge', number: 14, type: 'permit', timing: 'during',
    rule: 'The bearer may move their ball one club length, no nearer the hole.', when: 'Valid at any time in play.' },
  { id: 'out-of-jail', name: 'Out of Jail', number: 15, type: 'permit', timing: 'during',
    rule: 'The bearer is released from the trees. Drop on the nearest fairway, no nearer the hole, no penalty.', when: 'Valid in the trees.' },
  { id: 'beach-pass', name: 'Beach Pass', number: 16, type: 'permit', timing: 'during',
    rule: 'The bearer may leave a bunker by the back door. Drop behind it, no penalty.', when: 'Valid in a bunker.' },
  { id: 'forgiven', name: 'Forgiven', number: 17, type: 'permit', timing: 'during',
    rule: 'One penalty stroke is struck from the record. Leave it off your score.', when: 'Valid after a penalty.' },
  { id: 'good-enough', name: 'Good Enough', number: 18, type: 'permit', timing: 'during',
    rule: "Any putt within a flagstick's length counts as holed in one putt.", when: 'Valid on the green.' },
  { id: 'head-start', name: 'Head Start', number: 19, type: 'permit', timing: 'before',
    rule: 'The bearer may play this hole from the forward tee.', when: 'Hand in before teeing off.' },
  { id: 'safety-net', name: 'Safety Net', number: 20, type: 'permit', timing: 'before',
    rule: 'Your score on this hole cannot be worse than net bogey.', when: 'Hand in before teeing off.' },
  { id: 'double-down', name: 'Double Down', number: 21, type: 'permit', timing: 'before',
    rule: "Double what you earn from this hole. Score nothing and you lose a point.", when: 'Hand in before teeing off.' },
  { id: 'copycat', name: 'Copycat', number: 25, type: 'permit', timing: 'any',
    rule: 'Use the last slip anyone handed in, as if it were yours.', when: 'Valid when that slip would be.' },
  { id: 'club-thief', name: 'Club Thief', number: 22, type: 'complaint', timing: 'before',
    rule: "One of your rival's clubs is confiscated for this hole. The putter may not be seized.", when: 'Hand in before teeing off.' },
  { id: 'again-please', name: 'Again, Please', number: 23, type: 'complaint', timing: 'during',
    rule: 'That shot was far too good. Your rival shall play it again. Putts are exempt.', when: 'Hand in straight after their shot.' },
  { id: 'not-so-fast', name: 'Not So Fast', number: 24, type: 'complaint', timing: 'any',
    rule: 'The slip your rival has just handed in is overruled.', when: 'Hand in at once.' },
  { id: 'blind-swap', name: 'Blind Swap', number: 26, type: 'complaint', timing: 'any',
    rule: 'Give up one of your slips and take one of theirs, sight unseen.', when: 'Valid at any time.' },
];

export type ChaosId = 'musical-balls' | 'one-hand' | 'pass-it-on' | 'jackpot';

export interface ChaosCard { id: ChaosId; name: string; lines: readonly string[]; }

export const CHAOS: readonly ChaosCard[] = [
  { id: 'musical-balls', name: 'Musical Balls', lines: ['SWAP BALLS AFTER', 'THE TEE SHOTS STOP', 'NO SULKING STOP'] },
  { id: 'one-hand', name: 'One Hand', lines: ['FIRST PUTTS TO BE', 'ONE HANDED STOP', 'BOTH PLAYERS STOP'] },
  { id: 'pass-it-on', name: 'Pass It On', lines: ['ENVELOPES HAVE BEEN', 'SWAPPED STOP', 'LOOK AGAIN STOP'] },
  { id: 'jackpot', name: 'Jackpot', lines: ['THIS HOLE COUNTS', 'DOUBLE STOP', 'CARRY OVERS DO NOT STOP'] },
];

const index = <T extends { id: string }>(list: readonly T[]) => Object.fromEntries(list.map((c) => [c.id, c])) as Record<string, T>;
const formats = index(FORMATS), personals = index(PERSONALS), chaos = index(CHAOS);
export const formatCard = (id: FormatId): FormatCard => formats[id]!;
export const personalCard = (id: PersonalId): PersonalCard => personals[id]!;
export const chaosCard = (id: ChaosId): ChaosCard => chaos[id]!;
export const isChaos = (id: string): id is ChaosId => id in chaos;

/** Unusual pars are treated as the nearest one the deck knows about. */
export const suitsPar = (card: FormatCard, par: number) => card.pars.includes(Math.min(5, Math.max(3, par)));
