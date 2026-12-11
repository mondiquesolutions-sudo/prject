import { Pressable, Text, View } from 'react-native';
import { Badge, ProgressBar, colors, fmtDate, s } from '../ui';

export default function TaskRow({ task: t, onPress, showPhase = true }) {
  return (
    <Pressable onPress={onPress} testID={`task-${t.task_id}`}
      style={({ pressed }) => [{ backgroundColor: pressed ? colors.bg : colors.surface, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line2, gap: 6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={s.mono}>{t.task_id}</Text>
        {showPhase && <Text style={s.mono}>· P{String(t.phase_id).padStart(2, '0')}</Text>}
        <View style={{ flex: 1 }} />
        <Badge kind="priority" value={t.priority} />
      </View>
      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }} numberOfLines={2}>{t.name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Badge value={t.status} />
        <Text style={s.muted}>{t.assigned_to || 'Unassigned'}</Text>
        <Text style={[s.muted, t.overdue && { color: '#cc2e3d', fontWeight: '600' }]}>· Due {fmtDate(t.due_date)}</Text>
      </View>
      <ProgressBar value={t.progress} />
    </Pressable>
  );
}
