"""Prepare the painting for the site: trim the paper border, then write AVIF and JPEG.

Usage: python tools/prepare_art.py SOURCE [left top right bottom] [max_height]
The trim values are fractions of the source size, so they survive a re-scan at
another resolution. Output goes to drawers/fore-edge/art/painting.avif and painting.jpg.

The current painting came from the museum's print-size file,
https://openaccess-cdn.clevelandart.org/1921.1277/1921.1277_print.jpg
prepared with:  python tools/prepare_art.py 1921.1277_print.jpg 0.022 0.011 0.022 0.009

Sizes were chosen by measurement: 1800 px tall keeps the strip sharp on 2x
screens; AVIF quality 46 keeps the painting near 100 KB so the whole first
load stays under the 500 KB budget. If you change the image's proportions,
update width and height on the <img> in index.html to match.
"""
import os
import sys

from PIL import Image

src = sys.argv[1]
trim = [float(v) for v in sys.argv[2:6]] if len(sys.argv) >= 6 else [0, 0, 0, 0]
max_h = int(sys.argv[6]) if len(sys.argv) >= 7 else 1800
AVIF_Q, JPEG_Q = 46, 78

im = Image.open(src).convert("RGB")
w, h = im.size
box = (round(w * trim[0]), round(h * trim[1]), round(w * (1 - trim[2])), round(h * (1 - trim[3])))
im = im.crop(box)
if im.height > max_h:
    im = im.resize((round(im.width * max_h / im.height), max_h), Image.LANCZOS)

os.makedirs("art", exist_ok=True)
im.save("drawers/fore-edge/art/painting.avif", quality=AVIF_Q, speed=4)
im.save("drawers/fore-edge/art/painting.jpg", quality=JPEG_Q, optimize=True, progressive=True)
print("size", im.size, "ratio h/w %.4f" % (im.height / im.width))
for f in ["drawers/fore-edge/art/painting.avif", "drawers/fore-edge/art/painting.jpg"]:
    print(f, os.path.getsize(f) // 1024, "KB")
