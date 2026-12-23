import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { FormatCard, FormatId } from '../engine/cards';
import type { Entry, Player } from '../engine/game';
import { Button, Choice, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import type { Names } from '../ui/words';

/** Half-finished answers for one hole. Kept by the app so opening an envelope doesn't lose them. */
export interface Draft {
  strokes: [number | null, number | null];
  exact: [boolean | null, boolean | null];
  nearest?: Player | null;
  shared: number | null;
  bidder: Player | null;
  made: boolean | null;
}
export const emptyDraft = (): Draft => ({ strokes: [null, null], exact: [null, null], shared: null, bidder: null, made: null });

export function draftFrom(e: Entry): Draft {
  const d = emptyDraft();
  if (e.kind === 'strokes') d.strokes = [...e.strokes];
  else if (e.kind === 'exact') d.exact = [...e.exact];
  else if (e.kind === 'nearest') d.nearest = e.winner;
  else if (e.kind === 'allies') d.shared = e.strokes;
  else { d.bidder = e.bidder; d.made = e.made; }
  return d;
}

export function toEntry(f: FormatCard, d: Draft): Entry | null {
  switch (f.entry) {
    case 'strokes': return d.strokes[0] && d.strokes[1] ? { kind: 'strokes', strokes: [d.strokes[0], d.strokes[1]] } : null;
    case 'exact': return d.exact[0] !== null && d.exact[1] !== null ? { kind: 'exact', exact: [d.exact[0], d.exact[1]] } : null;
    case 'nearest': return d.nearest !== undefined ? { kind: 'nearest', winner: d.nearest } : null;
    case 'allies': return d.shared ? { kind: 'allies', strokes: d.shared } : null;
    case 'bid': return d.bidder !== null && d.made !== null ? { kind: 'bid', bidder: d.bidder, made: d.made } : null;
  }
}

const HINTS: Partial<Record<FormatId, string>> = {
  'last-fifty': 'Shots from inside 50 yards only.',
  'first-aboard': 'Shots taken to reach the green, before handicap shots.',
  'putt-audit': 'Putts only.',
  'heavy-crown': 'Net bogey or better?',
};

/** Six keys. The first can be tapped again to go lower, and the last to go higher. */
function Keys({ who, base, value, onChange }: { who: string; base: number; value: number | null; onChange: (n: number) => void }) {
  return (
    <Row gap={5} style={{ flex: 1 }}>
      {[0, 1, 2, 3, 4, 5].map((j) => {
        const n = base + j;
        const on = value !== null && (value === n || (j === 0 && value < base) || (j === 5 && value > n));
        const shown = on ? String(value) : j === 5 ? `${n}+` : String(n);
        return (
          <Choice key={j} label={shown} aria={`${who} ${shown}`} on={on} font="sign" size={20} height={46} idle={C.rule} ring={C.pen}
            background={on ? C.pen : C.white} ink={on ? C.white : C.ink} style={{ borderWidth: 1, paddingHorizontal: 0 }}
            onPress={() => onChange(on && j === 0 ? Math.max(1, value! - 1) : on && j === 5 ? Math.min(20, value! + 1) : n)} />
        );
      })}
    </Row>
  );
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <Row gap={6} style={{ alignItems: 'center', marginTop: 7 }}><T size={16} font="bold" numberOfLines={1} style={{ width: 58 }}>{label}</T>{children}</Row>
);
const Pick = ({ label, on, onPress, aria }: { label: string; on: boolean; onPress: () => void; aria?: string }) => (
  <Choice label={label} aria={aria} on={on} ring={C.pen} idle={C.rule} background={on ? C.pen : C.white} ink={on ? C.white : C.ink} height={46} onPress={onPress} />
);

export function ScoreEntry({ format: f, par, names, draft: d, onDraft, label, onDone, spot }: {
  format: FormatCard; par: number; names: Names; draft: Draft; onDraft: (d: Draft) => void; label: string; onDone: (e: Entry) => void;
  /** Heavy Crown: the player who has to make it. */
  spot: Player;
}) {
  const fixed = f.id === 'heavy-crown';
  const entry = toEntry(f, fixed ? { ...d, bidder: spot } : d);
  const hint = HINTS[f.id] ?? (f.entry === 'strokes' ? 'Include any shots added or taken off by slips.' : null);
  const both = <V,>(pair: [V, V], p: Player, v: V): [V, V] => (p === 0 ? [v, pair[1]] : [pair[0], v]);
  const people = [0, 1] as const;
  return (
    <View>
      {hint ? <T size={15} style={{ marginTop: 4 }}>{hint}</T> : null}
      {f.entry === 'strokes' && people.map((p) => (
        <Line key={p} label={names[p]}><Keys who={names[p]} base={f.fullScore ? Math.max(1, par - 1) : 1} value={d.strokes[p]} onChange={(n) => onDraft({ ...d, strokes: both(d.strokes, p, n) })} /></Line>
      ))}
      {f.entry === 'allies' && <Line label="Shared"><Keys who="Shared score" base={Math.max(1, par - 1)} value={d.shared} onChange={(shared) => onDraft({ ...d, shared })} /></Line>}
      {f.entry === 'exact' && people.map((p) => (
        <Line key={p} label={names[p]}>
          <Pick label="Exactly right" aria={`${names[p]} exactly right`} on={d.exact[p] === true} onPress={() => onDraft({ ...d, exact: both(d.exact, p, true) })} />
          <Pick label="Wrong" aria={`${names[p]} wrong`} on={d.exact[p] === false} onPress={() => onDraft({ ...d, exact: both(d.exact, p, false) })} />
        </Line>
      ))}
      {f.entry === 'nearest' && (
        <Line label={f.prompt ?? 'Nearest'}>
          {people.map((p) => <Pick key={p} label={names[p]} on={d.nearest === p} onPress={() => onDraft({ ...d, nearest: p })} />)}
          <Pick label={f.neither ?? 'Too close'} on={d.nearest === null} onPress={() => onDraft({ ...d, nearest: null })} />
        </Line>
      )}
      {f.entry === 'bid' && (
        <>
          {fixed ? null : <Line label="Bidder">{people.map((p) => <Pick key={p} label={names[p]} on={d.bidder === p} onPress={() => onDraft({ ...d, bidder: p })} />)}</Line>}
          <Line label={fixed ? names[spot] : 'Result'}>
            <Pick label="Made it" on={d.made === true} onPress={() => onDraft({ ...d, made: true })} />
            <Pick label="Missed" on={d.made === false} onPress={() => onDraft({ ...d, made: false })} />
          </Line>
        </>
      )}
      <Button label={entry ? label : 'Enter the result'} disabled={!entry} style={{ marginTop: 10, minHeight: 50 }} onPress={() => entry && onDone(entry)} />
    </View>
  );
}
