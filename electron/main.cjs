const { app, BrowserWindow, session, shell, ipcMain, Menu, powerSaveBlocker } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow = null;
let serverProcess = null;
let powerSaveId = null;
const SERVER_PORT = process.env.PORT || 3000;

function startEmbeddedServer() {
  return new Promise((resolve) => {
    const serverScript = path.join(__dirname, '..', 'server.ts');
    const isWin = process.platform === 'win32';
    const cmd = isWin ? 'npx.cmd' : 'npx';

    serverProcess = spawn(cmd, ['tsx', serverScript], {
      cwd: path.join(__dirname, '..'),
      env: {
        ...process.env,
        NODE_ENV: app.isPackaged ? 'production' : 'development',
        PORT: String(SERVER_PORT),
      },
      stdio: 'pipe',
      windowsHide: true,
    });

    serverProcess.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      if (text.includes('listening')) {
        resolve();
      }
    });

    serverProcess.stderr.on('data', (chunk) => {
      console.error('[Bridge Server]', chunk.toString());
    });

    // Fallback resolve after 2.5s
    setTimeout(resolve, 2500);
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    title: 'MuseTalk Bridge for Windows',
    backgroundColor: '#070B14',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0E1525',
      symbolColor: '#94A3B8',
      height: 40,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Grant microphone & audio capture permissions automatically on Windows
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'media' || permission === 'audioCapture') {
      callback(true);
    } else {
      callback(false);
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadURL(`http://127.0.0.1:${SERVER_PORT}`);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('window:toggle-fullscreen', () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

ipcMain.handle('window:set-always-on-top', (_event, flag) => {
  if (!mainWindow) return false;
  mainWindow.setAlwaysOnTop(Boolean(flag));
  return mainWindow.isAlwaysOnTop();
});

ipcMain.handle('app:set-keep-awake', (_event, flag) => {
  const enable = Boolean(flag);
  if (enable && powerSaveId === null) {
    powerSaveId = powerSaveBlocker.start('prevent-display-sleep');
  } else if (!enable && powerSaveId !== null) {
    if (powerSaveBlocker.isStarted(powerSaveId)) {
      powerSaveBlocker.stop(powerSaveId);
    }
    powerSaveId = null;
  }
  return powerSaveId !== null;
});

ipcMain.handle('app:get-platform', () => ({
  platform: process.platform,
  arch: process.arch,
  electron: process.versions.electron,
  isPackaged: app.isPackaged,
}));

app.whenReady().then(async () => {
  await startEmbeddedServer();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
