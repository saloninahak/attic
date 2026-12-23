> The plan Fore-edge was built from, kept as it was written before the build.
> The finished drawer is described in the [README](../README.md).

# Fore-edge

*A cabinet of dead interfaces. Drawer one: the scrollbar.*

Status: planning. No code yet. The name is a working title.

## 0. What we do not give up

- **Made by hand where it counts.** The painting, paper, placards and stories come from a real person. No generated art or filler text.
- **A reason for every detail.** If nobody can say why it is there, remove it.
- **Wonder comes from discovery.** Each stretch of scrolling reveals something true about the painting, not another effect.
- **Honest credits.** Say who made what, including where AI helped with planning or code.
- **A gift.** Free to use, learn from and remake.
- **Built to outlast us.** Plain files that open in a browser without a build step or a service.

Before anything ships, ask: could this sit on any other website? If yes, make it ours or cut it.

## 1. The idea

Old books sometimes hid a painting on the edge of their pages. Closed, you saw plain or gilded paper. Fanned open, a landscape appeared. This is called **fore-edge painting**.

Our scrollbar is that edge. A narrow stack of paper leaves runs down the side of the page. As you read, each leaf turns slightly and reveals its strip of a hidden painting. At the bottom, the whole picture is there. You have not filled a bar. You have uncovered an artwork by reading.

**Why:** scrollbars do a useful job and are rarely treated as anything worth looking at.
**Feeling:** a quiet reading room. One beautiful object, lots of space.
**Test:** would someone scroll back up just to watch it again?

## 2. Rules

**Do**
- Make one object exceptional before adding a second.
- Keep the page's normal scrolling. The art follows it and never hijacks it.
- Use real material: your own painting, scanned paper, your own photographs.
- Give every exhibit a short, personal placard.
- Make it work with keyboard, touch and reduced motion.

**Don't**
- Draw decorative SVG lines.
- Add scroll-jacking, fake inertia or custom cursors.
- Autoplay sound.
- Use copied logos, mascots, sounds or paintings you have no right to use.
- Add accounts, a backend or analytics in version one.

## 3. Theme

| Token | Value | Use |
|---|---|---|
| Paper | `#FBFBF9` | Page |
| Ink | `#1F1D1B` | Text |
| Pencil | `#77726B` | Notes |
| Gilt | `#B8913E` | Leaf edges only |
| Night | `#14161C` | Dark mode page |

- **Type:** one serif with character for headings and text (try *Newsreader* or *EB Garamond*). No second font until it is needed.
- **Layout:** one narrow reading column, left aligned, with the edge on the right. The edge is the only loud thing.

```
|   Title                              ||||
|   A few lines of text.               ||||  <- leaves
|   More text, lots of air.            ||||
|                        placard       ||||
```

## 4. How it works

- The edge is one `<canvas>` or a set of 60 to 120 thin `div` leaves. Prototype both and keep the smoother one.
- Each leaf holds one horizontal slice of the painting.
- Scroll progress (0 to 1) decides how many leaves are open.
- Leaves open with a small tilt, shade and gilt glint.
- On a phone the edge narrows to about 14 px. Tapping it opens the full painting.

The native scrollbar stays visible in version one. Hiding it is optional later, only if the replacement supports dragging, clicking and keyboard use as well.

## 5. Tech stack

| Need | Choice | Why |
|---|---|---|
| Build | None | Nothing to break or reinstall years later |
| Language | Plain HTML, CSS and JavaScript | Anyone can open it and learn from it |
| Motion | CSS scroll-driven animations | Now in current Chrome, Edge, Firefox and Safari |
| Older browsers | Small `requestAnimationFrame` fallback | Same result without the newest feature |
| Settings | `localStorage`, plus JSON export | No server |
| Hosting | GitHub Pages or similar static host | Simple and open |

Firefox gained scroll-driven animations in version 159 (October 2026), so older installs need the fallback.

```
fore-edge/
  README.md
  index.html
  src/
    main.js
    exhibits/fore-edge/   (edge.js, edge.css, placard.md)
    settings/
    styles/tokens.css
  public/art/
```

## 6. Customisation (after the edge feels right)

Users can change:
- The painting (upload their own, kept on their device)
- Paper colour and edge colour
- Leaf count, thickness and tilt
- Left or right side
- Motion on or off

Then they can export the settings as JSON and copy a snippet to use on their own site. Show a live preview, offer only good ranges and include "Reset".

## 7. Sprints

Each sprint is about one week of evenings. Move on only when it passes.

| Sprint | Work | Done when |
|---|---|---|
| 0. Material | Make or choose the painting, scan paper, collect references | One still mock-up looks like art |
| 1. Feel | Rough prototype, both rendering methods | Scrolling feels smooth on your phone and laptop |
| 2. Craft | Shade, tilt, gilt, the finished reveal | Three people smile or scroll back |
| 3. Page | Reading column, placard, dark mode | Good at 360 px and on wide screens |
| 4. Care | Keyboard, reduced motion, fallback, speed | Checklist below passes |
| 5. Make it yours | Customisation and export | A friend changes the painting unaided |
| 6. Release | Code licence (MIT), art licence (CC BY or CC0), credits, archive copy | A stranger can download it and run it offline |

## 8. Quality checklist

- Smooth scrolling on a mid-range phone
- First load under 500 KB, including the painting
- Text stays readable and selectable
- Reduced motion shows a still edge that fills without tilting
- Everything works without sound
- Uploaded images never leave the device

## 9. Risks

| Risk | Response |
|---|---|
| Looks like a gimmick | Improve the material and light before adding effects |
| Strip is too narrow to read the painting | Show the whole picture at the end |
| Many leaves cause lag | Switch to canvas, use fewer leaves |
| Scope grows | New ideas go to the drawer list |

## 10. Later drawers

- **Daylight:** no bar at all. Page shadows move from morning to dusk as you read.
- **Wet ink:** text you have passed slowly dries.
- **Thread and spool:** real photographed thread unwinds as you go.
- **The progress bar that lies.**

## The maker's note

*To be written by you, in your own words: why this exists and whom it is for.*

## 11. Decisions before Sprint 0

1. Whose painting: yours, a friend's or a public-domain work?
2. What text does the first page hold?
3. Is the name Fore-edge right?
