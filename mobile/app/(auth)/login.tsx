
import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { router } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

import { login as apiLogin } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const { colors } = useTheme();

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
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Войдите в свой аккаунт
            </Text>

            <View style={styles.form}>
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

              <Button
                title={loading ? 'Входим...' : 'Войти'}
                onPress={onSubmit}
                loading={loading}
              />
            </View>

            <Pressable
              onPress={() => router.push('/(auth)/register')}
              style={styles.linkContainer}
            >
              <Text style={{ color: colors.textMuted }}>
                Нет аккаунта?{' '}
                <Text style={{ color: colors.primary, fontWeight: '700' }}>
                  Зарегистрироваться
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  container: {
    paddingHorizontal: 28,
    paddingVertical: 36,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
  },
  form: {
    width: '100%',
    gap: 16,
  },
  linkContainer: {
    marginTop: 24,
    padding: 8,
  },
});
