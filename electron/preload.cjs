const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('khoahocDesktop', {
  isDesktop: true,
  getServerStatus: () => ipcRenderer.invoke('desktop:get-status'),
  setLanEnabled: (enabled) => ipcRenderer.invoke('desktop:set-lan', Boolean(enabled)),
  backupNow: () => ipcRenderer.invoke('desktop:backup-now'),
  openDataFolder: () => ipcRenderer.invoke('desktop:open-data-folder'),
  openEnvFile: () => ipcRenderer.invoke('desktop:open-env-file'),
  minimizeToTray: () => ipcRenderer.invoke('desktop:minimize-to-tray'),
  copyText: (text) => ipcRenderer.invoke('desktop:copy-text', String(text ?? '')),
  openExternal: (url) => ipcRenderer.invoke('desktop:open-external', String(url ?? '')),
  onStatusChanged: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('desktop:status-changed', handler);
    return () => ipcRenderer.removeListener('desktop:status-changed', handler);
  },

  // Dual-tier Auto-Update bridge (Tier 1: Ed25519 Delta files, Tier 2: .blockmap Setup .exe)
  getUpdateState: () => ipcRenderer.invoke('updater:get-state'),
  setUpdateUrl: (url) => ipcRenderer.invoke('updater:set-url', String(url ?? '')),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  applyDeltaUpdate: () => ipcRenderer.invoke('updater:apply-delta'),
  downloadShellUpdate: () => ipcRenderer.invoke('updater:download-shell'),
  installAndRestart: (mode) => ipcRenderer.invoke('updater:install-restart', String(mode ?? 'delta')),
  rollbackDeltaPatch: () => ipcRenderer.invoke('updater:rollback-delta'),
  onUpdateProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('updater:progress', handler);
    return () => ipcRenderer.removeListener('updater:progress', handler);
  },
  onOpenUpdatesPanel: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = () => callback();
    ipcRenderer.on('desktop:open-updates', handler);
    return () => ipcRenderer.removeListener('desktop:open-updates', handler);
  },
  onUpdateAvailable: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('updater:available', handler);
    return () => ipcRenderer.removeListener('updater:available', handler);
  }
});
