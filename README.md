# Attic

*A cabinet of dead interfaces.*

Each drawer holds one dead interface, made into one real object that does its whole job.

- **Drawer one: the scrollbar.** *Fore-edge*: a stack of paper leaves down the side of a book page, which uncovers a hidden painting as you read.
- **Drawer two: the progress bar.** *Marbling Tray*: ink floated on water while the page loads, and at the end a sheet of marbled paper to keep.

Made with lots of urge to create by [@saloninahak](https://saloninahak.framer.website), designer and developer.

## See it

Live at [atticc.vercel.app](https://atticc.vercel.app). The front page tells why Attic is here, and its contents are a cabinet: choose a drawer and it comes out, and its page opens. Each drawer's page opens with the maker's note, its running head leads back, and every page ends with a short colophon and a running foot: the way back on the left, the next drawer on the right.

To run it yourself, serve the folder and open it in a current browser, for example with `python -m http.server` and http://localhost:8000. There is no build step. Opening `index.html` straight from disk works too, but Chromium-based browsers then refuse the fonts, so the type falls back to Georgia.

**Drawer one**

- Scroll as usual, or use the gilt edge as you would a scrollbar, with a mouse or a finger: click or tap a leaf to go there, or drag along the edge to move through the text.
- The maker's note comes first; the essay after it is Charles Lamb's, from 1822, there to be read while the edge turns.
- **See the whole painting**, near the end, shows the print in full.
- Add `?grid` to the address for numbered test bands in place of the painting, one per leaf. Add `?fallback` for the version older browsers get.

**Drawer two**

- Wait: the wait on this page is staged, 26 seconds, and says so. At the end a sheet is laid on the water and lifted. **Keep this sheet** saves it as a PNG at 200 dots per inch; **Pour another** starts a new one.
- Add `?seed=48213` (any number from 1 to 99,999) to make that sheet again.

## What it holds to

- **Made by hand where it counts.** The painting, paper, placards and stories come from a real person. No generated art or filler text.
- **A reason for every detail.** If nobody can say why it is there, remove it.
- **Wonder comes from discovery.** Each stretch of scrolling reveals something true about the painting, not another effect.
- **Honest credits.** Say who made what, including where AI helped with planning or code.
- **A gift.** Free to use, learn from and remake.
- **Built to outlast us.** Plain files that open in a browser without a build step or a service.

## Drawer one: how it works

- The edge is 80 thin leaves. Each shows one horizontal slice of the painting and carries its own gilt, a slightly different gold, so the closed edge reads as many pages.
- As the reader passes a leaf it tips away from the light, flashes, goes dark edge-on and comes back painted. CSS scroll-driven animations run this; browsers without them get a small script that writes one progress value per frame. Only `transform` and `opacity` change.
- The edge is the page's scrollbar, and the browser's own is hidden. A finger on the edge drags the edge, as a mouse does; on a phone the cloth beside the edge takes a fingertip too, since the edge there is 14px wide. Keys, the wheel and swipes on the page scroll it as always. In Windows high-contrast mode the browser's scrollbar returns.
- With reduced motion, nothing tilts or flashes: the slices simply appear. In dark mode the page is read by lamp.
- The look is "The Bindery": IM Fell English, book cloth, rag paper, iron gall ink, rubric red and orpiment gold, with catchwords at the foot of each section, a manicule in the margin and a colophon at the end.
- Measured on the live site at release: Lighthouse mobile 97 for performance (median of five runs) and 100 for accessibility, best practices and SEO, a first load of about 330 KB, WCAG AA contrast in both themes, no visible layout shift.

**Make it yours**

- **Painting:** `python tools/prepare_art.py your-painting.jpg` writes `drawers/fore-edge/art/painting.avif` and `painting.jpg`. Tall, narrow pictures suit the edge best. Then update the alt text, caption and credits in `drawers/fore-edge/index.html`.
- **Text:** replace the essay inside `<section class="reading">` in `drawers/fore-edge/index.html`.
- **Colour, type, sizes and the number of leaves:** `tokens.css`, which every page reads, so a change there changes the whole cabinet. If you change the leaf count, rebuild the test grid with `python tools/make_calibration.py` and check the slices with `?grid`. `python tools/contrast.py` checks the colour pairs.

## Drawer two: how it works

- A seed decides everything: one to three spots where a brush of ink and a brush of clear water touch the water in turn, 60 to 110 times; how much ink the brush still holds, so some rings are black and some grey; slow currents that bend the rings a little as they open; one or two breaths across the water that bend every ring at once; a turn of the water, or two side by side, that winds the rings round each other; and perhaps a small fresh set of rings or two at the end.
- Each drop pushes all the older ink outward, each current or breath drags it along, and each turn carries it round, by Aubrey Jaffer's mathematics of marbling (`drawers/marbling/ink.js`). An action lands when progress passes its place.
- `water.js` draws the bath with WebGL 2, every pixel exact: it runs the actions backwards from the newest and stops at the drop whose ink lies there. Edges are smoothed over frames where the ink is still. On paper it adds the cloudiness and fibres of handmade paper. Where WebGL 2 is missing, the ink is drawn as outlines instead, more slowly.
- For real loading, call `MarblingTray(element, { onDone })` and then `tray.setProgress(loaded / total)`. The tray never holds loading back: if progress runs ahead, the drops follow quickly, and once it reaches 1 they hurry.
- With reduced motion, the finished pattern simply appears, the percentage counts, and the sheet appears lifted. A hidden tab draws nothing, and the ink carries on from where it was.
- The page is set as every page in Attic is, in drawer one's Bindery (`tokens.css`, `THEME.md`): IM Fell English, rag paper on book cloth, iron gall ink and rubric red, with a running head, catchwords, a placard and a colophon. The tray is black lacquer; its sheet is washi, marbled in sumi and indigo.

## Files

```
tokens.css               the Bindery's colours, type and sizes, read by every page
index.html               Attic: the contents, a lacquered chest with a drawer for each
attic.css                the contents page and the chest
attic.js                 keeps an opened drawer out while its page loads
drawers/fore-edge/       drawer one: index.html, styles/, scripts/, art/
drawers/marbling/        drawer two: index.html, tray.css, ink.js (the maths),
                         water.js (the drawing), tray.js (the timing and the page),
                         specimen.webp (a sheet it made, lying in its drawer on the contents page)
fonts/                   IM Fell English, roman and italic, and its licence
icons/                   the tab and home-screen icons
tools/                   preparing the painting, the grid, the colours, the icons and the fallback fonts
docs/plan.md             the plan drawer one was built from
docs/brief.md            drawer one's build brief
THEME.md, VOICE.md       the look and the words, for every drawer
```

## Credits

- **Made by** [@saloninahak](https://saloninahak.framer.website): idea, design and direction.
- **Painting:** Utagawa Hiroshige, *Wren and Chrysanthemums*, mid-1830s. The Cleveland Museum of Art, CC0.
- **Text:** Charles Lamb, "Detached Thoughts on Books and Reading", 1822, with a note by E. V. Lucas, 1903. Public domain.
- **Maths of marbling:** Aubrey Jaffer, <https://people.csail.mit.edu/jaffer/Marbling/>.
- **Type:** IM Fell English by Igino Marini, SIL Open Font License, on every page.
- **Code:** written with Kiro, an AI coding assistant, to @saloninahak's briefs (`docs/brief.md` for drawer one; `THEME.md` and `VOICE.md` since).

More in [CREDITS.md](CREDITS.md).

## Licences

Code: MIT, see [LICENSE](LICENSE). Painting and text: public domain, see [LICENSE-ART](LICENSE-ART). Type: SIL Open Font License, see [fonts/OFL.txt](fonts/OFL.txt).

## Later drawers

- **Daylight:** no bar at all. Page shadows move from morning to dusk as you read.
- **Wet ink:** text you have passed slowly dries.
- **Thread and spool:** real photographed thread unwinds as you go.
- **The progress bar that lies.**
