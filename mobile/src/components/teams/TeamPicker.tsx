import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTeam } from '@/context/TeamContext';

export function TeamPicker() {
  const { teams, currentTeamId, selectTeam } = useTeam();
  if (teams.length <= 1) return null;
  return (
    <View style={styles.row}>
      {teams.map((t) => (
        <Pressable key={t.id} onPress={() => selectTeam(t.id)} style={[styles.chip, currentTeamId === t.id && styles.active]}>
          <Text style={[styles.text, currentTeamId === t.id && styles.activeText]}>{t.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#d1d5db' },
  active: { backgroundColor: '#111827', borderColor: '#111827' },
  text: { color: '#374151', fontSize: 13 },
  activeText: { color: '#fff', fontWeight: '600' },
});