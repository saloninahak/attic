// The fore-edge, which is also the page's scrollbar. Builds the leaves, then
// picks how they move: CSS scroll-driven animations where the browser has
// them, otherwise one passive scroll listener that writes a single --progress
// value per frame. Click or drag the edge to move through the text.
// Everything visual lives in styles/edge.css.
//
// Testing aids (both leave normal visits untouched):
//   ?fallback  force the script path, to check it matches the CSS path
//   ?grid      show the numbered calibration grid instead of the painting
{
  "use strict";

  const edge = document.querySelector("[data-edge]");

  if (edge) {
    const params = new URLSearchParams(location.search);
    const count = Number.parseInt(getComputedStyle(edge).getPropertyValue("--leaves"), 10) || 80;

    // Gentle, repeatable unevenness in the gilt: slow waves for the way light
    // rolls over a hand-gilded edge, plus a little per-leaf grain. -1 to 1.
    const tone = (i) =>
      0.62 * Math.sin(i * 0.11 + 1.3) + 0.23 * Math.sin(i * 0.47 + 0.4) + 0.15 * Math.sin(i * 2.9);

    // Each leaf's gold is mixed once, here. Doing it in CSS with color-mix()
    // cost the script path half its frame budget, because that path restyles
    // every leaf on every frame. Lighter leaves lean to pale gold, darker ones
    // to burnt umber. If the token is in a format we can't read, the leaves
    // simply share the plain --orpiment.
    const channels = getComputedStyle(edge).color.match(/^rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/);
    const gold = channels && channels.slice(1, 4).map(Number);
    const light = [255, 243, 201];
    const dark = [110, 76, 8];
    const gilt = (t) => {
      const [toward, amount] = t >= 0 ? [light, t * 0.16] : [dark, -t * 0.15];
      const mixed = gold.map((v, k) => Math.round(v + (toward[k] - v) * amount));
      return `rgb(${mixed.join(" ")})`;
    };

    const leaves = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const leaf = document.createElement("span");
      leaf.className = "leaf";
      leaf.style.setProperty("--i", String(i));
      if (gold) leaf.style.setProperty("--gilt", gilt(tone(i)));
      leaves.append(leaf);
    }
    edge.append(leaves);

    if (params.has("grid")) edge.dataset.art = "grid";

    const root = document.documentElement;
    const timeline = CSS.supports("animation-timeline: scroll()") && !params.has("fallback");
    edge.dataset.drive = timeline ? "timeline" : "script";

    // The edge as a scrollbar. styles/edge.css hides the browser's own.
    // Mouse, finger or pen: tap or click a leaf to glide to that place, or
    // drag along the edge to move through the text, the turning leaves
    // staying under the finger. A finger that slides off sideways before it
    // has moved up or down does neither. Keys, the wheel, and swipes on the
    // page itself are the browser's own and untouched.
    const turn = Number.parseFloat(getComputedStyle(edge).getPropertyValue("--turn")) || 0.075;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");

    // The scroll progress whose turning leaves sit at fraction f down the edge,
    // so the "thumb" stays under the pointer. Near either end the mapping
    // stretches to reach the very top and the very bottom.
    const centre = (f) => f * (1 - turn) + turn / 2;
    const ends = 0.05;
    const progressAt = (f) => {
      const x = Math.min(Math.max(f, 0), 1);
      if (x < ends) return (x / ends) * centre(ends);
      if (x > 1 - ends) return centre(1 - ends) + ((x - (1 - ends)) / ends) * (1 - centre(1 - ends));
      return centre(x);
    };

    const goTo = (clientY, behavior) => {
      const box = edge.getBoundingClientRect();
      const max = root.scrollHeight - root.clientHeight;
      window.scrollTo({ top: Math.round(progressAt((clientY - box.top) / box.height) * max), behavior });
    };

    let press = null; // the pointer currently pressed on the edge

    edge.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      const mouse = event.pointerType === "mouse";
      // How far it may move and still be a tap: a fingertip wobbles more
      // than a mouse.
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, slop: mouse ? 3 : 8, dragging: false, stray: false };
      if (mouse) event.preventDefault(); // no text selection while scrubbing
      edge.setPointerCapture(event.pointerId);
    });

    edge.addEventListener("pointermove", (event) => {
      if (!press || event.pointerId !== press.id || press.stray) return;
      if (!press.dragging) {
        const down = Math.abs(event.clientY - press.y);
        const across = Math.abs(event.clientX - press.x);
        if (event.pointerType !== "mouse" && across >= press.slop && across > down) {
          press.stray = true; // slid off sideways: neither a tap nor a drag
          return;
        }
        if (down < press.slop) return; // still a tap
        press.dragging = true;
        root.classList.add("edge-dragging");
      }
      goTo(event.clientY, "auto");
    });

    const release = (event) => {
      if (!press || event.pointerId !== press.id) return;
      const click = !press.dragging && !press.stray && event.type === "pointerup";
      press = null;
      root.classList.remove("edge-dragging");
      // A tap or click glides there, so the leaves turn in sequence on the way.
      if (click) goTo(event.clientY, calm.matches ? "auto" : "smooth");
    };
    edge.addEventListener("pointerup", release);
    edge.addEventListener("pointercancel", release);
    edge.addEventListener("lostpointercapture", release);

    if (!timeline) {
      let queued = false;

      const write = () => {
        queued = false;
        const max = root.scrollHeight - root.clientHeight;
        const progress = max > 0 ? Math.min(Math.max(root.scrollTop / max, 0), 1) : 1;
        edge.style.setProperty("--progress", progress.toFixed(5));
      };

      const request = () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(write);
        }
      };

      addEventListener("scroll", request, { passive: true });
      addEventListener("resize", request, { passive: true });
      write();
    }
  }
}
