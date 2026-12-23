import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { ConflictItem } from '@/types/ai';

export function ConflictCard({ conflict }: { conflict: ConflictItem }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card>
      <Text style={styles.name}>{conflict.full_name}</Text>
      <Text style={styles.message}>{conflict.message}</Text>
      <Text style={styles.meta}>Задачи: {conflict.task_ids.join(', ')}</Text>
    </Card>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  message: { color: colors.warningText },
  meta: { color: colors.textMuted, fontSize: 12 },
});