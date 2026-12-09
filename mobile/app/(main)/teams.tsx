import { useState } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, Pressable } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useTeam } from '@/context/TeamContext';
import { useTheme } from '@/context/ThemeContext';
import { createTeam } from '@/api/teams';
import { errorMessage } from '@/lib/errors';

export default function TeamsScreen() {
  const { teams, currentTeamId, selectTeam, refresh } = useTeam();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const textColor = isDark ? '#f9fafb' : '#111827';
  const mutedColor = isDark ? '#9ca3af' : '#6b7280';

  const [newTeamName, setNewTeamName] = useState('');
  const [creating, setCreating] = useState(false);

  const onCreateTeam = async () => {
    if (!newTeamName.trim()) return;
    setCreating(true);
    try {
      const newTeam = await createTeam({ name: newTeamName.trim() });
      setNewTeamName('');
      await refresh();
      selectTeam(newTeam.id);
      Alert.alert('Успех', 'Команда создана');
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: textColor }]}>Мои команды</Text>
        
        {teams.map(t => (
          <Pressable 
            key={t.id} 
            onPress={() => selectTeam(t.id)}
            style={[
              styles.teamCard, 
              { backgroundColor: isDark ? '#1f2937' : '#fff' },
              currentTeamId === t.id && { borderColor: '#2563eb', borderWidth: 2 }
            ]}
          >
            <Text style={[styles.teamName, { color: textColor }]}>{t.name}</Text>
            {currentTeamId === t.id && <Text style={{ color: '#2563eb', fontSize: 12, marginTop: 4 }}>Активна</Text>}
          </Pressable>
        ))}

        <View style={styles.createBox}>
          <Text style={[styles.label, { color: mutedColor, marginTop: 20 }]}>Создать новую команду</Text>
          <Input 
            placeholder="Название команды" 
            value={newTeamName} 
            onChangeText={setNewTeamName} 
          />
          <Button 
            title={creating ? 'Создаём...' : 'Создать'} 
            onPress={onCreateTeam} 
            loading={creating} 
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  teamCard: { padding: 16, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  teamName: { fontSize: 16, fontWeight: '600' },
  createBox: { marginTop: 24, gap: 8 },
  label: { fontSize: 14, fontWeight: '600' },
});