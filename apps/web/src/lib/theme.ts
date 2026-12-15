import { useSyncExternalStore } from 'react';

export type ThemePref = 'light' | 'dark' | 'system';
const KEY = 'booky-theme';
const listeners = new Set<() => void>();

export function getThemePref(): ThemePref {
  return (localStorage.getItem(KEY) as ThemePref) || 'system';
}

function apply(pref: ThemePref) {
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function setThemePref(pref: ThemePref) {
  localStorage.setItem(KEY, pref);
  apply(pref);
  for (const l of listeners) l();
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => apply(getThemePref()));

export function useTheme() {
  const pref = useSyncExternalStore((cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, getThemePref);
  const resolved = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  return { pref, resolved, setPref: setThemePref } as const;
}
