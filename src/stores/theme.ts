import { defineStore } from 'pinia';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'eel:theme';

export const useThemeStore = defineStore('theme', {
  state: () => ({
    mode: (localStorage.getItem(STORAGE_KEY) as ThemeMode) || 'light',
  }),
  actions: {
    setTheme(mode: ThemeMode) {
      this.mode = mode;
      localStorage.setItem(STORAGE_KEY, mode);
      document.documentElement.dataset.theme = mode;
      document.documentElement.style.colorScheme = mode;
      document.body.classList.toggle('dark', mode === 'dark');
    },
    toggle() {
      this.setTheme(this.mode === 'light' ? 'dark' : 'light');
    },
  },
});
