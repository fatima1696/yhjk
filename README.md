# Carl Rogers' Curious Paradox — 3D Cel-Shaded Explainer Short (9:16)

Production-ready **1080×1920 (9:16)**, **30fps**, **42-second (1260 frames)** deterministic 3D cel-shaded explainer video built with **Three.js + Playwright + FFmpeg**, configured to render automatically on **GitHub Actions** into `output.mp4`.

## Project Architecture

- `package.json` — Local dependencies (`three` and `playwright`; zero external CDN requests during headless rendering).
- `audio/voiceover.mp3` — 42-second voiceover narration + piano outro automatically muxed into `output.mp4`.
- `index.html` — `1080×1920` stage hosting `#webgl` (Three.js canvas) and `#hud` (lower-third word-synced comic captions).
- `src/toon.js` — 3-band stepped `DataTexture` toon ramp (`MeshToonMaterial`), vertex-extruded inverted-hull black ink outlines (`addOutline`), architectural crease lines, and `2048×2048` warm directional key light + cool hemisphere fill + rim light.
- `src/textures.js` — Deterministic procedural `THREE.CanvasTexture` generators (hardwood planks with knots, wainscot wall paneling & baseboards, woven rugs, mottled meadow grass + instanced 3D grass tufts, brick/stucco, printed book spines, Carl Rogers Ph.D. diploma, coffee/mud splatters, herringbone tweed, denim, sketchpad drafts, and brushed metallic brass).
- `src/character.js` — Sculpted multi-part 3D character rigs (`CapsuleGeometry`, `LatheGeometry`, 3D hair cap, ears, nose, animated brows, swappable 3D mouths, collared shirt with rolled sleeves, articulated hands with thumbs, cuffed jeans, two-tone sneakers) plus the **Carl Rogers** variant (grey hair, neat beard, round glasses, herringbone tweed jacket, tie, slacks) and **Cool-Blue Clone**, with deterministic walk/jog cycles, squash-and-stretch, and easing (`easeOutBack`, `easeInOutCubic`).
- `src/fx.js` — Clustered-sphere breath puffs, extruded 5-point comic impact stars, flying sweat droplets, golden merge glow rings, spring-animated 3D pop-up plaques (`BACKWARDS?`, `STUCK`, `THE PARADOX`, `SELF-KINDNESS`), and lower-third word-synced captions.
- `src/environments.js` — Densely dressed 3D diorama sets (Cozy Bedroom with true 3D mirror reflection, Carl Rogers' Vintage Office & Mechanical Wooden Easel with brass gears, Living Room with mud patch, draining 3D battery & sunlit doorway, Bright Workshop Table, and Sunny Garden Path with glowing string lights).
- `src/main.js` — Deterministic `window.setTime(t)` (`0.0s` – `42.0s`) driving continuous camera motion and character choreography across all 8 beats.
- `render.js` — Local HTTP static server + headless Playwright Chromium (`--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`) stepping `1260` frames and piping `1080×1920` PNG frames into FFmpeg (`libx264 -crf 16 -pix_fmt yuv420p -r 30` + AAC `192k` voiceover) -> `output.mp4`.
- `.github/workflows/render.yml` — GitHub Actions workflow (`push` to `main` and `workflow_dispatch`) that renders `output.mp4` and uploads it as a downloadable build artifact.

## Rendering on GitHub Actions

1. Push this project directory to the `main` branch of a GitHub repository.
2. Open the **Actions** tab on GitHub (it starts automatically on push, or click **Render 3D Explainer Video → Run workflow**).
3. Download **`carl-rogers-paradox-short` (`output.mp4`)** from the workflow run's **Artifacts** section.

## Local Rendering & Preview

```bash
npm install
npx playwright install chromium
node render.js
```
