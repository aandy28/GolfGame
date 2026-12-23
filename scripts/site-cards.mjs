// Copies the cards into site/cards.js for the landing page. Run it after changing src/engine/cards.ts: npm run site:cards
import { writeFileSync } from 'node:fs';
import { CHAOS, FORMATS, PERSONALS } from '../src/engine/cards.ts';

const cards = [
  ...FORMATS.map((c) => ({ kind: 'notice', name: c.name, text: c.rule, foot: c.joke, points: c.points })),
  ...PERSONALS.map((c) => ({ kind: c.type, name: c.name, text: c.rule, foot: c.when, number: c.number })),
  ...CHAOS.map((c) => ({ kind: 'telegram', name: c.name, lines: c.lines })),
];
writeFileSync(new URL('../site/cards.js', import.meta.url), `// Made by scripts/site-cards.mjs. Don't edit by hand.\nconst CARDS = ${JSON.stringify(cards, null, 1)};\n`);
console.log(`${cards.length} cards`);
