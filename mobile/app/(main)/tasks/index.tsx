
import { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { TaskCard } from '@/components/tasks/TaskCard';
import { Button } from '@/components/ui/Button';

import { useTeam } from '@/context/TeamContext';
import { useTasks } from '@/hooks/useTasks';
import { useTheme } from '@/context/ThemeContext';

import { updateTask, approveTask, exportTasks } from '@/api/tasks';
import { errorMessage } from '@/lib/errors';
import type { TaskStatus } from '@/types/task';

const FILTERS: { id: string; title: string; status: TaskStatus | null }[] = [
  { id: 'all', title: 'Все', status: null },
  { id: 'todo', title: 'К выполнению', status: 'todo' },
  { id: 'in_progress', title: 'В работе', status: 'in_progress' },
  { id: 'done', title: 'Готово', status: 'done' },
];

export default function TasksScreen() {
  const { currentTeamId, currentTeam } = useTeam();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { tasks, isLoading, refresh } = useTasks(currentTeamId);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const colors = {
    background: isDark ? '#111827' : '#f9fafb',
    card: isDark ? '#1f2937' : '#ffffff',
    text: isDark ? '#f9fafb' : '#111827',
    muted: isDark ? '#9ca3af' : '#6b7280',
    border: isDark ? '#374151' : '#e5e7eb',
    input: isDark ? '#1f2937' : '#f3f4f6',
    blue: '#2563eb',
  };

  const filteredTasks = useMemo(() => {
    const selectedFilter = FILTERS.find(
      filter => filter.id === activeFilter,
    );

    return tasks.filter(task => {
      const matchesStatus =
        !selectedFilter?.status ||
        task.status === selectedFilter.status;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description || '').toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [tasks, activeFilter, search]);

  const counts = useMemo(() => ({
    all: tasks.length,
    todo: tasks.filter(task => task.status === 'todo').length,
    in_progress: tasks.filter(task => task.status === 'in_progress').length,
    done: tasks.filter(task => task.status === 'done').length,
  }), [tasks]);

  const handleStatusChange = async (
    taskId: string,
    status: TaskStatus,
  ) => {
    try {
      await updateTask(taskId, { status });
      await refresh();
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    }
  };

  const handleApprove = async (taskId: string) => {
    try {
      await approveTask(taskId);
      await refresh();
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    }
  };

  const onExport = async () => {
    if (!currentTeamId) return;

    try {
      const blob = await exportTasks(currentTeamId);

      if (Platform.OS === 'web') {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');

        a.href = url;
        a.download = `tasks_${currentTeamId}.csv`;
        a.click();

        window.URL.revokeObjectURL(url);
      } else {
        Alert.alert(
          'Экспорт',
          'На телефоне функция экспорта пока в разработке.',
        );
      }
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    }
  };

  if (!currentTeamId) {
    return (
      <Screen>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Пока нет команды
          </Text>

          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Создай команду или присоединись к существующей,
            чтобы управлять задачами.
          </Text>

          <Button
            title="Перейти к командам"
            onPress={() => router.push('/(main)/teams')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refresh}
            tintColor={colors.blue}
          />
        }
      >
        {/* Шапка */}
        <View style={styles.header}>
          <View style={styles.headerInfo}>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              МОЯ КОМАНДА
            </Text>

            <Text
              style={[styles.teamName, { color: colors.text }]}
              numberOfLines={1}
            >
              {currentTeam?.name || 'Мои задачи'}
            </Text>
          </View>

          <Pressable
            onPress={onExport}
            style={[
              styles.exportButton,
              { backgroundColor: colors.input },
            ]}
          >
            <Text style={styles.exportIcon}>↓</Text>
          </Pressable>
        </View>

        {/* Заголовок и создание задачи */}
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.pageTitle, { color: colors.text }]}>
              Задачи
            </Text>

            <Text style={[styles.pageSubtitle, { color: colors.muted }]}>
              Всего задач: {tasks.length}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/(main)/tasks/create')}
            style={styles.addButton}
          >
            <Text style={styles.addButtonText}>＋ Создать</Text>
          </Pressable>
        </View>

        {/* Поиск */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.input, borderColor: colors.border },
          ]}
        >
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Поиск задач..."
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Text style={[styles.clearSearch, { color: colors.muted }]}>
                ✕
              </Text>
            </Pressable>
          )}
        </View>

        {/* Фильтры */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map(filter => {
            const selected = activeFilter === filter.id;
            const count = counts[filter.id as keyof typeof counts];

            return (
              <Pressable
                key={filter.id}
                onPress={() => setActiveFilter(filter.id)}
                style={[
                  styles.filterButton,
                  {
                    backgroundColor: selected ? colors.blue : colors.card,
                    borderColor: selected ? colors.blue : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: selected ? '#ffffff' : colors.muted },
                  ]}
                >
                  {filter.title} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Список задач */}
        <View style={styles.listHeader}>
          <Text style={[styles.listTitle, { color: colors.text }]}>
            Список задач
          </Text>

          <Text style={[styles.listCount, { color: colors.muted }]}>
            {filteredTasks.length} шт.
          </Text>
        </View>

        {isLoading && tasks.length === 0 ? (
          <Spinner />
        ) : filteredTasks.length === 0 ? (
          <View
            style={[
              styles.emptyTasks,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={styles.emptyEmoji}>📋</Text>

            <Text style={[styles.emptyTaskTitle, { color: colors.text }]}>
              Задачи не найдены
            </Text>

            <Text style={[styles.emptyText, { color: colors.muted }]}>
              Попробуй изменить поиск или выбрать другой фильтр.
            </Text>
          </View>
        ) : (
          <View style={styles.taskGrid}>
            {filteredTasks.map(task => (
              <View key={task.id} style={styles.taskItem}>
                <TaskCard
                  task={task}
                  onPress={() =>
                    router.push(`/(main)/tasks/${task.id}`)
                  }
                  onChangeStatus={handleStatusChange}
                  onApprove={handleApprove}
                />
              </View>
            ))}
          </View>
        )}

        {/* Нижний отступ */}
        <View style={{ height: 20 }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },

  headerInfo: {
    flex: 1,
  },

  subtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },

  teamName: {
    fontSize: 18,
    fontWeight: '700',
  },

  exportButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },

  exportIcon: {
    fontSize: 25,
    fontWeight: '600',
  },

  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
  },

  pageSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },

  addButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },

  addButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  searchBox: {
    height: 48,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 18,
  },

  searchIcon: {
    fontSize: 23,
    color: '#9ca3af',
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
    outlineStyle: 'none',
  } as any,

  clearSearch: {
    fontSize: 17,
    paddingLeft: 8,
  },

  filters: {
    gap: 8,
    paddingBottom: 22,
  },

  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
  },

  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  listTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  listCount: {
    fontSize: 12,
  },

  taskGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },

  taskItem: {
    width: '48%',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 14,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
  },

  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },

  emptyTasks: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },

  emptyEmoji: {
    fontSize: 32,
  },

  emptyTaskTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
});
