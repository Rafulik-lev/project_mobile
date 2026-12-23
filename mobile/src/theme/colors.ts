const base = {
  primary: '#4338CA',
  danger: '#FF0000',
  success: '#00FF1E',
  successText: '#2FC340',
  warning: '#FFD756',
  warningText: '#C7A434',
  bg: '#FFFFFF',
  card: '#E3F2FD',
  buttonBlue: '#64B5F6',
  buttonGray: '#8C8C8C',
  border: '#BBDEFB',
  text: '#111827',
  textMuted: '#475569',
  white: '#FFFFFF',
  black: '#000000',
  gradient: {
    start: '#E3F2FD',
    light: '#BBDEFB',
    middle: '#90CAF9',
    lighter: '#64B5F6',
    end: '#42A5F5',
  },
};

function palette(p: typeof base, dark: boolean) {
  const g = p.gradient;
  return {
    ...p,
    authBackground: dark ? p.bg : p.card,
    header: p.primary,
    headerText: p.white,
    tabBar: p.primary,
    tabActive: p.white,
    tabInactive: dark ? '#BBD5F5' : '#C7D2FE',
    buttonPrimary: p.primary,
    buttonText: p.white,
    dangerButtonText: p.black,
    link: dark ? '#A5B4FC' : p.primary,
    inputBackground: dark ? '#182334' : p.white,
    inputBorder: dark ? '#64748B' : p.buttonGray,
    placeholder: p.textMuted,
    notificationCard: p.buttonBlue,
    notificationText: p.text,
    projectLabel: p.buttonBlue,
    projectLabelText: p.text,
    projectGradient: [g.start, g.light, g.middle, g.lighter, g.end] as const,
    shadow: p.black,
    priority: {
      low: { dot: p.success, text: p.successText },
      medium: { dot: p.warning, text: p.warningText },
      high: { dot: p.danger, text: p.danger },
    },
  };
}

export const lightColors = palette(base, false);

export const darkColors = palette({
  ...base,
  primary: '#3730A3',
  danger: '#FF8080',
  success: '#22C55E',
  successText: '#4ADE80',
  warning: '#FACC15',
  warningText: '#FDE047',
  bg: '#111827',
  card: '#1F2937',
  buttonBlue: '#244B79',
  border: '#374151',
  text: '#F9FAFB',
  textMuted: '#CBD5E1',
  gradient: {
    start: '#1F2937',
    light: '#243853',
    middle: '#29466B',
    lighter: '#305280',
    end: '#365D91',
  },
}, true);

export type ThemeColors = typeof lightColors;
export const colors = lightColors;
