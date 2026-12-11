import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { getBaseUrl, setBaseUrl } from '../api';
import { Button, Card, ProgressBar, colors, s } from '../ui';

export default function SettingsScreen({ projects, projectId, onSelectProject, onReconnect }) {
  const [url, setUrl] = useState(getBaseUrl());
  const [savedMsg, setSavedMsg] = useState('');

  async function saveServer() {
    if (!url.trim()) return;
    await setBaseUrl(url.trim());
    setSavedMsg('Saved — reconnecting…');
    await onReconnect();
    setTimeout(() => setSavedMsg(''), 2000);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 90 }}>
      <Text style={s.h1}>Projects & server</Text>

      <View style={{ gap: 10 }}>
        <Text style={s.label}>Active project</Text>
        {projects.map((p) => {
          const active = p.id === projectId;
          return (
            <Pressable key={p.id} onPress={() => onSelectProject(p.id)}>
              <Card style={[active && { borderColor: colors.accent, borderWidth: 1.5 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={s.mono}>{p.id}</Text>
                  {active && <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>Selected</Text>}
                </View>
                <Text style={[s.h2, { marginTop: 2 }]}>{p.name}</Text>
                <Text style={[s.muted, { marginBottom: 8 }]}>{p.client || 'Internal'} · {p.completed_count}/{p.task_count} tasks done</Text>
                <ProgressBar value={p.progress} />
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ gap: 10 }}>
        <Text style={s.h2}>API server URL</Text>
        <Text style={s.muted}>Point this to the machine running the PhaseTrack server (port 4000).</Text>
        <TextInput style={s.input} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} placeholder="http://192.168.1.10:4000" placeholderTextColor={colors.ink3} />
        <Button title="Save & reconnect" onPress={saveServer} />
        {savedMsg ? <Text style={{ color: colors.accent, fontSize: 13 }}>{savedMsg}</Text> : null}
      </Card>
    </ScrollView>
  );
}
