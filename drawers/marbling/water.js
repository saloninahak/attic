/* The water: draws the marbling tray's ink with WebGL 2, every pixel exact.

   For each pixel it asks which drop's ink lies there now. It runs the actions
   backwards from the newest (ink.js's back()), and stops at the first drop
   that holds the point. Rings stay true however thin the water pulls them,
   and ink can be strong in one ring and faint in the next, and thicken and
   thin along a ring, as real ink does.

   Edges are smoothed over frames: each frame looks a fraction of a pixel to
   one side, and is mixed into what was there. When nothing is moving, a few
   more such frames settle every edge.

   Nothing here knows about the page. Units are millimetres, as in ink.js. */
(function () {
  "use strict";

  const MAX = 512; // actions the GPU can be given
  const TEXELS = 4; // per action

  const VERTEX = `#version 300 es
void main() {
  // One triangle that covers the whole target.
  vec2 corner = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D uActions;
uniform int uCount;
uniform vec4 uView;     // the target's top left corner in mm, then mm per pixel across and down
uniform float uRows;    // the target's height in pixels
uniform vec2 uJitter;   // where in the pixel to look, -0.5 to 0.5
uniform vec3 uFloor;    // what clear water shows: the tray's floor or the paper
uniform int uMode;      // 0: ink over the tray's floor; 2: ink on paper
uniform vec4 uGhost;    // where the sheet lay, as x0, y0, x1, y1 in mm; empty when x1 < x0
uniform float uGhostLeft; // how much ink the sheet left behind there
uniform vec2 uPaperAt;  // on paper (mode 2): where the paper's own grain starts, so it stays put on the sheet
uniform int uSamples;  // looks per pixel this frame: 1, 2 or 4
uniform float uSpread; // how far apart they are, in pixels: 1 is one pixel's width
uniform float uWeight;  // how much of this frame to mix in where nothing moves; 1 replaces

out vec4 colour;

vec4 act(int i, int k) { return texelFetch(uActions, ivec2(i * ${TEXELS} + k, 0), 0); }

float ramp(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float slope(float t) { return (t <= 0.0 || t >= 1.0) ? 0.0 : 6.0 * t * (1.0 - t); }

float hash(vec2 q) {
  q = fract(q * vec2(0.1031, 0.1030));
  q += dot(q, q.yx + 33.33);
  return fract((q.x + q.y) * q.x);
}

float noise(vec2 q) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// What lies at the point here (mm), as a colour; moved says how far the
// actions still moving carried it since the last frame, in mm.
vec3 look(vec2 here, out float moved) {
  vec2 p = here;

  // Backwards through the actions, newest first, to the drop that holds p.
  int hit = -1;
  moved = 0.0;
  for (int i = uCount - 1; i >= 0; --i) {
    vec4 a = act(i, 0);
    if (a.x < 0.5) {
      // A drop: P = C + (P' - C) * sqrt(1 - r^2 / |P' - C|^2), or inside it.
      vec2 d = p - a.yz;
      float d2 = dot(d, d);
      float grew = -a.x; // r^2 added since the last frame
      if (d2 < a.w) {
        hit = i;
        if (grew > 0.0) moved += 1e3;
        break;
      }
      if (grew > 0.0) moved += grew / (2.0 * sqrt(d2));
      p = a.yz + d * sqrt(1.0 - a.w / d2);
    } else if (a.x > 1.5) {
      // A swirl: turned back round its middle by the angle it turned the
      // ink here, which depends only on how far from the middle it is.
      vec4 b = act(i, 1); // shift, k, core^2, how far it turned since the last frame
      vec2 d = p - a.yz;
      float h2 = dot(d, d);
      float h = sqrt(h2);
      float turn = b.x * exp(-b.y * h) * inversesqrt(h2 + b.z);
      float angle = -a.w * turn;
      float cs = cos(angle);
      float sn = sin(angle);
      moved += abs(b.w * turn) * h;
      p = a.yz + vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
    } else {
      // A comb: moved back along its stroke.
      vec4 b = act(i, 1); // mx, my, offset, spacing
      vec4 c = act(i, 2); // shift, k, thick, front
      vec4 e = act(i, 3); // from, to, how far it went since the last frame
      vec2 m = b.xy;
      vec2 n = vec2(-m.y, m.x);
      vec2 dd = p - a.yz;
      float across = dot(dd, n) - b.z;
      float dist = abs(across - b.w * floor(across / b.w + 0.5));
      float bent = c.z > 0.0 ? sqrt(dist * dist + c.z * c.z) - c.z : dist;
      float full = c.x * exp(-c.y * bent);
      float s = full;
      if (a.w < 1.0) {
        float along = dot(dd, m);
        float tips = e.x - c.w + a.w * (e.y - e.x + 2.0 * c.w);
        float t = along - full * ramp((tips - along) / c.w + 0.5);
        for (int k = 0; k < 6; ++k) {
          float u = (tips - t) / c.w + 0.5;
          t -= (t + full * ramp(u) - along) / (1.0 - full * slope(u) / c.w);
        }
        s = along - t;
      }
      moved += full * e.z * 1.5;
      p -= s * m;
    }
  }

  float density = 0.0;
  vec3 ink = vec3(0.0);
  if (hit >= 0) {
    vec4 head = act(hit, 0);
    vec4 tint = act(hit, 1);   // ink colour, strength
    vec4 drop = act(hit, 2);   // a place in the noise for this drop, its radius
    // Where in the drop, as it landed, this ink came from. The water carries
    // that place along, so the ink's unevenness is drawn out with the rings.
    vec2 local = (p - head.yz) / max(sqrt(head.w), 0.5);
    float film = 0.74 + 0.2 * noise(local * 2.2 + drop.xy) + 0.1 * noise(local * 7.5 + drop.yx);
    density = clamp(tint.a * film, 0.0, 1.0);
    ink = tint.rgb;
  }

  // Where the sheet lay, it took most of the ink with it.
  if (uGhost.z > uGhost.x && here.x > uGhost.x && here.x < uGhost.z && here.y > uGhost.y && here.y < uGhost.w) {
    density *= uGhostLeft;
  }

  if (uMode == 2) {
    // On paper. Handmade paper is cloudy where the pulp lay thicker, and
    // long fibres run through it; ink takes less on the fibres.
    vec2 q = here - uPaperAt;
    float cloud = noise(q * 0.09) * 0.6 + noise(q * 0.31 + 5.0) * 0.4;
    float strand = 0.0;
    for (int k = 0; k < 4; ++k) {
      float a = float(k) * 1.37 + 0.4;
      mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
      float v = noise(turn * q * vec2(0.22, 3.1) + float(k) * 19.0);
      strand += pow(1.0 - abs(v * 2.0 - 1.0), 9.0);
    }
    vec3 paper = uFloor * (0.985 + 0.03 * cloud + 0.018 * strand);
    density *= 1.0 - 0.2 * strand - 0.08 * (cloud - 0.5);
    return mix(paper, ink, clamp(density, 0.0, 1.0));
  }
  return mix(uFloor, ink, density);
}

// Where in the pixel each look falls: one in the middle, two on a diagonal,
// or four on a rotated grid.
const vec2 GRID[7] = vec2[7](vec2(0.0),
  vec2(-0.25, -0.25), vec2(0.25, 0.25),
  vec2(-0.375, -0.125), vec2(0.125, -0.375), vec2(0.375, 0.125), vec2(-0.125, 0.375));

void main() {
  // Several looks inside the pixel, averaged: thin rings pressed close
  // together come out as the grey they make, not as stripes. The loop runs
  // to a number known only when drawing, so the compiler keeps one copy of
  // look() instead of four, and builds the program sooner.
  vec2 at = vec2(gl_FragCoord.x, uRows - gl_FragCoord.y) + uJitter;
  vec3 sum = vec3(0.0);
  float moved = 0.0;
  int first = uSamples == 1 ? 0 : uSamples == 2 ? 1 : 3;
  for (int s = 0; s < uSamples; ++s) {
    float m;
    sum += look(uView.xy + (at + GRID[first + s] * uSpread) * uView.zw, m);
    moved = max(moved, m);
  }
  vec3 shade = sum / float(max(uSamples, 1));
  // Where ink moved more than a sliver of a pixel since the last frame, this
  // frame shows as it is; only still ink is smoothed over frames.
  float weight = uWeight >= 1.0 ? 1.0 : clamp(uWeight + 0.9 * moved / uView.z, uWeight, 1.0);
  colour = vec4(shade, weight);
}`;

  // Places in the pixel to look, for smoothing edges over frames (Halton 2, 3).
  const JITTER = Array.from({ length: 16 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

  function halton(index, base) {
    let f = 1;
    let r = 0;
    for (let i = index; i > 0; i = Math.floor(i / base)) {
      f /= base;
      r += f * (i % base);
    }
    return r;
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  // A renderer on `canvas`, or null where WebGL 2 isn't to be had.
  //
  // Building the program can take the GPU's compiler a second or more on a
  // slow machine. Where the browser can build it in the background
  // (KHR_parallel_shader_compile), nothing waits for it: until it is ready,
  // draw() shows clear water and returns false, and `ready` says when to draw
  // again. If it fails, `broken` says so, and the caller should draw some
  // other way.
  function Water(canvas) {
    let gl;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: false, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: "default",
      });
    } catch {
      gl = null;
    }
    if (!gl) return null;

    const data = new Float32Array(MAX * TEXELS * 4);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    let program, texture, vao, u, offscreen;
    let dirtyFrom = Infinity;
    let dirtyTo = -1;
    let frame = 0;
    let lost = false;
    let linked = false; // the program is built and can draw
    let broken = false; // the program could not be built

    function build() {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      linked = false;
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MAX * TEXELS, 1, 0, gl.RGBA, gl.FLOAT, data);
      vao = gl.createVertexArray();
      offscreen = null;
    }

    // Whether the program is built, asked without waiting where the browser
    // builds it in the background; `wait` waits for it anyway.
    function check(wait) {
      if (linked || broken || lost) return linked;
      if (!wait && parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (!gl.isContextLost()) broken = true;
        return false;
      }
      u = {};
      for (const name of ["uActions", "uCount", "uView", "uRows", "uJitter", "uFloor", "uMode", "uGhost", "uGhostLeft", "uPaperAt", "uWeight", "uSamples", "uSpread"]) {
        u[name] = gl.getUniformLocation(program, name);
      }
      linked = true;
      return true;
    }

    try {
      build();
    } catch {
      return null;
    }
    // Without the background build, find out now, as before.
    if (!parallel && !check(true)) return null;

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      try {
        build();
        lost = false;
        dirtyFrom = 0;
        dirtyTo = MAX * TEXELS - 1;
      } catch {
        // Stays lost; the tray keeps its last picture.
      }
    });

    const rgb = (hex) => {
      const n = parseInt(String(hex).replace("#", ""), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    };

    function mark(from, to) {
      dirtyFrom = Math.min(dirtyFrom, from);
      dirtyTo = Math.max(dirtyTo, to);
    }

    // Every action of a plan, each as it will be once it has run in full.
    // `colours` maps ink names to #rrggbb.
    function load(actions, colours) {
      if (actions.length > MAX) throw new Error(`at most ${MAX} actions`);
      data.fill(0);
      actions.forEach((a, i) => {
        const o = i * TEXELS * 4;
        if (a.type === "drop") {
          const [r, g, b] = a.ink === "clear" ? [0, 0, 0] : rgb(colours[a.ink] ?? colours.sumi);
          data.set([0, a.x, a.y, a.r * a.r], o);
          data.set([r, g, b, a.ink === "clear" ? 0 : a.strength ?? 1], o + 4);
          // A place in the noise of its own, from where and how big it is.
          data.set([(a.x * 12.9898 + a.r * 78.233) % 61, (a.y * 39.346 + a.r * 11.135) % 57, a.r, 0], o + 8);
        } else if (a.type === "swirl") {
          data.set([2, a.x, a.y, 1], o);
          data.set([a.shift, a.k, a.core * a.core, 0], o + 4);
        } else {
          data.set([1, a.cx, a.cy, 1], o);
          data.set([a.mx, a.my, a.offset, a.spacing], o + 4);
          data.set([a.shift, a.k, a.thick || 0, a.front], o + 8);
          data.set([a.from, a.to, 0, 0], o + 12);
        }
      });
      mark(0, actions.length * TEXELS - 1);
      plan = actions;
    }
    let plan = [];

    // How far action i has run, 0 to 1, and how far it went since the last
    // frame (0 once it has stopped).
    function amount(i, value, step = 0) {
      const a = plan[i];
      if (!a) return;
      const o = i * TEXELS * 4;
      const next = a.type === "drop" ? a.r * a.r * value : value;
      // A drop carries its movement in its first number, as minus the area
      // it gained (its type is 0 or less); a comb, in its last texel; a
      // swirl, at the end of its second.
      const kind = a.type === "drop" ? -(a.r * a.r * step) : a.type === "swirl" ? 2 : 1;
      const at = a.type === "swirl" ? o + 7 : o + 14;
      const swept = a.type === "drop" ? 0 : step;
      if (data[o + 3] === next && data[o] === kind && data[at] === swept) return;
      data[o] = kind;
      data[o + 3] = next;
      data[at] = swept;
      mark(i * TEXELS, i * TEXELS + 3);
    }

    function upload() {
      if (dirtyTo < dirtyFrom) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, dirtyFrom, 0, dirtyTo - dirtyFrom + 1, 1, gl.RGBA, gl.FLOAT,
        data, dirtyFrom * 4);
      dirtyFrom = Infinity;
      dirtyTo = -1;
    }

    // One pass over a target `width` × `height` pixels, of the view
    // { x, y, across, down } (the top left corner in mm and mm per pixel),
    // mixed in at `weight` (1 replaces what is there).
    // `perPixel`: the weight is where nothing moves; ink that moved since the
    // last frame is mixed in more strongly, so it doesn't smear.
    function pass(width, height, view, { count, floor, mode = 0, ghost, ghostLeft = 1, jitter = [0, 0], weight = 1, tile, paperAt = [0, 0], perPixel = false, looks = 1, spread = 1 }) {
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(u.uActions, 0);
      gl.uniform1i(u.uCount, count);
      gl.uniform4f(u.uView, view.x, view.y, view.across, view.down);
      gl.uniform1f(u.uRows, height);
      gl.uniform2f(u.uJitter, jitter[0], jitter[1]);
      gl.uniform3fv(u.uFloor, floor);
      gl.uniform1i(u.uMode, mode);
      gl.uniform4fv(u.uGhost, ghost ?? [0, 0, -1, -1]);
      gl.uniform1f(u.uGhostLeft, ghostLeft);
      gl.uniform2f(u.uPaperAt, paperAt[0], paperAt[1]);
      gl.uniform1f(u.uWeight, perPixel ? weight : 1);
      gl.uniform1i(u.uSamples, looks);
      gl.uniform1f(u.uSpread, spread);
      gl.viewport(0, 0, width, height);
      if (weight < 1 && perPixel) {
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      } else if (weight < 1) {
        gl.enable(gl.BLEND);
        gl.blendColor(0, 0, 0, weight);
        gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      } else {
        gl.disable(gl.BLEND);
      }
      // Big targets are drawn a band at a time, so no single draw keeps the
      // GPU long enough for the system to give up on it.
      const band = tile ?? height;
      gl.enable(gl.SCISSOR_TEST);
      for (let y = 0; y < height; y += band) {
        gl.scissor(0, y, width, Math.min(band, height - y));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.BLEND);
    }

    // Draws the bath onto the canvas. `settle` is how much of each frame is
    // new: 1 shows only this frame, less smooths edges over frames.
    // `soft` widens each look beyond its own pixel, softening edges the way
    // ink softens into paper.
    // Returns false if it couldn't draw the ink yet.
    function draw({ count, view, floor, ghost, ghostLeft, settle = 1, soft = 1, mode = 0, paperAt, looks = 2 }) {
      if (lost) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!check(false)) {
        // Clear water until the program is built.
        const [r, g, b] = rgb(floor);
        gl.clearColor(r, g, b, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return false;
      }
      upload();
      frame += 1;
      const [jx, jy] = settle < 1 ? JITTER[frame % JITTER.length] : [0, 0];
      pass(canvas.width, canvas.height, view, {
        count, floor: rgb(floor), ghost, ghostLeft, jitter: [jx * soft, jy * soft], weight: settle, mode, paperAt, perPixel: true, looks, spread: soft,
      });
      return true;
    }

    // Draws part of the bath into a 2D context, `samples` passes each a
    // fraction of a pixel to one side, averaged: ink on paper whose colour is
    // `floor` (mode 2), or ink over the tray's floor (mode 0). `view` as for
    // pass(). Returns false if it couldn't.
    function paint(target, width, height, view, { count, floor = "#ffffff", mode = 2, samples = 2, looks = 4, soft = 1, paperAt }) {
      if (lost || !check(true)) return false;
      upload();
      const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
      if (width > max || height > max) return false;
      if (!offscreen || offscreen.width !== width || offscreen.height !== height) {
        if (offscreen) {
          gl.deleteFramebuffer(offscreen.fb);
          gl.deleteTexture(offscreen.tex);
        }
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        offscreen = { width, height, fb, tex };
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, offscreen.fb);
      for (let s = 0; s < samples; s++) {
        const [jx, jy] = samples > 1 ? JITTER[s % JITTER.length] : [0, 0];
        pass(width, height, view, {
          count, floor: rgb(floor), mode, jitter: [jx * soft, jy * soft], weight: 1 / (s + 1), tile: 256, paperAt, looks, spread: soft,
        });
        gl.flush();
      }
      const pixels = new Uint8ClampedArray(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      // Rows come bottom first.
      const image = new ImageData(width, height);
      const out = image.data;
      const row = width * 4;
      for (let y = 0; y < height; y++) {
        out.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
      }
      target.putImageData(image, 0, 0);
      return true;
    }

    return {
      load,
      amount,
      draw,
      paint,
      get ready() { return check(false); },
      get broken() { return broken; },
      get lost() { return lost || gl.isContextLost(); },
      get frames() { return frame; },
    };
  }

  Water.MAX = MAX;
  globalThis.Water = Water;
})();
