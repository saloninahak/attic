/* The maths of the marbling tray, and nothing else: no page code, so it runs
   in a browser or anywhere else JavaScript does.

   Ink floats on the bath. A new drop pushes all older ink outward, and every
   older shape keeps its area, as ink floating on water does. A comb drawn
   through the bath drags the ink beside each tooth along the stroke. A swirl
   turns the water round a point, most near it. All three transforms come
   from Aubrey Jaffer's work on mathematical marbling:
   https://people.csail.mit.edu/jaffer/Marbling/

   One seed decides every drop and every comb, so a sheet can be remade
   from its number.

   Units are millimetres on the surface of the bath, x to the right and y
   down. An outline is a closed polygon stored flat, [x0, y0, x1, y1, ...]. */
(function () {
  "use strict";

  // Points round a new drop.
  const POINTS = 120;

  // Outlines stretch as the ink moves. Wherever two neighbouring points would
  // end up more than STEP mm apart, a point is added between them, so a vein
  // of ink keeps its true curve instead of becoming a straight cut.
  const STEP = 1;
  const DEPTH = 12; // at most 2^12 points added between two neighbours

  // A comb's tooth pulls ink into a point, and two neighbours either side of
  // the tooth can land close together with the point between them. Where a
  // comb is involved, a stretch is also split if its middle lands more than
  // BEND mm off the straight line between its ends.
  const BEND = 0.02;

  // Outlines are kept smooth this far beyond the bath's edges too, so ink a
  // comb pulls out and another brings back has kept its curves.
  const MARGIN = 50;

  // Seeds are whole numbers from 1 to 99,999: short enough to stamp.
  const SEEDS = 99999;

  // A drop of ink, or of clear water, which pushes ink aside but has none of
  // its own, landing at (x, y) and spreading to radius r. `strength` is how
  // much ink the brush still carried, from 0 to 1.
  function drop(x, y, r, ink, strength = ink === "clear" ? 0 : 1) {
    return { type: "drop", x, y, r, ink, strength };
  }

  // A comb drawn across a bath `width` by `height` mm in the direction
  // `angle` (radians: 0 is left to right, π/2 top to bottom). Its teeth are
  // `spacing` mm apart, one of them `offset` mm across from the bath's
  // centre, and `thick` mm either side of their middle line. Each tooth drags
  // the ink beside it `shift` mm along the stroke, and half as far `half` mm
  // further out.
  function comb(width, height, { angle, spacing, offset, shift, half, thick = 0 }) {
    const mx = Math.cos(angle);
    const my = Math.sin(angle);
    // How far the bath reaches along the stroke, either side of its centre.
    const reach = (Math.abs(mx) * width + Math.abs(my) * height) / 2;
    return {
      type: "comb", mx, my, nx: -my, ny: mx, cx: width / 2, cy: height / 2,
      spacing, offset, shift, k: Math.LN2 / half, thick,
      // The tips of the teeth travel from one side of the bath to the other.
      // Ink is dragged gradually as they pass, over `front` mm, never so
      // sharply that the ink would fold over itself.
      from: -reach, to: reach, front: Math.max(2 * shift, 40),
    };
  }

  // How far a comb moves the point (x, y) along its stroke, once it has
  // travelled `amount` of the way (0 to 1). In full, a point d mm from the
  // nearest tooth moves
  //   z · u^d,  here shift · 2^(−d / half)
  // A tooth has some thickness, so beside it the ink is dragged round its
  // rounded side rather than into a sharp point: d is measured as
  // sqrt(d² + thick²) − thick, which is the same far from the tooth.
  // While the comb is being drawn, only ink its teeth have reached moves.
  function combShift(c, x, y, amount) {
    const dx = x - c.cx;
    const dy = y - c.cy;
    const across = dx * c.nx + dy * c.ny - c.offset;
    const d = Math.abs(across - c.spacing * Math.round(across / c.spacing));
    let s = c.shift * Math.exp(-c.k * (c.thick ? Math.sqrt(d * d + c.thick * c.thick) - c.thick : d));
    if (amount < 1) {
      const along = dx * c.mx + dy * c.my;
      const tips = c.from - c.front + amount * (c.to - c.from + 2 * c.front);
      s *= ramp((tips - along) / c.front + 0.5);
    }
    return s;
  }

  // A slow turn of the water round (x, y), after Jaffer's vortex. Ink h mm
  // from the middle is carried round it along an arc of
  //   shift · 2^(−h / half) · h / sqrt(h² + core²)  mm,
  // which far from the middle is Jaffer's z · u^h. Within about `core` mm of
  // the middle the water turns together, like a disc, where his would spin
  // without end. A positive shift turns clockwise on the bath (y runs down).
  // Every point keeps its distance from the middle, so every shape keeps its
  // area.
  function swirl(x, y, { shift, half, core }) {
    return { type: "swirl", x, y, shift, k: Math.LN2 / half, core };
  }

  // How far a swirl turns the ink h² mm² from its middle, in radians.
  function turnAt(s, h2) {
    return (s.shift * Math.exp(-s.k * Math.sqrt(h2))) / Math.sqrt(h2 + s.core * s.core);
  }

  // Turns the point (x, y) by `angle` round (cx, cy), into p.
  function turnPoint(p, i, cx, cy, angle) {
    const dx = p[i] - cx;
    const dy = p[i + 1] - cy;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    p[i] = cx + c * dx - s * dy;
    p[i + 1] = cy + s * dx + c * dy;
  }

  // 0 below 0, 1 above 1, and an S-curve between.
  function ramp(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  }

  // The S-curve's slope.
  function slope(t) {
    return t <= 0 || t >= 1 ? 0 : 6 * t * (1 - t);
  }

  // ---- Backwards: what lies at a point

  // Where the ink now at p = [x, y] was before `action` ran `amount` of the
  // way. Moves p there, in place, and returns true; or returns false, leaving
  // p alone, when `action` is a drop and p lies inside it.
  //
  // A drop is undone by the same formula turned round:
  //   P = C + (P' − C) · sqrt(1 − r² / |P' − C|²)
  // A comb moves a point only along its stroke, by an amount set by how far
  // across the stroke it is, which the move leaves alone; so it is undone by
  // moving back. While the comb is still being drawn, the amount also depends
  // on how far along the stroke the point started, which Newton's method
  // finds in a few steps (the drag never folds the ink, so there is one
  // answer). A swirl turns each point by an angle set by its distance from
  // the middle, which the turn leaves alone; so it is undone by turning back.
  function back(p, action, amount = 1) {
    if (action.type === "swirl") {
      const dx = p[0] - action.x;
      const dy = p[1] - action.y;
      turnPoint(p, 0, action.x, action.y, -amount * turnAt(action, dx * dx + dy * dy));
      return true;
    }
    if (action.type === "drop") {
      const dx = p[0] - action.x;
      const dy = p[1] - action.y;
      const d2 = dx * dx + dy * dy;
      const r2 = action.r * action.r * amount;
      if (d2 < r2) return false;
      const k = Math.sqrt(1 - r2 / d2);
      p[0] = action.x + dx * k;
      p[1] = action.y + dy * k;
      return true;
    }
    const c = action;
    const dx = p[0] - c.cx;
    const dy = p[1] - c.cy;
    const across = dx * c.nx + dy * c.ny - c.offset;
    const d = Math.abs(across - c.spacing * Math.round(across / c.spacing));
    const full = c.shift * Math.exp(-c.k * (c.thick ? Math.sqrt(d * d + c.thick * c.thick) - c.thick : d));
    let s = full;
    if (amount < 1) {
      const along = dx * c.mx + dy * c.my;
      const tips = c.from - c.front + amount * (c.to - c.from + 2 * c.front);
      let a = along - full * ramp((tips - along) / c.front + 0.5);
      for (let k = 0; k < 6; k++) {
        const u = (tips - a) / c.front + 0.5;
        a -= (a + full * ramp(u) - along) / (1 - (full * slope(u)) / c.front);
      }
      s = along - a;
    }
    p[0] -= s * c.mx;
    p[1] -= s * c.my;
    return true;
  }

  // Which drop holds the point (x, y) once the first `count` actions have
  // run in full: its index in `actions`, or −1 where there is only water.
  function which(actions, count, x, y) {
    const p = [x, y];
    for (let i = count - 1; i >= 0; i--) if (!back(p, actions[i])) return i;
    return -1;
  }

  // Moves the first `count` numbers of pts (all of them by default) in place,
  // as `action` leaves them once it has run `amount` of the way: for a drop,
  // the share of its area that has spread; for a comb, how far it has
  // travelled; for a swirl, how far it has turned. Adds no points: for
  // drawing ink while it is still moving.
  function apply(pts, action, amount = 1, count = pts.length) {
    if (action.type === "swirl") {
      const { x, y } = action;
      for (let i = 0; i < count; i += 2) {
        const dx = pts[i] - x;
        const dy = pts[i + 1] - y;
        turnPoint(pts, i, x, y, amount * turnAt(action, dx * dx + dy * dy));
      }
    } else if (action.type === "drop") {
      // Ink of radius r landing at C moves every older point P to
      //   P' = C + (P − C) · sqrt(1 + r² / |P − C|²)
      // A point exactly at C has no direction to move in, so it stays.
      const cx = action.x;
      const cy = action.y;
      const r2 = action.r * action.r * amount;
      for (let i = 0; i < count; i += 2) {
        const dx = pts[i] - cx;
        const dy = pts[i + 1] - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 === 0) continue;
        const k = Math.sqrt(1 + r2 / d2);
        pts[i] = cx + dx * k;
        pts[i + 1] = cy + dy * k;
      }
    } else {
      for (let i = 0; i < count; i += 2) {
        const s = combShift(action, pts[i], pts[i + 1], amount);
        pts[i] += s * action.mx;
        pts[i + 1] += s * action.my;
      }
    }
    return pts;
  }

  // Gets an outline ready for some actions. Wherever running them all in full
  // would leave two neighbouring points more than STEP apart, points are added
  // between them. Returns the outline as it is now (`source`) and as the
  // actions leave it (`moved`). Stretches that end up wholly beyond `box` are
  // left as they are; nobody sees them.
  function refine(pts, actions, box) {
    const moved = Float64Array.from(pts);
    for (const a of actions) apply(moved, a);
    const pointed = actions.some((a) => a.type === "comb");
    // The outline as it is now and as the actions leave it, written straight
    // into typed arrays that grow as points are added.
    let source = new Float64Array(pts.length + 256);
    let out = new Float64Array(pts.length + 256);
    let length = 0;
    const add = (sx, sy, ox, oy) => {
      if (length === source.length) {
        const s = new Float64Array(2 * source.length);
        s.set(source);
        source = s;
        const o = new Float64Array(2 * out.length);
        o.set(out);
        out = o;
      }
      source[length] = sx;
      source[length + 1] = sy;
      out[length] = ox;
      out[length + 1] = oy;
      length += 2;
    };
    const p = new Float64Array(2);

    const split = (ax, ay, bx, by, fax, fay, fbx, fby, depth) => {
      if (depth >= DEPTH || beyond(box, fax, fay, fbx, fby)) return;
      const gx = fbx - fax;
      const gy = fby - fay;
      const long = gx * gx + gy * gy > STEP * STEP;
      if (!long && !pointed) return;
      // The midpoint of the old stretch lies on the old outline, to within
      // the STEP it was drawn to, so where the actions take it lies on the
      // new one.
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      p[0] = mx;
      p[1] = my;
      for (const a of actions) apply(p, a);
      const fmx = p[0];
      const fmy = p[1];
      if (!long) {
        const ex = fmx - (fax + fbx) / 2;
        const ey = fmy - (fay + fby) / 2;
        if (ex * ex + ey * ey <= BEND * BEND) return;
      }
      split(ax, ay, mx, my, fax, fay, fmx, fmy, depth + 1);
      add(mx, my, fmx, fmy);
      split(mx, my, bx, by, fmx, fmy, fbx, fby, depth + 1);
    };

    const n = pts.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n;
      add(pts[i], pts[i + 1], moved[i], moved[i + 1]);
      // Most stretches need nothing added: a drop that leaves them short is
      // passed over without a call.
      if (!pointed) {
        const gx = moved[j] - moved[i];
        const gy = moved[j + 1] - moved[i + 1];
        if (gx * gx + gy * gy <= STEP * STEP) continue;
      }
      split(pts[i], pts[i + 1], pts[j], pts[j + 1], moved[i], moved[i + 1], moved[j], moved[j + 1], 0);
    }
    return { source: source.slice(0, length), moved: out.slice(0, length) };
  }

  // True when a stretch from a to b lies wholly beyond one edge of box.
  function beyond(box, ax, ay, bx, by) {
    return (ax < box.x0 && bx < box.x0) || (ax > box.x1 && bx > box.x1) ||
           (ay < box.y0 && by < box.y0) || (ay > box.y1 && by > box.y1);
  }

  // A new drop's outline: points round a circle of radius r centred on
  // (cx, cy). Writes into `out` if given.
  function circle(cx, cy, r, out = new Float64Array(2 * POINTS)) {
    const n = out.length / 2;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      out[2 * i] = cx + r * Math.cos(a);
      out[2 * i + 1] = cy + r * Math.sin(a);
    }
    return out;
  }

  // Whether (x, y) lies inside an outline (the even-odd rule).
  function inside(pts, x, y) {
    let odd = false;
    for (let i = 0, n = pts.length, j = n - 2; i < n; j = i, i += 2) {
      const xi = pts[i];
      const yi = pts[i + 1];
      const xj = pts[j];
      const yj = pts[j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd;
    }
    return odd;
  }

  // The area a polygon encloses (the shoelace formula).
  function area(pts) {
    let sum = 0;
    const n = pts.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n;
      sum += pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
    }
    return Math.abs(sum) / 2;
  }

  // A bath of floating ink, `width` by `height` mm, oldest outline first.
  // `ink` names a colour for whoever draws the bath; the maths never looks
  // at it.
  function bath(width, height) {
    const box = { x0: -MARGIN, y0: -MARGIN, x1: width + MARGIN, y1: height + MARGIN };
    const drops = [];
    return {
      width,
      height,
      box,
      drops,
      // Runs an action in full. `ready`, if given, holds every outline
      // already refined for this action alone, refine(pts, [action], box),
      // so the work isn't done twice.
      apply(action, ready) {
        drops.forEach((d, i) => {
          d.pts = ready ? ready[i].moved : refine(d.pts, [action], box).moved;
        });
        if (action.type === "drop") drops.push({ ink: action.ink, strength: action.strength, pts: circle(action.x, action.y, action.r) });
      },
    };
  }

  // A stream of numbers from 0 to 1 that a seed decides (mulberry32).
  function generator(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // What a seed decides: where each drop lands, how big it is, which ink and
  // how much of it the brush still held, and when and how the water moves.
  // Each action's `at` is its place, 0 to 1: it lands when progress passes it.
  //
  // A sheet is made the way suminagashi is. Two brushes, one with ink and one
  // with clear water, touch the same spot in turn, again and again, so rings
  // of ink open out across the water between rings of clear. The ink brush
  // runs dry and is dipped again, so some rings are black and some grey. One
  // to three spots are worked. The water is never quite still: now and then
  // a slow current bends the rings a little. Then a breath across the water
  // bends every ring at once, often a second follows, and the water is
  // turned, which winds the rings round each other. Last, perhaps a small
  // fresh set of rings or two.
  function sequence(seed, width, height) {
    const rand = generator(seed);
    const between = (lo, hi) => lo + (hi - lo) * rand();
    const whole = (lo, hi) => lo + Math.floor((hi - lo + 1) * rand());
    const chance = (p) => rand() < p;
    const actions = [];

    // At the end a sheet of hanshi, 242 × 333 mm, is laid on the middle of the
    // bath. Rings start on it, well clear of its edges.
    const reachX = 242 / 2 - 34;
    const reachY = 333 / 2 - 34;

    // Most sheets are sumi alone; some have a few rings of indigo.
    const indigo = chance(0.35) ? between(0.1, 0.28) : 0;
    const ink = () => (rand() < indigo ? "indigo" : "sumi");

    // Spots for sets of rings, at least `apart` mm from each other, within
    // `spread` of the way from the sheet's middle to its edges.
    const spots = (count, apart, spread) => {
      const found = [];
      for (let tries = 0; found.length < count && tries < 400; tries++) {
        const x = width / 2 + between(-1, 1) * reachX * spread;
        const y = height / 2 + between(-1, 1) * reachY * spread;
        if (found.every((s) => Math.hypot(s.x - x, s.y - y) >= apart)) found.push({ x, y });
      }
      return found;
    };

    // The ink brush: full when dipped, less with every touch, and dipped
    // again once it is nearly dry.
    const brush = () => {
      let load = between(0.9, 1);
      let dry = between(0.3, 0.42);
      return () => {
        const now = load;
        load *= between(0.84, 0.93);
        if (load < dry) {
          load = between(0.9, 1);
          dry = between(0.3, 0.42);
        }
        return now;
      };
    };

    // Ink and clear water in turn at one spot, `count` touches. The hand
    // drifts as it works and never touches quite the same place twice, so
    // each ring is wider on one side than the other. Now and then the ink
    // brush is pressed harder and a broad ring opens; or the clear brush is
    // held longer and a wide ring of water opens, or lifted quickly so that
    // two rings of ink lie close.
    const set = ({ x, y }, id, count, wet, clear, hand) => {
      const drift = between(0, 10);
      const heading = between(0, 2 * Math.PI);
      const dip = brush();
      const drops = [];
      for (let i = 0; i < count; i++) {
        const along = (drift * i) / count;
        const px = x + Math.cos(heading) * along + between(-hand, hand);
        const py = y + Math.sin(heading) * along + between(-hand, hand);
        let a;
        if (i % 2 === 0) {
          a = drop(px, py, between(...wet) * (chance(0.14) ? between(1.3, 1.6) : 1), ink(), dip());
        } else {
          const roll = rand();
          const r = roll < 0.12 ? between(clear[1], clear[1] * 1.45)
            : roll < 0.22 ? between(clear[0] * 0.45, clear[0] * 0.7)
            : between(...clear);
          a = drop(px, py, r, "clear");
        }
        a.group = id;
        drops.push({ id, a });
      }
      return drops;
    };

    // Where the middle of each set of rings is now. The newest drop is the
    // middle of its set; the water carries the others along.
    const middles = [];
    const moved = (a) => middles.forEach((m) => m && apply(m, a));
    const pour = ({ id, a }) => {
      actions.push(a);
      middles.forEach((m, i) => { if (i !== id) apply(m, a); });
      middles[id] = Float64Array.of(a.x, a.y);
    };

    // A slow current, made with the comb's maths: broad teeth far apart, each
    // dragging the water a few millimetres, so the rings bend in long, low
    // waves. Marked, so the tray lets drops land while it moves.
    const current = () => {
      const spacing = between(90, 170);
      const c = comb(width, height, {
        angle: between(0, 2 * Math.PI), spacing, offset: between(0, spacing),
        shift: between(1.6, 3.4), half: between(14, 28), thick: between(8, 16),
      });
      c.current = true;
      actions.push(c);
      moved(c);
    };

    // A breath across the water: one broad tooth that drags the water beside
    // it along its path, less and less farther out. It passes between the
    // middles of the sets, never through one, which would pull its rings
    // into a heart.
    const breath = (angle, strength) => {
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const reach = (Math.abs(nx) * reachX + Math.abs(ny) * reachY) * 0.85;
      let offset = 0;
      let best = -1;
      for (let i = 0; i <= 40; i++) {
        const o = -reach + (2 * reach * i) / 40;
        let nearest = Infinity;
        for (const m of middles) {
          if (!m) continue;
          nearest = Math.min(nearest, Math.abs((m[0] - width / 2) * nx + (m[1] - height / 2) * ny - o));
        }
        // Between the sets, but not out at the edge of the sheet.
        const score = Math.min(nearest, 60) - Math.abs(o) * 0.12;
        if (score > best) {
          best = score;
          offset = o;
        }
      }
      const c = comb(width, height, {
        angle, spacing: 4000, offset,
        shift: between(24, 46) * strength, half: between(34, 58), thick: between(6, 12),
      });
      actions.push(c);
      moved(c);
    };

    // The first rings, at one spot or several. Several spots are worked one
    // after another, or in turn, so their rings meet and press against each
    // other. Two sit either side of the sheet's middle, three round it, so
    // the rings reach every part of the sheet.
    const sites = chance(0.3) ? 1 : chance(0.65) ? 2 : 3;
    const turn = between(0, 2 * Math.PI);
    const places = Array.from({ length: sites }, (_, i) => {
      if (sites === 1) return { x: width / 2 + between(-0.2, 0.2) * reachX, y: height / 2 + between(-0.2, 0.2) * reachY };
      const a = turn + (2 * Math.PI * i) / sites + between(-0.35, 0.35);
      const out = between(0.45, 0.7);
      return { x: width / 2 + Math.cos(a) * reachX * out, y: height / 2 + Math.sin(a) * reachY * out };
    });
    const touches = whole(60, 84);
    const shares = places.map(() => between(0.7, 1.3));
    const sum = shares.reduce((s, x) => s + x, 0);
    const sets = places.map((p, id) => set(p, id, 2 * Math.round((touches * shares[id]) / sum / 2),
      [8.5, 14], [13, 23], 2.4));
    const order = [];
    if (sets.length > 1 && chance(0.5)) {
      for (let i = 0; sets.some((s) => i < s.length); i += 2) {
        for (const s of sets) {
          if (i < s.length) order.push(s[i]);
          if (i + 1 < s.length) order.push(s[i + 1]);
        }
      }
    } else {
      for (const s of sets) order.push(...s);
    }
    // A current every dozen touches or so, never between ink and its clear.
    let untilCurrent = 2 * whole(5, 8);
    order.forEach((d, i) => {
      pour(d);
      if (i % 2 === 1 && --untilCurrent <= 0 && i < order.length - 2) {
        current();
        untilCurrent = whole(5, 8);
      }
    });

    // The breath, and often a second, across the first.
    const angle = between(0, 2 * Math.PI);
    breath(angle, 1);
    if (chance(0.55)) breath(angle + (chance(0.5) ? 1 : -1) * between(1.2, 1.9), between(0.6, 0.9));

    // The water is turned round a point among the sets, which winds their
    // rings round each other. A single set is turned from beside it, or its
    // rings would only spin in place. Sometimes the water turns two ways at
    // once, side by side; the second of the pair turns with the first.
    const live = middles.filter(Boolean);
    let sx = live.reduce((s, m) => s + m[0], 0) / live.length;
    let sy = live.reduce((s, m) => s + m[1], 0) / live.length;
    if (live.length === 1) {
      const a = between(0, 2 * Math.PI);
      const out = between(35, 65);
      sx += Math.cos(a) * out;
      sy += Math.sin(a) * out;
    } else {
      sx += between(-25, 25);
      sy += between(-25, 25);
    }
    const whirl = (x, y, strength, sign) => {
      const core = between(50, 75);
      const s = swirl(x, y, { shift: sign * between(2, 3.4) * core * strength, half: between(160, 240), core });
      actions.push(s);
      moved(s);
      return s;
    };
    const sign = chance(0.5) ? 1 : -1;
    if (chance(0.3)) {
      const a = between(0, 2 * Math.PI);
      const apart = between(30, 45);
      whirl(sx + Math.cos(a) * apart, sy + Math.sin(a) * apart, 0.75, sign).first = true;
      whirl(sx - Math.cos(a) * apart, sy - Math.sin(a) * apart, 0.75, -sign).pair = true;
    } else {
      whirl(sx, sy, 1, sign);
    }

    // Perhaps a small set or two at new spots, fresh on the moved water.
    spots(whole(0, 2), 55, 0.85).forEach((s, i) => set(s, sites + i, 2 * whole(3, 6), [4, 6.5], [5.5, 9.5], 0.8).forEach(pour));

    // Places: each drop takes one share of the wait, each current four, and
    // each breath and each turn of the water twelve, about the time it takes.
    // The first of a pair of turns takes none: the second lands with it.
    const weight = (a) => (a.type === "drop" ? 1 : a.current ? 4 : a.first ? 0 : 12);
    const total = actions.reduce((sum, a) => sum + weight(a), 0);
    let before = 0;
    for (const a of actions) {
      a.at = 0.02 + 0.95 * (before / total);
      before += weight(a);
    }
    return actions;
  }

  // The finished sheet for a seed: every action run in full, in order.
  function sheet(seed, width, height) {
    const b = bath(width, height);
    for (const a of sequence(seed, width, height)) b.apply(a);
    return b;
  }

  // Which ink is on top at (x, y) in a bath: the newest outline that holds the
  // point, or null where there is only water.
  function inkAt(b, x, y) {
    for (let k = b.drops.length - 1; k >= 0; k--) if (inside(b.drops[k].pts, x, y)) return b.drops[k].ink;
    return null;
  }

  // The edge of a sheet of handmade paper, `width` by `height` mm, for a seed.
  // Where the pulp thinned against the frame, the edge wanders a little short of
  // a straight line, the corners are softened, and fibres stand out from it.
  // Returns the outline, with the sheet's top left corner at (0, 0), and the
  // fibres as quadratic curves: from (x0, y0) by way of (cx, cy) to (x1, y1),
  // `w` mm wide and `a` opaque.
  function deckle(seed, width, height) {
    const rand = generator((seed ^ 0x5bd1e995) >>> 0);
    const perimeter = 2 * (width + height);

    // Smooth noise along the edge: random heights `step` mm apart, eased between.
    const wave = (step) => {
      const values = Array.from({ length: Math.ceil(perimeter / step) + 1 }, () => rand() * 2 - 1);
      return (s) => {
        const i = Math.floor(s / step);
        const t = s / step - i;
        const u = t * t * (3 - 2 * t);
        return values[i] * (1 - u) + values[i + 1] * u;
      };
    };
    const slow = wave(17);
    const mid = wave(4.5);
    const fine = wave(1.3);
    const corners = [0, width, width + height, 2 * width + height, perimeter];

    // Walk round the sheet clockwise, stepping in from each side.
    const points = [];
    for (let s = 0; s < perimeter; s += 0.4) {
      let x, y, nx, ny;
      if (s < width) { x = s; y = 0; nx = 0; ny = 1; }
      else if (s < width + height) { x = width; y = s - width; nx = -1; ny = 0; }
      else if (s < 2 * width + height) { x = width - (s - width - height); y = height; nx = 0; ny = -1; }
      else { x = 0; y = height - (s - 2 * width - height); nx = 1; ny = 0; }
      const corner = Math.min(...corners.map((c) => Math.abs(s - c)));
      const inset = Math.max(0.05, 0.55 + 0.45 * slow(s) + 0.22 * mid(s) + 0.1 * fine(s)) + 1.4 * Math.exp(-corner / 3.2);
      points.push(x + nx * inset, y + ny * inset);
    }
    const outline = Float64Array.from(points);

    // Fibres start a little inside the edge and stand out from it.
    const n = outline.length / 2;
    const fibres = [];
    for (let k = 0; k < 360; k++) {
      const i = Math.floor(rand() * n);
      const a = (i + n - 1) % n;
      const b = (i + 1) % n;
      const tx = outline[2 * b] - outline[2 * a];
      const ty = outline[2 * b + 1] - outline[2 * a + 1];
      const len = Math.hypot(tx, ty) || 1;
      const out = Math.atan2(-tx / len, ty / len); // clockwise, so outward is (ty, −tx)
      const angle = out + (rand() * 2 - 1) * 0.6;
      const bend = (rand() * 2 - 1) * 0.5;
      const depth = 0.2 + rand() * 0.7;
      const length = 0.6 + rand() * 2;
      const x0 = outline[2 * i] - Math.cos(out) * depth;
      const y0 = outline[2 * i + 1] - Math.sin(out) * depth;
      fibres.push({
        x0, y0,
        cx: x0 + Math.cos(angle) * length * 0.5, cy: y0 + Math.sin(angle) * length * 0.5,
        x1: x0 + Math.cos(angle + bend) * length, y1: y0 + Math.sin(angle + bend) * length,
        w: 0.035 + rand() * 0.045, a: 0.35 + rand() * 0.4,
      });
    }
    // A hand-held stamp is never quite square to the sheet.
    const tilt = -(0.5 + rand() * 1.5) * (Math.PI / 180);
    return { width, height, outline, fibres, tilt };
  }

  globalThis.Ink = Object.freeze({
    POINTS, STEP, SEEDS, drop, comb, swirl, apply, back, which, refine, circle, inside, area, bath, generator, sequence, sheet, inkAt, deckle,
  });
})();
