# LyricFlow

**A cross-platform desktop lyrics visualizer with an animated Branches mode.**

LyricFlow is an original Electron + React desktop application concept inspired by the visual experience in the supplied reference reel. Its signature visualizer renders lyric words as warm-gold nodes connected by fine, evolving lines on a near-black stage, with a thin red angular frame and a highlighted active word.

> **Current status: prototype.** The current playback and lyrics are simulated demo data. Spotify, Apple Music, live lyrics retrieval, exact word-level synchronization, and the separate desktop overlay are not implemented yet.

## Preview features

- Animated Canvas-based branching lyric network.
- Active-word focus with warm gold and restrained red accents.
- Play/pause and seek controls for the demo timeline.
- Adjustable branch density.
- Dark dashboard with track information and visualizer settings.
- Electron desktop shell with context isolation enabled and Node integration disabled.

## Tech stack

- Electron
- React 18
- TypeScript
- Vite
- Framer Motion
- Canvas 2D
- electron-builder

## Requirements

- Node.js 20 or newer
- npm
- Windows 10/11 or macOS for the native desktop build

## Getting started

```bash
npm install
npm run dev
```

The Vite preview runs in your browser. To run the Electron desktop shell during development:

```bash
npm run electron:dev
```

Build the renderer and package the desktop application for the current operating system:

```bash
npm run build
```

Build targets are configured for a Windows NSIS installer and a macOS DMG. Build each platform on its supported operating system.

## Project structure

```text
LyricFlow/
├── electron/
│   ├── main.ts
│   └── preload.ts
├── src/
│   ├── components/
│   │   └── BranchVisualizer.tsx
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── PROMPT.md
└── README.md
```

## Development roadmap

1. **Prototype** — dashboard, simulated playback, animated Branches renderer.
2. **Music provider** — Spotify OAuth 2.0 Authorization Code with PKCE and current playback detection.
3. **Lyrics provider** — provider adapter for a legally usable lyrics source such as LRCLIB, including LRC parsing.
4. **Synchronization** — line timestamps first; word-level timing only when provided or clearly marked as estimated.
5. **Desktop overlay** — transparent, frameless, always-on-top BrowserWindow with position, monitor, opacity, and shortcut controls.
6. **Polish** — settings persistence, accessibility, reduced-motion support, tests, and packaging verification.

## Important implementation notes

- Do not put client secrets or long-lived access tokens in renderer code.
- Keep Electron's `contextIsolation` enabled and `nodeIntegration` disabled.
- Validate all IPC messages and expose only the minimum required preload API.
- Do not scrape private music-service endpoints or bypass DRM.
- Do not claim exact word synchronization when the available lyrics contain only line-level timestamps.
- Keep simulated demo playback visibly labelled as a demo.

## Configuration

No API credentials are required for the current demo prototype. When Spotify support is added, document required environment variables in `.env.example` and keep secrets out of source control.

## License

No license has been selected yet. Until one is added, all rights are reserved by the repository owner.
