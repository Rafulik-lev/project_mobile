import type { ThemeColors } from '@/theme/colors';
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
import { useTheme, useThemedStyles } from '@/context/ThemeContext';

export default function LoginScreen() {
  const { login } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Ошибка', 'Введите логин и пароль');
      return;
    }

    setLoading(true);

    try {
      const token = await apiLogin(email.trim(), password);
      await login(token);
      router.replace('/(main)/teams');
    } catch (e: any) {
      Alert.alert('Ошибка входа', e.message ?? 'Не удалось войти');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen style={[styles.screen, { backgroundColor: colors.authBackground }]}>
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
            <Text style={[styles.title, { color: colors.text }]}>
              Логин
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
                  returnKeyType="next"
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
                  returnKeyType="done"
                  onSubmitEditing={onSubmit}
                  style={styles.input}
                />
              </View>

              <Button
                title="Войти"
                onPress={onSubmit}
                loading={loading}
                style={styles.submitButton}
                textStyle={styles.submitText}
              />
            </View>

            <Pressable
              onPress={() => router.push('/(auth)/register')}
              style={styles.linkContainer}
              hitSlop={8}
            >
              <Text style={[styles.linkText, { color: colors.textMuted }]}>
                Нет аккаунта?{' '}
              </Text>

              <Text style={[styles.linkText, styles.linkAccent]}>
                Зарегистрироваться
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
    paddingHorizontal: 40,
    paddingTop: 38,
    paddingBottom: 34,
    justifyContent: 'center',
  },

  title: {
    fontSize: 44,
    lineHeight: 54,
    fontWeight: '400',
    marginBottom: 38,
  },

  form: {
    width: '100%',
    gap: 18,
  },

  field: {
    gap: 7,
  },

  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },

  input: {
    minHeight: 54,
    backgroundColor: colors.inputBackground,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },

  submitButton: {
    minHeight: 54,
    marginTop: 58,
    borderRadius: 11,
    backgroundColor: colors.buttonPrimary,
  },

  submitText: {
    fontSize: 20,
    fontWeight: '500',
  },

  linkContainer: {
    marginTop: 20,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },

  linkText: {
    fontSize: 15,
  },

  linkAccent: {
    color: colors.link,
    fontWeight: '700',
  },
});