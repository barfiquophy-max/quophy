const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('quophyDesktop', {
  isDesktop: true,
  platform: process.platform,
  openDataFolder: () => ipcRenderer.invoke('desktop:open-data-folder'),
});
