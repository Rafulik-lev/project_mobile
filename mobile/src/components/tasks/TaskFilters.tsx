import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { TaskStatus } from '@/types/task';
import { statusLabel } from '@/lib/format';

const statuses: TaskStatus[] = ['todo', 'in_progress', 'done', 'blocked'];

export function TaskFilters({ value, onChange }: { value?: TaskStatus; onChange: (s?: TaskStatus) => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Pressable onPress={() => onChange(undefined)} style={[styles.chip, !value && styles.active]}>
        <Text style={[styles.chipText, !value && styles.activeText]}>Все</Text>
      </Pressable>
      {statuses.map((s) => (
        <Pressable key={s} onPress={() => onChange(s)} style={[styles.chip, value === s && styles.active]}>
          <Text style={[styles.chipText, value === s && styles.activeText]}>{statusLabel[s]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  active: { backgroundColor: colors.buttonPrimary, borderColor: colors.buttonPrimary },
  chipText: { color: colors.text, fontSize: 13 },
  activeText: { color: colors.buttonText, fontWeight: '600' },
});