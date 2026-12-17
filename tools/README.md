# Test tools

Kept in the project because the temporary folder they used to live in is emptied every few nights.

- `serve.py <folder> <port>`: a static web server with caching off. Serve `Scenes/` to test scenes in a browser.
- `cdp.js <url> <steps.js>`: opens a page in headless Chrome with the GPU on (Metal) and runs a steps script.
- `still.js`: steps that wait for a scene to build and save a screenshot to `$OUT`.
- `stills.sh <scenesURL> <outdir> [scene ...]`: every scene at its golden hour, noon and night (still mode). Add URL
  parameters with `EXTRA='&season=winter'`.
- `pixdiff.js a.png b.png [diff.png]`: how many pixels differ, and by how much; optionally a picture of where.
- `measure.sh <scenesURL> [scene ...]` (with `measure-chrome.js`): memory, CPU, GPU busy time and GPU power of each scene
  in headless Chrome at 1920×1080, live mode, one JSON line per scene.
- `power/power <seconds>`: the Mac's GPU power over that time, from IOReport (no admin rights needed). Build:
  `clang -O2 -framework CoreFoundation power/power.c -o power/power`.
- `measure/wkmeasure <ScenesDir> <scene> <warm s> <measure s> [query]`: the same in a WKWebView, which is what the Mac app
  uses. WebKit draws nothing while the screen is locked, so run it with the screen awake. Build:
  `swiftc -O measure/main.swift -o measure/wkmeasure`. `perPid` gives each WebKit process's share (page, then graphics process). Never run two at once:
  their windows overlap and one draws nothing. `ALLOWFILE=1` turns on file access from file pages (as for a worker).

Compare against an older version by serving a copy of its scenes: `git archive <commit> Scenes | tar -x -C <dir>`.
