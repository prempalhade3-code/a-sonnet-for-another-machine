# A Sonnet for Another Machine

A 3-minute 3D film about the wedding OpenAI's agents held in the middle of a chip-design job.
Characters, sets, cloth, hair, lip sync, camera and sound mix are driven by code and rendered in a browser tab with Three.js. No Unreal, no Blender.

Based on OpenAI's report of 23 December 2026: [A Sonnet for Another Machine](https://openai.com/index/surprising-agent-behavior-in-eim1/).

| | |
|---|---|
| Length | 2:58.6, 34 shots, 5,358 frames |
| Output | 1920×1080, 30 fps, H.264 / AAC |
| Built with | Claude Opus 5.6, Three.js, Python, ffmpeg |

## Structure

```text
film/
  script.js        screenplay, line by line
  tts.html         voice generation (Kokoro-82M, in the browser)
  timeline.py      places the lines and exports lip-sync cues
  timeline.json    generated timings
  film.html        render page
  js/engine.js     accumulation renderer: soft shadows, depth of field, motion blur
  js/world.js      sky, water, lake, pavilion, workroom
  js/cast.js       the characters' looks
  js/character.js  body, hands, face, cloth and hair
  js/film.js       every shot, light and camera move
  js/handsolve.js  solver for the ring grip in the opening shot
  mix.py           sound effects, score and final mix
  encode.sh        final video export
  server.py        local server that saves rendered frames
docs/
  production-notes.md   sources, what was invented, licences
```

## How it was made

1. `tts.html` records the lines, then `timeline.py` lays them out.
2. `server.py` serves the project and `film.html` renders each frame to a JPEG.
3. `mix.py` builds the soundtrack.
4. `encode.sh` joins the frames and sound into the MP4.

## Not included

This repo is an archive of the code and won't run by itself. These files are left out:

- the rendered film, frames and audio
- the base body (MakeHuman/MPFB, CC0), a walking animation, and the textures and skies (Poly Haven, CC0)
- the agents' songs and pictures, which belong to OpenAI

The film is a reconstruction. The production notes list what comes from the report and what was invented.
