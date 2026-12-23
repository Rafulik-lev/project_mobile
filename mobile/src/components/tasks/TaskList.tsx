import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { FlatList, StyleSheet, Text, View, RefreshControl } from 'react-native';
import { TaskCard } from '@/components/tasks/TaskCard';
import type { TaskOut } from '@/types/task';

type Props = {
  tasks: TaskOut[];
  onRefresh?: () => void;
  refreshing?: boolean;
  onTaskPress?: (id: string) => void;
  emptyText?: string;
};

export function TaskList({ tasks, onRefresh, refreshing, onTaskPress, emptyText }: Props) {
  const styles = useThemedStyles(createStyles);
  if (!tasks.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{emptyText ?? 'Задач пока нет'}</Text>
      </View>
    );
  }
  return (
    <FlatList
      data={tasks}
      keyExtractor={(t) => t.id}
      renderItem={({ item }) => <TaskCard task={item} onPress={() => onTaskPress?.(item.id)} />}
      contentContainerStyle={styles.list}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    />
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  list: { padding: 16, gap: 12 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { color: colors.textMuted },
});