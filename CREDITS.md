# Credits

## Made by

[@saloninahak](https://saloninahak.framer.website), designer and developer: the idea, the design and the direction of the build, written down in [docs/plan.md](docs/plan.md) and [docs/brief.md](docs/brief.md). Made with lots of urge to create.

## The painting

Utagawa Hiroshige (1797–1858), *Wren and Chrysanthemums*, mid-1830s. Colour woodblock print, 38.2 × 12.8 cm. The Cleveland Museum of Art, 1921.1277, released under CC0.
<https://clevelandart.org/art/1921.1277>

Chosen for the edge: a tall, narrow print whose colours change from top to bottom, from a plum sky through the wren and the chrysanthemums to blue water, so every stretch of reading uncovers something different.

## The text

Charles Lamb (1775–1834), "Detached Thoughts on Books and Reading", *The London Magazine*, July 1822; collected in *The Last Essays of Elia*, 1833. Public domain. Text from Project Gutenberg eBook 10343, *The Works of Charles and Mary Lamb*, Volume 2, edited by E. V. Lucas, 1903.

Changes are typographic only: curly quotes, em dashes, two-em dashes for the names Lamb left out, italics and verse lines. One transcription slip is corrected ("Flavins" to "Flavius").

The margin note is E. V. Lucas's own note to the essay, from the same edition: the "quaint poetess" whose stanzas Lamb quotes was his sister, Mary Lamb.

## Type

IM Fell English, roman and italic, by Igino Marini, digitised from the Fell Types given to the University of Oxford by John Fell. SIL Open Font License 1.1; see `fonts/OFL.txt`. The fonts are converted to WOFF2 with every glyph kept. The manicules (☜ ☞) are the Fell Types' own.

## Code, and where AI helped

The code (HTML, CSS, JavaScript and the scripts in `tools/`) was written with Kiro, an AI coding assistant, to @saloninahak's plan and brief. Kiro also chose the painting and the text from public-domain sources.

The pages' colophons credit only what each page shows of other people's work: drawer one's painting and text, and drawer two's maths. The type, the code and where AI helped are credited here and in the README.

## Drawer two: Marbling Tray

- **The maths.** The drops, the currents, the breath and the turn of the water follow Aubrey Jaffer's mathematical marbling: a new drop of radius r at C moves every older point P to C + (P − C) · sqrt(1 + r² / |P − C|²), so older ink keeps its area; a comb's tooth drags ink beside it z · u^d along its stroke, d being the distance from the tooth; and his vortex carries ink h from its centre z · u^h round it. <https://people.csail.mit.edu/jaffer/Marbling/> and its page on the mathematics, <https://people.csail.mit.edu/jaffer/Marbling/Mathematics>. The breath is a comb with one broad tooth, and the currents are combs with broad teeth far apart. Our changes: a tooth is given a rounded side, so ink bends round it instead of into a point; near the vortex's centre, where his would spin without end, the water turns together like a disc; and the pictures are drawn by running the same transforms backwards for every pixel.
- **Type.** IM Fell English, as above: the whole cabinet is set in it, the stamp on each sheet too.
- **The sheets.** Every sheet is drawn by the code from its seed: the rings, the currents, the breath and the turn of the water, the paper's cloudiness and fibres, its deckle edge and the stamp. No image goes into them. The sheet lying in drawer two on the contents page, `drawers/marbling/specimen.webp`, is made the same way.
- **Code.** Written with Kiro, an AI coding assistant, to @saloninahak's brief and theme (`THEME.md`, `VOICE.md`).

## Attic: the contents page

- **The words.** The note on why Attic is here, written in the words of drawer one's maker's note, and the one line on each drawer were drafted by Kiro at @saloninahak's request, in the voice of `VOICE.md`, for her to keep or change. So were drawer two's maker's note, in drawer one's words, and drawer one's line on the essay ("Something to read while you scroll").
- **The chest.** Drawn in CSS: black lacquer like drawer two's tray, with no image in it. Each drawer is lettered in gold in IM Fell English, as a binder letters a cover, inside a double fillet; the empty drawer's lettering is blind, pressed but not yet gilded. Drawer one holds a book in drawer one's green cloth with its gilt edge. Drawer two holds a sheet from the tray: `drawers/marbling/specimen.webp`, a band of sheet No. 7 seen lying flat.
