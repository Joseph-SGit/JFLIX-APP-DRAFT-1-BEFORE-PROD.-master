const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveList: (data) => ipcRenderer.send('save-list', data),
  loadList: () => ipcRenderer.invoke('load-list')
});