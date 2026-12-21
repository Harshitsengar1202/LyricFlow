import { contextBridge, ipcRenderer } from 'electron';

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

contextBridge.exposeInMainWorld('lyricflow', {
  platform: process.platform,
  version: '0.2.0',
  getMediaSession: () => ipcRenderer.invoke('media-session:get'),
  onMediaSessionChanged: (callback: (snapshot: MediaSnapshot | null) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: MediaSnapshot | null) => callback(snapshot);
    ipcRenderer.on('media-session:changed', listener);
    return () => ipcRenderer.removeListener('media-session:changed', listener);
  },
});
