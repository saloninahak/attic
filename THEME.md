# Theme: The Quiet House

This replaces the colours and type in `docs/brief.md`. The Bindery's structure and `VOICE.md` stay.

**Feeling:** an old house on a rainy afternoon. A warm cup, a hand-stitched book, nothing asking for you.

## Ideas we borrow, with care

| Idea | Meaning | On the site |
|---|---|---|
| **Ma** | Meaningful empty space | One thing per screen |
| **Wabi-sabi** | Beauty in the imperfect and worn | Uneven edges from real scans |
| **Kintsugi** | Mending with visible gold | Fixed mistakes get one gold seam and a note |
| **Suminagashi** | Ink floated on water | The Marbling Tray becomes the ink bowl |
| **Watoji** | Japanese stitched binding | A stitched spine holds the page |

## Colour

| Name | Value | Use |
|---|---|---|
| Clay | `#B9A48C` | Surround |
| Washi | `#E8E4DA` | Page |
| Sumi | `#262422` | Text |
| Indigo | `#2F4858` | Links and focus |
| Moss | `#4F5A41` | Quiet notes |
| Gold seam | `#B08D45` | Mends and leaf edges only, never small text |

Night is a room lit by one lamp: surround `#1C1917`, page `#CFC8BA`, same ink.

Contrast, measured with the WCAG 2 formula, as `tools/contrast.py` does:

| Pair | Day | Night | So |
|---|---|---|---|
| Sumi on Washi | 12.2:1 | 9.3:1 | Any text |
| Indigo on Washi, or Washi on Indigo | 7.6:1 | 5.8:1 | Links, buttons, a button under the pointer |
| Moss on Washi | 5.8:1 | 4.4:1 | Notes by day. At night it falls short of AA (4.5:1) for text under 24px |
| Sumi on Clay | 6.5:1 | 1.1:1 | Words on the surround by day. At night they take the page colour (10.5:1) |
| Indigo on Clay | 4.0:1 | 1.8:1 | Never small text on the surround |
| Gold seam on Washi | 2.5:1 | 1.9:1 | Never text |

Drawer one is built in the Bindery colours. The code names each by its material in `drawers/fore-edge/styles/tokens.css`, and each has a Quiet House colour for the same job:

| Job | Token | Bindery, day / lamp | Quiet House |
|---|---|---|---|
| Surround | `--cloth` | `#1F4A45` / `#0F2523` | Clay |
| Page | `--rag` | `#E9EDEA` / `#C9CEC9` | Washi |
| Text | `--iron-gall` | `#1B2033` | Sumi |
| Links, focus, manicules | `--rubric` | `#B32A1B` / `#9E2214` | Indigo |
| Notes | `--iron-gall`, set smaller | | Moss |
| Gilt and leaf edges | `--orpiment` | `#E3B21C` | Gold seam |
| Shadows, the dark between leaves | `--hollow` | `#0E1512` | None given. Drawer one's is the surround's green taken almost to black. Drawer two's is 22% Clay in black (`--shadow`) |

In lamp mode drawer one darkens Rubric so links keep AA on the dimmed page (4.9:1).

## Type and material

- *Shippori Mincho*, self-hosted with its licence.
- Texture comes from your own photos of paper, clay and cloth. Keep it faint behind text.
- Corners and edges are slightly uneven, from real shapes.

Shippori Mincho is by FONTDASU, under the SIL Open Font License 1.1. Checked against the Regular from Google Fonts:

- The full file is 8.7 MB, with 16,359 glyphs for Japanese. The drawers use its Latin only: ASCII, Latin-1 and our punctuation, 648 glyphs, 30 KB as WOFF2. It is in `fonts/shippori-mincho-regular.woff2`, made with `tools/subset_font.py`, with its licence in `fonts/OFL-shippori-mincho.txt`.
- It has curly quotes at Latin widths. Its em dash and ellipsis are a full em wide.
- Its figures are proportional, and it has no tabular-figures feature, so a number that changes, such as a percentage, shifts slightly as its digits change.
- It has no numero sign (№). Write "No.".
- It has no italic. Drawer one sets emphasis, titles of works, hints, captions and the colophon's labels in italic. With faked styles turned off (`font-synthesis: none`), those would all turn upright.
- It has no manicules (☜ ☞). Drawer one's come from IM Fell.

What drawer one settled, whatever the face:

- Text at least 20px (`--text-size`, 20 to 22.4px), line height 1.55, at most 65 characters a line. `--measure` holds that width in em. IM Fell's is 24.2em, so measure again for a new face.
- Real quotes, apostrophes and dashes, with ligatures on.
- Section heads small and spaced: 0.82em, upper case, letters 0.14em apart.
- Headings balance their lines, and paragraphs avoid a lone last word (`text-wrap: balance` and `pretty`).
- No automatic hyphenation: Firefox split IM Fell's "fi" ligature across two lines.
- Local fallback fonts are scaled to the real face (`tools/fallback_metrics.py`), so no line moves when it arrives.
- One light, from above. Shadows are soft and lean towards the surround's colour.
- Materials behave like themselves. Each gilt leaf is a slightly different gold, flashes as it starts to turn and goes dark edge-on.
- Art and text are real works, public domain or made by hand, and credited in full. Never generated, never stock.

## Layout

- One object on its surround, with room round it. The page sits off-centre with a wide outer margin (13rem) for notes. Below 56rem the notes come inline. 8 to 28px of surround shows round the page (`--square`).
- One reading column, left aligned. Paragraphs are indented with no gap between them, as in a book. Sections sit 72 to 128px apart.
- The object is the loudest thing on the page.
- Everything works from 320px wide and at 200% zoom.

## Parts of the book

Every element comes from printing or binding and does a real job. As built in drawer one:

| Part | Job | How it looks |
|---|---|---|
| The object | Does the old interface's whole job | Drawer one: 80 leaves against the page, which are its scrollbar |
| Hint | Says how to use the object | One italic line, like a printed direction |
| Catchword | Leads on to the next section | The next section's first word, set right at the foot. Hidden from screen readers |
| Manicule note | A note worth opening | ☜ in the margin pointing back at its passage, ☞ when the note is inline. Opens to the note, with its source in italics |
| Placard | The exhibit's label | Section head; maker, linked; title in italics and year; medium; the one action button |
| Full view | The artwork whole | A button opens a `<dialog>`: Close at the top right, the picture, its caption |
| Maker's note | Why it exists | First person, signed with the linked handle |
| Colophon | Credits | Opens with who made it, then Type, the art, Text and Code, each with its source and licence |
| Errata slip, due-date stamps | What changed, and when | In the brief, not built yet |

Small things:

- Links in the accent colour, underlined 1px, 0.16em below the text.
- Focus: a 2px solid ring in the accent colour, 3px out.
- Buttons: square corners, a 1px accent border, no fill. Under the pointer the accent fills them and the label turns page colour.
- Selected text sits on gold at 55%.
- The page lies flat: a hairline edge and a shadow of 1 to 3px. It never floats like a card.

## Motion

Slow and settling, like ink or steam: 600 to 1200ms, easing out. Controls still respond at once. Nothing loops to get attention. Reduced motion stays still.

From drawer one:

- When the object answers something the reader does, it moves with that, not with a clock. The leaves turn with the scroll position itself.
- Only `transform` and `opacity` animate. The browser runs it where it can (CSS scroll-driven animations); elsewhere a script writes one value a frame.
- Nothing is drawn while nothing changes, or while the tab is hidden.
- A click that takes the reader somewhere glides there. With reduced motion it jumps.
- Reduced motion shows the end state at once: the slices simply appear, without tilt or flash.

## Access

- AA contrast by day and by night (see Colour).
- A made control replaces the browser's only if it does the same jobs. Drawer one's edge takes clicks and drags; keys, wheel and touch scroll as always.
- The browser's own control returns where people rely on it: in Windows high-contrast mode, and when scripts don't run.
- Decoration is hidden from screen readers. Meaning lives in real elements: buttons, `<dialog>`, `<details>`, `<progress>`.
- With CSS and JavaScript off, the page still reads in order.

## Sound

Off by default. If added, record it yourself: rain, a cup set down, a page turning.

## Built the same way

- Plain HTML, CSS and JavaScript: no build step, framework, CDN, tracker or cookie.
- Classic deferred scripts, not modules, so a drawer opens straight from the file.
- Colours, type and sizes are tokens, set once per drawer: drawer one's in `drawers/fore-edge/styles/tokens.css`, drawer two's at the top of `drawers/marbling/tray.css`. Fonts live in `fonts/` with their licences.
- Budgets, measured before release: under 500 KB on first load, Lighthouse mobile 95 or more in every category, no layout shift, and no dropped frames you can see on a mid-range phone (checked with the CPU slowed 4x). Drawer one, live: about 330 KB, and 97, 100, 100 and 100.
- Everything borrowed is credited in the colophon and `CREDITS.md`. Code is MIT; art and text are listed in `LICENSE-ART`.

## Leave out

Cherry blossom confetti, torii gates, brush-style lettering, Japanese text used as decoration and promises that the site heals anything. If a Japanese word appears, explain it and check it with someone who reads Japanese.

Still out, from the Bindery: rounded card grids, gradients, glass effects, generic fade-ins, emoji as icons, hero slogans, stock textures, decorative SVG lines, scroll-jacking, fake inertia, custom cursors, autoplay sound, accounts and analytics.

## Test

Could you leave this page open beside your tea and feel a little calmer? If something tugs at you, remove it.

And the Bindery's: does it belong to this book? Would it be missed? Could another site use it unchanged? Fix or remove whatever fails.

## A new drawer

1. One dead interface, made into one real object that does its whole job.
2. The page: a title like "The Marbling Tray · Drawer two: the progress bar", the subtitle "A cabinet of dead interfaces. Drawer two: the progress bar.", one hint, the object, a placard and a colophon.
3. Colours and type from the tokens. Words from `VOICE.md`, asked of the maker, never invented.
4. Measure the budgets and run the access checks above before calling it done.
