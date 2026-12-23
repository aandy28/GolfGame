import { ScrollView, View } from 'react-native';
import { formatCard } from '../engine/cards';
import { scoreRound, type Round } from '../engine/game';
import { Button, Paper, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import { pointsLabel } from '../ui/words';

const HELD = { front: 'front nine', back: 'back nine', full: 'all 18 holes' } as const;

export function MinutesScreen({ round, onRematch, onHome, onFix }: { round: Round; onRematch: () => void; onHome: () => void; onFix: () => void }) {
  const { totals: [a, b], holes } = scoreRound(round), [A, B] = round.names;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Paper style={{ padding: 22 }}>
        <T>Minutes of the match held at {round.courseName}, {round.holes.length === 9 && round.length === 'full' ? 'nine holes' : HELD[round.length]}.</T>
        <T accessibilityRole="header" font="sign" size={40} style={{ marginTop: 12 }}>{a === b ? 'All square' : `${a > b ? A : B} carries the motion`}</T>
        <Row style={{ marginTop: 14, paddingVertical: 10, borderTopWidth: 2, borderBottomWidth: 2, borderColor: C.ink }}>
          {([[A, a], [B, b]] as const).map(([n, t], i) => <View key={i} style={{ flex: 1 }}><T font="bold" size={18}>{n}</T><T font="sign" size={48} color={C.red}>{t}</T></View>)}
        </Row>
        {round.records.map((r, i) => (
          <Row key={i} style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 4 }}>
            <T font="bold" style={{ width: 28 }}>{round.holes[i]!.number}</T><T style={{ flex: 1 }}>{formatCard(r.format).name}</T>
            <T font="bold" color={C.red}>{holes[i] ? pointsLabel(holes[i]!, round.names) : ''}</T>
          </Row>
        ))}
        <T size={18} style={{ marginTop: 16 }}>
          {a === b ? 'Resolved: that nobody buys the drinks, and everybody complains.' : `Resolved: that ${a > b ? B : A} buys the drinks. There were no objections worth recording.`}
        </T>
      </Paper>
      <Button label="Demand a rematch" onPress={onRematch} />
      <Row style={{ justifyContent: 'space-around' }}><Button tone="plain" label="Correct a hole" onPress={onFix} /><Button tone="plain" label="Back to the start" onPress={onHome} /></Row>
    </ScrollView>
  );
}
