import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('lyricflow', {
  platform: process.platform,
  version: '0.1.0',
});
