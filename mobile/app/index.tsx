import { useTheme } from '@/context/ThemeContext';

import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';

export default function Index() {
  const { colors } = useTheme();
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ backgroundColor: colors.bg, flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.link} size="large" />
      </View>
    );
  }

  return (
    <Redirect
      href={token ? '/(main)/teams' : '/(auth)/login'}
    />
  );
}
