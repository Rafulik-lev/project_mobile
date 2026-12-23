import { Pressable, Text, View, StyleSheet, Platform } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { TaskOut, TaskStatus } from '@/types/task';
import { formatDeadline, priorityLabel } from '@/lib/format';
import { useTheme } from '@/context/ThemeContext';

const priorityColor: Record<string, string> = {
  low: '#10b981',
  medium: '#f59e0b',
  high: '#ef4444',
};

const statusInfo: Record<string, { label: string; color: string }> = {
  todo: { label: 'К выполнению', color: '#64748b' },
  in_progress: { label: 'В работе', color: '#2563eb' },
  done: { label: 'Готово', color: '#10b981' },
};

type Props = {
  task: TaskOut;
  onPress?: () => void;
  onChangeStatus?: (taskId: string, status: TaskStatus) => void;
  onApprove?: (id: string) => void;
};

export function TaskCard({
  task,
  onPress,
  onChangeStatus,
  onApprove,
}: Props) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const isOverdue =
    !!task.deadline &&
    new Date(task.deadline) < new Date() &&
    task.status !== 'done';

  const myId =
    Platform.OS === 'web' && typeof localStorage !== 'undefined'
      ? localStorage.getItem('userId')
      : null;

  const myApproval = task.approvals?.find(
    approval => approval.user_id === myId,
  );
  const currentStatusInfo = statusInfo[task.status] || {
  label: 'Неизвестный статус',
  color: '#64748b',
};

  const colors = {
    background: isDark ? '#1f2937' : '#ffffff',
    text: isDark ? '#f9fafb' : '#111827',
    muted: isDark ? '#9ca3af' : '#6b7280',
    border: isDark ? '#374151' : '#e5e7eb',
  };

  return (
    <Pressable onPress={onPress}>
      <Card
        style={[
          styles.card,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Статус и приоритет */}
        <View style={styles.topRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: statusInfo[task.status].color },
            ]}
          />

          <Text
            style={[
              styles.statusText,
              { color: statusInfo[task.status].color },
            ]}
            numberOfLines={1}
          >
            {statusInfo[task.status].label}
          </Text>

          {task.scope === 'global' && (
            <Text style={styles.globalIcon}>🌍</Text>
          )}
        </View>

        {/* Название */}
        <Text
          style={[styles.title, { color: colors.text }]}
          numberOfLines={3}
        >
          {task.title}
        </Text>

        {/* Описание */}
        {task.description ? (
          <Text
            style={[styles.description, { color: colors.muted }]}
            numberOfLines={3}
          >
            {task.description}
          </Text>
        ) : (
          <Text style={[styles.noDescription, { color: colors.muted }]}>
            Без описания
          </Text>
        )}

        {/* Срок */}
        <View style={styles.deadlineRow}>
          <Text style={styles.deadlineIcon}>◷</Text>

          <Text
            style={[
              styles.deadline,
              { color: isOverdue ? '#ef4444' : colors.muted },
            ]}
            numberOfLines={1}
          >
            {formatDeadline(task.deadline)}
          </Text>
        </View>

        {/* Приоритет */}
        <View style={styles.priorityRow}>
          <Badge
            label={priorityLabel[task.priority]}
            color={priorityColor[task.priority]}
          />
        </View>

        {/* Действия */}
        <View style={[styles.actions, { borderTopColor: colors.border }]}>
          {task.status === 'todo' && (
            <Button
              title="▶ В работу"
              variant="ghost"
              onPress={() => onChangeStatus?.(task.id, 'in_progress')}
            />
          )}

          {task.status === 'in_progress' && (
            <Button
              title="✓ Завершить"
              variant="ghost"
              onPress={() => onChangeStatus?.(task.id, 'done')}
            />
          )}

          {task.status === 'done' && (
            <Button
              title="↩ Вернуть"
              variant="ghost"
              onPress={() => onChangeStatus?.(task.id, 'todo')}
            />
          )}
        </View>

        {/* Подтверждение глобальной задачи */}
        {!task.is_approved &&
          task.approvals &&
          task.approvals.length > 0 && (
            <View style={styles.approval}>
              <Badge
                label={`Голосование: ${task.approvals.filter(a => a.is_approved).length}/${task.approvals.length}`}
                color="#f59e0b"
              />

              {(!myApproval || !myApproval.is_approved) && onApprove && (
                <Button
                  title="✓ Подтвердить"
                  variant="ghost"
                  onPress={() => onApprove(task.id)}
                />
              )}
            </View>
          )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    minHeight: 220,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
  },

  globalIcon: {
    fontSize: 13,
  },

  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    minHeight: 40,
  },

  description: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 7,
    minHeight: 34,
  },

  noDescription: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 7,
    minHeight: 34,
  },

  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
  },

  deadlineIcon: {
    fontSize: 15,
    color: '#9ca3af',
  },

  deadline: {
    flex: 1,
    fontSize: 11,
  },

  priorityRow: {
    alignItems: 'flex-start',
    marginTop: 10,
  },

  actions: {
    borderTopWidth: 1,
    marginTop: 10,
    paddingTop: 7,
  },

  approval: {
    gap: 8,
    marginTop: 8,
  },
});
