import { useState } from 'react';
import { View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { login as apiLogin } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const textColor = isDark ? '#f9fafb' : '#111827';
  const linkColor = '#2563eb';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Ошибка', 'Введите email и пароль');
      return;
    }
    setLoading(true);
    try {
      const token = await apiLogin(email, password);
      await login(token);
      router.replace('/(main)/tasks');
    } catch (e: any) {
      Alert.alert('Ошибка входа', e.message ?? 'Не удалось войти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={styles.container}>
        <Text style={[styles.title, { color: textColor }]}>Вход</Text>
        
        <Input
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          placeholder="Пароль"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        
        <View style={{ marginTop: 8 }}>
          <Button title={loading ? 'Входим...' : 'Войти'} onPress={onSubmit} loading={loading} />
        </View>

        <Pressable onPress={() => router.push('/(auth)/register')} style={{ marginTop: 16 }}>
          <Text style={[styles.link, { color: linkColor }]}>Нет аккаунта? Зарегистрироваться</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  link: { textAlign: 'center', fontSize: 14 },
});