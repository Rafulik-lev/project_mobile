import type { ThemeColors } from '@/theme/colors';
import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Alert, StyleSheet, Switch, Pressable, Platform } from 'react-native';
import { router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useTeam } from '@/context/TeamContext';
import { useAI } from '@/hooks/useAI';
import { useTheme, useThemedStyles } from '@/context/ThemeContext';
import { createTask } from '@/api/tasks';
import { listMembers } from '@/api/teams';
import { errorMessage } from '@/lib/errors';
import type { MemberOut } from '@/types/team';
import type { TaskPriority } from '@/types/task';

const priorities: TaskPriority[] = ['low', 'medium', 'high'];

export default function CreateTaskScreen() {
  const { currentTeamId } = useTeam();
  const { parseTask, isLoading: aiLoading } = useAI();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const textColor = colors.text;
  const mutedColor = colors.textMuted;

  const [members, setMembers] = useState<MemberOut[]>([]);
  const [aiText, setAiText] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [isGlobal, setIsGlobal] = useState(false);

  // Состояние для дедлайна
  const [deadline, setDeadline] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (currentTeamId) listMembers(currentTeamId).then(setMembers).catch(() => {});
  }, [currentTeamId]);

  const onAiParse = async () => {
    if (!currentTeamId || !aiText.trim()) return;
    const result = await parseTask(currentTeamId, aiText.trim());
    if (result) {
      setTitle(result.title);
      setDescription(result.description);
      if (['low', 'medium', 'high'].includes(result.priority)) setPriority(result.priority as TaskPriority);

      if (result.deadline) {
        try {
          const d = new Date(result.deadline);
          if (!isNaN(d.getTime())) setDeadline(d);
        } catch (e) { console.log('Неверная дата от ИИ'); }
      }
    }
  };

  const onSave = async () => {
    if (!currentTeamId) return alert('Ошибка: команда не выбрана!');
    if (!title.trim()) return alert('Ошибка: введите заголовок задачи!');

    setSaving(true);
    try {
      await createTask({
        team_id: currentTeamId,
        title: title.trim(),
        description,
        priority,
        scope: isGlobal ? 'global' : 'local',
        deadline: deadline.toISOString(),
        assignee_ids: selectedAssignees,
      });
      router.replace('/(main)/tasks');
    } catch (e: any) {
      alert(`Ошибка сервера: ${errorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  // Форматирование для отображения
  const formattedDate = deadline.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const formattedTime = deadline.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  // Обработчик для веба (нативный инпут)
  const onWebDateChange = (e: any) => {
    const newDate = new Date(e.target.value);
    if (!isNaN(newDate.getTime())) {
      const updated = new Date(deadline);
      updated.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
      setDeadline(updated);
    }
  };

  const onWebTimeChange = (e: any) => {
    const [hours, minutes] = e.target.value.split(':');
    const updated = new Date(deadline);
    updated.setHours(parseInt(hours), parseInt(minutes));
    setDeadline(updated);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.aiBox}>
          <Text style={styles.aiTitle}>✨ ИИ-Помощник</Text>
          <Input placeholder="Опишите задачу текстом" value={aiText} onChangeText={setAiText} multiline />
          <Button title={aiLoading ? 'Думает...' : 'Распознать текст'} onPress={onAiParse} loading={aiLoading} variant="ghost" />
        </View>

        <Text style={[styles.label, { color: textColor }]}>Заголовок</Text>
        <Input value={title} onChangeText={setTitle} placeholder="Название" />

        <Text style={[styles.label, { color: textColor }]}>Описание</Text>
        <Input value={description} onChangeText={setDescription} placeholder="Описание" multiline />

        <Text style={[styles.label, { color: textColor }]}>Приоритет</Text>
        <View style={styles.row}>
          {priorities.map(p => (
            <Button key={p} title={p} variant={priority === p ? 'primary' : 'ghost'} onPress={() => setPriority(p)} />
          ))}
        </View>

        <View style={styles.rowBetween}>
          <Text style={{ color: textColor }}>Глобальная задача</Text>
          <Switch trackColor={{ false: colors.buttonGray, true: colors.buttonPrimary }} value={isGlobal} onValueChange={setIsGlobal} />
        </View>

        {/* БЛОК ВЫБОРА ДАТЫ */}
        <Text style={[styles.label, { color: textColor }]}>Дедлайн</Text>

        {Platform.OS === 'web' ? (
          // Для браузера используем стандартные HTML-инпуты
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <input
              type="date"
              value={deadline.toISOString().split('T')[0]}
              onChange={onWebDateChange}
              style={{ flex: 2, padding: 10, borderRadius: 8, border: `1px solid ${colors.inputBorder}`, fontSize: 16, backgroundColor: colors.inputBackground, color: textColor }}
            />
            <input
              type="time"
              value={deadline.toTimeString().slice(0, 5)}
              onChange={onWebTimeChange}
              style={{ flex: 1, padding: 10, borderRadius: 8, border: `1px solid ${colors.inputBorder}`, fontSize: 16, backgroundColor: colors.inputBackground, color: textColor }}
            />
          </View>
        ) : (
          // Для телефонов используем DateTimePicker
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={() => setShowDatePicker(true)} style={[styles.dateBtn, { borderColor: colors.inputBorder }]}>
              <Text style={{ color: textColor }}>📅 {formattedDate}</Text>
            </Pressable>
            <Pressable onPress={() => setShowTimePicker(true)} style={[styles.dateBtn, { borderColor: colors.inputBorder }]}>
              <Text style={{ color: textColor }}>⏰ {formattedTime}</Text>
            </Pressable>
          </View>
        )}

        {/* Модалки пикера для телефона */}
        {showDatePicker && Platform.OS !== 'web' && (
          <DateTimePicker
            value={deadline}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                const newDate = new Date(deadline);
                newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
                setDeadline(newDate);
              }
            }}
          />
        )}
        {showTimePicker && Platform.OS !== 'web' && (
          <DateTimePicker
            value={deadline}
            mode="time"
            display="default"
            onChange={(event, selectedDate) => {
              setShowTimePicker(Platform.OS === 'ios');
              if (selectedDate) {
                const newDate = new Date(deadline);
                newDate.setHours(selectedDate.getHours(), selectedDate.getMinutes());
                setDeadline(newDate);
              }
            }}
          />
        )}

        <Text style={[styles.label, { color: textColor }]}>Исполнители</Text>
        {members.map(m => (
          <View key={m.user_id} style={styles.assigneeRow}>
            <Text style={{ color: textColor }}>{m.full_name}</Text>
            <Switch trackColor={{ false: colors.buttonGray, true: colors.buttonPrimary }}
              value={selectedAssignees.includes(m.user_id)}
              onValueChange={() => setSelectedAssignees(prev =>
                prev.includes(m.user_id) ? prev.filter(id => id !== m.user_id) : [...prev, m.user_id]
              )}
            />
          </View>
        ))}

        <View style={{ marginTop: 20 }}>
          <Button title={saving ? 'Создаём...' : 'Создать задачу'} onPress={onSave} loading={saving} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  aiBox: { backgroundColor: colors.card, padding: 12, borderRadius: 8, gap: 8 },
  aiTitle: { fontSize: 16, fontWeight: '700', color: colors.link },
  label: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  assigneeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  dateBtn: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
});