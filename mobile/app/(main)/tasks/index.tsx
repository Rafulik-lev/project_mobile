import { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet, Pressable, Alert, Platform } from 'react-native';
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

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export default function TasksScreen() {
  const { currentTeamId, currentTeam } = useTeam();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { tasks, isLoading, refresh } = useTasks(currentTeamId);

  // Если команды нет вообще — предлагаем создать
  if (!currentTeamId) {
    return (
      <Screen>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: isDark ? '#9ca3af' : '#6b7280' }]}>
            У вас пока нет команд.
          </Text>
          <Button 
            title="Перейти к созданию команды" 
            onPress={() => router.push('/(main)/teams')} 
          />
        </View>
      </Screen>
    );
  }

  const getTasksByStatus = (status: TaskStatus) => tasks.filter(t => t.status === status);

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      await updateTask(taskId, { status });
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  const handleApprove = async (taskId: string) => {
    try {
      await approveTask(taskId);
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  const onExport = async () => {
    if (!currentTeamId) return;
    try {
      const blob = await exportTasks(currentTeamId);
      
      if (Platform.OS === 'web') {
        // В браузере скачиваем файл через создание ссылки
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tasks_${currentTeamId}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        // На телефоне для сохранения файла нужна библиотека expo-file-system и expo-sharing
        Alert.alert('Экспорт', 'На телефоне функция экспорта в разработке. Используйте веб-версию.');
      }
    } catch (e) {
      Alert.alert('Ошибка', errorMessage(e));
    }
  };

  return (
    <Screen>
      {/* Кастомная шапка */}
      <View style={[styles.header, { borderBottomColor: isDark ? '#374151' : '#e5e7eb' }]}>
        <Text style={[styles.teamName, { color: isDark ? '#fff' : '#111827' }]}>
          {currentTeam?.name || 'Задачи'}
        </Text>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={onExport} style={{ padding: 4 }}>
            <Text style={{ fontSize: 20 }}>📥</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(main)/tasks/create')} style={styles.addBtn}>
            <Text style={styles.addBtnText}>+ Задача</Text>
          </Pressable>
        </View>
      </View>

      {isLoading && !tasks.length ? <Spinner /> : (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.board} 
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} />}
        >
          {COLUMNS.map(col => {
            const colTasks = getTasksByStatus(col.id);
            return (
              <View key={col.id} style={[styles.column, { backgroundColor: isDark ? '#1f2937' : '#f3f4f6' }]}>
                <Text style={[styles.colTitle, { color: isDark ? '#9ca3af' : '#6b7280' }]}>{col.title} ({colTasks.length})</Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {colTasks.map(task => (
                    <TaskCard 
                      key={task.id} 
                      task={task} 
                      onPress={() => router.push(`/(main)/tasks/${task.id}`)} 
                      onChangeStatus={handleStatusChange}
                      onApprove={handleApprove}
                    />
                  ))}
                </ScrollView>
              </View>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  teamName: { fontSize: 18, fontWeight: '700', flex: 1 },
  addBtn: { backgroundColor: '#2563eb', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addBtnText: { color: '#fff', fontWeight: '600' },
  board: { padding: 16, gap: 16 },
  column: { width: 280, borderRadius: 12, padding: 12, maxHeight: '100%' },
  colTitle: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', marginBottom: 12 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  emptyText: { fontSize: 16, textAlign: 'center' },
});