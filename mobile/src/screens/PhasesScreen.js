import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { ProgressBar, colors, s } from '../ui';

export default function PhasesScreen({ stats, refreshing, onRefresh, onOpenPhase }) {
  if (!stats) return null;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 90 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Text style={s.h1}>Phases</Text>
      <Text style={[s.muted, { marginBottom: 4 }]}>25-stage software delivery lifecycle</Text>
      {stats.byPhase.map((p) => {
        const complete = p.total > 0 && p.completed === p.total;
        return (
          <Pressable key={p.id} onPress={() => onOpenPhase(p.id)} testID={`phase-${p.id}`}
            style={({ pressed }) => [{ backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }, pressed && { opacity: 0.8 }]}>
            <View style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: complete ? '#e3f5ec' : colors.accentSoft }}>
              <Text style={{ fontFamily: 'monospace', fontWeight: '600', color: complete ? '#1f8a5b' : '#136a5e' }}>{String(p.id).padStart(2, '0')}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontWeight: '600', color: colors.ink }} numberOfLines={1}>{p.name}</Text>
              <Text style={s.muted}>{p.total} tasks · {p.completed} done{p.overdue ? ` · ${p.overdue} overdue` : ''}</Text>
              <ProgressBar value={p.progress} />
            </View>
            <Text style={{ color: colors.ink3, fontSize: 18 }}>›</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
