/*
 * <demo-specimen>: a self-contained box for showing one element or
 * interaction on its own, like a canvas in a component storybook.
 *
 *   <demo-specimen label="01 · Basic" frame="browser" url="example.com">
 *     <my-demo></my-demo>
 *     <span slot="caption">What to try.</span>
 *   </demo-specimen>
 *
 * Attributes
 *   label    eyebrow text in the header
 *   caption  footer text (or put an element in slot="caption")
 *   height   height of the stage in px, 420 by default
 *   frame    "browser" wraps the demo in a small browser window
 *   url      address shown in the browser frame
 *   align    "center" (default) or "stretch"
 *
 * Slots: default (the demo), "controls" (header knobs), "caption".
 *
 * Everything lives in a shadow root, so the page's CSS can't reach in. It
 * reads the page's design tokens (--background-color, --line-color, ...) when
 * they exist and falls back to its own. The stage contains layout, so
 * `position: fixed` inside a demo pins to the stage, not the browser window.
 * Reset swaps each demo for a fresh copy of itself.
 *
 * Load it as a plain blocking script in <head>, not a module. Then every
 * specimen is defined as the parser reaches it and is never painted as bare
 * caption text first, which would shift the page when it grew to full size.
 */

{

const STYLE = `
:host {
  --_page: var(--background-color, #fff);
  --_ink: var(--heading-color, #16191d);
  --_text: var(--text-color, #3a4049);
  --_muted: var(--muted-color, #5c6470);
  --_line: var(--specimen-line, var(--line-color, #e2e5e9));
  --_accent: var(--accent-color, #1d4ed8);
  --_stage: var(--specimen-background, color-mix(in oklab, var(--_page) 93%, #64748b));
  --_dot: var(--specimen-dot, color-mix(in oklab, var(--_page) 72%, #64748b));
  --_h: 420px;

  display: block;
  margin: 32px 0;
  overflow: hidden;
  border: 1px solid var(--_line);
  border-radius: 10px;
  background: var(--_page);
  color: var(--_text);
  font-family: var(--font-sans, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: 15px;
  line-height: 1.5;
}

@media (prefers-color-scheme: dark) {
  :host {
    --_page: var(--background-color, #16191d);
    --_ink: var(--heading-color, #f0f2f4);
    --_text: var(--text-color, #c6ccd4);
    --_muted: var(--muted-color, #98a1ad);
    --_line: var(--specimen-line, var(--line-color, #2f353d));
    --_accent: var(--accent-color, #93b4ff);
    --_stage: var(--specimen-background, color-mix(in oklab, var(--_page) 78%, #000));
    --_dot: var(--specimen-dot, color-mix(in oklab, var(--_page) 80%, #8b95a5));
  }
}

:host([hidden]) {
  display: none;
}

* {
  box-sizing: border-box;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  min-height: 44px;
  padding: 6px 8px 6px 16px;
  border-bottom: 1px solid var(--_line);
  container-type: inline-size;
}

.label {
  margin: 0 auto 0 0;
  color: var(--_muted);
  font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
  font-size: 13px;
  letter-spacing: 0.01em;
}

/* Sized for 28px knobs before they load, so the header doesn't grow */
.controls {
  display: flex;
  align-items: center;
  min-height: 32px;
}

/* Too narrow for one line: knobs get a row of their own */
@container (max-width: 520px) {
  .controls {
    order: 3;
    flex-basis: 100%;
    padding-bottom: 4px;
  }
}

.controls[hidden] {
  display: none;
}

.reset {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--_muted);
  cursor: pointer;
  font: inherit;
  font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
  font-size: 12px;
}

.reset:hover {
  background: var(--_stage);
  color: var(--_ink);
}

.reset:focus-visible {
  outline: 2px solid var(--_accent);
  outline-offset: 1px;
}

.reset svg {
  transition: transform 0.4s cubic-bezier(0.3, 0.7, 0.2, 1);
}

.reset:active svg {
  transform: rotate(-120deg);
}

.stage {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 16px;
  min-height: var(--_h);
  padding: 32px;
  background-color: var(--_stage);
  background-image: radial-gradient(var(--_dot) 1px, transparent 1.4px);
  background-size: 18px 18px;
  background-position: 9px 9px;
}

:host([align="stretch"]) .stage {
  place-items: stretch;
  align-content: stretch;
}

/* Fixed descendants pin to this box instead of the browser window */
.contain {
  position: relative;
  contain: layout paint;
  isolation: isolate;
}

.stage.contain {
  overflow: hidden;
}

.window {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--_line);
  border-radius: 8px;
  background: var(--_page);
  box-shadow:
    0 1px 2px rgb(0 0 0 / 0.05),
    0 12px 32px -12px rgb(0 0 0 / 0.22);
}

.chrome {
  display: grid;
  grid-template-columns: 56px 1fr 56px;
  align-items: center;
  height: 34px;
  padding: 0 12px;
  border-bottom: 1px solid var(--_line);
}

.lights {
  display: flex;
  gap: 6px;
}

.lights i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--_line);
}

.url {
  justify-self: center;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  overflow: hidden;
  padding: 2px 12px;
  border-radius: 6px;
  background: var(--_stage);
  color: var(--_muted);
  font-family: var(--font-mono, ui-monospace, "SF Mono", Menlo, monospace);
  font-size: 11.5px;
  white-space: nowrap;
}

.url span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.viewport {
  display: flex;
  flex-direction: column;
  height: var(--_h);
  overflow: hidden;
}

/* One demo fills the window; several share it */
.viewport ::slotted(*) {
  flex: 1 1 0;
  min-height: 0;
}

footer {
  padding: 12px 16px;
  border-top: 1px solid var(--_line);
  color: var(--_muted);
  font-size: 14px;
}

footer[hidden] {
  display: none;
}

::slotted([slot="caption"]) {
  margin: 0;
}

.fresh {
  animation: fresh 0.32s ease-out;
}

@keyframes fresh {
  from {
    opacity: 0;
  }
}

@media (max-width: 595px) {
  .stage {
    padding: 12px;
  }

  :host(:not([frame])) .stage {
    padding: 20px 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fresh,
  .reset svg {
    animation: none;
    transition: none;
  }
}
`;

const RESET_ICON = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4"/><path d="M2.5 2.5v3h3"/></svg>`;

const LOCK_ICON = `<svg width="9" height="10" viewBox="0 0 9 10" fill="currentColor" aria-hidden="true">
  <path d="M2 4V3a2.5 2.5 0 0 1 5 0v1h.5a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-6a.5.5 0 0 1-.5-.5v-5a.5.5 0 0 1 .5-.5zm1 0h3V3a1.5 1.5 0 0 0-3 0z"/></svg>`;

class DemoSpecimen extends HTMLElement {
  static observedAttributes = ["label", "caption", "height", "url", "frame"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    if (!this.shadowRoot.firstChild) this.render();
    // Keep pristine copies of the demos, so Reset never carries over state
    // a demo wrote onto its own element. While the page is still parsing,
    // the children aren't here yet: take the copies once parsing ends,
    // which is before deferred and module scripts (the demos) run.
    if (this.originals) return;
    const snapshot = () =>
      (this.originals ??= this.demos().map((child) => child.cloneNode(true)));
    if (document.readyState === "loading") {
      document.addEventListener("readystatechange", snapshot, { once: true });
    } else {
      snapshot();
    }
  }

  /** The demo children: everything not in the controls or caption slots. */
  demos() {
    return [...this.children].filter((child) => !child.slot);
  }

  attributeChangedCallback() {
    if (this.shadowRoot.firstChild) this.render();
  }

  render() {
    const framed = this.getAttribute("frame") === "browser";
    const height = parseInt(this.getAttribute("height"), 10) || 420;
    this.style.setProperty("--_h", `${height}px`);

    const demo = framed
      ? `<div class="window">
          <div class="chrome" aria-hidden="true">
            <div class="lights"><i></i><i></i><i></i></div>
            <div class="url">${LOCK_ICON}<span></span></div>
          </div>
          <div class="viewport contain"><slot></slot></div>
        </div>`
      : `<slot></slot>`;

    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <header>
        <p class="label"></p>
        <div class="controls" hidden><slot name="controls"></slot></div>
        <button class="reset" type="button" aria-label="Reset the demo">${RESET_ICON}Reset</button>
      </header>
      <div class="stage ${framed ? "" : "contain"}" part="stage">${demo}</div>
      <footer hidden><span class="caption"></span><slot name="caption"></slot></footer>
    `;

    const label = this.getAttribute("label") || "";
    const labelEl = this.shadowRoot.querySelector(".label");
    labelEl.textContent = label;
    labelEl.hidden = !label;

    const url = this.shadowRoot.querySelector(".url span");
    if (url) url.textContent = this.getAttribute("url") || "localhost";

    this.shadowRoot.querySelector(".caption").textContent =
      this.getAttribute("caption") || "";
    const captionSlot = this.shadowRoot.querySelector('slot[name="caption"]');
    captionSlot.addEventListener("slotchange", () => this.updateFooter());
    this.updateFooter();

    const controls = this.shadowRoot.querySelector(".controls");
    const controlsSlot = controls.querySelector("slot");
    const updateControls = () =>
      (controls.hidden = !controlsSlot.assignedElements().length);
    controlsSlot.addEventListener("slotchange", updateControls);
    updateControls();

    this.shadowRoot
      .querySelector(".reset")
      .addEventListener("click", () => this.reset());
  }

  updateFooter() {
    const footer = this.shadowRoot.querySelector("footer");
    const slotted = this.shadowRoot
      .querySelector('slot[name="caption"]')
      .assignedNodes().length;
    footer.hidden = !this.getAttribute("caption") && !slotted;
  }

  /** Swap every demo for a fresh copy; header controls and captions stay. */
  reset() {
    const current = this.demos();
    if (!this.originals.length) {
      this.originals = current.map((child) => child.cloneNode(true));
    }
    current.forEach((child) => child.remove());
    this.append(...this.originals.map((child) => child.cloneNode(true)));
    const stage = this.shadowRoot.querySelector(".stage");
    stage.classList.remove("fresh");
    void stage.offsetWidth;
    stage.classList.add("fresh");
    this.dispatchEvent(new CustomEvent("specimen-reset", { bubbles: true }));
  }
}

if (!customElements.get("demo-specimen")) {
  customElements.define("demo-specimen", DemoSpecimen);
}
}
