import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { FormatCard, FormatId } from '../engine/cards';
import type { Entry, Player } from '../engine/game';
import { Button, Choice, Row, T } from '../ui/parts';
import { C } from '../ui/theme';
import type { Names } from '../ui/words';

/** Half-finished answers for one hole. Kept by the app so opening an envelope doesn't lose them. */
export interface Draft {
  /** One per player. Missing or null means not filled in yet. */
  strokes: (number | null | undefined)[];
  exact: (boolean | null | undefined)[];
  nearest?: Player | null;
  shared: number | null;
  bidder: Player | null;
  made: boolean | null;
}
export const emptyDraft = (): Draft => ({ strokes: [], exact: [], shared: null, bidder: null, made: null });

export function draftFrom(e: Entry): Draft {
  const d = emptyDraft();
  if (e.kind === 'strokes') d.strokes = [...e.strokes];
  else if (e.kind === 'exact') d.exact = [...e.exact];
  else if (e.kind === 'nearest') d.nearest = e.winner;
  else if (e.kind === 'allies') d.shared = e.strokes;
  else { d.bidder = e.bidder; d.made = e.made; }
  return d;
}

export function toEntry(f: FormatCard, d: Draft, players: number): Entry | null {
  switch (f.entry) {
    case 'strokes': { const strokes = d.strokes.filter((n): n is number => !!n); return strokes.length === players ? { kind: 'strokes', strokes } : null; }
    case 'exact': { const exact = d.exact.filter((x): x is boolean => typeof x === 'boolean'); return exact.length === players ? { kind: 'exact', exact } : null; }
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

const Line = ({ label, wide, wrap, children }: { label: string; /** Room for a long name, so every row lines up. */ wide: boolean; wrap?: boolean; children: ReactNode }) => (
  <Row gap={6} style={{ alignItems: 'center', marginTop: 7 }}><T size={label.length > 6 ? 14 : 16} font="bold" numberOfLines={1} style={{ width: wide ? 70 : 58 }}>{label}</T>{wrap ? <Row gap={6} style={{ flex: 1, flexWrap: 'wrap' }}>{children}</Row> : children}</Row>
);
const Pick = ({ label, on, onPress, aria }: { label: string; on: boolean; onPress: () => void; aria?: string }) => (
  <Choice label={label} aria={aria} on={on} ring={C.pen} idle={C.rule} background={on ? C.pen : C.white} ink={on ? C.white : C.ink} height={46} style={{ minWidth: 80 }} onPress={onPress} />
);

export function ScoreEntry({ format: f, par, names, draft: d, onDraft, label, onDone, spot }: {
  format: FormatCard; par: number; names: Names; draft: Draft; onDraft: (d: Draft) => void; label: string; onDone: (e: Entry) => void;
  /** Heavy Crown: the player who has to make it. */
  spot: Player;
}) {
  const fixed = f.id === 'heavy-crown';
  const entry = toEntry(f, fixed ? { ...d, bidder: spot } : d, names.length);
  const hint = HINTS[f.id] ?? (f.entry === 'strokes' ? 'Include any shots added or taken off by slips.' : null);
  const put = <V,>(row: (V | null | undefined)[], p: Player, v: V) => names.map((_, i) => (i === p ? v : row[i] ?? null));
  const people = names.map((_, p) => p), group = names.length > 2, wide = names.some((n) => n.length > 6);
  const neither = group ? { 'Too close': 'Tied', Neither: 'Nobody' }[f.neither ?? 'Too close'] ?? f.neither! : f.neither ?? 'Too close';
  return (
    <View>
      {hint ? <T size={15} style={{ marginTop: 4 }}>{hint}</T> : null}
      {f.entry === 'strokes' && people.map((p) => (
        <Line wide={wide} key={p} label={names[p]!}><Keys who={names[p]!} base={f.fullScore ? Math.max(1, par - 1) : 1} value={d.strokes[p] ?? null} onChange={(n) => onDraft({ ...d, strokes: put(d.strokes, p, n) })} /></Line>
      ))}
      {f.entry === 'allies' && <Line wide={wide} label="Shared"><Keys who="Shared score" base={Math.max(1, par - 1)} value={d.shared} onChange={(shared) => onDraft({ ...d, shared })} /></Line>}
      {f.entry === 'exact' && people.map((p) => (
        <Line wide={wide} key={p} label={names[p]!}>
          <Pick label="Exactly right" aria={`${names[p]} exactly right`} on={d.exact[p] === true} onPress={() => onDraft({ ...d, exact: put(d.exact, p, true) })} />
          <Pick label="Wrong" aria={`${names[p]} wrong`} on={d.exact[p] === false} onPress={() => onDraft({ ...d, exact: put(d.exact, p, false) })} />
        </Line>
      ))}
      {f.entry === 'nearest' && (
        <Line wide={wide} label={f.prompt ?? 'Nearest'} wrap={group}>
          {people.map((p) => <Pick key={p} label={names[p]!} on={d.nearest === p} onPress={() => onDraft({ ...d, nearest: p })} />)}
          <Pick label={neither} on={d.nearest === null} onPress={() => onDraft({ ...d, nearest: null })} />
        </Line>
      )}
      {f.entry === 'bid' && (
        <>
          {fixed ? null : <Line wide={wide} label="Bidder" wrap={group}>{people.map((p) => <Pick key={p} label={names[p]!} on={d.bidder === p} onPress={() => onDraft({ ...d, bidder: p })} />)}</Line>}
          <Line wide={wide} label={fixed ? names[spot]! : 'Result'}>
            <Pick label="Made it" on={d.made === true} onPress={() => onDraft({ ...d, made: true })} />
            <Pick label="Missed" on={d.made === false} onPress={() => onDraft({ ...d, made: false })} />
          </Line>
        </>
      )}
      <Button label={entry ? label : 'Enter the result'} disabled={!entry} style={{ marginTop: 10, minHeight: 50 }} onPress={() => entry && onDone(entry)} />
    </View>
  );
}
