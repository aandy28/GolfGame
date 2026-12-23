import { useRef, type ComponentRef } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { chaosCard, formatCard, linesFor, personalCard, ruleFor, type FormatId } from '../engine/cards';
import { handicapShots } from '../engine/course';
import { chooser, currentHole, currentIndex, currentRecord, onTheSpot, scoreRound, stake, type Round } from '../engine/game';
import { Button, Paper, Row, Sign, T, SIGN_SCALE } from '../ui/parts';
import { CancelPanel } from './CancelPanel';
import { C, shadow } from '../ui/theme';
import { list } from '../ui/words';

/** Slips handed in on this hole, so everyone can see them. */
export function HandedIn({ round }: { round: Round }) {
  const { plays } = currentRecord(round), n = round.names.length;
  if (!plays.length) return null;
  return (
    <Paper style={{ padding: 12, gap: 2 }}>
      {plays.map((p, i) => {
        const card = personalCard(p.card), effect = personalCard(p.effect);
        return (
          <T key={i} size={16} style={p.cancelled ? { textDecorationLine: 'line-through' } : undefined}>
            <T size={16} font="bold">{round.names[p.player]}: {card.name}{p.effect !== p.card ? ` (${effect.name})` : ''}{p.target !== undefined ? `, against ${round.names[p.target]}` : ''}.</T> {p.cancelled ? 'Overruled.' : p.card === 'blind-swap' ? 'One slip each has changed hands.' : p.card === 'fresh-paper' ? 'New slips drawn.' : ruleFor(effect, n)}
          </T>
        );
      })}
    </Paper>
  );
}

/** As large as the longest word allows inside the sign. Its widest capitals are about 0.92 of the type size. */
const titleSize = (name: string, screen: number) => Math.min(48, (screen - 100) / (Math.max(...name.split(' ').map((w) => w.length)) * 0.92)) / SIGN_SCALE;

export function NoticeScreen({ round, onChoose, onCard, onCancelHole, onCancelRound }: { round: Round; onChoose: (f: FormatId) => void; onCard: () => void; onCancelHole: () => void; onCancelRound: () => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { width } = useWindowDimensions();
  const rec = currentRecord(round), hole = currentHole(round), f = formatCard(rec.format), i = currentIndex(round);
  const shots = handicapShots(round.handicaps, round.holes), { totals } = scoreRound(round), pot = stake(round), pick = chooser(round);
  const count = round.names.length, group = count > 2;
  const getting = round.names.flatMap((name, p) => (shots[p]![i] ? [{ name, n: shots[p]![i]! }] : []));
  const chaos = rec.chaos && chaosCard(rec.chaos);
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 14, flexGrow: 1 }}>
      <Row gap={14} style={{ alignItems: 'center' }}>
        <T accessibilityRole="header" accessibilityLabel={`Hole ${hole.number}`} font="sign" size={60}>{hole.number}</T>
        <View style={{ flex: 1 }}>
          <T font="bold">Par {hole.par}{hole.yards ? `, ${hole.yards} yards` : `, index ${hole.index}`}</T>
          <T>{!getting.length ? 'No shots given' : getting.length === 1 ? `${getting[0]!.name} gets ${getting[0]!.n === 1 ? 'a shot' : `${getting[0]!.n} shots`}`
            : getting.every((x) => x.n === 1) ? `A shot each for ${list(getting.map((x) => x.name))}` : `Shots: ${getting.map((x) => `${x.name} ${x.n}`).join(', ')}`}</T>
        </View>
        {group ? null : <View>{round.names.map((name, p) => <T key={p} font="bold" style={{ textAlign: 'right' }}>{name} {totals[p]}</T>)}</View>}
      </Row>
      {group ? (
        <Row gap={0} style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.rule, paddingVertical: 5 }}>
          {round.names.map((name, p) => (
            <View key={p} accessible accessibilityLabel={`${name}, ${totals[p]} points`} style={{ flex: 1, alignItems: 'center' }}>
              <T size={14} numberOfLines={1}>{name}</T><T font="bold" size={18}>{totals[p]}</T>
            </View>
          ))}
        </Row>
      ) : null}

      {chaos ? (
        <View accessible style={{ backgroundColor: C.chaos, padding: 14, ...shadow }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}><T font="bold" size={16} color={C.slipInk}>Urgent telegram</T><T font="sign" size={24} color={C.slipInk}>{chaos.name}</T></Row>
          <View style={{ alignItems: 'flex-start', gap: 4, marginTop: 8 }}>
            {linesFor(chaos, count).map((l, k) => <View key={l} style={{ backgroundColor: C.white, paddingHorizontal: 8, paddingVertical: 1, marginLeft: (k % 2) * 6 }}><T font="bold" size={16} color={C.slipInk}>{l}</T></View>)}
          </View>
        </View>
      ) : null}

      {rec.choices && pick !== null ? (
        <Paper style={{ padding: 16, gap: 12 }}>
          <T size={20} font="bold">{round.names[pick]} is behind, so {round.names[pick]} picks the notice.</T>
          {rec.choices.map((id) => (
            <View key={id} style={{ gap: 6 }}><Button label={formatCard(id).name} onPress={() => onChoose(id)} /><T size={16}>{ruleFor(formatCard(id), count)}</T></View>
          ))}
        </Paper>
      ) : (
        <>
          <View style={{ flexGrow: 1 }}>
            <Sign style={{ flexGrow: 1, minHeight: group ? 290 : 330 }}>
              <T font="semi" color={C.white}>Notice to players</T>
              <View style={{ flexGrow: 1, justifyContent: 'center', gap: 14, paddingVertical: 16 }}>
                <T font="sign" size={titleSize(f.name, width)} maxFontSizeMultiplier={1} color={C.white} style={{ textAlign: 'center' }}>{f.name.toUpperCase()}</T>
                <T font="semi" size={20} color={C.white} style={{ textAlign: 'center' }}>{ruleFor(f, count)}</T>
                {f.id === 'heavy-crown' ? <T font="bold" size={20} color={C.plate} style={{ textAlign: 'center' }}>{round.names[onTheSpot(round, i)]}, that is you.</T> : null}
                <T size={17} color={C.white} style={{ textAlign: 'center' }}>{f.joke}</T>
              </View>
              <T font="semi" color={C.white}>By order of the Committee</T>
            </Sign>
            <Row style={{ justifyContent: 'space-between', width: 170, alignSelf: 'center' }}>{[0, 1].map((k) => <View key={k} style={{ width: 3, height: 14, backgroundColor: '#7c8f85' }} />)}</Row>
            <View style={{ alignSelf: 'center', minWidth: 230, alignItems: 'center', backgroundColor: C.plate, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16, boxShadow: `0px 3px 0px ${C.plateEdge}` }}>
              <T font="sign" size={24}>{pot.hole ? (f.entry === 'exact' ? `${pot.hole} POINTS EACH` : `${pot.hole + pot.carried} ${pot.hole + pot.carried === 1 ? 'POINT' : 'POINTS'}`) : 'NO POINTS'}</T>
            </View>
            {pot.carried ? <T size={16} style={{ textAlign: 'center', marginTop: 10 }}>{pot.hole && f.entry !== 'exact' ? `Includes ${pot.carried} carried over` : `${pot.carried} carried over must wait for the next hole`}</T> : null}
          </View>
          <HandedIn round={round} />
          <Button label={round.step === 'notice' ? 'Tee off' : 'Back to the card'} onPress={onCard} />
        </>
      )}
      <CancelPanel onOpen={() => scroll.current?.scrollToEnd()} key={`${i}${round.step}`} round={round} onHole={onCancelHole} onRound={onCancelRound} />
    </ScrollView>
  );
}
