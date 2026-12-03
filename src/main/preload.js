const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('appApi', {
  getPathForFile(file) {
    return webUtils.getPathForFile(file);
  },

  getSettings() {
    return ipcRenderer.invoke('settings:get');
  },

  updateSettings(partial) {
    return ipcRenderer.invoke('settings:update', partial);
  },

  setTitleBarTheme(resolvedTheme) {
    return ipcRenderer.invoke('window:set-titlebar-theme', resolvedTheme);
  },

  pickFiles(options) {
    return ipcRenderer.invoke('dialog:pick-files', options);
  },

  pickFolder() {
    return ipcRenderer.invoke('dialog:pick-folder');
  },

  expandPaths(paths, allowedExtensions) {
    return ipcRenderer.invoke('files:expand', paths, allowedExtensions);
  },

  showInExplorer(filePath) {
    return ipcRenderer.invoke('shell:show-in-explorer', filePath);
  },

  openExternal(url) {
    return ipcRenderer.invoke('shell:open-external', url);
  },

  startJob(payload) {
    return ipcRenderer.invoke('jobs:start', payload);
  },

  cancelJob(jobId) {
    return ipcRenderer.invoke('jobs:cancel', jobId);
  },

  onJobProgress(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('jobs:progress', listener);
    return () => ipcRenderer.removeListener('jobs:progress', listener);
  },

  getAppInfo() {
    return ipcRenderer.invoke('app:info');
  },

  consumeLaunchFiles() {
    return ipcRenderer.invoke('app:consume-launch-files');
  },

  onLaunchFiles(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, files) => callback(files);
    ipcRenderer.on('app:launch-files', listener);
    return () => ipcRenderer.removeListener('app:launch-files', listener);
  },

  registerContextMenu() {
    return ipcRenderer.invoke('windows:register-context-menu');
  },

  unregisterContextMenu() {
    return ipcRenderer.invoke('windows:unregister-context-menu');
  }
});
