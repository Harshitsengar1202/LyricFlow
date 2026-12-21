type ParentPort = { postMessage: (message: unknown) => void; on: (event: 'message', listener: (event: { data: any }) => void) => void };
declare global { namespace NodeJS { interface Process { parentPort?: ParentPort } } }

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

let monitor: { sessions: NativeSession[]; destroy: () => void } | null = null;
let poll: NodeJS.Timeout | null = null;

function send(type: string, payload?: unknown) {
  process.parentPort?.postMessage({ type, payload });
}

function stop() {
  if (poll) clearInterval(poll);
  poll = null;
  try { monitor?.destroy(); } catch {}
  monitor = null;
}

try {
  if (process.platform !== 'win32') throw new Error('System media detection is supported on Windows only.');
  const { SMTCMonitor } = require('@coooookies/windows-smtc-monitor');
  monitor = new SMTCMonitor();

  const publish = () => {
    const sessions = monitor?.sessions ?? [];
    // Prefer a session that is actively playing over the monitor's cached
    // "current" session, which can lag behind when switching between media apps.
    const current = sessions.find(session => session.playback?.playbackStatus === 4)
      ?? SMTCMonitor.getCurrentMediaSession()
      ?? sessions[0];

    if (!current?.media?.title) {
      send('snapshot', null);
      return;
    }

    const duration = Math.max(0, Number(current.timeline?.duration ?? 0));
    const basePosition = Math.max(0, Number(current.timeline?.position ?? 0));
    const isPlaying = current.playback?.playbackStatus === 4;
    const updatedAt = Number(current.lastUpdatedTime ?? Date.now());
    const drift = isPlaying ? Math.max(0, (Date.now() - updatedAt) / 1000) : 0;
    const position = Math.min(duration || Number.POSITIVE_INFINITY, basePosition + drift);

    const snapshot: MediaSnapshot = {
      sourceAppId: String(current.sourceAppId ?? 'Unknown app'),
      title: String(current.media.title ?? 'Unknown title'),
      artist: String(current.media.artist ?? ''),
      album: String(current.media.albumTitle ?? ''),
      position,
      duration,
      isPlaying,
      detectedAt: Date.now(),
    };
    send('snapshot', snapshot);
  };

  publish();
  poll = setInterval(publish, 750);
  send('ready');
} catch (error) {
  send('error', error instanceof Error ? error.message : 'Windows media monitor failed to initialize.');
  stop();
}

process.parentPort?.on('message', event => {
  if (event.data?.type === 'stop') {
    stop();
    process.exit(0);
  }
});
