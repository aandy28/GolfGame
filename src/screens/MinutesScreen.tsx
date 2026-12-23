import { useRef, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { formatCard } from '../engine/cards';
import { scoreRound, type Round } from '../engine/game';
import { Button, Paper, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import { CancelPanel } from './CancelPanel';
import { list, plural, pointsLabel } from '../ui/words';

const HELD = { front: 'front nine', back: 'back nine', full: 'all 18 holes' } as const;

export function MinutesScreen({ round, onRematch, onHome, onFix, onCancelHole, onCancelRound }: { round: Round; onCancelHole: () => void; onCancelRound: () => void; onRematch: () => void; onHome: () => void; onFix: () => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { totals, holes, unclaimed } = scoreRound(round), group = round.names.length > 2;
  const table = round.names.map((name, p) => ({ name, points: totals[p]! })).sort((a, b) => b.points - a.points);
  const top = table.filter((x) => x.points === table[0]!.points).map((x) => x.name);
  const bottom = table.filter((x) => x.points === table[table.length - 1]!.points).map((x) => x.name);
  const level = top.length === table.length;
  const resolved = level ? 'Resolved: that nobody buys the drinks, and everybody complains.'
    : bottom.length === 1 ? `Resolved: that ${bottom[0]} buys the drinks. There were no objections worth recording.`
      : `Resolved: that ${list(bottom)} split the drinks bill. There were no objections worth recording.`;
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Paper style={{ padding: 22 }}>
        <T>Minutes of the match held at {round.courseName}, {round.holes.length === 9 && round.length === 'full' ? 'nine holes' : HELD[round.length]}.</T>
        <T accessibilityRole="header" font="sign" size={40} style={{ marginTop: 12 }}>{level ? 'All square' : top.length > 1 ? `${list(top)} share the honours` : `${top[0]} carries the motion`}</T>
        <Row style={{ marginTop: 14, paddingVertical: 10, borderTopWidth: 2, borderBottomWidth: 2, borderColor: C.ink }}>
          {(group ? table : round.names.map((name, p) => ({ name, points: totals[p]! }))).map((x) => (
            <View key={x.name} style={{ flex: 1 }}><T font="bold" size={group ? 14 : 18} numberOfLines={1}>{x.name}</T><T font="sign" size={group ? 38 : 48} color={C.red}>{x.points}</T></View>
          ))}
        </Row>
        {round.records.map((r, i) => (
          <Row key={i} style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 4 }}>
            <T font="bold" style={{ width: 28 }}>{round.holes[i]!.number}</T><T style={{ flex: 1 }}>{formatCard(r.format).name}</T>
            <T font="bold" size={group ? 15 : 17} color={C.red} style={{ maxWidth: '58%', textAlign: 'right' }}>{holes[i] ? pointsLabel(holes[i]!, round.names) : ''}</T>
          </Row>
        ))}
        <T size={18} style={{ marginTop: 16 }}>
          {resolved}{unclaimed ? ` ${plural(unclaimed, 'point')} went unclaimed.` : ''}
        </T>
      </Paper>
      <Button label="Demand a rematch" onPress={onRematch} />
      <Row style={{ justifyContent: 'space-around' }}><Button tone="plain" label="Correct a hole" onPress={onFix} /><Button tone="plain" label="Back to the start" onPress={onHome} /></Row>
      <CancelPanel onOpen={() => scroll.current?.scrollToEnd()} round={round} onHole={onCancelHole} onRound={onCancelRound} />
    </ScrollView>
  );
}
