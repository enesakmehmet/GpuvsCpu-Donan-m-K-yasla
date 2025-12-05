import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS as GLOBAL_COLORS } from '../constants/theme';

const BASE_DARK_COLORS = { ...GLOBAL_COLORS };

const LIGHT_COLORS = {
  ...BASE_DARK_COLORS,
  primary: '#4F46E5',        // Slightly darker indigo for light mode
  primaryLight: '#6366F1',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceLight: '#F1F5F9',
  surfaceHover: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  borderLight: '#CBD5E1',
  gradientStart: '#F1F5F9',
  gradientEnd: '#E2E8F0',
};

const THEME_KEY = 'theme_mode_v1';

const ThemeContext = createContext({
  theme: 'dark',
  colors: GLOBAL_COLORS,
  toggleTheme: () => { },
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark');
  const [ready, setReady] = useState(false);
  const [colors, setColors] = useState(BASE_DARK_COLORS);

  const applyPalette = (mode) => {
    if (mode === 'light') {
      Object.assign(GLOBAL_COLORS, LIGHT_COLORS);
      setColors({ ...LIGHT_COLORS });
    } else {
      Object.assign(GLOBAL_COLORS, BASE_DARK_COLORS);
      setColors({ ...BASE_DARK_COLORS });
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_KEY);
        const nextTheme = stored === 'light' || stored === 'dark' ? stored : 'dark';
        applyPalette(nextTheme);
        setTheme(nextTheme);
      } catch (e) {
        // ignore
      } finally {
        setReady(true);
      }
    };

    load();
  }, []);

  const toggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyPalette(next);
    try {
      await AsyncStorage.setItem(THEME_KEY, next);
    } catch (e) {
      // ignore
    }
  };

  if (!ready) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
