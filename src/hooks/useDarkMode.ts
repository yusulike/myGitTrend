import { useState, useEffect, useCallback } from 'react';

const THEME_KEY = 'mgt_theme';

export function useDarkMode() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved) return saved === 'dark';
      return true; // Default to dark gray theme
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (isDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem(THEME_KEY, 'dark');
        if (themeMeta) themeMeta.setAttribute('content', '#0e1116');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem(THEME_KEY, 'light');
        if (themeMeta) themeMeta.setAttribute('content', '#f8f8f7');
      }
    } catch (e) {
      console.warn('Failed to update theme in localStorage:', e);
    }
  }, [isDark]);

  const toggleDarkMode = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  return { isDark, toggleDarkMode };
}
