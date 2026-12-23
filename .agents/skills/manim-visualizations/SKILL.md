---
name: manim-visualizations
description: >-
  Author and render Manim Community (manim) animations into web-ready 16:9 MP4
  videos for interactive math lessons. Use when creating animated proofs,
  algebraic derivations, combinatorial diagrams, Pascal's triangle, or visual
  explanations.
---

# Manim Visualizations

Create and render crisp mathematical animations with **Manim Community** (installed in `.venv/`) and package them into fast-starting MP4 files for the static teaching web app.

## Environment

- Python environment: `.venv/bin/python` / `.venv/bin/manim` (Manim Community + Matplotlib).
- Shared helper library: [math_svg.py](./scripts/math_svg.py) provides `math_mobject()` (renders Computer Modern LaTeX math to SVG via `matplotlib.mathtext`, so complex expressions like `\binom{n}{k}`, `\frac{n!}{k!(n-k)!}`, and `\sum` work cleanly even without a local TeX Live / MacTeX install!) and the repo's consistent color palette.
- Render script: [render.ts](./scripts/render.ts) runs `.venv/bin/manim`, applies `ffmpeg -movflags +faststart -pix_fmt yuv420p` for instant browser playback, optionally extracts a poster PNG, and reports exact video duration.

## Rendering a Scene

From the repository root:

```sh
# Fast draft preview (480p 15fps)
node .agents/skills/manim-visualizations/scripts/render.ts \
  --file lessons/binomial-coefficient/scenes.py \
  --scene SubsetChoiceScene \
  --quality l \
  --out public/lessons/binomial-coefficient/video/01-subset-choice.mp4 \
  --overwrite

# Production static-site render (720p 30fps, crisp & compact for web)
node .agents/skills/manim-visualizations/scripts/render.ts \
  --file lessons/binomial-coefficient/scenes.py \
  --scene SubsetChoiceScene \
  --quality m \
  --out public/lessons/binomial-coefficient/video/01-subset-choice.mp4 \
  --poster public/lessons/binomial-coefficient/video/01-subset-choice.png \
  --overwrite
```

- `--quality`: `l` (480p15 draft), `m` (720p30 recommended for fast-loading static sites), `h` (1080p60 high-res).
- `--all`: render every scene listed in a `--manifest` JSON file (`[{ "file", "scene", "out", "poster?" }]`).

## Visual & Pedagogical Standards

See [scene-guide.md](./references/scene-guide.md) for the archival paper-and-ink palette (`#faf8f4` paper, `#1c1b18` ink, `#2b4c7e` slate, `#a84c32` terracotta), pacing rules, and `math_svg.py` helper API so every Manim figure floats seamlessly on the page with zero borders or visual clutter.

## Optional Sound Effects (Extreme Restraint)

Keep animations **silent by default** so narration stays calm and uncluttered. Never add knocks, wooden taps, bells/"bongs", or whooshes to motion transitions or appearing elements. Only use `sony-woosh` + [mix-sfx.ts](./scripts/mix-sfx.ts) *extremely* sparsely if a single whisper-subtle sound genuinely hints at an underlying mathematical event — never as decorative Foley.

## Validation

1. Confirm `render.ts` exits with code 0 and prints a valid MP4 duration and byte size.
2. Inspect the generated `--poster` PNG with `read_file` to visually verify balanced whitespace, crisp Computer Modern math, and zero overlapping labels.
