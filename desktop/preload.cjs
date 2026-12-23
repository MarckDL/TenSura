const { contextBridge, ipcRenderer } = require("electron");

// API mínima y fija: el renderer nunca recibe ipcRenderer ni pasa rutas/URLs a descargar.
contextBridge.exposeInMainWorld("tensura", {
  checkForUpdates: () => ipcRenderer.invoke("update:check"),
  openExternal: (url) => ipcRenderer.invoke("update:open-external", String(url)),
  downloadUpdate: () => ipcRenderer.invoke("update:download"),
  showDownloadedUpdate: () => ipcRenderer.invoke("update:show-file"),
  onDownloadProgress: (cb) => {
    const h = (_e, p) => cb(p);
    ipcRenderer.on("update:progress", h);
    return () => ipcRenderer.removeListener("update:progress", h);
  },
});
