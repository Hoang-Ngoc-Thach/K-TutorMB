import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'light' | 'dark';
export const THEME_KEY = 'ktutor_theme_mode';

const palettes = {
  light: { background: '#F4F7FB', surface: '#FFFFFF', elevated: '#F7F9F8', text: '#172E2A', muted: '#74817E', border: '#E7ECE9', primary: '#176B57', accent: '#16836B' },
  dark: { background: '#0F1715', surface: '#1B2A26', elevated: '#16221F', text: '#ECF4F1', muted: '#A9BBB4', border: '#293C36', primary: '#34D399', accent: '#34D399' },
} as const;
export type ThemeColors = (typeof palettes)[ThemeMode];

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
let activeThemeMode: ThemeMode = 'light';

export function getActiveThemeMode() { return activeThemeMode; }

export function ThemeProvider({ children }: PropsWithChildren) {
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(THEME_KEY)
      .then((stored) => {
        if (!active) return;
        const nextMode: ThemeMode = stored === 'dark' ? 'dark' : 'light';
        activeThemeMode = nextMode;
        setModeState(nextMode);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const setMode = useCallback(async (nextMode: ThemeMode) => {
    activeThemeMode = nextMode;
    setModeState(nextMode);
    try {
      await SecureStore.setItemAsync(THEME_KEY, nextMode);
    } catch {
      // Keep the current theme active if the platform store is temporarily unavailable.
    }
  }, []);
  const value = useMemo(() => ({ mode, isDark: mode === 'dark', colors: palettes[mode], setMode }), [mode, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used inside ThemeProvider');
  return context;
}

export function useThemeRefresh() {
  useAppTheme();
}

function colorChannels(color: string) {
  const hex = color.replace('#', '');
  if (hex.length === 3) return Array.from(hex, (channel) => parseInt(channel + channel, 16));
  if (hex.length === 6) return [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
  return null;
}

function luminance(color: string) {
  const channels = colorChannels(color);
  if (!channels) return 0;
  const normalized = channels.map((channel) => channel / 255);
  return normalized.reduce((sum, channel) => sum + channel, 0) / 3;
}

function saturation(color: string) {
  const channels = colorChannels(color);
  if (!channels) return 0;
  return Math.max(...channels) - Math.min(...channels);
}

function themeStyle(value: unknown, styleName?: string): unknown {
  if (Array.isArray(value)) return value.map((entry) => themeStyle(entry, styleName));
  if (!value || typeof value !== 'object') return value;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === 'string' && child.startsWith('#') && getActiveThemeMode() === 'dark') {
      const light = luminance(child);
      const vivid = saturation(child);
      if (key === 'backgroundColor') {
        if (styleName === 'screen' || styleName === 'safe' || styleName === 'root') result[key] = '#0F1715';
        else if (light > 0.88 && vivid < 35) result[key] = '#1B2A26';
        else if (light > 0.65 && vivid < 55) result[key] = '#16221F';
        else if (light > 0.65) result[key] = '#223831';
        else result[key] = child;
      } else if (key === 'borderColor') {
        result[key] = light > 0.4 && vivid < 80 ? '#293C36' : child;
      } else if (key === 'color') {
        if (light > 0.94 && vivid < 25) result[key] = '#ECF4F1';
        else if (vivid > 75 && child.toLowerCase() !== '#176b57') result[key] = child;
        else if (vivid > 30) result[key] = '#34D399';
        else if (light < 0.48) result[key] = '#ECF4F1';
        else result[key] = '#A9BBB4';
      } else result[key] = child;
    } else {
      result[key] = themeStyle(child, key);
    }
  }
  return result;
}

export function createThemedStyles<T extends Record<string, unknown>>(styles: T): T {
  return new Proxy(styles, {
    get(target, property, receiver) {
      return themeStyle(Reflect.get(target, property, receiver), String(property)) as T[keyof T];
    },
  });
}
