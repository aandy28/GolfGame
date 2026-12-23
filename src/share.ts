import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Takes a picture of a view and opens the phone's share sheet. False if it couldn't. */
export async function sharePicture(view: RefObject<ComponentRef<typeof View> | null>): Promise<boolean> {
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(await captureRef(view, { format: 'png', result: 'tmpfile' }), { mimeType: 'image/png', dialogTitle: 'Share the minutes' });
    return true;
  } catch {
    return false;
  }
}
