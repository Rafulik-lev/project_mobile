import { useState } from 'react';
import { View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { register, login as apiLogin } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function RegisterScreen() {
  const { login } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const textColor = isDark ? '#f9fafb' : '#111827';
  const linkColor = '#2563eb';

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email || !fullName || !password) {
      Alert.alert('Ошибка', 'Заполните все поля');
      return;
    }
    setLoading(true);
    try {
      await register({ email, full_name: fullName, password });
      const token = await apiLogin(email, password);
      await login(token);
      router.replace('/(main)/tasks');
    } catch (e: any) {
      Alert.alert('Ошибка регистрации', e.message ?? 'Не удалось зарегистрироваться');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={styles.container}>
        <Text style={[styles.title, { color: textColor }]}>Регистрация</Text>
        
        <Input placeholder="Email" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <Input placeholder="Имя" value={fullName} onChangeText={setFullName} />
        <Input placeholder="Пароль" secureTextEntry value={password} onChangeText={setPassword} />
        
        <View style={{ marginTop: 8 }}>
          <Button title={loading ? 'Создаём...' : 'Зарегистрироваться'} onPress={onSubmit} loading={loading} />
        </View>
        
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={[styles.link, { color: linkColor }]}>Уже есть аккаунт? Войти</Text>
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