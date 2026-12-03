const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({
  theme: 'dark',            // 'system' | 'dark' | 'light'
  outputMode: 'alongside',  // 'alongside' | 'folder' | 'ask'
  outputFolder: '',
  outputSuffix: '_converted',
  pinnedTools: ['sample-tool'],
  categoryOrder: []
});

const VALID_THEMES = new Set(['system', 'dark', 'light']);
const VALID_OUTPUT_MODES = new Set(['alongside', 'folder', 'ask']);

/**
 * Sanitizes and merges a partial settings object against the canonical defaults.
 * @param {Record<string, unknown>} raw
 * @returns {typeof DEFAULT_SETTINGS}
 */
function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};

  const theme = VALID_THEMES.has(input.theme) ? input.theme : DEFAULT_SETTINGS.theme;
  const outputMode = VALID_OUTPUT_MODES.has(input.outputMode)
    ? input.outputMode
    : DEFAULT_SETTINGS.outputMode;
  const outputFolder = typeof input.outputFolder === 'string' ? input.outputFolder.trim() : '';
  const outputSuffix =
    typeof input.outputSuffix === 'string'
      ? input.outputSuffix.replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
      : DEFAULT_SETTINGS.outputSuffix;

  const pinnedTools = Array.isArray(input.pinnedTools)
    ? [...new Set(input.pinnedTools.filter((id) => typeof id === 'string' && id.trim()))]
    : [...DEFAULT_SETTINGS.pinnedTools];

  const categoryOrder = Array.isArray(input.categoryOrder)
    ? [...new Set(input.categoryOrder.filter((c) => typeof c === 'string' && c.trim()))]
    : [...DEFAULT_SETTINGS.categoryOrder];

  return {
    theme,
    outputMode,
    outputFolder,
    outputSuffix,
    pinnedTools,
    categoryOrder
  };
}

/**
 * Creates a JSON-backed settings store inside the given directory.
 * @param {string} userDataPath
 */
function createSettingsStore(userDataPath) {
  const filePath = path.join(userDataPath, 'settings.json');
  let cache = null;

  function load() {
    if (cache) return { ...cache, pinnedTools: [...cache.pinnedTools] };

    try {
      if (fs.existsSync(filePath)) {
        const rawText = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(rawText);
        cache = normalizeSettings(parsed);
      } else {
        cache = normalizeSettings({});
        persist(cache);
      }
    } catch {
      cache = normalizeSettings({});
    }

    return { ...cache, pinnedTools: [...cache.pinnedTools] };
  }

  function persist(settingsObj) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(settingsObj, null, 2), 'utf8');
    fs.renameSync(tempPath, filePath);
  }

  function get() {
    return load();
  }

  function update(partial) {
    const current = load();
    const next = normalizeSettings({ ...current, ...(partial && typeof partial === 'object' ? partial : {}) });
    cache = next;
    persist(next);
    return { ...next, pinnedTools: [...next.pinnedTools] };
  }

  function getFilePath() {
    return filePath;
  }

  return {
    get,
    update,
    getFilePath
  };
}

module.exports = {
  DEFAULT_SETTINGS,
  normalizeSettings,
  createSettingsStore
};
