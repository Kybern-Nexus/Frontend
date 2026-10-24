'use client';
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
type ThemeMode = 'light' | 'dark' | 'system';
interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener('martsplaza-theme', notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener('martsplaza-theme', notify);
  };
}
function themeSnapshot(): ThemeMode {
  try {
    const value = localStorage.getItem('martsplaza-appearance');
    return value === 'dark' || value === 'light' ? value : 'system';
  } catch {
    return 'system';
  }
}
function subscribeSystem(notify: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, themeSnapshot, () => 'system' as ThemeMode);
  const systemDark = useSyncExternalStore(
    subscribeSystem,
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );
  const resolvedTheme = theme === 'dark' || (theme === 'system' && systemDark) ? 'dark' : 'light';
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.appearance = theme;
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme, theme]);
  const setTheme = (mode: ThemeMode) => {
    try {
      localStorage.setItem('martsplaza-appearance', mode);
      window.dispatchEvent(new Event('martsplaza-theme'));
    } catch {
      /* Storage may be unavailable. */
    }
  };
  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used within a ThemeProvider');
  return value;
}
