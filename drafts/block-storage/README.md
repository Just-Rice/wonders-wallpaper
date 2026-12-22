# Draft: a new way to store the blocks (engine v3 storage)

Branch `draft/block-storage`. `Scenes/shared/engine.js` on this branch is the working draft: every scene runs on it
unchanged. It is not in the app. Measured 2026-12-21 in WebKit (what the Mac app uses) at 1920x1080, summer.

## What changes

1. **Bigger faces.** Neighbouring block faces of one colour and shading are drawn as one rectangle. Today that stops at
   every 16-block chunk and wherever the corner shading is uneven. The draft merges across chunks, merges along one
   direction when the shading only changes across the other, and merges by shape alone the faces that are never seen
   and only cast shadows. Per-block colour variation is unaffected (it is computed per pixel).
2. **One 12-byte record per face.** Today a face is 4 corners of 12 bytes plus its share of an index list (48 to 56
   bytes). The draft stores position, size, direction, palette colour and corner shading once (6 x Int16; layout at the
   top of the mesher) and the graphics card builds the corners (instancing: works in WebGL 1 and 2). Colour, sparkle
   and glow come from the palette. The index list is gone.
3. **Sealed seams.** Each face reaches 1/100 pixel past its edges, which closes the pinholes where a large face meets
   small ones (`?seam=0` turns it off). There are fewer stray pixels than today.

`?merge=0` turns the bigger faces off, for comparing.

## Why it saves more than the data itself

The Colosseum's block data goes from 58 to 5.5 MB, but its memory falls by 100 MB. The rest is most likely working
memory the graphics driver sets aside in proportion to the number of faces drawn at once (inferred from how the figures
move with the face count, not read out directly). It would also explain why today's Colosseum keeps 140 MB more after
redrawing its shadows in about one run in three; the draft did not in 6 runs. Machu Picchu does the same now and then
on both engines (about 335 MB instead of 244 today, 270 instead of 199 with the draft: 2 of 6 runs).

## Memory (MB, one screen; median of up to 6 runs)

| Scene | Today | Draft |
|---|---|---|
| Colosseum | 318 (sometimes 455) | 218 |
| Yosemite | 265 | 238 |
| Venice | 249 | 183 |
| Machu Picchu | 244 (sometimes 335) | 199 (sometimes 270) |
| Great Wall | 229 | 194 |
| Christ the Redeemer | 196 | 176 |
| Koi Pond | 182 | 164 |
| Chichen Itza | 168 | 145 |
| Taj Mahal | 165 | 141 |
| Angkor Wat | 165 | 149 |
| Ha Long Bay | 160 | 151 |
| Petra | 155 | 134 |
| Lighthouse | 148 | 146 |

## The picture

Golden hour and night in all 13 scenes in summer, and golden hour in winter and autumn in six: 0.01 to 0.45 % of
pixels differ noticeably from today's engine (more than 8 of 255), all on block edges that land a hair to one side. With `?seam=0` it is 0.03 % or less. Stray pixels fell
in 23 of 26 pictures (Colosseum 32 -> 13) and rose by one in two.

## What is left to do before it could ship

- **Building takes longer** in WebKit for some scenes: Colosseum 2.4 -> 3.4 s, Petra 1.7 -> 3.0 s, Venice 1.2 -> 2.0 s;
  the others within 0.3 s. It is the merging in `meshGrid` (the cost is in filling the mask, not in the merging itself).
- Not tried on Windows or on phones (the website). The palette takes 256 vertex uniforms, which small phone chips may
  not have; it would move into a small texture, or those devices keep the old storage.
- Spring everywhere, and winter and autumn in seven scenes, have not been looked at.
- A run of all scenes for a few hours, to see that memory stays where it is.

## Tried and left out

- **Coarser blocks in the distance** (`distant-detail-study.patch`): the six heavy scenes have almost no blocks small
  enough on screen. At 2 pixels a block it saves 0 to 10 % of the faces, at 3 pixels 9 to 18 % and the change is plain
  to see (the Great Wall's battlements turn to lumps).
- **A coarser copy of the blocks for shadows only**: 39 to 73 % fewer shadow faces, but the shadows visibly change.
  Merging by shape gets 35 to 89 % with the same shadows.
- **16-bit index lists per chunk**: no saving in WebKit.
