const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const { createSettingsStore } = require('./settings-store');
const { expandDroppedPaths } = require('./file-helpers');
const { createJobRunner } = require('./job-runner');
const { getHandler } = require('./tool-loader');
const { registerExplorerContextMenu, unregisterExplorerContextMenu } = require('./context-menu');

const TITLEBAR_THEMES = {
  dark: { color: '#181818', symbolColor: '#cccccc' },
  light: { color: '#f8f8f8', symbolColor: '#3b3b3b' }
};

let mainWindow = null;
let settingsStore = null;
let pendingLaunchFiles = [];
const jobRunner = createJobRunner();

function extractArgFiles(argv = []) {
  const candidates = argv.slice(app.isPackaged ? 1 : 2).filter((arg) => arg && !arg.startsWith('-'));
  if (candidates.length === 0) return [];
  return expandDroppedPaths(candidates, []);
}

function createMainWindow() {
  const initialTheme = settingsStore.get().theme === 'light' ? 'light' : 'dark';
  const overlay = TITLEBAR_THEMES[initialTheme];

  mainWindow = new BrowserWindow({
    width: 1120,
    height: 740,
    minWidth: 860,
    minHeight: 580,
    backgroundColor: overlay.color,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: overlay.color,
      symbolColor: overlay.symbolColor,
      height: 40
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('settings:get', () => settingsStore.get());

  ipcMain.handle('settings:update', (_event, partial) => settingsStore.update(partial));

  ipcMain.handle('window:set-titlebar-theme', (_event, resolvedTheme) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const palette = TITLEBAR_THEMES[resolvedTheme === 'light' ? 'light' : 'dark'];
    if (typeof mainWindow.setTitleBarOverlay === 'function') {
      mainWindow.setTitleBarOverlay({
        color: palette.color,
        symbolColor: palette.symbolColor,
        height: 40
      });
    }
    mainWindow.setBackgroundColor(palette.color);
  });

  ipcMain.handle('dialog:pick-files', async (_event, options = {}) => {
    const allowedExtensions = Array.isArray(options.allowedExtensions)
      ? options.allowedExtensions
      : [];

    const filters = [];
    if (allowedExtensions.length > 0) {
      filters.push({
        name: options.filterLabel || 'Supported Files',
        extensions: allowedExtensions.map((ext) => ext.replace(/^\./, '').toLowerCase())
      });
    }
    filters.push({ name: 'All Files', extensions: ['*'] });

    const result = await dialog.showOpenDialog(mainWindow, {
      title: options.title || 'Select Files',
      properties: ['openFile', 'multiSelections'],
      filters
    });

    if (result.canceled || result.filePaths.length === 0) return [];
    return expandDroppedPaths(result.filePaths, allowedExtensions);
  });

  ipcMain.handle('dialog:pick-folder', async (_event, options = {}) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: options.title || 'Select Folder',
      properties: ['openDirectory']
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('files:expand', (_event, paths, allowedExtensions) => {
    return expandDroppedPaths(Array.isArray(paths) ? paths : [], allowedExtensions || []);
  });

  ipcMain.handle('shell:show-in-explorer', (_event, filePath) => {
    if (typeof filePath === 'string' && filePath) {
      shell.showItemInFolder(path.resolve(filePath));
    }
  });

  ipcMain.handle('shell:open-external', async (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
    }
  });

  ipcMain.handle('jobs:start', async (_event, payload) => {
    const { jobId, toolId, files, options } = payload || {};
    const handler = getHandler(toolId);
    if (!handler) {
      throw new Error(`Tool handler "${toolId}" not found.`);
    }

    const currentSettings = settingsStore.get();
    return jobRunner.startBatch({
      jobId,
      toolId,
      files: Array.isArray(files) ? files : [],
      options: options || {},
      handler,
      settings: currentSettings,
      promptForFolder: async () => {
        const result = await dialog.showOpenDialog(mainWindow, {
          title: 'Choose Output Folder for This Batch',
          properties: ['openDirectory', 'createDirectory']
        });
        if (result.canceled || result.filePaths.length === 0) return null;
        return result.filePaths[0];
      },
      onProgress: (progressEvent) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('jobs:progress', progressEvent);
        }
      }
    });
  });

  ipcMain.handle('jobs:cancel', (_event, jobId) => {
    return jobRunner.cancelBatch(jobId);
  });

  ipcMain.handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
    electron: process.versions.electron,
    node: process.versions.node,
    settingsPath: settingsStore.getFilePath()
  }));

  ipcMain.handle('app:consume-launch-files', () => {
    const files = pendingLaunchFiles;
    pendingLaunchFiles = [];
    return files;
  });

  ipcMain.handle('windows:register-context-menu', () => registerExplorerContextMenu(app));
  ipcMain.handle('windows:unregister-context-menu', () => unregisterExplorerContextMenu());
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const files = extractArgFiles(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (files.length > 0) {
        mainWindow.webContents.send('app:launch-files', files);
      }
    }
  });

  app.whenReady().then(() => {
    pendingLaunchFiles = extractArgFiles(process.argv);
    settingsStore = createSettingsStore(app.getPath('userData'));
    registerIpcHandlers();
    createMainWindow();
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Utility Studio',
      message: 'Successful'
    }).catch(() => {});
    registerExplorerContextMenu(app).catch(() => {});
    if (app.isPackaged) {
      autoUpdater.on('update-downloaded', (info) => {
        if (!mainWindow) return;
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'Update Ready',
          message: `Utility Studio ${info.version} has been downloaded.`,
          detail: 'Restart the app now to apply the update?',
          buttons: ['Restart Now', 'Later'],
          defaultId: 0
        }).then(({ response }) => {
          if (response === 0) {
            autoUpdater.quitAndInstall();
          }
        }).catch(() => {});
      });
      autoUpdater.checkForUpdatesAndNotify().catch(() => {});
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
