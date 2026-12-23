# Teach & Learn Math

A static interactive math teaching web application where raw markdown **lesson plans** (`lessons/<slug>/lesson-plan.md`) are compiled by an LLM into self-contained **interactive teaching plans** (`public/lessons/<slug>/plan.json`) featuring:

- **Manim Community** math visualizations (720p30 fast-start MP4 animations matched to the `#0b1020` chalkboard stage)
- **Kyutai Pocket TTS** voiceover narration defaulting to **Alba** (`POST http://local.devbox.imgplex.io:8000/tts`, `voice_url=alba`, 24 kHz mono WAV)
- **ACE Music V1 Flash** instrumental study underscore & completion stings (`http://local.devbox.imgplex.io:23765`) with smooth automatic ducking while Alba speaks
- **Interactive Math Labs** & KaTeX equations (Subset Explorer, Pascal's Triangle Lab, Formula Workbench + Newton's Generalization, Binomial Expander, and Mastery Check)

## Demo Lesson Included

- **Binomial Coefficients** (`lessons/binomial-coefficient/lesson-plan.md` → `public/lessons/binomial-coefficient/plan.json`), grounded in [Wikipedia: Binomial coefficient](https://en.wikipedia.org/wiki/Binomial_coefficient).

## Quick Start

```sh
# Install web dependencies
npm install

# Run local dev server
npm run dev

# Build pure static site into dist/
npm run build

# Preview static build locally
npm run preview
```

## GitHub Pages

In [Settings → Pages](https://github.com/dpchamps-vibe-city/manim-tests/settings/pages), set **Build and deployment → Source** to **GitHub Actions**. Publishing `main` directly serves uncompiled TypeScript instead of the Vite build.

On pushes to `main`, [the Pages workflow](.github/workflows/pages.yml) runs `npm ci` and `npm run build`, then publishes only `dist/` to [the project site](https://dpchamps-vibe-city.github.io/manim-tests/). You can also run it manually from **Actions → Deploy site to GitHub Pages**.

Commit the generated lesson files under `public/lessons/`, not `dist/`. Vite copies them into the build; GitHub does not need Manim, Python, or access to local audio services.

## Python Environment for Manim Visualizations

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

## Project Skills

All skills live under `.agents/skills/` and are symlinked into `.pi/skills/`:

- **`.agents/skills/pocket-tts/SKILL.md`** — Local Pocket TTS CLI (`scripts/generate.ts`, defaults to `voice_url=alba`, supports single clip & JSON batch manifests)
- **`.agents/skills/ace-music-flash/SKILL.md`** — Local ACE Music V1 Flash CLI (`scripts/generate.ts`, handles `/api/info`, `/api/sessions`, event polling, and MP3/WAV/FLAC download)
- **`.agents/skills/manim-visualizations/SKILL.md`** — Manim render wrapper (`scripts/render.ts`) and TeX-free Computer Modern SVG math helper (`scripts/math_svg.py`)
- **`.agents/skills/math-lesson-authoring/SKILL.md`** — End-to-end workflow & schema for compiling a new lesson plan into an interactive teaching plan
- **`.pi/skills/sony-woosh/SKILL.md`** — Local Sony Woosh SFX generator
