> The brief the build followed, kept as it was written. Its "README.md" is
> the plan, now [plan.md](plan.md). Where the finished build differs:
>
> - The fore-edge replaces the browser's scrollbar, decided during the build.
>   It takes clicks and drags; keys, wheel and touch scroll as usual.
> - Scripts load as classic deferred scripts, not modules, so the page still
>   opens straight from the file, with no server.
> - Automatic hyphenation is off: one browser split ligatures across lines.
> - In lamp mode Rubric darkens to `#9E2214`, which keeps AA contrast on the
>   dimmed page.

# Build brief: Fore-edge

Paste this into your coding assistant with `README.md` beside it. Where the two differ, this file wins.

---

## Your role

You are building a small art website with me: a scrollbar made of paper leaves that uncovers a painting as the visitor reads. Work like a careful front-end developer and book designer. It is a free gift to the community and should be easy to read, run and remake.

## How to work

1. Read `README.md` and this file. List anything unclear before writing code.
2. Build one milestone at a time. Stop after each, tell me how to check it, and wait.
3. Never invent my words, memories, credits or painting. Mark gaps as `[[MY WORDS: what is needed]]`.
4. Say what you tested and what you could not test.
5. Add nothing that is not asked for here. Suggest it instead.

## Design language: "The Bindery"

The site behaves like one hand-bound book lying on its cloth cover. Every element comes from printing or binding and does a real job.

| Element | Job |
|---|---|
| **Fore-edge** | Scroll position, revealing the painting |
| **Catchword**: the next section's first word, set at the foot of the current one | Leads the eye onward |
| **Manicule** ☞ in the margin | Points to a note worth opening |
| **Errata slip**, slightly askew | Honest confessions: what broke, what changed |
| **Due-date stamps** | The changelog |
| **Colophon** | Credits, typeface, tools, where AI helped, licences |

### Colour

| Name | Value | Use |
|---|---|---|
| Book cloth | `#1F4A45` | Surround |
| Rag | `#E9EDEA` | Page |
| Iron gall | `#1B2033` | Text |
| Rubric | `#B32A1B` | Manicules, links, focus |
| Orpiment | `#E3B21C` | Leaf edges |

Dark mode is "read by lamp": the cloth darkens to `#0F2523` and the page stays paper, dimmed to `#C9CEC9`.

### Type

*IM Fell English*, roman and italic, self-hosted with its licence file. Its uneven old-press shapes are the point. Body text 20px or larger, line height 1.55, at most 65 characters a line. Use real quotation marks and ligatures.

### Layout

An off-centre page with a wide outer margin for notes, the way books are laid out. The fore-edge sits against the page, not the browser window. On narrow screens, notes move inline and the edge shrinks to 14px.

### Banned

Rounded card grids, gradients, glass effects, generic fade-ins, emoji as icons, hero slogans, stock textures, decorative SVG lines and "crafted with love" copy.

## Technical rules

- Plain HTML, CSS and JavaScript modules. No framework, build step, CDN, tracker or cookie.
- Semantic HTML that reads well with JavaScript and CSS off.
- Fore-edge: about 80 leaf elements, each showing one horizontal slice of one image through `background-position`. Animate only `transform` and `opacity`.
- Use CSS scroll-driven animations inside `@supports (animation-timeline: scroll())`. Declare `animation-timeline` after the `animation` shorthand and give a non-zero duration.
- Fallback: a passive scroll listener with `requestAnimationFrame`, writing one progress value.
- Keep native scrolling and the native scrollbar. The leaves are `aria-hidden`.
- A real button, "See the whole painting", opens it in a `<dialog>` with alt text I write.
- `prefers-reduced-motion`: no tilt. Slices simply appear.
- Short files, clear names, comments that explain why.

```
index.html
styles/   tokens.css  page.css  edge.css
scripts/  edge.js  dialog.js
art/      painting.avif  painting.jpg
fonts/
README.md  LICENSE  LICENSE-ART  CREDITS.md
```

## Budgets (measure, don't claim)

- Under 500 KB on first load
- Lighthouse mobile: 95 or higher in every category
- No layout shift and no dropped frames you can see on a mid-range phone
- WCAG AA contrast, full keyboard use, works at 320px and 200% zoom

## Copy

Short, plain, first person, mine. No marketing language. Every sentence tells the reader something or gets cut.

## Milestones

1. **One page, one edge.** Calibration grid in place of art, clearly labelled. Both motion paths work.
2. **Real painting and words.** Ask me for them. Do not continue on placeholders.
3. **The Bindery.** Type, colour, catchwords, one manicule note, colophon.
4. **Proof.** Run the budgets, test keyboard, reduced motion, phone and Firefox. Report the numbers.
5. **Publish.** Walk me through a public GitHub repository and GitHub Pages. Check that no placeholder remains.

Customisation, errata and date stamps come after the first release.

## Before you call anything finished

Ask: does this belong to this book? Would it be missed? Could another site use it unchanged? Fix or remove whatever fails.
