"""Write the tab and home-screen icons: a page on book cloth, its fore-edge
half revealed, one leaf caught mid-turn. Colours are the tokens in
drawers/fore-edge/styles/tokens.css; change them there and here together.

Usage: python tools/make_icons.py   (writes icons/favicon.svg, favicon-32.png, touch-icon.png)
"""
import pathlib

from PIL import Image, ImageDraw

CLOTH, RAG, GILT = "#1F4A45", "#E9EDEA", "#E3B21C"
PLUM, PAPER, GLINT, HOLLOW = "#6E3B3B", "#CFC7B9", "#F6DD86", "#0E1512"

# Rectangles on a 32-unit grid: (x, y, width, height, colour).
SHAPES = [
    (0, 0, 32, 32, CLOTH),      # the cloth cover
    (6, 4, 14, 24, RAG),        # the page
    (20, 4, 6, 24, GILT),       # the closed fore-edge
    (20, 4, 6, 3, PLUM),        # read already: the top of the painting...
    (20, 7, 6, 5, PAPER),       # ...and its paper
    (20, 12, 7, 2.5, GLINT),    # the leaf turning now, catching the light
    (20, 14.5, 6, 1, HOLLOW),   # the dark beneath it
]

out = pathlib.Path(__file__).resolve().parent.parent / "icons"
out.mkdir(exist_ok=True)

rects = "\n".join(
    f'  <rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{c}"/>' for x, y, w, h, c in SHAPES
)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">\n  <title>Attic</title>\n{rects}\n</svg>\n'
(out / "favicon.svg").write_text(svg, encoding="utf-8", newline="\n")

for name, size in [("favicon-32.png", 32), ("touch-icon.png", 180)]:
    scale = 4 * size / 32  # draw at 4x, then shrink, for clean edges
    big = Image.new("RGB", (size * 4, size * 4))
    draw = ImageDraw.Draw(big)
    for x, y, w, h, c in SHAPES:
        draw.rectangle([x * scale, y * scale, (x + w) * scale - 1, (y + h) * scale - 1], fill=c)
    big.resize((size, size), Image.LANCZOS).save(out / name, optimize=True)

print("icons written:", ", ".join(p.name for p in sorted(out.iterdir())))
