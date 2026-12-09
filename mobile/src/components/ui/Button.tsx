import { Pressable, Text, StyleSheet, ActivityIndicator } from 'react-native';

type Props = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'danger' | 'ghost';
};

export function Button({ title, onPress, disabled, loading, variant = 'primary' }: Props) {
  const bg = variant === 'danger' ? '#dc2626' : variant === 'ghost' ? 'transparent' : '#2563eb';
  const color = variant === 'ghost' ? '#2563eb' : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.base, { backgroundColor: bg, opacity: disabled || loading ? 0.6 : 1 }]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[styles.text, { color }]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center' },
  text: { fontSize: 16, fontWeight: '600' },
});