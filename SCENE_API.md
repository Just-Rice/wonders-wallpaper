# Wonders Wallpaper: scene contract

A scene is a folder. The app renders it full-screen behind the desktop icons in a
WebKit view (Safari engine, WebGL available, no network needed).

```
<scenes root>/
  shared/three.min.js        three.js r128, provided by the app
  <id>/
    scene.json               manifest (required)
    scene.html               entry page (name set by "entry")
    ...                      anything else the scene needs, loaded by relative path
```

## Where scenes live

- **Built in:** `Wonders Wallpaper.app/Contents/Resources/Scenes/` (from `Scenes/` in this project; rebuild with `./build.sh`).
- **Drop-in, no rebuild:** `~/Library/Application Support/Wonders Wallpaper/Scenes/<id>/`.
  A folder here overrides a built-in scene with the same id. The menu bar item
  "Open scenes folder" opens it, and "Reload scene" picks up changes.

## scene.json

```json
{ "id": "colosseum", "name": "Colosseum", "location": "Rome, Italy", "entry": "scene.html", "version": "1" }
```

The seven wonder ids the menu knows about (each shows "coming soon" until its folder exists):
`taj-mahal`, `great-wall`, `petra`, `colosseum`, `chichen-itza`, `machu-picchu`, `christ-the-redeemer`.
Any other id appears in the Wonder menu below them.

## What scene.html must do

1. Fill the whole window. No UI, text or cursor interaction; the window ignores the mouse.
2. Read its starting settings from the query string:
   - `mode` = `live` (real-time, follows the clock), `loop` (seamless fixed loop), `still` (redraw about once a minute only)
   - `fps` = frame cap, 15 / 30 / 60
   - `speed` = clock multiplier: 1 real time, 24 one day per hour, 1440 one day per minute
   - `hour` = time of day to start at, 0–24 (decimal), or `-1` to follow the Mac's clock.
     Scene time = start hour + real time elapsed × speed, so the sun keeps moving from a set time.
   - `audio` = `1` if this window should play the music (only the menu-bar display does), `0` otherwise
   - `vol` = starting music volume, 0–1
3. Define `window.WallpaperScene` with these methods (the app calls them live):
   - `setMode(mode)`, `setPaused(bool)`, `setFPS(n)`, `setSpeed(n)`
   - `setHour(h)`: jump to that time of day (called continuously while the user drags the slider,
     so it must be cheap); `setHour(-1)` goes back to following the clock.
     `setSpeed` must keep the sun where it is and only change how fast it moves.
   - `loop` mode may ignore the hour (the Taj loop is always golden hour).
   - `setVolume(v)`: music volume 0–1 (0 should stop the audio engine to save CPU).
   - `setAudioPaused(bool)`: pause/resume the music. The app pauses visuals when windows cover the
     desktop but keeps the music playing; it pauses both for user pause, screen sleep, lock and screensaver.
   - While paused, render nothing (keep the requestAnimationFrame loop cheap or stopped).
4. Optional: after the first frame, call
   `window.webkit.messageHandlers.wallpaper.postMessage({ready: true})` (wrap in try/catch so it also runs in a browser).
5. Optional: a `thumbnail.png` (16:9, about 640×360) in the scene folder is shown on the gallery card.
6. Load libraries by relative path, e.g. `<script src="../shared/three.min.js">`. Nothing loads from the internet.

## Budget (this Mac mini has 8 GB and also runs the Minecraft server)

The placeholder Taj measured about 237 MB in total (WebContent 169 MB, GPU 48 MB, app 20 MB) and
about 18% of one CPU core at 30 fps on 2026-11-11. Aim to stay under roughly 400 MB.

## Testing a scene without the app

Open `scene.html?mode=live` in Chrome. Chrome blocks relative `file://` script loads unless
it is started with `--allow-file-access-from-files`, or serve the folder with
`python3 -m http.server` from the scenes root and open `http://localhost:8000/<id>/scene.html`.

## The shared engine (recommended)

`shared/engine.js` implements everything above. A scene folder only needs `scene.html` (copy any existing one)
and a `scene.js` that calls `Wonder.start(cfg)`. The keys are documented at the top of `engine.js`:
voxel grids (`B.grid(0.5)` = half-unit blocks, shapes like `box`, `cyl`, `onion`, `lathe`, `fill(fn)`),
heightfield terrain, reflective water (`water: {y, rects, deep, shallow, steep, len, swell, foam}`),
birds (they fly in from the sides and circle the focal point, spread at random round the ring),
clouds, storm (rain, lightning, thunder), aurora, lamps, `extras` for animated models,
and `music` — a generated soundscape described by a few numbers (root note, scale, instrument, nature sounds).

Every scene in 2026-11 was based on the lead photograph of its Wikipedia article (named in a comment at the top
of each `scene.js`); keep new work faithful to a real reference image, centrepiece first.
