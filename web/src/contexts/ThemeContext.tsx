import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ThemeProvider as MuiThemeProvider, Theme } from '@mui/material/styles';
import { lightTheme, darkTheme, createRTLTheme } from '@/styles/theme';

type ThemeMode = 'light' | 'dark';
type Direction = 'ltr' | 'rtl';

interface ThemeContextType {
  mode: ThemeMode;
  direction: Direction;
  theme: Theme;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  toggleDirection: () => void;
  setDirection: (direction: Direction) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeContextProviderProps {
  children: ReactNode;
}

export const ThemeContextProvider: React.FC<ThemeContextProviderProps> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [direction, setDirectionState] = useState<Direction>('ltr');

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedMode = localStorage.getItem('themeMode') as ThemeMode;
    const savedDirection = localStorage.getItem('themeDirection') as Direction;
    
    if (savedMode) {
      setModeState(savedMode);
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setModeState(prefersDark ? 'dark' : 'light');
    }

    if (savedDirection) {
      setDirectionState(savedDirection);
    } else {
      // Check if the page language is Arabic
      const htmlLang = document.documentElement.lang;
      if (htmlLang === 'ar') {
        setDirectionState('rtl');
      }
    }
  }, []);

  // Update document attributes when theme changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.setAttribute('dir', direction);
    document.documentElement.lang = direction === 'rtl' ? 'ar' : 'en';
  }, [mode, direction]);

  const toggleMode = () => {
    const newMode = mode === 'light' ? 'dark' : 'light';
    setModeState(newMode);
    localStorage.setItem('themeMode', newMode);
  };

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
    localStorage.setItem('themeMode', newMode);
  };

  const toggleDirection = () => {
    const newDirection = direction === 'ltr' ? 'rtl' : 'ltr';
    setDirectionState(newDirection);
    localStorage.setItem('themeDirection', newDirection);
  };

  const setDirection = (newDirection: Direction) => {
    setDirectionState(newDirection);
    localStorage.setItem('themeDirection', newDirection);
  };

  // Get the appropriate theme based on mode and direction
  const getTheme = (): Theme => {
    const baseTheme = mode === 'light' ? lightTheme : darkTheme;
    return direction === 'rtl' ? createRTLTheme(baseTheme) : baseTheme;
  };

  const theme = getTheme();

  const value: ThemeContextType = {
    mode,
    direction,
    theme,
    toggleMode,
    setMode,
    toggleDirection,
    setDirection,
  };

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={theme}>
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeContextProvider');
  }
  return context;
};