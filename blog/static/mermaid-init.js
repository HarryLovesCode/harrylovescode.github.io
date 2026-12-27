// Diagrams in the site's own colours. Loaded only on pages that have one.
(async function () {
  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const fontFamily = token("--sans");
  // Mermaid sizes its boxes to the text, so the font has to be there first.
  await document.fonts.load(`16px ${fontFamily}`).catch(() => {});

  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: {
      darkMode: true,
      fontFamily,
      fontSize: "16px",
      background: token("--ground"),
      primaryColor: token("--ground-raised"),
      primaryTextColor: token("--bone"),
      primaryBorderColor: token("--dying"),
      secondaryColor: token("--line"),
      tertiaryColor: token("--ground"),
      tertiaryBorderColor: token("--line"),
      lineColor: token("--muted"),
      textColor: token("--text"),
      edgeLabelBackground: token("--ground"),
      noteBkgColor: token("--line"),
      noteTextColor: token("--bone"),
      noteBorderColor: token("--line"),
    },
  });
  await mermaid.run();

  // Mermaid shrinks a wide diagram to fit. Stop while its text can still be
  // read, and let the diagram scroll sideways from there.
  document.querySelectorAll(".mermaid svg").forEach((svg) => {
    svg.style.minWidth = `${svg.viewBox.baseVal.width * 0.8}px`;
    const frame = svg.parentElement;
    if (frame.scrollWidth > frame.clientWidth) frame.tabIndex = 0;
  });
})();
