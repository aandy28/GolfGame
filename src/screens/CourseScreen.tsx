import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { courseProblems, teeYards, type Course, type Tee } from '../engine/course';
import type { Scan } from '../engine/scan';
import { canScan, scanCard } from '../photo';
import { Button, Choice, Paper, Row, T } from '../ui/parts';
import { C, F } from '../ui/theme';

/** doubtful: holes whose par was worked out from the yardage and hasn't been confirmed yet. */
interface Draft { id: string; name: string; pars: number[]; indexes: string[]; doubtful: number[]; scanned?: boolean; tees: (Tee & { keep: boolean })[]; }
const blank = (): Draft => ({ id: `course-${Date.now()}`, name: '', pars: Array(18).fill(4), indexes: Array(18).fill(''), doubtful: [], tees: [] });
const fromScan = (s: Scan): Draft => ({
  ...blank(), scanned: true, tees: s.tees.map((t) => ({ ...t, keep: true })), pars: s.holes.map((h) => h.par), indexes: s.holes.map((h) => (h.index === null ? '' : String(h.index))),
  doubtful: s.holes.flatMap((h, i) => (h.parRead ? [] : [i])),
});
const played = (at?: number) => (at ? `Last played ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Not played yet');

export function CourseScreen({ courses, chosen, playedAt, onChoose, onSave, onDelete, onClose }: {
  courses: Course[]; chosen: string; playedAt: Record<string, number>; onChoose: (id: string) => void; onSave: (c: Course) => void; onDelete: (id: string) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tried, setTried] = useState(false);
  const [reading, setReading] = useState(false);
  const [trouble, setTrouble] = useState('');
  const [doomed, setDoomed] = useState<string | null>(null);

  const photograph = async (from: 'camera' | 'library') => {
    setTrouble('');
    setReading(true);
    const result = await scanCard(from).catch(() => ({ kind: 'unreadable' }) as const);
    setReading(false);
    if (result.kind === 'read') { setTried(false); setDraft(fromScan(result.scan)); }
    if (result.kind === 'denied') setTrouble("The camera isn't allowed. Turn it on for By Order in your phone's settings, or choose a photo instead.");
    if (result.kind === 'unreadable') setTrouble("The Committee can't make that out. Lay the card flat in good light, fill the picture with it, and try again.");
  };
  if (draft) {
    const holes = draft.pars.map((par, i) => ({ number: i + 1, par, index: parseInt(draft.indexes[i]!, 10) || 0 }));
    const problems = courseProblems(draft.name, holes);
    const resize = (n: number) => setDraft({ ...draft, pars: Array.from({ length: n }, (_, i) => draft.pars[i] ?? 4), indexes: Array.from({ length: n }, (_, i) => draft.indexes[i] ?? ''), doubtful: draft.doubtful.filter((i) => i < n) });
    return (
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <T accessibilityRole="header" font="sign" size={30}>{draft.scanned ? 'Check it against the card' : "Copy it from the club's card"}</T>
        {draft.scanned ? <T>Fill in any empty index. Pars in yellow were worked out from the yardage, so tap the right one to confirm it.</T> : null}
        <Paper style={{ padding: 18 }}>
          <T size={15} font="semi">Course name</T>
          <TextInput accessibilityLabel="Course name" style={styles.name} value={draft.name} maxLength={24} onChangeText={(name) => setDraft({ ...draft, name })} />
          <Row style={{ marginVertical: 14 }}>{[9, 18].map((n) => <Choice key={n} label={`${n} holes`} on={draft.pars.length === n} onPress={() => resize(n)} />)}</Row>
          {draft.tees.length && draft.tees[0]!.yards.length === draft.pars.length ? (
            <View style={{ marginBottom: 14, gap: 8 }}>
              <T size={15} font="semi">Tees found. Tap to leave one out.</T>
              <Row style={{ flexWrap: 'wrap' }}>
                {draft.tees.map((t) => {
                  const total = teeYards({ id: '', name: '', holes, tees: [] }, t, 'full');
                  return <Choice key={t.name} label={t.name} sub={!t.keep ? 'Left out' : total === null ? 'Some missing' : `${total} yds`} on={t.keep} background={t.keep ? t.colour : C.white} height={56} style={{ minWidth: 96 }}
                    onPress={() => setDraft({ ...draft, tees: draft.tees.map((x) => (x.name === t.name ? { ...x, keep: !x.keep } : x)) })} />;
                })}
              </Row>
              <T size={15}>Leave out a tee whose par or index is different, such as red on many cards.</T>
            </View>
          ) : null}
          <Row style={styles.head}><T font="bold" size={15} style={{ width: 40 }}>Hole</T><T font="bold" size={15} style={{ flex: 1 }}>Par</T><T font="bold" size={15} color={C.red} style={{ width: 64, textAlign: 'center' }}>Index</T></Row>
          {draft.pars.map((par, i) => (
            <Row key={i} style={styles.row}>
              <T font="sign" size={20} style={{ width: 40 }}>{i + 1}</T>
              <Row gap={6} style={{ flex: 1 }}>{[3, 4, 5].map((p) => (
                <Choice key={p} label={String(p)} aria={`Hole ${i + 1}, par ${p}`} on={par === p} ring={C.pen}
                  background={par !== p ? C.white : draft.doubtful.includes(i) ? C.plate : C.pen} ink={par === p && !draft.doubtful.includes(i) ? C.white : C.ink} height={46}
                  onPress={() => setDraft({ ...draft, pars: draft.pars.map((x, j) => (j === i ? p : x)), doubtful: draft.doubtful.filter((j) => j !== i) })} />
              ))}</Row>
              <TextInput accessibilityLabel={`Hole ${i + 1} index`} style={[styles.index, draft.scanned && !draft.indexes[i] ? { backgroundColor: C.live, borderColor: C.plate } : null]} keyboardType="number-pad" maxLength={2} value={draft.indexes[i]}
                onChangeText={(v) => setDraft({ ...draft, indexes: draft.indexes.map((x, j) => (j === i ? v.replace(/[^0-9]/g, '') : x)) })} />
            </Row>
          ))}
          {tried && problems.length ? <View accessibilityLiveRegion="polite" style={{ marginTop: 14 }}>{problems.map((p) => <T key={p} color={C.red} font="semi">{p}</T>)}</View> : null}
          <Button label="Save this course" style={{ marginTop: 16 }} onPress={() => {
            if (problems.length) return setTried(true);
            onSave({ id: draft.id, name: draft.name.trim(), holes, tees: draft.tees.filter((t) => t.keep && t.yards.length === holes.length).map(({ keep: _keep, ...t }) => t) });
          }} />
        </Paper>
        <Button tone="plain" label="Back to courses" onPress={() => setDraft(null)} />
      </ScrollView>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <T accessibilityRole="header" font="sign" size={30}>{courses.length ? 'Your courses' : 'Add your course'}</T>
      {courses.map((c) => (
        <Paper key={c.id} style={{ padding: 16, gap: 10 }}>
          <T font="sign" size={22}>{c.name}</T>
          <T>{c.holes.length} holes, par {c.holes.reduce((a, h) => a + h.par, 0)}. {played(playedAt[c.id])}.</T>
          <Button label={c.id === chosen ? 'Playing here' : 'Play here'} onPress={() => onChoose(c.id)} />
          <Row style={{ justifyContent: 'space-around' }}>
              <Button tone="plain" label="Edit" onPress={() => { setTried(false); setDraft({ id: c.id, name: c.name, pars: c.holes.map((h) => h.par), indexes: c.holes.map((h) => String(h.index)), doubtful: [], tees: c.tees.map((t) => ({ ...t, keep: true })) }); }} />
              <Button tone="plain" label={doomed === c.id ? 'Tap again to delete' : 'Delete'} onPress={() => (doomed === c.id ? onDelete(c.id) : setDoomed(c.id))} />
          </Row>
        </Paper>
      ))}
      {canScan ? (
        <Paper style={{ padding: 16, gap: 10 }}>
          <T font="sign" size={22}>From the club's scorecard</T>
          <T>Lay the card flat and fill the picture with it. The photo is read on your phone, not sent anywhere.</T>
          {reading ? (
            <Row style={{ alignItems: 'center', minHeight: 56 }}><ActivityIndicator color={C.ink} /><T accessibilityLiveRegion="polite">The Committee is reading. Please wait.</T></Row>
          ) : (
            <>
              <Button label="Photograph a scorecard" onPress={() => void photograph('camera')} />
              <Button tone="plain" label="Choose a photo" onPress={() => void photograph('library')} />
            </>
          )}
          {trouble ? <T accessibilityLiveRegion="polite" font="semi" color={C.red}>{trouble}</T> : null}
        </Paper>
      ) : null}
      <Button tone={canScan ? 'plain' : 'solid'} label={courses.length ? 'Type in another course' : 'Type it in instead'} onPress={() => { setTried(false); setDraft(blank()); }} />
      <Button tone="plain" label="Back" onPress={onClose} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  name: { fontFamily: F.pen, fontSize: 34, color: C.pen, height: 50, padding: 0, borderBottomWidth: 1, borderColor: C.rule },
  head: { paddingBottom: 6, borderBottomWidth: 2, borderColor: C.ink },
  row: { alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line },
  index: { width: 64, height: 46, borderWidth: 2, borderColor: C.line, borderRadius: 6, textAlign: 'center', fontFamily: F.sign, fontSize: 20, color: C.red, padding: 0 },
});
