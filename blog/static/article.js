import { Sculpture, wordWidth } from "./grid.js";

/* ---- the post's word, above its title ---------------------------- */

const host = document.querySelector(".banner");
const banner = new Sculpture(host, (width, height, word) => {
  const cell = Math.min((width * 0.8) / wordWidth(word), height / 22);
  const dy = cell * 0.492, y = 14;
  return { cell, x: width * 0.94 - cell * wordWidth(word), y, dx: -cell * 0.131, dy, lift: 5,
    left: -40, right: width + 40, top: 2,
    generations: Math.max(4, Math.floor((height - y - 13 * cell) / dy) - 5) };
});
banner.grow(host.dataset.word);

/* ---- where you are ----------------------------------------------- */

const links = new Map([...document.querySelectorAll(".contents a")].map((a) => [a.hash.slice(1), a]));
const headings = [...links.keys()].map((id) => document.getElementById(id));
const mark = () => {
  const here = headings.findLast((h) => h.getBoundingClientRect().top < innerHeight * 0.35);
  links.forEach((a, id) => (id === here?.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
};
addEventListener("scroll", mark, { passive: true });
mark();
