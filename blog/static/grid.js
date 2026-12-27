/*
 * A word, run through a cellular automaton, with every generation stacked
 * behind the last one as a layer of cubes.
 *
 * The trick that keeps it cheap: generations are painted front to back with
 * `destination-over`, so growing the sculpture only ever adds paint behind
 * what is already there. Nothing is redrawn.
 */

const GLYPHS = {
  A: "0011100 0111110 1110111 1100011 1100011 1100011 1111111 1111111 1100011 1100011 1100011 1100011",
  B: "1111110 1111111 1100011 1100011 1100011 1111110 1111110 1100011 1100011 1100011 1111111 1111110",
  C: "0111110 1111111 1100011 1100000 1100000 1100000 1100000 1100000 1100000 1100011 1111111 0111110",
  D: "1111100 1111110 1100111 1100011 1100011 1100011 1100011 1100011 1100011 1100111 1111110 1111100",
  E: "1111111 1111111 1100000 1100000 1100000 1111110 1111110 1100000 1100000 1100000 1111111 1111111",
  F: "1111111 1111111 1100000 1100000 1100000 1111110 1111110 1100000 1100000 1100000 1100000 1100000",
  G: "0111110 1111111 1100011 1100000 1100000 1100111 1100111 1100011 1100011 1100011 1111111 0111110",
  H: "1100011 1100011 1100011 1100011 1100011 1111111 1111111 1100011 1100011 1100011 1100011 1100011",
  I: "1111110 1111110 0011000 0011000 0011000 0011000 0011000 0011000 0011000 0011000 1111110 1111110",
  J: "0011111 0011111 0000110 0000110 0000110 0000110 0000110 0000110 1100110 1100110 1111110 0111100",
  K: "1100011 1100111 1101110 1111100 1111000 1110000 1110000 1111000 1111100 1101110 1100111 1100011",
  L: "1100000 1100000 1100000 1100000 1100000 1100000 1100000 1100000 1100000 1100000 1111111 1111111",
  M: "1100011 1110111 1111111 1111111 1101011 1101011 1100011 1100011 1100011 1100011 1100011 1100011",
  N: "1100011 1110011 1110011 1111011 1111011 1101111 1101111 1100111 1100111 1100011 1100011 1100011",
  O: "0111110 1111111 1100011 1100011 1100011 1100011 1100011 1100011 1100011 1100011 1111111 0111110",
  P: "1111110 1111111 1100011 1100011 1100011 1111111 1111110 1100000 1100000 1100000 1100000 1100000",
  Q: "0111110 1111111 1100011 1100011 1100011 1100011 1100011 1100011 1101111 1100110 1111111 0111011",
  R: "1111110 1111111 1100011 1100011 1100011 1111111 1111110 1101100 1101110 1100110 1100111 1100011",
  S: "0111110 1111111 1100011 1100000 1110000 0111110 0011111 0000111 0000011 1100011 1111111 0111110",
  T: "1111110 1111110 0011000 0011000 0011000 0011000 0011000 0011000 0011000 0011000 0011000 0011000",
  U: "1100011 1100011 1100011 1100011 1100011 1100011 1100011 1100011 1100011 1100011 1111111 0111110",
  V: "1100011 1100011 1100011 1100011 1100011 1100011 1110111 0110110 0110110 0111110 0011100 0011100",
  W: "1100011 1100011 1100011 1100011 1100011 1100011 1101011 1101011 1111111 1111111 1110111 1100011",
  X: "1100011 1100011 1110111 0110110 0111110 0011100 0011100 0111110 0110110 1110111 1100011 1100011",
  Y: "1100011 1100011 1100011 1110111 0110110 0111110 0011100 0011100 0011100 0011100 0011100 0011100",
  Z: "1111111 1111111 0000011 0000111 0001110 0001100 0011000 0111000 1110000 1100000 1111111 1111111",
  0: "0111110 1111111 1100011 1100111 1101111 1101011 1101011 1111011 1110011 1100011 1111111 0111110",
  1: "0011000 0111000 1111000 1111000 0011000 0011000 0011000 0011000 0011000 0011000 1111110 1111110",
  2: "0111110 1111111 1100011 0000011 0000111 0001110 0011100 0111000 1110000 1100000 1111111 1111111",
  3: "0111110 1111111 1100011 0000011 0000011 0011110 0011110 0000011 0000011 1100011 1111111 0111110",
  4: "0000110 0001110 0011110 0111110 1110110 1100110 1111111 1111111 0000110 0000110 0000110 0000110",
  5: "1111111 1111111 1100000 1100000 1111110 1111111 0000011 0000011 0000011 1100011 1111111 0111110",
  6: "0011110 0111110 1110000 1100000 1111110 1111111 1100011 1100011 1100011 1100011 1111111 0111110",
  7: "1111111 1111111 0000011 0000111 0000110 0001110 0001100 0011100 0011000 0011000 0011000 0011000",
  8: "0111110 1111111 1100011 1100011 1100011 0111110 0111110 1100011 1100011 1100011 1111111 0111110",
  9: "0111110 1111111 1100011 1100011 1100011 1100011 1111111 0111111 0000011 0000111 0111110 0111100",
};
export const LETTER_W = 7, LETTER_H = 12, ADVANCE = 11;
export const wordWidth = (word) => word.length * ADVANCE - (ADVANCE - LETTER_W);

// face, side, underside
const SETTLED = ["#f4f0e4", "#b9b6b8", "#8b8a9c"];
const BORN = ["#ff5f3d", "#c2412f", "#8f2f35"];
const DYING = ["#7ed6c6", "#4b9c99", "#336f7c"];

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/** "B36/S23" -> two lookup tables, or a message a person can act on. */
export function parseRule(text) {
  const m = text.trim().replace(/\s/g, "").match(/^b([0-8]*)\/?s([0-8]*)$/i);
  if (!m) return { error: "Write it like B3/S23." };
  if (m[1].includes("0")) return { error: "B0 won't work here. Start from B1." };
  if (!m[1]) return { error: "Add a digit after B." };
  const table = (digits) => Uint8Array.from({ length: 9 }, (_, i) => +digits.includes(i));
  const tidy = (digits) => [...new Set(digits)].sort().join("");
  return { born: table(m[1]), stays: table(m[2]), name: `B${tidy(m[1])}/S${tidy(m[2])}` };
}

/** The rule a visitor picks follows them round the site until they leave. */
export function savedRule() {
  let rule;
  try { rule = parseRule(sessionStorage.getItem("rule") ?? ""); } catch { /* storage is off */ }
  return rule?.name ? rule : parseRule("B3/S23");
}
export function saveRule(name) {
  try { sessionStorage.setItem("rule", name); } catch { /* private mode: keep it for this page only */ }
}

export class Sculpture {
  /**
   * layout(width, height, word) returns, in CSS pixels:
   *   cell        edge of one cube
   *   x, y        where the front face starts
   *   dx, dy      shift from one generation to the next
   *   lift        how many layers thick the front face is
   *   left, right, top   walls: cells past them are never born
   *   generations how many to grow
   */
  constructor(host, layout) {
    this.host = host;
    this.layout = layout;
    this.rule = savedRule();
    this.drawn = new Map(); // word -> the cells a visitor has flipped in it
    // The canvas is a fixed drawing, so any real change of size needs a new one.
    let wait;
    new ResizeObserver(() => {
      clearTimeout(wait);
      if (!this.canvas || this.fits()) return;
      wait = setTimeout(() => this.fits() || this.grow(), 200);
    }).observe(host);
    this.run = 0;
  }

  /** Grow *word* from generation 0. Resolves when it is fully grown. */
  grow(word = this.word) {
    this.word = word;
    const run = ++this.run;
    this.start();
    const total = this.L.generations;
    return new Promise((done) => {
      const ms = Math.min(3200, 900 + total * 8);
      const began = performance.now();
      const still = reducedMotion.matches;
      if (still) this.canvas.style.visibility = "hidden";
      let last = began;
      const frame = (now) => {
        if (run !== this.run) return done(false);
        // After a slow frame, spend longer on this one so growth ends on time.
        const budget = Math.min(80, Math.max(still ? 24 : 9, (now - last) * 0.5));
        last = now;
        const p = Math.min(1, Math.max(0, now - began) / ms);
        this.advance(still ? total : Math.ceil(total * p ** 1.5), budget);
        if (this.old && !still) this.old.style.clipPath = `inset(${this.front()}px 0 0 0)`;
        if (this.n < total) return requestAnimationFrame(frame);
        this.canvas.style.visibility = "";
        this.old?.remove();
        this.old = null;
        this.finished?.();
        done(true);
      };
      requestAnimationFrame(frame);
    });
  }

  fits() {
    return Math.abs(this.host.clientWidth - this.size[0]) < 2 && Math.abs(this.host.clientHeight - this.size[1]) < 2;
  }

  edits() {
    if (!this.drawn.has(this.word)) this.drawn.set(this.word, new Set());
    return this.drawn.get(this.word);
  }

  /** How far down the page the growth has reached. */
  front() {
    const { y, dy, lift } = this.L;
    return y + (this.n + lift) * dy;
  }

  start() {
    const width = this.host.clientWidth, height = this.host.clientHeight;
    this.size = [width, height];
    const L = (this.L = this.layout(width, height, this.word));
    const dpr = Math.min(devicePixelRatio || 1, 2, 16000 / height);
    this.dpr = dpr;

    // Keep the last sculpture up until the new one has grown over it.
    this.old?.remove();
    this.old = this.canvas ?? null;
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.setAttribute("aria-hidden", "true");
    this.host.append(this.canvas);
    this.g = this.canvas.getContext("2d");
    this.g.globalCompositeOperation = "destination-over";

    L.cell = Math.max(1, Math.round(L.cell * dpr)) / dpr;
    // Room around the word for the pattern to spread into.
    this.ox = Math.ceil(Math.max(0, L.x - L.left - L.dx * L.generations) / L.cell) + 3;
    this.oy = Math.ceil(Math.max(0, L.y - L.top) / L.cell) + 40;
    this.w = this.ox + Math.ceil((L.right - L.x - L.dx * L.generations) / L.cell) + 4;
    this.h = this.oy + LETTER_H + 130;

    const now = new Uint8Array(this.w * this.h);
    [...(this.word ?? "")].forEach((letter, i) =>
      GLYPHS[letter].split(" ").forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (+bit) now[(this.oy + y) * this.w + this.ox + i * ADVANCE + x] = 1;
        }),
      ),
    );
    for (const key of this.edits()) {
      const [x, y] = key.split(",").map(Number);
      now[(this.oy + y) * this.w + this.ox + x] ^= 1;
    }
    this.before = new Uint8Array(now.length);
    this.now = now;
    this.n = 0;
    this.cells = 0;
  }

  advance(target, budget = 9) {
    const until = performance.now() + budget;
    target = Math.min(target, this.L.generations);
    while (this.n < target && performance.now() < until) this.step();
  }

  step() {
    const { L, w, h, now, before, rule } = this;
    const next = new Uint8Array(now.length);
    const depth = this.n + 1 + L.lift;
    const x0 = Math.max(1, Math.ceil((L.left - L.x - depth * L.dx) / L.cell) + this.ox);
    const x1 = Math.min(w - 2, Math.floor((L.right - L.x - depth * L.dx) / L.cell) + this.ox - 1);
    const y0 = Math.max(1, Math.ceil((L.top - L.y - depth * L.dy) / L.cell) + this.oy);
    // The floor is a wall as well, so nothing is ever cut off mid-cube.
    const floor = this.canvas.height / this.dpr - 2 * L.dy;
    const y1 = Math.min(h - 2, Math.floor((floor - L.y - depth * L.dy) / L.cell) + this.oy - 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        const near = now[i - w - 1] + now[i - w] + now[i - w + 1] + now[i - 1] +
          now[i + 1] + now[i + w - 1] + now[i + w] + now[i + w + 1];
        next[i] = now[i] ? rule.stays[near] : rule.born[near];
      }
    }
    this.paint(now, before, next);
    this.before = now;
    this.now = next;
    this.n++;
  }

  paint(cells, before, next) {
    const { g, L, w, h, n, dpr } = this;
    const c = L.cell * dpr;
    const depth = n ? n + L.lift : 0;
    const thick = n ? 1 : L.lift + 1;
    const X = Math.round((L.x + depth * L.dx) * dpr), Y = Math.round((L.y + depth * L.dy) * dpr);
    const dx = L.dx * dpr * thick, dy = L.dy * dpr * thick + 1;
    const lists = [[SETTLED, []], [BORN, []], [DYING, []]];
    const bottom = this.canvas.height;
    for (let y = 1; y < h - 1; y++) {
      const py = Y + (y - this.oy) * c;
      if (py > bottom) break;
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!cells[i]) continue;
        this.cells++;
        lists[n === 0 ? 0 : !before[i] ? 1 : !next[i] ? 2 : 0][1].push(X + (x - this.ox) * c, py, i);
      }
    }
    if (n === 0) {
      // Hairlines between the cells of the front face, so it reads as cells.
      g.globalCompositeOperation = "source-over";
    }
    for (const [tone, at] of lists) {
      g.fillStyle = tone[0];
      for (let k = 0; k < at.length; k += 3) g.fillRect(at[k], at[k + 1], c, c);
      if (n === 0 && c > 6) {
        g.fillStyle = "rgb(11 18 54 / 0.16)";
        const line = Math.max(1, Math.round(dpr * 0.75));
        for (let k = 0; k < at.length; k += 3) {
          g.fillRect(at[k] + c - line, at[k + 1], line, c);
          g.fillRect(at[k], at[k + 1] + c - line, c - line, line);
        }
      }
    }
    g.globalCompositeOperation = "destination-over";
    for (const [tone, at] of lists) {
      g.fillStyle = tone[1];
      g.beginPath();
      for (let k = 0; k < at.length; k += 3) {
        if (cells[at[k + 2] - 1]) continue;
        const px = at[k], py = at[k + 1];
        g.moveTo(px + 1, py); g.lineTo(px + 1, py + c); g.lineTo(px + dx, py + c + dy); g.lineTo(px + dx, py + dy);
      }
      g.fill();
      g.fillStyle = tone[2];
      g.beginPath();
      for (let k = 0; k < at.length; k += 3) {
        if (cells[at[k + 2] + w]) continue;
        const px = at[k], py = at[k + 1] + c;
        g.moveTo(px, py - 1); g.lineTo(px + c, py - 1); g.lineTo(px + c + dx, py + dy); g.lineTo(px + dx, py + dy);
      }
      g.fill();
    }
  }

  /** The front cell under a point (relative to the host), or null. */
  cellAt(x, y) {
    const { L } = this;
    const cx = Math.floor((x - L.x) / L.cell), cy = Math.floor((y - L.y) / L.cell);
    const inside = cx >= -1 && cy >= -1 && cx <= wordWidth(this.word) && cy <= LETTER_H;
    return inside ? { cx, cy, left: L.x + cx * L.cell, top: L.y + cy * L.cell, size: L.cell } : null;
  }

  flip({ cx, cy }) {
    const key = `${cx},${cy}`;
    const edits = this.edits();
    edits.delete(key) || edits.add(key);
    this.grow();
  }
}

/** Let a visitor flip cells in the front face with a mouse or a finger. */
export function drawable(sculpture) {
  const { host } = sculpture;
  const marker = document.createElement("span");
  marker.className = "cell-marker";
  marker.hidden = true;
  host.append(marker);
  const under = (event) => {
    const box = host.getBoundingClientRect();
    return sculpture.L && sculpture.cellAt(event.clientX - box.left, event.clientY - box.top);
  };
  host.addEventListener("pointermove", (event) => {
    const cell = event.pointerType === "mouse" && under(event);
    marker.hidden = !cell;
    host.classList.toggle("on-name", !!cell);
    if (cell) marker.style.cssText = `left:${cell.left}px;top:${cell.top}px;width:${cell.size}px;height:${cell.size}px`;
  });
  host.addEventListener("pointerleave", () => (marker.hidden = true));
  host.addEventListener("click", (event) => {
    const cell = under(event);
    if (cell) sculpture.flip(cell);
  });
}
