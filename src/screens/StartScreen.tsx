import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { handicapShots, holesFor, holesFrom, teeYards, type Course, type Length } from '../engine/course';
import { currentHole, type Round } from '../engine/game';
import type { Settings } from '../storage';
import { Button, Choice, Paper, Row, Sign, T } from '../ui/parts';
import { C, F } from '../ui/theme';
import { plural } from '../ui/words';

const LENGTHS: [Length, string][] = [['front', 'Front nine'], ['back', 'Back nine'], ['full', 'All 18']];
const HOW = [
  'Each hole has a notice, a rule for both of you. Win the hole and you win its points. Ties carry over.',
  'Your slips live in your envelope. Hand in one a hole, to help yourself or annoy your rival.',
  'Lose a hole and you draw a slip. Hold three at most.',
  'The app keeps score. You carry out the rules on the course, for fun rather than for your handicap.',
];

export function StartScreen({ settings, course, round, onChange, onCourse, onStart, onResume }: {
  settings: Settings; course: Course | null; round: Round | null;
  onChange: (s: Partial<Settings>) => void; onCourse: () => void; onStart: () => void; onResume: () => void;
}) {
  const [sure, setSure] = useState(false);
  const [how, setHow] = useState(false);
  const hc = settings.handicaps.map((h) => parseInt(h, 10) || 0) as [number, number];
  const teeName = course?.tees.some((t) => t.name === settings.teeName) ? settings.teeName : course?.tees[0]?.name;
  const picked = course ? holesFor(course, settings.length).map((i) => holesFrom(course, teeName)[i]!) : [];
  const shots = picked.length ? handicapShots(hc, picked).map((s) => s.reduce((a, b) => a + b, 0)) : [0, 0];
  const names = settings.names.map((n, i) => n.trim() || `Player ${i ? 'B' : 'A'}`);
  const short = !course || course.holes.length <= 9;
  const set = (key: 'names' | 'handicaps', i: 0 | 1, v: string) => {
    const pair = [...settings[key]] as [string, string];
    pair[i] = v;
    onChange({ [key]: pair });
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Sign><T accessibilityRole="header" font="sign" size={48} color={C.white} numberOfLines={1} adjustsFontSizeToFit>BY ORDER</T><T size={18} color={C.white}>of the Committee</T></Sign>
      {round && round.step !== 'finished' ? (
        <Paper style={{ padding: 18, gap: 12 }}>
          <T size={18}>{round.names[0]} and {round.names[1]} have reached hole {currentHole(round).number}.</T>
          <Button label="Carry on" onPress={onResume} />
        </Paper>
      ) : null}
      <Paper style={{ paddingHorizontal: 18, paddingBottom: 18, paddingTop: 8 }}>
        {([0, 1] as const).map((i) => (
          <Row key={i} gap={16}>
            <View style={[styles.field, { flex: 1 }]}>
              <T size={15} font="semi">Player {i ? 'B' : 'A'}</T>
              <TextInput accessibilityLabel={`Player ${i ? 'B' : 'A'} name`} style={styles.pen} value={settings.names[i]} maxLength={9} maxFontSizeMultiplier={1.1}
                placeholder="Name" placeholderTextColor="#8a94ab" autoCapitalize="words" autoCorrect={false} onChangeText={(v) => set('names', i, v)} />
            </View>
            <View style={[styles.field, { width: 76 }]}>
              <T size={15} font="semi">H'cap</T>
              <TextInput accessibilityLabel={`Player ${i ? 'B' : 'A'} handicap`} style={styles.pen} value={settings.handicaps[i]} maxLength={2} maxFontSizeMultiplier={1.1}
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
        <T style={{ marginVertical: 14 }}>
          {shots[0] || shots[1] ? `${names[shots[0] ? 0 : 1]} gets ${plural(shots[0] || shots[1]!, 'shot')}, marked on the card with a dot.` : 'No shots given. May the better player win.'}
        </T>
        <Button label={round && round.step !== 'finished' ? (sure ? 'Tap again to abandon that round' : 'Start a new round') : 'Call the meeting to order'}
          onPress={() => (round && round.step !== 'finished' && !sure ? setSure(true) : onStart())} />
        </>)}
      </Paper>
      <Button tone="plain" label={how ? 'Hide the rules' : 'How it works'} onPress={() => setHow(!how)} />
      {how ? <Paper style={{ padding: 18, gap: 12 }}>{HOW.map((h) => <T key={h}>{h}</T>)}</Paper> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 18, flexGrow: 1 },
  field: { borderBottomWidth: 1, borderColor: C.rule, paddingTop: 10 },
  pen: { fontFamily: F.pen, fontSize: 36, color: C.pen, height: 50, padding: 0, includeFontPadding: false },
});
