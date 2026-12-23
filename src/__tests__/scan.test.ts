import { readCard, type Word } from '../engine/scan';
import photo from './fixtures/photo-words.json';
import website from './fixtures/website-words.json';
import { SAMPLE_COURSE as CST } from './fixtures/course';

const word = (text: string | number, x: number, y: number): Word => ({ text: String(text), x: x - String(text).length * 5, y: y - 9, width: String(text).length * 10, height: 18 });
/** Prints an imaginary card. at(column, row) says where each cell lands. */
function print(at: (c: number, r: number) => [number, number], skip: (hole: number, column: string) => boolean = () => false): Word[] {
  const out: Word[] = [];
  CST.holes.forEach((h, i) => {
    const r = i + 1 + (i > 8 ? 2 : 0);
    const cols: [string, number | null][] = [['hole', h.number], ['white', CST.tees[0]!.yards[i]!], ['yellow', CST.tees[1]!.yards[i]!], ['par', h.par], ['index', h.index]];
    cols.forEach(([name, v], c) => { if (!skip(h.number, name)) out.push(word(v!, ...at(c, r))); });
  });
  for (const [r, a, b, p] of [[10, 2864, 2695, 35], [21, 2382, 2334, 33]] as const) out.push(word('OUT', ...at(0, r)), word(a, ...at(1, r)), word(b, ...at(2, r)), word(p, ...at(3, r)));
  return out;
}
const RED = [5, 11, 15, 3, 9, 13, 7, 17, 1, 16, 4, 8, 18, 10, 2, 14, 12, 6];
const expected = CST.holes.map(({ par, index }) => ({ par, index, parRead: true }));

describe('reading a scorecard photo', () => {
  it('reads a straight card with holes down the page', () => {
    expect(readCard(print((c, r) => [60 + c * 70, 40 + r * 34]))?.sets).toEqual([expected]);
  });
  it('reads a tilted one', () => {
    expect(readCard(print((c, r) => [60 + c * 70 - r * 1.5, 40 + r * 34 + c * 5]))?.sets).toEqual([expected]);
  });
  it('reads a card with holes across the page', () => {
    expect(readCard(print((c, r) => [60 + r * 46, 40 + c * 34]))?.sets).toEqual([expected]);
  });
  it('reads the two nines printed side by side', () => {
    expect(readCard(print((c, r) => (r > 10 ? [500 + c * 70, 40 + (r - 11) * 34] : [60 + c * 70, 40 + r * 34])))?.sets).toEqual([expected]);
  });
  it('copes when single digits are missed, and says which pars it worked out', () => {
    const got = readCard(print((c, r) => [60 + c * 70, 40 + r * 34], (hole, col) => col === 'par' || (col !== 'white' && col !== 'yellow' && hole < 10 && hole !== 2 && hole !== 6)))!;
    expect(got.sets[0]!.map((h) => h.par)).toEqual(CST.holes.map((h) => h.par));
    expect(got.sets[0]!.every((h) => !h.parRead)).toBe(true);
    expect(got.sets[0]!.slice(9).map((h) => h.index)).toEqual(CST.holes.slice(9).map((h) => h.index));
  });
  it('never gets an index wrong on a real photo', () => {
    const got = readCard(photo as Word[])!;
    expect(got.sets[0]!.map((h) => h.par)).toEqual(CST.holes.map((h) => h.par));
    got.sets[0]!.forEach((h, i) => expect([null, CST.holes[i]!.index]).toContain(h.index));
    expect(got.sets[0]!.filter((h) => h.index).length).toBeGreaterThanOrEqual(6);
    // White, yellow and blue, and nothing misread. Red is there too, with its own yardages.
    expect(got.tees.map((t) => t.name)).toEqual(['White', 'Yellow', 'Blue', 'Red']);
    CST.tees.forEach((t, i) => got.tees[i]!.yards.forEach((y, hole) => expect([null, t.yards[hole]]).toContain(y)));
  });
  it('gives each tee the index printed for it', () => {
    const got = readCard(website as Word[])!;
    expect(got.sets.map((s) => s.map((h) => h.index))).toEqual([CST.holes.map((h) => h.index), RED]);
    expect(got.sets[0]).toEqual(expected);
    expect(got.tees.map((t) => [t.name, t.set, t.nines])).toEqual([['White', 0, [2864, 2382]], ['Yellow', 0, [2695, 2293]], ['Blue', 0, [2628, 2234]], ['Red', 1, [2420, 2138]]]);
  });
  it("never borrows the red index when the main one is misread or missing", () => {
    const main = (w: Word) => /^\d+$/.test(w.text) && w.x > 405 && w.x < 440 && w.y > 530 && w.y < 1120;
    const truth = CST.holes.map((h) => h.index);
    const check = (words: Word[], blanks: number) => {
      const got = readCard(words)!.sets[0]!.map((h) => h.index);
      got.forEach((v, i) => expect([null, truth[i]]).toContain(v));
      expect(got.filter((v) => v === null).length).toBeLessThanOrEqual(blanks);
    };
    const cells = (website as Word[]).filter(main);
    expect(cells).toHaveLength(18);
    for (const cell of cells) {
      check((website as Word[]).filter((w) => w !== cell), 0);
      check((website as Word[]).map((w) => (w === cell ? { ...w, text: cell.text === '7' ? '1' : '7' } : w)), 2);
      check((website as Word[]).map((w) => (w === cell ? { ...w, text: '77' } : w)), 0);
    }
    check((website as Word[]).filter((w) => !main(w) || w.text.length > 1), 9);
    check((website as Word[]).filter((w) => !main(w)), 18);
  });
  it('fills a missing yardage from the printed total', () => {
    const got = readCard((website as Word[]).filter((w) => w.text !== '273'))!;
    expect(got.tees[1]!.yards[5]).toBe(273);
  });
  it('gives up politely on something that is not a scorecard', () => {
    expect(readCard([])).toBeNull();
    expect(readCard([word('Menu', 10, 10), word('12', 90, 10), word('Pie', 10, 40), word('9', 90, 40)])).toBeNull();
  });
});
