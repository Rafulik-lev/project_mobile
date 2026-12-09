import { SafeAreaView, StyleSheet, ViewProps } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

export function Screen({ children, style, ...rest }: ViewProps) {
  const { theme } = useTheme();
  const bgColor = theme === 'dark' ? '#111827' : '#f9fafb';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }, style]} {...rest}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});