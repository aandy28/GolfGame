// Copies a few sample cards into site/cards.js for the landing page. The rest stay a surprise, so never publish them all.
// Run it after changing one of these cards: npm run site:cards
import { writeFileSync } from 'node:fs';
import { CHAOS, FORMATS, PERSONALS } from '../src/engine/cards.ts';

const SAMPLES = ['The Heist', 'Out of Jail', 'Second Opinion', 'Thank-You Note', 'Musical Balls', 'Strict Silence', 'Again, Please', 'Wedge Embargo'];

const all = [
  ...FORMATS.map((c) => ({ kind: 'notice', name: c.name, text: c.rule, foot: c.joke, points: c.points })),
  ...PERSONALS.map((c) => ({ kind: c.type, name: c.name, text: c.rule, foot: c.when, number: c.number })),
  ...CHAOS.map((c) => ({ kind: 'telegram', name: c.name, lines: c.lines })),
];
const cards = SAMPLES.map((name) => all.find((c) => c.name === name) ?? (() => { throw new Error(`No card called ${name}`); })());
writeFileSync(new URL('../site/cards.js', import.meta.url), `// Made by scripts/site-cards.mjs. Don't edit by hand.\nconst CARDS = ${JSON.stringify(cards, null, 1)};\n`);
console.log(`${cards.length} cards`);
