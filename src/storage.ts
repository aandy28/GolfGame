import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Course, Length } from './engine/course';
import type { Verdicts } from './engine/deck';
import type { Round } from './engine/game';
import type { Result } from './engine/history';

/** names and handicaps always hold four, so nothing typed is lost when the number of players changes. */
export interface Settings { players: number; names: string[]; handicaps: string[]; courseId: string; teeName: string; length: Length; /** Leaves out the slow cards. */ quick: boolean; }
/** playedAt: when each course was last played, by course id. */
export interface Saved { version: 1; settings: Settings; courses: Course[]; round: Round | null; playedAt: Record<string, number>; recent: string[]; /** Whether the chairman has explained the game. */ toured: boolean; verdicts: Verdicts; results: Result[]; }

export const EMPTY: Saved = {
  version: 1,
  settings: { players: 2, names: ['', '', '', ''], handicaps: ['', '', '', ''], courseId: '', teeName: '', length: 'front', quick: false },
  courses: [],
  round: null,
  playedAt: {},
  recent: [],
  toured: false,
  verdicts: {},
  results: [],
};
const KEY = 'by-order';

/** Anything missing, damaged or from another version is treated as a fresh start. */
export function parseSaved(text: string | null): Saved {
  if (!text) return EMPTY;
  try {
    const data = JSON.parse(text) as Partial<Saved>;
    if (data.version !== 1) return EMPTY;
    const round = data.round?.version === 1 && Array.isArray(data.round.records) && data.round.records.length ? data.round : null;
    const settings = { ...EMPTY.settings, ...data.settings };
    const four = (v: string[]) => EMPTY.settings.names.map((_, i) => v[i] ?? '');
    settings.names = four(settings.names);
    settings.handicaps = four(settings.handicaps);
    return { version: 1, settings, courses: Array.isArray(data.courses) ? data.courses : [], round, playedAt: data.playedAt ?? {}, recent: Array.isArray(data.recent) ? data.recent : [], toured: data.toured === true, verdicts: data.verdicts ?? {}, results: Array.isArray(data.results) ? data.results : [] };
  } catch {
    return EMPTY;
  }
}

export const load = async (): Promise<Saved> => parseSaved(await AsyncStorage.getItem(KEY).catch(() => null));

// Writes are queued so an older save can never land after a newer one.
let queue: Promise<unknown> = Promise.resolve();
export const save = (data: Saved) => (queue = queue.then(() => AsyncStorage.setItem(KEY, JSON.stringify(data))).catch(() => undefined));
