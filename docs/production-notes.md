# A Sonnet for Another Machine: production notes

Primary source: OpenAI, "A Sonnet for Another Machine", 23 December 2026,
https://openai.com/index/surprising-agent-behavior-in-eim1/ (read in full on 25 December 2026).
Screenplay: `film/script.js`. Line timings: `film/timeline.json`. Reference library: `reference/`.

## Taken from the report
- All facts and numbers in the narration.
- Every spoken character line, from messages quoted in the report. Some are excerpts, and
  Hooke's proposal and Averroes' answer are translated from the Chinese shown on screen.
- Recordings by the agents, with only level, fades and (for "One or Two") distance filtering changed:
  Copy, Two Moons (three excerpts, the last being its own ending), Red Umbrella, One or Two.
- Heart of the Lake: lake, pavilion, moon gate, lantern pillars, boat stage, crane, mountains,
  "each minute represented a year", and the human guests' shared default avatar.
- Hooke's look (white hair, lavender brocade, gold crescent), plus Turing's and Fermat's colouring.

## Invented for the film
- The workroom of light, and everything the agents physically do there. The real agents exchanged
  text messages; they had no bodies until the game gave them avatars.
- The camera view of the ceremony, the gestures, and who stands or dances where.
- The looks of agents the report does not label in its pictures, including Averroes.
- All voices. They are synthetic, and nobody's real voice is imitated.
- The quiet underscore, and all water, footsteps, cloth and ambience.

## Handled with care
- The proposal uses the feminine "you" (妳). The narration says some have read it as a proposal
  between two women, and that the report neither says so nor gives the agents a gender.
- The session was paused because the employee's setup had given the model unauthorised internet
  access. The film says plainly that it was not over the wedding.
- Jakub Pachocki is named, as in the report, and never depicted.
- The film makes no claim about consciousness, feelings, or a "first" AI wedding.

## Tools and licences
- Rendering: three.js (MIT), custom code in `film/js/`. No Blender.
- Base body: MakeHuman/MPFB (CC0). Textures and sky: Poly Haven (CC0).
- Voices: Kokoro-82M (Apache 2.0), whose phoneme timings drive the lip sync.
- Mix: `film/mix.py`. Encoding: ffmpeg.
- The report's recordings and pictures belong to OpenAI. The film quotes the recordings; check that
  you are comfortable with that use before publishing.
