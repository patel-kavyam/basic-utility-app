const fs = require('node:fs');
const path = require('node:path');

/**
 * Normalizes an extension list to lowercase dotted strings (e.g. ['.png', '.jpg']).
 * @param {string[]} allowedExtensions
 * @returns {Set<string>}
 */
function normalizeExtensions(allowedExtensions = []) {
  const set = new Set();
  for (const ext of allowedExtensions) {
    if (typeof ext !== 'string') continue;
    const trimmed = ext.trim().toLowerCase();
    if (!trimmed) continue;
    set.add(trimmed.startsWith('.') ? trimmed : `.${trimmed}`);
  }
  return set;
}

/**
 * Builds metadata for a single file path.
 * @param {string} filePath
 * @returns {{ path: string, name: string, ext: string, size: number, dir: string } | null}
 */
function inspectFile(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return null;
    const resolved = path.resolve(filePath);
    return {
      path: resolved,
      name: path.basename(resolved),
      ext: path.extname(resolved).toLowerCase(),
      size: stat.size,
      dir: path.dirname(resolved)
    };
  } catch {
    return null;
  }
}

/**
 * Recursively expands dropped file and folder paths into deduplicated file records.
 * @param {string[]} inputPaths
 * @param {string[]} allowedExtensions
 * @returns {Array<{ path: string, name: string, ext: string, size: number, dir: string }>}
 */
function expandDroppedPaths(inputPaths = [], allowedExtensions = []) {
  const extFilter = normalizeExtensions(allowedExtensions);
  const seen = new Set();
  const results = [];

  function walk(targetPath) {
    if (typeof targetPath !== 'string' || !targetPath.trim()) return;
    const resolved = path.resolve(targetPath);

    let stat;
    try {
      stat = fs.statSync(resolved);
    } catch {
      return;
    }

    if (stat.isFile()) {
      if (seen.has(resolved)) return;
      const ext = path.extname(resolved).toLowerCase();
      if (extFilter.size > 0 && !extFilter.has(ext)) return;
      seen.add(resolved);
      results.push({
        path: resolved,
        name: path.basename(resolved),
        ext,
        size: stat.size,
        dir: path.dirname(resolved)
      });
      return;
    }

    if (stat.isDirectory()) {
      let entries;
      try {
        entries = fs.readdirSync(resolved, { withFileTypes: true });
      } catch {
        return;
      }

      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (entry.name === 'System Volume Information' || entry.name === '$RECYCLE.BIN') {
          continue;
        }
        walk(path.join(resolved, entry.name));
      }
    }
  }

  for (const p of inputPaths) {
    walk(p);
  }

  return results;
}

/**
 * Returns a non-colliding file path by appending " (1)", " (2)", etc. when needed.
 * Never overwrites an existing file.
 * @param {string} targetPath
 * @returns {string}
 */
function getUniquePath(targetPath) {
  const resolved = path.resolve(targetPath);
  if (!fs.existsSync(resolved)) return resolved;

  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const stem = path.basename(resolved, ext);

  let counter = 1;
  while (true) {
    const candidate = path.join(dir, `${stem} (${counter})${ext}`);
    if (!fs.existsSync(candidate)) {
      return candidate;
    }
    counter += 1;
  }
}

/**
 * Computes a safe, unique output path according to global output settings.
 * @param {{ inputPath: string, newExt?: string, settings: { outputMode?: string, outputFolder?: string, outputSuffix?: string }, batchOutputDir?: string }} params
 * @returns {string}
 */
function resolveOutputPath({ inputPath, newExt, settings = {}, batchOutputDir = '' }) {
  const sourceDir = path.dirname(inputPath);
  const origExt = path.extname(inputPath);
  const stem = path.basename(inputPath, origExt);

  let targetExt = origExt;
  if (typeof newExt === 'string' && newExt.trim()) {
    const cleaned = newExt.trim();
    targetExt = cleaned.startsWith('.') ? cleaned : `.${cleaned}`;
  }

  let baseDir = sourceDir;
  if (settings.outputMode === 'folder' && settings.outputFolder) {
    baseDir = settings.outputFolder;
  } else if (settings.outputMode === 'ask' && batchOutputDir) {
    baseDir = batchOutputDir;
  }

  const suffix = typeof settings.outputSuffix === 'string' ? settings.outputSuffix : '';
  const desiredPath = path.join(baseDir, `${stem}${suffix}${targetExt}`);

  fs.mkdirSync(baseDir, { recursive: true });
  return getUniquePath(desiredPath);
}

module.exports = {
  normalizeExtensions,
  inspectFile,
  expandDroppedPaths,
  getUniquePath,
  resolveOutputPath
};
