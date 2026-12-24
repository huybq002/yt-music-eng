# yt-music-eng

English sing-along videos for young children, starring the Baby Buffalo family. The 3D animation is drawn by code (three.js), the
backing music comes from an open model (ACE-Step 1.5), and a child voice says every phrase on the beat with word-by-word karaoke.

## Songs
| Song | Files |
|---|---|
| Wash Your Hands with Baby Buffalo | [`songs/wash-hands`](songs/wash-hands) |

Each song folder holds `<song>.json` (lyrics and scenes), `<song>-music.mp3` (instrumental) and `out/` (video, thumbnail).

## Make a video
```bash
S=.claude/skills/nhac-thieu-nhi/scripts
python $S/sing.py songs/wash-hands/wash-hands.json --instrumental   # backing music; drop the flag for a sung version
python $S/audio.py songs/wash-hands/wash-hands.json    # voice on the beat, timeline
node $S/render.cjs songs/wash-hands/wash-hands.json --stills   # one picture per line, check before rendering
node $S/render.cjs songs/wash-hands/wash-hands.json    # full video in out/
node $S/render.cjs songs/wash-hands/wash-hands.json --thumb
python $S/qa.py songs/wash-hands/wash-hands.json
```

Needs Python 3.10+, ffmpeg, Node, Playwright with Chromium, and 16 GB of RAM for singing:

```bash
pip install numpy certifi edge-tts torch torchaudio diffusers transformers accelerate soundfile faster-whisper
npm install playwright && npx playwright install chromium
```

The full guide (in Vietnamese) is [`.claude/skills/nhac-thieu-nhi/SKILL.md`](.claude/skills/nhac-thieu-nhi/SKILL.md).

## Before earning money
The voice is made with edge-tts, which has no clear commercial licence. Remake it with a paid Azure Speech plan (same voice,
`en-US-AnaNeural`) before turning on ads.

## Third-party parts
three.js (MIT), Baloo 2 font (OFL), ACE-Step 1.5 (MIT). Licence texts for the bundled files are in the skill's `assets/` folder.
