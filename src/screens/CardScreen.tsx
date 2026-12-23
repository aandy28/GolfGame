import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { formatCard } from '../engine/cards';
import { handicapShots } from '../engine/course';
import type { CardId, Verdict, Verdicts } from '../engine/deck';
import { currentHole, currentIndex, currentRecord, isLastHole, mustDiscard, onTheSpot, scoreRound, type Entry, type Player, type Round } from '../engine/game';
import { Button, Paper, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import { cell, drawLabel, pointsLabel, signed, stampLabel } from '../ui/words';
import { CancelPanel } from './CancelPanel';
import { HandedIn } from './NoticeScreen';
import { ScoreEntry, draftFrom, type Draft } from './ScoreEntry';
import { VerdictRow } from './Verdict';

function Stamp({ label }: { label: string }) {
  const scale = useRef(new Animated.Value(1.7)).current;
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) => {
      if (live) Animated.timing(scale, { toValue: 1, duration: still ? 0 : 200, useNativeDriver: true }).start();
    });
    return () => { live = false; };
  }, [scale]);
  return (
    <Animated.View style={[styles.stamp, { transform: [{ rotate: '-7deg' }, { scale }] }]}>
      <T font="sign" size={22} color={C.red} style={{ textAlign: 'center' }}>{label.toUpperCase()}</T>
    </Animated.View>
  );
}

export function CardScreen({ round, draft, onDraft, onSign, onCorrect, onNext, onNotice, onEnvelope, onCancelHole, onCancelRound, verdicts, onVerdict }: {
  round: Round; draft: Draft; onDraft: (d: Draft) => void; onSign: (e: Entry) => void; onCorrect: (hole: number, e: Entry) => void;
  onNext: () => void; onNotice: () => void; onEnvelope: (p: Player) => void; onCancelHole: () => void; onCancelRound: () => void;
  verdicts: Verdicts; onVerdict: (id: CardId, v: Verdict) => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const at = currentIndex(round), rec = currentRecord(round), last = isLastHole(round), names = round.names;
  const shots = handicapShots(round.handicaps, round.holes), scores = scoreRound(round);
  const [fixing, setFixing] = useState<{ hole: number; draft: Draft } | null>(null);
  const [nine, setNine] = useState(at > 8 ? 1 : 0);
  useEffect(() => setNine(at > 8 ? 1 : 0), [at]);
  const tooMany = mustDiscard(round);
  const from = nine * 9, shown = round.holes.slice(from, from + 9);
  // With three or four players the yards and points columns make way, and points go beside each score.
  const group = names.length > 2, yards = !group && round.holes.some((h) => h.yards);

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 10, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Paper>
        <Row style={{ padding: 12, paddingBottom: 8, justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T accessibilityRole="header" font="sign" size={21} style={{ flex: 1 }}>{round.courseName}</T>
          {round.holes.length > 9 ? <Button tone="plain" label={nine ? 'Show front nine' : 'Show back nine'} style={{ minHeight: 30, paddingHorizontal: 0, paddingVertical: 0 }} onPress={() => setNine(nine ? 0 : 1)} />
            : round.tee ? <T size={15}>{round.tee.name} tees</T> : null}
        </Row>
        <Row gap={0} style={styles.head}>
          <T size={14} font="bold" style={styles.no}>Hole</T><T size={14} font="bold" style={styles.par}>Par</T>
          {yards ? <T size={14} font="bold" style={[styles.yds, { backgroundColor: round.tee?.colour }]}>Yards</T> : null}
          <T size={14} font="bold" color={C.red} style={styles.si}>Index</T>
          {names.map((name, p) => <T key={p} size={name.length > 6 ? 11 : 14} font="bold" numberOfLines={1} style={styles.score}>{name}</T>)}
          {group ? null : <T size={14} font="bold" style={styles.pts}>Points</T>}
        </Row>
        {shown.map((h, k) => {
          const i = from + k, r = round.records[i], e = r?.entry ?? null, live = i === at, s = scores.holes[i];
          const open = live || fixing?.hole === i;
          const box = (p: Player) => {
            const pending = live && !e && rec && formatCard(rec.format).entry === 'strokes' ? draft.strokes[p] : null;
            const text = e ? cell(e, p) : pending ? String(pending) : '';
            return (
              <View key={p} style={[styles.score, styles.box]}>
                <T font="pen" size={text.length > 2 ? 22 : 29} color={C.pen} numberOfLines={1}>{text}</T>
                {shots[p]![i] ? <T size={20} font="bold" style={styles.dots}>{'\u2022'.repeat(shots[p]![i]!)}</T> : null}
                {group && s?.points[p] ? <T size={13} font="bold" color={C.red} style={styles.won}>{signed(s.points[p]!)}</T> : null}
              </View>
            );
          };
          return (
            <View key={h.number} style={{ backgroundColor: open ? C.live : C.white, borderBottomWidth: open ? 2 : 1, borderColor: open ? C.ink : C.line }}>
              <Pressable disabled={!e || r?.format === undefined} accessibilityRole={e ? 'button' : undefined}
                accessibilityLabel={`Hole ${h.number}, par ${h.par}, index ${h.index}${e && s ? `, ${names.map((name, p) => `${name} ${cell(e, p) || 'no score'}`).join(', ')}, points ${pointsLabel(s, names)}. Change the result` : ''}`}
                onPress={() => e && setFixing(fixing?.hole === i ? null : { hole: i, draft: draftFrom(e) })} style={[styles.row, { minHeight: live ? 42 : 36 }]}>
                <T font="sign" size={live ? 25 : 17} style={styles.no}>{h.number}</T>
                <T size={16} style={styles.par}>{h.par}</T>
                {yards ? <View style={[styles.yds, styles.box, { backgroundColor: round.tee?.colour, borderLeftWidth: 0 }]}><T size={16}>{h.yards ?? ''}</T></View> : null}
                <T size={16} color={C.red} style={styles.si}>{h.index}</T>
                {names.map((_, p) => box(p))}
                {group ? null : <View style={[styles.pts, styles.box]}><T size={14} font="bold" color={C.red} numberOfLines={1} adjustsFontSizeToFit>{s ? pointsLabel(s, names) : ''}</T></View>}
              </Pressable>
              {fixing?.hole === i && r ? (
                <View style={styles.pad}>
                  <T size={16} font="bold">{formatCard(r.format).name}: put it right</T>
                  <ScoreEntry format={formatCard(r.format)} par={h.par} names={names} draft={fixing.draft} onDraft={(d) => setFixing({ hole: i, draft: d })}
                    spot={onTheSpot(round, i)} label="Correct the record" onDone={(entry) => { onCorrect(i, entry); setFixing(null); }} />
                  <Button tone="plain" label="Leave it as it was" onPress={() => setFixing(null)} />
                </View>
              ) : live && round.step === 'playing' ? (
                <View style={styles.pad}>
                  <ScoreEntry format={formatCard(rec.format)} par={h.par} names={names} draft={draft} onDraft={onDraft} spot={onTheSpot(round, i)} label={`Sign for hole ${h.number}`} onDone={onSign} />
                </View>
              ) : live && s ? (
                <View style={styles.pad}>
                  <Row gap={16} style={{ alignItems: 'center', minHeight: 96, paddingHorizontal: 4 }}>
                    <Stamp key={stampLabel(s, formatCard(rec.format), e!, names)} label={stampLabel(s, formatCard(rec.format), e!, names)} />
                    <T accessibilityLiveRegion="polite" style={{ flex: 1 }}>{drawLabel(s, rec.drew, names, last)}</T>
                  </Row>
                  {tooMany !== null
                    ? <Button label={`${names[tooMany]} must give a slip back`} onPress={() => onEnvelope(tooMany)} />
                    : <Button label={last ? 'Read the minutes' : `Next notice: hole ${round.holes[at + 1]!.number}`} onPress={onNext} />}
                  <VerdictRow rec={rec} verdicts={verdicts} onVerdict={onVerdict} />
                </View>
              ) : null}
            </View>
          );
        })}
        <Row gap={0} style={[styles.row, { minHeight: 46, borderTopWidth: 1, borderColor: C.ink }]}>
          <T font="bold" size={16} style={group ? { width: 122, paddingLeft: 12 } : { flex: 1, textAlign: 'right', paddingRight: 12 }}>{group ? 'Points' : 'Points so far'}</T>
          {names.map((name, p) => <T key={p} accessibilityLabel={`${name} ${scores.totals[p]} points`} font="sign" size={25} color={C.red} style={[styles.total, group && { maxWidth: undefined }]}>{scores.totals[p]}</T>)}
          {group ? null : <View style={styles.pts} />}
        </Row>
        <T size={14} font="bold" color={C.red} style={styles.slow}>PLEASE AVOID SLOW PLAY AT ALL TIMES</T>
      </Paper>
      <HandedIn round={round} />
      <Button tone="plain" label={`Read the notice for hole ${currentHole(round).number}: ${formatCard(rec.format).name}`} onPress={onNotice} />
      <CancelPanel onOpen={() => scroll.current?.scrollToEnd()} key={`${at}${round.step}`} round={round} onHole={onCancelHole} onRound={onCancelRound} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { minHeight: 32, alignItems: 'stretch', borderTopWidth: 1, borderTopColor: C.rule, borderBottomWidth: 2, borderBottomColor: C.ink },
  row: { flexDirection: 'row', alignItems: 'center' },
  no: { width: 42, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  par: { width: 36, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  yds: { width: 50, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  si: { width: 44, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  score: { flex: 1, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  total: { flex: 1, maxWidth: 64, textAlign: 'center' },
  pts: { width: 72, textAlign: 'center', textAlignVertical: 'center', paddingVertical: 5 },
  box: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderColor: C.line, paddingVertical: 0, paddingHorizontal: 2 },
  won: { position: 'absolute', bottom: 0, right: 3 },
  dots: { position: 'absolute', top: -5, right: 2 },
  pad: { paddingHorizontal: 10, paddingBottom: 12, paddingTop: 2 },
  stamp: { borderWidth: 4, borderColor: C.red, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 170 },
  slow: { textAlign: 'center', paddingVertical: 9, borderTopWidth: 1, borderColor: C.rule },
});
