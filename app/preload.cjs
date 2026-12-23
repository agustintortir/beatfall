const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('beatfall', {
  init: () => ipcRenderer.invoke('init'),
  add: paths => ipcRenderer.invoke('add', paths),
  meta: (id, cover) => ipcRenderer.invoke('meta', id, cover),
  pick: () => ipcRenderer.invoke('pick'),
  spot: (cmd, arg) => ipcRenderer.invoke('spot', cmd, arg),
  lyrics: q => ipcRenderer.invoke('lyrics', q),
  history: item => ipcRenderer.invoke('history', item),
  save: patch => ipcRenderer.send('save', patch),
  smtc: (cmd, val) => ipcRenderer.send('smtc', cmd, val),
  win: (cmd, val) => ipcRenderer.send('win', cmd, val),
  pathOf: file => webUtils.getPathForFile(file),
  onSmtc: fn => ipcRenderer.on('smtc', (_e, d) => fn(d)),
  onPcm: fn => ipcRenderer.on('pcm', (_e, rate, d) => fn(rate, d)),
  onOpen: fn => ipcRenderer.on('open', (_e, d) => fn(d)),
});
