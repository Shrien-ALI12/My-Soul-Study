export const THEME_STORAGE_KEY = 'shery_theme';

export function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Use the light default when storage is unavailable. */ }
  return 'light';
}

export function applyTheme(theme) {
  const dark = theme === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1f1730' : '#fff5f3');
  try { localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light'); }
  catch { /* Updating the page must not depend on a successful storage write. */ }
}
