import { Fragment, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { courseProblems, type Course, type Hole, type Tee } from '../engine/course';
import type { Scan } from '../engine/scan';
import { canScan, scanCard } from '../photo';
import { Button, Choice, Paper, Row, T } from '../ui/parts';
import { C, F } from '../ui/theme';

/** One set of pars and indexes. doubtful: holes whose par needs confirming. */
interface HoleSet { pars: number[]; indexes: string[]; doubtful: number[]; }
interface DraftTee extends Tee { keep: boolean; set: number; nines: [number, number] | null; }
/** typed: filled in by hand from the start, so every hole is open. Otherwise it's laid out like the card, to be checked. */
interface Draft { id: string; name: string; typed: boolean; sets: HoleSet[]; tees: DraftTee[]; }

const blank = (): Draft => ({ id: `course-${Date.now()}`, name: '', typed: true, sets: [{ pars: Array(18).fill(4), indexes: Array(18).fill(''), doubtful: [] }], tees: [] });
const fromScan = (s: Scan): Draft => ({
  ...blank(), typed: false, tees: s.tees.map((t) => ({ ...t, keep: true })),
  sets: s.sets.map((set) => ({ pars: set.map((h) => h.par), indexes: set.map((h) => (h.index === null ? '' : String(h.index))), doubtful: set.flatMap((h, i) => (h.parRead ? [] : [i])) })),
});
const fromCourse = (c: Course): Draft => {
  const lists = [c.holes, ...c.tees.flatMap((t) => (t.holes ? [t.holes] : []))];
  return {
    id: c.id, name: c.name, typed: false, sets: lists.map((l) => ({ pars: l.map((h) => h.par), indexes: l.map((h) => String(h.index)), doubtful: [] })),
    tees: c.tees.map((t) => ({ ...t, keep: true, nines: null, set: t.holes ? lists.indexOf(t.holes) : 0 })),
  };
};
const holesOf = (s: HoleSet): Hole[] => s.pars.map((par, i) => ({ number: i + 1, par, index: parseInt(s.indexes[i]!, 10) || 0 }));
/** Holes with an index that's missing, impossible or used twice. */
const badIndexes = (s: HoleSet) => holesOf(s).flatMap((h, i, all) => (h.index < 1 || h.index > 18 || all.some((x, j) => j !== i && x.index === h.index) ? [i] : []));
const list = (words: (string | number)[]) => (words.length < 2 ? String(words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);
const add = (v: (number | null)[]) => v.reduce<number>((a, y) => a + (y ?? 0), 0);
const played = (at?: number) => (at ? `Last played ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Not played yet');

export function CourseScreen({ courses, chosen, playedAt, onChoose, onSave, onDelete, onClose }: {
  courses: Course[]; chosen: string; playedAt: Record<string, number>; onChoose: (id: string) => void; onSave: (c: Course) => void; onDelete: (id: string) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reading, setReading] = useState(false);
  const [trouble, setTrouble] = useState('');
  const [doomed, setDoomed] = useState<string | null>(null);

  const photograph = async (from: 'camera' | 'library') => {
    setTrouble('');
    setReading(true);
    const result = await scanCard(from).catch(() => ({ kind: 'unreadable' }) as const);
    setReading(false);
    if (result.kind === 'read') setDraft(fromScan(result.scan));
    if (result.kind === 'denied') setTrouble("The camera isn't allowed. Turn it on for By Order in your phone's settings, or choose a photo instead.");
    if (result.kind === 'unreadable') setTrouble("The Committee can't make that out. Lay the card flat in good light, fill the picture with it, and try again.");
  };
  if (draft) return <CheckCard draft={draft} setDraft={setDraft} onSave={onSave} onBack={() => setDraft(null)} />;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <T accessibilityRole="header" font="sign" size={30}>{courses.length ? 'Your courses' : 'Add your course'}</T>
      {courses.map((c) => (
        <Paper key={c.id} style={{ padding: 16, gap: 10 }}>
          <T font="sign" size={22}>{c.name}</T>
          <T>{c.holes.length} holes, par {c.holes.reduce((a, h) => a + h.par, 0)}. {played(playedAt[c.id])}.</T>
          <Button label={c.id === chosen ? 'Playing here' : 'Play here'} onPress={() => onChoose(c.id)} />
          <Row style={{ justifyContent: 'space-around' }}>
              <Button tone="plain" label="Edit" onPress={() => setDraft(fromCourse(c))} />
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
      <Button tone={canScan ? 'plain' : 'solid'} label={courses.length ? 'Type in another course' : 'Type it in instead'} onPress={() => setDraft(blank())} />
      <Button tone="plain" label="Back" onPress={onClose} />
    </ScrollView>
  );
}

function CheckCard({ draft, setDraft, onSave, onBack }: { draft: Draft; setDraft: (d: Draft) => void; onSave: (c: Course) => void; onBack: () => void }) {
  const [teeName, setTeeName] = useState(draft.tees[0]?.name ?? '');
  const [open, setOpen] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const kept = draft.tees.filter((t) => t.keep);
  const tee = draft.tees.find((t) => t.name === teeName);
  const setNo = tee?.set ?? 0, set = draft.sets[setNo]!;
  const used = kept.length ? [...new Set(kept.map((t) => t.set))] : draft.tees.length ? [] : [0];
  const main = used[0] ?? 0;
  const sharers = (n: number) => kept.filter((t) => t.set === n).map((t) => t.name);

  const lookAt = (n: number) => [...new Set([...badIndexes(draft.sets[n]!), ...draft.sets[n]!.doubtful])].sort((a, b) => a - b);
  const toCheck = used.map((n) => ({ n, holes: lookAt(n) })).filter((x) => x.holes.length);
  const flagged = lookAt(setNo);
  const noName = !draft.name.trim();
  const problems = [
    ...(noName ? ['Give the course a name.'] : []),
    ...(draft.tees.length && !kept.length ? ['Keep at least one tee.'] : []),
    ...used.flatMap((n) => courseProblems(draft.name || 'x', holesOf(draft.sets[n]!)).map((p) => (used.length > 1 ? `${list(sharers(n))}: ${p}` : p))),
  ];

  const change = (part: Partial<HoleSet>) => setDraft({ ...draft, sets: draft.sets.map((s, n) => (n === setNo ? { ...s, ...part } : s)) });
  const setPar = (i: number, p: number) => change({ pars: set.pars.map((x, j) => (j === i ? p : x)), doubtful: set.doubtful.filter((j) => j !== i) });
  const setIndex = (i: number, v: string) => change({ indexes: set.indexes.map((x, j) => (j === i ? v.replace(/[^0-9]/g, '') : x)) });
  const setTee = (part: Partial<DraftTee>) => setDraft({ ...draft, tees: draft.tees.map((t) => (t.name === teeName ? { ...t, ...part } : t)) });
  const resize = (n: number) => change({ pars: Array.from({ length: n }, (_, i) => set.pars[i] ?? 4), indexes: Array.from({ length: n }, (_, i) => set.indexes[i] ?? '') });
  const finish = () => {
    if (problems.length) return setTried(true);
    onSave({
      id: draft.id, name: draft.name.trim(), holes: holesOf(draft.sets[main]!),
      tees: kept.map((t) => ({ name: t.name, colour: t.colour, yards: t.yards, ...(t.set === main ? {} : { holes: holesOf(draft.sets[t.set]!) }) })),
    });
  };

  const parButtons = (i: number) => [3, 4, 5].map((p) => {
    const on = set.pars[i] === p, unsure = on && set.doubtful.includes(i);
    return <Choice key={p} label={String(p)} aria={`Hole ${i + 1}, par ${p}`} on={on} ring={C.pen} background={!on ? C.white : unsure ? C.plate : C.pen} ink={on && !unsure ? C.white : C.ink} height={46} onPress={() => setPar(i, p)} />;
  });
  const indexBox = (i: number) => (
    <TextInput accessibilityLabel={`Hole ${i + 1} index`} style={styles.index} keyboardType="number-pad" maxLength={2} value={set.indexes[i]} onChangeText={(v) => setIndex(i, v)} />
  );

  const subtotal = (label: string, from: number, to: number) => (
    <Row key={label} style={[styles.line, styles.total]}>
      <T font="bold" size={16} style={styles.hole}>{label}</T>
      {tee ? <T font="bold" size={16} style={styles.cell}>{tee.yards.slice(from, to).includes(null) ? '–' : add(tee.yards.slice(from, to))}</T> : null}
      <T font="bold" size={16} style={styles.cell}>{add(set.pars.slice(from, to))}</T><View style={styles.cell} />
    </Row>
  );
  const nines = tee?.nines?.flatMap((printed, n) => {
    const nine = tee.yards.slice(n * 9, n * 9 + 9);
    return nine.includes(null) || add(nine) === printed ? [] : [`The card gives ${printed} yards for the ${n ? 'back' : 'front'} nine, but these add up to ${add(nine)}, so one was misread.`];
  }) ?? [];

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <T accessibilityRole="header" font="sign" size={30}>{draft.typed ? "Copy it from the club's card" : 'Does this match your card?'}</T>
      <Paper style={{ padding: 18 }}>
        <T font="sign" size={20}>Course name</T>
        <TextInput accessibilityLabel="Course name" style={[styles.name, noName ? styles.todo : null]} value={draft.name} maxLength={24} placeholder="Write it here" placeholderTextColor="#6b6242" onChangeText={(name) => setDraft({ ...draft, name })} />
        {draft.typed ? (<>
          <Row style={{ marginVertical: 14 }}>{[9, 18].map((n) => <Choice key={n} label={`${n} holes`} on={set.pars.length === n} onPress={() => resize(n)} />)}</Row>
          <Row style={styles.head}><T font="bold" size={15} style={{ width: 40 }}>Hole</T><T font="bold" size={15} style={{ flex: 1 }}>Par</T><T font="bold" size={15} color={C.red} style={{ width: 64, textAlign: 'center' }}>Index</T></Row>
          {set.pars.map((_, i) => (
            <Row key={i} style={styles.row}><T font="sign" size={20} style={{ width: 40 }}>{i + 1}</T><Row gap={6} style={{ flex: 1 }}>{parButtons(i)}</Row>{indexBox(i)}</Row>
          ))}
        </>) : (<>
          <View accessibilityLiveRegion="polite" style={{ marginTop: 18, gap: 4 }}>
            <T font="sign" size={20}>{toCheck.length ? 'Fix the yellow boxes' : 'Holes'}</T>
            {toCheck.length ? toCheck.map(({ n, holes }) => (
              <T key={n}>{`Hole${holes.length > 1 ? 's' : ''} ${list(holes.map((i) => i + 1))}${used.length > 1 ? ` on ${list(sharers(n))}` : ''}.`} Tap a hole to correct it.</T>
            )) : <T>Every hole was filled in. Compare it with your card, and tap a hole to correct it.</T>}
          </View>
          {draft.tees.length ? (
            <Row style={{ marginTop: 14 }} gap={6}>
              {draft.tees.map((t) => <Choice key={t.name} label={t.name} aria={`${t.name} tees${t.keep ? '' : ', left out'}`} size={15} on={t.name === teeName} background={t.keep ? t.colour : C.white} height={46} style={t.keep ? null : { opacity: 0.6 }} onPress={() => { setTeeName(t.name); setOpen(null); }} />)}
            </Row>
          ) : null}
          <Row style={[styles.head, { marginTop: 14 }]}>
            <T font="bold" size={15} style={styles.hole}>Hole</T>{tee ? <T font="bold" size={15} style={styles.cell}>Yards</T> : null}<T font="bold" size={15} style={styles.cell}>Par</T><T font="bold" size={15} color={C.red} style={styles.cell}>Index</T>
          </Row>
          {set.pars.map((par, i) => (
            <Fragment key={i}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => setOpen(open === i ? null : i)}
                accessibilityLabel={`Hole ${i + 1}, ${tee?.yards[i] ? `${tee.yards[i]} yards, ` : ''}par ${par}, index ${set.indexes[i] || 'missing'}${flagged.includes(i) ? ', needs checking' : ''}. Correct it`}
                style={({ pressed }) => [styles.line, { flexDirection: 'row', gap: 8 }, (pressed || open === i) && { backgroundColor: C.wall }]}>
                <T font="sign" size={18} style={styles.hole}>{i + 1}</T>
                {tee ? <T style={styles.cell}>{tee.yards[i] ?? '–'}</T> : null}
                <View style={[styles.cell, styles.box, set.doubtful.includes(i) && styles.flag]}><T style={{ textAlign: 'center' }}>{par}</T></View>
                <View style={[styles.cell, styles.box, badIndexes(set).includes(i) && styles.flag]}><T color={C.red} style={{ textAlign: 'center' }}>{set.indexes[i] || '?'}</T></View>
              </Pressable>
              {open === i ? (
                <View style={styles.editor}>
                  <Row style={{ alignItems: 'center' }}><T font="semi" style={{ width: 52 }}>Par</T>{parButtons(i)}</Row>
                  <Row style={{ alignItems: 'center' }}>
                    <T font="semi" color={C.red} style={{ width: 52 }}>Index</T>{indexBox(i)}
                    {tee ? (<><T font="semi" style={{ marginLeft: 10 }}>Yards</T>
                      <TextInput accessibilityLabel={`Hole ${i + 1} yards`} style={[styles.index, { flex: 1, color: C.ink }]} keyboardType="number-pad" maxLength={3} value={tee.yards[i] ? String(tee.yards[i]) : ''}
                        onChangeText={(v) => setTee({ yards: tee.yards.map((y, j) => (j === i ? parseInt(v.replace(/[^0-9]/g, ''), 10) || null : y)) })} /></>) : null}
                  </Row>
                  <Button label={`Done with hole ${i + 1}`} style={{ minHeight: 48 }} onPress={() => { if (set.doubtful.includes(i)) change({ doubtful: set.doubtful.filter((j) => j !== i) }); setOpen(null); }} />
                </View>
              ) : null}
              {set.pars.length === 18 && i === 8 ? subtotal('Out', 0, 9) : null}
              {set.pars.length === 18 && i === 17 ? subtotal('In', 9, 18) : null}
            </Fragment>
          ))}
          {subtotal('Total', 0, set.pars.length)}
          {nines.length ? <T style={{ marginTop: 12 }}>{nines.join(' ')} It won't affect the game, so you can leave it.</T> : null}
          {tee && draft.tees.length > 1 ? <Button tone="plain" label={tee.keep ? `Leave out the ${tee.name.toLowerCase()} tees` : `Put the ${tee.name.toLowerCase()} tees back`} onPress={() => setTee({ keep: !tee.keep })} style={{ marginTop: 8 }} /> : null}
        </>)}
        {tried && problems.length ? <View accessibilityLiveRegion="polite" style={{ marginTop: 14 }}>{problems.map((p) => <T key={p} color={C.red} font="semi">{p}</T>)}</View> : null}
        <Button label="Save this course" style={{ marginTop: 16 }} onPress={finish} />
      </Paper>
      <Button tone="plain" label="Back to courses" onPress={onBack} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  name: { fontFamily: F.pen, fontSize: 33, color: C.pen, height: 50, padding: 0, borderBottomWidth: 1, borderColor: C.rule },
  todo: { backgroundColor: C.live, borderBottomWidth: 2, borderColor: C.plate, paddingHorizontal: 10 },
  line: { alignItems: 'center', minHeight: 44, borderBottomWidth: 1, borderColor: C.line },
  total: { backgroundColor: C.wall },
  hole: { width: 48, paddingLeft: 6 },
  cell: { flex: 1, textAlign: 'center' },
  box: { justifyContent: 'center', minHeight: 32, borderRadius: 6 },
  flag: { backgroundColor: C.live, borderWidth: 2, borderColor: C.plate },
  editor: { backgroundColor: C.wall, padding: 12, gap: 10 },
  head: { paddingBottom: 6, borderBottomWidth: 2, borderColor: C.ink },
  row: { alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line },
  index: { width: 64, height: 46, borderWidth: 2, borderColor: C.line, borderRadius: 6, textAlign: 'center', fontFamily: F.sign, fontSize: 18, color: C.red, padding: 0 },
});
