import { View, Text, StyleSheet } from 'react-native';

type Props = { label: string; color?: string };

export function Badge({ label, color = '#6b7280' }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: `${color}20`, borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '600' },
});