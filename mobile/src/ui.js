import { Pressable, StyleSheet, Text, View } from 'react-native';

export const colors = {
  bg: '#f4f6f9',
  surface: '#ffffff',
  ink: '#1a2233',
  ink2: '#58617a',
  ink3: '#8a91a3',
  line: '#e3e7ee',
  line2: '#eef1f5',
  accent: '#1b8a7a',
  accentSoft: '#e6f5f2',
  side: '#151c2b',
};

const TONES = {
  green: ['#1f8a5b', '#e3f5ec'],
  blue: ['#1d6fd0', '#e8f1fd'],
  amber: ['#b06b0a', '#fdf1dc'],
  red: ['#cc2e3d', '#fde8ea'],
  slate: ['#636b7c', '#ebedf1'],
  teal: ['#16808f', '#e2f4f6'],
};
const STATUS = { 'Not Started': 'slate', 'In Progress': 'blue', 'On Hold': 'amber', Blocked: 'red', 'In Review': 'teal', Completed: 'green' };
const PRIORITY = { Critical: 'red', High: 'amber', Medium: 'blue', Low: 'slate' };
const TRI = { Pending: 'slate', Passed: 'green', Approved: 'green', Failed: 'red', Rejected: 'red' };
export const tone = (kind, v) => TONES[(kind === 'priority' ? PRIORITY : kind === 'tri' ? TRI : STATUS)[v] || 'slate'];

export function Badge({ kind = 'status', value }) {
  if (!value) return null;
  const [fg, bg] = tone(kind, value);
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <View style={[s.dot, { backgroundColor: fg }]} />
      <Text style={[s.badgeText, { color: fg }]}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ value = 0, showLabel = true }) {
  return (
    <View style={s.progressRow}>
      <View style={s.track}>
        <View style={[s.fill, { width: `${value}%`, backgroundColor: value >= 100 ? TONES.green[0] : colors.accent }]} />
      </View>
      {showLabel && <Text style={s.pct}>{value}%</Text>}
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Horizontal chip selector (replacement for a dropdown). */
export function Chips({ options, value, onChange, multi = false, getLabel = (o) => o, getValue = (o) => o, testID }) {
  return (
    <View style={s.chips} testID={testID}>
      {options.map((o) => {
        const v = getValue(o);
        const on = multi ? value.includes(v) : value === v;
        return (
          <Pressable key={String(v)} onPress={() => onChange(multi ? (on ? value.filter((x) => x !== v) : [...value, v]) : v)}
            style={({ pressed }) => [s.chip, on && s.chipOn, pressed && { opacity: 0.7 }]}>
            <Text style={[s.chipText, on && s.chipTextOn]}>{getLabel(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, style }) {
  const v = { primary: [colors.accent, '#fff'], secondary: [colors.surface, colors.ink], danger: ['#fde8ea', '#cc2e3d'] }[variant];
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: v[0], opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, variant === 'secondary' && { borderWidth: 1, borderColor: colors.line }, style]}>
      <Text style={[s.btnText, { color: v[1] }]}>{title}</Text>
    </Pressable>
  );
}

export const fmtDate = (d) => {
  if (!d) return '—';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
};

export const s = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 6, backgroundColor: colors.line2, borderRadius: 99, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
  pct: { width: 38, textAlign: 'right', fontSize: 12, color: colors.ink2, fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 14,
    shadowColor: '#1a2233', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.accentSoft, borderColor: '#a9dcd3' },
  chipText: { fontSize: 13, color: colors.ink2 },
  chipTextOn: { color: '#136a5e', fontWeight: '600' },
  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center' },
  btnText: { fontWeight: '600', fontSize: 15 },
  h1: { fontSize: 24, fontWeight: '700', color: colors.ink, letterSpacing: -0.4 },
  h2: { fontSize: 16, fontWeight: '600', color: colors.ink },
  muted: { fontSize: 13, color: colors.ink3 },
  mono: { fontFamily: 'monospace', fontSize: 12, color: colors.ink3 },
  label: { fontSize: 12, fontWeight: '600', color: colors.ink2, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, backgroundColor: colors.surface, color: colors.ink },
});
