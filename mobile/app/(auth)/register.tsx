import type { ThemeColors } from '@/theme/colors';
import { useThemedStyles } from '@/context/ThemeContext';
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
import { register, login as apiLogin } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';

export default function RegisterScreen() {
  const styles = useThemedStyles(createStyles);
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !fullName.trim() || !password) {
      Alert.alert('Ошибка', 'Заполните все поля');
      return;
    }

    setLoading(true);

    try {
      await register({
        email: email.trim(),
        full_name: fullName.trim(),
        password,
      });

      const token = await apiLogin(email.trim(), password);

      await login(token);

      router.replace('/(main)/teams');
    } catch (e: any) {
      Alert.alert(
        'Ошибка регистрации',
        e.message ?? 'Не удалось зарегистрироваться'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.title}>Регистрация</Text>

            <Text style={styles.subtitle}>
              Придумайте логин и пароль для аккаунта.
            </Text>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Логин</Text>

                <Input
                  placeholder="Введите логин"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Имя</Text>

                <Input
                  placeholder="Введите имя"
                  value={fullName}
                  onChangeText={setFullName}
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Пароль</Text>

                <Input
                  placeholder="Введите пароль"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  style={styles.input}
                />
              </View>

              <Button
                title="Зарегистрироваться"
                onPress={onSubmit}
                loading={loading}
                style={styles.submitButton}
                textStyle={styles.submitText}
              />
            </View>

            <Pressable
              onPress={() => router.back()}
              style={styles.linkContainer}
              hitSlop={8}
            >
              <Text style={styles.linkText}>
                Уже есть аккаунт?{' '}
              </Text>

              <Text style={styles.linkAccent}>
                Войти
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.authBackground,
  },

  flex: {
    flex: 1,
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },

  card: {
    width: '100%',
    maxWidth: 520,
    minHeight: 560,
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingHorizontal: 32,
    paddingTop: 34,
    paddingBottom: 34,
    justifyContent: 'center',
  },

  title: {
    color: colors.text,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '700',
  },

  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 2,
    marginBottom: 38,
  },

  form: {
    width: '100%',
    gap: 14,
  },

  field: {
    gap: 6,
  },

  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },

  input: {
    minHeight: 52,
    backgroundColor: colors.inputBackground,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 15,
    paddingVertical: 11,
    fontSize: 16,
  },

  submitButton: {
    minHeight: 54,
    marginTop: 54,
    borderRadius: 11,
    backgroundColor: colors.buttonPrimary,
  },

  submitText: {
    fontSize: 17,
    fontWeight: '600',
  },

  linkContainer: {
    marginTop: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },

  linkText: {
    color: colors.textMuted,
    fontSize: 15,
  },

  linkAccent: {
    color: colors.link,
    fontSize: 15,
    fontWeight: '700',
  },
});