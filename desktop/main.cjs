const { app, BrowserWindow, Menu, ipcMain, net, shell } = require("electron");
const path = require("node:path");
const updater = require("./updater.cjs");

// Una sola instancia: evita dos ventanas escribiendo el mismo localStorage.
if (!app.requestSingleInstanceLock()) app.quit();

let win;
app.on("second-instance", () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    backgroundColor: "#0b1020",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // En dev (DESKTOP_DEV_URL) carga el servidor de Vite; empaquetado, dist/ por file://.
  const dev = process.env.DESKTOP_DEV_URL;
  if (dev) win.loadURL(dev);
  else win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  // Bloquea navegación/ventanas externas.
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
}

// Actualizaciones: el main decide qué se descarga (el renderer no pasa URLs ni rutas de archivo).
let lastCheck = null, lastFile = null, downloading = false;
ipcMain.handle("update:check", async () => {
  const r = await updater.checkForUpdates({ fetch: net.fetch.bind(net), current: app.getVersion(), platform: process.platform });
  lastCheck = r.ok ? r : null;
  return r;
});
ipcMain.handle("update:open-external", (_e, url) => {
  if (!updater.isAllowedUrl(url)) return false;
  shell.openExternal(url);
  return true;
});
ipcMain.handle("update:download", async (e) => {
  if (!lastCheck?.available || !lastCheck.downloadUrl) return { ok: false, error: "invalid" };
  if (downloading) return { ok: false, error: "busy" };
  downloading = true;
  try {
    const r = await updater.downloadAsset({
      fetch: net.fetch.bind(net), url: lastCheck.downloadUrl, name: lastCheck.assetName, size: lastCheck.assetSize,
      dir: app.getPath("downloads"), platform: process.platform,
      onProgress: (p) => { if (!e.sender.isDestroyed()) e.sender.send("update:progress", p); },
    });
    if (r.ok) lastFile = r.path;
    return r;
  } finally { downloading = false; }
});
ipcMain.handle("update:show-file", () => { if (lastFile) shell.showItemInFolder(lastFile); return !!lastFile; });

app.whenReady().then(() => {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: "Juego", submenu: [{ role: "reload" }, { role: "togglefullscreen", accelerator: "F11" }, { type: "separator" }, { role: "quit" }] },
      { label: "Ver", submenu: [{ role: "zoomIn" }, { role: "zoomOut" }, { role: "resetZoom" }, { role: "toggleDevTools" }] },
    ]),
  );
  createWindow();
});
app.on("window-all-closed", () => app.quit());
