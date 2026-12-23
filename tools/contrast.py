"""WCAG 2 contrast ratios for the colour pairs the page actually uses."""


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


light = dict(cloth="#1F4A45", rag="#E9EDEA", ink="#1B2033", rubric="#B32A1B", orp="#E3B21C")
dark = dict(light, cloth="#0F2523", rag="#C9CEC9", rubric="#9E2214")

for name, t in [("light", light), ("lamp", dark)]:
    backdrop = mix(t["cloth"], "#000000", 0.06)
    pairs = [
        ("text on page", t["ink"], t["rag"], 4.5),
        ("links, manicule, button on page", t["rubric"], t["rag"], 4.5),
        ("button hover: page on rubric", t["rag"], t["rubric"], 4.5),
        ("caption on dialog backdrop", t["rag"], backdrop, 4.5),
        ("focus ring vs page (non-text)", t["rubric"], t["rag"], 3.0),
    ]
    print(f"== {name}")
    for label, fg, bg, need in pairs:
        r = ratio(fg, bg)
        print(f"  {r:5.2f}:1  {'ok ' if r >= need else 'LOW'} (needs {need})  {label}  {fg} on {bg}")
