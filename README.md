# LyricFlow

**A cross-platform desktop lyrics visualizer with an animated Branches mode.**

LyricFlow is an original Electron + React desktop application concept inspired by the supplied Verci Lyrics reference reel. Its signature visualizer renders lyric words as warm-gold nodes connected by fine, evolving lines on a near-black stage, with a thin red angular frame and a highlighted active word.

> **Current status: early integration prototype (v0.2.0).** The Windows desktop app now has a native System Media Transport Controls (SMTC/GSMTC) monitor that can detect exposed media sessions and display track metadata, playback state, and timeline position. The visualizer lyrics and playback controls are still demo-only. Live lyrics retrieval and synchronization, macOS/Linux media detection, YouTube Music-specific fallback, and the separate desktop overlay are not implemented yet.

## Implemented

- Animated Canvas-based branching lyric network.
- Active-word focus with warm gold and restrained red accents.
- Demo play/pause and seek controls, visibly labelled as preview.
- Adjustable branch density.
- Electron desktop shell with context isolation enabled and Node integration disabled.
- Windows system media-session detection through @coooookies/windows-smtc-monitor.
- Safe, narrow preload IPC bridge for reading media metadata in the renderer.
- Displays the current detected app, title, artist, album, play/pause state, and reported timeline.

## Windows media detection notes

- Requires Windows 10 version 1809 (build 17763) or newer.
- Reads media sessions that publish Windows System Media Transport Controls metadata. It does not capture, record, or analyze audio.
- Browser-based services such as YouTube Music are detectable only when the browser exposes a compatible Windows media session.
- Some apps do not publish complete metadata or a reliable timeline. In those cases LyricFlow may show no session or incomplete information.
- This milestone detects metadata only. It does not yet synchronize the demo lyric words to the detected playback position.

## Tech stack

- Electron, React 18, TypeScript, Vite
- Framer Motion and Canvas 2D
- @coooookies/windows-smtc-monitor (Windows native media-session bridge)
- electron-builder

## Requirements

- Node.js 20 or newer and npm
- Windows 10 version 1809+ for system media detection
- Windows or macOS for the configured desktop packaging targets

## Getting started

    npm install
    npm run dev

The Vite preview runs in your browser; native media detection is available only in the Electron desktop app.

To run the Electron desktop shell during development:

    npm run electron:dev

Build and package the desktop application for the current operating system:

    npm run build

Build targets are configured for a Windows NSIS installer and a macOS DMG. Build each platform on its supported operating system. The Windows native media-session dependency is optional at runtime on non-Windows platforms.

## Project structure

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

## Development roadmap

1. Prototype — dashboard and animated Branches renderer.
2. System media detection — Windows SMTC/GSMTC metadata and playback timeline (implemented; needs runtime verification on a Windows machine).
3. Lyrics provider — adapter for a legally usable lyrics source, including LRC parsing and track matching.
4. Synchronization engine — drive line-level lyrics from media timeline; use word-level timing when supplied, or clearly label estimated word progression.
5. Fallback playback — local audio + LRC when a system session is unavailable; investigate a supported YouTube Music browser integration only if needed.
6. Platform adapters — evaluate native media-session support for macOS and Linux.
7. Desktop overlay and polish — transparent always-on-top window, settings, accessibility, reduced motion, tests, and packaging verification.

## Important implementation notes

- Do not capture or record system audio. Use supported OS media-session metadata and timeline APIs.
- A media session may be missing or incomplete even while sound is playing; do not claim universal detection.
- Do not scrape private music-service endpoints, bypass DRM, or imply unsupported provider APIs exist.
- Keep Electron context isolation enabled and Node integration disabled.
- Validate IPC messages and expose only the minimum required preload API.
- Do not claim exact word synchronization when the available lyrics contain only line-level timestamps.
- Keep simulated demo playback and demo lyrics visibly labelled as a preview.

## License

No license has been selected yet. Until one is added, all rights are reserved by the repository owner.
