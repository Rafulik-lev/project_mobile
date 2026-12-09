import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { ConflictItem } from '@/types/ai';

export function ConflictCard({ conflict }: { conflict: ConflictItem }) {
  return (
    <Card>
      <Text style={styles.name}>{conflict.full_name}</Text>
      <Text style={styles.message}>{conflict.message}</Text>
      <Text style={styles.meta}>Задачи: {conflict.task_ids.join(', ')}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 15, fontWeight: '700' },
  message: { color: '#b45309' },
  meta: { color: '#6b7280', fontSize: 12 },
});