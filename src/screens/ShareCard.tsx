import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { View } from 'react-native';
import type { Round } from '../engine/game';
import { sharePicture } from '../share';
import { Chairman } from '../ui/Chairman';
import { Button, Paper, Row, T } from '../ui/parts';
import { resultOf } from '../ui/result';
import { C } from '../ui/theme';

const HELD = { front: 'front nine', back: 'back nine', full: '18 holes' } as const;

/** The picture itself: a fixed size, and nothing in it grows with the phone's text setting. */
function Picture({ view, round, standing }: { view: RefObject<ComponentRef<typeof View> | null>; round: Round; standing: string | null }) {
  const { table, headline, drinks } = resultOf(round), two = table.length === 2;
  const length = round.holes.length === 9 && round.length === 'full' ? 'nine holes' : HELD[round.length];
  return (
    <View ref={view} collapsable={false} style={{ width: 300, height: 375, backgroundColor: C.plate, overflow: 'hidden', alignSelf: 'center' }}>
      <View style={{ padding: 20, paddingBottom: 0 }}>
        <T font="semi" size={14} maxFontSizeMultiplier={1}>{round.courseName}, {length}</T>
        <T font="sign" size={headline.length > 18 ? 34 : 40} maxFontSizeMultiplier={1} style={{ marginTop: 6 }}>{headline}</T>
        {two ? <T font="sign" size={64} color={C.red} maxFontSizeMultiplier={1}>{table[0]!.points}{'\u2013'}{table[1]!.points}</T> : (
          <View style={{ marginTop: 6, width: 170 }}>{table.map((x) => (
            <Row key={x.name} style={{ justifyContent: 'space-between' }}><T font="bold" size={17} maxFontSizeMultiplier={1}>{x.name}</T><T font="sign" size={20} color={C.red} maxFontSizeMultiplier={1}>{x.points}</T></Row>
          ))}</View>
        )}
      </View>
      <View style={{ position: 'absolute', right: 8, bottom: 46 }}><Chairman height={148} blinks={false} /></View>
      <View style={{ position: 'absolute', left: 20, bottom: 62, width: 138 }}>
        <T font="semi" size={16} maxFontSizeMultiplier={1}>{drinks[0]!.toUpperCase()}{drinks.slice(1)}.</T>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 50, backgroundColor: C.sign, paddingHorizontal: 20, justifyContent: 'center' }}>
        <Row gap={10} style={{ alignItems: 'center' }}>
          <T font="sign" size={19} color={C.white} maxFontSizeMultiplier={1}>BY ORDER</T>
          <T size={12} color={C.white} maxFontSizeMultiplier={1} style={{ flex: 1, textAlign: 'right' }}>{standing ?? 'A golf card game'}</T>
        </Row>
      </View>
    </View>
  );
}

export function ShareResult({ round, standing }: { round: Round; standing: string | null }) {
  const view = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  if (!open) return <Button label="Share the result" style={{ backgroundColor: C.plate }} ink={C.ink} onPress={() => setOpen(true)} />;
  const send = async () => {
    setBusy(true);
    setFailed(!(await sharePicture(view)));
    setBusy(false);
  };
  return (
    <Paper style={{ padding: 14, gap: 12 }}>
      <Picture view={view} round={round} standing={standing} />
      {failed ? <T accessibilityLiveRegion="polite" color={C.red} font="semi">The picture couldn't be shared. You can take a screenshot of it instead.</T> : null}
      <Button label={busy ? 'Getting it ready' : 'Send it'} disabled={busy} onPress={() => void send()} />
      <Button tone="plain" label="Close" onPress={() => { setOpen(false); setFailed(false); }} />
    </Paper>
  );
}
