import { StorageKey } from '#source/client/app/browser-storage';

export const THEME_START = `(() => { let theme = null; try { theme = localStorage.getItem('${StorageKey.THEME}'); } catch {} const isDark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = isDark ? 'dark' : 'light'; })();`;
