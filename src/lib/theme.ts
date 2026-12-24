import { useCallback, useEffect, useState } from 'react';

export type IosThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'cronica_ios_theme_v1';

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function loadStoredThemeMode(): IosThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // ignore
  }
  return 'light';
}

export function applyThemeToDom(mode: IosThemeMode): boolean {
  const isDark = mode === 'dark' || (mode === 'system' && getSystemDark());
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#121614' : '#F4F2EC');
    }
  }
  return isDark;
}

export function useIosTheme() {
  const [mode, setModeState] = useState<IosThemeMode>(() => loadStoredThemeMode());
  const [isDark, setIsDark] = useState<boolean>(() => applyThemeToDom(loadStoredThemeMode()));

  useEffect(() => {
    setIsDark(applyThemeToDom(mode));
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setIsDark(applyThemeToDom('system'));
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [mode]);

  const toggleLightDark = useCallback(() => {
    setModeState((prev) => {
      const currentlyDark = prev === 'dark' || (prev === 'system' && getSystemDark());
      return currentlyDark ? 'light' : 'dark';
    });
  }, []);

  return {
    mode,
    isDark,
    setMode: setModeState,
    toggleLightDark,
  };
}
