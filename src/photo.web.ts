import type { PhotoResult } from './photo';

/** Reading photos needs the phone's own text reader. */
export const canScan = false;
export const scanCard = async (_from: 'camera' | 'library'): Promise<PhotoResult> => ({ kind: 'cancelled' });
