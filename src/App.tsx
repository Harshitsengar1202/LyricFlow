import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, ChevronDown, Maximize2, Pause, Play, Settings2, SkipBack, SkipForward, Volume2, Waves } from 'lucide-react';
import BranchVisualizer from './components/BranchVisualizer';
import { fetchTrackLyrics, type TrackLyrics } from './lyrics/lrclib';
import type { MediaSessionSnapshot } from './vite-env';

type LyricWord = { word: string; time: number; exact: boolean };

export default function App() {
  const [density, setDensity] = useState(6);
  const [showSettings, setShowSettings] = useState(false);
  const [media, setMedia] = useState<MediaSessionSnapshot | null>(null);
  const [mediaSupported, setMediaSupported] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [lyrics, setLyrics] = useState<TrackLyrics | null>(null);
  const [lyricsStatus, setLyricsStatus] = useState<'idle' | 'loading' | 'ready' | 'not-found' | 'error'>('idle');
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const lastReportedPosition = useRef<number | null>(null);

  const trackKey = [media?.title, media?.artist, media?.album, media?.duration].join('|');
  const hasMedia = Boolean(media?.title);
  const playing = Boolean(media?.isPlaying);
  const duration = media?.duration ?? 0;

  useEffect(() => {
    if (!window.lyricflow) return;
    let mounted = true;
    window.lyricflow.getMediaSession()
      .then(result => {
        if (!mounted) return;
        setMedia(result.snapshot);
        setPlaybackPosition(result.snapshot?.position ?? 0);
        setMediaSupported(result.supported);
        setMediaError(result.unavailableReason);
      })
      .catch(error => setMediaError(error instanceof Error ? error.message : 'Media detection unavailable.'));
    const unsubscribe = window.lyricflow.onMediaSessionChanged(snapshot => {
      if (!mounted) return;
      setMedia(snapshot);
      const previousReported = lastReportedPosition.current;
      lastReportedPosition.current = snapshot?.position ?? null;
      setPlaybackPosition(position => {
        if (!snapshot) return 0;
        if (!snapshot.isPlaying || previousReported === null) return snapshot.position;

        // Accept advancing media timestamps and intentional seeks. Ignore repeated stale
        // positions so polling cannot keep snapping the local playback clock backwards.
        const reportedDelta = snapshot.position - previousReported;
        return reportedDelta > 0.15 || reportedDelta < -1.25
          ? snapshot.position
          : position;
      });
    });
    return () => { mounted = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!media?.isPlaying) return;
    const id = window.setInterval(() => {
      setPlaybackPosition(position => {
        const next = position + 0.1;
        return media.duration > 0 ? Math.min(media.duration, next) : next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [media?.isPlaying, media?.duration, trackKey]);

  useEffect(() => {
    if (!media?.title || !media.artist) {
      setLyrics(null);
      setLyricsStatus('idle');
      setLyricsError(null);
      return;
    }

    const controller = new AbortController();
    setLyrics(null);
    setLyricsStatus('loading');
    setLyricsError(null);

    fetchTrackLyrics({
      title: media.title,
      artist: media.artist,
      album: media.album,
      duration: media.duration,
    }, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setLyrics(result);
        setLyricsStatus(result ? 'ready' : 'not-found');
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setLyricsStatus('error');
        setLyricsError(error instanceof Error ? error.message : 'Could not load lyrics.');
      });

    return () => controller.abort();
  }, [trackKey]);

  const lines = lyrics?.lines ?? [];
  const words = useMemo<LyricWord[]>(() => {
    const countSyllables = (value: string) => {
      const word = value.toLowerCase().replace(/[^a-z]/g, '');
      if (!word) return 1;
      const groups = word.match(/[aeiouy]+/g)?.length ?? 1;
      return Math.max(1, groups - (word.endsWith('e') && groups > 1 ? 1 : 0));
    };

    return lines.flatMap((line, lineIndex) => {
      // Use real per-word timestamps whenever LRCLIB supplies them.
      if (line.words?.length) {
        return line.words.map(item => ({ word: item.word, time: item.time, exact: true }));
      }

      const tokens = line.text.split(/\s+/).filter(Boolean);
      if (!tokens.length) return [];

      const nextLineTime = lines[lineIndex + 1]?.time;
      const rawWindow = nextLineTime !== undefined
        ? nextLineTime - line.time
        : duration > line.time ? duration - line.time : 3.5;
      const window = Math.max(0.5, Math.min(12, rawWindow || 3.5));
      const weights = tokens.map(token => {
        const clean = token.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '');
        const syllables = countSyllables(clean);
        const punctuationPause = /[,;:]$/.test(token) ? 0.35 : /[.!?]$/.test(token) ? 0.55 : 0;
        return Math.max(1, syllables) + punctuationPause * 2;
      });
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let elapsedWeight = 0;

      return tokens.map((token, wordIndex) => {
        const time = line.time + (elapsedWeight / totalWeight) * window;
        elapsedWeight += weights[wordIndex];
        return {
          word: token.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, ''),
          time,
          exact: false,
        };
      }).filter(item => item.word.length > 0);
    }).sort((a, b) => a.time - b.time);
  }, [lines, duration]);

  const activeLine = useMemo(() => {
    if (!lines.length) return -1;
    let index = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= playbackPosition) index = i;
      else break;
    }
    return index;
  }, [lines, playbackPosition]);

  const activeWord = useMemo(() => {
    if (!words.length) return -1;
    let index = -1;
    for (let i = 0; i < words.length; i++) {
      if (words[i].time <= playbackPosition) index = i;
      else break;
    }
    return index;
  }, [words, playbackPosition]);

  const sessionStatus = hasMedia ? (playing ? 'PLAYING' : 'PAUSED') : mediaSupported ? 'WAITING FOR MEDIA' : 'WINDOWS ONLY';
  const trackTitle = media?.title ?? 'No system media detected';
  const trackArtist = media?.artist || (hasMedia ? 'Artist unavailable' : 'Start playback in a supported app');
  const sourceName = media?.sourceAppId ?? (mediaError ? 'MEDIA MONITOR UNAVAILABLE' : 'SYSTEM MEDIA SESSION');
  const activeLineText = activeLine >= 0 ? lines[activeLine]?.text : '';
  const activeWordText = activeWord >= 0 ? words[activeWord]?.word : '';
  const exactWordCount = words.filter(word => word.exact).length;
  const exactWordRatio = words.length ? exactWordCount / words.length : 0;
  const lyricLabel = lyricsStatus === 'loading'
    ? 'SEARCHING LRCLIB'
    : lyricsStatus === 'ready'
      ? (exactWordRatio === 1 && lyrics?.wordSynced ? 'WORD-SYNCED · EXACT TIMING' : exactWordRatio > 0 ? 'MIXED · EXACT + ESTIMATED' : lyrics?.synced ? 'SYNCED LINES · ESTIMATED WORDS' : 'UNSYNCED · ESTIMATED TIMING')
      : lyricsStatus === 'not-found'
        ? 'LYRICS NOT FOUND'
        : lyricsStatus === 'error'
          ? 'LYRICS SERVICE ERROR'
          : 'WAITING FOR TRACK';

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Waves size={18} /></div>
          <span>LYRIC<span className="brand-accent">FLOW</span></span>
          <span className="version">BETA 0.3</span>
        </div>
        <div className="top-actions">
          <span className="status-dot" /> {sessionStatus}
          <button className="icon-button" onClick={() => setShowSettings(v => !v)} title="Settings"><Settings2 size={17} /></button>
        </div>
      </header>

      <section className="workspace">
        <div className="section-heading">
          <div><p className="eyebrow">NOW VISUALIZING</p><h1>Branches <span>Visualizer</span></h1></div>
          <button className="mode-select">Branches <ChevronDown size={14} /></button>
        </div>

        <div className="visual-stage">
          <div className="red-frame">
            <span className="frame-corner tl" /><span className="frame-corner tr" />
            <span className="frame-corner bl" /><span className="frame-corner br" />
          </div>
          <div className="stage-meta"><span>{lyricLabel}</span><span>MEDIA DETECTION <i /></span></div>
          <BranchVisualizer lyrics={words} active={activeWord} progress={duration > 0 ? playbackPosition / duration : 0} playing={playing} density={density} />
          <AnimatePresence mode="sync">
            <motion.div key={trackKey + '|' + lyricsStatus + '|' + activeWord} className="active-lyric" initial={{ opacity: 0, y: 8, filter: 'blur(5px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .28 }}>
              <><span>{lyricsStatus === 'ready' && activeWordText ? activeWordText : lyricsStatus === 'loading' ? 'Finding your lyrics…' : lyricsStatus === 'error' ? 'Lyrics unavailable' : lyricsStatus === 'not-found' ? 'No lyrics found for this track' : 'Play a track to begin'}</span>{lyricsStatus === 'ready' && activeLineText && <small className="active-lyric-context">{activeLineText}</small>}</>
            </motion.div>
          </AnimatePresence>
          <div className="stage-footer"><span>{activeLine >= 0 ? `LINE ${String(activeLine + 1).padStart(2, '0')} / ${String(lines.length).padStart(2, '0')}` : 'AWAITING LYRICS'}</span><span>BRANCH DENSITY {density}</span></div>
        </div>

        <div className="track-row">
          <div className="album-art"><div className="album-sun" /><div className="album-mountain" /><span>LYRIC<br />FLOW</span></div>
          <div className="track-info">
            <h2>{trackTitle}</h2>
            <p>{trackArtist}{media?.album ? <><span>·</span>{media.album}</> : null}</p>
            <div className="track-tags"><span><i /> {hasMedia ? sessionStatus : 'NO ACTIVE SESSION'}</span><span>{sourceName}</span></div>
          </div>
          <button className="icon-button expand-button" title="Fullscreen preview" disabled><Maximize2 size={17} /></button>
        </div>

        <div className="player">
          <div className="player-controls">
            <button className="transport" disabled title="System media controls are not available yet"><SkipBack size={17} /></button>
            <button className="play-button" disabled title="Playback is controlled by your media app">{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
            <button className="transport" disabled title="System media controls are not available yet"><SkipForward size={17} /></button>
          </div>
          <div className="timeline">
            <div className="time-labels"><span>{formatTime(playbackPosition)}</span><span>{formatTime(duration)}</span></div>
            <input aria-label="System media position" type="range" min="0" max={Math.max(duration, 1)} step=".1" value={Math.min(playbackPosition, Math.max(duration, 1))} readOnly style={{ '--progress': `${duration > 0 ? playbackPosition / duration * 100 : 0}%` } as CSSProperties} />
          </div>
          <Volume2 size={17} className="volume-icon" /><span className="volume-label">SYSTEM</span>
        </div>

        {showSettings && (
          <motion.div className="settings-pop" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="settings-title">Visualizer settings <button onClick={() => setShowSettings(false)}>×</button></div>
            <label>Branch density <strong>{density}</strong></label>
            <input type="range" min="3" max="10" value={density} onChange={e => setDensity(Number(e.target.value))} />
            <p>Adjusts how many word paths spread across the canvas.</p>
          </motion.div>
        )}

        <footer className="bottom-note">
          <span><AudioLines size={13} /> LYRICFLOW ENGINE</span>
          <span>{lyricsStatus === 'error' ? (lyricsError ?? 'LYRICS SERVICE ERROR') : lyricsStatus === 'ready' ? `${lyricLabel} · LRCLIB` : lyricsStatus === 'not-found' ? 'NO MATCHING LYRICS · TRY ANOTHER TRACK' : hasMedia ? 'MEDIA METADATA DETECTED · FETCHING LYRICS' : mediaError ?? (mediaSupported ? 'PLAY A TRACK IN YOUTUBE MUSIC, A BROWSER OR A MEDIA PLAYER' : 'SYSTEM MEDIA DETECTION REQUIRES WINDOWS 10 1809+') }</span>
        </footer>
      </section>
    </main>
  );
}

function formatTime(value: number) {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
