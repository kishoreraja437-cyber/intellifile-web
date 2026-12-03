import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'LIGHT' | 'DARK';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'LIGHT',
  setTheme: () => {},
  toggleTheme: () => {},
});

/**
 * Provides IntelliFile's Light/Dark Dusky Aqua theme preference persisted in localStorage.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    localStorage.getItem('intellifile_theme') === 'DARK' ? 'DARK' : 'LIGHT'
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'DARK');
    localStorage.setItem('intellifile_theme', theme);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => setThemeState(mode);
  const toggleTheme = () => setThemeState((prev) => (prev === 'DARK' ? 'LIGHT' : 'DARK'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useThemeStore() {
  return useContext(ThemeContext);
}
