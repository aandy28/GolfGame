import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, F, shadow } from './theme';

type TProps = TextProps & { size?: number; font?: keyof typeof F; color?: string; style?: StyleProp<TextStyle> };

/** Besley is a wide face, so headings are set a little smaller than the size asked for. */
export const SIGN_SCALE = 0.88;

/** Android trims a line to its height, so letters with tails need more room than capitals and figures do. */
function lineOf(font: keyof typeof F, children: ReactNode): number {
  if (font === 'pen') return 1.45;
  if (font !== 'sign') return 1.4;
  const text = Array.isArray(children) ? children.join('') : String(children ?? '');
  return text === text.toUpperCase() ? 1.08 : 1.3;
}

/** All text goes through here so fonts, line heights and large-text limits stay consistent. */
export function T({ size = 17, font = 'body', color = C.ink, style, ...rest }: TProps) {
  const px = font === 'sign' ? size * SIGN_SCALE : size;
  // Android also cuts tails off at the bottom edge of the box, so words get room below without moving what follows.
  const words = /[a-z]/.test(Array.isArray(rest.children) ? rest.children.join('') : String(rest.children ?? ''));
  const tail = words && (font === 'pen' || font === 'sign') ? Math.ceil(px * 0.2) : 0;
  return (
    <Text
      maxFontSizeMultiplier={1.25}
      {...rest}
      style={[{ fontFamily: F[font], fontSize: px, lineHeight: Math.round(px * lineOf(font, rest.children)), color }, tail > 0 && { paddingBottom: tail, marginBottom: -tail }, style]}
    />
  );
}

export function Button({ label, onPress, disabled, tone = 'solid', ink, style }: {
  label: string; onPress: () => void; disabled?: boolean; tone?: 'solid' | 'plain'; ink?: string; style?: StyleProp<ViewStyle>;
}) {
  const solid = tone === 'solid';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [
        styles.button, solid ? { backgroundColor: disabled ? C.off : C.sign } : { minHeight: 46 }, pressed && { opacity: 0.8 }, style,
      ]}
    >
      <T size={solid ? 19 : 17} font="bold" color={ink ?? (solid ? (disabled ? C.offInk : C.white) : C.ink)} style={[{ textAlign: 'center' }, !solid && { textDecorationLine: 'underline' }]}>{label}</T>
    </Pressable>
  );
}

/** A choice in a row of choices: tees, holes, scores, slips. */
export function Choice({ label, sub, on, onPress, background = C.white, ink = C.ink, ring = C.ink, idle = C.line, height = 48, size = 16, font = 'bold', aria, style }: {
  label: string; sub?: string; on: boolean; onPress: () => void; background?: string; ink?: string; ring?: string; idle?: string;
  height?: number; size?: number; font?: keyof typeof F; aria?: string; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={aria ?? (sub ? `${label}, ${sub}` : label)} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [styles.choice, { minHeight: height, backgroundColor: background, borderColor: on ? ring : idle }, pressed && { opacity: 0.75 }, style]}
    >
      <T size={size} font={font} color={ink} style={{ textAlign: 'center' }}>{label}</T>
      {sub ? <T size={15} color={ink}>{sub}</T> : null}
    </Pressable>
  );
}

export const Row = ({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', gap }, style]}>{children}</View>
);

export const Sign = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.sign, style]}><View style={styles.signInner}>{children}</View></View>
);

export const Paper = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[styles.paper, style]}>{children}</View>;

/** count goes on a line of its own, for when several envelopes share the row and a long name would hide it. */
export function Envelope({ label, count, aria, onPress }: { label: string; count?: number; aria: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={aria} onPress={onPress} style={({ pressed }) => [styles.envelope, pressed && { opacity: 0.85 }]}>
      <Svg viewBox="0 0 170 80" preserveAspectRatio="none" style={StyleSheet.absoluteFill}><Path d="M0 0L85 34L170 0" fill={C.flap} stroke={C.kraftLine} strokeWidth={1} /></Svg>
      {count === undefined ? <T font="pen" size={31} color={C.kraftInk} numberOfLines={1} adjustsFontSizeToFit>{label}</T> : (
        <>
          <T font="bold" size={15} color={C.kraftInk} maxFontSizeMultiplier={1}>{count}</T>
          <T font="pen" size={label.length > 7 ? 21 : 26} color={C.kraftInk} numberOfLines={1} maxFontSizeMultiplier={1}>{label}</T>
        </>
      )}
    </Pressable>
  );
}

export function SealedEnvelope({ name, others, onPress }: { name: string; /** Whoever has to look away. */ others: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name} only. Open the envelope`} onPress={onPress} style={styles.sealed}>
      <Svg viewBox="0 0 350 250" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Path d="M0 0L175 128L350 0" fill={C.flap} stroke={C.kraftLine} strokeWidth={1.5} />
        <Circle cx={175} cy={112} r={25} fill={C.red} /><Circle cx={175} cy={112} r={18} fill="none" stroke="#e98b80" strokeWidth={2} />
      </Svg>
      <T font="pen" size={50} color={C.kraftInk} numberOfLines={1}>{name} only</T>
      <T font="semi" color={C.kraftInk} style={{ textAlign: 'center' }}>Tap to open. {others}, study the trees.</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  choice: { flex: 1, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 4 },
  sign: { backgroundColor: C.sign, borderRadius: 20, padding: 8, boxShadow: '0px 3px 0px #08301f, 0px 12px 24px rgba(18,60,47,0.24)' },
  signInner: { flexGrow: 1, borderWidth: 2, borderColor: C.white, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 20, alignItems: 'center' },
  paper: { backgroundColor: C.white, borderRadius: 4, ...shadow },
  envelope: { flex: 1, height: 76, backgroundColor: C.kraft, borderTopLeftRadius: 4, borderTopRightRadius: 4, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 6, paddingHorizontal: 6, overflow: 'hidden' },
  sealed: { height: 250, backgroundColor: C.kraft, borderRadius: 4, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 18, paddingHorizontal: 10, ...shadow },
});
