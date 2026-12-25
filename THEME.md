# Theme: The Bindery, through the whole house

Every page in Attic, the contents and each drawer, is set in drawer one's look: the same type, colours, sizes and parts of the book. Its tokens are in `tokens.css`, which every page reads, so a change there changes the whole cabinet. This replaces the colours and type in `docs/brief.md`, and the Quiet House's, which the second drawer and the contents first wore. The Quiet House's feeling and ideas stay.

**Feeling:** an old house on a rainy afternoon. A warm cup, a hand-stitched book, nothing asking for you.

## Ideas we borrow, with care

| Idea | Meaning | On the site |
|---|---|---|
| **Ma** | Meaningful empty space | One thing per screen |
| **Wabi-sabi** | Beauty in the imperfect and worn | Uneven edges from real scans; the Fell Types' worn letters |
| **Kintsugi** | Mending with visible gold | Fixed mistakes get one gold seam and a note |
| **Suminagashi** | Ink floated on water | Marbling Tray |
| **Watoji** | Japanese stitched binding | A stitched spine holds the page |

## Hierarchy

Attic is a cabinet of dead interfaces, so the interfaces lead:

1. **The cabinet:** Attic, the title page's title, largest of all.
2. **A drawer:** a chapter, titled by its dead interface. On its page, "Drawer one" sits over the title in small capitals; the title is the interface, in sentence case: *The scrollbar*, *The progress bar*.
3. **The object made of it:** its own name, two words at most, second and in italic, under the title: *Fore-edge*, *Marbling Tray*.
4. **What it is:** one short line, on the cabinet's drawer fronts. The fronts carry no number: the name, the object and that line, nothing more, so the lettering has room.

## Colour

| Name | Token | Day | Lamp | Use |
|---|---|---|---|---|
| Cloth | `--cloth` | `#1F4A45` | `#0F2523` | Surround |
| Rag | `--rag` | `#E9EDEA` | `#C9CEC9` | Page |
| Iron gall | `--iron-gall` | `#1B2033` | | Text |
| Rubric | `--rubric` | `#B32A1B` | `#9E2214` | Links, focus, buttons, manicules |
| Orpiment | `--orpiment` | `#E3B21C` | | Gilt: leaf edges, and the gold the cabinet is lettered in. Never small text on the page |
| Hollow | `--hollow` | `#0E1512` | | Shadows, and the dark between leaves: the cloth taken almost to black |
| Lacquer | `--lacquer` | `#262422` | | The cabinet, and drawer two's tray |

"Read by lamp" (dark mode): the cloth darkens, the page stays paper, dimmed, and rubric darkens with it so links keep AA.

Drawer two's sheet keeps its own materials, set at the top of `drawers/marbling/tray.css`: washi `#E8E4DA` (by lamp `#CFC8BA`), sumi `#262422` and indigo `#2F4858`, the paper and the two inks.

Contrast, measured with the WCAG 2 formula by `tools/contrast.py`:

| Pair | Day | Lamp | So |
|---|---|---|---|
| Iron gall on rag | 13.7:1 | 10.1:1 | Any text |
| Rubric on rag, or rag on rubric | 5.4:1 | 4.9:1 | Links, buttons, a button under the pointer |
| Rag on the dialog's backdrop | 8.9:1 | 10.3:1 | The painting's caption |
| Gold on lacquer, a drawer's title | 7.9:1 | 7.9:1 | The cabinet's lettering; its lighter lines stay above 5.1:1 |
| Blind lettering on lacquer | 5.7:1 | 5.7:1 | The empty drawer |
| Rag on lacquer | 13.1:1 | 9.7:1 | The focus ring on the cabinet, where rubric would not show |

## Type and material

- *IM Fell English*, roman and italic, digitised by Igino Marini from the Fell Types, self-hosted in `fonts/` with its licence. Every word on every page is set in it, the stamp on a marbled sheet too.
- Text at least 20px (`--text-size`, 20 to 22.4px), line height 1.55, at most 65 characters a line (`--measure`, 24.2em).
- Real quotes, apostrophes and dashes, with ligatures on. IM Fell's figures are old-style, as in old books.
- Section heads small and spaced: 0.82em, upper case, letters 0.14em apart. The running head the same, at 0.72em.
- The subtitle, hints, captions, the colophon's labels, titles of works and the object's name are italic.
- Headings balance their lines, and paragraphs avoid a lone last word (`text-wrap: balance` and `pretty`).
- No automatic hyphenation: Firefox split IM Fell's "fi" ligature across two lines.
- Local fallback fonts are scaled to the real face (`tools/fallback_metrics.py`), so no line moves when it arrives.
- One light, from above. Shadows are soft and lean towards the cloth.
- Materials behave like themselves. Each gilt leaf is a slightly different gold, flashes as it starts to turn and goes dark edge-on. The cabinet's gold is pressed into the lacquer, and brightens a little as a drawer comes out into the light.
- Art and text are real works, public domain or made by hand, and credited in full. Never generated, never stock.

## Layout

- One object on its surround, with room round it. 8 to 28px of cloth shows round the page (`--square`).
- Every page opens the same way: the running head ("Attic", which leads home, and "A cabinet of dead interfaces"), then the drawer's number, its title and the object's name. The contents page is the title page: no running head, the cabinet's name a step larger, and a short signed note from the maker on why Attic is here, before the cabinet.
- On a drawer's page the maker's note comes next, straight under the title, so a first visit knows what the drawer is before meeting the object or the text it is shown with.
- Every page ends the same way: the colophon, centred as at the end of a book, then the running foot, with the way back on the left and the next drawer on the right. On a wide screen a placard hangs by its object, as drawer two's does under the tray.
- Drawer one's page sits off-centre with a wide outer margin (13rem) for notes, and the fore-edge against it. Below 56rem the notes come inline.
- Where the object is a picture to look at, the cabinet or the tray, it stands to the right of the text on a wide screen, like a plate facing its page. The cabinet is centred on the story beside it, leaving the space beside the title clear; the tray stands level with the title, beside the maker's note. On a phone each follows the text it stands beside.
- One reading column, left aligned. Paragraphs are indented with no gap between them, as in a book. Sections sit 72 to 128px apart.
- The object is the loudest thing on the page.
- Everything works from 320px wide and at 200% zoom.

## Parts of the book

Every element comes from printing or binding and does a real job:

| Part | Job | How it looks |
|---|---|---|
| The object | Does the old interface's whole job | Drawer one: 80 leaves against the page, which are its scrollbar. Drawer two: a tray of water, which is its progress bar |
| The cabinet | The contents | A chest of black lacquer, a drawer for each interface, lettered in gold inside a double fillet: the interface, the object's name in italic, one line. A drawer with something in it stands a little open; the empty one is lettered blind |
| Running foot | Where to go next | ☜ the way back on the left, the next drawer ☞ on the right, in small capitals like the running head |
| Running head | Where in the book this page is | Small capitals across the top; "Attic" goes home |
| Chapter head | Which drawer this is | "Drawer one" in small capitals, over the title |
| Hint | Says how to use the object, or what the text beside it is for | One italic line each, like a printed direction |
| Catchword | Leads on to the next section | The next section's first word, set right at the foot. Hidden from screen readers |
| Manicule note | A note worth opening | ☜ in the margin pointing back at its passage, ☞ when the note is inline |
| Placard | The exhibit's label | Section head; maker, linked; title in italics and year; medium; the one action button |
| Maker's note | Why it exists | First person, signed with the linked handle. First on a drawer's page, under the title |
| Colophon | Credits | Centred at the end. Opens with who made it, then only what that page shows of other people's work, each under its italic label with its source and licence: drawer one's painting and text, drawer two's maths. The type, the code and where AI helped are credited in `CREDITS.md` |

Small things:

- Links in rubric, underlined 1px, 0.16em below the text.
- Focus: a 2px solid ring in rubric, 3px out; on the cabinet's lacquer, in rag.
- Buttons: square corners, a 1px rubric border, no fill. Under the pointer the rubric fills them and the label turns page colour.
- Selected text sits on orpiment at 55%.
- The page lies flat: a hairline edge and a shadow of 1 to 3px. It never floats like a card.

## Motion

Slow and settling, like ink or steam: 600 to 1200ms, easing out (`--settle`). Controls still respond at once. Nothing loops to get attention. Reduced motion stays still.

- When the object answers something the reader does, it moves with that, not with a clock. The leaves turn with the scroll position itself; a drawer comes out under the pointer.
- Choosing a drawer pulls it all the way out in one easy pull (420ms), and only then does its page open. Pages change by a slow cross-fade (600ms, a view transition, `tokens.css`), and the chosen drawer carries on towards you as the next page comes up. Where the browser can't, the page simply changes. With reduced motion, pages change at once.
- Only `transform` and `opacity` animate.
- Nothing is drawn while nothing changes, or while the tab is hidden.
- Reduced motion shows the end state at once.

## Access

- AA contrast by day and by lamp (see Colour).
- A made control replaces the browser's only if it does the same jobs. Drawer one's edge takes clicks, taps and drags, with a mouse or a finger; on a phone a finger may also take it from the cloth beside it. Keys, the wheel and swipes on the page scroll as always.
- The browser's own control returns where people rely on it: in Windows high-contrast mode, and when scripts don't run.
- Decoration is hidden from screen readers. Meaning lives in real elements: links, buttons, `<dialog>`, `<details>`, `<progress>`.
- With CSS and JavaScript off, the page still reads in order.

## Sound

Off by default. If added, record it yourself: rain, a cup set down, a page turning.

## Built the same way

- Plain HTML, CSS and JavaScript: no build step, framework, CDN, tracker or cookie.
- Classic deferred scripts, not modules, so a drawer opens straight from the file.
- Colours, type and sizes are tokens, set once for the whole site in `tokens.css`. Drawer two's paper and inks are at the top of `drawers/marbling/tray.css`. Fonts live in `fonts/` with their licence.
- Budgets, measured before release: under 500 KB on first load, Lighthouse mobile 95 or more in every category, no layout shift, and no dropped frames you can see on a mid-range phone (checked with the CPU slowed 4x).
- Everything borrowed is credited in `CREDITS.md`, and on the page that shows it, in that page's colophon. Code is MIT; art and text are listed in `LICENSE-ART`.

## Leave out

Cherry blossom confetti, torii gates, brush-style lettering, Japanese text used as decoration and promises that the site heals anything. If a Japanese word appears, explain it and check it with someone who reads Japanese.

Still out, from the Bindery: rounded card grids, gradients, glass effects, generic fade-ins, emoji as icons, hero slogans, stock textures, decorative SVG lines, scroll-jacking, fake inertia, custom cursors, autoplay sound, accounts and analytics. Labels stuck on like stickers too: the cabinet is lettered.

## Test

Could you leave this page open beside your tea and feel a little calmer? If something tugs at you, remove it.

And the Bindery's: does it belong to this book? Would it be missed? Could another site use it unchanged? Fix or remove whatever fails.

## A new drawer

1. One dead interface, made into one real object that does its whole job.
2. The page: the tab title "The progress bar · Marbling Tray · Attic"; the running head; "Drawer two" over the title; the interface as the title and the object's name in italic under it; the maker's note; one hint, the object, a placard, the colophon with only the credits the page owes, and the running foot.
3. A drawer in the cabinet on the contents page, lettered the same way, one line about it, and a glimpse of what it holds. The running feet of the drawers either side lead to it.
4. Colours and type from `tokens.css`. Words from `VOICE.md`, asked of the maker, never invented.
5. Measure the budgets and run the access checks above before calling it done.
