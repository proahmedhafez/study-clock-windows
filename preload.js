'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('saa', {
  minimize: () => ipcRenderer.invoke('win:minimize'),
  maximize: () => ipcRenderer.invoke('win:maximize'),
  close: () => ipcRenderer.invoke('win:close'),
  fullscreen: () => ipcRenderer.invoke('win:fullscreen'),
  alwaysOnTop: (on) => ipcRenderer.invoke('win:alwaysOnTop', on),
  displayAwake: (on) => ipcRenderer.invoke('sys:displayAwake', on),
  version: () => ipcRenderer.invoke('app:version'),
  platform: process.platform
});
