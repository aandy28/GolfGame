import type { Tee } from './course';

/** A word found in a photo of a scorecard. */
export interface Word { text: string; x: number; y: number; width: number; height: number; }
export interface ScannedHole { par: number; /** False when par was worked out from the yardage, or doesn't suit it. */ parRead: boolean; index: number | null; }
/** set: which of Scan.sets holds this tee's pars and indexes. nines: the printed yardage out and in, if they were read and add up. */
export interface ScannedTee extends Tee { set: number; nines: [number, number] | null; }
export interface Scan { /** A card has one set of pars and indexes, or more when some tees have their own. */ sets: ScannedHole[][]; /** Yardage columns headed with a tee colour. */ tees: ScannedTee[]; /** How much was actually read, for comparing attempts. */ score: number; }

interface Num { v: number; x: number; y: number; h: number; }
interface Label { text: string; x: number; y: number; }
interface Column { x: number; cells: Map<number, number>; }

const TEE_COLOURS: Record<string, string> = { white: '#ffffff', yellow: '#f8cf73', blue: '#b5dfe8', red: '#f0a79d', green: '#b9dcb4', black: '#c9cdd0', gold: '#e8cf8a', silver: '#dfe3e6', orange: '#f6c08d', purple: '#d3c3e6' };

const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

/** Readers often mistake these letters for digits, and the reverse. */
function toNumber(text: string): number | null {
  const t = text.trim().replace(/[.,:;'|]/g, '');
  if (!/^[0-9OoIl]{1,4}$/.test(t) || !/[0-9]/.test(t)) return null;
  return parseInt(t.replace(/[Oo]/g, '0').replace(/[Il]/g, '1'), 10);
}

/** Tilt of the printed lines: how far they climb for each step across. Chosen to line up the most neighbours. */
function tilt(nums: Num[], h: number): number {
  let best = 0, most = -1;
  for (let k = -0.12; k <= 0.1201; k += 0.005) {
    let n = 0;
    for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) {
      const a = nums[i]!, b = nums[j]!;
      if (Math.abs(a.x - b.x) < h * 2) continue;
      const off = Math.abs(a.y - b.y - k * (a.x - b.x));
      if (off < h * 0.35) n += 1 - off / (h * 0.35);
    }
    if (n > most + 1e-6 || (Math.abs(n - most) < 1e-6 && Math.abs(k) < Math.abs(best))) { most = n; best = k; }
  }
  return best;
}

function cluster<T>(items: T[], at: (t: T) => number, gap: number): T[][] {
  const out: T[][] = [];
  for (const it of [...items].sort((a, b) => at(a) - at(b))) {
    const last = out[out.length - 1];
    if (last && at(it) - last.reduce((s, x) => s + at(x), 0) / last.length <= gap) last.push(it); else out.push([it]);
  }
  return out;
}

const isYards = (v: number) => v >= 60 && v <= 680;
/** A par that could belong to a hole this long. Generous, because forward tees keep the par of longer ones. */
const parSuits = (par: number, y: number) => (par === 3 ? y < 290 : par === 4 ? y > 190 && y < 540 : y > 340);
const parFromYards = (y: number) => (y < 235 ? 3 : y < 475 ? 4 : 5);

/** Reads a card whose holes run down the page. */
function readDown(nums: Num[], labels: Label[], heads: Label[]): Scan | null {
  if (nums.length < 12) return null;
  const h = median(nums.map((n) => n.h)), k = tilt(nums, h);
  const flat = nums.map((n) => ({ ...n, y: n.y - k * n.x }));

  // Rows holding at least two yardages, or one beside a hole number, are holes. Totals run into the thousands, so they aren't.
  const rows = cluster(flat, (n) => n.y, h * 0.6)
    .map((r) => ({ y: median(r.map((n) => n.y)), nums: r, yards: r.filter((n) => isYards(n.v)).length, total: r.some((n) => n.v >= 1000) }))
    .filter((r) => !r.total && (r.yards >= 2 || (r.yards === 1 && r.nums.length >= 2)));
  if (rows.length < 7) return null;
  const step = median(rows.slice(1).map((r, i) => r.y - rows[i]!.y));

  // Split into nines wherever there's a gap, leaving room for a row that wasn't read.
  let groups: { row: (typeof rows)[number]; slot: number }[][] = [];
  rows.forEach((row, i) => {
    const g = groups[groups.length - 1], jump = i ? Math.round((row.y - rows[i - 1]!.y) / step) : 0;
    const slot = g ? g[g.length - 1]!.slot + jump : 0;
    if (!g || jump < 1 || slot > 8 || (jump > 1 && g.length + 1 >= 9)) groups.push([{ row, slot: 0 }]); else g.push({ row, slot });
  });
  groups = groups.filter((g) => g.length >= 6);
  if (!groups.length) return null;

  const firstRow = groups[0]![0]!.row.y;

  // If hole numbers were read, they decide which hole each row is.
  const blocks = groups.slice(0, 2).map((g, i) => {
    const votes = new Map<number, number>();
    g.forEach(({ row, slot }) => {
      const first = [...row.nums].sort((a, b) => a.x - b.x)[0]!;
      if (first.v >= 1 && first.v <= 18) votes.set(first.v - slot, (votes.get(first.v - slot) ?? 0) + 1);
    });
    const [start, n] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
    const from = n >= 3 && start >= 1 && start <= 10 ? start : i * 9 + 1;
    return g.map(({ row, slot }) => ({ hole: from + slot, nums: row.nums })).filter((r) => r.hole <= 18);
  });

  // Front and back nine printed side by side: a second run of hole numbers, 10 to 18, partway across the same rows.
  if (blocks.length === 1) {
    const tens = blocks[0]!.flatMap((r) => r.nums.filter((n) => n.v === r.hole + 9 && r.hole <= 9));
    const run = cluster(tens, (n) => n.x, h * 1.5).sort((a, b) => b.length - a.length)[0];
    if (run && run.length >= 5) {
      const split = median(run.map((n) => n.x)) - h;
      const all = blocks[0]!;
      blocks[0] = all.map((r) => ({ ...r, nums: r.nums.filter((n) => n.x < split) }));
      blocks[1] = all.map((r) => ({ hole: r.hole + 9, nums: r.nums.filter((n) => n.x >= split).map((n) => ({ ...n, x: n.x - split })) }));
      const shift = Math.min(...blocks[0].flatMap((r) => r.nums.map((n) => n.x))) - h;
      blocks[1].forEach((r) => r.nums.forEach((n) => { n.x += shift; }));
    }
  }

  const cells = blocks.flatMap((b) => b.flatMap((r) => r.nums.map((n) => ({ hole: r.hole, v: n.v, x: n.x }))));
  const columns: Column[] = cluster(cells, (c) => c.x, h * 0.95).map((c) => ({ x: median(c.map((n) => n.x)), cells: new Map(c.map((n) => [n.hole, n.v])) }));
  const count = blocks.length > 1 || Math.max(...cells.map((c) => c.hole)) > 9 ? 18 : 9;
  const values = (c: Column) => [...c.cells.values()];

  const yards = columns.filter((c) => values(c).filter(isYards).length >= count * 0.6).sort((a, b) => b.cells.size - a.cells.size || a.x - b.x)[0];
  const pars = columns.filter((c) => c.cells.size >= count * 0.5 && values(c).filter((v) => v >= 3 && v <= 5).length >= c.cells.size * 0.85);
  if (!yards && !pars.length) return null;

  // Index columns. A misread number or two mustn't rule one out, or another tee's index would be used in its place.
  const isHoles = (c: Column) => [...c.cells].filter(([hole, x]) => hole === x).length >= c.cells.size * 0.5;
  const indexes = columns.filter((c) => {
    const v = values(c).filter((x) => x >= 1 && x <= 18);
    return !pars.includes(c) && !isHoles(c) && v.length >= count * 0.3 && v.length >= c.cells.size * 0.8 && new Set(v).size >= v.length * 0.75;
  });
  // A heading shows where an index column is even when few of its numbers were read. Better blank than borrowed.
  const last = Math.max(...columns.map((c) => c.x));
  for (const l of heads) {
    if (l.y - k * l.x >= firstRow || firstRow - (l.y - k * l.x) > step * 4 || l.x > last + h * 2) continue;
    if (indexes.some((c) => Math.abs(c.x - l.x) < h * 3)) continue;
    const c = columns.filter((x) => Math.abs(x.x - l.x) < h * 2 && !pars.includes(x) && !isHoles(x) && !values(x).some(isYards)).sort((p, q) => q.cells.size - p.cells.size)[0];
    indexes.push(c ?? { x: l.x, cells: new Map() });
  }
  indexes.sort((p, q) => p.x - q.x);

  const totals = flat.filter((n) => n.v >= 1000);
  const found = columns.filter((c) => values(c).filter(isYards).length >= count * 0.7).flatMap((c) => {
    // The heading sits above the column. On a leaning photo it drifts sideways, so take the closest colour name.
    const near = labels.filter((l) => l.y - k * l.x < firstRow && Math.abs(l.x - c.x) < h * 2.2).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
    if (!near) return [];
    const list = Array.from({ length: count }, (_, i) => { const y = c.cells.get(i + 1); return y && isYards(y) ? y : null; });
    const nines = count === 18 ? printedNines(list, totals.filter((n) => Math.abs(n.x - c.x) < h * 2).map((n) => n.v)) : null;
    // With one yardage missing from a nine, the printed total gives it.
    nines?.forEach((total, n) => {
      const nine = list.slice(n * 9, n * 9 + 9), gap = nine.indexOf(null);
      const rest = total - nine.reduce<number>((a, y) => a + (y ?? 0), 0);
      if (gap >= 0 && gap === nine.lastIndexOf(null) && isYards(rest)) list[n * 9 + gap] = rest;
    });
    return [{ x: c.x, name: near.text[0]!.toUpperCase() + near.text.slice(1), colour: TEE_COLOURS[near.text]!, yards: list, nines }];
  }).filter((t, i, all) => all.findIndex((x) => x.name === t.name) === i);

  // Tees share the index column printed after them, or before them on cards that put the index first.
  const after = !found.length || !indexes.length || found[0]!.x < indexes[0]!.x;
  const setAt = (x: number) => {
    if (indexes.length < 2) return 0;
    const i = after ? indexes.findIndex((c) => c.x > x) : indexes.filter((c) => c.x < x).length - 1;
    return i < 0 ? (after ? indexes.length - 1 : 0) : i;
  };
  const readSet = (n: number): ScannedHole[] => {
    const par = pars.find((c) => setAt(c.x) === n) ?? pars[0];
    const lengths = found.find((t) => setAt(t.x) === n)?.yards;
    const index = cleanIndexes(indexes[n], count);
    return Array.from({ length: count }, (_, i): ScannedHole => {
      const read = par?.cells.get(i + 1), p = read && read >= 3 && read <= 5 ? read : undefined;
      const any = yards?.cells.get(i + 1), y = lengths?.[i] ?? (any && isYards(any) ? any : null);
      return { par: p ?? (y ? parFromYards(y) : 4), parRead: p !== undefined && (!y || parSuits(p, y)), index: index[i]! };
    });
  };
  const used = found.length ? [...new Set(found.map((t) => setAt(t.x)))].sort((a, b) => a - b) : [0];
  const sets: ScannedHole[][] = [], place = new Map<number, number>();
  for (const n of used) {
    const set = readSet(n), same = sets.findIndex((x) => JSON.stringify(x) === JSON.stringify(set));
    place.set(n, same >= 0 ? same : sets.push(set) - 1);
  }
  const score = sets[0]!.reduce((a, x, i) => a + (x.parRead ? 2 : 0) + (isYards(yards?.cells.get(i + 1) ?? 0) ? 1 : 0) + (x.index ? 2 : 0), 0);
  return { sets, tees: found.map(({ x, ...t }) => ({ ...t, set: place.get(setAt(x))! })), score };
}

/** Every index is used once, so a repeat means one of the pair is wrong: leave both blank. The last one missing is whichever is left. */
function cleanIndexes(c: Column | undefined, count: number): (number | null)[] {
  const read = Array.from({ length: count }, (_, i) => { const v = c?.cells.get(i + 1); return v && v >= 1 && v <= 18 ? v : null; });
  const out = read.map((v) => (v !== null && read.filter((x) => x === v).length > 1 ? null : v));
  if (count === 18 && out.filter((v) => v === null).length === 1) out[out.indexOf(null)] = 171 - out.reduce<number>((a, v) => a + (v ?? 0), 0);
  return out;
}

/** The printed yardages out and in, trusted only when they add up to a total printed in the same column. */
function printedNines(yards: (number | null)[], totals: number[]): [number, number] | null {
  const sum = (from: number) => yards.slice(from, from + 9).reduce<number>((a, y) => a + (y ?? 0), 0);
  const gaps = (from: number) => yards.slice(from, from + 9).filter((y) => y === null).length;
  let best: [number, number] | null = null, least = Infinity;
  for (const a of totals) for (const b of totals) {
    if (!totals.includes(a + b)) continue;
    const off = Math.abs(a - sum(0)) + Math.abs(b - sum(9));
    if (off < least) { least = off; best = [a, b]; }
  }
  return best && least < 200 + 600 * (gaps(0) + gaps(9)) ? best : null;
}

/** Finds pars and stroke indexes in the words read from an upright photo. Holes may run down or across the card. */
export function readCard(words: Word[]): Scan | null {
  const nums = words.flatMap((w): Num[] => {
    const v = toNumber(w.text);
    return v === null ? [] : [{ v, x: w.x + w.width / 2, y: w.y + w.height / 2, h: w.height }];
  });
  const labels = words.flatMap((w): Label[] => {
    const text = w.text.toLowerCase().replace(/[^a-z]/g, '');
    return text in TEE_COLOURS ? [{ text, x: w.x + w.width / 2, y: w.y + w.height / 2 }] : [];
  });
  const heads = words.filter((w) => /^(index|si|s\.i\.?)$/i.test(w.text.trim())).map((w): Label => ({ text: 'index', x: w.x + w.width / 2, y: w.y + w.height / 2 }));
  const h = median(nums.map((n) => n.h));
  const down = readDown(nums, labels, heads);
  // Across: swap the axes, keeping the letter height as the measure of size.
  const across = readDown(nums.map((n) => ({ v: n.v, x: n.y, y: n.x, h: h * 1.4 })), labels.map((l) => ({ ...l, x: l.y, y: l.x })), heads.map((l) => ({ ...l, x: l.y, y: l.x })));
  return !down ? across : !across ? down : across.score > down.score ? across : down;
}
