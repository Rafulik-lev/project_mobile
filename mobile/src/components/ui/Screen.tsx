
import { SafeAreaView, StyleSheet, ViewProps } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

export function Screen({ children, style, ...rest }: ViewProps) {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: colors.bg },
        style,
      ]}
      {...rest}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
});
