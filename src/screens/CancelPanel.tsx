import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { holeToCancel, type Round } from '../engine/game';
import { Chairman } from '../ui/Chairman';
import { Button, Paper, Row, T } from '../ui/parts';
import { C } from '../ui/theme';

/** Asks twice before scrapping a round, because that can't be undone. */
export function ScrapRound({ onScrap }: { onScrap: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <Button label={sure ? 'Tap again to cancel the round' : 'Cancel the round'} style={{ backgroundColor: sure ? C.red : C.white, borderWidth: 2, borderColor: C.red }}
      ink={sure ? C.white : C.red} onPress={() => (sure ? onScrap() : setSure(true))} />
  );
}

export function CancelPanel({ round, onOpen, onHole, onRound }: { round: Round; /** Called once the panel has opened, to bring it into view. */ onOpen: () => void; onHole: () => void; onRound: () => void }) {
  const [open, setOpen] = useState(false);
  const shown = useRef(onOpen);
  shown.current = onOpen;
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => shown.current(), 80);
    return () => clearTimeout(t);
  }, [open]);
  const hole = holeToCancel(round), number = hole === null ? null : round.holes[hole]!.number;
  if (!open) return <Button tone="plain" label={number === null ? 'Cancel the round' : 'Cancel a hole or the round'} onPress={() => setOpen(true)} />;
  return (
    <Paper style={{ padding: 16, gap: 12 }}>
      <Row gap={14} style={{ alignItems: 'center' }}>
        <View style={{ backgroundColor: C.plate, borderRadius: 4, padding: 8 }}><Chairman height={76} /></View>
        <T accessibilityRole="header" accessibilityLiveRegion="polite" font="sign" size={25} style={{ flex: 1 }}>Having second thoughts?</T>
      </Row>
      {number !== null ? (
        <View style={{ gap: 8 }}>
          <T>Hole {number} starts again with the same notice. Its scores are rubbed out and the slips go back to whoever had them.</T>
          <Button label={`Cancel hole ${number}`} onPress={() => { setOpen(false); onHole(); }} />
        </View>
      ) : null}
      <View style={{ gap: 8 }}>
        <T>Cancelling the round scraps every hole and goes back to the start screen. You can't undo it.</T>
        <ScrapRound onScrap={onRound} />
      </View>
      <Button tone="plain" label={round.step === 'finished' ? 'Leave it as it is' : 'Keep playing'} onPress={() => setOpen(false)} />
    </Paper>
  );
}
