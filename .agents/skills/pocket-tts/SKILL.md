---
name: pocket-tts
description: >-
  Generate spoken narration audio using the local Kyutai Pocket TTS server
  (http://local.devbox.imgplex.io:8000/tts), defaulting to the Alba reading preset
  (24 kHz mono WAV). Use when synthesizing voiceover tracks, math explanations,
  or narration segments for interactive teaching plans.
---

# Pocket TTS (Alba Default)

Synthesize natural narration using the locally hosted Kyutai Pocket TTS server at `http://local.devbox.imgplex.io:8000`.

- **Endpoint**: `POST http://local.devbox.imgplex.io:8000/tts` (`multipart/form-data`)
- **Fields**: `text` (required), `voice_url` (defaults to `alba`)
- **Raw output**: 24 kHz, 16-bit signed PCM, mono WAV (`audio/wav`)
- **Health check**: `GET http://local.devbox.imgplex.io:8000/health`

## Usage

### Single clip

From the repository root:

```sh
node .agents/skills/pocket-tts/scripts/generate.ts \
  --out public/lessons/my-lesson/audio/voice/01-intro.wav \
  -- "Welcome! Today we are exploring binomial coefficients, often read as n choose k."
```

- Omit `--voice` to use **`alba`** (the default reading preset on this machine).
- Pass `--voice <name>` to override (other built-ins include `azelma`, `fantine`, `cosette`, `eponine`, `anna`, `george`, `jane`, `michael`, `vera`, `marius`, `javert`).
- Use an `.mp3` or `.m4a` extension on `--out` to automatically transcode the 24 kHz WAV via `ffmpeg` for smaller static-site payloads; use `.wav` to keep the raw 24 kHz mono WAV directly.
- Pass `--overwrite` when regenerating an existing asset.

### Batch synthesis (recommended for multi-beat lessons)

Create a JSON manifest (`[{ "out": "...", "text": "...", "voice": "alba" }]`) and run:

```sh
node .agents/skills/pocket-tts/scripts/generate.ts --manifest path/to/narration-manifest.json --overwrite
```

The script prints each generated path and its exact duration in seconds, which should be recorded in the lesson's `plan.json`.

## Writing Math Scripts for Alba

Pocket TTS reads plain English prose cleanly, so translate raw LaTeX/math symbols into spoken words before synthesizing:

- Write `"n choose k"` instead of `\binom{n}{k}` or `C(n,k)`.
- Write `"n factorial divided by k factorial times n minus k factorial"` instead of `n! / (k!(n-k)!)`.
- Write `"one plus x, to the fourth power"` instead of `(1+x)^4`.
- Write `"two to the n"` instead of `2^n`.
- Use short sentences with commas and periods for natural pacing; aim for 12–28 seconds (~30–70 words) per interactive beat so students stay engaged.

## Validation

1. Confirm `GET http://local.devbox.imgplex.io:8000/health` returns `{"status":"healthy"}`.
2. Verify every generated `.wav` starts with `RIFF....WAVE` and reports a non-zero duration (the script enforces both automatically).
