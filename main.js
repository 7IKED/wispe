const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

let mainWindow;
let tray;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#040406',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Frameless window controls via IPC
  mainWindow.on('maximize', () => mainWindow.webContents.send('window-state', 'maximized'));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('window-state', 'normal'));
}

function createTray() {
  // Einfaches 16x16 Icon (Crimson Dot)
  const icon = nativeImage.createFromBuffer(
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKElEQVQ4T2P8z8Dwn4EIwMjAwMBIjAYGBgYGJmI0MDAwoEkT5QUAK2AEEX35z04AAAAASUVORK5CYII=', 'base64'),
    { width: 16, height: 16 }
  );
  tray = new Tray(icon);
  tray.setToolTip('Wispe™ Voice Agent');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Wispe™ öffnen', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Beenden', click: () => app.quit() }
  ]));
  tray.on('click', () => mainWindow.show());
}

// ═══ IPC HANDLERS ═══

// Fenster-Steuerung (frameless)
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('window-close', () => mainWindow.hide());

// Obsidian Vault — Datei schreiben
ipcMain.handle('obsidian-write-note', async (event, filePath, content) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, content, 'utf-8');
    return { success: true, path: filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Obsidian Vault — Ordner lesen
ipcMain.handle('obsidian-list-notes', async (event, dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) return { success: true, files: [] };
    const files = fs.readdirSync(dirPath)
      .filter(f => f.endsWith('.md'))
      .map(f => ({
        name: f,
        path: path.join(dirPath, f),
        stat: fs.statSync(path.join(dirPath, f))
      }));
    return { success: true, files };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Obsidian Vault — Datei lesen
ipcMain.handle('obsidian-read-note', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { success: true, content };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Vault-Ordner wählen (Dialog)
ipcMain.handle('obsidian-select-vault', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Obsidian Vault auswählen'
  });
  return result.canceled ? null : result.filePaths[0];
});

// OpenCode starten
ipcMain.handle('launch-opencode', async () => {
  const opencodePath = 'C:\\DEVKiTZ\\opencode-cli\\opencode.exe';
  if (fs.existsSync(opencodePath)) {
    exec(`start "" "${opencodePath}"`, { cwd: 'C:\\DEVKiTZ' });
    return { success: true };
  } else {
    return { success: false, error: 'opencode.exe nicht gefunden' };
  }
});

// App Ready
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
