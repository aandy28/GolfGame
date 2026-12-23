import { View } from 'react-native';
import { canStrike, toJudge, type CardId, type Verdict, type Verdicts } from '../engine/deck';
import type { HoleRecord } from '../engine/game';
import { Choice, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import { cardName } from '../ui/words';

/** Asks about each card used on the hole, one at a time, until everything has a verdict. Easy to ignore. */
export function VerdictRow({ rec, verdicts, onVerdict }: { rec: HoleRecord; verdicts: Verdicts; onVerdict: (id: CardId, v: Verdict) => void }) {
  const id = toJudge(rec, verdicts)[0];
  if (!id) return null;
  return (
    <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: C.rule, gap: 8 }}>
      <T accessibilityLiveRegion="polite"><T font="bold">{cardName(id)}:</T> any good?</T>
      <Row>
        <Choice label="Keep it" aria={`Keep ${cardName(id)}`} on={false} idle={C.ink} onPress={() => onVerdict(id, 'keep')} />
        {canStrike(verdicts, id) ? <Choice label="Strike it off" aria={`Strike off ${cardName(id)}`} on={false} idle={C.red} ink={C.red} onPress={() => onVerdict(id, 'strike')} /> : null}
      </Row>
    </View>
  );
}
