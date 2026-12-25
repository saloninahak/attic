/* The Marbling Tray: a progress bar. A seed decides a sequence of drops,
   currents, breaths across the water and turns of it; each lands in the bath
   as progress passes its place. At 100% a sheet of paper is laid on the water and lifted, and it
   carries the ink away, mirrored, as a real sheet would. The maths is in
   ink.js and the drawing in water.js; this file keeps time and listens.

   To show real progress, on a page with the same tray markup as index.html:
     const tray = MarblingTray(document.querySelector(".tray"), { onDone });
     tray.setProgress(filesFetched / filesTotal); // 0 to 1, as it happens
   Leave out the data-tray attribute: it marks the tray that the staged demo
   at the bottom of this file takes over.

   The tray never holds loading back. If progress runs ahead of the ink, the
   drops follow one another as fast as they can spread, and once progress
   reaches 1 they hurry. Even so, the last ink and the sheet take about four
   seconds after progress reaches 1 when it came slowly, and about six when
   it came all at once, so don't hold the page back waiting for onDone.

   Where WebGL 2 is missing, the ink is drawn as outlines instead (ink.js's
   refine()), more slowly and less finely. */
(function () {
  "use strict";

  // The bath in millimetres: room round a sheet of hanshi, the Japanese
  // writing paper, 242 × 333 mm. tray.css gives the bath the same 3:4 shape.
  const WIDTH = 270;
  const HEIGHT = 360;
  const SHEET = { width: 242, height: 333, x: (WIDTH - 242) / 2, y: (HEIGHT - 333) / 2 };

  // A drop spreads for this long, quickly at first and then slowing. A breath
  // takes this long to cross the bath, a slow current to pass through it, and
  // a turn of the water to come round. Once progress is complete, whatever is
  // still to come moves this many times faster.
  const SPREAD_MS = 900;
  const COMB_MS = 1600;
  const CURRENT_MS = 2000;
  const SWIRL_MS = 2200;
  const HURRY = 4;

  // How many drops may spread at once. Drawn per pixel, any number costs the
  // same; drawn as outlines, each one costs a pass over every outline, so a
  // phone is never asked to move dozens in one frame.
  const MOVING = 14;
  const MOVING_OUTLINES = 4;

  // With reduced motion and outlines, the finished pattern is worked out in
  // slices of about this many milliseconds, between which the page can answer.
  const SLICE_MS = 10;

  // Edges are smoothed over frames (water.js). While ink moves somewhere,
  // each frame is this much of what shows where the ink is still, and all
  // of it where the ink is moving; once everything stops, this many more
  // frames settle it.
  const MOVING_WEIGHT = 0.2;
  const SETTLE_FRAMES = 14;

  // The bath is drawn at up to this many canvas pixels per CSS pixel, fewer
  // if the device can't keep up. The sheet on screen is drawn at the screen's
  // sharpness, up to three. A kept sheet is drawn at 200 dots per inch:
  // 1,906 × 2,622 pixels.
  const RENDER_MAX = 2;
  const MAX_RATIO = 3;
  const KEEP_DPI = 200;

  // What the sheet leaves of the ink where it lay.
  const LEFT_BEHIND = 0.14;

  function MarblingTray(root, { seed: first, onDone } = {}) {
    const bathEl = root.querySelector(".bath");
    let canvas = bathEl.querySelector("canvas");
    const sheetEl = root.querySelector("[data-sheet]");
    const turn = sheetEl.querySelector(".turn");
    const shade = sheetEl.querySelector(".lift-shadow");
    const back = sheetEl.querySelector('[data-side="back"]');
    const through = sheetEl.querySelector('[data-side="through"]');
    const face = sheetEl.querySelector('[data-side="face"]');
    const still = matchMedia("(prefers-reduced-motion: reduce)");

    // Per pixel where WebGL 2 is there, as outlines where it isn't. A canvas
    // that has taken a WebGL context can't give a 2D one, so it is replaced.
    let water = window.Water ? Water(canvas) : null;
    let ctx = null;
    if (!water) outlines2d();

    function outlines2d() {
      ctx = canvas.getContext("2d", { alpha: false });
      if (ctx) return;
      const fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas = fresh;
      ctx = canvas.getContext("2d", { alpha: false });
    }

    let seed, plan, bath, paper, made;
    let progress = 0;
    let next = 0; // the next action in the plan to land
    let active = []; // landed and still moving, in the order they landed
    let ready = null; // outlines only: the settled ink made ready for the actions now moving
    let hurry = false;
    let state = "pouring"; // then "laying", then "lifted"
    let lifted = false; // the sheet has taken the ink from the water
    let inks = readInks();
    let pours = 0; // sheets started, so a sheet still being laid knows it is old
    let frame = 0;
    let finishing = 0; // a timer, while the finished pattern is worked out
    let scratch = new Float64Array(2 * Ink.POINTS);
    let hiddenAt = 0;
    let settleLeft = 0; // frames still to come to settle the picture
    // How finely the bath is drawn: looks per pixel each frame, and the share
    // of RENDER_MAX pixels. Phones start lower, and anything too slow drops
    // first its looks and then its pixels.
    const phone = matchMedia("(pointer: coarse)").matches;
    let looks = 2;
    let quality = phone ? 0.65 : 1;
    let lastTime = 0;
    let gaps = [];
    let cutAt = 0;

    // Inks from the tokens in tray.css. Clear water shows the tray's floor,
    // a little cooler than the paper. `day` gives the colours of daylight,
    // for a sheet that is kept.
    function readInks(day) {
      const css = getComputedStyle(document.documentElement);
      const token = (name) => css.getPropertyValue("--" + name).trim();
      const washi = token(day ? "washi-day" : "washi");
      const floor = mix(washi, token("indigo"), 0.09);
      return {
        sumi: token("sumi"),
        indigo: token("indigo"),
        floor,
        paper: washi,
        stamp: token("indigo"),
      };
    }

    // An ink's colour as outlines draw it: let down with water as the brush
    // runs dry.
    function shade2d(action, colours, water2d) {
      if (action.ink === "clear") return water2d;
      return mix(colours[action.ink] ?? colours.sumi, water2d, 1 - (action.strength ?? 1));
    }

    // Starts a new sheet: an empty bath and a plan for this seed.
    function pour(newSeed) {
      for (const el of [turn, shade, through, canvas, sheetEl]) for (const a of el.getAnimations()) a.cancel();
      cancelAnimationFrame(frame);
      frame = 0;
      clearTimeout(finishing);
      finishing = 0;
      pours += 1;
      sheetEl.hidden = true;
      face.removeAttribute("aria-label");
      seed = newSeed;
      plan = Ink.sequence(seed, WIDTH, HEIGHT);
      bath = water ? null : Ink.bath(WIDTH, HEIGHT);
      if (water) water.load(plan, inks);
      paper = Ink.deckle(seed, SHEET.width, SHEET.height);
      progress = 0;
      next = 0;
      active = [];
      ready = null;
      hurry = false;
      state = "pouring";
      lifted = false;
      if (still.matches) finish();
      else redraw();
    }

    // Progress, 0 to 1. Every action whose place it passes lands, in order.
    // Progress only goes forward: ink can't be taken back out of the water.
    function setProgress(value) {
      const v = Math.min(1, Math.max(0, Number(value) || 0));
      if (v <= progress) return;
      progress = v;
      if (progress >= 1 && !hurry) {
        // Never slow real loading: what is still moving or still to come
        // speeds up, picking up from where it is.
        const now = performance.now();
        for (const a of active) {
          const length = duration(a.action);
          a.start = now - ((now - a.start) / length) * (length / HURRY);
        }
        hurry = true;
      }
      if (calm()) return;
      if (due()) request();
      check();
    }

    // Progress has passed the next action's place.
    function due() {
      return next < plan.length && plan[next].at <= progress;
    }

    function duration(action) {
      const ms = action.type === "drop" ? SPREAD_MS : action.type === "swirl" ? SWIRL_MS : action.current ? CURRENT_MS : COMB_MS;
      return ms / (hurry ? HURRY : 1);
    }

    // Lands the next action if it is due and free to land. A breath or a turn
    // of the water waits for the ink to settle, and nothing lands while it
    // moves: in a real tray, ink dropped in its way would be swept along with
    // it. Drawn per pixel, drops may land while a slow current passes, and
    // the second of a pair of turns turns with the first.
    function land(time) {
      if (still.matches || !due() || !free(plan[next])) return false;
      active.push({ action: plan[next], index: next, start: time, amount: 0 });
      if (water) water.amount(next, 0);
      next += 1;
      ready = null;
      return true;
    }

    function free(action) {
      if (!active.length) return true;
      if (water && action.pair) return active.length === 1 && active[0].index === next - 1;
      const gentle = (a) => a.type === "drop" || (water && a.current === true);
      const most = water ? (hurry ? 2 * MOVING : MOVING) : MOVING_OUTLINES;
      return gentle(action) && active.length < most && active.every((a) => gentle(a.action));
    }

    function request() {
      if (!frame && !finishing && !document.hidden) frame = requestAnimationFrame(tick);
    }

    function tick(time) {
      frame = 0;
      if (calm()) return;
      if (active.length) watch(time);
      for (const a of active) {
        const t = Math.min(1, Math.max(0, (time - a.start) / duration(a.action)));
        const before = a.amount;
        // A drop's area eases out as it spreads; the water's own movements
        // start and stop gently.
        a.amount = a.action.type === "drop" ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
        if (water) water.amount(a.index, a.amount, Math.max(0, a.amount - before));
      }
      settle();
      // Drawn per pixel, two may land in a frame; as outlines, one.
      land(time);
      if (water) land(time);
      const moving = active.length > 0;
      if (moving) settleLeft = SETTLE_FRAMES;
      draw(moving);
      if (active.length || due() || settleLeft > 0) request();
      else check();
    }

    // Finished actions join the settled ink. Outlines take the oldest only,
    // one a frame, so the sheet depends on the order of the actions and
    // never on the timing of frames or of progress. Drawn per pixel, the
    // ink needs nothing doing: each simply stays where it ended.
    function settle() {
      if (water) {
        active = active.filter((a) => {
          if (a.amount < 1) return true;
          water.amount(a.index, 1, 0);
          return false;
        });
        return;
      }
      if (!active.length || active[0].amount < 1) return;
      const { action } = active.shift();
      bath.apply(action, ready && ready.single === action ? ready.outlines : undefined);
      ready = null;
    }

    // Reduced motion, asked for at any moment: whatever is moving or still to
    // come lands at once. It is asked afresh at every step, so it holds even
    // where the browser never says that the setting has changed.
    function calm() {
      if (!still.matches || state !== "pouring" || finishing) return false;
      if (next === plan.length && !active.length) return false;
      finish();
      return true;
    }

    // Reduced motion: the finished pattern, and nothing moving. Per pixel,
    // that is one drawing. As outlines, the work is done in slices between
    // frames, so a slow phone can still scroll meanwhile; the water stays
    // clear until the pattern can be drawn whole.
    function finish() {
      cancelAnimationFrame(frame);
      frame = 0;
      const rest = active.map((a) => a.action).concat(plan.slice(next));
      active = [];
      next = plan.length;
      ready = null;
      if (water) {
        for (let i = 0; i < plan.length; i++) water.amount(i, 1, 0);
        redraw();
        check();
        return;
      }
      let i = 0;
      const slice = () => {
        const until = performance.now() + (document.hidden ? Infinity : SLICE_MS);
        while (i < rest.length && performance.now() < until) bath.apply(rest[i++]);
        finishing = i < rest.length ? setTimeout(slice, 0) : 0;
        if (finishing) return;
        redraw();
        check();
      };
      slice();
    }

    // When progress is complete and the ink has settled, the paper goes down.
    function check() {
      if (state === "pouring" && !finishing && progress >= 1 && next === plan.length && !active.length) lay();
    }

    // Draws now, and lets the picture settle over the next frames: its edges
    // grow smoother, and nothing moves.
    function redraw() {
      settleLeft = SETTLE_FRAMES;
      draw(false, true);
      if (water) request();
    }

    // ---- Drawing

    function draw(moving, fresh = false) {
      if (water) drawWater(moving, fresh);
      else {
        // Outlines are drawn whole every time, so there is nothing to settle,
        // and no frames are asked for once the ink stops.
        settleLeft = 0;
        drawOutlines();
      }
    }

    // Per pixel. While ink moves, each frame is mixed into the last, which
    // smooths edges and blurs the fastest a little, as moving ink looks. Once
    // still, a few more frames, each a fraction of a pixel to one side, are
    // averaged in, and then nothing is drawn until something changes.
    function drawWater(moving, fresh) {
      let settle = 1;
      if (!fresh) {
        if (moving) settle = MOVING_WEIGHT;
        else if (settleLeft > 0) {
          settle = 1 / (SETTLE_FRAMES - settleLeft + 3);
          settleLeft -= 1;
        } else return;
      }
      const drawn = water.draw({
        count: next,
        view: { x: 0, y: 0, across: WIDTH / canvas.width, down: HEIGHT / canvas.height },
        floor: inks.floor,
        ghost: lifted ? [SHEET.x, SHEET.y, SHEET.x + SHEET.width, SHEET.y + SHEET.height] : undefined,
        ghostLeft: LEFT_BEHIND,
        settle,
        looks,
      });
      if (!drawn) awaitProgram();
    }

    // The GPU is still building its program in the background. The water
    // stays clear meanwhile, and the ink appears as it is now once it can be
    // drawn. If the program can't be built, the ink is drawn as outlines.
    let awaiting = 0;
    function awaitProgram() {
      if (awaiting || !water) return;
      const poll = () => {
        awaiting = 0;
        if (!water) return;
        if (water.broken) return useOutlines();
        if (water.ready) return redraw();
        if (!water.lost) awaiting = setTimeout(poll, 50);
      };
      awaiting = setTimeout(poll, 50);
    }

    // From here on, outlines: everything that has landed is in the water at
    // once, and what is still to come moves as outlines do.
    function useOutlines() {
      water = null;
      outlines2d();
      observe();
      bath = Ink.bath(WIDTH, HEIGHT);
      for (let i = 0; i < next; i++) bath.apply(plan[i]);
      active = [];
      ready = null;
      if (state === "pouring" && still.matches) finish();
      else redraw();
      check();
    }

    // If frames come too slowly while ink moves, the bath is drawn with fewer
    // pixels from then on. Never raised again mid-sheet, so it can't flicker
    // between the two.
    function watch(time) {
      if (!water) return;
      if (lastTime && time - lastTime < 250) gaps.push(time - lastTime);
      lastTime = time;
      if (gaps.length < 20) return;
      const sorted = gaps.slice().sort((a, b) => a - b);
      gaps = [];
      // A quarter of the last 20 frames came late.
      if (sorted[15] > 19 && time - cutAt > 600) {
        cutAt = time;
        if (looks > 1) looks = 1;
        else if (quality > 0.4) {
          quality = Math.max(0.4, quality * 0.8);
          resize();
        }
      }
    }

    // The settled ink, ready for the actions now moving (outlines only):
    // points are added wherever their finished state will need them, so the
    // ink keeps its curves however far they stretch it. A drop still
    // spreading is drawn from its full circle, ready for the actions that
    // landed after it.
    function prepare() {
      const actions = active.map((a) => a.action);
      ready = {
        single: actions.length === 1 ? actions[0] : null,
        outlines: bath.drops.map((d) => Ink.refine(d.pts, actions, bath.box)),
        rings: active.map((a, i) => (a.action.type === "drop"
          ? Ink.refine(Ink.circle(a.action.x, a.action.y, a.action.r), actions.slice(i + 1), bath.box).source
          : null)),
      };
    }

    // As outlines: oldest ink first, each outline over the ink it pushed
    // aside. Actions still moving move the settled ink only as far as they
    // have got.
    function drawOutlines() {
      const scale = canvas.width / WIDTH;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = inks.floor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineWidth = 1 / scale;
      ctx.lineJoin = "round";
      if (finishing) return; // clear water until the finished pattern is ready
      const colour = (d) => shade2d(d, inks, inks.floor);

      if (!active.length) {
        for (const d of bath.drops) fill(ctx, d.pts, d.pts.length, colour(d), true);
        // Where the sheet lay, it took the ink with it. A ghost stays behind.
        if (lifted) {
          ctx.translate(SHEET.x, SHEET.y);
          trace(ctx, paper.outline);
          ctx.globalAlpha = 1 - LEFT_BEHIND;
          ctx.fillStyle = inks.floor;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (!ready) prepare();
      bath.drops.forEach((d, i) => {
        const source = ready.outlines[i].source;
        const pts = copy(source);
        for (const a of active) Ink.apply(pts, a.action, a.amount, source.length);
        fill(ctx, pts, source.length, colour(d));
      });
      active.forEach((a, i) => {
        const source = ready.rings[i];
        if (!source) return;
        // The drop's circle at the share of its radius it has reached.
        const pts = copy(source);
        const { x, y } = a.action;
        const k = Math.sqrt(a.amount);
        for (let j = 0; j < source.length; j += 2) {
          pts[j] = x + (source[j] - x) * k;
          pts[j + 1] = y + (source[j + 1] - y) * k;
        }
        for (let j = i + 1; j < active.length; j++) Ink.apply(pts, active[j].action, active[j].amount, source.length);
        fill(ctx, pts, source.length, colour(a.action));
      });
    }

    function copy(pts) {
      if (scratch.length < pts.length) scratch = new Float64Array(2 * pts.length);
      scratch.set(pts);
      return scratch;
    }

    // ---- The sheet

    // Lays the paper on the water, lets the ink soak into it, lifts it and
    // turns it over. With reduced motion, the lifted sheet simply appears.
    async function lay() {
      state = "laying";
      made = new Date();
      const laying = pours;
      try {
        await document.fonts.load('16px "IM Fell English"');
      } catch {
        // The stamp falls back to another serif.
      }
      if (pours !== laying) return; // another sheet was started meanwhile
      sheetEl.hidden = false;
      paintSheet();
      // Each step asks afresh, so if reduced motion is turned on while the
      // sheet moves, the rest of it is over at once.
      const run = (el, frames, ms, easing) => el.animate(frames, { duration: still.matches ? 0 : ms, easing, fill: "both" }).finished;
      const at = (z, y, angle, size) => `translateZ(${z}px) translateY(${y}%) rotateY(${angle}deg) scale(${size})`;
      const shadow = (x, y, wide, opacity) => ({ transform: `translate(${x}%, ${y}%) scale(${wide}, ${Math.max(wide, 1)})`, opacity });
      const gently = "cubic-bezier(0.2, 0.7, 0.2, 1)";
      try {
        // Down onto the water. The sheet fades in as a whole: opacity on the
        // turning part itself would flatten it, and its back would show
        // through its face.
        await Promise.all([
          run(sheetEl, [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], 900, gently),
          run(turn, [{ transform: at(0, -1.2, 0, 1.06) }, { transform: at(0, 0, 0, 1) }], 900, gently),
          run(shade, [shadow(1.5, 2.5, 1.02, 0), shadow(0.2, 0.3, 1, 0.1)], 900, gently),
        ]);
        // The ink soaks through the wet paper.
        await run(through, [{ opacity: 0 }, { opacity: 0.6 }], 900, "ease-out");
        await run(turn, [{ transform: at(0, 0, 0, 1) }, { transform: at(0, 0, 0, 1) }], 250, "linear");
        // Up, taking the ink with it, and over.
        lifted = true;
        redraw();
        // The shadow narrows as the sheet stands on its edge, and widens again.
        await Promise.all([
          run(turn, [{ transform: at(0, 0, 0, 1) }, { transform: at(60, 0, 90, 1.03), offset: 0.5 }, { transform: at(16, 0, 180, 1.015) }], 1200, "ease-in-out"),
          run(shade, [shadow(0.2, 0.3, 1, 0.1), { ...shadow(1.5, 2.5, 0.06, 0.3), offset: 0.5 }, shadow(1.2, 2.2, 1.01, 0.24)], 1200, "ease-in-out"),
        ]);
      } catch {
        return; // cancelled: another sheet was started
      }
      if (pours !== laying) return;
      if (!lifted) {
        lifted = true;
        redraw();
      }
      state = "lifted";
      face.setAttribute("aria-label", describe());
      if (onDone) onDone({ seed, made });
    }

    // The three sides of the sheet on screen, at the screen's sharpness: the
    // back as it lies on the water, the ink showing through it, and the face.
    function paintSheet() {
      const box = sheetEl.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
      const w = Math.max(1, Math.round(box.width * ratio));
      const h = Math.max(1, Math.round(box.height * ratio));
      const scale = w / SHEET.width;
      // Drawn per pixel, the ink on the paper is made once, shared by both
      // sides that show it, at up to RENDER_MAX pixels per CSS pixel. It is
      // drawn only once, while nothing moves, so it keeps that sharpness even
      // where the moving water was drawn with fewer pixels.
      const fine = Math.min(1, Math.min(ratio, RENDER_MAX) / ratio);
      const layer = water ? inkLayer(Math.round(w * fine), Math.round(h * fine), inks, 1) : null;
      const blank = water ? inkLayer(Math.round(w / 2), Math.round(h / 2), inks, 1, 0) : null;
      for (const [el, side] of [[back, "back"], [through, "through"], [face, "face"]]) {
        el.width = w;
        el.height = h;
        paint(el.getContext("2d"), scale, side, inks, side === "back" ? blank : layer);
      }
    }

    // The ink and the paper under the sheet, per pixel, as a canvas `w` × `h`
    // pixels, the right way round (as it lay on the water). `count` actions;
    // none gives the bare paper.
    function inkLayer(w, h, colours, samples, count = plan.length) {
      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      const ok = water.paint(out.getContext("2d"), w, h,
        { x: SHEET.x, y: SHEET.y, across: SHEET.width / w, down: SHEET.height / h },
        { count, floor: colours.paper, mode: 2, samples, looks: 4, soft: 1.3, paperAt: [SHEET.x, SHEET.y] });
      if (!ok && water.broken) useOutlines();
      return ok ? out : null;
    }

    // Draws one side of the sheet. Units are mm, scaled to pixels. The face is
    // the mirror image of what lay on the water, as on a real sheet. `layer`,
    // if given, is the paper and its ink drawn per pixel; otherwise the ink is
    // drawn as outlines.
    function paint(g, scale, side, colours, layer) {
      const mirror = side === "face";
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      if (mirror) g.setTransform(-scale, 0, 0, scale, SHEET.width * scale, 0);
      else g.setTransform(scale, 0, 0, scale, 0, 0);
      g.lineWidth = 1 / scale;
      g.lineJoin = "round";

      if (layer) {
        g.save();
        trace(g, paper.outline);
        g.clip();
        g.imageSmoothingQuality = "high";
        g.drawImage(layer, 0, 0, SHEET.width, SHEET.height);
        g.restore();
      } else {
        if (side !== "through") {
          trace(g, paper.outline);
          g.fillStyle = colours.paper;
          g.fill();
        }
        if (side !== "back") {
          // At full strength: the ink showing through is faded as a whole, by
          // the canvas's opacity, so clear water still reads as paper.
          g.save();
          trace(g, paper.outline);
          g.clip();
          g.translate(-SHEET.x, -SHEET.y);
          for (const d of bath.drops) fill(g, d.pts, d.pts.length, shade2d(d, colours, colours.paper), true);
          g.restore();
        }
      }
      if (side !== "through") {
        // The paper thins towards its edge, and fibres stand out from it.
        g.globalCompositeOperation = "destination-out";
        for (const [width, alpha] of [[2.4, 0.1], [1.4, 0.14], [0.7, 0.18]]) {
          trace(g, paper.outline);
          g.lineWidth = width;
          g.strokeStyle = `rgb(0 0 0 / ${alpha})`;
          g.stroke();
        }
        g.globalCompositeOperation = "source-over";
        g.strokeStyle = colours.paper;
        g.lineCap = "round";
        for (const f of paper.fibres) {
          g.globalAlpha = f.a;
          g.lineWidth = f.w;
          g.beginPath();
          g.moveTo(f.x0, f.y0);
          g.quadraticCurveTo(f.cx, f.cy, f.x1, f.y1);
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      if (mirror) stamp(g, scale, colours);
    }

    // The stamp: the sheet's number and the day it was made, in the corner of
    // the face with the least ink, never quite square to the sheet.
    function stamp(g, scale, colours) {
      const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(made);
      const lines = [`No. ${seed}`, date];
      // mm: big enough to read on a screen without a high-density display.
      // IM Fell's small letters are short, so it is set a little larger.
      const type = 5.8;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = `${type * scale}px "IM Fell English", "Fell fallback", serif`;
      const textWidth = Math.max(...lines.map((t) => g.measureText(t).width)) / scale;
      const w = textWidth + 1.25 * type;
      const h = 2 * type * 1.45 + 0.75 * type;
      const [cx, cy] = quietCorner(w, h);
      g.translate(cx * scale, cy * scale);
      g.rotate(paper.tilt);
      g.globalAlpha = 0.86;
      g.strokeStyle = colours.stamp;
      g.lineWidth = 0.28 * scale;
      g.beginPath();
      g.roundRect((-w / 2) * scale, (-h / 2) * scale, w * scale, h * scale, 0.7 * scale);
      g.stroke();
      g.fillStyle = colours.stamp;
      g.textAlign = "center";
      g.textBaseline = "middle";
      lines.forEach((t, i) => g.fillText(t, 0, (i - 0.5) * type * 1.45 * scale));
      g.globalAlpha = 1;
    }

    // Whether there is ink at (x, y) on the water, once everything has landed.
    function inked(x, y) {
      if (bath) {
        const ink = Ink.inkAt(bath, x, y);
        return Boolean(ink && ink !== "clear");
      }
      const k = Ink.which(plan, plan.length, x, y);
      return k >= 0 && plan[k].ink !== "clear";
    }

    // The middle of whichever corner of the face has the least ink, in mm.
    function quietCorner(w, h) {
      const inset = 9;
      const spots = [
        [SHEET.width - inset - w / 2, SHEET.height - inset - h / 2],
        [inset + w / 2, SHEET.height - inset - h / 2],
        [SHEET.width - inset - w / 2, inset + h / 2],
        [inset + w / 2, inset + h / 2],
      ];
      let best = spots[0];
      let least = Infinity;
      for (const [cx, cy] of spots) {
        let count = 0;
        for (let i = 0; i < 12; i++) {
          for (let j = 0; j < 6; j++) {
            const fx = cx - w / 2 + ((i + 0.5) * w) / 12;
            const fy = cy - h / 2 + ((j + 0.5) * h) / 6;
            // The face is mirrored: its x runs the other way on the water.
            if (inked(SHEET.x + SHEET.width - fx, SHEET.y + fy)) count += 1;
          }
        }
        if (count < least) {
          least = count;
          best = [cx, cy];
        }
      }
      return best;
    }

    // Words for the sheet, for anyone who can't see it.
    function describe() {
      const isBreath = (a) => a.type === "comb" && !a.current;
      const blue = plan.some((a) => a.ink === "indigo");
      const breaths = plan.filter(isBreath).length;
      const turns = plan.filter((a) => a.type === "swirl").length;
      const split = plan.findIndex(isBreath);
      const firstBreath = split < 0 ? plan.length : split;
      const sets = (list) => new Set(list.filter((a) => a.type === "drop").map((a) => a.group));
      const before = sets(plan.slice(0, firstBreath));
      const after = sets(plan.slice(firstBreath));
      const count = (n, one, many) => `${["no", "one", "two", "three", "four"][n] ?? n} ${n === 1 ? one : many}`;
      const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(made);
      return `Marbled sheet No. ${seed}, stamped ${date}: rings of black${blue ? ", grey and indigo" : " and grey"} ink on pale paper, ` +
        `opening from ${count(before.size, "spot", "spots")}, bent by ${breaths === 1 ? "a breath" : "two breaths"} across the water ` +
        `and wound round ${turns > 1 ? "where the water turned two ways" : "as the water turned"}` +
        (after.size ? `, with ${count(after.size, "small set", "small sets")} of rings made after.` : ".");
    }

    // The face of the sheet as a PNG, in daylight colours. Drawing it at full
    // size can take a few seconds, so the page is first given two frames to
    // show that it is busy.
    async function keep() {
      if (state !== "lifted") throw new Error("The sheet isn't lifted yet.");
      await new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(done));
        setTimeout(done, 150); // frames don't come while the tab is hidden
      });
      return new Promise((resolve, reject) => {
        if (state !== "lifted") return reject(new Error("The sheet isn't lifted yet."));
        const scale = KEEP_DPI / 25.4;
        const out = document.createElement("canvas");
        out.width = Math.round(SHEET.width * scale);
        out.height = Math.round(SHEET.height * scale);
        const day = readInks(true);
        if (water) water.load(plan, day);
        const layer = water ? inkLayer(out.width, out.height, day, 1) : null;
        if (water) water.load(plan, inks);
        if (water && !layer && !bath) return reject(new Error("The sheet is too big to draw here."));
        paint(out.getContext("2d"), scale, "face", day, layer);
        out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image."))), "image/png");
      });
    }

    // ---- The canvas and the page

    // Per pixel, the bath has up to RENDER_MAX canvas pixels per CSS pixel,
    // fewer on a device that can't keep up. As outlines, one canvas pixel per
    // device pixel, exactly where the browser says. Either way the picture is
    // drawn again at once (resizing the canvas clears it).
    let lastEntry = null;
    function fit(entry) {
      lastEntry = entry;
      const css = entry.contentBoxSize[0];
      const ratio = window.devicePixelRatio || 1;
      let width, height;
      if (water) {
        const scale = Math.min(ratio, RENDER_MAX) * quality;
        width = Math.max(1, Math.round(css.inlineSize * scale));
        height = Math.max(1, Math.round(css.blockSize * scale));
      } else {
        const scale = Math.min(ratio, MAX_RATIO);
        const dp = entry.devicePixelContentBoxSize?.[0];
        const exact = ratio <= MAX_RATIO && dp && Math.abs(dp.inlineSize - css.inlineSize * ratio) < 1.5;
        width = exact ? dp.inlineSize : Math.round(css.inlineSize * scale);
        height = exact ? dp.blockSize : Math.round(css.blockSize * scale);
      }
      if (width === canvas.width && height === canvas.height) return;
      canvas.width = width;
      canvas.height = height;
      redraw();
      if (!sheetEl.hidden) paintSheet();
    }

    function resize() {
      if (lastEntry) fit(lastEntry);
    }

    const observer = new ResizeObserver(([entry]) => fit(entry));
    function observe() {
      observer.disconnect();
      try {
        observer.observe(canvas, { box: "device-pixel-content-box" });
      } catch {
        observer.observe(canvas);
      }
    }
    observe();

    // Nothing is drawn while the tab is hidden. Ink still moving pauses, and
    // carries on from where it was.
    document.addEventListener("visibilitychange", () => {
      const now = performance.now();
      if (document.hidden) {
        hiddenAt = now;
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        for (const a of active) a.start += now - hiddenAt;
        lastTime = 0;
        if (active.length || due() || settleLeft > 0) request();
      }
    });

    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      inks = readInks();
      if (water) water.load(plan, inks);
      redraw();
      if (!sheetEl.hidden) paintSheet();
    });

    still.addEventListener("change", () => {
      if (!still.matches) return;
      if (state === "pouring") calm();
      else for (const el of [sheetEl, turn, shade, through]) for (const a of el.getAnimations()) a.finish();
    });

    pour(first ?? 1 + Math.floor(Math.random() * Ink.SEEDS));

    return {
      get seed() { return seed; },
      get drawing() { return water ? "per pixel" : "outlines"; },
      setProgress,
      pour,
      keep,
    };
  }

  // Two #rrggbb colours, t of the second mixed into the first, as #rrggbb.
  function mix(a, b, t) {
    if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a;
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const channel = (shift) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
    return "#" + [16, 8, 0].map((s) => channel(s).toString(16).padStart(2, "0")).join("");
  }

  // An outline as a closed path.
  function trace(g, pts) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
  }

  // Fills an outline. Once the ink is still, a line one device pixel wide also
  // runs round its edge in the same ink: where older ink has been pushed hard
  // against newer, the two edges meet, and without the line the water under
  // both would show through their soft edges as a faint seam. While the ink
  // moves the line is left out: it costs more than the fill, and a seam
  // doesn't show in moving ink.
  function fill(g, pts, count, colour, edge) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < count; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = colour;
    g.fill();
    if (!edge) return;
    g.strokeStyle = colour;
    g.stroke();
  }

  window.MarblingTray = MarblingTray;

  // ---- The demo page

  const element = document.querySelector("[data-tray]");
  if (!element || !window.Ink) return;

  // ?seed=48213 remakes that sheet; otherwise each visit pours a new one.
  const asked = Number(new URLSearchParams(location.search).get("seed"));
  const seeded = Number.isInteger(asked) && asked >= 1 && asked <= Ink.SEEDS ? asked : undefined;
  const newSeed = () => 1 + Math.floor(Math.random() * Ink.SEEDS);

  const under = document.querySelector("[data-under]");
  const reading = under.querySelector("[data-reading]");
  const meter = under.querySelector("[data-progress]");
  const staged = document.querySelector("[data-staged]");
  const actions = under.querySelector("[data-actions]");
  const keepButton = under.querySelector("[data-keep]");
  const againButton = under.querySelector("[data-again]");
  const status = under.querySelector("[data-status]");

  const tray = MarblingTray(element, {
    seed: seeded,
    onDone: ({ seed }) => {
      actions.hidden = false;
      status.textContent = `Sheet No. ${seed} is ready.`;
    },
  });

  // Nothing real loads on this page, so the wait is staged, and says so.
  // Progress follows the time the page has been in view: 26 seconds.
  const STAGED_MS = 26000;
  let shown = 0;
  let since = performance.now();
  let timer = 0;
  let percent = -1;

  function stage() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = performance.now();
    shown += now - since;
    since = now;
    const value = Math.min(1, shown / STAGED_MS);
    tray.setProgress(value);
    show(value);
    if (value < 1) timer = setTimeout(stage, 100);
  }

  // The number sits in a slot of its own width, so the line doesn't shift as
  // its digits change.
  const figure = document.createElement("span");
  figure.className = "figure";

  function show(value) {
    const p = Math.floor(value * 100);
    if (p === percent) return;
    percent = p;
    meter.value = p;
    figure.textContent = `${p}%`;
    if (p < 100) reading.replaceChildren("Still pouring. ", figure);
    else reading.textContent = figure.textContent;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(timer);
      shown += performance.now() - since;
    } else {
      since = performance.now();
      stage();
    }
  });

  // While the sheet is being drawn for keeping, the button says it is busy
  // but keeps the focus: a disabled button would drop it.
  let keeping = false;
  keepButton.addEventListener("click", async () => {
    if (keeping) return;
    keeping = true;
    keepButton.setAttribute("aria-disabled", "true");
    try {
      const blob = await tray.keep();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `marbling-tray-no-${tray.seed}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      status.textContent = "Something spilled. Try again?";
    } finally {
      keeping = false;
      keepButton.removeAttribute("aria-disabled");
    }
  });

  againButton.addEventListener("click", () => {
    actions.hidden = true;
    status.textContent = "";
    tray.pour(newSeed());
    shown = 0;
    since = performance.now();
    percent = -1;
    stage();
    // The button that was pressed has gone; the progress takes the focus.
    meter.focus();
  });

  under.hidden = false;
  if (staged) staged.hidden = false;
  stage();
})();
