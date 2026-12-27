'use strict';

const { app, BrowserWindow, ipcMain, powerSaveBlocker, screen } = require('electron');
const path = require('path');
const fs = require('fs');

// Portable mode: keep every byte of user data next to the exe when possible.
const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
if (portableDir) {
  try {
    const dataDir = path.join(portableDir, 'SaaClock-Data');
    fs.mkdirSync(dataDir, { recursive: true });
    app.setPath('userData', dataDir);
  } catch (_) {
    /* fall back to the default userData location */
  }
}

let win = null;
let blockerId = null;

function setDisplayAwake(on) {
  if (on) {
    if (blockerId === null || !powerSaveBlocker.isStarted(blockerId)) {
      blockerId = powerSaveBlocker.start('prevent-display-sleep');
    }
  } else if (blockerId !== null) {
    try { powerSaveBlocker.stop(blockerId); } catch (_) {}
    blockerId = null;
  }
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const w = Math.min(1180, Math.max(760, Math.round(width * 0.72)));
  const h = Math.min(780, Math.max(520, Math.round(height * 0.74)));

  win = new BrowserWindow({
    width: w,
    height: h,
    minWidth: 560,
    minHeight: 400,
    show: false,
    frame: false,
    backgroundColor: '#05070d',
    title: 'الساعة',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  win.once('ready-to-show', () => {
    win.show();
    if (process.env.SAA_FULLSCREEN === '1') win.setFullScreen(true);
  });

  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle('win:minimize', () => { if (win) win.minimize(); });
  ipcMain.handle('win:maximize', () => {
    if (!win) return false;
    if (win.isMaximized()) win.unmaximize(); else win.maximize();
    return win.isMaximized();
  });
  ipcMain.handle('win:close', () => { if (win) win.close(); });
  ipcMain.handle('win:fullscreen', () => {
    if (!win) return false;
    win.setFullScreen(!win.isFullScreen());
    return win.isFullScreen();
  });
  ipcMain.handle('win:alwaysOnTop', (_e, on) => {
    if (!win) return false;
    win.setAlwaysOnTop(!!on, 'floating');
    return win.isAlwaysOnTop();
  });
  ipcMain.handle('sys:displayAwake', (_e, on) => { setDisplayAwake(!!on); return !!on; });
  ipcMain.handle('app:version', () => app.getVersion());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => { app.quit(); });
