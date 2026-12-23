import { scoreRound, type Round } from '../engine/game';
import type { Standing } from '../engine/history';
import { list, plural, type Names } from './words';

/** The result of a finished round in words, for the minutes and the picture to share. */
export function resultOf(round: Round) {
  const { totals, unclaimed } = scoreRound(round);
  const table = round.names.map((name, p) => ({ name, points: totals[p]! })).sort((a, b) => b.points - a.points);
  const top = table.filter((x) => x.points === table[0]!.points).map((x) => x.name);
  const bottom = table.filter((x) => x.points === table[table.length - 1]!.points).map((x) => x.name);
  const level = top.length === table.length;
  return {
    table, unclaimed, level,
    title: level ? 'All square' : top.length > 1 ? `${list(top)} share the honours` : `${top[0]} carries the motion`,
    headline: level ? 'All square' : top.length > 1 ? `${list(top)} share it` : table.length === 2 ? `${top[0]} beat ${bottom[0]}` : `${top[0]} won`,
    drinks: level ? 'nobody buys the drinks, and everybody complains' : bottom.length === 1 ? `${bottom[0]} buys the drinks` : `${list(bottom)} split the drinks bill`,
  };
}

export function standingText({ wins, halved, played }: Standing, names: Names): string {
  const extra = halved ? `, with ${halved} halved` : '';
  if (names.length > 2) return `Rounds won: ${names.map((n, i) => `${n} ${wins[i]}`).join(', ')}${extra}.`;
  const [a, b] = wins as [number, number];
  if (a === b) return a ? `${names[0]} and ${names[1]} are level at ${a}\u2013${b}${extra}.` : `${names[0]} and ${names[1]} have halved ${played === 1 ? 'their only round' : `all ${plural(played, 'round')}`}.`;
  return a > b ? `${names[0]} leads ${names[1]} ${a}\u2013${b}${extra}.` : `${names[1]} leads ${names[0]} ${b}\u2013${a}${extra}.`;
}
