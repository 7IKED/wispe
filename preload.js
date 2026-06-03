const { contextBridge, ipcRenderer } = require('electron');

// ═══ WISPE FILESYSTEM BRIDGE ═══
// Sicherer Zugriff auf Node.js APIs für Obsidian-Integration
contextBridge.exposeInMainWorld('wispeFS', {
  // Obsidian Vault
  writeNote: (filePath, content) => ipcRenderer.invoke('obsidian-write-note', filePath, content),
  listNotes: (dirPath) => ipcRenderer.invoke('obsidian-list-notes', dirPath),
  readNote: (filePath) => ipcRenderer.invoke('obsidian-read-note', filePath),
  selectVault: () => ipcRenderer.invoke('obsidian-select-vault'),
  // OpenCode
  launchOpenCode: () => ipcRenderer.invoke('launch-opencode'),
});

// ═══ WINDOW CONTROLS ═══
// Frameless Fenster-Steuerung
contextBridge.exposeInMainWorld('wispeWindow', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  onState: (callback) => ipcRenderer.on('window-state', (_, state) => callback(state)),
});

// ═══ PLATFORM INFO ═══
contextBridge.exposeInMainWorld('wispePlatform', {
  isElectron: true,
  platform: process.platform,
  version: require('./package.json').version
});
