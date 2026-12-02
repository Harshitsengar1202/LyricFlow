import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, ChevronDown, Maximize2, Pause, Play, Settings2, SkipBack, SkipForward, Volume2, Waves } from 'lucide-react';
import BranchVisualizer from './components/BranchVisualizer';

const demoText = [
  "It's finally on windows",
  "I can feel the lights around me",
  "Every little moment comes alive",
  "We are moving through the night",
  "Stay with me until the sunrise",
  "Everything is glowing now",
  "I can hear the world breathe",
];
const lyrics = demoText.flatMap((line, li) =>
  line.split(' ').map((word, wi) => ({ word: word.replace(/[.,!?]/g, ''), time: li * 5 + wi * .62 })),
);

export default function App() {
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [density, setDensity] = useState(6);
  const [showSettings, setShowSettings] = useState(false);
  const duration = 36;
  const active = useMemo(
    () => Math.max(0, lyrics.findIndex((l, i) => elapsed >= l.time && (i === lyrics.length - 1 || elapsed < lyrics[i + 1].time))),
    [elapsed],
  );

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setElapsed(v => v >= duration ? 0 : v + .1), 100);
    return () => clearInterval(id);
  }, [playing]);

  const seek = (value: number) => setElapsed(Math.max(0, Math.min(duration, value)));

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Waves size={18} /></div>
          <span>LYRIC<span className="brand-accent">FLOW</span></span>
          <span className="version">BETA 0.1</span>
        </div>
        <div className="top-actions">
          <span className="status-dot" /> DEMO SESSION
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
          <div className="stage-meta"><span>LIVE LYRIC NETWORK</span><span>SYNC ENGINE <i /></span></div>
          <BranchVisualizer lyrics={lyrics} active={active} progress={elapsed / duration} playing={playing} density={density} />
          <AnimatePresence mode="wait">
            <motion.div key={active} className="active-lyric" initial={{ opacity: 0, y: 8, filter: 'blur(5px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .28 }}>
              {lyrics[active]?.word}
            </motion.div>
          </AnimatePresence>
          <div className="stage-footer"><span>NODE {String(active + 1).padStart(2, '0')} / {String(lyrics.length).padStart(2, '0')}</span><span>BRANCH DENSITY {density}</span></div>
        </div>

        <div className="track-row">
          <div className="album-art"><div className="album-sun" /><div className="album-mountain" /><span>AFTER<br />HOURS</span></div>
          <div className="track-info">
            <h2>It's Finally on Windows</h2>
            <p>The Weeknd <span>·</span> Starboy (feat. Daft Punk)</p>
            <div className="track-tags"><span><i /> DEMO TRACK</span><span>BRANCHES MODE</span></div>
          </div>
          <button className="icon-button expand-button" title="Fullscreen preview"><Maximize2 size={17} /></button>
        </div>

        <div className="player">
          <div className="player-controls">
            <button className="transport" onClick={() => seek(0)}><SkipBack size={17} /></button>
            <button className="play-button" onClick={() => setPlaying(v => !v)}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
            <button className="transport" onClick={() => seek(0)}><SkipForward size={17} /></button>
          </div>
          <div className="timeline">
            <div className="time-labels"><span>{formatTime(elapsed)}</span><span>{formatTime(duration)}</span></div>
            <input aria-label="Playback position" type="range" min="0" max={duration} step=".1" value={elapsed} onChange={e => seek(Number(e.target.value))} style={{ '--progress': `${elapsed / duration * 100}%` } as CSSProperties} />
          </div>
          <Volume2 size={17} className="volume-icon" /><span className="volume-label">80%</span>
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
          <span>PLAYBACK IS SIMULATED IN THIS PREVIEW</span>
        </footer>
      </section>
    </main>
  );
}

function formatTime(value: number) {
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
