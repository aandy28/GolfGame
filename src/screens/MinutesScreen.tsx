import { useRef, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { formatCard } from '../engine/cards';
import { scoreRound, type Round } from '../engine/game';
import { Button, Paper, Row, T } from '../ui/parts';
import { resultOf } from '../ui/result';
import { C } from '../ui/theme';
import { CancelPanel } from './CancelPanel';
import { ShareResult } from './ShareCard';
import { plural, pointsLabel } from '../ui/words';

const HELD = { front: 'front nine', back: 'back nine', full: 'all 18 holes' } as const;

export function MinutesScreen({ round, onRematch, onHome, onFix, onCancelHole, onCancelRound, standing }: { round: Round; /** How these players stand after this round. */ standing: string | null; onCancelHole: () => void; onCancelRound: () => void; onRematch: () => void; onHome: () => void; onFix: () => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { totals, holes } = scoreRound(round), group = round.names.length > 2;
  const { table, title, drinks, unclaimed, level } = resultOf(round);
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Paper style={{ padding: 22 }}>
        <T>Minutes of the match held at {round.courseName}, {round.holes.length === 9 && round.length === 'full' ? 'nine holes' : HELD[round.length]}.</T>
        <T accessibilityRole="header" font="sign" size={40} style={{ marginTop: 12 }}>{title}</T>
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
          Resolved: that {drinks}.{level ? '' : ' There were no objections worth recording.'}{unclaimed ? ` ${plural(unclaimed, 'point')} went unclaimed.` : ''}
        </T>
        {standing ? <T size={18} font="bold" style={{ marginTop: 10 }}>{standing}</T> : null}
      </Paper>
      <ShareResult round={round} standing={standing} />
      <Button label="Demand a rematch" onPress={onRematch} />
      <Row style={{ justifyContent: 'space-around' }}><Button tone="plain" label="Correct a hole" onPress={onFix} /><Button tone="plain" label="Back to the start" onPress={onHome} /></Row>
      <CancelPanel onOpen={() => scroll.current?.scrollToEnd()} round={round} onHole={onCancelHole} onRound={onCancelRound} />
    </ScrollView>
  );
}
