const { contextBridge, ipcRenderer } = require('electron');

// Nur Empfangen: der Ladebildschirm zeigt an, was der Hauptprozess meldet
contextBridge.exposeInMainWorld('splash', {
  onInfo: (fn) => ipcRenderer.on('splash:info', (_e, info) => fn(info)),
  onProgress: (fn) => ipcRenderer.on('splash:progress', (_e, key) => fn(key)),
  onDone: (fn) => ipcRenderer.on('splash:done', () => fn()),
  finished: () => ipcRenderer.send('splash:finished'),
});
