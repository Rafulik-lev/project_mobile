import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { AITaskDraft } from '@/types/ai';

export function AIDraftPreview({ draft }: { draft: AITaskDraft }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card>
      <Text style={styles.title}>{draft.title}</Text>
      {draft.description ? <Text style={styles.text}>{draft.description}</Text> : null}
      <Text style={styles.meta}>Дедлайн: {draft.deadline ?? '—'}</Text>
      <Text style={styles.meta}>Приоритет: {draft.priority}</Text>
      {draft.assignee_hint ? <Text style={styles.meta}>Исполнитель: {draft.assignee_hint}</Text> : null}
    </Card>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  text: { color: colors.text },
  meta: { color: colors.textMuted, fontSize: 13 },
});