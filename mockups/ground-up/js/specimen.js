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
 *   label    title in the header
 *   caption  footer text (or put an element in slot="caption")
 *   height   height of the stage in px, 420 by default
 *   frame    "browser" wraps the demo in a small browser window
 *   url      address shown in the browser frame
 *   align    "center" (default) or "stretch"
 *
 * Slots: default (the demo), "controls" (header knobs), "caption".
 *
 * Everything lives in a shadow root, so the page's CSS can't reach in. It
 * reads the page's design tokens (--ground, --bone, ...). The stage contains layout, so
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
  --_h: 420px;
  display: block;
  background: var(--ground-raised);
  color: var(--text);
  font: 400 16px/1.5 var(--sans);
}
:host([hidden]), [hidden] { display: none !important; }
* { box-sizing: border-box; }
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  min-height: 52px;
  padding: 8px 20px;
  container-type: inline-size;
}
.label { margin: 0 auto 0 0; color: var(--bone); font-size: 17px; font-weight: 650; }
.controls { display: flex; align-items: center; min-height: 32px; }
@container (max-width: 520px) {
  .controls { order: 3; flex-basis: 100%; padding-bottom: 4px; }
}
.reset {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
  cursor: pointer;
  font: 600 15px/1 var(--sans);
}
.reset:hover { color: var(--bone); }
.reset:focus-visible { outline: 3px solid var(--dying); outline-offset: 3px; }
.reset svg { transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
.reset:active svg { transform: rotate(-120deg); }
.stage {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 16px;
  min-height: var(--_h);
  padding: 0 20px;
}
:host([align="stretch"]) .stage { place-items: stretch; align-content: stretch; }
/* Fixed descendants pin to this box instead of the browser window */
.contain { position: relative; contain: layout paint; isolation: isolate; }
.stage.contain { overflow: hidden; }
.window { width: 100%; overflow: hidden; background: #fff; }
.chrome { display: flex; align-items: center; height: 34px; padding: 0 16px; background: var(--line); }
.url { overflow: hidden; color: var(--bone); font-size: 14px; white-space: nowrap; text-overflow: ellipsis; }
.viewport { display: flex; flex-direction: column; height: var(--_h); overflow: hidden; }
.viewport ::slotted(*) { flex: 1 1 0; min-height: 0; }
footer { padding: 14px 20px 18px; color: var(--muted); font-size: 16px; }
::slotted([slot="caption"]) { display: block; max-width: 68ch; margin: 0; }
.fresh { animation: fresh 0.32s ease-out; }
@keyframes fresh { from { opacity: 0; } }
@media (max-width: 595px) {
  header, footer { padding-inline: 14px; }
  .stage { padding: 0 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .fresh, .reset svg { animation: none; transition: none; }
}
`;

const RESET_ICON = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
  stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4"/><path d="M2.5 2.5v3h3"/></svg>`;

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
            <div class="url"><span></span></div>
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
