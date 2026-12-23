---
name: sony-woosh
description: Generate and download short WAV sound effects from Sony's local Woosh text-to-audio demo. Use when asked to create SFX, Foley, impacts, whooshes, or short ambient textures with Woosh.
compatibility: Node.js 24+ and access to http://local.devbox.imgplex.io:7860.
---

# Sony Woosh

Use the running [Woosh-Flow Gradio demo](http://local.devbox.imgplex.io:7860/), not the separate FastAPI server described in the [upstream repo](https://github.com/SonyResearch/Woosh). No local model install is needed. This deployment takes text prompts and produces roughly five seconds of 48 kHz mono WAV per take; it does not accept video or a duration setting.

1. Describe one audible event or scene: source and material, action and timing, then perspective and space. For isolated game SFX, ask for a clean recording and state what to omit. Example: “One short sweep of coarse linen past a close microphone, fast airy onset, soft cloth flutter at the tail, dry quiet room, no voice or music.”
2. Use the user's destination, or choose a new `.wav` path in the session scratchpad for drafts. Set `destination` to that path. From the repository root:

   ```sh
   node .pi/skills/sony-woosh/scripts/generate.ts --out "$destination" --seed 42 -- \
     'One short sweep of coarse linen past a close microphone, fast airy onset, soft flutter at the tail, dry room, no voice or music.'
   ```

   From another directory, resolve `scripts/generate.ts` relative to this skill file.

3. Start with one take. Omit `--seed` for a fresh seed; the script reports the seed used. Use `--batch 2` (up to 8) for alternatives, written as `<destination-stem>-01.wav`, `-02.wav`, etc. Run longer generations with the harness's background command tool when available. The script does not overwrite files.
4. Report the saved paths and seed. If exact duration, trimming, or a loop is needed, treat that as separate audio editing; the generated clip is not guaranteed to have those properties. Do not wire drafts into the game unless asked.

If the script fails, check that `/config` on the local host still reports Woosh-Flow. The demo's dynamic outputs are returned by Gradio's UI queue and are not listed in `/gradio_api/info`. As a fallback, open the demo, enter the prompt, choose **Batch size** and **Seed**, leave CFG at 4.5 and advanced settings at their defaults, click **Generate**, then download the **Output #** WAVs. Do not retry by sending the prompt to a public service.

