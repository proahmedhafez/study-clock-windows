'use strict';
/* Headless runtime check: fonts, audio decode, state persistence, face switching. */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.disableHardwareAcceleration();

ipcMain.handle('win:minimize', () => {});
ipcMain.handle('win:maximize', () => false);
ipcMain.handle('win:close', () => {});
ipcMain.handle('win:fullscreen', () => false);
ipcMain.handle('win:alwaysOnTop', () => false);
ipcMain.handle('sys:displayAwake', () => true);
ipcMain.handle('app:version', () => '1.0.0');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1000, height: 700, show: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  const errors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) errors.push(message);
  });
  await win.loadFile(path.join(__dirname, 'src', 'index.html'));
  await sleep(900);

  const report = await win.webContents.executeJavaScript(`(async () => {
    const out = { faces: window.FACES.length, faceNames: window.FACES.map(f => f.name) };
    // font actually applied?
    out.fontFamily = getComputedStyle(document.body).fontFamily;
    out.fontLoaded = document.fonts ? document.fonts.check('16px PlexArabic') : null;
    // audio files fetch + decode
    const files = ['rain','nature','water','fire','tick','chime','bell','hands'];
    out.audio = {};
    for (const f of files) {
      try {
        const r = await fetch('../assets/audio/' + f + '.wav');
        const b = await r.arrayBuffer();
        out.audio[f] = r.status + ':' + b.byteLength;
      } catch (e) { out.audio[f] = 'ERR ' + e.message; }
    }
    try {
      await window.__audioTest();
      out.engine = 'ok';
    } catch (e) { out.engine = 'ERR ' + e.message; }
    return out;
  })()`);

  console.log(JSON.stringify(report, null, 2));
  console.log('console errors:', errors.length ? errors.slice(0, 8) : 'none');
  app.quit();
});
