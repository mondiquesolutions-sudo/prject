import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { colors, s } from '../ui';
import TaskRow from './TaskRow';

function FilterPill({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }, active && { backgroundColor: colors.accentSoft, borderColor: '#a9dcd3' }]}>
      <Text style={{ fontSize: 13, color: active ? '#136a5e' : colors.ink2, fontWeight: active ? '600' : '400' }}>{label}</Text>
    </Pressable>
  );
}

export default function TasksScreen({ tasks, meta, phaseFilter, setPhaseFilter, refreshing, onRefresh, onOpenTask }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [overdue, setOverdue] = useState(false);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return tasks.filter((t) => (!phaseFilter || t.phase_id === phaseFilter)
      && (!status || t.status === status)
      && (!priority || t.priority === priority)
      && (!overdue || t.overdue)
      && (!query || [t.name, t.task_id, t.assigned_to, t.remarks].some((v) => v?.toLowerCase().includes(query))));
  }, [tasks, q, status, priority, overdue, phaseFilter]);

  const phase = meta.phases.find((p) => p.id === phaseFilter);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingBottom: 8, gap: 10, backgroundColor: colors.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={s.h1}>Tasks</Text>
          <Text style={s.muted}>{filtered.length} of {tasks.length}</Text>
        </View>
        <TextInput style={s.input} placeholder="Search tasks, IDs, developers…" placeholderTextColor={colors.ink3} value={q} onChangeText={setQ} testID="task-search" />
        {phase && (
          <Pressable onPress={() => setPhaseFilter(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.side, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 }}>
            <Text style={{ color: '#fff', fontSize: 13 }} numberOfLines={1}>{phase.code}: {phase.name}</Text>
            <Text style={{ color: '#9fb0c8', fontSize: 14 }}>✕</Text>
          </Pressable>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <FilterPill label="Overdue" active={overdue} onPress={() => setOverdue((o) => !o)} />
          {meta.statuses.map((x) => <FilterPill key={x} label={x} active={status === x} onPress={() => setStatus(status === x ? '' : x)} />)}
          {meta.priorities.map((x) => <FilterPill key={x} label={x} active={priority === x} onPress={() => setPriority(priority === x ? '' : x)} />)}
        </ScrollView>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(t) => String(t.id)}
        renderItem={({ item }) => <TaskRow task={item} onPress={() => onOpenTask(item)} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={[s.muted, { textAlign: 'center', padding: 40 }]}>No tasks match these filters.</Text>}
        contentContainerStyle={{ paddingBottom: 90 }}
      />
    </View>
  );
}
