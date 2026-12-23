import { CRICKET_ST_THOMAS } from '../engine/course';
import { act, startRound } from '../engine/game';
import { EMPTY, parseSaved } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

it('brings a round back exactly as it was left', () => {
  const round = act(startRound({ names: ['Sam', 'Alex'], handicaps: [24, 12], course: CRICKET_ST_THOMAS, length: 'full', teeName: 'Blue', seed: 9 }), { type: 'teeOff' });
  expect(parseSaved(JSON.stringify({ ...EMPTY, round })).round).toEqual(round);
});
it('starts fresh if the saved data is missing or damaged', () => {
  for (const bad of [null, '', '{', 'null', '[]', '{"version":2}', '{"version":1,"round":{"version":1,"records":[]}}']) expect(parseSaved(bad).round).toBeNull();
});
it('fills in anything an older save did not have', () => {
  expect(parseSaved('{"version":1,"settings":{"length":"back"}}')).toEqual({ ...EMPTY, settings: { ...EMPTY.settings, length: 'back' } });
});
