import { readCard, type Word } from '../engine/scan';
import photo from './fixtures/photo-words.json';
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
const expected = CST.holes.map(({ par, index }) => ({ par, index, parRead: true }));

describe('reading a scorecard photo', () => {
  it('reads a straight card with holes down the page', () => {
    expect(readCard(print((c, r) => [60 + c * 70, 40 + r * 34]))?.holes).toEqual(expected);
  });
  it('reads a tilted one', () => {
    expect(readCard(print((c, r) => [60 + c * 70 - r * 1.5, 40 + r * 34 + c * 5]))?.holes).toEqual(expected);
  });
  it('reads a card with holes across the page', () => {
    expect(readCard(print((c, r) => [60 + r * 46, 40 + c * 34]))?.holes).toEqual(expected);
  });
  it('reads the two nines printed side by side', () => {
    expect(readCard(print((c, r) => (r > 10 ? [500 + c * 70, 40 + (r - 11) * 34] : [60 + c * 70, 40 + r * 34])))?.holes).toEqual(expected);
  });
  it('copes when single digits are missed, and says which pars it worked out', () => {
    const got = readCard(print((c, r) => [60 + c * 70, 40 + r * 34], (hole, col) => col === 'par' || (col !== 'white' && col !== 'yellow' && hole < 10 && hole !== 2 && hole !== 6)))!;
    expect(got.holes.map((h) => h.par)).toEqual(CST.holes.map((h) => h.par));
    expect(got.holes.every((h) => !h.parRead)).toBe(true);
    expect(got.holes.slice(9).map((h) => h.index)).toEqual(CST.holes.slice(9).map((h) => h.index));
  });
  it('never gets an index wrong on a real photo', () => {
    const got = readCard(photo as Word[])!;
    expect(got.holes.map((h) => h.par)).toEqual(CST.holes.map((h) => h.par));
    got.holes.forEach((h, i) => expect([null, CST.holes[i]!.index]).toContain(h.index));
    expect(got.holes.filter((h) => h.index).length).toBeGreaterThanOrEqual(6);
    // White, yellow and blue, and nothing misread. Red is there too, with its own yardages.
    expect(got.tees.map((t) => t.name)).toEqual(['White', 'Yellow', 'Blue', 'Red']);
    CST.tees.forEach((t, i) => got.tees[i]!.yards.forEach((y, hole) => expect([null, t.yards[hole]]).toContain(y)));
  });
  it('gives up politely on something that is not a scorecard', () => {
    expect(readCard([])).toBeNull();
    expect(readCard([word('Menu', 10, 10), word('12', 90, 10), word('Pie', 10, 40), word('9', 90, 40)])).toBeNull();
  });
});
