# Manim Scene Design Guide — Archival Ink-on-Paper Style

## Stage Palette (Matches Web App Paper Canvas)

Always set `self.camera.background_color = PAPER_BG` so animations float seamlessly on the page with zero borders or boxes.

| Constant | Hex | Usage |
| :--- | :--- | :--- |
| `PAPER_BG` | `#faf8f4` | Warm archival paper canvas |
| `PAPER_TINT` | `#f0ece3` | Ultra-soft highlight wash |
| `INK` | `#1c1b18` | Primary mathematical ink |
| `INK_MUTED` | `#767168` | Italic captions, indices, secondary notation |
| `INK_RULE` | `#dcd6ca` | Thin 1.3–1.4px hairline dividers |
| `SLATE` | `#2b4c7e` | Primary quiet editorial accent |
| `TERRACOTTA` | `#a84c32` | Secondary contrast accent (two-branch comparisons only) |
| `SAGE` | `#2f6f55` | Subtle confirmation accent |

## Restraint & Pacing Principles

1. **No boxes, no pill badges, no all-caps headers**: let typography, thin hairline rules, and generous whitespace structure the frame.
2. **Maximum 2 colors per frame** beyond ink & paper.
3. **Calm, deliberate motion**: prefer gentle `FadeIn(..., shift=UP * 0.08)` and `Create` on fine lines; hold the final state for `2.2–2.5s`.
4. **Silent clean MP4s by default**: let the narrator's voice carry the explanation without distracting Foley spam.
