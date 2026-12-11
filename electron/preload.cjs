const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('windowsBridge', {
  toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('window:set-always-on-top', flag),
  setKeepAwake: (flag) => ipcRenderer.invoke('app:set-keep-awake', flag),
  getPlatformInfo: () => ipcRenderer.invoke('app:get-platform'),
});
