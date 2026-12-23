import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { personalCard, type PersonalId } from '../engine/cards';
import { HAND_LIMIT, blockedReason, lastPlayed, rivalOf, type Player, type Round } from '../engine/game';
import { Button, Choice, Row, SealedEnvelope, T } from '../ui/parts';
import { C } from '../ui/theme';

const tone = (id: PersonalId) => (personalCard(id).type === 'complaint' ? C.complaint : C.permit);

export function EnvelopeScreen({ round, player, open, onOpen, onClose, onPlay, onDiscard }: {
  round: Round; player: Player; open: boolean; onOpen: () => void; onClose: () => void;
  onPlay: (card: PersonalId, give?: PersonalId) => void; onDiscard: (card: PersonalId) => void;
}) {
  const hand = round.hands[player], name = round.names[player], rival = round.names[rivalOf(player)];
  const [picked, setPicked] = useState<PersonalId | null>(null);
  const [giving, setGiving] = useState(false);
  const id = picked && hand.includes(picked) ? picked : hand[0];
  const card = id && personalCard(id);
  const over = hand.length > HAND_LIMIT;
  const why = id ? blockedReason(round, player, id) : null;
  const copies = id === 'copycat' ? lastPlayed(round) : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 12, flexGrow: 1 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <T accessibilityRole="header" font="sign" size={26} style={{ flex: 1 }}>{name}'s envelope</T>
        <Button tone="plain" label="Seal and close" onPress={onClose} style={{ paddingHorizontal: 0 }} />
      </Row>
      {!open ? (
        <View style={{ flexGrow: 1, justifyContent: 'center', minHeight: 300 }}><SealedEnvelope name={name} rival={rival} onPress={onOpen} /></View>
      ) : !id || !card ? (
        <View style={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}><T size={22} style={{ textAlign: 'center' }}>Nothing left. The Committee suggests losing a hole.</T></View>
      ) : (
        <>
          {over ? <T font="bold" color={C.red} style={{ marginTop: 8 }}>Three slips is the limit. Choose one to give back.</T> : null}
          <View style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 24, paddingHorizontal: 8 }}>
            <View>
              {hand.filter((c) => c !== id).slice(0, 3).map((c, i) => (
                <View key={c} style={[StyleSheet.absoluteFill, { backgroundColor: tone(c), transform: [{ rotate: ['2.8deg', '-3deg', '1.2deg'][i]! }], boxShadow: '0px 3px 8px rgba(18,60,47,0.16)' }]} />
              ))}
              <View style={[styles.slip, { backgroundColor: tone(id) }]}>
                <Row style={[styles.top, card.type === 'complaint' ? { borderBottomWidth: 1 } : { borderBottomWidth: 3, borderStyle: 'dashed' }]}>
                  <T font="bold" color={C.slipInk}>{card.type === 'complaint' ? 'Complaint' : 'Permit'}</T><T font="bold" color={C.slipInk}>No. {card.number}</T>
                </Row>
                <T font="sign" size={46} color={C.slipInk} style={{ marginTop: 20 }}>{card.name}</T>
                <T size={23} color={C.slipInk} style={{ marginTop: 14 }}>{card.rule}</T>
                {copies ? <T font="bold" color={C.slipInk} style={{ marginTop: 10 }}>That would be {personalCard(copies).name}.</T> : null}
                <View style={{ flexGrow: 1, minHeight: 24 }} />
                <Row gap={12} style={{ alignItems: 'flex-end', borderBottomWidth: 1, borderColor: C.slipInk }}>
                  <T size={16} color={C.slipInk}>{card.type === 'complaint' ? 'Against' : 'Bearer'}</T><T font="pen" size={40} color={C.pen}>{card.type === 'complaint' ? rival : name}</T>
                </Row>
                <T size={16} font="semi" color={C.slipInk} style={{ marginTop: 8 }}>{card.when}</T>
              </View>
            </View>
          </View>
          {giving ? (
            <View style={{ gap: 8 }}>
              <T font="bold">Which slip will you give {rival}?</T>
              <Row style={{ flexWrap: 'wrap' }}>
                {hand.filter((c) => c !== id).map((c) => <Choice key={c} label={personalCard(c).name} on={false} idle={C.ink} background={tone(c)} ink={C.slipInk} height={52} onPress={() => { setGiving(false); onPlay(id, c); }} />)}
              </Row>
              <Button tone="plain" label="Keep them" onPress={() => setGiving(false)} />
            </View>
          ) : (
            <>
              <Row style={{ flexWrap: 'wrap' }}>
                {hand.map((c) => <Choice key={c} label={personalCard(c).name} size={15} on={c === id} idle={tone(c)} background={tone(c)} ink={C.slipInk} height={50} style={{ minWidth: 90 }} onPress={() => setPicked(c)} />)}
              </Row>
              {over
                ? <Button label={`Give back ${card.name}`} style={{ marginTop: 12 }} onPress={() => onDiscard(id)} />
                : <Button label={why ?? 'Hand it in'} disabled={!!why} style={{ marginTop: 12 }} onPress={() => (id === 'blind-swap' ? setGiving(true) : onPlay(id))} />}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  slip: { minHeight: 400, padding: 20, boxShadow: '0px 10px 22px rgba(18,60,47,0.22)' },
  top: { justifyContent: 'space-between', paddingBottom: 12, borderColor: C.slipInk },
});
