
import React, {
  createContext,
  useContext,
  useState,
  useMemo,
} from 'react';

import { useColorScheme } from 'react-native';
import { lightColors, darkColors, type ThemeColors } from '../theme/colors';

type Theme = 'light' | 'dark';

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
  colors: ThemeColors;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const systemTheme = useColorScheme();

  const [theme, setTheme] = useState<Theme>(
    systemTheme || 'light'
  );

  const toggleTheme = () => {
    setTheme((prev) =>
      prev === 'light' ? 'dark' : 'light'
    );
  };

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      colors: theme === 'dark' ? darkColors : lightColors,
    }),
    [theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);

  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }

  return ctx;
}

export function useThemedStyles<T>(createStyles: (colors: ThemeColors) => T) {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [colors, createStyles]);
}
