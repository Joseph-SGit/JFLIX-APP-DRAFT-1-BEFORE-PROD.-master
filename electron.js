const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');

// --- PERFORMANCE & COMPATIBILITY FLAGS ---
app.commandLine.appendSwitch('ignore-gpu-blacklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('disable-site-isolation-trials');
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');

// --- AD BLOCK LIST ---
const adBlockFilters = {
  urls: [
    "*://*.doubleclick.net/*", "*://*.google-analytics.com/*", "*://*.googlesyndication.com/*",
    "*://*.adservice.google.com/*", "*://*.adnxs.com/*", "*://*.rubiconproject.com/*",
    "*://*.criteo.com/*", "*://*.casalemedia.com/*", "*://*.pubmatic.com/*",
    "*://*.openx.net/*", "*://*.smartadserver.com/*", "*://*.taboola.com/*",
    "*://*.outbrain.com/*", "*://*.popads.net/*", "*://*.popcash.net/*",
    "*://*.propellerads.com/*", "*://*.mc.yandex.ru/*", "*://*.histats.com/*",
    "*://*.juicyads.com/*", "*://*.exoclick.com/*"
  ]
};

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#141414',
    icon: path.join(__dirname, 'public/icon.png'),

    // --- CUSTOM TITLE BAR SETTINGS ---
    frame: false, // Hide system frame
    titleBarStyle: 'hidden', // Allow content to go under the buttons
    titleBarOverlay: {
      color: 'rgba(0, 0, 0, 0)', // Transparent background
      symbolColor: '#ffffff',     // White icons
      height: 64                  // Height of the button area (matches h-16 = 64px)
    },

    webPreferences: {
      nodeIntegration: false,
      contextIsolation: false, // Changed to fix IPC issues with iframes
      webSecurity: false, // Required for some streams
      allowRunningInsecureContent: true,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
      sandbox: false // Disable sandbox to prevent commit failures
    },
    autoHideMenuBar: true,
  });

  win.maximize();

  // --- BLOCK POPUPS ---
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.log("Blocked Popup:", url);
    return { action: 'deny' };
  });

  // --- BLOCK ADS (DISABLED TO FIX CRASH) ---
  // session.defaultSession.webRequest.onBeforeRequest(adBlockFilters, (details, callback) => {
  //   callback({ cancel: true });
  // });

  const startUrl = !app.isPackaged
    ? 'http://localhost:5173'
    : `file://${path.join(__dirname, 'dist/index.html')}`;

  win.loadURL(startUrl);
}

// --- WINDOW CONTROL LISTENERS (IPC) ---
// Note: Since we use titleBarOverlay, the native buttons work automatically on Windows.
// These listeners are kept for compatibility if you decide to build custom buttons later.
ipcMain.on('window-minimize', () => {
  const win = BrowserWindow.getFocusedWindow();
  if (win) win.minimize();
});

ipcMain.on('window-close', () => {
  const win = BrowserWindow.getFocusedWindow();
  if (win) win.close();
});

// --- FILE SYSTEM HANDLERS ---
const dataPath = path.join(app.getPath('userData'), 'jflix_mylist.json');

ipcMain.on('save-list', (event, data) => {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save list", e);
  }
});

ipcMain.handle('load-list', async () => {
  try {
    if (fs.existsSync(dataPath)) {
      const data = fs.readFileSync(dataPath, 'utf-8');
      return JSON.parse(data);
    }
    return {};
  } catch (error) {
    return {};
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});