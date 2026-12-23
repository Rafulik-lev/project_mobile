import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { Text, View, StyleSheet } from 'react-native';
import { TaskCard } from '@/components/tasks/TaskCard';
import type { TaskOut } from '@/types/task';
import { statusLabel } from '@/lib/format';

export function KanbanColumn({ status, tasks, onTaskPress }: { status: string; tasks: TaskOut[]; onTaskPress?: (id: string) => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.col}>
      <Text style={styles.title}>{statusLabel[status as keyof typeof statusLabel] ?? status} ({tasks.length})</Text>
      {tasks.map((t) => <TaskCard key={t.id} task={t} onPress={() => onTaskPress?.(t.id)} />)}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  col: { width: 280, gap: 10 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 4 },
});