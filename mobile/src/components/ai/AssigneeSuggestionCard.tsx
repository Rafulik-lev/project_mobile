import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { AssigneeSuggestion } from '@/types/ai';

export function AssigneeSuggestionCard({ suggestion }: { suggestion: AssigneeSuggestion }) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card>
      <Text style={styles.name}>{suggestion.full_name}</Text>
      <Text style={styles.reason}>{suggestion.reason}</Text>
    </Card>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  reason: { color: colors.text },
});