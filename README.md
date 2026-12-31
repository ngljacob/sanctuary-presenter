# Sanctuary — Church Presentation App (Stage 1)

One laptop, one window, one operator. Built with Electron, React, and TypeScript.

## What's Included in Stage 1

- **Multi-display detection & live assignment**: Automatically detects connected displays via Electron's `screen` API, assigns **TV (Congregation)** and **Monitor (Choir)**, lets you **Swap Screens** or **Identify Displays** in one click, and includes a **Single-screen test mode (Windowed outputs)** so you can verify both independent output windows even on one laptop screen.
- **Pixel-accurate live previews**: `ON TV NOW` and `ON MONITOR NOW` use the exact same 16:9 `OutputStage` renderer as the external output windows.
- **One-click Screen Modes**:
  - **Same**: TV and Monitor display the same content.
  - **Choir**: TV displays clean lyrics; Monitor displays musical staff contour, key/tempo/dynamics, vocal cues, lyrics, and next-line preview.
  - **Stage**: TV displays content; Monitor displays current slide, next slide, live clock, and speaker/operator notes.
  - **Separate**: Route Item A to TV and Item B to Monitor independently.
- **Always-visible Emergency Controls**: **Black (`B`)**, **Logo (`L`)**, and **Clear Text (`C`)**.
- **Six Worship Themes**: Grace Ivory, Pastel Dawn, Still Waters, Calvary, Evergreen, and Starlight, with offline bundled fonts (`Atkinson Hyperlegible`, `Source Sans 3`, `Lora`, `Inter`).
- **Safety-first controls**: Single click previews a slide; double click or `Enter` sends it live (marked with a red border).

## Running Locally

```powershell
# Development mode (Vite + Electron desktop app)
npm run dev

# Production build + launch Electron
npm run start

# Run tests & typecheck
npm run typecheck
npm test
```

## Keyboard & Presentation Clicker Shortcuts

Standard USB/Bluetooth presentation clickers (Logitech R400/R500/R800, Spotlight, DinoFire, etc.) work out of the box — plug the receiver into the laptop and advance TV lyrics while the Choir Notes Video keeps playing smoothly on the Desktop Monitor.

| Key / Clicker Button | Action |
| --- | --- |
| `Right Arrow` / `PageDown` (Clicker Next) | Next slide |
| `Left Arrow` / `PageUp` (Clicker Back) | Previous slide |
| `Enter` | Send previewed slide live |
| `P` | Toggle Present (TV & Monitor outputs) |
| `S` | Share Window or Screen (Chrome, YouTube, Canva, Zoom, etc.) |
| `Ctrl + F` | Focus search |
| `B` or `.` (Clicker Black) | Toggle Black screen |
| `L` | Toggle Church Logo screen |
| `C` | Toggle Clear Text (keep background) |
| `Space` | Play / Pause video |
