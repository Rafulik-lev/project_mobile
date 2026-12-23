import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTeam } from '@/context/TeamContext';

export function TeamPicker() {
  const styles = useThemedStyles(createStyles);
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

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  active: { backgroundColor: colors.buttonPrimary, borderColor: colors.buttonPrimary },
  text: { color: colors.text, fontSize: 13 },
  activeText: { color: colors.buttonText, fontWeight: '600' },
});