import { useTheme } from '@/context/ThemeContext';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

export function Spinner() {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.link} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});