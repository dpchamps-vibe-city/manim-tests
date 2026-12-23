"""Reusable vector math and styling helpers for minimal ink-on-paper Manim scenes."""

from __future__ import annotations

import hashlib
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from manim import (  # noqa: E402
    SVGMobject,
    Text,
)

# Serene archival paper-and-ink palette matched seamlessly to the web app canvas.
PAPER_BG = "#faf8f4"
PAPER_TINT = "#f0ece3"
INK = "#1c1b18"
INK_MUTED = "#767168"
INK_RULE = "#dcd6ca"
SLATE = "#2b4c7e"
TERRACOTTA = "#a84c32"
SAGE = "#2f6f55"

_SVG_CACHE_DIR = Path(tempfile.gettempdir()) / "teach_and_learn_math_svg_cache"
_SVG_CACHE_DIR.mkdir(parents=True, exist_ok=True)


def _sanitize_svg(svg_path: Path) -> None:
    """Strip matplotlib's transparent background patch and empty <path> space glyphs so SVGMobject only renders crisp math."""
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    tree = ET.parse(svg_path)
    root = tree.getroot()

    empty_ids: set[str] = set()
    for parent in root.iter():
        for child in list(parent):
            tag = child.tag.rsplit("}", 1)[-1]
            cid = child.attrib.get("id", "")
            if tag == "g" and cid.startswith("patch_"):
                parent.remove(child)
                continue
            if tag == "path" and not child.attrib.get("d"):
                if cid:
                    empty_ids.add(f"#{cid}")
                parent.remove(child)

    if empty_ids:
        for parent in root.iter():
            for child in list(parent):
                tag = child.tag.rsplit("}", 1)[-1]
                if tag == "use":
                    href = child.attrib.get("{http://www.w3.org/1999/xlink}href") or child.attrib.get("href")
                    if href in empty_ids:
                        parent.remove(child)

    tree.write(svg_path, encoding="utf-8", xml_declaration=True)


def _render_mathtext_svg(expr: str, font_size: int = 44) -> Path:
    """Render a LaTeX mathtext expression to a cached SVG file with paths (no font dependency)."""
    key = hashlib.sha256(f"v3|{expr}|{font_size}".encode("utf-8")).hexdigest()[:20]
    svg_path = _SVG_CACHE_DIR / f"math_{key}.svg"
    if svg_path.exists():
        return svg_path

    plt.rcParams["mathtext.fontset"] = "cm"
    plt.rcParams["svg.fonttype"] = "path"

    fig = plt.figure(figsize=(0.01, 0.01), dpi=300)
    fig.patch.set_alpha(0.0)
    fig.text(0, 0, f"${expr}$", fontsize=font_size, color="black")
    fig.savefig(
        svg_path,
        format="svg",
        bbox_inches="tight",
        pad_inches=0.03,
        transparent=True,
    )
    plt.close(fig)
    _sanitize_svg(svg_path)
    return svg_path


def math_mobject(expr: str, color: str = INK, height: float = 0.62) -> SVGMobject:
    """Create a Manim SVGMobject from a Matplotlib-compatible LaTeX math expression."""
    svg_path = _render_mathtext_svg(expr)
    mob = SVGMobject(str(svg_path))
    mob.set_fill(color, opacity=1.0)
    mob.set_stroke(color, width=0.0, opacity=0.0)
    mob.height = height
    return mob


def binom_mobject(
    top: str,
    bottom: str,
    color: str = INK,
    height: float = 0.92,
) -> SVGMobject:
    """Build a crisp Computer Modern stacked binomial coefficient (top over bottom)."""
    return math_mobject(rf"\binom{{{top}}}{{{bottom}}}", color=color, height=height)


def serif_text(
    text: str,
    color: str = INK,
    font_size: int = 28,
    slant: str = "NORMAL",
) -> Text:
    """Quiet editorial serif text helper."""
    return Text(text, color=color, font="Georgia", font_size=font_size, slant=slant)


def mono_text(
    text: str,
    color: str = INK_MUTED,
    font_size: int = 20,
) -> Text:
    """Understated monospace helper for bitstrings and indices."""
    return Text(text, color=color, font="Menlo", font_size=font_size)
