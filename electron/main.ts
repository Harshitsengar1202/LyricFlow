import { app, BrowserWindow, ipcMain, utilityProcess } from 'electron';
import path from 'node:path';

type MediaSnapshot = {
  sourceAppId: string;
  title: string;
  artist: string;
  album: string;
  position: number;
  duration: number;
  isPlaying: boolean;
  detectedAt: number;
};

let mainWindow: BrowserWindow | null = null;
let mediaWorker: ReturnType<typeof utilityProcess.fork> | null = null;
let latestSnapshot: MediaSnapshot | null = null;
let nativeUnavailableReason: string | null = null;

function publishMediaSnapshot(snapshot: MediaSnapshot | null) {
  latestSnapshot = snapshot;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('media-session:changed', snapshot);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#050505',
    title: 'LyricFlow',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  if (process.env.VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function startWindowsMediaMonitor() {
  if (process.platform !== 'win32') {
    nativeUnavailableReason = 'System media detection is currently supported on Windows only.';
    return;
  }

  try {
    // Native SMTC work runs in an isolated Electron utility process so it cannot block the UI.
    mediaWorker = utilityProcess.fork(path.join(__dirname, 'media-worker.js'), [], {
      serviceName: 'LyricFlow Media Monitor',
    });
    mediaWorker.on('message', (event) => {
      const message = event.data as { type?: string; payload?: unknown };
      if (message.type === 'snapshot') {
        publishMediaSnapshot((message.payload as MediaSnapshot | null) ?? null);
      } else if (message.type === 'error') {
        nativeUnavailableReason = String(message.payload ?? 'Media monitor failed.');
        console.error('[LyricFlow] Media worker:', nativeUnavailableReason);
      } else if (message.type === 'ready') {
        nativeUnavailableReason = null;
      }
    });
    mediaWorker.on('exit', (code) => {
      mediaWorker = null;
      if (code !== 0 && !app.isQuitting) {
        nativeUnavailableReason = `Media monitor exited unexpectedly (code ${code}).`;
        publishMediaSnapshot(null);
      }
    });
  } catch (error) {
    nativeUnavailableReason = error instanceof Error ? error.message : 'Could not start media detection.';
    console.error('[LyricFlow] Could not start media worker:', error);
  }
}

ipcMain.handle('media-session:get', () => ({
  snapshot: latestSnapshot,
  unavailableReason: nativeUnavailableReason,
  supported: process.platform === 'win32',
}));

app.whenReady().then(() => {
  createWindow();
  // Start media detection after the UI is created; native work stays outside the main process.
  setTimeout(startWindowsMediaMonitor, 1500);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  mediaWorker?.kill();
  mediaWorker = null;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
