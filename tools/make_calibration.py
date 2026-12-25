"""Write drawers/fore-edge/art/calibration.svg: 80 numbered bands, one per leaf.

Shown with ?grid. If every leaf shows exactly one whole band with its own
number, the slicing is right. Bands alternate so a seam or an overlap shows.
"""
N = 80
W, BAND = 120, 15
H = N * BAND

rows = []
for i in range(N):
    y = i * BAND
    fill = "#E9EDEA" if i % 2 == 0 else "#1B2033"
    ink = "#1B2033" if i % 2 == 0 else "#E9EDEA"
    rows.append(
        f'<rect y="{y}" width="{W}" height="{BAND}" fill="{fill}"/>'
        f'<text x="{W / 2}" y="{y + BAND * 0.74:.2f}" fill="{ink}">{i + 1:02d}</text>'
        f'<rect x="{W / 2 - 22}" y="{y}" width="2" height="{BAND}" fill="#B32A1B"/>'
        f'<rect x="{W / 2 + 20}" y="{y}" width="2" height="{BAND}" fill="#B32A1B"/>'
    )

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">\n'
    f'<title>Calibration grid: {N} numbered bands, one per leaf</title>\n'
    '<style>text{font:11px/1 Georgia,serif;text-anchor:middle}</style>\n'
    + "\n".join(rows)
    + "\n</svg>\n"
)
with open("drawers/fore-edge/art/calibration.svg", "w", encoding="utf-8", newline="\n") as f:
    f.write(svg)
print("drawers/fore-edge/art/calibration.svg", len(svg), "bytes")
