import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { AssigneeSuggestion } from '@/types/ai';

export function AssigneeSuggestionCard({ suggestion }: { suggestion: AssigneeSuggestion }) {
  return (
    <Card>
      <Text style={styles.name}>{suggestion.full_name}</Text>
      <Text style={styles.reason}>{suggestion.reason}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 15, fontWeight: '700' },
  reason: { color: '#4b5563' },
});