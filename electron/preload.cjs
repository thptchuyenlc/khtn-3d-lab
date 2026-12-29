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
  }
});
