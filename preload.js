const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  musicSupported: process.platform === 'win32',
  armAudioCapture: () => ipcRenderer.invoke('pet:arm-audio'),
  setInteractive: active => ipcRenderer.send('pet:interactive', !!active),
  load: () => ipcRenderer.invoke('pet:load'), save: data => ipcRenderer.invoke('pet:save', data),
  getBounds: () => ipcRenderer.invoke('pet:bounds'), hide: () => ipcRenderer.send('pet:hide'),
  focus: () => ipcRenderer.send('pet:focus'),
  onAction: callback => ipcRenderer.on('pet:action', (_, action) => callback(action)),
  onBounds: callback => ipcRenderer.on('pet:bounds', (_, bounds) => callback(bounds))
});
