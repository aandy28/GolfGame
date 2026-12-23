import { CHAOS, FORMATS, PERSONALS, type FormatCard } from '../engine/cards';
import type { CardId } from '../engine/deck';
import type { Entry, HoleScore, Player } from '../engine/game';

export type Names = readonly string[];
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0');
export const list = (words: readonly (string | number)[]) => (words.length < 2 ? String(words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

const ALL = new Map<string, { name: string; text: string }>([...FORMATS, ...PERSONALS].map((c) => [c.id, { name: c.name, text: c.rule }] as const));
CHAOS.forEach((c) => { const t = c.lines.join(' ').replace(/ STOP/g, '.').toLowerCase(); ALL.set(c.id, { name: c.name, text: t.replace(/(^|\. )(\w)/g, (_, a: string, b: string) => a + b.toUpperCase()).replace('gps', 'GPS') }); });
export const cardName = (id: CardId) => ALL.get(id)!.name;
export const cardText = (id: CardId) => ALL.get(id)!.text;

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
  const scored = names.map((name, p) => ({ name, n: s.points[p]! })).filter((x) => x.n);
  if (!scored.length) return s.winner === null && s.carry ? 'Tied' : 'None';
  if (names.length === 2) return scored.length === 2 ? `${signed(scored[0]!.n)} / ${signed(scored[1]!.n)}` : `${scored[0]!.name} ${signed(scored[0]!.n)}`;
  const amounts = [...new Set(scored.map((x) => x.n))].sort((a, b) => b - a);
  return amounts.map((n, i) => {
    const same = scored.filter((x) => x.n === n).map((x) => x.name), rest = names.filter((x) => !same.includes(x));
    const who = rest.length !== 1 ? same.join(', ') : i ? 'others' : `All but ${rest[0]}`;
    return `${who} ${signed(n)}`;
  }).join(', ');
}

export function stampLabel(s: HoleScore, f: FormatCard, entry: Entry, names: Names): string {
  if (entry.kind === 'allies') return s.draws[0] ? 'Approved' : 'Rejected';
  if (s.winner !== null) return `${names[s.winner]} ${signed(s.points[s.winner]!)}`;
  if (entry.kind === 'exact') {
    const right = names.filter((_, p) => entry.exact[p]), two = names.length === 2;
    if (right.length === names.length) return two ? 'Both right' : 'All right';
    if (!right.length) return two ? 'Both wrong' : 'All wrong';
    return right.length === 1 ? `${right[0]} ${signed(s.points[names.indexOf(right[0]!)]!)}` : `${right.length} right`;
  }
  if (entry.kind === 'bid') return `${names[entry.bidder]} missed`;
  return 'Tied';
}

/** drew: who actually drew, when that was recorded. In a group a full envelope draws nothing. */
export function drawLabel(s: HoleScore, drew: readonly boolean[] | undefined, names: Names, last: boolean): string {
  if (last) return 'That concludes the business of the day.';
  const got = names.filter((_, p) => (drew ?? s.draws)[p]), full = names.filter((_, p) => s.draws[p] && drew && !drew[p]);
  const who = !got.length ? (full.length ? '' : 'Nobody draws a slip. The Committee is disappointed.')
    : got.length === names.length ? 'You each draw a slip from the Committee.'
      : got.length === 1 ? `${got[0]} draws a slip from the Committee.` : `${list(got)} each draw a slip.`;
  if (full.length === names.length) return 'Every envelope is full.';
  const rest = !full.length ? '' : full.length === 1 ? `${full[0]}'s envelope is full.` : `${list(full)} have full envelopes.`;
  return [who, rest].filter(Boolean).join(' ');
}
