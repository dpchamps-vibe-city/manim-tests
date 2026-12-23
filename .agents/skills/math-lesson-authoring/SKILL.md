---
name: math-lesson-authoring
description: >-
  Convert a raw math lesson plan into a complete multimedia interactive teaching
  plan for this static web app, combining Manim Community animations, Pocket TTS
  (Alba) voiceover narration, ACE Music V1 Flash underscore, and interactive math
  widgets. Use when turning a lesson plan or math topic into a live lesson.
---

# Math Lesson Authoring Pipeline

Turn any markdown lesson plan (or source topic) into a self-contained static interactive teaching plan that runs directly in the browser.

## End-to-End Workflow

1. **Ingest the Source Lesson Plan**
   - Save the source lesson plan at `lessons/<slug>/lesson-plan.md` AND mirror it to `public/lessons/<slug>/lesson-plan.md` so the web app's *Source Plan Inspector* can display the raw input alongside the compiled interactive plan.
   - Identify: learning objectives, prerequisite intuition, core definitions, derivations, concrete worked examples, edge cases/generalizations, and 3–5 mastery checks.

2. **Design 4 Intuitive, Motion-Driven Sections (Explain Simply, Never Like a Textbook)**
   - Cut unnecessary jargon, historical name-dropping, and tangential generalizations. Anchor the whole lesson around **one unifying visual metaphor** (e.g., Left/Right paths on a pegboard) so each section builds directly on the last.
   - **Never treat Manim like a slide deck**: animate real spatial motion — paths tracing, streams merging, clusters folding/collapsing, algebra transforming into geometry — and introduce formal notation only *after* the visual makes it obvious.
   - Each section pairs:
     - Natural, conversational narration for Pocket TTS (`voice_url=paul`, ~25–36s, zero jargon).
     - A silent, ink-on-paper Manim animation (`#faf8f4` paper, `#1c1b18` ink, slate/terracotta accents).
     - One crisp inline interactive exploration directly mirroring the animation (`path-board`, `pascals-triangle`, `formula-workbench`, `binomial-expander`).
     - 1–3 calm, intuitive check-in questions (numeric input or multiple choice, with a `Listen` clip spoken by the narrator, a quiet `Hint`, and plain-language feedback).

3. **Generate Minimal Ink-on-Paper Manim Visualizations** (`manim-visualizations` skill)
   - Write `lessons/<slug>/scenes.py` using `.agents/skills/manim-visualizations/scripts/math_svg.py` on the warm paper canvas (`#faf8f4`) with carbon ink (`#1c1b18`) and restrained editorial accents (`SLATE`, `TERRACOTTA`). Avoid boxes, pill badges, and flashy effects.
   - Render each scene to `public/lessons/<slug>/video/<beat>.mp4` (and `.png` poster) via `render.ts --quality m --overwrite` (silent, clean MP4s so narration stays front and center).
   - Visually inspect poster frames to verify readability, generous whitespace, and zero overlapping labels.

4. **Synthesize Narration & Spoken Question Prompts** (`pocket-tts` skill)
   - Synthesize each beat's narration AND per-beat spoken check-in questions using **`--voice paul`** (or `alba` if preferred).
   - Save clips to `public/lessons/<slug>/audio/voice/` and record their durations in `plan.json`.

5. **Compose Optional Subtle Ambient Score** (`ace-music-flash` skill)
   - Generate a single ultra-sparse, whisper-quiet solo felt piano ambient track (`45–60s`, e.g., 56 BPM Erik Satie / Brian Eno stillness) to `public/lessons/<slug>/audio/music/underscore.mp3`.
   - Set `"defaultEnabled": false`, `"baseVolume": 0.08`, and `"duckedVolume": 0.02` in `plan.json` so music never distracts unless opted in.

6. **Compile `plan.json` & Register in `manifest.json`**
   - Write `public/lessons/<slug>/plan.json` following [lesson-schema.md](./references/lesson-schema.md).
   - Add the lesson entry to `public/lessons/manifest.json`.

7. **Build & Verify**
   - Run `npm run build` to verify TypeScript compilation and static bundle creation.
   - Serve `dist/` (or `npm run preview`) and confirm every video, Alba voiceover, ACE music track, KaTeX formula, and interactive widget loads with HTTP 200 and zero console errors.
