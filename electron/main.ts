import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';

type NativeSession = {
  sourceAppId?: string;
  media?: { title?: string; artist?: string; albumTitle?: string };
  playback?: { playbackStatus?: number };
  timeline?: { position?: number; duration?: number };
  lastUpdatedTime?: number;
};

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
let mediaMonitor: { sessions: NativeSession[]; destroy: () => void } | null = null;
let mediaPoll: NodeJS.Timeout | null = null;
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
    // Keep the native module in Electron's main process; never expose Node APIs to the renderer.
    const { SMTCMonitor } = require('@coooookies/windows-smtc-monitor');
    mediaMonitor = new SMTCMonitor();

    const publishCurrent = () => {
      const sessions = mediaMonitor?.sessions ?? [];
      const current = SMTCMonitor.getCurrentMediaSession()
        ?? sessions.find(session => session.playback?.playbackStatus === 4)
        ?? sessions[0];

      if (!current?.media?.title) {
        publishMediaSnapshot(null);
        return;
      }

      const duration = Math.max(0, Number(current.timeline?.duration ?? 0));
      const basePosition = Math.max(0, Number(current.timeline?.position ?? 0));
      const isPlaying = current.playback?.playbackStatus === 4;
      const updatedAt = Number(current.lastUpdatedTime ?? Date.now());
      const drift = isPlaying ? Math.max(0, (Date.now() - updatedAt) / 1000) : 0;
      const position = Math.min(duration || Number.POSITIVE_INFINITY, basePosition + drift);

      publishMediaSnapshot({
        sourceAppId: String(current.sourceAppId ?? 'Unknown app'),
        title: String(current.media.title ?? 'Unknown title'),
        artist: String(current.media.artist ?? ''),
        album: String(current.media.albumTitle ?? ''),
        position,
        duration,
        isPlaying,
        detectedAt: Date.now(),
      });
    };

    publishCurrent();
    mediaPoll = setInterval(publishCurrent, 500);
  } catch (error) {
    nativeUnavailableReason = error instanceof Error ? error.message : 'Could not initialize Windows media detection.';
    console.error('[LyricFlow] Windows media monitor failed:', error);
    publishMediaSnapshot(null);
  }
}

ipcMain.handle('media-session:get', () => ({
  snapshot: latestSnapshot,
  unavailableReason: nativeUnavailableReason,
  supported: process.platform === 'win32',
}));

app.whenReady().then(() => {
  createWindow();
  // SMTC native initialization is temporarily opt-in while isolating startup freezes.
  // Set LYRICFLOW_ENABLE_SMTC=1 to enable it for diagnostics.
  if (process.env.LYRICFLOW_ENABLE_SMTC === '1') {
    setTimeout(() => startWindowsMediaMonitor(), 1500);
  } else {
    nativeUnavailableReason = 'System media detection is temporarily disabled during startup diagnostics.';
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (mediaPoll) clearInterval(mediaPoll);
  mediaPoll = null;
  mediaMonitor?.destroy();
  mediaMonitor = null;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
