import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { recognizeText } from 'rn-mlkit-ocr';
import { readCard, type Scan, type Word } from './engine/scan';

export const canScan = true;
export type PhotoResult = { kind: 'cancelled' } | { kind: 'denied' } | { kind: 'unreadable' } | { kind: 'read'; scan: Scan };

interface Picture { uri: string; width: number; height: number; }
const LONG_EDGE = 2400;

async function save(ctx: ReturnType<typeof ImageManipulator.manipulate>): Promise<Picture> {
  const image = await ctx.renderAsync();
  const { uri, width, height } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.92 });
  return { uri, width, height };
}

const words = async (uri: string): Promise<Word[]> =>
  (await recognizeText(uri, 'latin')).blocks.flatMap((b) => b.lines.flatMap((l) => l.elements.map((e) => ({ text: e.text, ...e.frame }))));

/** Reads the two halves again, enlarged, because lone digits are easily missed in a photo of the whole card. */
async function closerLook(p: Picture, seen: Word[]): Promise<Word[]> {
  const out = [...seen];
  const height = Math.round(p.height * 0.55);
  for (const originY of [0, p.height - height]) {
    const half = await save(ImageManipulator.manipulate(p.uri).crop({ originX: 0, originY, width: p.width, height }).resize({ width: Math.round(p.width * 1.6) }));
    const scale = p.width / half.width;
    for (const w of await words(half.uri)) {
      const found = { text: w.text, x: w.x * scale, y: w.y * scale + originY, width: w.width * scale, height: w.height * scale };
      const cx = found.x + found.width / 2, cy = found.y + found.height / 2;
      if (!out.some((o) => cx > o.x && cx < o.x + o.width && cy > o.y && cy < o.y + o.height)) out.push(found);
    }
  }
  return out;
}

/** Everything here happens on the phone. The photo isn't uploaded or kept by the app. */
async function scan(uri: string): Promise<Scan | null> {
  let base = await save(ImageManipulator.manipulate(uri));
  const long = Math.max(base.width, base.height);
  if (long > LONG_EDGE) base = await save(ImageManipulator.manipulate(base.uri).resize(base.width >= base.height ? { width: LONG_EDGE } : { height: LONG_EDGE }));

  let best: { scan: Scan; picture: Picture; words: Word[] } | null = null;
  for (const turn of [0, 90, 270, 180]) {
    const picture = turn ? await save(ImageManipulator.manipulate(base.uri).rotate(turn)) : base;
    const found = await words(picture.uri);
    const result = readCard(found);
    if (result && (!best || result.score > best.scan.score)) best = { scan: result, picture, words: found };
    // Full marks would be 5 a hole. This is plenty to know the card is the right way up.
    if (best && best.scan.score >= best.scan.sets[0]!.length * 2) break;
  }
  if (!best) return null;
  const again = readCard(await closerLook(best.picture, best.words));
  return again && again.score > best.scan.score ? again : best.scan;
}

export async function scanCard(from: 'camera' | 'library'): Promise<PhotoResult> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return { kind: 'denied' };
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return { kind: 'cancelled' };
  try {
    const result = await scan(asset.uri);
    return result ? { kind: 'read', scan: result } : { kind: 'unreadable' };
  } catch {
    return { kind: 'unreadable' };
  }
}
