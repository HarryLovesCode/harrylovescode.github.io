/*
 * Feedback widget demos for the "Feedback Loop" post.
 *
 * Each demo is a custom element with its own shadow root holding a small
 * fake app ("Tally") and a feedback widget on top of it. Meant to sit inside
 * a <demo-specimen frame="browser">, but works anywhere: the host contains
 * layout, so the widgets' fixed positioning pins to the demo.
 *
 *   <feedback-basic>    a button and a text box
 *   <feedback-capture>  a polished card with screenshot, crop and element picker
 *   <feedback-studio>   direct manipulation: pins, regions, a floating dock
 *   <feedback-theme>    swatches that restyle a studio through CSS variables
 *   <feedback-flow>     an animated diagram of where a note goes after it is sent
 *   <feedback-route>    a route picker for the flow, for the specimen's header
 *   <feedback-agent>    an agent that answers a note with A2UI in the same panel
 */

const reduceMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* The fake app every demo leaves feedback on                          */
/* ------------------------------------------------------------------ */

const BARS = [38, 52, 44, 61, 48, 70, 58, 66, 74, 63, 82, 90];

const PAGE_HTML = `
<div class="page" part="page">
  <nav class="topbar">
    <span class="brand"><span class="logo"></span>Tally</span>
    <span class="links"><a>Overview</a><a>Invoices</a><a>Customers</a></span>
    <span class="avatar">HG</span>
  </nav>
  <main class="content">
    <header class="heading">
      <div>
        <h1 class="title">Overview</h1>
        <p class="subtitle">December 2026 · all workspaces</p>
      </div>
      <button class="cta" type="button" tabindex="-1">New invoice</button>
    </header>
    <section class="stats">
      <article class="stat"><span class="stat-label">Revenue</span><strong class="stat-value">$48,210</strong><span class="delta up">+12.4%</span></article>
      <article class="stat"><span class="stat-label">Outstanding</span><strong class="stat-value">$6,930</strong><span class="delta">14 invoices</span></article>
      <article class="stat"><span class="stat-label">Overdue</span><strong class="stat-value">$1,215</strong><span class="delta down">3 invoices</span></article>
    </section>
    <section class="panels">
      <figure class="chart">
        <figcaption class="chart-title">Monthly revenue</figcaption>
        <div class="bars">${BARS.map((h) => `<i class="bar" style="height:${h}%"></i>`).join("")}</div>
      </figure>
      <table class="invoices">
        <tbody>
          <tr class="row"><td class="customer">Brightside Co.</td><td class="amount">$1,200</td><td><span class="status paid">Paid</span></td></tr>
          <tr class="row"><td class="customer">Harbor &amp; Pine</td><td class="amount">$860</td><td><span class="status due">Due</span></td></tr>
          <tr class="row"><td class="customer">Okafor Studio</td><td class="amount">$415</td><td><span class="status late">Late</span></td></tr>
          <tr class="row"><td class="customer">Mesa Labs</td><td class="amount">$2,040</td><td><span class="status paid">Paid</span></td></tr>
        </tbody>
      </table>
    </section>
  </main>
</div>`;

const PAGE_CSS = `
:host {
  --p-bg: #ffffff;
  --p-sunk: #f5f6f8;
  --p-line: #e6e8ec;
  --p-ink: #15171a;
  --p-text: #4a505a;
  --p-muted: #8a909a;
  --p-brand: #2f6fed;
  --p-good: #1f9d63;
  --p-warn: #c27c0e;
  --p-bad: #d6453d;

  position: relative;
  display: block;
  height: 100%;
  min-height: 340px;
  overflow: hidden;
  contain: layout paint;
  isolation: isolate;
  color: var(--p-text);
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-tap-highlight-color: transparent;
}

@media (prefers-color-scheme: dark) {
  :host {
    --p-bg: #1a1c20;
    --p-sunk: #22252a;
    --p-line: #30343a;
    --p-ink: #eef0f3;
    --p-text: #b8bec7;
    --p-muted: #7d848f;
    --p-brand: #7aa2ff;
    --p-good: #4cc38a;
    --p-warn: #e2a336;
    --p-bad: #f07a72;
  }
}

:host(:focus) {
  outline: none;
}

* {
  box-sizing: border-box;
}

.page {
  height: 100%;
  overflow: hidden;
  background: var(--p-bg);
}

.topbar {
  display: flex;
  align-items: center;
  gap: 20px;
  height: 44px;
  padding: 0 18px;
  border-bottom: 1px solid var(--p-line);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--p-ink);
  font-weight: 650;
}

.logo {
  width: 16px;
  height: 16px;
  border-radius: 5px;
  background: linear-gradient(135deg, var(--p-brand), #8b5cf6);
}

.links {
  display: flex;
  gap: 16px;
  color: var(--p-muted);
}

.links a:first-child {
  color: var(--p-ink);
}

.avatar {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--p-sunk);
  color: var(--p-text);
  font-size: 10px;
  font-weight: 600;
}

.content {
  padding: 18px;
}

.heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.title {
  margin: 0;
  color: var(--p-ink);
  font-size: 20px;
  font-weight: 650;
  line-height: 1.2;
}

.subtitle {
  margin: 4px 0 0;
  color: var(--p-muted);
  font-size: 12px;
}

.cta {
  flex: none;
  height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: var(--p-brand);
  color: #fff;
  font: inherit;
  font-weight: 600;
  font-size: 12px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 12px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--p-line);
  border-radius: 9px;
}

.stat-label {
  color: var(--p-muted);
  font-size: 11px;
}

.stat-value {
  color: var(--p-ink);
  font-size: 17px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.delta {
  color: var(--p-muted);
  font-size: 11px;
}

.delta.up {
  color: var(--p-good);
}

.delta.down {
  color: var(--p-bad);
}

.panels {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 10px;
}

.chart {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 10px 12px 12px;
  border: 1px solid var(--p-line);
  border-radius: 9px;
}

.chart-title {
  margin-bottom: 8px;
  color: var(--p-ink);
  font-size: 12px;
  font-weight: 600;
}

.bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 96px;
}

.bar {
  flex: 1;
  border-radius: 3px 3px 1px 1px;
  background: color-mix(in oklab, var(--p-brand) 70%, var(--p-bg));
}

.bar:last-child {
  background: var(--p-brand);
}

.invoices {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid var(--p-line);
  border-radius: 9px;
  border-style: hidden;
  box-shadow: 0 0 0 1px var(--p-line);
  font-size: 12px;
}

.invoices td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--p-line);
}

.invoices tr:last-child td {
  border-bottom: 0;
}

.customer {
  color: var(--p-ink);
}

.amount {
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.status {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 550;
}

.status.paid {
  background: color-mix(in oklab, var(--p-good) 14%, transparent);
  color: var(--p-good);
}

.status.due {
  background: color-mix(in oklab, var(--p-warn) 16%, transparent);
  color: var(--p-warn);
}

.status.late {
  background: color-mix(in oklab, var(--p-bad) 14%, transparent);
  color: var(--p-bad);
}

@container demo (max-width: 520px) {
  .links {
    display: none;
  }

  .stats {
    grid-template-columns: 1fr 1fr;
  }

  .stat:nth-child(3) {
    display: none;
  }

  .panels {
    grid-template-columns: 1fr;
  }

  .chart {
    display: none;
  }
}

.page-wrap {
  container: demo / inline-size;
  height: 100%;
}
`;

/* ------------------------------------------------------------------ */
/* Shared base                                                         */
/* ------------------------------------------------------------------ */

class FeedbackDemo extends HTMLElement {
  /** Widget-specific markup and styles, set by each subclass. */
  static widgetHTML = "";
  static widgetCSS = "";

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    if (this.ready) return;
    this.ready = true;
    const { widgetHTML, widgetCSS } = this.constructor;
    this.shadowRoot.innerHTML = `
      <style>${PAGE_CSS}${SHARED_CSS}${widgetCSS}</style>
      <div class="page-wrap">${PAGE_HTML}</div>
      ${widgetHTML}
    `;
    this.page = this.$(".page");
    this.setup();
  }

  setup() {}

  $(selector) {
    return this.shadowRoot.querySelector(selector);
  }

  $$(selector) {
    return [...this.shadowRoot.querySelectorAll(selector)];
  }

  /** A rect relative to this demo's own box. */
  local(rect) {
    const host = this.getBoundingClientRect();
    return {
      x: rect.left - host.left,
      y: rect.top - host.top,
      w: rect.width,
      h: rect.height,
    };
  }

  /**
   * A "screenshot": a scaled copy of the fake app's DOM, optionally clipped
   * to *area* (a rect relative to this demo). No canvas, no libraries.
   */
  snapshot(area, maxWidth = 120, maxHeight = 80) {
    const page = this.local(this.page.getBoundingClientRect());
    const box = area || page;
    const scale = Math.min(maxWidth / box.w, maxHeight / box.h);

    const thumb = document.createElement("div");
    thumb.className = "shot";
    thumb.style.width = `${Math.round(box.w * scale)}px`;
    thumb.style.height = `${Math.round(box.h * scale)}px`;

    const inner = document.createElement("div");
    inner.className = "page-wrap";
    inner.style.cssText = `width:${page.w}px;height:${page.h}px;transform-origin:0 0;
      transform:scale(${scale}) translate(${page.x - box.x}px, ${page.y - box.y}px)`;
    const copy = this.page.cloneNode(true);
    copy.querySelectorAll(".picked").forEach((el) => el.classList.remove("picked"));
    inner.append(copy);
    inner.inert = true;
    thumb.append(inner);
    thumb.setAttribute("aria-hidden", "true");
    return thumb;
  }

  /** A short CSS selector for *el*, as a developer would want it. */
  selectorFor(el) {
    const parts = [];
    while (el && el !== this.page) {
      let part = el.localName;
      const cls = [...el.classList].find((c) => c !== "picked");
      if (cls) part += `.${cls}`;
      const siblings = el.parentElement
        ? [...el.parentElement.children].filter((s) =>
            cls ? s.classList.contains(cls) : s.localName === el.localName,
          )
        : [];
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(el) + 1})`;
      parts.unshift(part);
      if (parts.length === 3) break;
      el = el.parentElement;
    }
    return parts.join(" > ") || ".page";
  }

  /** A white flash over the demo, like a camera shutter. */
  flash() {
    const flash = document.createElement("div");
    flash.className = "flash";
    this.shadowRoot.append(flash);
    flash
      .animate([{ opacity: 0.85 }, { opacity: 0 }], {
        duration: reduceMotion() ? 120 : 420,
        easing: "ease-out",
      })
      .finished.then(() => flash.remove());
  }

  /** Context a widget can send without asking the user anything. */
  context() {
    const ua = navigator.userAgent;
    const browser =
      (ua.match(/(Edg|Firefox|Chrome|Version)\/(\d+)/) || [])
        .slice(1)
        .join(" ")
        .replace("Edg", "Edge")
        .replace("Version", "Safari") || "Unknown";
    const os = /Mac/.test(ua)
      ? "macOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Android/.test(ua)
          ? "Android"
          : /iPhone|iPad/.test(ua)
            ? "iOS"
            : "Linux";
    const page = this.page.getBoundingClientRect();
    return {
      Page: "tally.app/overview",
      Viewport: `${Math.round(page.width)} × ${Math.round(page.height)}`,
      Browser: `${browser} · ${os}`,
      Time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    };
  }
}

const SHARED_CSS = `
.flash {
  position: absolute;
  inset: 0;
  z-index: 50;
  background: #fff;
  pointer-events: none;
}

.shot {
  position: relative;
  flex: none;
  overflow: hidden;
  border-radius: 4px;
  background: var(--p-bg);
  box-shadow: 0 0 0 1px var(--p-line);
}

.shot .page-wrap {
  position: absolute;
  top: 0;
  left: 0;
}

[hidden] {
  display: none !important;
}
`;

/* ------------------------------------------------------------------ */
/* 01: the bare minimum                                                */
/* ------------------------------------------------------------------ */

class FeedbackBasic extends FeedbackDemo {
  static widgetCSS = `
    .b-button,
    .b-panel {
      color-scheme: light;
    }

    .b-button {
      position: fixed;
      right: 14px;
      bottom: 14px;
      padding: 5px 11px;
      border: 1px solid #8f8f8f;
      border-radius: 3px;
      background: #efefef;
      color: #111;
      font: 13px system-ui, sans-serif;
      cursor: pointer;
    }

    .b-panel {
      position: fixed;
      right: 14px;
      bottom: 48px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 240px;
      padding: 8px;
      border: 1px solid #8f8f8f;
      background: #fff;
      color: #111;
      font: 13px system-ui, sans-serif;
    }

    .b-panel textarea {
      height: 72px;
      resize: none;
      font: inherit;
    }

    .b-actions {
      display: flex;
      justify-content: flex-end;
      gap: 6px;
    }

    .b-actions button {
      font: inherit;
    }

    .b-thanks {
      margin: 0;
      padding: 12px 4px;
    }
  `;

  static widgetHTML = `
    <button class="b-button" type="button" aria-expanded="false">Feedback</button>
    <form class="b-panel" hidden>
      <label for="b-text">Feedback</label>
      <textarea id="b-text" required></textarea>
      <div class="b-actions">
        <button type="button" class="b-cancel">Cancel</button>
        <button type="submit">Send</button>
      </div>
    </form>
    <div class="b-panel b-done" hidden role="status"><p class="b-thanks">Thanks for your feedback!</p></div>
  `;

  setup() {
    const button = this.$(".b-button");
    const form = this.$("form");
    const done = this.$(".b-done");
    const text = this.$("textarea");

    const close = () => {
      form.hidden = true;
      button.setAttribute("aria-expanded", "false");
    };

    button.addEventListener("click", () => {
      const open = form.hidden && done.hidden;
      done.hidden = true;
      form.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      if (open) text.focus({ preventScroll: true });
    });
    this.$(".b-cancel").addEventListener("click", close);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      close();
      form.reset();
      done.hidden = false;
      setTimeout(() => (done.hidden = true), 1800);
    });
    this.shadowRoot.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }
}

customElements.define("feedback-basic", FeedbackBasic);

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const icon = (path, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor"
    stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

const ICONS = {
  chat: icon('<path d="M2.5 3.5h11v7.5h-6l-3 2.5v-2.5h-2z"/>'),
  page: icon('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 5.5h11"/>'),
  crop: icon('<path d="M4.5 1.5v10h10"/><path d="M1.5 4.5h10v10"/>'),
  pick: icon('<path d="M3 3l4 10 1.6-4.4L13 7z"/>'),
  comment: icon('<path d="M8 13.5c3 0 5.5-2.2 5.5-5S11 3.5 8 3.5 2.5 5.7 2.5 8.5c0 1.1.4 2.1 1 3l-.5 2 2.2-.6c.8.4 1.8.6 2.8.6z"/>'),
  region: icon('<path d="M2.5 5V2.5H5M11 2.5h2.5V5M13.5 11v2.5H11M5 13.5H2.5V11"/>'),
  camera: icon('<path d="M2.5 5.5h2l1-1.5h5l1 1.5h2v7h-11z"/><circle cx="8" cy="8.75" r="2.25"/>'),
  send: icon('<path d="M2.5 8h9M8 4l4 4-4 4"/>'),
  close: icon('<path d="M4 4l8 8M12 4l-8 8"/>', 14),
  check: icon('<path d="M3.5 8.5l3 3 6-7"/>'),
};

/* ------------------------------------------------------------------ */
/* 02: show, don't tell                                                */
/* ------------------------------------------------------------------ */

class FeedbackCapture extends FeedbackDemo {
  static widgetCSS = `
    :host {
      --c-accent: var(--fb-accent, #4f46e5);
      --c-bg: #ffffff;
      --c-ink: #17181c;
      --c-text: #4b5059;
      --c-muted: #8b919b;
      --c-line: #e5e7eb;
      --c-sunk: #f4f5f7;
      --c-shadow: 0 1px 2px rgb(0 0 0 / 0.06), 0 16px 40px -12px rgb(16 24 40 / 0.28);
    }

    @media (prefers-color-scheme: dark) {
      :host {
        --c-accent: var(--fb-accent, #8b87ff);
        --c-bg: #25282e;
        --c-ink: #f1f2f4;
        --c-text: #c3c8cf;
        --c-muted: #8a919c;
        --c-line: #363a41;
        --c-sunk: #1d2025;
        --c-shadow: 0 1px 2px rgb(0 0 0 / 0.3), 0 16px 40px -12px rgb(0 0 0 / 0.6);
      }
    }

    button {
      font: inherit;
      cursor: pointer;
    }

    button:focus-visible,
    textarea:focus-visible {
      outline: 2px solid var(--c-accent);
      outline-offset: 2px;
    }

    .c-launch {
      position: fixed;
      right: 14px;
      bottom: 14px;
      z-index: 20;
      display: flex;
      align-items: center;
      gap: 7px;
      height: 36px;
      padding: 0 14px 0 12px;
      border: 0;
      border-radius: 18px;
      background: var(--c-ink);
      color: var(--c-bg);
      font-size: 13px;
      font-weight: 600;
      box-shadow: var(--c-shadow);
      transition: transform 0.2s cubic-bezier(0.3, 0.7, 0.2, 1);
    }

    .c-launch:hover {
      transform: translateY(-1px);
    }

    .c-launch:active {
      transform: scale(0.97);
    }

    .c-card {
      position: fixed;
      right: 14px;
      bottom: 60px;
      z-index: 30;
      display: flex;
      flex-direction: column;
      width: min(304px, calc(100% - 28px));
      max-height: calc(100% - 76px);
      border: 1px solid var(--c-line);
      border-radius: 14px;
      background: var(--c-bg);
      color: var(--c-text);
      box-shadow: var(--c-shadow);
      transform-origin: 100% 100%;
      transition:
        opacity 0.18s ease,
        transform 0.26s cubic-bezier(0.3, 0.7, 0.2, 1),
        visibility 0s linear 0.26s;
    }

    .c-card:not([data-open]),
    .c-card[data-away] {
      visibility: hidden;
      opacity: 0;
      transform: translateY(10px) scale(0.97);
    }

    .c-card[data-open]:not([data-away]) {
      transition-delay: 0s;
    }

    .c-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 8px 4px 16px;
      color: var(--c-ink);
      font-size: 14px;
      font-weight: 650;
    }

    .c-icon-button {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--c-muted);
    }

    .c-icon-button:hover {
      background: var(--c-sunk);
      color: var(--c-ink);
    }

    .c-compose {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 0;
      padding: 6px 16px 14px;
    }

    .c-compose textarea {
      height: 76px;
      padding: 9px 11px;
      resize: none;
      border: 1px solid var(--c-line);
      border-radius: 9px;
      background: var(--c-sunk);
      color: var(--c-ink);
      font: inherit;
      transition: border-color 0.15s, background 0.15s;
    }

    .c-compose textarea:focus {
      border-color: var(--c-accent);
      background: var(--c-bg);
      outline: 3px solid color-mix(in oklab, var(--c-accent) 22%, transparent);
      outline-offset: 0;
    }

    .c-compose textarea::placeholder {
      color: var(--c-muted);
    }

    .c-tools {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }

    .c-tool {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 8px 4px 7px;
      border: 1px solid var(--c-line);
      border-radius: 9px;
      background: none;
      color: var(--c-text);
      font-size: 11.5px;
      transition: border-color 0.15s, color 0.15s, background 0.15s;
    }

    .c-tool:hover {
      border-color: color-mix(in oklab, var(--c-accent) 50%, var(--c-line));
      background: color-mix(in oklab, var(--c-accent) 7%, transparent);
      color: var(--c-ink);
    }

    .c-tool svg {
      color: var(--c-accent);
    }

    .c-attachments {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 116px;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }

    .c-attachments:empty {
      display: none;
    }

    .c-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 5px 4px 5px 5px;
      border-radius: 9px;
      background: var(--c-sunk);
      animation: chip-in 0.32s cubic-bezier(0.3, 0.7, 0.2, 1);
    }

    .c-chip .shot {
      box-shadow: 0 0 0 1px var(--c-line);
    }

    .c-chip-text {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
      font-size: 12px;
      line-height: 1.3;
    }

    .c-chip-text strong {
      color: var(--c-ink);
      font-weight: 600;
    }

    .c-chip-text code {
      overflow: hidden;
      color: var(--c-muted);
      font: 11px ui-monospace, "SF Mono", Menlo, monospace;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    @keyframes chip-in {
      from {
        opacity: 0;
        transform: translateY(-6px) scale(0.98);
      }
    }

    .c-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .c-meta {
      color: var(--c-muted);
      font-size: 11.5px;
    }

    .c-primary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 14px;
      border: 0;
      border-radius: 9px;
      background: var(--c-accent);
      color: #fff;
      font-size: 13px;
      font-weight: 600;
      transition: opacity 0.15s, transform 0.15s;
    }

    .c-primary:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .c-primary:not(:disabled):active {
      transform: scale(0.97);
    }

    .c-receipt {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 4px 16px 16px;
      animation: chip-in 0.3s ease-out;
    }

    .c-receipt p {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      color: var(--c-ink);
      font-weight: 600;
    }

    .c-receipt p svg {
      padding: 3px;
      border-radius: 50%;
      background: var(--c-accent);
      color: #fff;
      box-sizing: content-box;
    }

    .c-receipt dl {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 5px 14px;
      margin: 0;
      padding: 10px 12px;
      border-radius: 9px;
      background: var(--c-sunk);
      font-size: 12px;
    }

    .c-receipt dt {
      color: var(--c-muted);
    }

    .c-receipt dd {
      min-width: 0;
      margin: 0;
      overflow: hidden;
      color: var(--c-ink);
      font-family: ui-monospace, "SF Mono", Menlo, monospace;
      font-size: 11.5px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .c-receipt .c-primary {
      align-self: flex-end;
    }

    .c-hint {
      position: absolute;
      top: 12px;
      left: 50%;
      z-index: 45;
      padding: 6px 12px;
      border-radius: 99px;
      background: rgb(17 18 22 / 0.88);
      color: #fff;
      font-size: 12px;
      white-space: nowrap;
      transform: translateX(-50%);
      pointer-events: none;
      animation: hint-in 0.25s ease-out;
    }

    .c-hint kbd {
      padding: 0 5px;
      border-radius: 4px;
      background: rgb(255 255 255 / 0.16);
      font: 11px ui-monospace, "SF Mono", Menlo, monospace;
    }

    @keyframes hint-in {
      from {
        opacity: 0;
        transform: translate(-50%, -6px);
      }
    }

    .c-crop {
      position: absolute;
      inset: 0;
      z-index: 40;
      background: rgb(10 12 16 / 0.35);
      cursor: crosshair;
      touch-action: none;
    }

    .c-crop[data-dragging] {
      background: none;
    }

    .c-marquee {
      position: absolute;
      border: 1.5px solid #fff;
      border-radius: 3px;
      box-shadow:
        0 0 0 1px rgb(0 0 0 / 0.25),
        0 0 0 100vmax rgb(10 12 16 / 0.35);
    }

    .c-size {
      position: absolute;
      right: -1px;
      top: calc(100% + 6px);
      padding: 2px 6px;
      border-radius: 5px;
      background: var(--c-accent);
      color: #fff;
      font: 10.5px ui-monospace, "SF Mono", Menlo, monospace;
      white-space: nowrap;
    }

    .c-picker {
      position: absolute;
      z-index: 40;
      border: 2px solid var(--c-accent);
      border-radius: 4px;
      background: color-mix(in oklab, var(--c-accent) 10%, transparent);
      pointer-events: none;
      transition: all 0.12s cubic-bezier(0.3, 0.7, 0.2, 1);
    }

    .c-picker span {
      position: absolute;
      bottom: calc(100% + 4px);
      left: -2px;
      padding: 1px 6px;
      border-radius: 4px;
      background: var(--c-accent);
      color: #fff;
      font: 10.5px ui-monospace, "SF Mono", Menlo, monospace;
      white-space: nowrap;
    }

    :host([data-mode="pick"]) .page,
    :host([data-mode="pick"]) .page * {
      cursor: pointer;
    }

    @media (prefers-reduced-motion: reduce) {
      .c-card,
      .c-chip,
      .c-receipt,
      .c-hint,
      .c-picker {
        transition: opacity 0.15s;
        animation: none;
      }
    }
  `;

  static widgetHTML = `
    <button class="c-launch" type="button" aria-expanded="false">${ICONS.chat}Feedback</button>
    <section class="c-card" role="dialog" aria-label="Send feedback">
      <div class="c-head">
        <span>Send feedback</span>
        <button class="c-icon-button c-close" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="c-compose">
        <textarea aria-label="Your feedback" placeholder="What's working? What isn't?"></textarea>
        <div class="c-tools">
          <button class="c-tool" type="button" data-tool="page">${ICONS.page}Full page</button>
          <button class="c-tool" type="button" data-tool="crop">${ICONS.crop}Crop</button>
          <button class="c-tool" type="button" data-tool="pick">${ICONS.pick}Element</button>
        </div>
        <ul class="c-attachments" aria-label="Attachments"></ul>
        <div class="c-foot">
          <span class="c-meta">Page and browser info included</span>
          <button class="c-primary c-send" type="button" disabled>Send</button>
        </div>
      </div>
      <div class="c-receipt" role="status" hidden>
        <p>${ICONS.check}Sent. Here's what came with it:</p>
        <dl></dl>
        <button class="c-primary c-done" type="button">Done</button>
      </div>
    </section>
    <div class="c-hint" hidden></div>
    <div class="c-crop" hidden><div class="c-marquee" hidden><span class="c-size"></span></div></div>
    <div class="c-picker" hidden><span></span></div>
  `;

  setup() {
    this.tabIndex = -1;
    this.attachments = [];
    this.card = this.$(".c-card");
    this.launch = this.$(".c-launch");
    this.text = this.$("textarea");

    this.launch.addEventListener("click", () => this.toggle());
    this.$(".c-close").addEventListener("click", () => this.toggle(false));
    this.$(".c-done").addEventListener("click", () => this.finish());
    this.$(".c-send").addEventListener("click", () => this.send());
    this.text.addEventListener("input", () => this.refresh());
    this.$$(".c-tool").forEach((tool) =>
      tool.addEventListener("click", () => this.capture(tool.dataset.tool)),
    );
    this.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (this.mode) this.endMode();
      else this.toggle(false);
    });

    this.setupCrop();
    this.setupPicker();
  }

  toggle(open = !this.card.hasAttribute("data-open")) {
    this.card.toggleAttribute("data-open", open);
    this.launch.setAttribute("aria-expanded", String(open));
    if (open) setTimeout(() => this.text.focus({ preventScroll: true }), 60);
    else this.launch.focus({ preventScroll: true });
  }

  refresh() {
    this.$(".c-send").disabled = !this.text.value.trim() && !this.attachments.length;
  }

  /** Hide the card while the user captures, so it isn't in the way. */
  startMode(mode, hint) {
    this.mode = mode;
    this.dataset.mode = mode;
    this.card.setAttribute("data-away", "");
    this.launch.hidden = true;
    const tip = this.$(".c-hint");
    tip.innerHTML = hint;
    tip.hidden = false;
    this.focus({ preventScroll: true });
  }

  endMode() {
    this.mode = null;
    delete this.dataset.mode;
    this.card.removeAttribute("data-away");
    this.launch.hidden = false;
    this.$(".c-hint").hidden = true;
    this.$(".c-crop").hidden = true;
    this.$(".c-picker").hidden = true;
    this.text.focus({ preventScroll: true });
  }

  capture(tool) {
    if (tool === "page") {
      this.card.setAttribute("data-away", "");
      setTimeout(
        () => {
          this.flash();
          const page = this.local(this.page.getBoundingClientRect());
          this.attach(
            "Full page",
            `${Math.round(page.w)} × ${Math.round(page.h)}`,
            this.snapshot(null, 56, 40),
          );
          setTimeout(() => this.card.removeAttribute("data-away"), 260);
        },
        reduceMotion() ? 0 : 180,
      );
    } else if (tool === "crop") {
      this.startMode("crop", "Drag to select an area · <kbd>Esc</kbd> to cancel");
      this.$(".c-crop").hidden = false;
    } else if (tool === "pick") {
      this.startMode("pick", "Click an element · <kbd>Esc</kbd> to cancel");
    }
  }

  attach(label, detail, thumb) {
    const item = { label, detail };
    this.attachments.push(item);
    const li = document.createElement("li");
    li.className = "c-chip";
    li.innerHTML = `<span class="c-chip-text"><strong></strong><code></code></span>
      <button class="c-icon-button" type="button" aria-label="Remove ${label}">${ICONS.close}</button>`;
    li.querySelector("strong").textContent = label;
    const code = li.querySelector("code");
    code.textContent = detail.split(" > ").pop();
    code.title = detail;
    li.prepend(thumb);
    li.querySelector("button").addEventListener("click", () => {
      this.attachments.splice(this.attachments.indexOf(item), 1);
      li.remove();
      this.refresh();
      this.text.focus({ preventScroll: true });
    });
    this.$(".c-attachments").append(li);
    li.scrollIntoView({ block: "nearest" });
    this.refresh();
  }

  setupCrop() {
    const layer = this.$(".c-crop");
    const box = this.$(".c-marquee");
    const size = this.$(".c-size");
    let start = null;
    let area = null;

    layer.addEventListener("pointerdown", (event) => {
      const host = this.getBoundingClientRect();
      start = { x: event.clientX - host.left, y: event.clientY - host.top };
      layer.setPointerCapture(event.pointerId);
      layer.setAttribute("data-dragging", "");
    });

    layer.addEventListener("pointermove", (event) => {
      if (!start) return;
      const host = this.getBoundingClientRect();
      const x = Math.min(Math.max(event.clientX - host.left, 0), host.width);
      const y = Math.min(Math.max(event.clientY - host.top, 0), host.height);
      area = {
        x: Math.min(start.x, x),
        y: Math.min(start.y, y),
        w: Math.abs(x - start.x),
        h: Math.abs(y - start.y),
      };
      Object.assign(box.style, {
        left: `${area.x}px`,
        top: `${area.y}px`,
        width: `${area.w}px`,
        height: `${area.h}px`,
      });
      size.textContent = `${Math.round(area.w)} × ${Math.round(area.h)}`;
      box.hidden = false;
    });

    const finish = () => {
      if (!start) return;
      start = null;
      layer.removeAttribute("data-dragging");
      box.hidden = true;
      if (area && area.w > 12 && area.h > 12) {
        this.attach(
          "Crop",
          `${Math.round(area.w)} × ${Math.round(area.h)} at ${Math.round(area.x)}, ${Math.round(area.y)}`,
          this.snapshot(area, 56, 40),
        );
        this.endMode();
      }
      area = null;
    };
    layer.addEventListener("pointerup", finish);
    layer.addEventListener("pointercancel", finish);
  }

  setupPicker() {
    const picker = this.$(".c-picker");
    const tag = picker.querySelector("span");
    let target = null;

    const pickable = (el) => el && el !== this.page && this.page.contains(el);

    this.page.addEventListener("pointermove", (event) => {
      if (this.mode !== "pick" || !pickable(event.target)) return;
      target = event.target;
      const r = this.local(target.getBoundingClientRect());
      Object.assign(picker.style, {
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.w}px`,
        height: `${r.h}px`,
      });
      tag.textContent = this.selectorFor(target).split(" > ").pop();
      tag.style.bottom = r.y < 24 ? "auto" : "";
      tag.style.top = r.y < 24 ? "calc(100% + 4px)" : "";
      picker.hidden = false;
    });

    this.page.addEventListener(
      "click",
      (event) => {
        if (this.mode !== "pick") return;
        event.preventDefault();
        event.stopPropagation();
        target = pickable(event.target) ? event.target : target;
        if (!target) return;
        const r = this.local(target.getBoundingClientRect());
        const pad = 6;
        const area = { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
        this.attach("Element", this.selectorFor(target), this.snapshot(area, 56, 40));
        target = null;
        this.endMode();
      },
      true,
    );
  }

  send() {
    const details = {
      ...this.context(),
      Note: this.text.value.trim() || "(none)",
      Attachments: this.attachments.length
        ? this.attachments.map((a) => a.label).join(", ")
        : "none",
    };
    const list = this.$(".c-receipt dl");
    list.replaceChildren(
      ...Object.entries(details).flatMap(([key, value]) => {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = key;
        dd.textContent = value;
        dd.title = value;
        return [dt, dd];
      }),
    );
    this.$(".c-compose").hidden = true;
    this.$(".c-receipt").hidden = false;
    this.$(".c-done").focus({ preventScroll: true });
  }

  finish() {
    this.toggle(false);
    setTimeout(() => {
      this.text.value = "";
      this.attachments = [];
      this.$(".c-attachments").replaceChildren();
      this.$(".c-compose").hidden = false;
      this.$(".c-receipt").hidden = true;
      this.refresh();
    }, 280);
  }
}

customElements.define("feedback-capture", FeedbackCapture);

/* ------------------------------------------------------------------ */
/* 03: a joy to use                                                    */
/* ------------------------------------------------------------------ */

/* A spring that overshoots a little and settles */
const SPRING = CSS.supports("animation-timing-function", "linear(0, 1)")
  ? "linear(0, 0.21 6%, 0.6 13%, 0.96 21%, 1.12 28%, 1.14 33%, 1.08 41%, 1.01 52%, 0.98 61%, 1)"
  : "cubic-bezier(0.3, 1.45, 0.5, 1)";
const GLIDE = "cubic-bezier(0.3, 0.7, 0.2, 1)";

class FeedbackStudio extends FeedbackDemo {
  static widgetCSS = `
    :host {
      --s-accent: var(--fb-accent, #5b5bd6);
      --s-surface: var(--fb-surface, #17181c);
      --s-ink: var(--fb-ink, #f4f4f6);
      --s-radius: var(--fb-radius, 12px);
      --s-edge: color-mix(in oklab, var(--s-ink) 12%, transparent);
      --s-soft: color-mix(in oklab, var(--s-ink) 60%, var(--s-surface));
      --s-shadow:
        0 0 0 1px var(--s-edge),
        0 2px 4px rgb(0 0 0 / 0.08),
        0 18px 40px -14px rgb(0 0 0 / 0.42);
      --s-spring: ${SPRING};
      --s-glide: ${GLIDE};
    }

    button {
      font: inherit;
      cursor: pointer;
    }

    :host([data-tool="comment"]) .page,
    :host([data-tool="comment"]) .page * {
      cursor: crosshair;
    }

    /* the floating dock */
    .s-dock {
      position: fixed;
      bottom: 16px;
      left: 50%;
      z-index: 30;
      display: flex;
      align-items: center;
      gap: 2px;
      height: 46px;
      padding: 5px;
      border-radius: calc(var(--s-radius) + 6px);
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      transform: translateX(-50%);
      transition:
        transform 0.6s var(--s-spring),
        opacity 0.3s ease,
        border-radius 0.3s var(--s-glide),
        background 0.3s ease;
      white-space: nowrap;
    }

    .s-dock[data-hidden] {
      opacity: 0;
      transform: translate(-50%, 24px) scale(0.92);
    }

    .s-dock[data-morphing] {
      overflow: hidden;
    }

    .s-indicator {
      position: absolute;
      top: 5px;
      left: 0;
      width: 36px;
      height: 36px;
      border-radius: var(--s-radius);
      background: var(--s-accent);
      opacity: 0;
      transform: scale(0.6);
      transition:
        transform 0.42s var(--s-spring),
        opacity 0.18s ease,
        background 0.3s ease,
        border-radius 0.3s var(--s-glide);
    }

    .s-indicator[data-on] {
      opacity: 1;
    }

    .s-tool,
    .s-send {
      position: relative;
      display: grid;
      place-items: center;
      height: 36px;
      border: 0;
      border-radius: var(--s-radius);
      background: none;
      color: var(--s-soft);
      transition:
        color 0.2s ease,
        background 0.2s ease,
        border-radius 0.3s var(--s-glide);
    }

    .s-tool {
      width: 36px;
    }

    .s-tool:hover {
      background: var(--s-edge);
      color: var(--s-ink);
    }

    .s-tool[aria-pressed="true"] {
      background: none;
      color: #fff;
    }

    .s-tool:focus-visible,
    .s-send:focus-visible {
      outline: 2px solid var(--s-accent);
      outline-offset: 1px;
    }

    .s-tool svg,
    .s-send svg {
      position: relative;
    }

    .s-tip {
      position: absolute;
      bottom: calc(100% + 12px);
      left: 50%;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 6px 5px 9px;
      border-radius: 7px;
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      font-size: 12px;
      opacity: 0;
      pointer-events: none;
      transform: translate(-50%, 4px);
      transition:
        opacity 0.15s ease,
        transform 0.2s var(--s-glide);
    }

    .s-tool:hover .s-tip,
    .s-tool:focus-visible .s-tip {
      opacity: 1;
      transform: translate(-50%, 0);
      transition-delay: 0.35s;
    }

    kbd {
      min-width: 18px;
      padding: 1px 5px;
      border-radius: 5px;
      background: var(--s-edge);
      color: var(--s-ink);
      font: 10.5px ui-monospace, "SF Mono", Menlo, monospace;
      text-align: center;
    }

    .s-sep {
      width: 1px;
      height: 20px;
      margin: 0 5px;
      background: var(--s-edge);
    }

    .s-send {
      display: flex;
      gap: 7px;
      padding: 0 12px 0 10px;
      background: var(--s-edge);
      color: var(--s-ink);
      font-size: 13px;
      font-weight: 600;
    }

    .s-send:disabled {
      background: none;
      color: var(--s-soft);
      cursor: default;
    }

    .s-count {
      display: grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 10px;
      background: var(--s-accent);
      color: #fff;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      transition: background 0.3s ease;
    }

    .s-send:disabled .s-count {
      background: var(--s-edge);
      color: var(--s-soft);
    }

    .s-done {
      display: none;
      align-items: center;
      gap: 8px;
      padding: 0 14px 0 8px;
      font-size: 13px;
      font-weight: 600;
    }

    .s-done svg {
      padding: 4px;
      border-radius: 50%;
      background: var(--s-accent);
      color: #fff;
      box-sizing: content-box;
    }

    .s-dock[data-sent] > :not(.s-done) {
      display: none;
    }

    .s-dock[data-sent] .s-done {
      display: flex;
      animation: rise 0.4s var(--s-glide);
    }

    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }

    /* hint at the top while a tool is active */
    .s-hint {
      position: absolute;
      top: 12px;
      left: 50%;
      z-index: 35;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 6px 5px 12px;
      border-radius: 99px;
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      font-size: 12px;
      white-space: nowrap;
      pointer-events: none;
      transform: translateX(-50%);
      animation: drop 0.35s var(--s-glide);
    }

    @keyframes drop {
      from {
        opacity: 0;
        transform: translate(-50%, -8px);
      }
    }

    /* hover highlight that glides between elements */
    .s-hl {
      position: absolute;
      z-index: 10;
      border: 1.5px solid var(--s-accent);
      border-radius: 5px;
      background: color-mix(in oklab, var(--s-accent) 9%, transparent);
      pointer-events: none;
      transition:
        left 0.16s var(--s-glide),
        top 0.16s var(--s-glide),
        width 0.16s var(--s-glide),
        height 0.16s var(--s-glide),
        opacity 0.15s ease;
    }

    .s-hl span {
      position: absolute;
      bottom: calc(100% + 5px);
      left: -1.5px;
      padding: 1px 6px;
      border-radius: 5px;
      background: var(--s-accent);
      color: #fff;
      font: 10.5px ui-monospace, "SF Mono", Menlo, monospace;
      white-space: nowrap;
    }

    .s-hl[data-below] span {
      top: calc(100% + 5px);
      bottom: auto;
    }

    /* region drawing */
    .s-drag {
      position: absolute;
      inset: 0;
      z-index: 15;
      cursor: crosshair;
      touch-action: none;
    }

    .s-region {
      position: absolute;
      z-index: 11;
      border: 1.5px dashed var(--s-accent);
      border-radius: min(var(--s-radius), 8px);
      background: color-mix(in oklab, var(--s-accent) 8%, transparent);
      pointer-events: none;
    }

    .s-region.drawing {
      z-index: 16;
      border-style: solid;
      box-shadow: 0 0 0 100vmax rgb(10 12 16 / 0.22);
    }

    .s-dims {
      position: absolute;
      top: calc(100% + 6px);
      right: -1.5px;
      padding: 1px 6px;
      border-radius: 5px;
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      font: 10.5px ui-monospace, "SF Mono", Menlo, monospace;
      white-space: nowrap;
    }

    /* pins and comments */
    .s-pin {
      position: absolute;
      z-index: 20;
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      padding: 0;
      border: 2px solid #fff;
      border-radius: min(var(--s-radius), 13px) min(var(--s-radius), 13px) min(var(--s-radius), 13px) 2px;
      background: var(--s-accent);
      color: #fff;
      box-shadow: 0 3px 10px -2px rgb(0 0 0 / 0.35);
      font-size: 11.5px;
      font-weight: 700;
      transform-origin: 0 100%;
      transition:
        transform 0.3s var(--s-spring),
        background 0.3s ease,
        border-radius 0.3s var(--s-glide);
    }

    .s-pin:hover {
      transform: scale(1.12);
    }

    .s-pin:focus-visible {
      outline: 2px solid var(--s-accent);
      outline-offset: 2px;
    }

    .s-pin[data-text]::after {
      content: attr(data-text);
      position: absolute;
      bottom: calc(100% + 8px);
      left: -2px;
      width: max-content;
      max-width: 200px;
      padding: 6px 9px;
      border-radius: min(var(--s-radius), 10px);
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      font-size: 12px;
      font-weight: 450;
      line-height: 1.4;
      text-align: left;
      white-space: normal;
      opacity: 0;
      pointer-events: none;
      transform: translateY(4px);
      transition:
        opacity 0.15s ease,
        transform 0.2s var(--s-glide);
    }

    .s-pin[data-text]:hover::after,
    .s-pin[data-text]:focus-visible::after {
      opacity: 1;
      transform: none;
    }

    .s-bubble {
      position: absolute;
      z-index: 25;
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 232px;
      padding: 10px 10px 8px 12px;
      border-radius: var(--s-radius);
      background: var(--s-surface);
      color: var(--s-ink);
      box-shadow: var(--s-shadow);
      transition: border-radius 0.3s var(--s-glide);
    }

    .s-bubble textarea {
      min-height: 22px;
      max-height: 96px;
      padding: 0;
      resize: none;
      border: 0;
      outline: none;
      background: none;
      color: inherit;
      font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
      field-sizing: content;
    }

    .s-bubble textarea::placeholder {
      color: var(--s-soft);
    }

    .s-bubble-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--s-soft);
      font-size: 11px;
    }

    .s-bubble-foot span {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .s-post {
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: min(var(--s-radius), 13px);
      background: var(--s-accent);
      color: #fff;
      transition:
        opacity 0.2s,
        transform 0.2s var(--s-spring);
    }

    .s-post:disabled {
      opacity: 0.35;
      cursor: default;
    }

    .s-post:not(:disabled):active {
      transform: scale(0.9);
    }

    /* a screenshot on its way into the dock */
    .s-fly {
      position: absolute;
      z-index: 28;
      padding: 0;
      border-radius: 8px;
      pointer-events: none;
      box-shadow:
        0 0 0 1px var(--s-edge),
        0 24px 48px -12px rgb(0 0 0 / 0.5);
    }

    .s-fly .shot {
      border-radius: 8px;
    }

    @media (prefers-reduced-motion: reduce) {
      .s-dock,
      .s-indicator,
      .s-hl,
      .s-pin,
      .s-tip,
      .s-hint,
      .s-dock[data-sent] .s-done {
        transition: opacity 0.15s ease;
        animation: none;
      }
    }
  `;

  static widgetHTML = `
    <div class="s-layer"></div>
    <div class="s-hl" hidden><span></span></div>
    <div class="s-drag" hidden></div>
    <div class="s-hint" hidden role="status"></div>
    <div class="s-dock" role="toolbar" aria-label="Feedback tools" data-hidden>
      <span class="s-indicator" aria-hidden="true"></span>
      <button class="s-tool" type="button" data-tool="comment" aria-pressed="false" aria-label="Comment" aria-keyshortcuts="C">
        ${ICONS.comment}<span class="s-tip" aria-hidden="true">Comment <kbd>C</kbd></span>
      </button>
      <button class="s-tool" type="button" data-tool="region" aria-pressed="false" aria-label="Region" aria-keyshortcuts="R">
        ${ICONS.region}<span class="s-tip" aria-hidden="true">Region <kbd>R</kbd></span>
      </button>
      <button class="s-tool" type="button" data-tool="shot" aria-label="Screenshot" aria-keyshortcuts="S">
        ${ICONS.camera}<span class="s-tip" aria-hidden="true">Screenshot <kbd>S</kbd></span>
      </button>
      <span class="s-sep" aria-hidden="true"></span>
      <button class="s-send" type="button" disabled>
        <span class="s-count">0</span>Send
      </button>
      <span class="s-done" role="status"></span>
    </div>
  `;

  setup() {
    this.tabIndex = 0;
    this.notes = [];
    this.shots = 0;
    this.tool = null;
    this.bubble = null;
    this.dock = this.$(".s-dock");
    this.layer = this.$(".s-layer");
    this.hl = this.$(".s-hl");
    this.sendButton = this.$(".s-send");

    this.$$(".s-tool").forEach((button) =>
      button.addEventListener("click", () => this.use(button.dataset.tool)),
    );
    this.sendButton.addEventListener("click", () => this.send());

    this.addEventListener("keydown", (event) => this.onKey(event));
    this.addEventListener("pointerenter", () => {
      const active = document.activeElement;
      if (!active || active === document.body) this.focus({ preventScroll: true });
    });

    this.setupComment();
    this.setupRegion();

    new ResizeObserver(() => this.layout()).observe(this);

    // The dock rises into place the first time the demo is on screen
    const reveal = () => this.dock.removeAttribute("data-hidden");
    if ("IntersectionObserver" in window && !reduceMotion()) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTimeout(reveal, 250);
          io.disconnect();
        }
      }, { threshold: 0.6 });
      io.observe(this);
    } else {
      reveal();
    }
  }

  onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const origin = event.composedPath()[0];
    const typing = origin.matches?.("textarea, input, [contenteditable]");
    if (event.key === "Escape") {
      if (this.bubble) this.closeBubble(false);
      else if (this.tool) this.use(null);
      else return;
      event.preventDefault();
      return;
    }
    if (typing || this.dock.hasAttribute("data-sent")) return;
    const tool = { c: "comment", r: "region", s: "shot" }[event.key.toLowerCase()];
    if (!tool) return;
    event.preventDefault();
    this.use(tool === this.tool ? null : tool);
  }

  /** Switch tools. A screenshot is a one-off action, not a mode. */
  use(tool) {
    if (this.bubble) this.closeBubble(true);
    if (tool === "shot") {
      this.use(null);
      this.screenshot();
      return;
    }
    if (tool && tool === this.tool) tool = null;
    this.tool = tool;
    if (tool) this.dataset.tool = tool;
    else delete this.dataset.tool;

    const indicator = this.$(".s-indicator");
    let active = null;
    this.$$(".s-tool").forEach((button) => {
      const on = button.dataset.tool === tool;
      if (button.hasAttribute("aria-pressed")) button.setAttribute("aria-pressed", String(on));
      if (on) active = button;
    });
    if (active) {
      indicator.style.left = `${active.offsetLeft}px`;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.setAttribute("data-on", "");
      indicator.style.transform = "scale(1)";
    } else {
      indicator.removeAttribute("data-on");
      indicator.style.transform = "";
    }

    this.hl.hidden = true;
    this.$(".s-drag").hidden = tool !== "region";
    const hint = this.$(".s-hint");
    hint.hidden = !tool;
    if (tool === "comment") hint.innerHTML = "Click anything to comment <kbd>esc</kbd>";
    if (tool === "region") hint.innerHTML = "Drag to mark an area <kbd>esc</kbd>";
    this.focus({ preventScroll: true });
  }

  /* ---- comments on elements ---- */

  setupComment() {
    const label = this.hl.querySelector("span");
    const pickable = (el) => el && el !== this.page && this.page.contains(el);

    this.page.addEventListener("pointermove", (event) => {
      if (this.tool !== "comment" || !pickable(event.target)) return;
      const r = this.local(event.target.getBoundingClientRect());
      const appearing = this.hl.hidden;
      if (appearing) this.hl.style.transition = "none";
      Object.assign(this.hl.style, {
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.w}px`,
        height: `${r.h}px`,
      });
      this.hl.toggleAttribute("data-below", r.y < 26);
      label.textContent = this.selectorFor(event.target).split(" > ").pop();
      this.hl.hidden = false;
      if (appearing) {
        void this.hl.offsetWidth;
        this.hl.style.transition = "";
      }
    });

    this.page.addEventListener("pointerleave", () => (this.hl.hidden = true));

    // Clicking elsewhere on the page puts an open comment away
    this.page.addEventListener("pointerdown", () => {
      if (this.bubble && this.tool !== "comment") this.closeBubble(true);
    });

    this.page.addEventListener(
      "click",
      (event) => {
        if (this.tool !== "comment") return;
        event.preventDefault();
        event.stopPropagation();
        if (!pickable(event.target)) return;
        const r = event.target.getBoundingClientRect();
        this.addNote({
          kind: "comment",
          el: event.target,
          fx: (event.clientX - r.left) / r.width,
          fy: (event.clientY - r.top) / r.height,
        });
      },
      true,
    );
  }

  /* ---- regions ---- */

  setupRegion() {
    const drag = this.$(".s-drag");
    let start = null;
    let box = null;

    drag.addEventListener("pointerdown", (event) => {
      const host = this.getBoundingClientRect();
      start = { x: event.clientX - host.left, y: event.clientY - host.top };
      drag.setPointerCapture(event.pointerId);
      box = document.createElement("div");
      box.className = "s-region drawing";
      box.innerHTML = `<span class="s-dims"></span>`;
      box.hidden = true;
      this.layer.append(box);
    });

    drag.addEventListener("pointermove", (event) => {
      if (!start) return;
      const host = this.getBoundingClientRect();
      const x = Math.min(Math.max(event.clientX - host.left, 0), host.width);
      const y = Math.min(Math.max(event.clientY - host.top, 0), host.height);
      const area = {
        x: Math.min(start.x, x),
        y: Math.min(start.y, y),
        w: Math.abs(x - start.x),
        h: Math.abs(y - start.y),
      };
      this.place(box, area);
      box.querySelector(".s-dims").textContent = `${Math.round(area.w)} × ${Math.round(area.h)}`;
      box.area = area;
      box.hidden = false;
      this.$(".s-hint").hidden = true;
    });

    const finish = () => {
      if (!start) return;
      start = null;
      const area = box.area;
      if (!area || area.w < 14 || area.h < 14) {
        box.remove();
        this.$(".s-hint").hidden = false;
        return;
      }
      box.classList.remove("drawing");
      box.querySelector(".s-dims").remove();
      const page = this.local(this.page.getBoundingClientRect());
      this.addNote({
        kind: "region",
        region: box,
        frac: {
          x: (area.x - page.x) / page.w,
          y: (area.y - page.y) / page.h,
          w: area.w / page.w,
          h: area.h / page.h,
        },
      });
    };
    drag.addEventListener("pointerup", finish);
    drag.addEventListener("pointercancel", finish);
  }

  /* ---- notes: a pin, maybe a region, and a comment ---- */

  addNote(note) {
    this.use(null);
    note.text = "";
    note.pin = document.createElement("button");
    note.pin.type = "button";
    note.pin.className = "s-pin";
    note.pin.addEventListener("click", (event) => {
      event.stopPropagation();
      if (this.bubble?.note === note) return;
      if (this.bubble) this.closeBubble(true);
      this.openBubble(note);
    });
    this.notes.push(note);
    this.layer.append(note.pin);
    this.renumber();
    this.layout();

    note.pin.animate(
      [
        { transform: "scale(0) rotate(-20deg)", opacity: 0 },
        { transform: "scale(1) rotate(0)", opacity: 1 },
      ],
      { duration: reduceMotion() ? 1 : 520, easing: SPRING },
    );
    this.openBubble(note, true);
  }

  anchor(note) {
    if (note.kind === "comment") {
      const r = this.local(note.el.getBoundingClientRect());
      return { x: r.x + note.fx * r.w, y: r.y + note.fy * r.h };
    }
    const page = this.local(this.page.getBoundingClientRect());
    const area = {
      x: page.x + note.frac.x * page.w,
      y: page.y + note.frac.y * page.h,
      w: note.frac.w * page.w,
      h: note.frac.h * page.h,
    };
    this.place(note.region, area);
    return { x: area.x + area.w, y: area.y };
  }

  place(el, area) {
    Object.assign(el.style, {
      left: `${area.x}px`,
      top: `${area.y}px`,
      width: `${area.w}px`,
      height: `${area.h}px`,
    });
  }

  /** Put every pin, region and the open comment where it belongs. */
  layout() {
    const host = this.getBoundingClientRect();
    for (const note of this.notes) {
      const at = this.anchor(note);
      // The pin's point (bottom-left corner) sits on the spot
      note.pin.style.left = `${Math.min(at.x, host.width - 30)}px`;
      note.pin.style.top = `${Math.max(at.y - 26, 4)}px`;
      note.at = at;
    }
    if (this.bubble) {
      const { el, note } = this.bubble;
      const width = el.offsetWidth;
      const room = host.width - note.at.x - 36;
      const x = room >= width + 8 ? note.at.x + 34 : Math.max(note.at.x - width - 10, 8);
      const y = Math.min(Math.max(note.at.y - 30, 8), host.height - el.offsetHeight - 76);
      el.style.left = `${x}px`;
      el.style.top = `${Math.max(y, 8)}px`;
    }
  }

  renumber() {
    this.notes.forEach((note, i) => {
      note.pin.textContent = String(i + 1);
      note.pin.setAttribute(
        "aria-label",
        `Comment ${i + 1}${note.text ? `: ${note.text}` : ""}`,
      );
    });
    this.updateCount();
  }

  openBubble(note, fresh = false) {
    const el = document.createElement("div");
    el.className = "s-bubble";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", note.pin.getAttribute("aria-label"));
    el.innerHTML = `
      <textarea rows="1" aria-label="Comment" placeholder="${
        note.kind === "region" ? "What's wrong in this area?" : "Add a comment"
      }"></textarea>
      <div class="s-bubble-foot">
        <span><kbd>↵</kbd> save <kbd>esc</kbd> ${fresh ? "discard" : "close"}</span>
        <button class="s-post" type="button" aria-label="Save comment" disabled>${ICONS.send}</button>
      </div>`;
    const text = el.querySelector("textarea");
    const post = el.querySelector(".s-post");
    text.value = note.text;
    post.disabled = !text.value.trim();

    text.addEventListener("input", () => {
      post.disabled = !text.value.trim();
      this.layout();
    });
    text.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (text.value.trim()) this.closeBubble(true);
      }
    });
    post.addEventListener("click", () => this.closeBubble(true));

    this.bubble = { el, note, text, fresh };
    this.layer.append(el);
    this.layout();
    el.animate(
      [
        { opacity: 0, transform: "translateY(4px) scale(0.96)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: reduceMotion() ? 1 : 260, easing: GLIDE },
    );
    text.focus({ preventScroll: true });
  }

  /** Close the open comment. Keep it if it has text, else drop the pin. */
  closeBubble(keep) {
    const { el, note, text } = this.bubble;
    this.bubble = null;
    const value = text.value.trim();
    el.remove();
    if (keep && value) {
      note.text = value;
      note.pin.dataset.text = value;
    } else if (!note.text) {
      this.removeNote(note);
    }
    this.renumber();
    this.focus({ preventScroll: true });
  }

  removeNote(note) {
    this.notes.splice(this.notes.indexOf(note), 1);
    const parts = [note.pin, note.region].filter(Boolean);
    for (const part of parts) {
      part
        .animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.6)" }], {
          duration: reduceMotion() ? 1 : 180,
          easing: "ease-in",
        })
        .finished.then(() => part.remove());
    }
  }

  /* ---- screenshots ---- */

  screenshot() {
    const host = this.getBoundingClientRect();
    this.flash();
    const fly = document.createElement("div");
    fly.className = "s-fly";
    const shot = this.snapshot(null, host.width * 0.5, host.height * 0.5);
    fly.append(shot);
    this.shadowRoot.append(fly);
    const w = parseFloat(shot.style.width);
    const h = parseFloat(shot.style.height);
    fly.style.left = `${(host.width - w) / 2}px`;
    fly.style.top = `${(host.height - h) / 2 - 24}px`;

    const done = () => {
      fly.remove();
      this.shots += 1;
      this.updateCount(true);
    };
    if (reduceMotion()) {
      done();
      return;
    }

    const target = this.sendButton.querySelector(".s-count").getBoundingClientRect();
    const from = fly.getBoundingClientRect();
    const dx = target.left + target.width / 2 - (from.left + from.width / 2);
    const dy = target.top + target.height / 2 - (from.top + from.height / 2);
    const scale = Math.max(target.width / from.width, 0.04);

    fly
      .animate(
        [
          { opacity: 0, transform: "scale(0.9)", offset: 0 },
          { opacity: 1, transform: "scale(1)", offset: 0.25 },
          { opacity: 1, transform: "scale(1)", offset: 0.55 },
          {
            opacity: 0.3,
            transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
            offset: 1,
          },
        ],
        { duration: 1150, easing: "cubic-bezier(0.55, 0, 0.75, 0.2)" },
      )
      .finished.then(done);
  }

  updateCount(bump = false) {
    const count = this.notes.filter((note) => note.text).length + this.shots;
    const badge = this.$(".s-count");
    badge.textContent = String(count);
    this.sendButton.disabled = count === 0;
    this.sendButton.setAttribute(
      "aria-label",
      `Send ${count} item${count === 1 ? "" : "s"}`,
    );
    if (bump && !reduceMotion()) {
      badge.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.45)" }, { transform: "scale(1)" }],
        { duration: 420, easing: SPRING },
      );
    }
  }

  /* ---- sending ---- */

  morph(change) {
    const before = this.dock.getBoundingClientRect().width;
    change();
    const after = this.dock.getBoundingClientRect().width;
    if (reduceMotion()) return;
    this.dock.setAttribute("data-morphing", "");
    this.dock
      .animate([{ width: `${before}px` }, { width: `${after}px` }], {
        duration: 460,
        easing: SPRING,
      })
      .finished.then(() => this.dock.removeAttribute("data-morphing"));
  }

  send() {
    if (this.bubble) this.closeBubble(true);
    this.use(null);
    const notes = this.notes.filter((note) => note.text).length;
    const total = notes + this.shots;
    if (!total) return;

    const done = this.$(".s-done");
    done.innerHTML = `${ICONS.check}Sent ${total} ${total === 1 ? "note" : "notes"}. Thanks!`;
    this.morph(() => this.dock.setAttribute("data-sent", ""));

    [...this.notes].reverse().forEach((note, i) =>
      setTimeout(() => this.removeNote(note), i * 70),
    );
    this.shots = 0;

    setTimeout(() => {
      this.morph(() => this.dock.removeAttribute("data-sent"));
      this.updateCount();
    }, 2200);
  }
}

customElements.define("feedback-studio", FeedbackStudio);

/* ------------------------------------------------------------------ */
/* Theme knobs for the studio, made for a specimen's controls slot     */
/* ------------------------------------------------------------------ */

const ACCENTS = [
  ["Iris", "#5b5bd6"],
  ["Tomato", "#e54d2e"],
  ["Grass", "#2b9a66"],
  ["Pink", "#d6409f"],
];

const SHAPES = [
  ["Sharp", "3px", '<rect x="3" y="3" width="10" height="10" rx="1"/>'],
  ["Soft", "12px", '<rect x="3" y="3" width="10" height="10" rx="3.5"/>'],
  ["Round", "20px", '<circle cx="8" cy="8" r="5.5"/>'],
];

const SURFACES = {
  dark: ["#17181c", "#f4f4f6"],
  light: ["#ffffff", "#17181c"],
};

class FeedbackTheme extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: "open" });
    this.state = { accent: ACCENTS[0][1], radius: SHAPES[1][1], surface: "dark" };
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: flex;
          align-items: center;
          gap: 4px;
          color: var(--muted-color, #5c6470);
        }

        .group {
          display: flex;
          align-items: center;
          gap: 2px;
        }

        .sep {
          width: 1px;
          height: 16px;
          margin: 0 6px;
          background: var(--line-color, #e2e5e9);
        }

        button {
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          padding: 0;
          border: 0;
          border-radius: 6px;
          background: none;
          color: inherit;
          cursor: pointer;
        }

        button:hover {
          color: var(--heading-color, #16191d);
          background: color-mix(in oklab, currentColor 10%, transparent);
        }

        button:focus-visible {
          outline: 2px solid var(--accent-color, #1d4ed8);
          outline-offset: 1px;
        }

        button[aria-pressed="true"] {
          color: var(--heading-color, #16191d);
        }

        .swatch i {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--c);
          box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
          transition: transform 0.2s ${GLIDE};
        }

        .swatch[aria-pressed="true"] i {
          box-shadow:
            0 0 0 2px var(--background-color, #fff),
            0 0 0 3.5px var(--c);
          transform: scale(0.86);
        }

        @media (max-width: 595px) {
          .sep {
            margin: 0 2px;
          }
        }
      </style>
      <div class="group" role="group" aria-label="Accent">
        ${ACCENTS.map(
          ([name, color]) =>
            `<button class="swatch" type="button" data-accent="${color}" aria-label="${name} accent" style="--c:${color}"><i></i></button>`,
        ).join("")}
      </div>
      <span class="sep" aria-hidden="true"></span>
      <div class="group" role="group" aria-label="Corners">
        ${SHAPES.map(
          ([name, radius, shape]) =>
            `<button type="button" data-radius="${radius}" aria-label="${name} corners">${icon(shape, 15)}</button>`,
        ).join("")}
      </div>
      <span class="sep" aria-hidden="true"></span>
      <button type="button" data-surface aria-label="Light widget" aria-pressed="false">
        ${icon('<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>', 15)}
      </button>
    `;

    this.shadowRoot.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.accent) this.state.accent = button.dataset.accent;
      if (button.dataset.radius) this.state.radius = button.dataset.radius;
      if (button.hasAttribute("data-surface")) {
        this.state.surface = this.state.surface === "dark" ? "light" : "dark";
      }
      this.apply();
    });
    this.apply();
  }

  /** Set the variables on the specimen, so a reset demo keeps them. */
  apply() {
    const target = this.closest("demo-specimen") || this.parentElement;
    const [surface, ink] = SURFACES[this.state.surface];
    target.style.setProperty("--fb-accent", this.state.accent);
    target.style.setProperty("--fb-radius", this.state.radius);
    target.style.setProperty("--fb-surface", surface);
    target.style.setProperty("--fb-ink", ink);

    for (const button of this.shadowRoot.querySelectorAll("button")) {
      const on =
        button.dataset.accent === this.state.accent ||
        button.dataset.radius === this.state.radius ||
        (button.hasAttribute("data-surface") && this.state.surface === "light");
      button.setAttribute("aria-pressed", String(on));
    }
  }
}

customElements.define("feedback-theme", FeedbackTheme);

/* ------------------------------------------------------------------ */
/* 04: where a note goes after it leaves the page                      */
/* ------------------------------------------------------------------ */

const FLOW_NODES = [
  ["site", "Your site", "Widget open", "chat", "", "The feedback widget sends the note, with its screenshot and context."],
  ["api", "Backend", "/feedback", "server", "", "Your backend checks the note and stores it."],
  ["db", "Database", "127 notes", "database", "", "Every note is kept, whatever happens to it next."],
  ["tracker", "GitHub", "Issues", "issue", "lane-a", "A webhook opens an issue in GitHub or Jira, with the note and screenshot attached."],
  ["team", "Your team", "Triage", "team", "lane-a", "Your team picks the issue up and fixes it."],
  ["agent", "Agent", "Waiting", "agent", "lane-b", "An agentic coding stack reads the note, reproduces the bug and writes the fix."],
  ["pr", "Pull request", "None open", "pull", "lane-b", "The agent opens a pull request, and checks run on it."],
  ["deploy", "Deploy", "v2.4.0", "deploy", "", "The deploy closes the issue and ties the release back to the note."],
];

// [wire, from, to, lane]
const FLOW_WIRES = [
  ["send", "site", "api", ""],
  ["store", "api", "db", ""],
  ["sync", "db", "tracker", "lane-a"],
  ["assign", "tracker", "team", "lane-a"],
  ["shipA", "team", "deploy", "lane-a"],
  ["task", "db", "agent", "lane-b"],
  ["open", "agent", "pr", "lane-b"],
  ["shipB", "pr", "deploy", "lane-b"],
  ["loop", "deploy", "site", ""],
];

const FLOW_ICONS = {
  chat: ICONS.chat,
  server: icon('<rect x="2.5" y="2.5" width="11" height="4.5" rx="1.25"/><rect x="2.5" y="9" width="11" height="4.5" rx="1.25"/><path d="M5 4.75h.01M5 11.25h.01"/>'),
  database: icon('<ellipse cx="8" cy="4" rx="5" ry="1.75"/><path d="M3 4v8c0 1 2.2 1.75 5 1.75s5-.75 5-1.75V4"/><path d="M3 8c0 1 2.2 1.75 5 1.75S13 9 13 8"/>'),
  issue: icon('<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.25"/>'),
  team: icon('<circle cx="6" cy="5.5" r="2.25"/><path d="M2 13c0-2.2 1.8-3.5 4-3.5s4 1.3 4 3.5"/><path d="M10.5 3.4a2.2 2.2 0 010 4.2M12 9.6c1.2.5 2 1.6 2 3.4"/>'),
  agent: icon('<path d="M7 2.5l1.3 3.2 3.2 1.3-3.2 1.3L7 11.5 5.7 8.3 2.5 7l3.2-1.3z"/><path d="M12 10.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>'),
  pull: icon('<circle cx="4.5" cy="3.5" r="1.5"/><circle cx="4.5" cy="12.5" r="1.5"/><circle cx="11.5" cy="12.5" r="1.5"/><path d="M4.5 5v6M11.5 11V6.5a2 2 0 00-2-2h-2M9 3L7.5 4.5 9 6"/>'),
  deploy: icon('<path d="M8 10.5v-8M4.75 5.75L8 2.5l3.25 3.25"/><path d="M2.5 10.5v3h11v-3"/>'),
};

// In auto mode the routes take turns
const AUTO_ROUTES = ["github", "agent", "jira", "agent"];
const STOP = Symbol("stop");
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const r1 = (n) => Math.round(n * 10) / 10;

/** A path through *points* with rounded corners. */
function rounded(points, radius = 10) {
  let d = `M${r1(points[0][0])} ${r1(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const r = Math.min(radius, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
    const ax = x - Math.sign(x - px) * r;
    const ay = y - Math.sign(y - py) * r;
    const bx = x + Math.sign(nx - x) * r;
    const by = y + Math.sign(ny - y) * r;
    d += `L${r1(ax)} ${r1(ay)}Q${r1(x)} ${r1(y)} ${r1(bx)} ${r1(by)}`;
  }
  const [lx, ly] = points.at(-1);
  return `${d}L${r1(lx)} ${r1(ly)}`;
}

// Curves between two points, leaving and arriving horizontally (h),
// vertically (v), or turning a corner (vh: leave vertically, arrive
// horizontally; hv: the other way round)
const curve = {
  h: ([x1, y1], [x2, y2]) => {
    const m = r1((x1 + x2) / 2);
    return `M${r1(x1)} ${r1(y1)}C${m} ${r1(y1)} ${m} ${r1(y2)} ${r1(x2)} ${r1(y2)}`;
  },
  v: ([x1, y1], [x2, y2]) => {
    const m = r1((y1 + y2) / 2);
    return `M${r1(x1)} ${r1(y1)}C${r1(x1)} ${m} ${r1(x2)} ${m} ${r1(x2)} ${r1(y2)}`;
  },
  vh: ([x1, y1], [x2, y2]) => `M${r1(x1)} ${r1(y1)}Q${r1(x1)} ${r1(y2)} ${r1(x2)} ${r1(y2)}`,
  hv: ([x1, y1], [x2, y2]) => `M${r1(x1)} ${r1(y1)}Q${r1(x2)} ${r1(y1)} ${r1(x2)} ${r1(y2)}`,
};

// Wide enough for the six-column layout; matches the @container query
const FLOW_WIDE = 620;

class FeedbackFlow extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.render();
    this.token = 0;
    this.round ??= 0;
    this.waiters = [];
    this.onScreen = false;

    this.resizer = new ResizeObserver(() => this.layout());
    this.resizer.observe(this.$flow);
    document.fonts?.ready.then(() => this.layout());

    this.watcher = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.wake();
    });
    this.watcher.observe(this);
    this.wake = this.wake.bind(this);
    document.addEventListener("visibilitychange", this.wake);

    // The route picker lives in the specimen's header and outlasts a reset
    this.specimen = this.closest("demo-specimen");
    this.onRoute = (event) => this.pick(event.detail);
    this.specimen?.addEventListener("feedback-route", this.onRoute);
    this.pick(this.specimen?.dataset.route || "auto");
  }

  disconnectedCallback() {
    this.token++;
    this.resizer.disconnect();
    this.watcher.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    this.specimen?.removeEventListener("feedback-route", this.onRoute);
    this.waiters.splice(0).forEach((resolve) => resolve());
  }

  render() {
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>${FeedbackFlow.css}</style>
      <div class="wrap" role="figure" aria-label="A feedback note goes from the widget to the backend and database. From there it either opens an issue in GitHub or Jira for your team, or goes to a coding agent that opens a pull request. Both end in a deploy that brings the fix back to the page.">
        <div class="flow">
          <svg class="wires" aria-hidden="true">
            <defs>
              <marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M1.5 1.5L6.5 4 1.5 6.5"/>
              </marker>
            </defs>
            ${FLOW_WIRES.map(([name, , , lane]) => `<path class="wire ${lane}" data-wire="${name}" marker-end="url(#tip)"/>`).join("")}
            ${FLOW_WIRES.map(([name, , , lane]) => `<path class="trail ${lane}" data-trail="${name}"/>`).join("")}
            <text class="loop-label">the fix lands where it was reported</text>
            <g class="packet" style="display: none"><circle class="halo" r="9"/><circle class="dot" r="4"/></g>
          </svg>
          ${FLOW_NODES.map(
            ([name, title, status, glyph, lane, about]) => `
              <div class="node ${lane}" data-node="${name}" title="${about}">
                <span class="icon">${FLOW_ICONS[glyph]}</span>
                <span class="text">
                  <span class="title">${title}</span>
                  <span class="status">${status}</span>
                </span>
              </div>`,
          ).join("")}
        </div>
      </div>
    `;
    const root = this.shadowRoot;
    this.$wrap = root.querySelector(".wrap");
    this.$flow = root.querySelector(".flow");
    this.$svg = root.querySelector("svg");
    this.$packet = root.querySelector(".packet");
    this.$label = root.querySelector(".loop-label");
    this.nodes = {};
    this.statuses = {};
    this.idle = {};
    for (const [name, , status] of FLOW_NODES) {
      this.nodes[name] = root.querySelector(`[data-node="${name}"]`);
      this.statuses[name] = this.nodes[name].querySelector(".status");
      this.idle[name] = status;
    }
    this.wires = {};
    this.trails = {};
    for (const [name] of FLOW_WIRES) {
      this.wires[name] = root.querySelector(`[data-wire="${name}"]`);
      this.trails[name] = root.querySelector(`[data-trail="${name}"]`);
    }
  }

  /* -------------------------------- layout -------------------------------- */

  layout() {
    const box = this.$flow.getBoundingClientRect();
    if (!box.width) return;
    const w = box.width;
    const h = box.height;
    this.$svg.setAttribute("viewBox", `0 0 ${r1(w)} ${r1(h)}`);
    this.$svg.setAttribute("width", r1(w));
    this.$svg.setAttribute("height", r1(h));

    const at = {};
    for (const [name, node] of Object.entries(this.nodes)) {
      const b = node.getBoundingClientRect();
      const l = b.left - box.left;
      const t = b.top - box.top;
      at[name] = { l, t, r: l + b.width, b: t + b.height, cx: l + b.width / 2, cy: t + b.height / 2 };
    }
    const { site, api, db, tracker, team, agent, pr, deploy } = at;
    const right = (n) => [n.r, n.cy];
    const left = (n) => [n.l, n.cy];
    const top = (n) => [n.cx, n.t];
    const bottom = (n) => [n.cx, n.b];

    let paths;
    if (this.$wrap.clientWidth >= FLOW_WIDE) {
      const floor = Math.max(agent.b, pr.b) + 18;
      const lane = w - 7;
      paths = {
        send: curve.h(right(site), left(api)),
        store: curve.h(right(api), left(db)),
        sync: curve.vh(top(db), left(tracker)),
        assign: curve.h(right(tracker), left(team)),
        shipA: curve.hv(right(team), top(deploy)),
        task: curve.vh(bottom(db), left(agent)),
        open: curve.h(right(agent), left(pr)),
        shipB: curve.hv(right(pr), bottom(deploy)),
        loop: rounded([right(deploy), [lane, deploy.cy], [lane, floor], [site.cx, floor], bottom(site)], 12),
      };
      this.$label.setAttribute("x", r1((site.cx + agent.l) / 2));
      this.$label.setAttribute("y", r1(floor - 7));
      this.$label.style.display = "";
    } else {
      paths = {
        send: curve.h(right(site), left(api)),
        store: curve.v(bottom(api), top(db)),
        sync: curve.v(bottom(db), top(tracker)),
        assign: curve.v(bottom(tracker), top(team)),
        shipA: curve.v(bottom(team), top(deploy)),
        task: curve.v(bottom(db), top(agent)),
        open: curve.v(bottom(agent), top(pr)),
        shipB: curve.v(bottom(pr), top(deploy)),
        loop: rounded([left(deploy), [7, deploy.cy], [7, site.cy], left(site)], 10),
      };
      this.$label.style.display = "none";
    }
    for (const [name, d] of Object.entries(paths)) {
      this.wires[name].setAttribute("d", d);
      this.trails[name].setAttribute("d", d);
    }
  }

  /* ------------------------------- the story ------------------------------ */

  pick(route) {
    this.lock = route === "auto" ? null : route;
    this.restart();
  }

  restart() {
    this.token++;
    this.waiters.splice(0).forEach((resolve) => resolve());
    this.clear();
    this.run(this.token);
  }

  async run(token) {
    try {
      for (;;) {
        const route = this.lock || AUTO_ROUTES[this.round % AUTO_ROUTES.length];
        await this.story(route, this.round, token);
        this.round++;
      }
    } catch (error) {
      if (error !== STOP) throw error;
    }
  }

  async story(route, n, token) {
    const wait = (ms) => this.wait(ms, token);
    const travel = (wire, ms) => this.travel(wire, ms, token);
    const issue = 482 + n * 2;
    const version = `v2.4.${n + 1}`;

    this.route(route);
    await wait(500);

    this.light("site", "Note sent");
    await wait(450);
    await travel("send", 650);
    this.light("api", "201 Created");
    await wait(350);
    await travel("store", 650);
    this.light("db", `${128 + n} notes`);
    await wait(550);

    if (route === "agent") {
      await travel("task", 850);
      this.light("agent", "Reading note");
      for (const step of ["Reproducing", "Writing fix", "Tests pass ✓"]) {
        await wait(700);
        this.say("agent", step);
      }
      await wait(600);
      await travel("open", 650);
      this.light("pr", `#${issue + 1} open`);
      await wait(800);
      this.say("pr", "Checks ✓");
      await wait(700);
      this.say("pr", "Merged");
      await wait(450);
      await travel("shipB", 800);
    } else {
      await travel("sync", 850);
      this.light("tracker", route === "github" ? `#${issue} opened` : `TAL-${issue - 300}`);
      await wait(900);
      await travel("assign", 650);
      this.light("team", "Picked up");
      await wait(900);
      this.say("team", "Fix merged");
      await wait(500);
      await travel("shipA", 800);
    }

    this.light("deploy", "Rolling out");
    await wait(900);
    this.say("deploy", `${version} live`);
    await wait(500);
    await travel("loop", 1400);
    this.light("site", "Fixed ✓");
    await wait(2600);
    this.clear();
    await wait(700);
  }

  route(route) {
    this.dataset.route = route;
    if (route !== "agent") {
      this.nodes.tracker.querySelector(".title").textContent = route === "github" ? "GitHub" : "Jira";
    }
    this.specimen?.dispatchEvent(new CustomEvent("feedback-route-live", { detail: route }));
  }

  /** Make *name* the active node, and keep it marked as visited. */
  light(name, status) {
    for (const node of Object.values(this.nodes)) node.classList.remove("lit");
    const node = this.nodes[name];
    node.classList.add("lit", "done");
    if (status) this.say(name, status);
    if (!reduceMotion()) {
      node.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }],
        { duration: 420, easing: SPRING },
      );
    }
  }

  say(name, text) {
    const status = this.statuses[name];
    if (status.textContent === text) return;
    if (reduceMotion() || !this.isConnected) {
      status.textContent = text;
      return;
    }
    status
      .animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-4px)" }], {
        duration: 130,
        easing: "ease-in",
      })
      .finished.then(() => {
        status.textContent = text;
        status.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], {
          duration: 220,
          easing: GLIDE,
        });
      });
  }

  clear() {
    this.$packet.style.display = "none";
    for (const node of Object.values(this.nodes)) node.classList.remove("lit", "done");
    for (const trail of Object.values(this.trails)) trail.classList.remove("on");
    for (const [name, status] of Object.entries(this.idle)) this.say(name, status);
  }

  /** Send the packet along *wire*, drawing the wire lit behind it. */
  async travel(wire, ms, token) {
    const path = this.wires[wire];
    const trail = this.trails[wire];
    trail.classList.add("on");
    if (reduceMotion()) {
      trail.style.strokeDasharray = "none";
      await this.wait(ms * 0.8, token);
      return;
    }
    this.$packet.style.display = "";
    await new Promise((resolve) => {
      const start = performance.now();
      const frame = (now) => {
        if (token !== this.token) return resolve();
        const t = Math.min(1, (now - start) / ms);
        const length = path.getTotalLength();
        const point = path.getPointAtLength(ease(t) * length);
        this.$packet.setAttribute("transform", `translate(${r1(point.x)} ${r1(point.y)})`);
        trail.style.strokeDasharray = `${length}`;
        trail.style.strokeDashoffset = `${length * (1 - ease(t))}`;
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    this.check(token);
    this.$packet.style.display = "none";
    trail.style.strokeDasharray = "none";
  }

  /** Wait *ms*, then for as long as the diagram is off screen. */
  async wait(ms, token) {
    await new Promise((resolve) => setTimeout(resolve, ms));
    this.check(token);
    while (!this.onScreen || document.hidden) {
      await new Promise((resolve) => this.waiters.push(resolve));
      this.check(token);
    }
  }

  wake() {
    if (this.onScreen && !document.hidden) this.waiters.splice(0).forEach((resolve) => resolve());
  }

  check(token) {
    if (token !== this.token) throw STOP;
  }

  static css = `
    :host {
      --_page: var(--background-color, #fff);
      --_ink: var(--heading-color, #16191d);
      --_muted: var(--muted-color, #5c6470);
      --_line: var(--line-color, #e2e5e9);
      --_accent: var(--accent-color, #1d4ed8);
      --_wire: color-mix(in oklab, var(--_muted) 45%, var(--_page));
      --_tint: color-mix(in oklab, var(--_muted) 11%, var(--_page));

      display: block;
      min-height: 340px;
      color: var(--_ink);
      font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
    }

    @media (prefers-color-scheme: dark) {
      :host {
        --_page: var(--background-color, #16191d);
        --_ink: var(--heading-color, #f0f2f4);
        --_muted: var(--muted-color, #98a1ad);
        --_line: var(--line-color, #2f353d);
        --_accent: var(--accent-color, #93b4ff);
      }
    }

    * {
      box-sizing: border-box;
    }

    .wrap {
      height: 100%;
      min-height: inherit;
      container-type: inline-size;
    }

    /* Narrow: two columns, top to bottom; the loop runs up the left edge */
    .flow {
      position: relative;
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-areas:
        "site api"
        "db db"
        "tracker agent"
        "team pr"
        "deploy deploy";
      align-content: center;
      gap: 18px 12px;
      height: 100%;
      min-height: inherit;
      padding-left: 18px;
    }

    .wires {
      position: absolute;
      inset: 0;
      overflow: visible;
      pointer-events: none;
    }

    .wire,
    .trail {
      fill: none;
      transition: opacity 0.4s;
    }

    .wire {
      stroke: var(--_wire);
      stroke-width: 1.5;
    }

    .wire[data-wire="loop"] {
      stroke-dasharray: 3 4;
    }

    marker path {
      fill: none;
      stroke: var(--_wire);
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .trail {
      stroke: var(--_accent);
      stroke-width: 2;
      stroke-linecap: round;
      opacity: 0;
      transition: opacity 0.6s;
    }

    .trail.on {
      opacity: 0.9;
      transition: none;
    }

    .packet .dot {
      fill: var(--_accent);
    }

    .packet .halo {
      fill: var(--_accent);
      opacity: 0.2;
    }

    .loop-label {
      fill: var(--_muted);
      font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
      font-size: 10.5px;
      text-anchor: middle;
    }

    .node {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      padding: 8px 10px;
      border: 1px solid var(--_line);
      border-radius: 10px;
      background: var(--_page);
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
      cursor: default;
      transition:
        border-color 0.3s,
        box-shadow 0.3s,
        opacity 0.4s;
    }

    .node[data-node="site"] { grid-area: site; }
    .node[data-node="api"] { grid-area: api; }
    .node[data-node="db"] { grid-area: db; }
    .node[data-node="tracker"] { grid-area: tracker; }
    .node[data-node="team"] { grid-area: team; }
    .node[data-node="agent"] { grid-area: agent; }
    .node[data-node="pr"] { grid-area: pr; }
    .node[data-node="deploy"] { grid-area: deploy; }

    .node[data-node="db"],
    .node[data-node="deploy"] {
      justify-self: center;
      width: calc(50% - 6px);
    }

    .icon {
      display: grid;
      flex: none;
      place-items: center;
      width: 26px;
      height: 26px;
      border-radius: 7px;
      background: var(--_tint);
      color: var(--_muted);
      transition:
        background-color 0.3s,
        color 0.3s;
    }

    .text {
      display: grid;
      min-width: 0;
    }

    .title {
      overflow: hidden;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.35;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .status {
      overflow: hidden;
      color: var(--_muted);
      font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
      font-size: 10.5px;
      line-height: 1.45;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .node.done {
      border-color: color-mix(in oklab, var(--_accent) 35%, var(--_line));
    }

    .node.lit {
      border-color: color-mix(in oklab, var(--_accent) 70%, var(--_line));
      box-shadow: 0 0 0 3px color-mix(in oklab, var(--_accent) 16%, transparent);
    }

    .node.done .icon {
      background: color-mix(in oklab, var(--_accent) 14%, var(--_page));
      color: var(--_accent);
    }

    /* The route not taken steps back */
    :host([data-route="agent"]) .lane-a,
    :host([data-route="github"]) .lane-b,
    :host([data-route="jira"]) .lane-b {
      opacity: 0.35;
    }

    /* Smallest phones: the labels need the room more than the icons */
    @container (max-width: 289px) {
      .icon {
        display: none;
      }

      .node {
        padding: 8px;
      }
    }

    /* Wide: six columns, the two routes above and below the trunk */
    @container (min-width: ${FLOW_WIDE}px) {
      .flow {
        grid-template-columns: repeat(6, minmax(0, 1fr));
        grid-template-areas:
          ". . . tracker team ."
          "site api db . . deploy"
          ". . . agent pr .";
        gap: 26px 22px;
        padding: 0 18px 30px 0;
      }

      .node {
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        padding: 9px 10px 8px;
      }

      .node[data-node="db"],
      .node[data-node="deploy"] {
        justify-self: stretch;
        width: auto;
      }

      .icon {
        width: 24px;
        height: 24px;
      }

      .text {
        width: 100%;
      }
    }
  `;
}

customElements.define("feedback-flow", FeedbackFlow);

/* ------------------------------------------------------------------ */
/* Route picker for the flow, made for a specimen's controls slot      */
/* ------------------------------------------------------------------ */

const FLOW_ROUTES = [
  ["auto", "Auto"],
  ["github", "GitHub"],
  ["jira", "Jira"],
  ["agent", "Agent"],
];

class FeedbackRoute extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: flex;
          align-items: center;
          gap: 2px;
          color: var(--muted-color, #5c6470);
        }

        button {
          position: relative;
          display: inline-flex;
          align-items: center;
          height: 28px;
          padding: 0 9px;
          border: 0;
          border-radius: 6px;
          background: none;
          color: inherit;
          cursor: pointer;
          font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
          font-size: 12px;
        }

        button:hover {
          color: var(--heading-color, #16191d);
          background: color-mix(in oklab, currentColor 8%, transparent);
        }

        button:focus-visible {
          outline: 2px solid var(--accent-color, #1d4ed8);
          outline-offset: 1px;
        }

        button[aria-pressed="true"] {
          color: var(--heading-color, #16191d);
          background: color-mix(in oklab, currentColor 10%, transparent);
        }

        /* Which route auto mode is on right now: a short bar under the label */
        i {
          position: absolute;
          bottom: 3px;
          left: calc(50% - 7px);
          width: 14px;
          height: 2px;
          border-radius: 1px;
          background: var(--accent-color, #1d4ed8);
          opacity: 0;
          transform: scaleX(0.4);
          transition: opacity 0.3s, transform 0.3s ${GLIDE};
        }

        button.live i {
          opacity: 1;
          transform: none;
        }
      </style>
      ${FLOW_ROUTES.map(
        ([route, label]) =>
          `<button type="button" data-route="${route}" aria-pressed="false">${route === "auto" ? "" : "<i></i>"}${label}</button>`,
      ).join("")}
    `;

    this.specimen = this.closest("demo-specimen") || this.parentElement;
    this.shadowRoot.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      this.specimen.dataset.route = button.dataset.route;
      this.specimen.dispatchEvent(new CustomEvent("feedback-route", { detail: button.dataset.route }));
      this.sync();
    });
    this.specimen.addEventListener("feedback-route-live", (event) => this.sync(event.detail));
    // The flow may have started before this picker was defined
    this.sync(this.specimen.querySelector("feedback-flow")?.dataset.route);
  }

  sync(live = this.live) {
    this.live = live;
    const picked = this.specimen.dataset.route || "auto";
    for (const button of this.shadowRoot.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.route === picked));
      button.classList.toggle("live", picked === "auto" && button.dataset.route === live);
    }
  }
}

customElements.define("feedback-route", FeedbackRoute);

/* ------------------------------------------------------------------ */
/* A2UI: a tiny renderer for the agent's messages                      */
/* ------------------------------------------------------------------ */

/*
 * Renders A2UI v1.0 messages (createSurface, updateComponents,
 * updateDataModel, deleteSurface) into an element, and turns button presses
 * into "action" messages. Components come from the basic catalog (Column,
 * Row, Text, Card, Button, Divider, CheckBox) plus a few Tally adds to its
 * own catalog: Title, Thinking, Step, StatPreview and Progress. The agent can
 * only use what the catalog offers; the app decides how each one looks.
 */

const A2UI_VERSION = "1.0";
const TALLY_CATALOG = "https://tally.app/a2ui/catalog.json";

const pointer = (path) =>
  path
    .split("/")
    .slice(1)
    .map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));

function readPath(data, path) {
  return pointer(path).reduce((value, key) => value?.[key], data);
}

function writePath(data, path, value) {
  const keys = pointer(path);
  if (!keys.length) return value;
  let target = data;
  for (const key of keys.slice(0, -1)) target = target[key] ??= {};
  if (value === null) delete target[keys.at(-1)];
  else target[keys.at(-1)] = value;
  return data;
}

const A2UI_ICONS = {
  check: icon('<path d="M4 8.5l2.5 2.5 5.5-6"/>', 12),
};

const A2UI_CATALOG = {
  Column: {
    create: () => document.createElement("div"),
    update(el, p) {
      el.className = "a-col";
      el.dataset.align = p.align || "stretch";
    },
    children: "children",
  },
  Row: {
    create: () => document.createElement("div"),
    update(el, p) {
      el.className = "a-row";
      el.dataset.justify = p.justify || "start";
      el.dataset.align = p.align || "center";
    },
    children: "children",
  },
  Text: {
    create: () => document.createElement("p"),
    update(el, p) {
      el.className = `a-text ${p.variant || "body"}`;
      el.textContent = p.text ?? "";
    },
  },
  Title: {
    create: () => document.createElement("p"),
    update(el, p) {
      el.className = "a-title";
      el.textContent = p.text ?? "";
    },
  },
  Card: {
    create: () => document.createElement("div"),
    update(el) {
      el.className = "a-card";
    },
    child: "child",
  },
  Divider: {
    create: () => document.createElement("hr"),
    update(el) {
      el.className = "a-divider";
    },
  },
  Button: {
    create(p, r, id) {
      const el = document.createElement("button");
      el.type = "button";
      el.addEventListener("click", () => r.press(id));
      return el;
    },
    update(el, p) {
      el.className = `a-btn ${p.variant || "default"}`;
    },
    child: "child",
  },
  CheckBox: {
    create(p, r, id) {
      const el = document.createElement("label");
      el.className = "a-check";
      el.innerHTML = `<input type="checkbox"><span></span>`;
      el.firstChild.addEventListener("change", (event) => r.bind(id, "value", event.target.checked));
      return el;
    },
    update(el, p) {
      el.firstChild.checked = Boolean(p.value);
      el.lastChild.textContent = p.label ?? "";
    },
  },
  Thinking: {
    create() {
      const el = document.createElement("div");
      el.innerHTML = `<span class="a-think-dot">${A2UI_ICONS.check}</span><span class="a-think-text"></span>`;
      return el;
    },
    update(el, p) {
      el.className = `a-think${p.done ? " done" : ""}`;
      el.lastChild.textContent = p.text ?? "";
    },
  },
  Step: {
    create() {
      const el = document.createElement("div");
      el.innerHTML = `<span class="a-step-mark">${A2UI_ICONS.check}</span><span class="a-step-label"></span>`;
      return el;
    },
    update(el, p, prev) {
      const state = p.state || "pending";
      el.className = "a-step";
      el.dataset.state = state;
      el.lastChild.textContent = p.label ?? "";
      if (state === "done" && prev && prev.state !== "done" && !reduceMotion()) {
        el.firstChild.animate([{ transform: "scale(0.4)" }, { transform: "scale(1)" }], {
          duration: 380,
          easing: SPRING,
        });
      }
    },
  },
  StatPreview: {
    create() {
      const el = document.createElement("div");
      el.innerHTML = statCard(0);
      return el;
    },
    update(el, p, prev) {
      el.className = `a-preview design-${p.design || "current"}`;
      if (prev && prev.design !== p.design && !reduceMotion()) {
        el.firstElementChild.animate(
          [{ opacity: 0.2, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
          { duration: 320, easing: GLIDE },
        );
      }
    },
  },
  Progress: {
    create() {
      const el = document.createElement("div");
      el.innerHTML = `<span class="a-progress-label"></span><span class="a-progress-track"><i></i></span>`;
      return el;
    },
    update(el, p) {
      el.className = "a-progress";
      el.firstChild.textContent = p.label ?? "";
      el.querySelector("i").style.width = `${Math.round((p.value || 0) * 100)}%`;
    },
  },
};

class A2UISurface {
  constructor(mount, { onAction, onData }) {
    this.mount = mount;
    this.onAction = onAction;
    this.onData = onData;
    this.reset();
  }

  reset() {
    this.id = null;
    this.components = new Map();
    this.data = {};
    this.cache = new Map();
    this.mount.replaceChildren();
  }

  /** Apply one message from the agent. */
  apply(message) {
    const [[type, body]] = Object.entries(message).filter(([key]) => key !== "version");
    if (type === "createSurface") {
      this.reset();
      this.id = body.surfaceId;
      this.data = structuredClone(body.dataModel || {});
      for (const component of body.components || []) this.components.set(component.id, component);
    } else if (type === "updateComponents") {
      for (const component of body.components) this.components.set(component.id, component);
    } else if (type === "updateDataModel") {
      this.data = writePath(this.data, body.path || "/", body.value);
      this.onData?.(body.path);
    } else if (type === "deleteSurface") {
      this.reset();
      return;
    }
    this.render();
  }

  resolve(value) {
    return value && typeof value === "object" && "@path" in value ? readPath(this.data, value["@path"]) : value;
  }

  render() {
    if (!this.components.has("root")) return;
    const root = this.node("root");
    if (this.mount.firstChild !== root) this.mount.replaceChildren(root);
  }

  node(id) {
    const def = this.components.get(id);
    const kind = def && A2UI_CATALOG[def.component];
    if (!kind) return document.createComment(`unknown component ${id}`);

    const props = {};
    for (const [key, value] of Object.entries(def)) {
      if (!["id", "component", "children", "child", "action"].includes(key)) props[key] = this.resolve(value);
    }
    let cached = this.cache.get(id);
    const fresh = !cached || cached.component !== def.component;
    if (fresh) {
      cached = { component: def.component, el: kind.create(props, this, id), props: null };
      this.cache.set(id, cached);
    }
    kind.update(cached.el, props, cached.props);
    cached.props = props;

    const kids = kind.children ? def.children || [] : kind.child && def.child ? [def.child] : [];
    if (kids.length) {
      const nodes = kids.map((kid) => this.node(kid));
      const same = nodes.length === cached.el.childNodes.length && nodes.every((n, i) => cached.el.childNodes[i] === n);
      if (!same) cached.el.replaceChildren(...nodes);
    }
    if (fresh && this.mount.isConnected && !reduceMotion()) {
      requestAnimationFrame(() => {
        if (!cached.el.isConnected) return;
        cached.el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
          duration: 300,
          easing: GLIDE,
        });
      });
    }
    return cached.el;
  }

  /** A two-way bound input changed: write it to the data model. */
  bind(id, prop, value) {
    const binding = this.components.get(id)?.[prop];
    if (binding && typeof binding === "object" && "@path" in binding) {
      this.data = writePath(this.data, binding["@path"], value);
      this.render();
      this.onData?.(binding["@path"]);
    }
  }

  /** A button was pressed: send its action back to the agent. */
  press(id) {
    const event = this.components.get(id)?.action?.event;
    if (!event) return;
    const context = Object.fromEntries(
      Object.entries(event.context || {}).map(([key, value]) => [key, this.resolve(value)]),
    );
    this.onAction?.({
      version: A2UI_VERSION,
      action: {
        name: event.name,
        surfaceId: this.id,
        sourceComponentId: id,
        timestamp: new Date().toISOString(),
        context,
      },
    });
  }
}

/* ------------------------------------------------------------------ */
/* 05: the agent answers in the same panel                             */
/* ------------------------------------------------------------------ */

// What each stat card can show in the redesigns
const STATS = [
  { dir: "up", tone: "good", change: "12.4%", spark: [31, 34, 33, 38, 36, 41, 40, 43, 42, 45, 44, 48], goal: 88, goalText: "88% of target" },
  { dir: "down", tone: "good", change: "8.1%", spark: [9, 8.6, 9.1, 8.2, 8.4, 7.9, 8.1, 7.6, 7.8, 7.4, 7.5, 6.9], goal: 77, goalText: "77% of limit" },
  { dir: "up", tone: "bad", change: "21%", spark: [0.6, 0.7, 0.65, 0.8, 0.75, 0.9, 0.85, 0.95, 1, 0.98, 1.05, 1.2], goal: 122, goalText: "122% of limit" },
];

function sparkline(values) {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) => `${r1((i / (values.length - 1)) * 56 + 2)},${r1(18 - ((v - min) / span) * 14)}`)
    .join(" ");
  return `<svg class="spark" viewBox="0 0 60 20" aria-hidden="true"><polyline points="${points}"/></svg>`;
}

/** The extra parts a stat card needs for the proposed designs. */
function statExtras(i) {
  const s = STATS[i];
  return `
    <span class="trend"><span class="chip ${s.tone}">${s.dir === "up" ? "▲" : "▼"} ${s.change}</span><span class="vs">vs Nov</span></span>
    ${sparkline(s.spark).replace('class="spark"', `class="spark ${s.tone}"`)}
    <span class="goal ${s.goal > 100 ? "bad" : s.goal > 85 && s.tone === "good" ? "good" : "warn"}"><i style="--v:${Math.min(s.goal, 100)}%"></i><span>${s.goalText}</span></span>`;
}

function statCard(i) {
  return `<article class="stat"><span class="stat-label">Revenue</span><strong class="stat-value">$48,210</strong><span class="delta up">+12.4%</span>${statExtras(i)}</article>`;
}

const DESIGNS = {
  trend: {
    title: "Proposed: a stat card with a trend",
    why: "A chip says how each number moved since November, with an arrow so it reads without color. A 12-month sparkline shows where it has been.",
  },
  goal: {
    title: "Proposed: a stat card with a target",
    why: "A bar shows each number against its monthly target or limit, so good and bad are obvious. Over the limit turns it red.",
  },
};

const NOTE = "I can't tell if these numbers are good or bad. Compared to what?";

class FeedbackAgent extends FeedbackDemo {
  static widgetCSS = `
    :host {
      container: agent / inline-size;
      --ag-w: 300px;
    }

    /* The page makes room for the panel */
    .page-wrap {
      transition: padding-right 0.35s ${GLIDE};
    }

    :host([data-open]) .page-wrap {
      padding-right: var(--ag-w);
    }

    .stats {
      position: relative;
      border-radius: 10px;
      transition: box-shadow 0.3s;
    }

    .stats.noted {
      box-shadow: 0 0 0 2px var(--p-bg), 0 0 0 4px color-mix(in oklab, var(--p-brand) 55%, transparent);
    }

    .ag-pin {
      position: absolute;
      top: -9px;
      left: -9px;
      z-index: 2;
      display: grid;
      place-items: center;
      width: 20px;
      height: 20px;
      border: 2px solid var(--p-bg);
      border-radius: 50% 50% 50% 2px;
      background: var(--p-brand);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
    }

    .ag-pin.done {
      background: var(--p-good);
    }

    /* Stat card designs: the page and the panel's previews share them */
    .stat {
      position: relative;
    }

    .stat .trend,
    .stat .goal,
    .stat .spark {
      display: none;
    }

    .design-trend .stat .delta,
    .design-goal .stat .delta {
      display: none;
    }

    .design-trend .stat .trend {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 1px;
    }

    .design-trend .stat .spark {
      position: absolute;
      top: 11px;
      right: 10px;
      display: block;
      width: 46px;
      height: 16px;
    }

    .spark polyline {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .chip {
      padding: 0 6px;
      border-radius: 99px;
      font-size: 10.5px;
      font-weight: 600;
      white-space: nowrap;
    }

    .chip.good,
    .spark.good,
    .goal.good {
      --tone: var(--p-good);
    }

    .chip.bad,
    .spark.bad,
    .goal.bad {
      --tone: var(--p-bad);
    }

    .goal.warn {
      --tone: var(--p-warn);
    }

    .chip {
      background: color-mix(in oklab, var(--tone) 14%, transparent);
      color: var(--tone);
    }

    .spark {
      color: var(--tone);
    }

    .vs {
      color: var(--p-muted);
      font-size: 10.5px;
      white-space: nowrap;
    }

    .design-goal .stat .goal {
      display: grid;
      gap: 4px;
      margin-top: 4px;
    }

    .goal i {
      position: relative;
      height: 4px;
      overflow: hidden;
      border-radius: 99px;
      background: var(--p-sunk);
    }

    .goal i::after {
      content: "";
      position: absolute;
      inset: 0 auto 0 0;
      width: var(--v);
      border-radius: inherit;
      background: var(--tone);
    }

    .goal span {
      overflow: hidden;
      color: var(--p-muted);
      font-size: 10.5px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* The panel */
    .ag-panel {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      width: var(--ag-w);
      border-left: 1px solid var(--p-line);
      background: var(--p-bg);
      box-shadow: -10px 0 30px rgb(0 0 0 / 0.07);
      transition: transform 0.35s ${GLIDE};
    }

    :host(:not([data-open])) .ag-panel {
      transform: translateX(104%);
    }

    .ag-head {
      display: flex;
      flex: none;
      align-items: center;
      gap: 8px;
      height: 42px;
      padding: 0 8px 0 14px;
      border-bottom: 1px solid var(--p-line);
    }

    .ag-name {
      min-width: 0;
      margin-right: auto;
      overflow: hidden;
      color: var(--p-ink);
      font-weight: 650;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ag-head [role="tablist"] {
      display: flex;
      flex: none;
      gap: 2px;
    }

    .ag-tab {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 26px;
      padding: 0 8px;
      border: 0;
      border-radius: 6px;
      background: none;
      color: var(--p-muted);
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      white-space: nowrap;
    }

    .ag-tab:hover {
      color: var(--p-ink);
    }

    .ag-tab[aria-selected="true"] {
      background: var(--p-sunk);
      color: var(--p-ink);
    }

    .ag-count {
      min-width: 16px;
      padding: 0 4px;
      border-radius: 99px;
      background: color-mix(in oklab, var(--p-brand) 16%, transparent);
      color: var(--p-brand);
      font-size: 10px;
      font-weight: 650;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .ag-close {
      display: grid;
      place-items: center;
      width: 26px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: none;
      color: var(--p-muted);
      cursor: pointer;
    }

    .ag-close:hover {
      background: var(--p-sunk);
      color: var(--p-ink);
    }

    .ag-body,
    .ag-log {
      flex: 1;
      min-height: 0;
      overflow: auto;
      overscroll-behavior: contain;
    }

    .ag-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px 14px 16px;
    }

    /* The note: a composer, then the user's side of the conversation */
    .ag-note {
      display: grid;
      gap: 8px;
      padding: 10px;
      border: 1px solid var(--p-line);
      border-radius: 10px;
    }

    .ag-on {
      justify-self: start;
      padding: 1px 7px;
      border-radius: 5px;
      background: var(--p-sunk);
      color: var(--p-muted);
      font: 11px/1.6 ui-monospace, "SF Mono", Menlo, monospace;
    }

    .ag-note textarea {
      width: 100%;
      min-height: 58px;
      padding: 0;
      border: 0;
      outline: none;
      resize: none;
      background: none;
      color: var(--p-ink);
      font: inherit;
      font-size: 12.5px;
    }

    .ag-send {
      justify-self: end;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 30px;
      padding: 0 12px;
      border: 0;
      border-radius: 7px;
      background: var(--p-brand);
      color: #fff;
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
    }

    .ag-send:focus-visible,
    .ag-tab:focus-visible,
    .ag-close:focus-visible,
    .ag-launch:focus-visible,
    .a-btn:focus-visible {
      outline: 2px solid var(--p-brand);
      outline-offset: 2px;
    }

    .ag-send:not(:disabled) {
      animation: ag-nudge 2.4s ease-in-out 1s infinite;
    }

    @keyframes ag-nudge {
      0%, 60%, 100% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--p-brand) 40%, transparent); }
      30% { box-shadow: 0 0 0 6px transparent; }
    }

    .ag-note.sent {
      justify-self: end;
      max-width: 88%;
      border: 0;
      border-radius: 12px 12px 4px 12px;
      background: var(--p-sunk);
    }

    .ag-note.sent textarea {
      display: none;
    }

    .ag-said {
      margin: 0;
      color: var(--p-ink);
      font-size: 12.5px;
    }

    .ag-launch {
      position: absolute;
      right: 14px;
      bottom: 14px;
      z-index: 10;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 34px;
      padding: 0 14px;
      border: 0;
      border-radius: 99px;
      background: var(--p-ink);
      color: var(--p-bg);
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
    }

    /* The message log */
    .ag-log {
      margin: 0;
      padding: 8px 0 14px;
      font: 10.5px/1.5 ui-monospace, "SF Mono", Menlo, monospace;
    }

    .ag-msg {
      padding: 8px 14px;
      border-bottom: 1px solid var(--p-line);
    }

    .ag-msg header {
      display: flex;
      align-items: baseline;
      gap: 6px;
      margin-bottom: 4px;
      color: var(--p-muted);
    }

    .ag-msg b {
      color: var(--p-ink);
      font-weight: 600;
    }

    .ag-msg .out b {
      color: var(--p-brand);
    }

    .ag-msg time {
      margin-left: auto;
      font-variant-numeric: tabular-nums;
    }

    .ag-msg pre {
      margin: 0;
      overflow-x: auto;
      color: var(--p-text);
      font: inherit;
      white-space: pre;
    }

    .ag-msg .k {
      color: var(--p-ink);
    }

    .ag-msg .s {
      color: var(--p-good);
    }

    .ag-empty {
      padding: 18px 14px;
      color: var(--p-muted);
      font-family: system-ui, sans-serif;
      font-size: 12px;
    }

    /* A2UI components, as Tally draws them */
    .ag-surface:empty {
      display: none;
    }

    .a-col {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .a-col[data-align="start"] {
      align-items: flex-start;
    }

    .a-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .a-row[data-align="start"] {
      align-items: flex-start;
    }

    .a-row[data-align="stretch"] {
      align-items: stretch;
    }

    .a-row[data-justify="end"] {
      justify-content: flex-end;
    }

    .a-row > .a-col {
      flex: 1 1 0;
      min-width: 0;
      gap: 5px;
    }

    .a-text {
      margin: 0;
      color: var(--p-text);
      font-size: 12.5px;
      line-height: 1.5;
    }

    .a-text.caption {
      color: var(--p-muted);
      font-size: 11px;
    }

    .a-title {
      margin: 0;
      color: var(--p-ink);
      font-size: 13px;
      font-weight: 650;
    }

    .a-card {
      padding: 12px;
      border: 1px solid var(--p-line);
      border-radius: 10px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.04);
    }

    .a-divider {
      width: 100%;
      height: 1px;
      margin: 2px 0;
      border: 0;
      background: var(--p-line);
    }

    .a-btn {
      display: inline-flex;
      align-items: center;
      height: 30px;
      padding: 0 12px;
      border: 1px solid var(--p-line);
      border-radius: 7px;
      background: var(--p-bg);
      color: var(--p-ink);
      cursor: pointer;
    }

    .a-btn:hover {
      background: var(--p-sunk);
    }

    .a-btn.primary {
      border-color: var(--p-brand);
      background: var(--p-brand);
      color: #fff;
    }

    .a-btn.primary:hover {
      background: color-mix(in oklab, var(--p-brand) 88%, #000);
    }

    .a-btn .a-text {
      color: inherit;
      font-size: 12px;
      font-weight: 600;
    }

    .a-check {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--p-ink);
      cursor: pointer;
      font-size: 12px;
    }

    .a-check input {
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: var(--p-brand);
    }

    .a-think {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
    }

    .a-think-dot {
      display: grid;
      flex: none;
      place-items: center;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: color-mix(in oklab, var(--p-brand) 18%, transparent);
      color: transparent;
    }

    .a-think:not(.done) .a-think-dot {
      animation: ag-breathe 1.2s ease-in-out infinite;
    }

    .a-think:not(.done) .a-think-text {
      background: linear-gradient(90deg, var(--p-muted) 30%, var(--p-ink) 50%, var(--p-muted) 70%) 0 0 / 300% 100%;
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      animation: ag-shimmer 1.6s linear infinite;
    }

    .a-think.done .a-think-dot {
      background: color-mix(in oklab, var(--p-good) 16%, transparent);
      color: var(--p-good);
    }

    .a-think.done .a-think-text {
      color: var(--p-muted);
    }

    @keyframes ag-breathe {
      50% { transform: scale(0.7); }
    }

    @keyframes ag-shimmer {
      from { background-position: 100% 0; }
      to { background-position: -50% 0; }
    }

    .a-step {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--p-text);
      font-size: 12px;
    }

    .a-step-mark {
      display: grid;
      flex: none;
      place-items: center;
      width: 15px;
      height: 15px;
      border: 1.5px solid var(--p-line);
      border-radius: 50%;
      color: transparent;
    }

    .a-step[data-state="pending"] {
      color: var(--p-muted);
    }

    .a-step[data-state="running"] .a-step-mark {
      border-color: var(--p-brand) var(--p-line) var(--p-line);
      animation: ag-spin 0.7s linear infinite;
    }

    .a-step[data-state="running"] {
      color: var(--p-ink);
    }

    .a-step[data-state="done"] .a-step-mark {
      border-color: transparent;
      background: var(--p-good);
      color: #fff;
    }

    @keyframes ag-spin {
      to { transform: rotate(1turn); }
    }

    .a-preview {
      display: flex;
      flex: 1;
    }

    .a-preview .stat {
      flex: 1;
      padding: 8px 10px;
      background: var(--p-bg);
    }

    .a-progress {
      display: grid;
      gap: 6px;
      color: var(--p-ink);
      font-size: 12px;
    }

    .a-progress-track {
      height: 6px;
      overflow: hidden;
      border-radius: 99px;
      background: var(--p-sunk);
    }

    .a-progress-track i {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--p-brand);
      transition: width 0.6s ${GLIDE};
    }

    @media (prefers-reduced-motion: reduce) {
      .a-think-text,
      .a-think-dot,
      .a-step-mark,
      .ag-send {
        animation: none !important;
      }

      .a-think:not(.done) .a-think-text {
        color: var(--p-muted);
      }
    }

    /* Narrow: the panel is a sheet from the bottom */
    @container agent (max-width: 560px) {
      :host([data-open]) .page-wrap {
        padding-right: 0;
      }

      .ag-panel {
        top: auto;
        left: 0;
        width: auto;
        height: 64%;
        border-top: 1px solid var(--p-line);
        border-left: 0;
        border-radius: 14px 14px 0 0;
        box-shadow: 0 -10px 30px rgb(0 0 0 / 0.1);
      }

      :host(:not([data-open])) .ag-panel {
        transform: translateY(104%);
      }

      .ag-head {
        gap: 2px;
        padding: 0 4px 0 12px;
      }

      .ag-tab {
        padding: 0 6px;
      }

      .ag-close {
        width: 22px;
      }
    }

    /* Too narrow for the title too: the tabs say what the sheet is */
    @container agent (max-width: 300px) {
      .ag-name {
        visibility: hidden;
      }
    }
  `;

  static widgetHTML = `
    <section class="ag-panel" aria-label="Feedback assistant">
      <header class="ag-head">
        <span class="ag-name">Feedback</span>
        <span role="tablist" aria-label="View">
          <button class="ag-tab" type="button" role="tab" data-tab="panel" aria-selected="true">Panel</button>
          <button class="ag-tab" type="button" role="tab" data-tab="log" aria-selected="false">Messages <span class="ag-count">0</span></button>
        </span>
        <button class="ag-close" type="button" aria-label="Close">${ICONS.close}</button>
      </header>
      <div class="ag-body">
        <div class="ag-note">
          <span class="ag-on">section.stats</span>
          <textarea aria-label="Your note" rows="3"></textarea>
          <p class="ag-said" hidden></p>
          <button class="ag-send" type="button">Send to agent ${ICONS.send}</button>
        </div>
        <div class="ag-surface"></div>
      </div>
      <div class="ag-log" hidden><p class="ag-empty">Nothing yet. Send the note and the agent's A2UI messages show up here.</p></div>
    </section>
    <button class="ag-launch" type="button" hidden>${ICONS.chat} Give feedback</button>
  `;

  setup() {
    this.tabIndex = -1;
    this.token = 0;
    this.$stats = this.$(".stats");
    this.$$(".page .stat").forEach((card, i) => card.insertAdjacentHTML("beforeend", statExtras(i)));
    this.$panel = this.$(".ag-panel");
    this.$body = this.$(".ag-body");
    this.$log = this.$(".ag-log");
    this.$count = this.$(".ag-count");
    this.$note = this.$(".ag-note");
    this.$text = this.$(".ag-note textarea");
    this.$said = this.$(".ag-said");
    this.$send = this.$(".ag-send");
    this.$launch = this.$(".ag-launch");

    this.surface = new A2UISurface(this.$(".ag-surface"), {
      onAction: (message) => this.fromPanel(message),
      onData: () => this.syncPage(),
    });

    this.$send.addEventListener("click", () => this.send());
    this.$launch.addEventListener("click", () => this.start());
    this.$(".ag-close").addEventListener("click", () => this.close());
    for (const tab of this.$$(".ag-tab")) tab.addEventListener("click", () => this.tab(tab.dataset.tab));
    this.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.hasAttribute("data-open")) this.close();
    });
    this.start();
  }

  disconnectedCallback() {
    this.token++;
  }

  /** Back to the start: the original cards, a note ready to send. */
  start() {
    this.token++;
    this.messages = [];
    this.waiting = null;
    this.surface.reset();
    this.$log.replaceChildren(this.$log.ownerDocument.createElement("p"));
    this.$log.firstChild.className = "ag-empty";
    this.$log.firstChild.textContent = "Nothing yet. Send the note and the agent's A2UI messages show up here.";
    this.$count.textContent = "0";
    this.$note.classList.remove("sent");
    this.$text.value = NOTE;
    this.$said.hidden = true;
    this.$send.hidden = false;
    this.$send.disabled = false;
    this.$launch.hidden = true;
    this.shipped = null;
    this.design("current");
    this.$stats.classList.add("noted");
    this.$stats.querySelector(".ag-pin")?.remove();
    this.$stats.insertAdjacentHTML("afterbegin", `<span class="ag-pin" aria-hidden="true">1</span>`);
    this.tab("panel");
    this.toggleAttribute("data-open", true);
  }

  close() {
    this.token++;
    this.toggleAttribute("data-open", false);
    this.$stats.classList.remove("noted");
    this.$stats.querySelector(".ag-pin")?.remove();
    this.$launch.hidden = false;
  }

  tab(name) {
    for (const tab of this.$$(".ag-tab")) tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
    this.$body.hidden = name !== "panel";
    this.$log.hidden = name !== "log";
    if (name === "log") this.$log.scrollTop = this.$log.scrollHeight;
  }

  /** Show the page's stat cards in *name*: current, trend or goal. */
  design(name) {
    if (this.pageDesign === name) return;
    this.pageDesign = name;
    this.$stats.classList.remove("design-current", "design-trend", "design-goal");
    this.$stats.classList.add(`design-${name}`);
    if (!reduceMotion()) {
      this.$$(".page .stat").forEach((card, i) =>
        card.animate([{ opacity: 0.25, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], {
          duration: 380,
          delay: i * 60,
          easing: GLIDE,
          fill: "backwards",
        }),
      );
    }
  }

  /** The page follows the panel's "preview" box, until something ships. */
  syncPage() {
    const { preview, design } = this.surface.data.proposal || {};
    this.design(this.shipped || (preview ? design : "current"));
  }

  send() {
    const text = this.$text.value.trim() || NOTE;
    this.$said.textContent = text;
    this.$said.hidden = false;
    this.$note.classList.add("sent");
    this.$send.hidden = true;
    this.converse(++this.token, text);
  }

  /* -------------------------------- the wire ------------------------------- */

  /** A message from the agent: log it, then render it. */
  emit(body) {
    const message = { version: A2UI_VERSION, ...body };
    this.log(message, "in");
    this.surface.apply(message);
    this.follow();
  }

  /** A message from the panel back to the agent. */
  fromPanel(message) {
    this.log(message, "out");
    const resolve = this.waiting;
    this.waiting = null;
    resolve?.(message.action);
  }

  /** Wait for the user to press one of the surface's buttons. */
  pressed(token) {
    return new Promise((resolve) => {
      this.waiting = resolve;
    }).then((action) => {
      this.check(token);
      return action;
    });
  }

  log(message, direction) {
    if (!this.messages.length) this.$log.replaceChildren();
    this.messages.push(message);
    const [type] = Object.keys(message).filter((key) => key !== "version");
    const json = JSON.stringify(message, null, 2)
      .replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])
      .replace(/("[^"]*")(\s*:)/g, '<span class="k">$1</span>$2')
      .replace(/(:\s*)("[^"]*")/g, '$1<span class="s">$2</span>');
    const entry = document.createElement("article");
    entry.className = "ag-msg";
    entry.innerHTML = `
      <header class="${direction}">${direction === "in" ? "agent → panel" : "panel → agent"} <b>${type}</b>
        <time>#${this.messages.length}</time></header>
      <pre>${json}</pre>`;
    this.$log.append(entry);
    this.$count.textContent = String(this.messages.length);
    if (!this.$log.hidden) this.$log.scrollTop = this.$log.scrollHeight;
  }

  /** Keep the newest part of the surface in view. */
  follow() {
    const body = this.$body;
    requestAnimationFrame(() => body.scrollTo({ top: body.scrollHeight, behavior: reduceMotion() ? "auto" : "smooth" }));
  }

  async wait(ms, token) {
    await new Promise((resolve) => setTimeout(resolve, ms));
    this.check(token);
  }

  check(token) {
    if (token !== this.token) throw STOP;
  }

  /* ------------------------------- the agent ------------------------------- */

  async converse(token, note) {
    try {
      await this.agent(token, note);
    } catch (error) {
      if (error !== STOP) throw error;
    }
  }

  /** Everything the agent says, as A2UI messages, in order. */
  async agent(token, note) {
    const wait = (ms) => this.wait(ms, token);
    const surfaceId = "stats-feedback";
    const data = (path, value) => this.emit({ updateDataModel: { surfaceId, path, value } });
    const components = (...list) => this.emit({ updateComponents: { surfaceId, components: list } });
    const begun = performance.now();

    // Thinking
    await wait(350);
    this.emit({
      createSurface: {
        surfaceId,
        catalogId: TALLY_CATALOG,
        components: [
          { id: "root", component: "Column", children: ["thinking"] },
          { id: "thinking", component: "Thinking", text: { "@path": "/thought" }, done: { "@path": "/thought_done" } },
        ],
        dataModel: { note, thought: "Reading your note", thought_done: false },
      },
    });
    await wait(1100);
    data("/thought", "Looking at section.stats on /overview");
    await wait(1200);
    data("/thought", "Three numbers, none compared to anything");
    await wait(1100);

    // Working
    const steps = [
      "Found <StatCard> in StatCard.tsx",
      "Checked the 4 places it is used",
      "Pulled 12 months of history",
      "Drafted two designs",
    ];
    data("/steps", ["running", "pending", "pending", "pending"]);
    components(
      { id: "root", component: "Column", children: ["thinking", "work"] },
      { id: "work", component: "Column", children: steps.map((_, i) => `step${i}`) },
      ...steps.map((label, i) => ({ id: `step${i}`, component: "Step", label, state: { "@path": `/steps/${i}` } })),
    );
    for (let i = 0; i < steps.length; i++) {
      await wait(850);
      data(`/steps/${i}`, "done");
      if (i + 1 < steps.length) data(`/steps/${i + 1}`, "running");
    }
    await wait(450);
    data("/thought", `Thought for ${Math.round((performance.now() - begun) / 1000)}s`);
    data("/thought_done", true);
    await wait(350);

    // The proposal
    let design = "trend";
    this.emit({
      updateDataModel: {
        surfaceId,
        path: "/proposal",
        value: { design, title: DESIGNS[design].title, why: DESIGNS[design].why, preview: false },
      },
    });
    components(
      { id: "root", component: "Column", children: ["thinking", "work", "proposal"] },
      { id: "proposal", component: "Card", child: "proposal_body" },
      { id: "proposal_body", component: "Column", children: ["proposal_title", "compare", "proposal_why", "preview", "choices"] },
      { id: "proposal_title", component: "Title", text: { "@path": "/proposal/title" } },
      { id: "compare", component: "Row", align: "stretch", children: ["before", "after"] },
      { id: "before", component: "Column", children: ["before_label", "before_card"] },
      { id: "before_label", component: "Text", variant: "caption", text: "Now" },
      { id: "before_card", component: "StatPreview", design: "current" },
      { id: "after", component: "Column", children: ["after_label", "after_card"] },
      { id: "after_label", component: "Text", variant: "caption", text: "Proposed" },
      { id: "after_card", component: "StatPreview", design: { "@path": "/proposal/design" } },
      { id: "proposal_why", component: "Text", text: { "@path": "/proposal/why" } },
      { id: "preview", component: "CheckBox", label: "Preview on this page", value: { "@path": "/proposal/preview" } },
      { id: "choices", component: "Row", children: ["accept", "another"] },
      {
        id: "accept",
        component: "Button",
        variant: "primary",
        child: "accept_label",
        action: { event: { name: "accept_design", context: { design: { "@path": "/proposal/design" } } } },
      },
      { id: "accept_label", component: "Text", text: "Accept" },
      { id: "another", component: "Button", child: "another_label", action: { event: { name: "try_another", context: {} } } },
      { id: "another_label", component: "Text", text: "Try another" },
    );

    // Wait for a decision; "try another" swaps the design in place
    for (;;) {
      const action = await this.pressed(token);
      if (action.name === "accept_design") break;
      data("/proposal/title", "Reworking it…");
      await wait(900);
      design = design === "trend" ? "goal" : "trend";
      data("/proposal/design", design);
      data("/proposal/title", DESIGNS[design].title);
      data("/proposal/why", DESIGNS[design].why);
    }

    // Accepted: lock the proposal, then build, check and ship it
    data("/proposal/preview", false);
    components(
      { id: "proposal_body", component: "Column", children: ["proposal_title", "compare", "proposal_why", "accepted"] },
      { id: "accepted", component: "Text", variant: "caption", text: "Accepted. Building it now." },
    );
    await wait(500);

    const tests = [
      design === "trend" ? "shows ▲ 12.4% vs Nov" : "shows 88% of target",
      "pairs color with an arrow or label",
      "fits three cards at 320px",
      "matches the approved snapshot",
    ];
    const checks = ["Type check", "Unit tests · 4 passed", "Visual diff · 3 cards changed", "Contrast · AA"];
    data("/ship", { tests: [], checks: checks.map(() => "pending"), deploy: 0, deploy_label: "Waiting for checks" });
    components(
      { id: "root", component: "Column", children: ["thinking", "work", "proposal", "ship"] },
      { id: "ship", component: "Card", child: "ship_body" },
      { id: "ship_body", component: "Column", children: ["ship_title", "tests_label", "tests"] },
      { id: "ship_title", component: "Title", text: "Shipping it" },
      { id: "tests_label", component: "Text", variant: "caption", text: "Writing tests · StatCard.test.tsx" },
      { id: "tests", component: "Column", children: [] },
    );

    // Tests stream in one at a time
    for (let i = 0; i < tests.length; i++) {
      await wait(500);
      data(`/ship/tests/${i}`, "running");
      components(
        { id: "tests", component: "Column", children: tests.slice(0, i + 1).map((_, j) => `test${j}`) },
        { id: `test${i}`, component: "Step", label: tests[i], state: { "@path": `/ship/tests/${i}` } },
      );
      await wait(550);
      data(`/ship/tests/${i}`, "done");
    }

    // Validation
    await wait(450);
    components(
      { id: "ship_body", component: "Column", children: ["ship_title", "tests_label", "tests", "divider", "checks_label", "checks"] },
      { id: "divider", component: "Divider" },
      { id: "checks_label", component: "Text", variant: "caption", text: "Validating" },
      { id: "checks", component: "Column", children: checks.map((_, i) => `check${i}`) },
      ...checks.map((label, i) => ({ id: `check${i}`, component: "Step", label, state: { "@path": `/ship/checks/${i}` } })),
    );
    for (let i = 0; i < checks.length; i++) {
      await wait(300);
      data(`/ship/checks/${i}`, "running");
      await wait(600);
      data(`/ship/checks/${i}`, "done");
    }

    // Deploy
    await wait(400);
    components(
      {
        id: "ship_body",
        component: "Column",
        children: ["ship_title", "tests_label", "tests", "divider", "checks_label", "checks", "divider2", "deploy"],
      },
      { id: "divider2", component: "Divider" },
      { id: "deploy", component: "Progress", label: { "@path": "/ship/deploy_label" }, value: { "@path": "/ship/deploy" } },
    );
    for (const [value, label] of [
      [0.25, "Building"],
      [0.5, "Deploying a preview"],
      [0.75, "Rolling out to 10%"],
      [1, "Live in v2.4.2"],
    ]) {
      await wait(800);
      data("/ship/deploy", value);
      data("/ship/deploy_label", label);
    }

    // It's live: the real cards change, and the note closes
    this.shipped = design;
    this.syncPage();
    this.$stats.querySelector(".ag-pin")?.classList.add("done");
    await wait(600);
    components(
      { id: "root", component: "Column", children: ["thinking", "work", "proposal", "ship", "done"] },
      { id: "done", component: "Column", align: "start", children: ["done_text", "done_button"] },
      { id: "done_text", component: "Text", text: "Shipped. The cards above are the new ones, and your note is closed." },
      { id: "done_button", component: "Button", child: "done_label", action: { event: { name: "close_feedback", context: {} } } },
      { id: "done_label", component: "Text", text: "Done" },
    );

    await this.pressed(token);
    this.emit({ deleteSurface: { surfaceId } });
    this.close();
  }
}

customElements.define("feedback-agent", FeedbackAgent);
