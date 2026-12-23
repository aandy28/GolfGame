import { useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { handicapShots, holesFor, holesFrom, teeYards, type Course, type Length } from '../engine/course';
import { currentHole, type Round } from '../engine/game';
import type { Settings } from '../storage';
import { Chairman } from '../ui/Chairman';
import { Button, Choice, Paper, Row, T } from '../ui/parts';
import { C, F } from '../ui/theme';
import { ScrapRound } from './CancelPanel';
import { list, plural } from '../ui/words';

const LENGTHS: [Length, string][] = [['front', 'Front nine'], ['back', 'Back nine'], ['full', 'All 18']];
const HOW = [
  'Each hole has a notice, a rule for all of you. Win the hole and you win its points. Ties carry over.',
  'Your slips live in your envelope. Hand in one a hole, to help yourself or annoy a rival.',
  'Lose a hole and you draw a slip. Hold three at most.',
  'With three or four, it is everyone for themselves. Complaints name their target, and nobody gets more than one a hole. The next player on the card means the one after you, and the last goes back to the first.',
  'The app keeps score. You carry out the rules on the course, for fun rather than for your handicap.',
];

export const playerLabel = (i: number) => `Player ${'ABCD'[i]}`;

/** The chairman leans out from behind the first card. Tap him and he tips his hat. */
function Header({ top }: { top: number }) {
  // Narrow phones get a smaller title and chairman, so the two never touch.
  const fit = Math.min(1, useWindowDimensions().width / 360);
  const lift = useRef(new Animated.Value(0)).current, useNativeDriver = Platform.OS !== 'web';
  const tip = () => {
    lift.setValue(0);
    Animated.sequence([
      Animated.timing(lift, { toValue: 0.42, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver }),
      Animated.timing(lift, { toValue: 0, duration: 300, easing: Easing.bounce, useNativeDriver }),
    ]).start();
  };
  return (
    <View style={[styles.header, { height: 180 + top }]}>
      <View accessible accessibilityRole="header" accessibilityLabel="By Order of the Committee" style={{ paddingBottom: 26 }}>
        <T font="sign" size={47 * fit} maxFontSizeMultiplier={1}>BY{'\n'}ORDER</T>
        <T font="semi" size={16} maxFontSizeMultiplier={1.1}>of the Committee</T>
      </View>
      <Pressable accessible={false} onPress={tip} style={styles.chairman}><Chairman height={172 * fit} lift={lift} /></Pressable>
    </View>
  );
}

export function StartScreen({ settings, course, round, onChange, onCourse, onStart, onResume, onTour, onCancelRound, record, judged, onVerdicts }: {
  settings: Settings; course: Course | null; round: Round | null;
  onChange: (s: Partial<Settings>) => void; onCourse: () => void; onStart: () => void; onResume: () => void; onTour: () => void; onCancelRound: () => void;
  /** How these players stand against each other, if they've finished a round together. */ record: (names: string[]) => string | null;
  /** How many cards have had a verdict. */ judged: number; onVerdicts: () => void;
}) {
  const { top } = useSafeAreaInsets();
  const [sure, setSure] = useState(false);
  const [how, setHow] = useState(false);
  const hc = settings.handicaps.slice(0, settings.players).map((h) => parseInt(h, 10) || 0);
  const teeName = course?.tees.some((t) => t.name === settings.teeName) ? settings.teeName : course?.tees[0]?.name;
  const picked = course ? holesFor(course, settings.length).map((i) => holesFrom(course, teeName)[i]!) : [];
  const shots = picked.length ? handicapShots(hc, picked).map((s) => s.reduce((a, b) => a + b, 0)) : [];
  const names = settings.names.slice(0, settings.players).map((n, i) => n.trim() || playerLabel(i));
  const getting = names.flatMap((n, i) => (shots[i] ? [`${n} gets ${plural(shots[i]!, 'shot')}`] : []));
  const standingNow = record(names);
  const short = !course || course.holes.length <= 9;
  const set = (key: 'names' | 'handicaps', i: number, v: string) => onChange({ [key]: settings[key].map((x, j) => (j === i ? v : x)) });

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <Header top={top} />
      <View style={styles.page}>
      {round && round.step !== 'finished' ? (
        <Paper style={{ padding: 18, gap: 12 }}>
          <T size={18}>{list(round.names)} have reached hole {currentHole(round).number}.</T>
          <Button label="Carry on" onPress={onResume} />
          <ScrapRound onScrap={onCancelRound} />
        </Paper>
      ) : null}
      <Paper style={{ paddingHorizontal: 18, paddingBottom: 18, paddingTop: 8 }}>
        <Row style={{ marginTop: 10, alignItems: 'center' }}>
          <T font="semi" style={{ width: 66 }}>Players</T>
          {[2, 3, 4].map((n) => <Choice key={n} label={String(n)} aria={`${n} players`} on={settings.players === n} onPress={() => onChange({ players: n })} />)}
        </Row>
        {names.map((_, i) => (
          <Row key={i} gap={16}>
            <View style={[styles.field, { flex: 1 }]}>
              <T size={15} font="semi">{playerLabel(i)}</T>
              <TextInput accessibilityLabel={`${playerLabel(i)} name`} style={styles.pen} value={settings.names[i]} maxLength={9} maxFontSizeMultiplier={1.1}
                placeholder="Name" placeholderTextColor="#8a94ab" autoCapitalize="words" autoCorrect={false} onChangeText={(v) => set('names', i, v)} />
            </View>
            <View style={[styles.field, { width: 76 }]}>
              <T size={15} font="semi">H'cap</T>
              <TextInput accessibilityLabel={`${playerLabel(i)} handicap`} style={styles.pen} value={settings.handicaps[i]} maxLength={2} maxFontSizeMultiplier={1.1}
                placeholder="0" placeholderTextColor="#8a94ab" keyboardType="number-pad" onChangeText={(v) => set('handicaps', i, v.replace(/[^0-9]/g, ''))} />
            </View>
          </Row>
        ))}
        {!course ? (
          <View style={{ gap: 12, paddingTop: 18 }}>
            <T font="sign" size={23}>Where are you playing?</T>
            <T>Photograph the club's scorecard and the Committee will copy out the pars and indexes. You only do it once for each course.</T>
            <Button label="Add your course" onPress={onCourse} />
          </View>
        ) : (<>
        <Row style={{ marginTop: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <T font="sign" size={23} style={{ flex: 1 }}>{course.name}</T>
          <Button tone="plain" label="Change" onPress={onCourse} style={{ paddingHorizontal: 0 }} />
        </Row>
        {course.tees.length ? (
          <Row style={{ marginTop: 4, flexWrap: 'wrap' }}>
            {course.tees.map((t) => (
              <Choice key={t.name} label={t.name} height={56} background={t.colour} on={teeName === t.name} style={{ minWidth: 80 }}
                sub={teeYards(course, t, settings.length) === null ? undefined : `${teeYards(course, t, settings.length)} yds`} onPress={() => onChange({ teeName: t.name })} />
            ))}
          </Row>
        ) : null}
        {short ? null : (
          <Row style={{ marginTop: 8 }}>
            {LENGTHS.map(([id, label]) => <Choice key={id} label={label} on={settings.length === id} onPress={() => onChange({ length: id })} />)}
          </Row>
        )}
        <Row style={{ marginTop: 8 }}>
          <Choice label="Full pack" on={!settings.quick} onPress={() => onChange({ quick: false })} />
          <Choice label="Quick play" on={settings.quick} onPress={() => onChange({ quick: true })} />
        </Row>
        {settings.quick ? <T size={15} style={{ marginTop: 6 }}>Leaves out the slow cards, such as the ones with two tee shots each.</T> : null}
        {standingNow ? <T font="bold" size={18} style={{ marginTop: 14 }}>{standingNow}</T> : null}
        <T style={{ marginVertical: 14 }}>
          {getting.length ? `${list(getting)}, marked on the card with a dot.` : `No shots given. May the ${settings.players > 2 ? 'best' : 'better'} player win.`}
        </T>
        <Button label={round && round.step !== 'finished' ? (sure ? 'Tap again to abandon that round' : 'Start a new round') : 'Call the meeting to order'}
          onPress={() => (round && round.step !== 'finished' && !sure ? setSure(true) : onStart())} />
        </>)}
      </Paper>
      {judged ? <Button tone="plain" label="Your verdicts on the cards" onPress={onVerdicts} /> : null}
      <Button tone="plain" label={how ? 'Hide the rules' : 'How it works'} onPress={() => setHow(!how)} />
      {how ? <Paper style={{ padding: 18, gap: 12 }}>{HOW.map((h) => <T key={h}>{h}</T>)}<Button label="Ask the Chairman to explain" onPress={onTour} /></Paper> : null}
      </View>
    </ScrollView>
    {/* Keeps the clock readable once the page has scrolled up behind it. */}
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: C.plate }} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 20, gap: 18, marginTop: -12 },
  header: { backgroundColor: C.plate, paddingLeft: 20, justifyContent: 'flex-end', overflow: 'hidden' },
  chairman: { position: 'absolute', right: 4, bottom: -8 },
  field: { borderBottomWidth: 1, borderColor: C.rule, paddingTop: 10 },
  pen: { fontFamily: F.pen, fontSize: 33, color: C.pen, height: 50, padding: 0, includeFontPadding: false },
});
