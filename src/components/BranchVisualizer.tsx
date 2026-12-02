import { useEffect, useMemo, useRef } from 'react';

type Lyric = { word: string; time: number };
type Props = { lyrics: Lyric[]; active: number; progress: number; playing: boolean; density: number };
type Node = { x: number; y: number; lyric: number; branch: number; phase: number; size: number };

export default function BranchVisualizer({ lyrics, active, progress, playing, density }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodes = useMemo<Node[]>(() => {
    const out: Node[] = [];
    const branches = Math.max(3, Math.min(7, Math.ceil(density / 2)));
    const cx = 0.5, cy = 0.53;
    lyrics.forEach((_, i) => {
      const branch = i % branches;
      const level = Math.floor(i / branches) + 1;
      const base = (branch / branches) * Math.PI * 2 - Math.PI / 2;
      const angle = base + Math.sin(level * 1.7 + branch) * 0.24;
      const radius = 0.055 + level * 0.047;
      out.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius * 0.66,
        lyric: i, branch, phase: i * 0.83, size: i % 5 === 0 ? 1.2 : 0.85,
      });
    });
    return out;
  }, [lyrics, density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let start = performance.now();

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width, h = rect.height;
      ctx.clearRect(0, 0, w, h);
      const t = (now - start) / 1000;
      const cx = w * 0.5, cy = h * 0.53;
      const pts = nodes.map(n => ({
        ...n,
        px: n.x * w + (playing ? Math.sin(t * 0.55 + n.phase) * 3 : 0),
        py: n.y * h + (playing ? Math.cos(t * 0.48 + n.phase) * 2 : 0),
      }));

      pts.forEach((p, i) => {
        const previous = i > 0 && pts[i - 1].branch === p.branch
          ? pts[i - 1] : { px: cx, py: cy };
        const isLive = p.lyric === active;
        ctx.beginPath();
        ctx.moveTo(previous.px, previous.py);
        const mx = (previous.px + p.px) / 2 + Math.sin(p.phase) * 9;
        const my = (previous.py + p.py) / 2 - 8;
        ctx.quadraticCurveTo(mx, my, p.px, p.py);
        ctx.strokeStyle = isLive ? 'rgba(255,63,54,.9)' : `rgba(191,151,75,${p.lyric <= active ? .42 : .12})`;
        ctx.lineWidth = isLive ? 1.5 : .7;
        ctx.stroke();

        if (i % Math.max(1, Math.ceil(pts.length / 12)) === 0) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(p.px, p.py);
          ctx.strokeStyle = 'rgba(175,132,58,.075)';
          ctx.lineWidth = .55;
          ctx.stroke();
        }

        const alpha = p.lyric <= active ? 1 : .32;
        ctx.beginPath();
        ctx.arc(p.px, p.py, isLive ? 3.2 : 1.5 * p.size, 0, Math.PI * 2);
        ctx.fillStyle = isLive ? '#ff493e' : `rgba(214,174,99,${alpha})`;
        ctx.shadowColor = isLive ? '#ff382d' : 'transparent';
        ctx.shadowBlur = isLive ? 14 : 0;
        ctx.fill();
        ctx.shadowBlur = 0;

        const word = lyrics[p.lyric]?.word ?? '';
        ctx.font = `${isLive ? '600' : '400'} ${isLive ? 15 : Math.max(9, 11 * p.size)}px Inter, Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLive ? '#ff6659' : p.lyric <= active ? 'rgba(219,177,105,.88)' : 'rgba(174,139,83,.42)';
        ctx.fillText(word, p.px, p.py + (isLive ? -15 : -10));
      });

      if (pts[active]) {
        const p = pts[active];
        const pulse = playing ? (Math.sin(t * 4) + 1) * .5 : 0;
        ctx.beginPath();
        ctx.arc(p.px, p.py, 8 + pulse * 4, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,70,57,${.2 + pulse * .35})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,70,55,.7)';
      ctx.fill();
      if (playing) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [nodes, lyrics, active, progress, playing]);

  return <canvas ref={canvasRef} className="branch-canvas" aria-label="Animated branching lyrics visualizer" />;
}
