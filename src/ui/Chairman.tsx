import { useEffect, useMemo, useState } from 'react';
import { Animated, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { CHAIRMAN } from './chairmanArt';

const BOX = { x: 310, y: 164, w: 1306, h: 1568 };
type Part = keyof typeof CHAIRMAN;
const xml = (parts: Part[]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}">${parts.map((p) => CHAIRMAN[p]).join('')}</svg>`;

/** Chairman of the Committee. height is his full height, hat included. */
export function Chairman({ height, startled, lift, blinks = true }: {
  height: number; /** Eyes wide, and hat off if lift is given. */ startled?: boolean;
  /** 0 is hat on, 1 is hat well clear of his head. */ lift?: Animated.Value; blinks?: boolean;
}) {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!blinks || startled) return;
    let t: ReturnType<typeof setTimeout>;
    const wait = () => { t = setTimeout(() => { setShut(true); t = setTimeout(() => { setShut(false); wait(); }, 130); }, 1700 + Math.random() * 2200); };
    wait();
    return () => clearTimeout(t);
  }, [blinks, startled]);

  const width = (height * BOX.w) / BOX.h, layer = { position: 'absolute', left: 0, top: 0 } as const;
  const head = useMemo(() => xml(startled ? ['ball', 'wide', 'tache'] : ['ball', 'shade', 'brows', shut ? 'shut' : 'eyes', 'tache']), [shut, startled]);
  const hat = useMemo(() => xml(['hat']), []);
  const brows = useMemo(() => xml(['brows']), []);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width, height }}>
      <SvgXml xml={head} width={width} height={height} style={layer} />
      {startled ? <View style={[layer, { top: -height * 0.055 }]}><SvgXml xml={brows} width={width} height={height} /></View> : null}
      <Animated.View style={[layer, lift ? {
        transform: [
          { translateY: lift.interpolate({ inputRange: [-1, 0, 1], outputRange: [-height * 0.16, 0, -height * 0.16] }) },
          { rotate: lift.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-9deg', '0deg', '9deg'] }) },
        ],
      } : null]}>
        <SvgXml xml={hat} width={width} height={height} />
      </Animated.View>
    </View>
  );
}
