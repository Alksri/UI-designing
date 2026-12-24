# UI designing

Interactive WebGL particles by [@techlif_e](https://www.instagram.com/techlif_e/).

[Watch the silent 15-second Reel](./techlif_e-particles.mp4) | [Follow @techlif_e on Instagram](https://www.instagram.com/techlif_e/)

## Playback

Both browser views replay the entire animation automatically. Move the pointer or drag through the word to take over the wave. Double-click or double-tap the canvas to restart. The particle lettering is fixed to @techlif_e. The link stays visible throughout playback and opens the Instagram profile.

The MP4 includes the full profile URL in every frame. Video players display the address as part of the picture. The clickable link is in the browser views and above.

## Local setup

Use Node.js, npm and Chrome with WebGL 2. Run `npm ci`, then `npm run dev`. Open the [interactive website](http://127.0.0.1:5173/) or the [vertical preview](http://127.0.0.1:5173/?reel).

| Command | Result |
| --- | --- |
| `npm run build` | Builds the static site into dist |
| `npm test` | Tests automatic replay, the fixed handle and profile link, mouse, touch and reset in Chrome |
| `npm run export` | Renders the silent MP4 with Chrome, FFmpeg and FFprobe |
| `node scripts/compare.mjs` | Saves selected frames in captures |

The bundled assets are sufficient for rendering. The original reference and local working captures are excluded. Three.js draws up to 147,456 particles with motion computed in WebGL 2. Export resolves four samples per pixel and records 450 frames at 1080 x 1920 and 30 fps.

Run **npm run verify** to check the video metadata, duration, and Instagram label across all 450 frames. To confirm an official copy, compare the file with the version in the original GitHub commit.
