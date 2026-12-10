const { app, BrowserWindow, Menu } = require("electron");
const path = require("node:path");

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
