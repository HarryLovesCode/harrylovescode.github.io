import { Sculpture, parseRule, saveRule, drawable, wordWidth, reducedMotion } from "./grid.js";

const $ = (s, root = document) => root.querySelector(s);
const NAME = "HARRY";
const wide = matchMedia("(min-width: 900px)");

/* ---- the big one ------------------------------------------------- */

const host = $(".growth-stage");
const main = new Sculpture(host, (width, height, word) => {
  if (!wide.matches) {
    const cell = (width * 0.76) / wordWidth(word);
    const dy = cell * 0.5;
    const y = 18;
    return { cell: Math.min(cell, 10), x: width * 0.96 - Math.min(cell, 10) * wordWidth(word), y, dx: -cell * 0.13, dy,
      lift: 7, left: -40, right: width + 40, top: 4,
      generations: Math.floor((height - y - 12 * cell) / dy) - 9 };
  }
  // Measured off the approved picture: 1440 wide, 13px cells, the name ending at 981.
  const s = innerWidth / 1440;
  const cell = Math.min((663 * s) / wordWidth(word), 19 * s);
  const y = 118 * Math.min(s, 1.25);
  const dy = cell * 0.492;
  return { cell, x: 981 * s - cell * wordWidth(word), y, dx: -cell * 0.131, dy, lift: 7,
    left: -60, right: 1036 * s, top: 74,
    generations: Math.min(420, Math.floor((height - y - 26 * cell) / dy) - 7) };
});

drawable(main);

/* ---- the rule ---------------------------------------------------- */

const form = $(".rule"), input = $("#rule"), note = $(".rule-note"), tryNext = $(".rule-next");
if (matchMedia("(hover: none)").matches) note.textContent = "Or tap the name to change it.";
const hint = note.textContent;
const FAMOUS = [["Life", "B3/S23"], ["HighLife", "B36/S23"], ["Day & Night", "B3678/S34678"], ["Maze", "B3/S12345"], ["Seeds", "B2/S"]];
let famous = 0;
const offer = () => { tryNext.textContent = `Try ${FAMOUS[(famous + 1) % FAMOUS.length][0]}`; };

// Long rules shrink to fit their column.
const fit = () => input.style.setProperty("--length", Math.max(7, input.value.length));
input.value = main.rule.name;
famous = Math.max(0, FAMOUS.findIndex(([, rule]) => rule === input.value));
fit();

let settle, counting = false;
function say(text, bad = false) {
  if (bad) counting = false; // an error outranks the count of a run still growing
  note.textContent = text;
  note.toggleAttribute("data-error", bad);
  input.setAttribute("aria-invalid", bad);
}
// Growth can be cut short by the next word, so report on whichever run ends.
main.finished = () => {
  if (counting) say(`${main.n} generations, ${main.cells.toLocaleString("en-US")} cells.`);
  counting = false;
};
function apply(rule, show = false) {
  if (rule.name === main.rule.name) return say(hint);
  main.rule = rule;
  const known = FAMOUS.findIndex(([, name]) => name === rule.name);
  if (known >= 0) famous = known;
  offer();
  // On a phone the sculpture is further up the page than its rule.
  if (show && !wide.matches) host.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
  saveRule(rule.name);
  farewell.rule = rule;
  if (farewell.canvas) farewell.grow();
  say("Growing…");
  counting = true;
  main.grow();
}
input.addEventListener("input", () => {
  fit();
  clearTimeout(settle);
  settle = setTimeout(() => {
    const rule = parseRule(input.value);
    if (rule.error) return say(rule.error, true);
    apply(rule);
  }, 550);
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(settle);
  const rule = parseRule(input.value);
  if (rule.error) return say(rule.error, true);
  input.value = rule.name;
  fit();
  if (!wide.matches) input.blur();
  apply(rule, true);
});
tryNext.addEventListener("click", () => {
  clearTimeout(settle);
  famous = (famous + 1) % FAMOUS.length;
  input.value = FAMOUS[famous][1];
  fit();
  offer();
  apply(parseRule(input.value), true);
});
offer();

/* ---- pointing at a post plants its word -------------------------- */

let intent;
const plant = (word, wait) => {
  clearTimeout(intent);
  if (reducedMotion.matches || !wide.matches) return;
  intent = setTimeout(() => word !== main.word && main.grow(word), wait);
};
document.querySelectorAll("[data-word]").forEach((post) => {
  post.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && plant(post.dataset.word, 180));
  post.addEventListener("pointerleave", () => plant(NAME, 1400));
  post.addEventListener("focusin", () => post.matches(":has(:focus-visible)") && plant(post.dataset.word, 180));
  post.addEventListener("focusout", () => plant(NAME, 1400));
});

/* ---- the sign-off ------------------------------------------------ */

const farewell = new Sculpture($(".farewell-stage"), (width, height, word) => {
  const cell = Math.min((width * 0.8) / wordWidth(word), 15);
  const dy = cell * 0.492;
  return { cell, x: Math.max(cell * 4, width - cell * wordWidth(word) - width * 0.04), y: 16, dx: -cell * 0.131, dy, lift: 7,
    left: -40, right: width + 40, top: 2, generations: Math.max(6, Math.floor((height - 16 - 15 * cell) / dy) - 7) };
});
drawable(farewell);
new IntersectionObserver(([entry], watch) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  farewell.grow("CHEERS");
}, { rootMargin: "0px 0px -15% 0px" }).observe(farewell.host);

/* ---- go ---------------------------------------------------------- */

main.grow(NAME);
