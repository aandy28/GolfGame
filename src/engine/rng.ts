/** Small seeded generator, so a saved round always shuffles the same way. Returns [value 0..1, next seed]. */
export function next(seed: number): [number, number] {
  const s = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

export function shuffle<T>(items: readonly T[], seed: number): [T[], number] {
  const out = [...items];
  let r: number;
  for (let i = out.length - 1; i > 0; i--) {
    [r, seed] = next(seed);
    const j = Math.floor(r * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return [out, seed];
}
