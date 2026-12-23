---
name: ace-music-flash
description: >-
  Generate and download instrumental background music, study underscores, and
  short musical stings from the locally hosted ACE Music V1 Flash service
  (http://local.devbox.imgplex.io:23765). Use when creating music cues or
  ambient underscores for interactive math lessons.
---

# ACE Music V1 Flash

Generate studio-quality music from the locally hosted **ACE Music V1 Flash** service at `http://local.devbox.imgplex.io:23765`.

## Verified Service API

The running service exposes a session-based HTTP JSON API:

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/info` | `GET` | Server readiness (`readiness: "ready"`), GPU/precision info, active jobs, and default sampling parameters. |
| `/api/sessions` | `POST` | Start a generation session (`caption`, `lyrics`, `abc`, `music`, `duration`, `seed`, `bpm`, `keyscale`, `timesignature`, `steps`, `cfg_scale`, `sampler`, `streaming`, `workspace`). Returns `{ id, status, options, ... }`. |
| `/api/sessions/{id}/events?since={seq}&progress=1` | `GET` | Poll incremental generation events and progress until `status` settles (`complete`, `stopped`, `paused`, or `failed`). |
| `/api/sessions/{id}` | `GET` | Fetch session metadata and final song title/status. |
| `/api/sessions/{id}/{mp3\|wav\|flac}` | `GET` | Download finished audio (`mp3` = 320 kbps 48 kHz stereo; `wav` = 24-bit 48 kHz stereo; `flac` = 24-bit 48 kHz stereo). Note: use `GET`, not `HEAD`. |

## Usage

From the repository root:

```sh
# Check service readiness
node .agents/skills/ace-music-flash/scripts/generate.ts --info

# Generate a 48-second ambient instrumental study underscore as MP3
node .agents/skills/ace-music-flash/scripts/generate.ts \
  --out public/lessons/binomial-coefficient/audio/music/underscore.mp3 \
  --duration 48 \
  --bpm 84 \
  --key "D major" \
  --seed 2026042 \
  -- "Warm, minimal instrumental math-study underscore in D major at 84 BPM. Soft felt piano arpeggios, delicate plucked acoustic strings, subtle warm analog pad, gentle steady pulse that stays calm and unobtrusive beneath spoken narration. No vocals, no lyrics, no sudden loud hits."

# Re-download an existing session by ID in another format
node .agents/skills/ace-music-flash/scripts/generate.ts \
  --download <32-hex-session-id> \
  --out path/to/output.wav
```

### Flags

- `--out <path>` — Output path ending in `.mp3`, `.wav`, or `.flac` (format inferred from extension; `.mp3` is recommended for static web delivery).
- `--duration <seconds>` — Target duration (`0.08`–`600`). Use `40`–`60` seconds for loopable background underscores and `6`–`12` seconds for opening/completion stings.
- `--bpm <number>` — Optional tempo (`1`–`300`).
- `--key <string>` — Optional key/scale (e.g. `"C major"`, `"D major"`, `"A minor"`).
- `--time <string>` — Optional time signature (e.g. `"4/4"`, `"3/4"`).
- `--seed <integer>` — Deterministic seed (`>= 0`), or `-1` for random.
- `--lyrics <text>` — Lyrics text; leave empty (`""`) for instrumental music.
- `--abc` — Enable ABC notation score planning alongside audio (`false` by default for faster pure-audio runs).
- `--steps <1-100>` — Diffusion steps (default `16`).
- `--cfg <1-20>` — Guidance scale (default `1`).
- `--overwrite` — Allow overwriting an existing file.

## Prompting for Math Lesson Audio

1. **Background Underscore**: Keep arrangement sparse and warm (felt piano, acoustic guitar, soft marimba, gentle cello/synth pad), explicitly specify **"instrumental, no vocals, no lyrics, calm steady dynamics suited beneath spoken narration"**, and pair with smooth volume ducking in the web app (`audioDirector.ts`).
2. **Discovery / Completion Stings**: Request a **6–10 second** bright, resolving musical cadence (e.g., marimba + warm Rhodes chord + chime swell) that resolves cleanly at the end.

## Validation

- Confirm `--info` returns `"readiness": "ready"`.
- Confirm the script prints `Status: complete`, the session ID, seed, and non-zero file size.
- Verify the downloaded file starts with valid MP3 (`ID3` / frame sync), WAV (`RIFF....WAVE`), or FLAC (`fLaC`) bytes (enforced by the script).
