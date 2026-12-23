import { Besley_800ExtraBold } from '@expo-google-fonts/besley/800ExtraBold';
import { JustMeAgainDownHere_400Regular } from '@expo-google-fonts/just-me-again-down-here/400Regular';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Course } from './src/engine/course';
import { SLOW, strikeFromRound, struckOff, type CardId, type Verdict } from './src/engine/deck';
import { act, startRound, cardsSeen, type Action, type Player, type Round } from './src/engine/game';
import { record, standing, strikeResult } from './src/engine/history';
import { CardScreen } from './src/screens/CardScreen';
import { CourseScreen } from './src/screens/CourseScreen';
import { EnvelopeScreen } from './src/screens/EnvelopeScreen';
import { MinutesScreen } from './src/screens/MinutesScreen';
import { NoticeScreen } from './src/screens/NoticeScreen';
import { Opening } from './src/screens/Opening';
import { emptyDraft } from './src/screens/ScoreEntry';
import { StartScreen, playerLabel } from './src/screens/StartScreen';
import { PAGES, TourScreen } from './src/screens/TourScreen';
import { VerdictsScreen } from './src/screens/VerdictsScreen';
import { load, save, type Saved } from './src/storage';
import { Envelope, Row } from './src/ui/parts';
import { standingText } from './src/ui/result';
import { C } from './src/ui/theme';

type Screen = { at: 'opening' | 'start' | 'courses' | 'verdicts' | 'notice' | 'card' | 'minutes' } | { at: 'tour'; page: number } | { at: 'envelope'; player: Player; open: boolean; back: 'notice' | 'card' };
// The launch screen stays up until there's something to draw, then the opening takes over from it.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const SEAL_AFTER = 20_000;

/** Where a saved round picks up. */
const screenFor = (r: Round): Screen => ({ at: r.step === 'finished' ? 'minutes' : r.step === 'notice' ? 'notice' : 'card' });

export default function App() {
  const [fonts, fontError] = useFonts({ Besley_800ExtraBold, JustMeAgainDownHere_400Regular, LibreFranklin_400Regular, LibreFranklin_600SemiBold, LibreFranklin_700Bold });
  const [data, setData] = useState<Saved | null>(null);
  const [screen, setScreen] = useState<Screen>({ at: 'opening' });
  const [draft, setDraft] = useState(emptyDraft);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    void load().then((d) => {
      setData(d);
      // In the middle of a round, get straight back to it.
      if (d.round && d.round.step !== 'finished') setScreen(screenFor(d.round));
    });
  }, []);
  useEffect(() => { if (data) void save(data); }, [data]);

  const seal = useCallback(() => setScreen((s) => (s.at === 'envelope' && s.open ? { ...s, open: false } : s)), []);
  const open = screen.at === 'envelope' && screen.open;
  const stayAwake = useCallback(() => { clearTimeout(timer.current); if (open) timer.current = setTimeout(seal, SEAL_AFTER); }, [open, seal]);
  useEffect(() => { stayAwake(); return () => clearTimeout(timer.current); }, [stayAwake]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state !== 'active') seal(); });
    return () => sub.remove();
  }, [seal]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // The tour steps back through its own pages.
      if (screen.at === 'start' || screen.at === 'opening' || screen.at === 'tour') return false;
      setScreen({ at: screen.at === 'envelope' ? screen.back : 'start' });
      return true;
    });
    return () => sub.remove();
  }, [screen]);

  const ready = !!data && (fonts || !!fontError);
  useEffect(() => { if (ready) void SplashScreen.hideAsync().catch(() => undefined); }, [ready]);
  if (!data || !ready) return <View style={{ flex: 1, backgroundColor: C.plate }} />;

  const { settings, round } = data;
  const { playedAt } = data;
  const courses: Course[] = [...data.courses].sort((a, b) => (playedAt[b.id] ?? 0) - (playedAt[a.id] ?? 0));
  const course = courses.find((c) => c.id === settings.courseId) ?? courses[0] ?? null;
  const update = (part: Partial<Saved>) => setData((d) => d && { ...d, ...part });
  const setSettings = (part: Partial<Saved['settings']>) => update({ settings: { ...settings, ...part } });
  const go = (action: Action): Round => { const next = act(round!, action); update({ round: next, results: record(data.results, next) }); return next; };
  const judge = (id: CardId, v: Verdict) => update({ verdicts: { ...data.verdicts, [id]: v }, ...(round && v === 'strike' ? { round: strikeFromRound(round, id) } : {}) });
  const standingOf = (names: string[]) => { const s = standing(data.results, names); return s && standingText(s, names); };

  const begin = (again?: Round) => {
    const names = again?.names ?? settings.names.slice(0, settings.players).map((n, i) => n.trim() || playerLabel(i));
    const handicaps = again?.handicaps ?? settings.handicaps.slice(0, settings.players).map((h) => parseInt(h, 10) || 0);
    // A rematch uses the same course if it still exists.
    const where = again ? courses.find((c) => c.id === again.courseId) ?? course : course;
    if (!where) return setScreen({ at: 'courses' });
    const teeName = again?.tee?.name ?? settings.teeName;
    const recent = round ? cardsSeen(round) : data.recent;
    update({ recent, playedAt: { ...playedAt, [where.id]: Date.now() }, round: startRound({ names, handicaps, course: where, length: where.holes.length <= 9 ? 'full' : again?.length ?? settings.length, teeName, seed: Date.now() | 0, recent, id: String(Date.now()), leaveOut: [...struckOff(data.verdicts), ...(settings.quick ? SLOW : [])] }) });
    setDraft(emptyDraft());
    setScreen({ at: 'notice' });
  };

  const cancelHole = () => { go({ type: 'cancelHole' }); setDraft(emptyDraft()); setScreen({ at: 'notice' }); };
  // The cards already seen still go to the bottom of the pile next time.
  const cancelRound = () => { update({ round: null, results: strikeResult(data.results, round), recent: round ? cardsSeen(round) : data.recent }); setDraft(emptyDraft()); setScreen({ at: 'start' }); };
  const cancelling = { onCancelHole: cancelHole, onCancelRound: cancelRound };
  const endTour = (at: 'start' | 'courses') => { update({ toured: true }); setScreen({ at }); };

  const body = () => {
    if (screen.at === 'opening') return <Opening onDone={() => setScreen(data.toured ? { at: 'start' } : { at: 'tour', page: 0 })} />;
    if (screen.at === 'tour') return <TourScreen page={screen.page} onPage={(page) => setScreen({ at: 'tour', page })} hasCourse={!!course} onAddCourse={() => endTour('courses')} onDone={() => endTour('start')} />;
    if (screen.at === 'courses') {
      return (
        <CourseScreen courses={courses} chosen={course?.id ?? ''} playedAt={playedAt} onClose={() => setScreen({ at: 'start' })}
          onChoose={(courseId) => { setSettings({ courseId }); setScreen({ at: 'start' }); }}
          onDelete={(id) => update({ courses: data.courses.filter((c) => c.id !== id) })}
          onSave={(c) => {
            const known = data.courses.some((x) => x.id === c.id);
            update({ courses: known ? data.courses.map((x) => (x.id === c.id ? c : x)) : [...data.courses, c], settings: { ...settings, courseId: c.id } });
            setScreen({ at: 'start' });
          }} />
      );
    }
    if (screen.at === 'verdicts') return <VerdictsScreen verdicts={data.verdicts} onVerdict={judge} onClose={() => setScreen({ at: 'start' })} />;
    if (screen.at === 'start' || !round) {
      return (
        <StartScreen record={standingOf} judged={Object.keys(data.verdicts).length} onVerdicts={() => setScreen({ at: 'verdicts' })} settings={settings} course={course} round={round} onChange={setSettings} onCourse={() => setScreen({ at: 'courses' })}
          onTour={() => setScreen({ at: 'tour', page: 0 })} onCancelRound={cancelRound} onStart={() => begin()} onResume={() => round && setScreen(screenFor(round))} />
      );
    }
    if (screen.at === 'envelope') {
      const { player, back } = screen;
      return (
        <EnvelopeScreen key={player} round={round} player={player} open={screen.open} onOpen={() => setScreen({ ...screen, open: true })} onClose={() => setScreen({ at: back })}
          onPlay={(card, more) => { go({ type: 'play', player, card, ...more }); setScreen({ at: back }); }}
          onDiscard={(card) => { go({ type: 'discard', player, card }); setScreen({ at: back }); }} />
      );
    }
    if (screen.at === 'minutes') return <MinutesScreen standing={standingOf(round.names)} {...cancelling} round={round} onRematch={() => begin(round)} onHome={() => setScreen({ at: 'start' })} onFix={() => setScreen({ at: 'card' })} />;
    if (screen.at === 'notice') {
      return <NoticeScreen {...cancelling} round={round} onChoose={(format) => go({ type: 'choose', format })} onCard={() => { if (round.step === 'notice') go({ type: 'teeOff' }); setScreen({ at: 'card' }); }} />;
    }
    return (
      <CardScreen verdicts={data.verdicts} onVerdict={judge} {...cancelling} round={round} draft={draft} onDraft={setDraft} onNotice={() => setScreen({ at: 'notice' })} onEnvelope={(player) => setScreen({ at: 'envelope', player, open: false, back: 'card' })}
        onSign={(entry) => { go({ type: 'sign', entry }); setDraft(emptyDraft()); }} onCorrect={(hole, entry) => go({ type: 'correct', hole, entry })}
        onNext={() => { const next = round.step === 'finished' ? round : go({ type: 'next' }); setScreen(screenFor(next)); }} />
    );
  };

  const tray = round && round.step !== 'finished' && (screen.at === 'notice' || screen.at === 'card') ? screen.at : null;
  const atStart = screen.at === 'start' || (!round && screen.at !== 'opening' && screen.at !== 'tour' && screen.at !== 'courses' && screen.at !== 'verdicts');
  const page = screen.at === 'tour' ? PAGES[screen.page]! : null;
  return (
    <SafeAreaProvider>
      <StatusBar style={page?.light ? 'light' : 'dark'} />
      {/* The start screen runs its colour up behind the clock, so it handles the top edge itself. */}
      <SafeAreaView edges={atStart ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: page?.background ?? (screen.at === 'opening' ? C.plate : C.wall) }} onTouchStart={stayAwake}>
        <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View style={{ flex: 1 }}>{body()}</View>
          {tray && round ? (
            <Row gap={round.names.length > 2 ? 6 : 12} style={{ paddingHorizontal: round.names.length > 2 ? 10 : 20, paddingTop: 6 }}>
              {round.names.map((name, p) => (
                <Envelope key={p} {...(round.names.length > 2 ? { label: name, count: round.hands[p]!.length } : { label: `${name} ${round.hands[p]!.length}` })} aria={`${name}, ${round.hands[p]!.length} slips. Open envelope`}
                  onPress={() => setScreen({ at: 'envelope', player: p, open: false, back: tray })} />
              ))}
            </Row>
          ) : null}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
