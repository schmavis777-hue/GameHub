const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shop', {
  switchTo: (platform) => ipcRenderer.send('shop:switch', platform),
  nav: (action) => ipcRenderer.send('shop:nav', action),
  sync: () => ipcRenderer.send('shop:sync'),
  onState: (fn) => ipcRenderer.on('shop:state', (_e, s) => fn(s)),
  onStatus: (fn) => ipcRenderer.on('shop:status', (_e, s) => fn(s)),
});
