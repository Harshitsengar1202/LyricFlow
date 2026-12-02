/// <reference types="vite/client" />
declare global {
  interface Window {
    lyricflow?: { platform: string; version: string };
  }
}
export {};
