const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);

const CONTEXT_MENU_KEY = 'HKCU\\Software\\Classes\\*\\shell\\UtilityStudio';

function getLaunchCommand(app) {
  if (app.isPackaged) {
    return `"${process.execPath}" "%1"`;
  }
  const appRoot = path.resolve(__dirname, '..', '..');
  return `"${process.execPath}" "${appRoot}" "%1"`;
}

async function registerExplorerContextMenu(app) {
  if (process.platform !== 'win32') {
    return { ok: false, message: 'Windows only' };
  }
  const command = getLaunchCommand(app);
  const icon = `"${process.execPath}",0`;

  await execFileAsync('reg', ['add', CONTEXT_MENU_KEY, '/ve', '/d', 'Open with Utility Studio', '/f'], {
    windowsHide: true
  });
  await execFileAsync('reg', ['add', CONTEXT_MENU_KEY, '/v', 'Icon', '/d', icon, '/f'], {
    windowsHide: true
  });
  await execFileAsync('reg', ['add', `${CONTEXT_MENU_KEY}\\command`, '/ve', '/d', command, '/f'], {
    windowsHide: true
  });

  return { ok: true };
}

async function unregisterExplorerContextMenu() {
  if (process.platform !== 'win32') {
    return { ok: false, message: 'Windows only' };
  }
  try {
    await execFileAsync('reg', ['delete', CONTEXT_MENU_KEY, '/f'], { windowsHide: true });
  } catch {
    // Key may not exist
  }
  return { ok: true };
}

module.exports = {
  registerExplorerContextMenu,
  unregisterExplorerContextMenu
};
