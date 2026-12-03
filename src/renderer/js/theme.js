const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let currentPreference = 'system';

/**
 * Resolves the effective theme ('dark' | 'light') from the stored preference.
 * @param {'system' | 'dark' | 'light'} pref
 * @returns {'dark' | 'light'}
 */
export function resolveTheme(pref = currentPreference) {
  if (pref === 'dark' || pref === 'light') return pref;
  return systemDarkQuery.matches ? 'dark' : 'light';
}

/**
 * Applies the theme preference to `<meta name="color-scheme">` and syncs the native Windows titlebar overlay.
 * @param {'system' | 'dark' | 'light'} pref
 */
export function applyTheme(pref = 'system') {
  currentPreference = pref === 'dark' || pref === 'light' ? pref : 'system';

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = currentPreference === 'system' ? 'light dark' : currentPreference;
  }

  const resolved = resolveTheme(currentPreference);
  document.documentElement.dataset.theme = resolved;

  if (window.appApi && typeof window.appApi.setTitleBarTheme === 'function') {
    window.appApi.setTitleBarTheme(resolved);
  }
}

/**
 * Initializes system theme change listeners.
 * @param {'system' | 'dark' | 'light'} initialPref
 */
export function initTheme(initialPref = 'system') {
  applyTheme(initialPref);
  systemDarkQuery.addEventListener('change', () => {
    if (currentPreference === 'system') {
      applyTheme('system');
    }
  });
}
