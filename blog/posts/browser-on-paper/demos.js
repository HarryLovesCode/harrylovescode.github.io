/*
 * E-ink demos for the "A Browser on Paper" post.
 *
 * Two halves. The first is a line-for-line port of the parts of rmbrowser
 * that decide what reaches the panel: Region (geometry.h) and
 * RefreshScheduler (refresh_scheduler.cpp). The second is a pretend panel for
 * them to drive. The rules are real; how long the ink takes and how much of a
 * ghost it leaves are eyeballed.
 *
 *   <eink-waveforms>  turn pages with three different waveforms
 *   <eink-scroll>     drag a page, with and without the scheduler
 *   <eink-damage>     merge dirty rectangles
 *   <eink-restless>   a page that never stops animating
 *   <eink-refresh>    a button that flashes the whole post clean
 */

const reduceMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* Ported from rmbrowser                                               */
/* ------------------------------------------------------------------ */

const rect = (x, y, w, h) => ({ x, y, w, h });
const area = (r) => Math.max(0, r.w) * Math.max(0, r.h);

const united = (a, b) => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return rect(
    x,
    y,
    Math.max(a.x + a.w, b.x + b.w) - x,
    Math.max(a.y + a.h, b.y + b.h) - y,
  );
};

const near = (a, b, gap) =>
  a.x - gap < b.x + b.w &&
  b.x - gap < a.x + a.w &&
  a.y - gap < b.y + b.h &&
  b.y - gap < a.y + a.h;

/** Dirty rectangles. Neighbors merge; too many collapse into one box. */
class Region {
  constructor(gap = 16, max = 8) {
    this.gap = gap;
    this.max = max;
    this.rects = [];
  }

  /** Returns true when this rect was the one too many. */
  add(r) {
    let current = r;
    let i;
    while ((i = this.rects.findIndex((o) => near(o, current, this.gap))) >= 0) {
      current = united(current, this.rects[i]);
      this.rects.splice(i, 1);
    }
    this.rects.push(current);
    if (this.rects.length <= this.max) return false;
    this.rects = [this.rects.reduce(united)];
    return true;
  }

  addAll(rects) {
    for (const r of rects) this.add(r);
  }

  get empty() {
    return !this.rects.length;
  }

  clear() {
    this.rects = [];
  }
}

/** Decides when and how a frame reaches the panel. Times in ms. */
class RefreshScheduler {
  fastInterval = 60;
  idleInterval = 150;
  idleMaxInterval = 1200;
  settle = 250;
  fullRefreshScreens = 6;

  framePending = false;
  pendingDamage = new Region();
  frameDue = -1;
  interacting = false;
  monoRegion = new Region();
  settleAt = -1;
  wantFull = false;
  fullDue = -1;
  grayScreens = 0;
  lastFlush = -1e6;
  idleStreak = 0;

  constructor(viewport) {
    this.viewport = viewport;
  }

  currentIdleInterval() {
    const interval = this.idleInterval * 2 ** Math.min(this.idleStreak, 4);
    return Math.min(interval, this.idleMaxInterval);
  }

  frameReady(rects, now) {
    this.pendingDamage.addAll(rects);
    this.framePending = true;
    const wait = this.interacting
      ? this.fastInterval
      : this.currentIdleInterval();
    this.frameDue = Math.max(now, this.lastFlush + wait);
  }

  interactionBegin(now) {
    this.interacting = true;
    this.settleAt = -1;
    this.idleStreak = 0;
    if (this.framePending)
      this.frameDue = Math.max(now, this.lastFlush + this.fastInterval);
  }

  interactionEnd(now) {
    if (!this.interacting) return;
    this.interacting = false;
    this.settleAt = now + this.settle;
    if (this.framePending)
      this.frameDue = Math.max(now, this.lastFlush + this.fastInterval);
  }

  requestFullRefresh(now) {
    this.wantFull = true;
    this.fullDue = now;
  }

  nextDeadline() {
    const times = [];
    if (this.framePending) times.push(this.frameDue);
    if (!this.interacting) {
      if (!this.monoRegion.empty && this.settleAt >= 0)
        times.push(this.settleAt);
      if (this.wantFull) times.push(Math.max(this.fullDue, this.settleAt));
    }
    return times.length ? Math.min(...times) : -1;
  }

  accountGray(flush) {
    const total = flush.rects.reduce((sum, r) => sum + area(r), 0);
    this.grayScreens += total / area(this.viewport);
    if (this.grayScreens >= this.fullRefreshScreens) {
      flush.full = true;
      this.grayScreens = 0;
    }
    return flush;
  }

  fullFlush(now, consumesFrame) {
    this.wantFull = false;
    this.monoRegion.clear();
    this.grayScreens = 0;
    this.lastFlush = now;
    return { rects: [this.viewport], tone: "gray", full: true, consumesFrame };
  }

  poll(now) {
    const fullIsDue =
      this.wantFull && now >= Math.max(this.fullDue, this.settleAt);

    // 1. Present a pending frame.
    if (this.framePending && now >= this.frameDue) {
      const rects = this.pendingDamage.rects;
      let flush;
      if (this.interacting) {
        flush = { rects, tone: "mono", consumesFrame: true };
        this.monoRegion.addAll(rects);
        this.idleStreak = 0;
      } else {
        // Back off while a page keeps repainting on its own.
        const streaming =
          now - this.lastFlush <= 2 * this.currentIdleInterval();
        this.idleStreak = streaming ? this.idleStreak + 1 : 0;
        flush = fullIsDue
          ? this.fullFlush(now, true)
          : this.accountGray({ rects, tone: "gray", consumesFrame: true });
      }
      this.pendingDamage.clear();
      this.framePending = false;
      this.frameDue = -1;
      this.lastFlush = now;
      return flush;
    }

    if (this.interacting) return null;

    // 2. Full refresh.
    if (fullIsDue) return this.fullFlush(now, false);

    // 3. Restore greys over everything drawn in mono during the last gesture.
    if (
      !this.monoRegion.empty &&
      this.settleAt >= 0 &&
      now >= this.settleAt
    ) {
      const flush = { rects: this.monoRegion.rects, tone: "gray", settle: true };
      this.monoRegion.clear();
      this.settleAt = -1;
      this.lastFlush = now;
      return this.accountGray(flush);
    }
    return null;
  }
}

/** BT.601 in integers, as in blit.cpp. */
const luminance = (r, g, b) => (r * 77 + g * 150 + b * 29) >> 8;

/* ------------------------------------------------------------------ */
/* A pretend panel                                                     */
/* ------------------------------------------------------------------ */

// Half the tablet's 1404 x 1872 in each direction
const W = 702;
const H = 936;

const INK = [36, 36, 35];
const PAPER = [226, 227, 222];

// Panel brightness (0-255) to screen colour, packed for a Uint32 pixel view
const COLORS = Uint32Array.from({ length: 256 }, (_, i) => {
  const [r, g, b] = INK.map((ink, c) =>
    Math.round(ink + ((PAPER[c] - ink) * i) / 255),
  );
  return (255 << 24) | (b << 16) | (g << 8) | r;
});

// How long each update takes, and how much of the old image it leaves behind
const WAVEFORMS = {
  mono: { duration: 120, steps: 2, ghost: 0.15 },
  gray: { duration: 440, steps: 4, ghost: 0.06 },
  full: { duration: 600, steps: 4, ghost: 0 },
};

/** What the ink shows partway (0-1) through an update. */
const midway = (kind, progress, from, target, final) => {
  if (kind === "mono") return (from + final) / 2;
  if (kind === "full")
    return progress < 0.5 ? 12 : progress < 0.75 ? 246 : (target + 246) / 2;
  if (Math.abs(from - final) < 12) return from;
  if (progress < 0.5) return from * 0.45 + (255 - target) * 0.55;
  if (progress < 0.75) return 128;
  return target * 0.75 + from * 0.25;
};

class Panel {
  constructor(canvas) {
    canvas.width = W;
    canvas.height = H;
    this.context = canvas.getContext("2d");
    this.image = this.context.createImageData(W, H);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.shown = new Float32Array(W * H).fill(255); // what the ink shows
    this.frame = new Uint8Array(W * H).fill(255); // what the browser drew
    this.updates = [];
    this.paint(rect(0, 0, W, H));
  }

  paint({ x, y, w, h }) {
    for (let row = y; row < y + h; row++) {
      for (let i = row * W + x, end = i + w; i < end; i++)
        this.pixels[i] = COLORS[(this.shown[i] + 0.5) | 0];
    }
    this.context.putImageData(this.image, 0, 0, x, y, w, h);
  }

  /** Push one rect of the frame to the ink. */
  update(area, kind) {
    const x = Math.max(0, Math.floor(area.x));
    const y = Math.max(0, Math.floor(area.y));
    const w = Math.min(W, Math.ceil(area.x + area.w)) - x;
    const h = Math.min(H, Math.ceil(area.y + area.h)) - y;
    if (w <= 0 || h <= 0) return;
    const box = rect(x, y, w, h);

    // One region, one update at a time: finish whatever was in the way
    for (const other of this.updates.filter((u) => near(u.box, box, 0)))
      this.finish(other);

    const from = new Uint8Array(w * h);
    const target = new Uint8Array(w * h);
    for (let row = 0, i = 0; row < h; row++) {
      for (let p = (y + row) * W + x, end = p + w; p < end; p++, i++) {
        const level = this.frame[p];
        from[i] = this.shown[p];
        // 1 bit, or the panel's 16 greys
        target[i] =
          kind === "mono" ? (level & 0x80 ? 255 : 0) : (level >> 4) * 17;
      }
    }
    const update = { box, kind, from, target, start: performance.now(), step: 0 };
    if (reduceMotion()) return this.finish(update);
    this.updates.push(update);
    this.tick();
  }

  draw({ box, kind, from, target }, progress) {
    const { ghost } = WAVEFORMS[kind];
    for (let row = 0, i = 0; row < box.h; row++) {
      let p = (box.y + row) * W + box.x;
      for (const end = p + box.w; p < end; p++, i++) {
        const final = target[i] + (from[i] - target[i]) * ghost;
        this.shown[p] =
          progress >= 1
            ? final
            : midway(kind, progress, from[i], target[i], final);
      }
    }
    this.paint(box);
  }

  finish(update) {
    this.draw(update, 1);
    this.updates = this.updates.filter((u) => u !== update);
  }

  tick() {
    clearTimeout(this.timer);
    const now = performance.now();
    for (const update of [...this.updates]) {
      const { duration, steps } = WAVEFORMS[update.kind];
      const step = Math.min(
        steps,
        Math.floor(((now - update.start) / duration) * steps) + 1,
      );
      if (now - update.start >= duration) this.finish(update);
      else if (step !== update.step && step < steps) {
        update.step = step;
        this.draw(update, step / steps);
      }
    }
    if (this.updates.length) this.timer = setTimeout(() => this.tick(), 20);
  }

  /** Send a scheduler flush to the ink. */
  flush({ rects, tone, full }) {
    for (const r of rects) this.update(r, full ? "full" : tone);
  }
}

/* ------------------------------------------------------------------ */
/* Drawing the pretend web pages                                       */
/* ------------------------------------------------------------------ */

const SANS = '"Atkinson Next", system-ui, sans-serif';
const MONO = '"Atkinson Mono", ui-monospace, monospace';

const fontsReady = Promise.all([
  document.fonts.load(`600 32px ${SANS}`),
  document.fonts.load(`400 32px ${SANS}`),
  document.fonts.load(`400 32px ${MONO}`),
]).catch(() => {});

class Sheet {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.c = this.canvas.getContext("2d", { willReadFrequently: true });
    this.fill(0, 0, width, height, "#fff");
  }

  fill(x, y, w, h, color) {
    this.c.fillStyle = color;
    this.c.fillRect(x, y, w, h);
  }

  /** Wrapped text; returns the y just below it. */
  text(value, x, y, options = {}) {
    const {
      size = 32,
      weight = 400,
      family = SANS,
      color = "#111",
      align = "left",
      width = align === "center" ? this.width - 40 : this.width - x - 40,
      leading = 1.4,
    } = options;
    const { c } = this;
    c.font = `${weight} ${size}px ${family}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "top";
    let line = "";
    for (const word of value.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > width) {
        c.fillText(line, x, y);
        y += size * leading;
        line = word;
      } else line = next;
    }
    c.fillText(line, x, y);
    return y + size * leading;
  }

  /** The brightness of every pixel in a rect. */
  levels(x = 0, y = 0, w = this.width, h = this.height) {
    const { data } = this.c.getImageData(x, y, w, h);
    const out = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < out.length; i++, p += 4)
      out[i] = luminance(data[p], data[p + 1], data[p + 2]);
    return out;
  }
}

/** Copy part of a sheet into the panel's frame. */
const copyToFrame = (panel, sheet, r, dy = 0) => {
  const levels = sheet.levels(r.x, r.y, r.w, r.h);
  for (let row = 0; row < r.h; row++)
    panel.frame.set(
      levels.subarray(row * r.w, (row + 1) * r.w),
      (r.y + dy + row) * W + r.x,
    );
};

const TOOLBAR = 62;

/** rmbrowser's own toolbar. */
const drawToolbar = (sheet, url) => {
  const { c } = sheet;
  const mid = TOOLBAR / 2;
  c.save();
  c.lineWidth = 3;
  c.lineCap = "round";
  c.lineJoin = "round";
  const stroke = (color, points) => {
    c.strokeStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  stroke("#000", [[36, mid - 10], [26, mid], [36, mid + 10]]);
  stroke("#aaa", [[84, mid - 10], [94, mid], [84, mid + 10]]);
  c.strokeStyle = "#000";
  c.beginPath();
  c.arc(148, mid, 10, -0.3, Math.PI * 1.6);
  c.stroke();
  stroke("#000", [[159, mid - 13], [158, mid - 4], [149, mid - 5]]);
  c.beginPath();
  c.roundRect(186, 8, 396, TOOLBAR - 18, 22);
  c.stroke();
  c.fillStyle = "#000";
  c.beginPath();
  [[610, 18], [628, 18], [628, 43], [619, 35], [610, 43]].forEach(([x, y]) =>
    c.lineTo(x, y),
  );
  c.fill();
  for (const dy of [-8, 0, 8]) stroke("#000", [[656, mid + dy], [678, mid + dy]]);
  c.restore();
  sheet.text(url, 208, 17, { size: 22 });
  sheet.fill(0, TOOLBAR - 2, W, 2, "#000");
};

const drawGhost = (c, x, y, s) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "#111";
  c.beginPath();
  c.moveTo(-90, 110);
  c.lineTo(-90, -20);
  c.arc(0, -20, 90, Math.PI, 0);
  c.lineTo(90, 110);
  for (let x = 60; x >= -60; x -= 60) c.quadraticCurveTo(x, 160, x - 30, 110);
  c.fill();
  c.fillStyle = "#fff";
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(side * 32, -28, 15, 22, 0, 0, 7);
    c.fill();
  }
  c.beginPath();
  c.ellipse(0, 22, 13, 17, 0, 0, 7);
  c.fill();
  c.restore();
};

/** A moonlit landscape: smooth greys, the thing 1-bit is worst at. */
const drawMoonscape = (sheet, x, y, w, h) => {
  const { c } = sheet;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#1c1c1c");
  sky.addColorStop(1, "#d8d8d8");
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  const moon = c.createRadialGradient(
    x + w * 0.68, y + h * 0.3, h * 0.03,
    x + w * 0.72, y + h * 0.32, h * 0.17,
  );
  moon.addColorStop(0, "#fff");
  moon.addColorStop(1, "#b0b0b0");
  c.fillStyle = moon;
  c.beginPath();
  c.arc(x + w * 0.7, y + h * 0.32, h * 0.15, 0, 7);
  c.fill();
  [["#8d8d8d", 0.62, 0.09, 1.2], ["#5e5e5e", 0.74, 0.07, 3.1], ["#242424", 0.87, 0.05, 5]].forEach(
    ([color, base, height, phase]) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y + h);
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const bump = Math.sin(t * 7 + phase) + Math.sin(t * 17 + phase) * 0.35;
        c.lineTo(x + t * w, y + h * (base - bump * height));
      }
      c.lineTo(x + w, y + h);
      c.fill();
    },
  );
  c.restore();
};

const drawGreys = (sheet, x, y, w, h) => {
  const step = w / 16;
  for (let i = 0; i < 16; i++) {
    const v = i * 17;
    sheet.fill(x + i * step, y, Math.ceil(step), h, `rgb(${v},${v},${v})`);
  }
  sheet.c.strokeStyle = "#111";
  sheet.c.lineWidth = 2;
  sheet.c.strokeRect(x, y, w, h);
};

/* ------------------------------------------------------------------ */
/* Shared base: a tablet beside a column of controls                   */
/* ------------------------------------------------------------------ */

const STYLE = `
:host {
  --ink: var(--bone, #1b1b1a);
  --paper: var(--ground, #e3e4e0);
  --quiet: var(--muted, #555652);
  container-type: inline-size;
  color: var(--text, #2e2e2c);
  font: 16px/1.45 var(--sans, system-ui, sans-serif);
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }

.layout {
  display: grid;
  grid-template-columns: minmax(0, 372px) minmax(180px, 1fr);
  gap: 28px;
  align-items: center;
}

@container (max-width: 540px) {
  .layout { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .tablet { width: 100%; max-width: 340px; margin: 0 auto; }
}

.tablet {
  position: relative;
  padding: 18px 16px 38px;
  border: 1px solid #8f908b;
  border-left: 18px solid #84857f;
  background: #f1f1ee;
}

.glass {
  position: relative;
  outline: 1px solid #a9aaa5;
}

canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: ${W} / ${H};
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

canvas:focus-visible, button:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}

.side { display: grid; gap: 16px; min-width: 0; }
.side p { margin: 0; }
.quiet { color: var(--quiet); font-size: 15px; }

.buttons { display: grid; gap: 8px; }

/* Like the browser's own shell: flat, bordered, nothing that animates */
button {
  min-height: 44px;
  padding: 6px 14px;
  border: 2px solid var(--ink);
  background: var(--paper);
  color: var(--ink);
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  text-align: left;
  touch-action: manipulation;
}

button small { display: block; font-weight: 400; font-size: 14.5px; }
button:active, button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }

.mono {
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
}

dl { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; margin: 0; }
dt { color: var(--quiet); }
dd { margin: 0; color: var(--ink); font-weight: 600; text-align: right; }
`;

class EinkDemo extends HTMLElement {
  static css = "";
  static side = "";
  static label = "";

  connectedCallback() {
    if (this.shadowRoot) return;
    const { css, side, label } = this.constructor;
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>${STYLE}${css}</style>
      <div class="layout">
        <div class="tablet"><div class="glass"><canvas role="img"></canvas></div></div>
        <div class="side">${side}</div>
      </div>`;
    this.canvas = this.$("canvas");
    this.canvas.setAttribute("aria-label", label);
    this.panel = new Panel(this.canvas);
    fontsReady.then(() => this.isConnected && this.setup());
  }

  $(selector) {
    return this.shadowRoot.querySelector(selector);
  }

  $$(selector) {
    return [...this.shadowRoot.querySelectorAll(selector)];
  }

  /** A pointer event's position in panel pixels. */
  locate(event) {
    const box = this.canvas.getBoundingClientRect();
    const scale = W / box.width;
    return [(event.clientX - box.left) * scale, (event.clientY - box.top) * scale];
  }

  /** Make a row of buttons act as one choice. */
  choose(attribute, onChange) {
    const buttons = this.$$(`[data-${attribute}]`);
    for (const button of buttons)
      button.addEventListener("click", () => {
        for (const b of buttons) b.setAttribute("aria-pressed", b === button);
        onChange(button.dataset[attribute]);
      });
  }
}

/* ------------------------------------------------------------------ */
/* 01 · Waveforms                                                      */
/* ------------------------------------------------------------------ */

class EinkWaveforms extends EinkDemo {
  static label = "A simulated e-ink tablet cycling through three pages";
  static side = `
    <p>Turn the page with:</p>
    <div class="buttons">
      <button data-kind="mono">Fast<small>1-bit, quick, messy</small></button>
      <button data-kind="gray">Grey<small>16 levels, slower, a little residue</small></button>
      <button data-kind="full">Full refresh<small>The big flash. Spotless.</small></button>
    </div>
    <p class="quiet" role="status">Start with Fast. Then look closely.</p>`;

  setup() {
    this.page = 0;
    this.sheets = [this.boo(), this.empty(), this.moon()];
    this.show("full");
    const notes = [
      { mono: "Boo, but quickly.", gray: "Boo.", full: "Boo, in high definition." },
      {
        mono: "The page is blank. The ghost disagrees.",
        gray: "Mostly gone. Squint.",
        full: "Properly exorcised.",
      },
      {
        mono: "Moonlight, in two colors.",
        gray: "All 16 greys, reporting for duty.",
        full: "All 16 greys and nobody haunting them.",
      },
    ];
    for (const button of this.$$("[data-kind]"))
      button.addEventListener("click", () => {
        this.page = (this.page + 1) % this.sheets.length;
        this.show(button.dataset.kind);
        this.$("[role=status]").textContent =
          notes[this.page][button.dataset.kind];
      });
  }

  show(kind) {
    this.panel.frame.set(this.sheets[this.page]);
    this.panel.update(rect(0, 0, W, H), kind);
  }

  boo() {
    const sheet = new Sheet(W, H);
    drawGhost(sheet.c, W / 2, 390, 2.3);
    sheet.text("BOO.", W / 2, 720, { size: 96, weight: 600, align: "center" });
    return sheet.levels();
  }

  empty() {
    const sheet = new Sheet(W, H);
    sheet.text("This page intentionally left blank.", W / 2, 440, {
      size: 32,
      align: "center",
      width: 640,
    });
    return sheet.levels();
  }

  moon() {
    const sheet = new Sheet(W, H);
    drawMoonscape(sheet, 40, 40, W - 80, 640);
    sheet.text("Every color you get:", 40, 720, { size: 28 });
    drawGreys(sheet, 40, 776, W - 80, 100);
    return sheet.levels();
  }
}
customElements.define("eink-waveforms", EinkWaveforms);

/* ------------------------------------------------------------------ */
/* 02 · Scrolling                                                      */
/* ------------------------------------------------------------------ */

const STORIES = [
  [
    "Local man ports browser, continues to read same three websites",
    "“It has infinite potential,” he said, opening Hacker News again.",
  ],
  [
    "Study: 60 frames per second “a bit much”",
    "Researchers propose two, provided they are good ones.",
  ],
  [
    "Weather",
    "Grey, clearing to a lighter grey by evening. Chance of flashing after six screens.",
  ],
  [
    "Classifieds",
    "FOR SALE: graphics card. Never used. Tablet has nowhere to put it.",
  ],
  [
    "Opinion: the loading bar has four positions and that is plenty",
    "A quarter, a half, three quarters, done. What else did you need to know?",
  ],
];

const drawNewspaper = () => {
  const sheet = new Sheet(W, 3300);
  const { c } = sheet;
  let y = sheet.text("The Daily Refresh", W / 2, 36, {
    size: 68,
    weight: 600,
    align: "center",
    width: W,
  });
  y = sheet.text("All the news that fits in 16 greys", W / 2, y - 4, {
    size: 26,
    align: "center",
    color: "#666",
    width: W,
  });
  sheet.fill(40, y + 12, W - 80, 4, "#111");
  y += 48;
  STORIES.forEach(([title, body], i) => {
    y = sheet.text(title, 40, y, { size: 42, weight: 600, leading: 1.22 }) + 10;
    // Lighter than the 50% threshold, so it vanishes in 1-bit
    y = sheet.text(`By a staff writer · ${i + 2} min read`, 40, y, {
      size: 25,
      color: "#949494",
      family: MONO,
    });
    y = sheet.text(body, 40, y + 12, { size: 33 }) + 22;
    if (i === 0) {
      drawMoonscape(sheet, 40, y, W - 80, 380);
      y = sheet.text("Fig. 1: the office GPU (artist’s impression)", 40, y + 394, {
        size: 24,
        color: "#666",
      }) + 14;
    }
    if (i === 2) {
      drawGreys(sheet, 40, y, W - 80, 80);
      y += 112;
    }
    sheet.fill(40, y, W - 80, 2, "#999");
    y += 40;
  });
  drawGhost(c, W / 2, y + 150, 1.1);
  y = sheet.text("You reached the bottom. So did he.", W / 2, y + 310, {
    size: 28,
    align: "center",
    width: W,
  });
  return { levels: sheet.levels(), height: Math.ceil(y + 40) };
};

class EinkScroll extends EinkDemo {
  static label =
    "A simulated tablet showing a joke newspaper. Drag it, or use the arrow and page keys, to scroll.";
  static css = `
    canvas { touch-action: none; cursor: grab; }
    canvas:active { cursor: grabbing; }
    .log { height: 176px; margin: 0; padding: 8px 10px; overflow: hidden; list-style: none;
      border: 1px solid var(--ink); background: var(--paper); white-space: nowrap; }
    .log li { display: flex; justify-content: space-between; gap: 8px; }
    .log li:not(:first-child) { color: var(--quiet); }
    .budget { display: grid; grid-template-columns: repeat(6, 1fr); gap: 3px; margin-top: 6px; }
    .budget i { height: 12px; border: 1px solid var(--ink);
      background: linear-gradient(90deg, var(--ink) var(--fill, 0%), transparent var(--fill, 0%)); }
  `;
  static side = `
    <div class="buttons" role="group" aria-label="Refresh strategy">
      <button data-mode="smart" aria-pressed="true">With the scheduler<small>What the browser does</small></button>
      <button data-mode="naive" aria-pressed="false">Without it<small>Every frame in full grey</small></button>
    </div>
    <ol class="log mono" aria-label="Recent panel updates"><li>Drag the page.</li></ol>
    <div>
      <p class="quiet">Ghosting budget, in screens</p>
      <div class="budget" aria-hidden="true">${"<i></i>".repeat(6)}</div>
    </div>`;

  setup() {
    this.viewport = rect(0, TOOLBAR, W, H - TOOLBAR);
    this.news = drawNewspaper();
    this.maxScroll = this.news.height - this.viewport.h;
    this.scroll = 0;
    this.mode = "smart";
    this.entries = [];

    const top = new Sheet(W, TOOLBAR);
    drawToolbar(top, "dailyrefresh.example");
    copyToFrame(this.panel, top, rect(0, 0, W, TOOLBAR));
    this.renderPage();
    this.panel.update(rect(0, 0, W, H), "full");
    this.restart();

    this.choose("mode", (mode) => {
      this.mode = mode;
      this.restart();
    });
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("role", "application");
    this.canvas.addEventListener("pointerdown", (e) => this.press(e));
    this.canvas.addEventListener("pointermove", (e) => this.move(e));
    for (const type of ["pointerup", "pointercancel"])
      this.canvas.addEventListener(type, (e) => this.release(e));
    this.canvas.addEventListener("keydown", (e) => this.key(e));
  }

  disconnectedCallback() {
    clearTimeout(this.timer);
    clearTimeout(this.busy);
  }

  restart() {
    clearTimeout(this.timer);
    clearTimeout(this.busy);
    this.scheduler = new RefreshScheduler(this.viewport);
    this.waiting = false; // a frame is out, WebKit hasn't been told it was shown
    this.panelBusy = false;
    this.lastFlushAt = 0;
    this.showBudget();
  }

  /** WebKit draws the page at the current scroll position. */
  renderPage() {
    this.rendered = Math.round(this.scroll);
    const from = this.rendered * W;
    this.panel.frame.set(
      this.news.levels.subarray(from, from + this.viewport.h * W),
      TOOLBAR * W,
    );
  }

  scrollBy(dy) {
    this.scroll = Math.max(0, Math.min(this.maxScroll, this.scroll + dy));
    this.requestFrame();
  }

  requestFrame() {
    if (this.waiting || Math.round(this.scroll) === this.rendered) return;
    if (this.mode === "naive") return this.naiveFrame();
    this.waiting = true;
    this.renderPage();
    this.scheduler.frameReady([this.viewport], performance.now());
    this.process();
  }

  /** No scheduler: a proper grey update per frame, one after another. */
  naiveFrame() {
    if (this.panelBusy) return;
    this.panelBusy = true;
    this.renderPage();
    const flush = { rects: [this.viewport], tone: "gray" };
    this.panel.flush(flush);
    this.log(flush);
    this.busy = setTimeout(() => {
      this.panelBusy = false;
      this.requestFrame();
    }, WAVEFORMS.gray.duration + 10);
  }

  process() {
    clearTimeout(this.timer);
    let flush;
    while ((flush = this.scheduler.poll(performance.now()))) {
      this.panel.flush(flush);
      this.log(flush);
      if (flush.consumesFrame) this.waiting = false;
    }
    this.showBudget();
    if (!this.waiting && Math.round(this.scroll) !== this.rendered)
      return this.requestFrame();
    const deadline = this.scheduler.nextDeadline();
    if (deadline >= 0)
      this.timer = setTimeout(
        () => this.process(),
        Math.max(0, deadline - performance.now()) + 1,
      );
  }

  press(event) {
    if (this.pointer !== undefined || event.button) return;
    this.pointer = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
    [this.startX, this.startY] = this.locate(event);
    this.lastY = this.startY;
    this.dragging = false;
  }

  move(event) {
    if (event.pointerId !== this.pointer) return;
    const [x, y] = this.locate(event);
    if (!this.dragging) {
      // 24 px of slop on the tablet, so 12 at half size
      if (Math.hypot(x - this.startX, y - this.startY) < 12) return;
      this.dragging = true;
      this.scheduler.interactionBegin(performance.now());
    }
    this.scrollBy(this.lastY - y);
    this.lastY = y;
  }

  release(event) {
    if (event.pointerId !== this.pointer) return;
    this.pointer = undefined;
    if (!this.dragging) return;
    this.dragging = false;
    this.scheduler.interactionEnd(performance.now());
    if (this.mode === "smart") this.process();
  }

  key(event) {
    const page = Math.round(this.viewport.h * 0.9);
    const step = {
      ArrowDown: 80,
      ArrowUp: -80,
      PageDown: page,
      PageUp: -page,
      " ": event.shiftKey ? -page : page,
      Home: -Infinity,
      End: Infinity,
    }[event.key];
    if (!step) return;
    event.preventDefault();
    this.scrollBy(step);
  }

  log({ tone, full, settle }) {
    const now = performance.now();
    const since = this.lastFlushAt ? now - this.lastFlushAt : 0;
    this.lastFlushAt = now;
    const what = full
      ? "full refresh"
      : settle
        ? "settle to grey"
        : tone === "mono"
          ? "mono, fast"
          : "grey";
    this.entries.unshift([
      what,
      !since ? "" : since > 5000 ? "a while" : `+${Math.round(since)} ms`,
    ]);
    this.entries.length = Math.min(this.entries.length, 8);
    this.$(".log").replaceChildren(
      ...this.entries.map((parts) => {
        const item = document.createElement("li");
        for (const part of parts) {
          const span = document.createElement("span");
          span.textContent = part;
          item.append(span);
        }
        return item;
      }),
    );
  }

  showBudget() {
    this.$$(".budget i").forEach((cell, i) => {
      const fill = Math.max(0, Math.min(1, this.scheduler.grayScreens - i));
      cell.style.setProperty("--fill", `${Math.round(fill * 100)}%`);
    });
  }
}
customElements.define("eink-scroll", EinkScroll);

/* ------------------------------------------------------------------ */
/* 03 · Damage                                                         */
/* ------------------------------------------------------------------ */

class EinkDamage extends EinkDemo {
  static label = "A simulated tablet to tap on. Each tap makes a mess with a dirty rectangle around it.";
  static css = `
    canvas { cursor: crosshair; touch-action: manipulation; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .raw { fill: none; stroke: #6b6c67; stroke-width: 2; stroke-dasharray: 7 6; }
    .merged { fill: rgb(27 27 26 / 0.1); stroke: #1b1b1a; stroke-width: 5; }
  `;
  static side = `
    <p class="quiet" role="status">Tap the screen a few times. Put two close together.</p>
    <div class="buttons">
      <button data-do="one">Make a mess<small>One dirty rectangle, somewhere</small></button>
      <button data-do="nine">Make nine messes<small>One more than the limit</small></button>
      <button data-do="send">Send to the panel</button>
    </div>
    <dl class="mono">
      <dt>Damaged by the page</dt><dd data-stat="raw">0</dd>
      <dt>Sent to the panel</dt><dd data-stat="merged">0</dd>
      <dt>Screen refreshed</dt><dd data-stat="share">0%</dd>
    </dl>`;

  setup() {
    this.sheet = new Sheet(W, H);
    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    this.$(".glass").append(this.svg);
    this.blank();
    copyToFrame(this.panel, this.sheet, rect(0, 0, W, H));
    this.panel.update(rect(0, 0, W, H), "full");
    this.clear();

    this.canvas.addEventListener("click", (e) => {
      this.splat(...this.locate(e));
      this.report();
    });
    const actions = {
      one: () => {
        this.splat(80 + Math.random() * (W - 160), 80 + Math.random() * (H - 160));
        this.report();
      },
      nine: () => {
        // Start over from what the panel shows, so nine really is nine
        this.sheet.c.putImageData(this.sent, 0, 0);
        this.clear();
        let collapsed = false;
        for (let i = 0; i < 9; i++)
          collapsed = this.splat(
            117 + (i % 3) * 234 + (Math.random() - 0.5) * 60,
            156 + Math.floor(i / 3) * 312 + (Math.random() - 0.5) * 100,
          );
        this.report(collapsed);
      },
      send: () => this.send(),
    };
    for (const button of this.$$("[data-do]"))
      button.addEventListener("click", actions[button.dataset.do]);
  }

  blank() {
    this.sheet.fill(0, 0, W, H, "#fff");
    for (let y = 60; y < H; y += 48) this.sheet.fill(30, y, W - 60, 1, "#ccc");
  }

  clear() {
    this.raw = [];
    this.region = new Region(8); // the tablet's 16 px, at half size
    this.sent = this.sheet.c.getImageData(0, 0, W, H);
    this.svg.replaceChildren();
  }

  /** Draw something on the page and mark where. True if the region gave up. */
  splat(x, y) {
    const { c } = this.sheet;
    const size = 38 + Math.random() * 18;
    c.fillStyle = c.strokeStyle = ["#111", "#444", "#777"][this.raw.length % 3];
    c.beginPath();
    if (this.raw.length % 2) {
      c.lineWidth = 9;
      c.arc(x, y, size - 6, 0, 7);
      c.stroke();
    } else {
      const points = 22;
      for (let i = 0; i < points; i++) {
        const r = size * (i % 2 ? 0.55 : 0.75 + Math.random() * 0.25);
        const a = (i / points) * Math.PI * 2;
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.fill();
    }
    const left = Math.max(0, Math.floor(x - size));
    const top = Math.max(0, Math.floor(y - size));
    const box = rect(
      left,
      top,
      Math.min(W, Math.ceil(x + size)) - left,
      Math.min(H, Math.ceil(y + size)) - top,
    );
    this.raw.push(box);
    return this.region.add(box);
  }

  report(collapsed = false) {
    const outline = (className) => (r) => {
      const shape = document.createElementNS(this.svg.namespaceURI, "rect");
      const attributes = { x: r.x, y: r.y, width: r.w, height: r.h, class: className };
      for (const [name, value] of Object.entries(attributes))
        shape.setAttribute(name, value);
      return shape;
    };
    this.svg.replaceChildren(
      ...this.region.rects.map(outline("merged")),
      ...this.raw.map(outline("raw")),
    );
    const { rects } = this.region;
    const total = rects.reduce((sum, r) => sum + area(r), 0);
    const count = (n) => `${n} rect${n === 1 ? "" : "s"}`;
    this.$("[data-stat=raw]").textContent = count(this.raw.length);
    this.$("[data-stat=merged]").textContent = count(rects.length);
    this.$("[data-stat=share]").textContent =
      `${Math.min(100, Math.round((total / (W * H)) * 100))}%`;
    this.$("[role=status]").textContent = collapsed
      ? "Nine is too many. Everything becomes one big box."
      : rects.length < this.raw.length
        ? "Close neighbors share a box. One update, not two."
        : "Dashed: what the page touched. Solid: what gets sent.";
  }

  send() {
    if (!this.raw.length) {
      this.$("[role=status]").textContent = "Nothing is dirty. Nothing to do. Bliss.";
      return;
    }
    for (const box of this.region.rects) {
      copyToFrame(this.panel, this.sheet, box);
      this.panel.update(box, "gray");
    }
    this.clear();
    this.$("[role=status]").textContent = "Only the boxes blinked. The rest never knew.";
  }
}
customElements.define("eink-damage", EinkDamage);

/* ------------------------------------------------------------------ */
/* 04 · A page that won't sit still                                    */
/* ------------------------------------------------------------------ */

const HISTORY = 12_000; // ms of refreshes on the strip

class EinkRestless extends EinkDemo {
  static label = "A simulated tablet showing a 1990s home page with a marquee, a spinning star and a visitor counter";
  static css = `
    .strip { position: relative; height: 32px; margin-top: 6px; overflow: hidden;
      border: 1px solid var(--ink); background: var(--paper); }
    .strip i { position: absolute; top: 4px; bottom: 4px; width: 3px; background: var(--ink); }
  `;
  static side = `
    <button data-do="visit">Visit the site</button>
    <div class="buttons" role="group" aria-label="Animation handling">
      <button data-mode="none" aria-pressed="false">No limits<small>Refresh as fast as the ink allows</small></button>
      <button data-mode="backoff" aria-pressed="true">Back off<small>150 ms, doubling up to 1.2 s</small></button>
      <button data-mode="stop" aria-pressed="false">Stop animations<small>The browser’s default</small></button>
    </div>
    <div>
      <p class="quiet">Refreshes, last 12 seconds</p>
      <div class="strip" aria-hidden="true"></div>
    </div>
    <dl class="mono">
      <dt>Refreshes this visit</dt><dd data-stat="count">0</dd>
      <dt>Gap before the last one</dt><dd data-stat="gap">–</dd>
    </dl>`;

  setup() {
    this.viewport = rect(0, TOOLBAR, W, H - TOOLBAR);
    this.animated = [rect(30, 250, 642, 76), rect(276, 372, 150, 150), rect(186, 640, 330, 84)];
    this.mode = "backoff";
    this.visiting = false;
    this.sheet = new Sheet(W, H);
    this.idlePage();
    this.panel.update(rect(0, 0, W, H), "full");

    this.$("[data-do=visit]").addEventListener("click", () =>
      this.visiting ? this.leave() : this.visit(),
    );
    this.choose("mode", (mode) => {
      this.mode = mode;
      if (this.visiting) this.visit();
    });
    // The browser stops rendering a page nobody can see. So does this one.
    this.observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && this.visiting) this.leave();
    });
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.stopTimers();
    this.observer?.disconnect();
  }

  stopTimers() {
    clearTimeout(this.timer);
    clearInterval(this.stripTimer);
  }

  idlePage() {
    this.sheet.fill(0, 0, W, H, "#fff");
    drawToolbar(this.sheet, "Search or enter address");
    this.sheet.text("A quiet, empty page.", W / 2, 420, { align: "center", size: 34 });
    this.sheet.text("Enjoy it while it lasts.", W / 2, 472, {
      align: "center",
      size: 28,
      color: "#666",
    });
    copyToFrame(this.panel, this.sheet, rect(0, 0, W, H));
  }

  leave() {
    this.stopTimers();
    this.visiting = false;
    this.$("[data-do=visit]").textContent = "Visit the site";
    this.idlePage();
    this.panel.update(rect(0, 0, W, H), "full");
  }

  visit() {
    this.stopTimers();
    this.visiting = true;
    this.$("[data-do=visit]").textContent = "Leave";
    this.flushes = [];
    this.count = 0;
    this.$("[data-stat=gap]").textContent = "–";
    this.started = performance.now();
    this.scheduler = new RefreshScheduler(this.viewport);
    if (this.mode === "none") {
      // Pretend nobody wrote a scheduler: every frame goes out right away
      Object.assign(this.scheduler, {
        idleInterval: WAVEFORMS.gray.duration,
        idleMaxInterval: WAVEFORMS.gray.duration,
        fullRefreshScreens: Infinity,
      });
    }

    this.sheet.fill(0, 0, W, H, "#fff");
    drawToolbar(this.sheet, "myhomepage.example");
    this.drawSite();
    this.drawAnimated(0);
    copyToFrame(this.panel, this.sheet, rect(0, 0, W, H));
    this.panel.update(rect(0, 0, W, TOOLBAR), "gray");
    this.scheduler.requestFullRefresh(performance.now());
    this.process();
    this.stripTimer = setInterval(() => this.drawStrip(), 200);
  }

  drawSite() {
    const { sheet } = this;
    const center = { align: "center", width: 640 };
    sheet.text("Welcome to my", W / 2, 96, { ...center, size: 40 });
    sheet.text("HOME PAGE", W / 2, 142, { ...center, size: 76, weight: 600 });
    sheet.text("best viewed at 60 frames per second", W / 2, 546, {
      ...center,
      size: 26,
      color: "#555",
    });
    sheet.text("You are visitor number", W / 2, 596, { ...center, size: 28 });
    sheet.text("Sign my guestbook!", W / 2, 768, { ...center, size: 34, weight: 600 });
    sheet.fill(208, 812, 286, 3, "#111");
    sheet.text("Under construction since 1998", W / 2, 846, { ...center, size: 26 });
  }

  /** The parts of the page that never stop moving. */
  drawAnimated(t) {
    const { sheet } = this;
    const { c } = sheet;
    const [marquee, star, counter] = this.animated;

    c.save();
    c.beginPath();
    c.rect(marquee.x, marquee.y, marquee.w, marquee.h);
    c.clip();
    sheet.fill(marquee.x, marquee.y, marquee.w, marquee.h, "#111");
    const message = "★ CONGRATULATIONS ★ THIS TEXT IS MOVING ★ PLEASE LOOK AT IT ";
    c.font = `600 38px ${SANS}`;
    const length = c.measureText(message).width;
    c.fillStyle = "#fff";
    c.textAlign = "left";
    c.textBaseline = "middle";
    for (let i = 0; i < 3; i++)
      c.fillText(message, marquee.x + i * length - ((t * 0.11) % length), marquee.y + 40);
    c.restore();

    sheet.fill(star.x, star.y, star.w, star.h, "#fff");
    c.save();
    c.translate(star.x + 75, star.y + 75);
    c.rotate(t * 0.0021);
    c.fillStyle = "#333";
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 30 : 72;
      c.lineTo(Math.sin((i * Math.PI) / 5) * r, -Math.cos((i * Math.PI) / 5) * r);
    }
    c.fill();
    c.restore();

    sheet.fill(counter.x, counter.y, counter.w, counter.h, "#222");
    sheet.text(String(41207 + Math.floor(t / 130)).padStart(8, "0"), W / 2, counter.y + 16, {
      align: "center",
      size: 52,
      family: MONO,
      color: "#fff",
      leading: 1,
    });
  }

  /** WebKit renders the next frame, but only once the last one was shown. */
  renderFrame() {
    this.drawAnimated(performance.now() - this.started);
    for (const r of this.animated) copyToFrame(this.panel, this.sheet, r);
    this.scheduler.frameReady(this.animated, performance.now());
  }

  process() {
    clearTimeout(this.timer);
    const now = performance.now();
    const flush = this.scheduler.poll(now);
    if (flush) {
      this.panel.flush(flush);
      const last = this.flushes.at(-1);
      if (last) this.$("[data-stat=gap]").textContent = `${Math.round(now - last)} ms`;
      this.flushes.push(now);
      this.count++;
      this.drawStrip();
    }
    if (!this.scheduler.framePending && this.mode !== "stop") this.renderFrame();
    const deadline = this.scheduler.nextDeadline();
    if (deadline >= 0)
      this.timer = setTimeout(
        () => this.process(),
        Math.max(0, deadline - performance.now()) + 1,
      );
  }

  drawStrip() {
    const now = performance.now();
    this.flushes = this.flushes.filter((t) => now - t < HISTORY);
    this.$("[data-stat=count]").textContent = this.count;
    this.$(".strip").replaceChildren(
      ...this.flushes.map((t) => {
        const tick = document.createElement("i");
        tick.style.right = `${((now - t) / HISTORY) * 100}%`;
        return tick;
      }),
    );
  }
}
customElements.define("eink-restless", EinkRestless);

/* ------------------------------------------------------------------ */
/* The post itself                                                     */
/* ------------------------------------------------------------------ */

class EinkRefresh extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>${STYLE} :host { font-size: 17px; } button { padding-inline: 20px; }
        span { margin-left: 12px; color: var(--quiet); }</style>
      <button type="button">Refresh this page</button> <span role="status"></span>`;
    this.shadowRoot.querySelector("button").addEventListener("click", () => this.flash());

    this.ghost = document.createElement("div");
    this.ghost.className = "eink-ghost";
    this.ghost.setAttribute("aria-hidden", "true");
    this.ghost.textContent =
      "The Feedback Loop - A different meaning of “Responsive Design”";
    document.body.append(this.ghost);
  }

  disconnectedCallback() {
    this.ghost?.remove();
  }

  flash() {
    const done = () => {
      this.ghost.remove();
      this.shadowRoot.querySelector("span").textContent = "Much better.";
    };
    if (reduceMotion() || this.flashing) return done();
    this.flashing = true;
    const cover = document.createElement("div");
    cover.className = "eink-flash";
    cover.style.background = "#1b1b1a";
    document.body.append(cover);
    setTimeout(() => {
      done();
      cover.style.background = "#e3e4e0";
    }, 170);
    setTimeout(() => cover.remove(), 340);
    // At most one flash a second, however fast the clicking
    setTimeout(() => (this.flashing = false), 1000);
  }
}
customElements.define("eink-refresh", EinkRefresh);
