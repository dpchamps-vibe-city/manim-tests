# Teach & Learn Math — Agent Guidelines

This repository hosts a static interactive math teaching web application where source **lesson plans** (`lessons/<slug>/lesson-plan.md`) are compiled by an LLM into self-contained **interactive teaching plans** (`public/lessons/<slug>/plan.json`) with pre-rendered animations, voiceover narration, background music, and hands-on mathematical widgets.

## Project Skills

All authoring skills live in `.agents/skills/` (and are symlinked into `.pi/skills/`):

| Skill | Purpose | Entry Point |
| :--- | :--- | :--- |
| `math-lesson-authoring` | End-to-end conversion from markdown lesson plan to interactive teaching plan | `.agents/skills/math-lesson-authoring/SKILL.md` |
| `pocket-tts` | Local Kyutai Pocket TTS (`http://local.devbox.imgplex.io:8000/tts`), defaulting to **Alba** (`voice_url=alba`, 24 kHz mono WAV) | `.agents/skills/pocket-tts/SKILL.md` |
| `manim-visualizations` | Manim Community animations rendered via `.venv/bin/manim` into fast-start web MP4s | `.agents/skills/manim-visualizations/SKILL.md` |
| `ace-music-flash` | Local ACE Music V1 Flash (`http://local.devbox.imgplex.io:23765`) for instrumental underscores & stings | `.agents/skills/ace-music-flash/SKILL.md` |
| `sony-woosh` | Local Sony Woosh Gradio demo (`http://local.devbox.imgplex.io:7860`) for short WAV sound effects | `.pi/skills/sony-woosh/SKILL.md` |

## Static Architecture & Aesthetic Rules

- All lesson media (Manim MP4s + PNG posters, Pocket TTS voiceovers, optional ACE Music ambient track) and lesson JSON live under `public/lessons/<slug>/` so `npm run build` produces a pure static `dist/` site with no runtime backend dependencies.
- **Minimalism & Tastefulness**: Keep the interface, animations, and audio quiet and restrained. Match Manim scenes seamlessly to the warm archival paper background (`#faf8f4`) defined in `.agents/skills/manim-visualizations/scripts/math_svg.py` — no borders, boxes, pill badges, or flashy effects.
- Default narrator for lessons is **`paul`** (or `alba` when requested), spelling out math symbols into natural spoken English while displaying crisp KaTeX on screen.
- Keep ambient background music ultra-sparse and **off by default** (`defaultEnabled: false`, whisper-soft volume when enabled).
- **Sound Effects Restraint**: Keep animations and UI silent by default. Never use knocks, bells/"bongs", UI clicks, or whooshes on transitions or cards — if a sound effect is ever used at all, use it *extremely* sparsely (e.g. a single whisper-subtle conceptual hint), never decorative Foley.
