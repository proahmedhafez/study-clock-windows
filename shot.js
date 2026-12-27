'use strict';
/* Renders the app in a real window and saves PNGs for review. */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const OUT = process.env.SHOT_DIR || '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.disableHardwareAcceleration();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

ipcMain.handle('win:minimize', () => {});
ipcMain.handle('win:maximize', () => false);
ipcMain.handle('win:close', () => {});
ipcMain.handle('win:fullscreen', () => false);
ipcMain.handle('win:alwaysOnTop', () => false);
ipcMain.handle('sys:displayAwake', () => true);
ipcMain.handle('app:version', () => '1.0.0');

async function snap(win, name) {
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
  console.log('saved', name);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280, height: 800, show: true, frame: false,
    backgroundColor: '#05070d',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      backgroundThrottling: false
    }
  });
  await win.loadFile(path.join(__dirname, 'src', 'index.html'));
  await sleep(1400);

  const js = (code) => win.webContents.executeJavaScript(code);

  const only = process.env.SHOT_ONLY || '';
  const faces = process.env.SHOT_FACES
    ? process.env.SHOT_FACES.split(',').map(Number)
    : [...Array(18).keys()];

  const sizes = [
    ['m', 1280, 800],
    ['small', 760, 520]
  ];

  for (const [tag, w, h] of sizes) {
    if (only && !only.includes(tag) && tag !== 'm') continue;
    win.setSize(w, h);
    await sleep(500);
    for (const f of faces) {
      await js(`window.__saa.go(${f}); document.body.classList.add('chrome-visible'); true;`);
      await sleep(620);
      await snap(win, `face-${String(f).padStart(2, '0')}-${tag}`);
    }
  }

  if (!only || only.includes('sheets')) {
    win.setSize(1280, 800);
    await sleep(400);
    await js('window.__saa.go(0); true;');
    await sleep(400);
    for (const s of ['settings', 'sounds', 'timer', 'subjects']) {
      await js(`window.__saa.open(${JSON.stringify(s)}); true;`);
      await sleep(700);
      await snap(win, `sheet-${s}`);
      await js('window.__saa.close(); true;');
      await sleep(300);
    }
    await js("document.body.classList.add('night'); window.__saa.go(0); true;");
    await sleep(800);
    await snap(win, 'night');
    await js("document.body.classList.remove('night'); true;");
  }

  app.quit();
});
