import type { FormatCard } from '../engine/cards';
import type { Entry, HoleScore, Player } from '../engine/game';

export type Names = readonly [string, string];
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0');

/** What goes in a player's box on the scorecard. */
export function cell(entry: Entry | null, p: Player): string {
  if (!entry) return '';
  switch (entry.kind) {
    case 'strokes': return String(entry.strokes[p]);
    case 'allies': return String(entry.strokes);
    case 'exact': return entry.exact[p] ? 'yes' : 'no';
    case 'nearest': return entry.winner === p ? 'won' : '';
    case 'bid': return entry.bidder === p ? (entry.made ? 'made' : 'missed') : '';
  }
}

export function pointsLabel(s: HoleScore, names: Names): string {
  const [a, b] = s.points;
  if (a && b) return `${signed(a)} / ${signed(b)}`;
  if (a) return `${names[0]} ${signed(a)}`;
  if (b) return `${names[1]} ${signed(b)}`;
  return s.winner === null && s.carry ? 'Tied' : 'None';
}

export function stampLabel(s: HoleScore, f: FormatCard, names: Names): string {
  if (f.entry === 'allies') return s.draws[0] ? 'Approved' : 'Rejected';
  if (s.winner !== null) return `${names[s.winner]} ${signed(s.points[s.winner])}`;
  if (f.entry === 'exact') {
    const right = ([0, 1] as Player[]).filter((p) => s.points[p] > 0);
    return right.length === 2 ? 'Both right' : right.length ? `${names[right[0]!]} ${signed(s.points[right[0]!])}` : 'Both wrong';
  }
  return 'Tied';
}

export function drawLabel(s: HoleScore, names: Names, last: boolean): string {
  if (last) return 'That concludes the business of the day.';
  const [a, b] = s.draws;
  if (a && b) return 'You each draw a slip from the Committee.';
  if (a || b) return `${names[a ? 0 : 1]} draws a slip from the Committee.`;
  return 'Nobody draws a slip. The Committee is disappointed.';
}
