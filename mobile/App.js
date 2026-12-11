import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { api, getBaseUrl, loadBaseUrl } from './src/api';
import DashboardScreen from './src/screens/DashboardScreen';
import PhasesScreen from './src/screens/PhasesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TaskModal from './src/screens/TaskModal';
import TasksScreen from './src/screens/TasksScreen';
import { Button, colors } from './src/ui';

const TABS = [
  ['dashboard', 'Overview', '◫'],
  ['phases', 'Phases', '☰'],
  ['tasks', 'Tasks', '☑'],
  ['settings', 'Projects', '⚙'],
];

function Main() {
  const [tab, setTab] = useState('dashboard');
  const [meta, setMeta] = useState(null);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [phaseFilter, setPhaseFilter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | { task? }
  const [toast, setToast] = useState('');

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  const loadProjectData = useCallback(async (id) => {
    if (!id) { setTasks([]); setStats(null); return; }
    const [t, st, m] = await Promise.all([api.tasks({ project: id }), api.stats(id), api.meta()]);
    setTasks(t);
    setStats(st);
    setMeta(m);
  }, []);

  const bootstrap = useCallback(async () => {
    setError('');
    try {
      await loadBaseUrl();
      const [m, list] = await Promise.all([api.meta(), api.projects()]);
      setMeta(m);
      setProjects(list);
      const nextId = list.some((p) => p.id === projectId) ? projectId : list[0]?.id || '';
      setProjectId(nextId);
      if (nextId) await loadProjectData(nextId);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId, loadProjectData]);

  useEffect(() => { bootstrap(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const list = await api.projects();
      setProjects(list);
      await loadProjectData(projectId);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  };

  const selectProject = async (id) => {
    setProjectId(id);
    setPhaseFilter(null);
    setTab('dashboard');
    try { await loadProjectData(id); } catch (e) { setError(e.message); }
  };

  const openPhase = (phaseId) => {
    setPhaseFilter(phaseId);
    setTab('tasks');
  };

  const onTaskSaved = async (_saved, msg) => {
    setEditing(null);
    flash(msg);
    await onRefresh();
  };

  const project = projects.find((p) => p.id === projectId);

  return (
    <SafeAreaView style={st.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={st.header}>
        <View style={st.brandMark}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>PT</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={st.brand}>PhaseTrack</Text>
          {project && <Text style={st.sub} numberOfLines={1}>{project.id} · {project.name}</Text>}
        </View>
        {projectId && meta ? (
          <Pressable onPress={() => setEditing({})} style={st.addBtn} testID="new-task-btn">
            <Text style={st.addBtnText}>+ Task</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={st.center}><ActivityIndicator size="large" color={colors.accent} /></View>
        ) : error && !meta ? (
          <View style={st.center}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink, marginBottom: 6 }}>Cannot connect to server</Text>
            <Text style={{ color: colors.ink2, textAlign: 'center', marginBottom: 16 }}>{error} ({getBaseUrl()})</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Retry" onPress={bootstrap} />
              <Button title="Server settings" variant="secondary" onPress={() => { setError(''); setTab('settings'); }} />
            </View>
          </View>
        ) : (
          <>
            {tab === 'dashboard' && (
              <DashboardScreen project={project} stats={stats} refreshing={refreshing} onRefresh={onRefresh}
                onOpenTask={(t) => setEditing({ task: t })} onOpenPhase={openPhase} />
            )}
            {tab === 'phases' && (
              <PhasesScreen stats={stats} refreshing={refreshing} onRefresh={onRefresh} onOpenPhase={openPhase} />
            )}
            {tab === 'tasks' && meta && (
              <TasksScreen tasks={tasks} meta={meta} phaseFilter={phaseFilter} setPhaseFilter={setPhaseFilter}
                refreshing={refreshing} onRefresh={onRefresh} onOpenTask={(t) => setEditing({ task: t })} />
            )}
            {tab === 'settings' && (
              <SettingsScreen projects={projects} projectId={projectId} onSelectProject={selectProject} onReconnect={bootstrap} />
            )}
          </>
        )}
      </View>

      <View style={st.tabbar}>
        {TABS.map(([k, label, icon]) => {
          const active = tab === k;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={st.tab} testID={`tab-${k}`}>
              <Text style={[st.tabIcon, active && st.tabActive]}>{icon}</Text>
              <Text style={[st.tabLabel, active && st.tabActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {editing && meta && projectId ? (
        <TaskModal
          visible
          task={editing.task}
          defaultPhase={phaseFilter || 1}
          meta={meta}
          projectId={projectId}
          onClose={() => setEditing(null)}
          onSaved={onTaskSaved}
        />
      ) : null}

      {toast ? (
        <View style={st.toast}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '500' }}>{toast}</Text></View>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  brandMark: { width: 32, height: 32, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 16, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 12, color: colors.ink3 },
  addBtn: { backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  tabbar: {
    flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line,
    paddingVertical: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 2 },
  tabIcon: { fontSize: 18, color: colors.ink3 },
  tabLabel: { fontSize: 11, color: colors.ink3, fontWeight: '500' },
  tabActive: { color: colors.accent, fontWeight: '700' },
  toast: {
    position: 'absolute', bottom: 72, alignSelf: 'center', backgroundColor: colors.side,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10,
  },
});
