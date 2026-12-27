import { Sculpture, drawable, wordWidth } from "./grid.js";

/** The sign-off at the foot of the homepage and /interests. */
export const farewell = new Sculpture(document.querySelector(".farewell-stage"), (width, height, word) => {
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
