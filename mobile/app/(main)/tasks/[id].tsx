import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, TextInput, Switch, Platform, Linking, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useTheme } from '@/context/ThemeContext';
import { useTeam } from '@/context/TeamContext';
import { useTasks } from '@/hooks/useTasks';
import { updateTask, addComment, getTaskComments, addSubtask, toggleSubtask, uploadAttachment } from '@/api/tasks';
import { errorMessage } from '@/lib/errors';
import { formatDeadline, priorityLabel, statusLabel } from '@/lib/format';
import type { TaskStatus, CommentOut } from '@/types/task';

const statuses: TaskStatus[] = ['todo', 'in_progress', 'done'];

export default function TaskDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentTeamId } = useTeam();
  const { colors } = useTheme();
  const { tasks, refresh } = useTasks(currentTeamId);

  const task = tasks.find(t => t.id === id);

  const [comments, setComments] = useState<CommentOut[]>([]);
  const [commentText, setCommentText] = useState('');
  const [sending, setSending] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  const loadComments = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getTaskComments(id);
      setComments(data || []);
    } catch (e) { console.log('Комментарии не загружены'); }
  }, [id]);

  useEffect(() => { loadComments(); }, [loadComments]);

  const onChangeStatus = async (status: TaskStatus) => {
    if (!id) return;
    try {
      await updateTask(id, { status });
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  // Редактирование заголовка и описания через Alert
  const onEdit = () => {
    Alert.prompt(
      'Редактировать заголовок',
      'Введите новое название задачи',
      async (newTitle) => {
        if (!newTitle || !newTitle.trim() || !id) return;
        try {
          await updateTask(id, { title: newTitle.trim() });
          refresh();
          Alert.alert('Успех', 'Заголовок обновлен');
        } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
      },
      'plain-text',
      task?.title
    );
  };

  const onSendComment = async () => {
    if (!id || !commentText.trim()) return;
    setSending(true);
    try {
      await addComment(id, commentText.trim());
      setCommentText('');
      await loadComments();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
    finally { setSending(false); }
  };

  const onAddSubtask = async () => {
    if (!newSubtask.trim() || !id) return;
    try {
      await addSubtask(id, newSubtask.trim());
      setNewSubtask('');
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  const onToggleSubtask = async (subtaskId: string) => {
    if (!id) return;
    try {
      await toggleSubtask(id, subtaskId);
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  const onPickFile = async () => {
    if (!id) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (result.canceled) return;

      const file = result.assets[0];
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const response = await fetch(file.uri);
        const blob = await response.blob();
        formData.append('file', blob, file.name);
      } else {
        formData.append('file', {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        } as any);
      }

      await uploadAttachment(id, formData);
      Alert.alert('Успех', 'Файл загружен');
      refresh();
    } catch (e) { Alert.alert('Ошибка', errorMessage(e)); }
  };

  if (!task) return <Screen><Text style={{ padding: 16 }}>Загрузка...</Text></Screen>;

  const textColor = colors.text;
  const mutedColor = colors.textMuted;
  const bgColor = colors.card;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Заголовок с кнопкой редактирования */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={[styles.title, { color: textColor, flex: 1 }]}>{task.title}</Text>
          <Pressable onPress={onEdit} style={{ padding: 4 }}>
            <Text style={{ fontSize: 20 }}>✏️</Text>
          </Pressable>
        </View>

        <Text style={[styles.desc, { color: mutedColor }]}>{task.description || 'Без описания'}</Text>

        <View style={styles.metaRow}>
          <Text style={[styles.meta, { color: mutedColor }]}>Дедлайн: {formatDeadline(task.deadline)}</Text>
          <Badge color={colors.priority[task.priority]?.text} label={priorityLabel[task.priority]} />
        </View>

        <Text style={[styles.label, { color: textColor }]}>Статус</Text>
        <View style={styles.row}>
          {statuses.map((s) => (
            <Button key={s} title={statusLabel[s]} variant={task.status === s ? 'primary' : 'ghost'} onPress={() => onChangeStatus(s)} />
          ))}
        </View>

        <Text style={[styles.label, { color: textColor }]}>Исполнители</Text>
        <Text style={{ color: mutedColor }}>{task.assignees?.map(a => a.full_name).join(', ') || 'Не назначены'}</Text>

        <Text style={[styles.label, { color: textColor }]}>Подзадачи</Text>
        {task.subtasks?.map(st => (
          <View key={st.id} style={styles.subtaskRow}>
            <Switch value={st.is_completed} onValueChange={() => onToggleSubtask(st.id)} />
            <Text style={{ color: textColor, textDecorationLine: st.is_completed ? 'line-through' : 'none' }}>{st.title}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1, color: textColor, backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}
            placeholder="Новая подзадача..."
            placeholderTextColor={colors.placeholder}
            value={newSubtask}
            onChangeText={setNewSubtask}
          />
          <Button title="+" onPress={onAddSubtask} />
        </View>

        <Text style={[styles.label, { color: textColor }]}>Файлы</Text>
        {task.attachments?.map(f => {
          const baseUrl = process.env.EXPO_PUBLIC_API_URL || '';
          const url = f.file_url.startsWith('http') ? f.file_url : `${baseUrl}${f.file_url}`;
          return (
            <Pressable key={f.id} onPress={() => Linking.openURL(url)} style={{ paddingVertical: 8 }}>
              <Text style={{ color: colors.link, textDecorationLine: 'underline' }}>📎 {f.filename}</Text>
            </Pressable>
          );
        })}
        <Button title="📎 Прикрепить файл" variant="ghost" onPress={onPickFile} />

        <Text style={[styles.label, { color: textColor, marginTop: 16 }]}>Комментарии</Text>
        {comments.length === 0 ? <Text style={{ color: mutedColor }}>Нет комментариев</Text> : (
          comments.map(c => (
            <View key={c.id} style={[styles.commentBox, { backgroundColor: bgColor }]}>
              <Text style={[styles.commentAuthor, { color: textColor }]}>{c.author_name || 'Пользователь'}</Text>
              <Text style={{ color: mutedColor }}>{c.text}</Text>
            </View>
          ))
        )}

        <TextInput
          style={[styles.input, { color: textColor, backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}
          placeholder="Написать комментарий..."
          placeholderTextColor={colors.placeholder}
          value={commentText}
          onChangeText={setCommentText}
          multiline
        />
        <Button title={sending ? 'Отправка...' : 'Отправить'} onPress={onSendComment} loading={sending} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700' },
  desc: { fontSize: 15, lineHeight: 22 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { fontSize: 13 },
  label: { fontSize: 15, fontWeight: '700', marginTop: 12 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  subtaskRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  commentBox: { padding: 10, borderRadius: 8, marginBottom: 8 },
  commentAuthor: { fontWeight: '600', fontSize: 13, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, minHeight: 80, textAlignVertical: 'top', marginTop: 8 },
});