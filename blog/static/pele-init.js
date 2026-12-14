/* Draw Mermaid diagrams with Pele. Colors come from CSS, so theme changes need no redraw. */
function renderDiagrams() {
  document.querySelectorAll(".mermaid").forEach((el) => {
    pele.mount(el, el.textContent.trim());
  });
}

renderDiagrams();
