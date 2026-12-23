import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler, Easing, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Chairman } from '../ui/Chairman';
import { Row, T } from '../ui/parts';
import { C } from '../ui/theme';

const useNativeDriver = Platform.OS !== 'web';

/** Everything in the drawings is laid out on a 320 by 330 board, then scaled to fit the phone. */
const BOARD = { w: 320, h: 330 };
interface Page { title: string; text: string; background: string; light: boolean; art: (lift: Animated.Value) => ReactNode; }

export const PAGES: Page[] = [
  {
    title: "I'm the Chairman.", background: C.plate, light: false,
    text: "I've been watching you play golf. From now on you'll play it my way. This won't take long.",
    art: (lift) => <View style={{ alignItems: 'center', paddingTop: 34 }}><Chairman height={286} lift={lift} /></View>,
  },
  {
    title: 'Every hole has a notice.', background: C.wall, light: false,
    text: "It's a rule for all of you. Win the hole and you win its points. Tie, and they carry over to the next.",
    art: (lift) => (<>
      <View style={styles.peek}><Chairman height={214} lift={lift} /></View>
      <View style={styles.sign}><View style={styles.signInner}>
        <T size={15} color={C.white}>Notice to players</T>
        <T font="sign" size={40} color={C.white} maxFontSizeMultiplier={1} style={{ textAlign: 'center' }}>STRICT SILENCE</T>
        <T size={15} font="semi" color={C.white} maxFontSizeMultiplier={1} style={{ textAlign: 'center' }}>After the first tee shot, the first to speak adds one shot.</T>
      </View></View>
    </>),
  },
  {
    title: 'You each hold secret slips.', background: C.pen, light: true,
    text: 'Blue ones help you. Pink ones annoy a rival. Hand in one a hole. Lose the hole and you draw another.',
    art: (lift) => (<>
      <View style={[styles.slip, { backgroundColor: C.permit, left: 0, transform: [{ rotate: '-12deg' }] }]}><T size={14} color={C.slipInk}>Permit</T><T font="sign" size={20} color={C.slipInk} maxFontSizeMultiplier={1}>Do-Over</T></View>
      <View style={[styles.slip, { backgroundColor: C.complaint, right: 0, alignItems: 'flex-end', transform: [{ rotate: '12deg' }] }]}><T size={14} color={C.slipInk}>Complaint</T><T font="sign" size={22} color={C.slipInk} maxFontSizeMultiplier={1} style={{ textAlign: 'right', width: 70 }}>Club Thief</T></View>
      <View style={[styles.peek, { top: 40 }]}><Chairman height={168} lift={lift} /></View>
      <Svg width={300} height={156} viewBox="0 0 300 156" style={{ position: 'absolute', left: 10, top: 174 }}>
        <Path d="M0 0L150 74L300 0V156H0Z" fill={C.kraft} stroke={C.kraftLine} strokeWidth={1.5} /><Circle cx={150} cy={72} r={20} fill={C.red} />
      </Svg>
      <T font="pen" size={38} color={C.kraftInk} maxFontSizeMultiplier={1} style={{ position: 'absolute', top: 270, left: 0, right: 0, textAlign: 'center' }}>Your eyes only</T>
    </>),
  },
  {
    title: 'Telegrams just turn up.', background: C.red, light: true,
    text: "They change the hole for everyone, without warning. Even I don't know when one's coming.",
    art: (lift) => (<>
      <View style={[styles.peek, { top: 30 }]}><Chairman height={206} startled lift={lift} /></View>
      <View style={styles.wire}>
        <T size={15} font="bold" color={C.slipInk}>Urgent telegram</T>
        {['SWAP BALLS AFTER', 'THE TEE SHOTS STOP'].map((l, i) => <T key={l} font="bold" size={16} color={C.slipInk} maxFontSizeMultiplier={1} style={[styles.tape, { marginLeft: i * 7 }]}>{l}</T>)}
      </View>
    </>),
  },
  {
    title: 'Now show me a scorecard.', background: C.permit, light: false,
    text: "Photograph your club's card, or pick a photo you already have. I'll copy it out and keep the score. None of this counts towards your handicap.",
    art: (lift) => (<>
      <View style={styles.peek}><Chairman height={224} lift={lift} /></View>
      <View style={styles.card}>
        <View style={styles.cardRow}>{['Hole', 'Par', 'Index', 'Sam', 'Alex'].map((h, i) => <T key={h} size={13} font="bold" color={i === 2 ? C.red : C.ink} maxFontSizeMultiplier={1} style={styles.cell}>{h}</T>)}</View>
        {[[1, 4, 7, 5, 4], [2, 4, 13, 4, 6], [3, 3, 17, 3, 3]].map((r) => (
          <View key={r[0]} style={styles.cardRow}>{r.map((v, i) => i > 2
            ? <T key={i} font="pen" size={26} color={C.pen} maxFontSizeMultiplier={1} style={[styles.cell, { lineHeight: 30 }]}>{v}</T>
            : <T key={i} size={15} color={i === 2 ? C.red : C.ink} maxFontSizeMultiplier={1} style={[styles.cell, { lineHeight: 30 }]}>{v}</T>)}</View>
        ))}
      </View>
    </>),
  },
];

/** The chairman explains the game. Shown the first time the app is opened, and from How it works. */
export function TourScreen({ page, onPage, hasCourse, onAddCourse, onDone }: { page: number; onPage: (n: number) => void; hasCourse: boolean; onAddCourse: () => void; onDone: () => void }) {
  const { height, width } = useWindowDimensions();
  const p = PAGES[page]!, last = page === PAGES.length - 1, ink = p.light ? C.white : C.ink;
  const enter = useRef(new Animated.Value(0)).current, lift = useRef(new Animated.Value(0)).current, from = useRef(0);
  const scale = Math.min(1.15, Math.max(0.62, (height - 420) / BOARD.h), (width - 32) / BOARD.w);

  useEffect(() => {
    enter.setValue(0); lift.setValue(0);
    const startled = page === 3;
    const run = Animated.parallel([
      Animated.spring(enter, { toValue: 1, friction: 7, tension: 60, useNativeDriver }),
      Animated.sequence([
        Animated.delay(startled ? 250 : 500),
        Animated.timing(lift, { toValue: startled ? -1 : 0.7, duration: startled ? 130 : 220, easing: Easing.out(Easing.quad), useNativeDriver }),
        Animated.delay(startled ? 500 : 60),
        Animated.timing(lift, { toValue: startled ? -0.55 : 0, duration: 320, easing: startled ? Easing.out(Easing.quad) : Easing.bounce, useNativeDriver }),
      ]),
    ]);
    run.start();
    return () => run.stop();
  }, [page, enter, lift]);

  const back = () => { if (page > 0) onPage(page - 1); else onDone(); };
  const latest = useRef(back);
  latest.current = back;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { latest.current(); return true; });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: p.background }}
      onTouchStart={(e) => { from.current = e.nativeEvent.pageX; }}
      onTouchEnd={(e) => {
        const moved = e.nativeEvent.pageX - from.current;
        if (moved < -60 && !last) onPage(page + 1); else if (moved > 60 && page > 0) onPage(page - 1);
      }}>
      <Row style={styles.top}>
        <View accessible accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`} style={{ flexDirection: 'row', gap: 7 }}>
          {PAGES.map((x, i) => <View key={x.title} style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: ink, backgroundColor: i === page ? ink : 'transparent' }} />)}
        </View>
        <Pressable accessibilityRole="button" onPress={onDone} style={styles.link}><T font="bold" color={ink} style={{ textDecorationLine: 'underline' }}>{last ? 'Not now' : 'Skip'}</T></Pressable>
      </Row>
      <ScrollView key={page} contentContainerStyle={styles.page}>
        <View style={{ flexGrow: 1, justifyContent: 'center' }}>
        <Animated.View accessible={false} importantForAccessibility="no-hide-descendants"
          style={{ width: BOARD.w * scale, height: BOARD.h * scale, alignSelf: 'center', transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }] }}>
          <View style={{ width: BOARD.w, height: BOARD.h, transformOrigin: '0% 0%', transform: [{ scale }] }}>{p.art(lift)}</View>
        </Animated.View>
        </View>
        <View style={{ gap: 10 }}>
          <T accessibilityRole="header" font="sign" size={34} color={ink}>{p.title}</T>
          <T size={18} color={ink}>{p.text}</T>
        </View>
      </ScrollView>
      <Row gap={12} style={{ padding: 20, paddingTop: 8, alignItems: 'center' }}>
        {page > 0 ? <Pressable accessibilityRole="button" onPress={back} style={[styles.link, { paddingHorizontal: 12 }]}><T font="bold" color={ink}>Back</T></Pressable> : null}
        <Pressable accessibilityRole="button" onPress={() => (!last ? onPage(page + 1) : hasCourse ? onDone() : onAddCourse())}
          style={({ pressed }) => [styles.next, { backgroundColor: p.light ? C.plate : C.sign }, pressed && { opacity: 0.8 }]}>
          <T font="bold" size={19} color={p.light ? C.ink : C.white} style={{ textAlign: 'center' }}>{!last ? (page ? 'Next' : 'Go on, then') : hasCourse ? 'To the first tee' : 'Add your course'}</T>
        </Pressable>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingLeft: 20, paddingRight: 8, alignItems: 'center', justifyContent: 'space-between' },
  link: { minHeight: 48, minWidth: 48, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  page: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 18 },
  next: { flex: 1, minHeight: 56, borderRadius: 8, justifyContent: 'center', paddingHorizontal: 14 },
  peek: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  sign: { position: 'absolute', left: 14, right: 14, top: 148, height: 182, backgroundColor: C.sign, borderRadius: 18, padding: 7 },
  signInner: { flex: 1, borderWidth: 2, borderColor: C.white, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 5 },
  slip: { position: 'absolute', top: 66, width: 142, height: 170, padding: 11 },
  wire: { position: 'absolute', left: 18, right: 18, top: 204, backgroundColor: C.chaos, padding: 14, alignItems: 'flex-start', gap: 5 },
  tape: { backgroundColor: C.white, paddingHorizontal: 9, paddingVertical: 1 },
  card: { position: 'absolute', left: 14, right: 14, top: 182, backgroundColor: C.white, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 8 },
  cardRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line, minHeight: 30 },
  cell: { flex: 1, textAlign: 'center' },
});
