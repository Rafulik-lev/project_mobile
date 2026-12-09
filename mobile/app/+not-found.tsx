import { Link, Stack } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const textColor = isDark ? '#f9fafb' : '#111827';
  const mutedColor = isDark ? '#9ca3af' : '#6b7280';

  return (
    <>
      <Stack.Screen options={{ title: 'Ошибка', headerShown: false }} />
      <View style={[styles.container, { backgroundColor: isDark ? '#111827' : '#f9fafb' }]}>
        <Text style={styles.icon}>🤔</Text>
        <Text style={[styles.title, { color: textColor }]}>Страница не найдена</Text>
        <Text style={[styles.subtitle, { color: mutedColor }]}>
          Возможно, вы перешли по неверной ссылке или страница была удалена.
        </Text>
        
        <Link href="/(main)/tasks" asChild>
          <View style={{ width: '100%', marginTop: 20 }}>
            <Button title="Вернуться к задачам" />
          </View>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  icon: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 24, lineHeight: 22 },
});