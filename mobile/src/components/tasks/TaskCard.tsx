import { Pressable, Text, View, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { TaskOut, TaskStatus } from '@/types/task';
import { formatDeadline, priorityLabel } from '@/lib/format';
import { useTheme } from '@/context/ThemeContext';

const priorityColor: Record<string, string> = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };

type Props = {
  task: TaskOut;
  onPress?: () => void;
  onChangeStatus?: (taskId: string, status: TaskStatus) => void;
  onApprove?: (id: string) => void;
};

export function TaskCard({ task, onPress, onChangeStatus, onApprove }: Props) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== 'done';
  const myId = localStorage.getItem('userId');
  const myApproval = task.approvals?.find(a => a.user_id === myId);

  return (
    <Pressable onPress={onPress}>
      <Card style={{ backgroundColor: isDark ? '#1f2937' : '#fff' }}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: isDark ? '#fff' : '#111827' }]}>{task.title}</Text>
          {task.scope === 'global' && <Badge label="🌍" color="#8b5cf6" />}
        </View>
        
        {task.description ? (
          <Text style={[styles.desc, { color: isDark ? '#9ca3af' : '#4b5563' }]} numberOfLines={2}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text style={[styles.meta, isOverdue && styles.overdue]}>⏰ {formatDeadline(task.deadline)}</Text>
          <Badge label={priorityLabel[task.priority]} color={priorityColor[task.priority]} />
        </View>

        {/* Смена статуса */}
        <View style={styles.actions}>
          {task.status === 'todo' && <Button title="▶ В работу" variant="ghost" onPress={() => onChangeStatus?.(task.id, 'in_progress')} />}
          {task.status === 'in_progress' && <Button title="✔ Завершить" variant="ghost" onPress={() => onChangeStatus?.(task.id, 'done')} />}
          {task.status === 'done' && <Button title="↩ Вернуть" variant="ghost" onPress={() => onChangeStatus?.(task.id, 'todo')} />}
        </View>

        {/* Подтверждение глобальной задачи */}
        {!task.is_approved && task.approvals && task.approvals.length > 0 && (
          <View style={{ marginTop: 8 }}>
            <Badge label={`Голосование (${task.approvals.filter(a => a.is_approved).length}/${task.approvals.length})`} color="#f59e0b" />
            {(!myApproval || !myApproval.is_approved) && onApprove && (
              <Button title="✔ Подтвердить" variant="ghost" onPress={() => onApprove(task.id)} />
            )}
          </View>
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 16, fontWeight: '700', flex: 1 },
  desc: { fontSize: 13, marginTop: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  meta: { fontSize: 12, color: '#6b7280' },
  overdue: { color: '#ef4444', fontWeight: 'bold' },
  actions: { flexDirection: 'row', marginTop: 8, gap: 8 },
});