"""WCAG 2 contrast ratios for the colour pairs the pages actually use.

Every page reads its colours from tokens.css (the Bindery). The contents
page adds the cabinet: gold lettering on black lacquer, mixed in attic.css
as `color-mix(in srgb, ...)`, which `mix` below repeats.
"""


def lum(hex_):
    rgb = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def mix(a, b, t):
    """sRGB mix: t of b over a."""
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(pa, pb))


def ratio(fg, bg):
    hi, lo = sorted([lum(fg), lum(bg)], reverse=True)
    return (hi + 0.05) / (lo + 0.05)


light = dict(cloth="#1F4A45", rag="#E9EDEA", ink="#1B2033", rubric="#B32A1B", orp="#E3B21C", lacquer="#262422")
dark = dict(light, cloth="#0F2523", rag="#C9CEC9", rubric="#9E2214")

for name, t in [("light", light), ("lamp", dark)]:
    backdrop = mix(t["cloth"], "#000000", 0.06)
    # attic.css: --gilt is 72% orpiment, 28% #CDBE98; the lettering's lines
    # are that gilt mixed back into the lacquer.
    gilt = mix(t["orp"], "#CDBE98", 0.28)
    on_lacquer = lambda share, colour=gilt: mix(t["lacquer"], colour, share)
    blind = mix(t["lacquer"], light["rag"], 0.60)  # the same by lamp, as the gold is
    pairs = [
        ("text on page", t["ink"], t["rag"], 4.5),
        ("links, manicule, button on page", t["rubric"], t["rag"], 4.5),
        ("button hover: page on rubric", t["rag"], t["rubric"], 4.5),
        ("caption on dialog backdrop", t["rag"], backdrop, 4.5),
        ("focus ring vs page (non-text)", t["rubric"], t["rag"], 3.0),
        ("cabinet: a drawer's title, gold on lacquer", gilt, t["lacquer"], 4.5),
        ("cabinet: the object's name, 92% gold", on_lacquer(0.92), t["lacquer"], 4.5),
        ("cabinet: drawer number, 82% gold", on_lacquer(0.82), t["lacquer"], 4.5),
        ("cabinet: what it is, 76% gold", on_lacquer(0.76), t["lacquer"], 4.5),
        ("cabinet: the empty drawer, blind", blind, t["lacquer"], 4.5),
        ("cabinet: focus ring, page white on lacquer", t["rag"], t["lacquer"], 3.0),
    ]
    print(f"== {name}")
    for label, fg, bg, need in pairs:
        r = ratio(fg, bg)
        print(f"  {r:5.2f}:1  {'ok ' if r >= need else 'LOW'} (needs {need})  {label}  {fg} on {bg}")
