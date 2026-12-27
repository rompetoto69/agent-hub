const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");

const APP_INDEX = path.join(__dirname, "..", "app", "index.html");

function isExternal(url) {
  return url.startsWith("http://") || url.startsWith("https://");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 380,
    minHeight: 560,
    title: "Agent Hub",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(APP_INDEX);

  // Open any window.open()/target=_blank http(s) link in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternal(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  // Never navigate the app window away from the bundled app;
  // send external links to the system browser instead.
  win.webContents.on("will-navigate", (event, url) => {
    if (url === APP_INDEX || url.startsWith("file://")) return;
    if (isExternal(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

app.whenReady().then(() => {
  if (process.platform !== "darwin") {
    Menu.setApplicationMenu(null);
  }

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
