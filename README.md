# yt-music-eng

English sing-along videos for young children, starring the Baby Buffalo family. The 3D animation is drawn by code (three.js), the
music and singing come from an open model (ACE-Step 1.5), and word-by-word karaoke timing is measured from the recording.

## Songs
| Song | Files |
|---|---|
| Wash Your Hands with Baby Buffalo | [`songs/wash-hands`](songs/wash-hands) |

Each song folder holds `<song>.json` (lyrics and scenes), `<song>.mp3` (the song), `<song>.lrc` (word timings) and `out/` (video, three thumbnails, and `<song>_youtube.md` with the title, description and tags).

## Make a video
```bash
S=.claude/skills/nhac-thieu-nhi/scripts
python $S/sing.py songs/wash-hands/wash-hands.json     # sing: 3 takes, keeps the one closest to the lyrics
python $S/audio.py songs/wash-hands/wash-hands.json    # beat and timeline
node $S/render.cjs songs/wash-hands/wash-hands.json --stills   # one picture per line, check before rendering
node $S/render.cjs songs/wash-hands/wash-hands.json    # full video in out/
node $S/render.cjs songs/wash-hands/wash-hands.json --thumb   # three thumbnails
python $S/publish.py songs/wash-hands/wash-hands.json     # title, description, tags, chapters for YouTube
python $S/qa.py songs/wash-hands/wash-hands.json
```

Needs Python 3.10+, ffmpeg, Node, Playwright with Chromium, and 16 GB of RAM for singing:

```bash
pip install numpy certifi edge-tts torch torchaudio diffusers transformers accelerate soundfile faster-whisper
npm install playwright && npx playwright install chromium
```

The full guide (in Vietnamese) is [`.claude/skills/nhac-thieu-nhi/SKILL.md`](.claude/skills/nhac-thieu-nhi/SKILL.md).

## Third-party parts
three.js (MIT), Baloo 2 font (OFL), ACE-Step 1.5 (MIT). Licence texts for the bundled files are in the skill's `assets/` folder.
