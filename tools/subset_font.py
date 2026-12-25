"""Cut a font down to the Latin the site sets, and save it as WOFF2.

Usage: python tools/subset_font.py ShipporiMincho-Regular.ttf fonts/shippori-mincho-regular.woff2

Shippori Mincho is a Japanese face: 16,359 glyphs, 8.7 MB. The drawers set
English only, so they need its Latin: printable ASCII, Latin-1 and the
punctuation below. Every layout feature those glyphs use is kept, and so is
every name record, which carries the copyright and licence.
"""
import sys

from fontTools.subset import Options, Subsetter, load_font, save_font

LATIN = [range(0x20, 0x7F), range(0xA0, 0x100)]
PUNCTUATION = "\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u2116"  # – — ‘ ’ “ ” … №

source, target = sys.argv[1], sys.argv[2]
opts = Options()
opts.flavor = "woff2"
opts.layout_features = ["*"]
opts.name_IDs = ["*"]
opts.name_languages = ["*"]
font = load_font(source, opts)
subsetter = Subsetter(opts)
subsetter.populate(unicodes=[c for r in LATIN for c in r] + [ord(c) for c in PUNCTUATION])
subsetter.subset(font)
save_font(font, target, opts)
print(f"{target}: {len(font.getGlyphOrder())} glyphs")
