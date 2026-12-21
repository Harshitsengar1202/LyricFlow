/// <reference types="vite/client" />

export type MediaSessionSnapshot = {
  sourceAppId: string;
  title: string;
  artist: string;
  album: string;
  position: number;
  duration: number;
  isPlaying: boolean;
  detectedAt: number;
};

declare global {
  interface Window {
    lyricflow?: {
      platform: string;
      version: string;
      getMediaSession: () => Promise<{
        snapshot: MediaSessionSnapshot | null;
        unavailableReason: string | null;
        supported: boolean;
      }>;
      onMediaSessionChanged: (callback: (snapshot: MediaSessionSnapshot | null) => void) => () => void;
    };
  }
}
