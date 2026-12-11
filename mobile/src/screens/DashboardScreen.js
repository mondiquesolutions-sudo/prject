import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Badge, Card, ProgressBar, colors, fmtDate, s } from '../ui';

function Kpi({ label, value, sub, color }) {
  return (
    <Card style={{ flexBasis: '47%', flexGrow: 1, padding: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12.5, color: colors.ink2, fontWeight: '500' }}>{label}</Text>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      </View>
      <Text style={{ fontSize: 26, fontWeight: '700', color: colors.ink, letterSpacing: -0.6 }}>{value}</Text>
      <Text style={s.muted} numberOfLines={1}>{sub}</Text>
    </Card>
  );
}

export default function DashboardScreen({ project, stats, refreshing, onRefresh, onOpenTask, onOpenPhase }) {
  if (!stats) return null;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View>
        <Text style={s.mono}>{project?.id}</Text>
        <Text style={s.h1}>{project?.name}</Text>
        <Text style={s.muted}>{project?.client || 'Internal'} · {fmtDate(project?.start_date)} → {fmtDate(project?.end_date)}</Text>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
          <Text style={s.h2}>Overall progress</Text>
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.accent }}>{stats.progress}%</Text>
        </View>
        <ProgressBar value={stats.progress} showLabel={false} />
        <Text style={[s.muted, { marginTop: 8 }]}>{stats.completed} of {stats.total} tasks completed</Text>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Kpi label="In progress" value={stats.inProgress} sub={`${stats.blocked} blocked`} color="#1d6fd0" />
        <Kpi label="Overdue" value={stats.overdue} sub="Past due date" color="#cc2e3d" />
        <Kpi label="Awaiting approval" value={stats.pendingApproval} sub="Completed, pending" color="#b06b0a" />
        <Kpi label="Failed tests" value={stats.failedTests} sub="Needs fixing" color="#636b7c" />
      </View>

      <Card style={{ padding: 0 }}>
        <View style={{ padding: 14, paddingBottom: 8 }}><Text style={s.h2}>Upcoming & overdue</Text></View>
        {stats.upcoming.map((t) => (
          <Pressable key={t.id} onPress={() => onOpenTask(t)} style={({ pressed }) => [{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line2 }, pressed && { backgroundColor: colors.bg }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ flex: 1, fontWeight: '500', color: colors.ink }} numberOfLines={1}>{t.name}</Text>
              <Text style={{ fontSize: 12, color: t.overdue ? '#cc2e3d' : colors.ink2, fontWeight: t.overdue ? '600' : '400' }}>{fmtDate(t.due_date)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <Text style={s.mono}>{t.task_id}</Text><Badge value={t.status} />
            </View>
          </Pressable>
        ))}
      </Card>

      <Card>
        <Text style={[s.h2, { marginBottom: 10 }]}>Phases</Text>
        <View style={{ gap: 12 }}>
          {stats.byPhase.map((p) => (
            <Pressable key={p.id} onPress={() => onOpenPhase(p.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ flex: 1, fontSize: 13, color: colors.ink, fontWeight: '500' }} numberOfLines={1}>
                  <Text style={s.mono}>{String(p.id).padStart(2, '0')}  </Text>{p.name}
                </Text>
                <Text style={s.muted}>{p.completed}/{p.total}</Text>
              </View>
              <ProgressBar value={p.progress} showLabel={false} />
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={{ padding: 0 }}>
        <View style={{ padding: 14, paddingBottom: 8 }}><Text style={s.h2}>Team workload</Text></View>
        {stats.byAssignee.map((a) => (
          <View key={a.key} style={{ flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line2 }}>
            <Text style={{ flex: 1, color: colors.ink, fontWeight: '500' }}>{a.key}</Text>
            <Text style={s.muted}>{a.open} open · {a.count} total</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}
