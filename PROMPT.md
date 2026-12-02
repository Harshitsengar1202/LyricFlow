# LyricFlow — Master Build Prompt

Act as a senior Electron desktop engineer, React/TypeScript architect, creative-coding specialist, and product designer. Build **LyricFlow**, an original cross-platform desktop lyrics visualizer for Windows 10/11 and macOS. It may take inspiration from the supplied Verci Lyrics reference reel, but must use original branding, implementation, and UI assets.

## Non-negotiable visual target: Branches mode

The intended look is **not** a botanical tree, not a radial mind map, and not a generic karaoke list.

- Deep black, nearly empty canvas.
- Thin, angular, open-looking red frame / corner-line motif around the visualization area.
- Small warm gold / amber lyric words distributed as nodes across the stage.
- Fine, delicate gold connecting lines between words, forming an evolving branching constellation / network.
- The currently sung word becomes the focal point: larger, brighter, and optionally accented with a restrained red glow or node.
- Other words remain smaller and dimmer, with older words fading gradually rather than disappearing abruptly.
- The network changes over time as the lyric sequence progresses. It should feel like words are being laid out into a connected visual composition, not like a static diagram.
- Album artwork / current track information can sit in a compact secondary area, outside the main network.
- Keep the composition cinematic, minimal, dark, and high contrast. Avoid excessive UI chrome, bright gradients, large cards, and generic equalizer bars.

## Core behaviour

1. Display actual lyrics from the selected music provider.
2. Parse LRC timestamps and synchronize line-level lyrics to playback position.
3. Use word-level timestamps when the provider supplies them. If only line-level timestamps exist, implement a clearly-labelled estimated word progression; do not falsely claim exact word synchronization.
4. Generate stable lyric nodes and edges. Use deterministic layout so nodes do not randomly jump on every render.
5. Animate edge drawing, node appearance, subtle drift, active-word focus, and fading using Canvas or SVG.
6. Correctly handle play, pause, resume, seek, track changes, missing lyrics, and playback interruptions.
7. Keep rendering efficient; target 60 FPS on ordinary laptops and pause/reduce animation when hidden or minimized.

## Desktop application

- Electron + React + TypeScript + Vite.
- Secure Electron defaults: `contextIsolation: true`, `nodeIntegration: false`, minimal validated preload/IPC bridge.
- Main dashboard and a separate transparent, frameless, always-on-top lyrics overlay window.
- Overlay can be dragged, repositioned, resized, shown/hidden, and assigned to a monitor.
- Optional click-through mode, opacity control, and global keyboard shortcuts.
- Windows and macOS packaging with electron-builder.

## Music and lyrics integrations

- Spotify integration using OAuth 2.0 Authorization Code with PKCE.
- Read current track, artist, album art, duration, playback state, and playback position through supported Spotify endpoints.
- Design a provider interface so Apple Music can be added later without rewriting the visualizer.
- Lyrics provider adapter for LRCLIB or another legally usable lyrics source.
- Handle API errors, rate limits, unavailable lyrics, instrumental tracks, and stale playback state.
- Never hardcode client secrets. Keep tokens out of renderer code and use secure storage.
- Do not scrape private music-service endpoints or bypass DRM.

## UI and customization

- Main dashboard: current track, connection state, visualization preview, playback controls, theme/settings.
- Branches is the signature mode. Additional modes may include clean floating lyrics and a restrained kinetic-typography mode.
- Customizable node density, line opacity, branch spread, word scale, active-word glow, font, animation speed, frame visibility, and color palette.
- Include accessible controls, loading/error/empty states, reduced-motion support, and keyboard navigation.

## Engineering requirements

- Modular architecture: Electron main, preload, renderer, music providers, lyrics providers, synchronization engine, visualizer engine, settings persistence.
- Strict TypeScript, reusable components, clear types, input validation, error handling, and meaningful tests.
- Include mock/demo mode, but visibly label simulated data and never confuse it with real Spotify playback.
- Provide `.env.example`, setup instructions, build instructions, and troubleshooting documentation.
- Build and test in small milestones. Do not stop at a static dashboard or screenshot.

## Deliverables

- Complete source code and project structure.
- Runnable development setup.
- Windows installer and macOS DMG build configuration.
- README, environment example, tests, and architecture notes.
- A working Branches visualizer driven by real lyric timestamps.

Start by inspecting the existing LyricFlow starter project and preserving its working code. Implement the visualizer and playback timeline first, then Spotify, lyrics retrieval, native overlay, settings, tests, and packaging. At every stage distinguish implemented features from placeholders.
