import { useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { Button, Chips, colors, s } from '../ui';

const EMPTY = {
  name: '', phase_id: 1, assigned_to: '', priority: 'Medium', start_date: '', due_date: '',
  actual_completion: '', progress: 0, status: 'Not Started', dependencies: '',
  testing_status: 'Pending', build_version: '', approval_status: 'Pending',
  deliverables: [], remarks: '', task_id: '',
};

const PROGRESS_STEPS = [0, 10, 25, 50, 75, 90, 100];

export default function TaskModal({ visible, task, defaultPhase, meta, projectId, onClose, onSaved }) {
  const isEdit = !!task?.id;
  const [form, setForm] = useState(() => (isEdit
    ? {
      ...EMPTY, ...task,
      dependencies: (task.dependencies || []).join(', '),
      actual_completion: task.actual_completion || '',
      start_date: task.start_date || '',
      due_date: task.due_date || '',
      build_version: task.build_version || '',
      remarks: task.remarks || '',
      assigned_to: task.assigned_to || '',
    }
    : { ...EMPTY, phase_id: defaultPhase || 1 }));
  const [phasePickerOpen, setPhasePickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const selectedPhase = meta.phases.find((p) => p.id === Number(form.phase_id));

  async function submit() {
    if (!form.name.trim()) { setError('Task name is required'); return; }
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      project_id: projectId,
      phase_id: Number(form.phase_id),
      progress: Number(form.progress),
      start_date: form.start_date.trim() || null,
      due_date: form.due_date.trim() || null,
      actual_completion: form.actual_completion.trim() || null,
    };
    if (isEdit) delete payload.task_id;
    try {
      const saved = isEdit ? await api.updateTask(task.id, payload) : await api.createTask(payload);
      onSaved(saved, isEdit ? 'Task updated' : `Created ${saved.task_id}`);
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  function confirmDelete() {
    const run = async () => {
      try {
        await api.deleteTask(task.id);
        onSaved(null, 'Task deleted');
      } catch (e) { setError(e.message); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete task ${task.task_id}?`)) run();
    } else {
      Alert.alert('Delete task', `Delete ${task.task_id}? This cannot be undone.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: run },
      ]);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>{isEdit ? task.task_id : 'New task'}</Text>
            <Text style={s.muted}>{projectId}</Text>
          </View>
          <Pressable onPress={onClose} style={{ padding: 8 }} testID="modal-close">
            <Text style={{ fontSize: 16, color: colors.ink2, fontWeight: '600' }}>Close</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {error ? (
            <View style={{ backgroundColor: '#fde8ea', padding: 12, borderRadius: 10 }}>
              <Text style={{ color: '#cc2e3d', fontSize: 13 }}>{error}</Text>
            </View>
          ) : null}

          <View>
            <Text style={s.label}>Task name *</Text>
            <TextInput style={s.input} value={form.name} onChangeText={set('name')} placeholder="Development activity" placeholderTextColor={colors.ink3} testID="field-name" />
          </View>

          <View>
            <Text style={s.label}>Development phase *</Text>
            <Pressable onPress={() => setPhasePickerOpen((o) => !o)} style={[s.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={{ color: colors.ink, flex: 1 }} numberOfLines={1}>
                {selectedPhase ? `${selectedPhase.code} — ${selectedPhase.name}` : 'Select phase'}
              </Text>
              <Text style={{ color: colors.ink3 }}>{phasePickerOpen ? '▲' : '▼'}</Text>
            </Pressable>
            {phasePickerOpen && (
              <View style={{ marginTop: 6, backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.line, maxHeight: 240 }}>
                <ScrollView nestedScrollEnabled>
                  {meta.phases.map((p) => {
                    const active = p.id === Number(form.phase_id);
                    return (
                      <Pressable key={p.id} onPress={() => { set('phase_id')(p.id); setPhasePickerOpen(false); }}
                        style={{ padding: 11, borderBottomWidth: 1, borderBottomColor: colors.line2, backgroundColor: active ? colors.accentSoft : colors.surface }}>
                        <Text style={{ color: active ? '#136a5e' : colors.ink, fontWeight: active ? '600' : '400' }}>
                          {p.code} — {p.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>

          {!isEdit && (
            <View>
              <Text style={s.label}>Task ID (optional)</Text>
              <TextInput style={s.input} value={form.task_id} onChangeText={set('task_id')} placeholder="Auto (TSK-0000)" placeholderTextColor={colors.ink3} />
            </View>
          )}

          <View>
            <Text style={s.label}>Assigned to</Text>
            <TextInput style={s.input} value={form.assigned_to} onChangeText={set('assigned_to')} placeholder="Responsible developer" placeholderTextColor={colors.ink3} />
          </View>

          <View>
            <Text style={s.label}>Priority</Text>
            <Chips options={meta.priorities} value={form.priority} onChange={set('priority')} />
          </View>

          <View>
            <Text style={s.label}>Status</Text>
            <Chips options={meta.statuses} value={form.status} onChange={set('status')} />
          </View>

          <View>
            <Text style={s.label}>Progress — {form.progress}%</Text>
            <Chips options={PROGRESS_STEPS} value={Number(form.progress)} onChange={set('progress')} getLabel={(n) => `${n}%`} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Start date</Text>
              <TextInput style={s.input} value={form.start_date} onChangeText={set('start_date')} placeholder="YYYY-MM-DD" placeholderTextColor={colors.ink3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Due date</Text>
              <TextInput style={s.input} value={form.due_date} onChangeText={set('due_date')} placeholder="YYYY-MM-DD" placeholderTextColor={colors.ink3} />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Actual completion</Text>
              <TextInput style={s.input} value={form.actual_completion} onChangeText={set('actual_completion')} placeholder="YYYY-MM-DD" placeholderTextColor={colors.ink3} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Build version</Text>
              <TextInput style={s.input} value={form.build_version} onChangeText={set('build_version')} placeholder="v1.0.0" placeholderTextColor={colors.ink3} />
            </View>
          </View>

          <View>
            <Text style={s.label}>Dependencies</Text>
            <TextInput style={s.input} value={form.dependencies} onChangeText={set('dependencies')} placeholder="TSK-0001, TSK-0002" placeholderTextColor={colors.ink3} />
          </View>

          <View>
            <Text style={s.label}>Testing status</Text>
            <Chips options={meta.testingStatuses} value={form.testing_status} onChange={set('testing_status')} />
          </View>

          <View>
            <Text style={s.label}>Approval status</Text>
            <Chips options={meta.approvalStatuses} value={form.approval_status} onChange={set('approval_status')} />
          </View>

          <View>
            <Text style={s.label}>Deliverables</Text>
            <Chips options={meta.deliverables} value={form.deliverables} onChange={set('deliverables')} multi />
          </View>

          <View>
            <Text style={s.label}>Remarks</Text>
            <TextInput style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} multiline value={form.remarks} onChangeText={set('remarks')} placeholder="Issues and additional information" placeholderTextColor={colors.ink3} />
          </View>

          <View style={{ gap: 10, marginTop: 4 }}>
            <Button title={saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'} onPress={submit} disabled={saving} />
            {isEdit && <Button title="Delete task" variant="danger" onPress={confirmDelete} />}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
