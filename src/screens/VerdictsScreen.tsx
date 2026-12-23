import { ScrollView, View } from 'react-native';
import { canStrike, type CardId, type Verdict, type Verdicts } from '../engine/deck';
import { Button, Paper, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import { cardName, cardText, list } from '../ui/words';

/** Every card that has had a verdict, so it can be changed. Cards nobody has met yet aren't mentioned. */
export function VerdictsScreen({ verdicts, onVerdict, onClose }: { verdicts: Verdicts; onVerdict: (id: CardId, v: Verdict) => void; onClose: () => void }) {
  const ids = (Object.keys(verdicts) as CardId[]).sort((a, b) => cardName(a).localeCompare(cardName(b)));
  const section = (want: Verdict, title: string, none: string, action: string) => {
    const mine = ids.filter((id) => verdicts[id] === want), stuck = want === 'keep' ? mine.filter((id) => !canStrike(verdicts, id)) : [];
    return (
      <Paper style={{ padding: 18 }}>
        <T accessibilityRole="header" font="sign" size={24}>{title}</T>
        {!mine.length ? <T style={{ marginTop: 6 }}>{none}</T> : null}
        {stuck.length ? <T style={{ marginTop: 6 }}>The pack is as thin as it can go for {list(stuck.map(cardName))}. Bring something back first.</T> : null}
        {mine.map((id) => (
          <Row key={id} gap={12} style={{ alignItems: 'center', borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 }}>
            <View style={{ flex: 1 }}><T font="bold">{cardName(id)}</T><T size={15}>{cardText(id)}</T></View>
            {stuck.includes(id) ? null : <Button tone="plain" label={action} style={{ paddingHorizontal: 0 }} onPress={() => onVerdict(id, want === 'keep' ? 'strike' : 'keep')} />}
          </Row>
        ))}
      </Paper>
    );
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
      <T accessibilityRole="header" font="sign" size={32}>Your verdicts</T>
      {section('strike', 'Struck off', 'Nothing yet.', 'Bring back')}
      {section('keep', 'Kept', 'Nothing yet.', 'Strike off')}
      <Button label="Done" onPress={onClose} />
    </ScrollView>
  );
}
