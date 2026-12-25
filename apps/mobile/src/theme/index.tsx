import { DarkTheme, DefaultTheme, ThemeProvider as NavThemeProvider } from 'expo-router';
import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '@/stores/settings';

const light = {
  bg: '#F4F8FA',
  card: '#FFFFFF',
  cardAlt: '#F0F5F8',
  text: '#0B1B2B',
  muted: '#5B6B7B',
  border: '#E3EAF0',
  primary: '#0E7490',
  primaryText: '#FFFFFF',
  primarySoft: '#E0F3F7',
  accent: '#F59E0B',
  success: '#059669',
  successSoft: '#DCFCE7',
  danger: '#E11D48',
  dealer: '#7C3AED',
  dealerSoft: '#EDE9FE',
  imageBg: '#FFFFFF',
  overlay: 'rgba(11,27,43,0.55)',
};

const dark: typeof light = {
  bg: '#071017',
  card: '#0F1C26',
  cardAlt: '#142532',
  text: '#E8F1F7',
  muted: '#8FA3B5',
  border: '#1E3140',
  primary: '#22B8CF',
  primaryText: '#04141B',
  primarySoft: '#0E2A33',
  accent: '#FBBF24',
  success: '#34D399',
  successSoft: '#063A2A',
  danger: '#FB7185',
  dealer: '#A78BFA',
  dealerSoft: '#2A1F4A',
  imageBg: '#F5F8FA',
  overlay: 'rgba(0,0,0,0.7)',
};

export type Colors = typeof light;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

type ThemeCtx = { colors: Colors; isDark: boolean };
const Ctx = createContext<ThemeCtx>({ colors: light, isDark: false });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const mode = useSettings((s) => s.themeMode);
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const value = useMemo(() => ({ colors: isDark ? dark : light, isDark }), [isDark]);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    const c = value.colors;
    return { ...base, colors: { ...base.colors, background: c.bg, card: c.card, text: c.text, border: c.border, primary: c.primary } };
  }, [isDark, value.colors]);

  return (
    <Ctx.Provider value={value}>
      <NavThemeProvider value={navTheme}>{children}</NavThemeProvider>
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);
