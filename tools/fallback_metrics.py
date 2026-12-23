"""Work out @font-face overrides so a local fallback font takes up the same room
as IM Fell English. This keeps the page from jumping when the web font loads.

Usage: python tools/fallback_metrics.py fonts/im-fell-english-roman.woff2 path/to/Georgia.ttf
(and the italic against Georgia Italic and Times New Roman Italic). Width is
matched on English text, weighted by how often each letter occurs.
"""
import sys
from fontTools.ttLib import TTFont

# Rough English letter frequencies (per 1000 characters, space included).
FREQ = {" ": 180, "e": 102, "t": 75, "a": 65, "o": 62, "i": 57, "n": 57, "s": 53, "h": 50,
        "r": 49, "d": 35, "l": 33, "u": 23, "c": 22, "m": 20, "w": 19, "f": 18, "g": 16,
        "y": 16, "p": 15, "b": 12, ",": 10, ".": 9, "v": 8, "k": 6, "T": 3, "I": 3, "A": 2}


def avg_width(path):
    f = TTFont(path)
    cmap, hmtx, upm = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm
    total = sum(FREQ.values())
    width = sum(hmtx[cmap[ord(ch)]][0] * n for ch, n in FREQ.items()) / total
    hhea = f["hhea"]
    return width / upm, hhea.ascent / upm, -hhea.descent / upm, hhea.lineGap / upm


web, local = avg_width(sys.argv[1]), avg_width(sys.argv[2])
size_adjust = web[0] / local[0]
print(f"web avg {web[0]:.4f}em  local avg {local[0]:.4f}em")
print(f"size-adjust: {size_adjust * 100:.1f}%;")
print(f"ascent-override: {web[1] / size_adjust * 100:.1f}%;")
print(f"descent-override: {web[2] / size_adjust * 100:.1f}%;")
print(f"line-gap-override: {web[3] / size_adjust * 100:.1f}%;")
