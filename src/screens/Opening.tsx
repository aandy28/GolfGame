import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Chairman } from '../ui/Chairman';
import { T } from '../ui/parts';
import { C } from '../ui/theme';

const useNativeDriver = Platform.OS !== 'web';
const BUSY = ['Checking your handicap', 'Finding the rule book', 'Waking the treasurer', 'Inspecting your socks', 'Raking the car park'];

/** Carries on from the launch screen, which shows him at the same size in the same place. Tap to skip. */
export function Opening({ onDone }: { onDone: () => void }) {
  const [busy] = useState(() => BUSY[Math.floor(Math.random() * BUSY.length)]!);
  const grow = useRef(new Animated.Value(0)).current, lift = useRef(new Animated.Value(0)).current, title = useRef(new Animated.Value(0)).current;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let stopped = false, wait: ReturnType<typeof setTimeout>;
    const run = (still: boolean) => {
      if (stopped) return;
      wait = setTimeout(() => done.current(), still ? 1200 : 2100);
      if (still) { grow.setValue(1); title.setValue(1); return; }
      Animated.parallel([
        Animated.spring(grow, { toValue: 1, friction: 6, tension: 70, useNativeDriver }),
        Animated.sequence([
          Animated.delay(350),
          Animated.timing(lift, { toValue: 1, duration: 190, easing: Easing.out(Easing.quad), useNativeDriver }),
          Animated.timing(lift, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver }),
        ]),
        Animated.sequence([Animated.delay(620), Animated.timing(title, { toValue: 1, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver })]),
      ]).start();
    };
    AccessibilityInfo.isReduceMotionEnabled().then(run, () => run(false));
    return () => { stopped = true; clearTimeout(wait); };
  }, [grow, lift, title]);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`By Order. ${busy}. Tap to skip`} onPress={onDone} style={styles.page}>
      <Animated.View style={{ transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [0, -70] }) }, { scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.62, 1] }) }] }}>
        <Chairman height={260} lift={lift} blinks={false} />
      </Animated.View>
      <Animated.View style={[styles.words, { opacity: title, transform: [{ scale: title.interpolate({ inputRange: [0, 1], outputRange: [1.35, 1] }) }] }]}>
        <T font="sign" size={58} maxFontSizeMultiplier={1}>BY ORDER</T>
        <View style={{ height: 6 }} />
        <T font="semi" size={18}>{busy}</T>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.plate },
  words: { position: 'absolute', top: '50%', marginTop: 82, left: 0, right: 0, alignItems: 'center' },
});
