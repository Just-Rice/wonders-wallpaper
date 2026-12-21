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
   - `snapshot(width)` (0.6.0): draw the frame shown now and return it as a JPEG data URL. The app shows it in place of
     the scene while the scene is unloaded; without it the desktop shows a plain colour until the scene is back.
   - `release()` (0.6.0, optional): let go of everything drawn and of the 3D context, keep the music.
   - A page opened with `?only=audio` plays the scene's music and draws nothing (the shared engine does all three).
4. Optional: after the first frame, call
   `window.webkit.messageHandlers.wallpaper.postMessage({ready: true})` (wrap in try/catch so it also runs in a browser).
   After an unload the app fades the scene in when this message comes (or after 20 s without one). An `?only=audio` page
   posts `{released: true}` when its music has started.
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

### Mood and light keys (engine v2.1, 2026-11-13)

- `sun: {az:[a6,a18], tint:[r,g,b], amt, boost, ambient}`: `az` sets the sun's compass bearing at 06:00 and 18:00
  (radians from the camera's side, positive towards +x), so a monument can be lit from the front all day;
  `tint` colours the low sun (golden hour), `boost` scales its strength, `ambient` scales the sky fill light.
- `sky: {horizon:'#hex', amt, zenith:'#hex', zamt}`: pull the horizon and top of the sky towards a colour in daylight.
- Clouds are puffy voxel cumulus; `clouds:{n,y:[a,b],z:[a,b],span,size,cell,seed}`.
- Build curved or fine parts (domes, statues, finials) on their own finer grid, for example `B.grid(0.25)` or `B.grid(0.125)`.
- Fitting a scene to a photograph: measure landmark pixels in the photo, solve the camera distance and focal length from
  two known widths at two known depths, then convert each landmark's pixel height to units with
  `height = (horizonY - pixelY) * depth / f`. The Taj was done this way.

### Birds (engine v2.2, 2026-11-15)

`birds: {kind, pattern, n, center:[x,z], ringR, rz, ringH, spreadR, spreadH, scale, depth:[a,b], storm, wind:[x,z]}`
- `kind`: `kite`, `eagle`, `gull`, `egret`, `swallow`, `starling` (or the old `plank`). Each has a natural default pattern:
  kites and eagles `soar` (banked circles, each on its own circle and height), gulls `wheel`, egrets `cross` the view in
  short lines (`depth` = how far away, as fractions of the camera's distance to `center`), swallows `dart`, starlings `murmur`.
- `pattern: 'hang'` makes gulls face into `wind` and hang on it; `storm: true` keeps birds out in a storm.
- Paths repeat every 60 s and never come within 1.5 wingspans of each other; birds fly in from the sides and leave at night.

### Scattered things never grow into each other (engine v2.3, 2026-11-21)

Trees, bushes and rocks scattered by a loop go in through `W.place(g, function(t){ W.tree(t, ...); })`. The engine draws
the thing on a scratch grid and keeps it only if none of its blocks lands on, or right beside, something placed before
it the same way (`{gap:0}` lets things touch but not overlap; `{also:[otherGrid]}` checks another grid too). It returns
whether the thing went in, so loops try until they have the count they want:
`for(i=0,n=0;i<600&&n<200;i++){...; if(W.place(g,function(t){...}))n++;}`. A building drawn through `W.place` (with
`{gap:0}`) becomes something trees keep clear of. Without this, neighbouring trees fuse into one blob (Yosemite's pines,
0.4.14). Every scene's scattered trees use it since 0.4.15; dense jungle fringes meant to read as one canopy may skip it.

### Lighter on memory, graphics and the processor (engine v2.4, 2026-11-27, for 0.5.0)

Every change here leaves the picture the same: all 39 test stills (13 scenes at golden hour, noon and night) were
compared pixel by pixel with 0.4.15. Scenes without water match exactly; water scenes differ by at most 11 single pixels,
where two faces meet at exactly the same depth on an edge and the drawing order now picks the other one.
- **Block faces take 12 bytes a corner** (`position`/`pw` Int16×4, `vcol` Uint8×4: face direction and glow ride in
  position.w, the brightness jitter in vcol.a). The old 3-component rows made the graphics layer keep a converted copy of
  every scene's geometry. All voxel meshes share one index buffer, so **never dispose a voxel geometry**.
- **Faces that can't be seen are not drawn.** The camera only sways a little, so a face that points away from every place
  it can be, or lies outside the widest view it can have (screens up to 4:1; a wider page reloads with `?cull=0`), is left
  out. The water's reflection draws only what can mirror into the part of the view where water is. Faces left out that
  can still cast a sun shadow go to shadow-only meshes, drawn only when the shadows are redrawn. This depends on the
  camera staying where `camera` puts it: **scene code must not move the camera**. `?cull=0` draws everything, for comparison.
- **The soft shadow is skipped on faces turned away from the sun** (it would dim light that is zero there).
- **The page wakes only when a frame is due** (at the frame rate; once a minute in still mode; never while paused).
- `Wonder.stats` now has `quads` (drawn), `reflQuads` (drawn in the reflection), `shadowQuads` and `frames`.

Measured in headless Chrome at 1920×1080, live mode, all 13 scenes together: memory 7.8 → 6.6 GB, GPU busy time
−22%, GPU power −11% to −20%, still mode about 2% of a CPU core → none. The tools are in `tools/` (see its README).

### Seasons (engine v2.5, 2026-11-27, for 0.5.0)

- `var S=Wonder.season(lat)` at the top of a scene (before `W.pal`) returns `'spring'`, `'summer'`, `'autumn'` or
  `'winter'` for latitude `lat` (south negative). `?season=auto` (the default) follows today's date there
  (meteorological seasons, flipped in the south); `?season=winter` etc. forces one on its middle day (15 Jan/Apr/Jul/Oct,
  six months on in the south); `?date=YYYY-MM-DD` stands in for today, for testing. `W.MONTH` (0-11) is there for wet
  and dry seasons. Build the scene from `S` (palette, weather, water, music); summer should stay the scene as it was.
- A scene that calls it gets the **real sun**: the clock's sunrise-to-sunset is spread over the engine's 6-18 day arc
  and the sun stands as high as it really does. `loopHour` and golden-hour tints stay arc hours, so the loop is golden
  hour in every season. Times follow the Mac's clock, with its summer time.
- **Named times**: `?hour=` and `WallpaperScene.setHour()` also take `dawn`, `morning`, `noon`, `afternoon`, `golden`
  (the scene's loopHour), `sunset`, `dusk`, `night`; they land on each season's own sun. `state()` adds `season`,
  `sunrise`, `sunset` (clock hours) and `arcHour`.
- With `season=auto`, a running scene checks once a minute: a new day moves the sun on; a new season reloads the page.
- `snow:{n, center:[x,y,z], size:[w,h,d], flake, sway}`: flakes drifting down through the box, looping every 60 s.
- `W.tree(..., {bare:true, trunk, twig})` draws a round, maple or jungle tree as limbs and twigs, a bush as a thicket of
  stems: the winter form of a leafy tree.
- A water level that changes with the season must still keep every block face out of the water's plane (Yosemite's
  spring river is at 0.55, between faces at 0.5 and 0.6); check with the magenta water test.
- Stills of a seasonal scene: `NAMED=1 EXTRA='&season=winter' tools/stills.sh ...` (named times follow each season).

### Soft clouds (engine v2.6, 0.6.0)

Clouds are soft cumulus now instead of voxel blocks: clusters of round puffs, sunlit on top and grey underneath, with
flat bases, fading into the haze, drifting in the shader (no per-frame work). The keys are unchanged
(`clouds:{n, y, z, span, size, seed, color, stormColor}`); `deck` (0..1) adds an overcast layer to the sky, and by
default follows the storm level, so stormy and grey-season skies are overcast instead of piled with clouds.
Measured on the Great Wall in summer (38 clouds) against 0.5.1's voxel clouds, three runs each in headless Chrome:
GPU power 0.51 W → 0.56 W on average, inside the run-to-run spread (0.48–0.61 W); memory, CPU and frame rate the same.

### Open sea (engine v2.6, 0.6.0)

For a rough sea (the lighthouse), all opt-in, so the other water scenes draw exactly as before:
- `water.chop` (0..1): Gerstner-style sideways movement of the swell, giving sharp crests and flat troughs.
- `water.sea: {caps, streaks, sss, surf}`:
  - `caps`: whitecaps breaking along the crests.
  - `streaks`: foam streaks lying down the wind (`water.dir`).
  - `sss`: a colour of light coming through the wave tops.
  - `surf: [[x, z, r, amount], ...]`: up to four rings of surf, round rocks or a base.
  - All of these follow the swell's looping phase, so they loop with it.
- `clouds.lit` (default 1): how much sunlight reaches the clouds. `clouds.n: 0` draws no clouds and leaves the
  overcast deck.
- In `extras`, `E.waveAt(x, z, t)` is the swell's height at a point and loop time, as the water draws it. Use it to time
  spray to crests.

### Lighter on memory, part 2 (engine v2.7, 0.6.0)

- **Edge smoothing is FXAA, not 4x multisampling.** The view is drawn into a texture and smoothed on its way to the
  screen; the page's canvas has no depth or stencil buffer. `?aa=4` is the old way, `?aa=0` none, for comparison. Saves
  about 70 MB in the page's process together with the shadow map.
- **The shadow map is 1024 pixels wide** (was 2048); shadow edges are slightly softer up close. `shadow.size` sets
  another size for a scene that needs it.
- **Shadows are redrawn by a render of their own**, with a camera that looks at nothing, so the faces that only cast
  shadows are never drawn into the picture. Yosemite: 360 -> 265 MB. (The Colosseum, with over a million faces casting
  shadows, still sometimes keeps 140 MB more after a redraw.)
- **The app unloads a covered scene** after 20 seconds ("Unload the scene while it is covered", on by default): it shows
  the last frame, plays the music from an `?only=audio` page, closes the scene's page and loads it again when any of
  the desktop shows. `tools/covertest` runs the app's own code through this with a window that is really covered;
  closed pages must be shut explicitly (`_close`), or their processes and memory stay.
- `?release=<s>` lets go of the scene after s seconds, for measuring.
