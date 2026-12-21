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

1. Display actual lyrics matched to the detected or selected track.
2. Parse LRC timestamps and synchronize line-level lyrics to playback position.
3. Use word-level timestamps when the provider supplies them. If only line-level timestamps exist, implement a clearly-labelled estimated word progression; do not falsely claim exact word synchronization.
4. Generate stable lyric nodes and edges. Use deterministic layout so nodes do not randomly jump on every render.
5. Animate edge drawing, node appearance, subtle drift, active-word focus, and fading using Canvas or SVG.
6. Correctly handle play, pause, resume, seek, track changes, missing lyrics, and playback interruptions.
7. Keep rendering efficient; target 60 FPS on ordinary laptops and pause/reduce animation when hidden or minimized.

## Desktop application

- Electron + React + TypeScript + Vite.
- Secure Electron defaults: context isolation enabled, Node integration disabled, minimal validated preload/IPC bridge.
- Main dashboard and a separate transparent, frameless, always-on-top lyrics overlay window.
- Overlay can be dragged, repositioned, resized, shown/hidden, and assigned to a monitor.
- Optional click-through mode, opacity control, and global keyboard shortcuts.
- Windows and macOS packaging with electron-builder.

## Media-session integrations

- Prefer operating-system media-session APIs over audio capture or provider-specific scraping.
- Windows: use Global System Media Transport Controls (GSMTC) to enumerate exposed sessions and read title, artist, album, playback state, and timeline position.
- Treat the Windows session as unavailable when the player/browser does not publish a compatible media session. Do not promise universal detection.
- Keep a platform adapter interface so macOS and Linux implementations can be added independently.
- YouTube Music may be supported when the browser publishes a compatible Windows media session. Only investigate a browser extension or other integration as a separately scoped fallback, using supported interfaces.
- Do not integrate Spotify playback synchronization. Do not scrape private music-service endpoints, capture system audio, or bypass DRM.

## Lyrics integrations

- Create a lyrics provider adapter for LRCLIB or another legally usable lyrics source.
- Match by title and artist, handle ambiguous matches, instrumental tracks, missing lyrics, API errors, rate limits, and stale results.
- Parse LRC timestamps and preserve multiple timestamps per line.
- Do not claim exact word synchronization when only line-level timestamps are available; label estimated word timing clearly.
- Keep provider requests and parsing outside the visualizer component.

## UI and customization

- Main dashboard: detected media track, connection state, visualization preview, playback controls where supported, and settings.
- Branches is the signature mode. Additional modes may include clean floating lyrics and a restrained kinetic-typography mode.
- Customizable node density, line opacity, branch spread, word scale, active-word glow, font, animation speed, frame visibility, and color palette.
- Include accessible controls, loading/error/empty states, reduced-motion support, and keyboard navigation.
- Clearly distinguish live media metadata, synchronized lyrics, and demo placeholders in the UI.

## Engineering requirements

- Modular architecture: Electron main, preload, renderer, media-session providers, lyrics providers, synchronization engine, visualizer engine, settings persistence.
- Strict TypeScript, reusable components, clear types, input validation, error handling, and meaningful tests.
- Keep native media-session modules in Electron main; expose only a minimal typed IPC API.
- Include mock/demo mode, but visibly label simulated data and never confuse it with live media or lyrics.
- Provide setup instructions, build instructions, and troubleshooting documentation.
- Build and test in small milestones. Do not stop at a static dashboard or screenshot.

## Deliverables

- Complete source code and project structure.
- Runnable development setup.
- Windows installer and macOS DMG build configuration.
- README, tests, and architecture notes.
- A working Branches visualizer driven by real lyric timestamps.

Start by inspecting the existing LyricFlow project and preserving its working code. Implement and verify Windows media-session detection first, then lyrics retrieval and synchronization, local audio/LRC fallback, other platform adapters, native overlay, settings, tests, and packaging. At every stage distinguish implemented features from placeholders.
