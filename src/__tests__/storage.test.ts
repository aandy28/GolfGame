import { act, startRound } from '../engine/game';
import { EMPTY, parseSaved } from '../storage';
import { SAMPLE_COURSE } from './fixtures/course';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

it('brings a round back exactly as it was left', () => {
  const round = act(startRound({ names: ['Sam', 'Alex'], handicaps: [24, 12], course: SAMPLE_COURSE, length: 'full', teeName: 'Blue', seed: 9 }), { type: 'teeOff' });
  expect(parseSaved(JSON.stringify({ ...EMPTY, round })).round).toEqual(round);
});
it('starts fresh if the saved data is missing or damaged', () => {
  for (const bad of [null, '', '{', 'null', '[]', '{"version":2}', '{"version":1,"round":{"version":1,"records":[]}}']) expect(parseSaved(bad).round).toBeNull();
});
it('fills in anything an older save did not have', () => {
  expect(parseSaved('{"version":1,"settings":{"length":"back"}}')).toEqual({ ...EMPTY, settings: { ...EMPTY.settings, length: 'back' } });
});
it('explains the game once, to anyone it has not been explained to', () => {
  expect(parseSaved('{"version":1}').toured).toBe(false);
  expect(parseSaved(JSON.stringify({ ...EMPTY, toured: true })).toured).toBe(true);
});
it('keeps the names from before there could be more than two players', () => {
  const { settings } = parseSaved('{"version":1,"settings":{"names":["Sam","Alex"],"handicaps":["24","12"]}}');
  expect(settings).toMatchObject({ players: 2, names: ['Sam', 'Alex', '', ''], handicaps: ['24', '12', '', ''] });
});
it('keeps verdicts and results', () => {
  const kept = { ...EMPTY, verdicts: { heist: 'strike' as const }, results: [{ id: '1', names: ['Sam', 'Alex'], points: [3, 1], course: 'X' }] };
  expect(parseSaved(JSON.stringify(kept))).toEqual(kept);
});
