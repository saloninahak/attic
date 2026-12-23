# Fore-edge

*A cabinet of dead interfaces. Drawer one: the scrollbar.*

Old books sometimes hid a painting on the edge of their pages. Closed, you saw plain or gilded paper. Fanned open, a landscape appeared. This is called **fore-edge painting**.

Our scrollbar is that edge. A narrow stack of paper leaves runs down the side of the page. As you read, each leaf turns slightly and reveals its strip of a hidden painting. At the bottom, the whole picture is there. You have not filled a bar. You have uncovered an artwork by reading.

Scrollbars do a useful job and are rarely treated as anything worth looking at.

Made with lots of urge to create by [@saloninahak](https://saloninahak.framer.website), designer and developer.

## See it

Live at [fore-edge.vercel.app](https://fore-edge.vercel.app). To run it yourself, open `index.html` in a current browser: there is no build step and no server.

- Scroll as usual, or use the gilt edge as you would a scrollbar: click a leaf to go there, drag to move through the text, tap on a phone.
- **See the whole painting**, near the end, shows the print in full.
- Add `?grid` to the address for numbered test bands in place of the painting, one per leaf. Add `?fallback` for the version older browsers get.

## What it holds to

- **Made by hand where it counts.** The painting, paper, placards and stories come from a real person. No generated art or filler text.
- **A reason for every detail.** If nobody can say why it is there, remove it.
- **Wonder comes from discovery.** Each stretch of scrolling reveals something true about the painting, not another effect.
- **Honest credits.** Say who made what, including where AI helped with planning or code.
- **A gift.** Free to use, learn from and remake.
- **Built to outlast us.** Plain files that open in a browser without a build step or a service.

## How it works

- The edge is 80 thin leaves. Each shows one horizontal slice of the painting and carries its own gilt, a slightly different gold, so the closed edge reads as many pages.
- As the reader passes a leaf it tips away from the light, flashes, goes dark edge-on and comes back painted. CSS scroll-driven animations run this; browsers without them get a small script that writes one progress value per frame. Only `transform` and `opacity` change.
- The edge is the page's scrollbar, and the browser's own is hidden. Keys, wheel and touch scroll the page as always. In Windows high-contrast mode the browser's scrollbar returns.
- With reduced motion, nothing tilts or flashes: the slices simply appear. In dark mode the page is read by lamp.
- The look is "The Bindery": IM Fell English, book cloth, rag paper, iron gall ink, rubric red and orpiment gold, with catchwords at the foot of each section, a manicule in the margin and a colophon at the end.
- Measured on the live site at release: Lighthouse mobile 97 for performance (median of five runs) and 100 for accessibility, best practices and SEO, a first load of about 330 KB, WCAG AA contrast in both themes, no visible layout shift.

## Make it yours

- **Painting:** `python tools/prepare_art.py your-painting.jpg` writes `art/painting.avif` and `art/painting.jpg`. Tall, narrow pictures suit the edge best. Then update the alt text, caption and credits in `index.html`.
- **Text:** replace the essay inside `<section class="reading">` in `index.html`.
- **Colour, type, sizes and the number of leaves:** `styles/tokens.css`. If you change the leaf count, rebuild the test grid with `python tools/make_calibration.py` and check the slices with `?grid`. `python tools/contrast.py` checks the colour pairs.

## Files

```
index.html            the page
styles/tokens.css     colours, type, sizes, the edge's settings
styles/page.css       the page: book layout, type, notes, painting dialog
styles/edge.css       the fore-edge and its two motion paths
scripts/edge.js       builds the leaves; makes the edge a scrollbar
scripts/dialog.js     "See the whole painting" in older browsers
art/                  the painting and the calibration grid
fonts/                IM Fell English and its licence
icons/                the tab and home-screen icons
tools/                preparing the painting, the grid and the colours
docs/plan.md          the plan Fore-edge was built from
docs/brief.md         the build brief
```

## Credits

- **Made by** [@saloninahak](https://saloninahak.framer.website): idea, design and direction.
- **Painting:** Utagawa Hiroshige, *Wren and Chrysanthemums*, mid-1830s. The Cleveland Museum of Art, CC0.
- **Text:** Charles Lamb, "Detached Thoughts on Books and Reading", 1822, with a note by E. V. Lucas, 1903. Public domain.
- **Type:** IM Fell English by Igino Marini, SIL Open Font License.
- **Code:** written with Kiro, an AI coding assistant, to the brief in `docs/brief.md`.

More in [CREDITS.md](CREDITS.md).

## Licences

Code: MIT, see [LICENSE](LICENSE). Painting and text: public domain, see [LICENSE-ART](LICENSE-ART). Type: SIL Open Font License, see [fonts/OFL.txt](fonts/OFL.txt).

## Later drawers

- **Daylight:** no bar at all. Page shadows move from morning to dusk as you read.
- **Wet ink:** text you have passed slowly dries.
- **Thread and spool:** real photographed thread unwinds as you go.
- **The progress bar that lies.**
