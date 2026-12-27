---
name: Harry's Blog
description: A navy page that grows words into cubes with the Game of Life, and gets out of the way for reading.
colors:
  ground: "#0b1236"
  ground-raised: "#141d49"
  code-ground: "#070c27"
  line: "#2b3568"
  bone: "#f4f0e4"
  text: "#dedcd8"
  text-on-bone: "#2a3056"
  muted: "#a9b0cf"
  born: "#ff5f3d"
  born-text: "#ff8e74"
  born-code: "#ffb09c"
  dying: "#7ed6c6"
  bone-side: "#b9b6b8"
  bone-under: "#8b8a9c"
  born-side: "#c2412f"
  born-under: "#8f2f35"
  dying-side: "#4b9c99"
  dying-under: "#336f7c"
typography:
  display:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "clamp(42px, 5.4vw, 80px)"
    fontWeight: 740
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "clamp(40px, 3.47vw, 66px)"
    fontWeight: 720
    lineHeight: 1.04
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "clamp(29px, 2.6vw, 36px)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 680
    lineHeight: 1.25
  post-title:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.39vw, 27px)"
    fontWeight: 600
    lineHeight: 1.25
  prose:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.68
  body:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Atkinson Next, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
  code:
    fontFamily: "Atkinson Mono, ui-monospace, Menlo, monospace"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
spacing:
  gutter: "clamp(20px, 2.222vw, 44px)"
components:
  read-link:
    textColor: "{colors.bone}"
    padding: "6px 0"
  text-button:
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    padding: "6px 0"
  post-row:
    textColor: "{colors.bone}"
    typography: "{typography.post-title}"
  post-row-hover:
    textColor: "{colors.born}"
  rule-input:
    textColor: "{colors.bone}"
    padding: "0"
    width: "100%"
  code-block:
    backgroundColor: "{colors.code-ground}"
    textColor: "{colors.muted}"
    typography: "{typography.code}"
    padding: "22px 24px"
  demo-frame:
    backgroundColor: "{colors.ground-raised}"
    textColor: "{colors.text}"
  next-post:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ground}"
---

# Design System: Harry's Blog

## Overview

**Creative North Star: "The page grows from a rule"**

Each page has a word. The page runs it through the Game of Life and stacks every generation behind the last as a layer of cubes. The drawing is computed in the browser and visitors can change it: edit the rule, flip a cell on the homepage, or point at a post to grow its word.

Everything else is plain: large bold sans text on navy, no cards, no icons for decoration. The homepage is loud on the left and readable on the right. An article has one strip of cubes above its title, then stays quiet.

**Key Characteristics:**

- One live drawing, the sculpture, instead of illustrations.
- Navy, bone, coral and teal, always flat.
- Square corners everywhere.
- One typeface, with its mono for code.
- The page answers actions with coral and with growth.

## Colors

Navy ground, bone type, and two accents whose names come from the cells: newborn coral and dying teal.

### Primary

- **Newborn coral** (`born`): newborn cells, hover, text selection, the caret, list markers, the hovered cell, and the underline of an invalid field. `born-text` is the lighter step for error messages; `born-code` is for strings in code.

### Secondary

- **Dying teal** (`dying`): cells about to die, the focus outline, link underlines in prose, and keys in code.

### Neutral

- **Navy** (`ground`): the page. `ground-raised` is behind inline code and demo frames; `code-ground` is behind code blocks; `line` is the scrollbar and the bar of a demo's browser frame.
- **Bone** (`bone`): settled cells, headings, links and navigation. Also the ground of the About and next-post bands, where headings are `ground` and body text is `text-on-bone`.
- **Text** (`text`): body copy on navy. **Muted** (`muted`): dates, notes, captions and code punctuation.

### Cube tones

Each cube has three flat tones: face, side, underside. The faces are `bone`, `born` and `dying`; the other two use the matching `-side` and `-under` colors. These six appear only in the drawing.

**The Newborn Rule.** Coral means something just changed or is being pointed at. It is never a background for a section or a color for body text.

**The Bone Band Rule.** On bone, focus outlines switch from teal to navy, because teal does not show there. Coral on bone is only ever an underline.

## Typography

**Display and body font:** Atkinson Hyperlegible Next, named `Atkinson Next` in CSS, with system-ui.
**Code font:** Atkinson Hyperlegible Mono, named `Atkinson Mono`, with ui-monospace.

Both are self-hosted. Hierarchy comes from size and weight, not from a second family.

### Hierarchy

- **Display:** article titles.
- **Lead:** the newest post on the homepage. The About statement is larger, clamp(38px, 5.2vw, 84px), with the same weight.
- **Headline / Title:** h2 and h3 in articles.
- **Post title:** rows in the post list from 900px up; 20px below that.
- **Prose:** article text, at most 41rem wide; 18px/1.62 below 600px. About text is 19px/1.6, at most 62ch.
- **Body:** the page default.
- **Label:** navigation, small controls and the rule's label.
- **Code:** blocks; 15px below 600px. Inline code is 0.92em of its surroundings.

Dates and counts use tabular figures. The rule field is sans at weight 650, clamp(44px, 4.44vw, 84px), and shrinks to fit long rules.

## Layout

- The side margin is `gutter`. The header is 64px high and the homepage drawing runs under it.
- **Homepage, 900px and up:** the drawing fills the left 72vw. The text column starts at 74.44vw and ends at the gutter. The first screen holds the newest post, five more, and the rule at the bottom; older posts follow in the same column.
- **Homepage, below 900px:** the drawing comes first, min(92vw, 520px) high, then everything in one column.
- **Homepage exceptions:** the lead title is 34px from 900 to 1180px wide; spacing tightens when a wide window is 800px high or less.
- **Article:** one centered column. From 1240px it gains 200px side columns with a 40px gap, and the right one holds a sticky contents list. Demos may reach 56rem.
- **Below 600px:** code blocks and demos run edge to edge.

Rows are separated by space, not lines. The one ruled list is Interests, with 2px navy lines on bone.

## Elevation & Depth

There are no drop shadows, glows, gradients or blur. Depth belongs to the sculpture, which draws it as an oblique projection: each generation moves about 0.13 of a cell left and 0.49 of a cell down. Interface surfaces are separated by flat color alone.

The only `box-shadow` is a solid 3px line under the rule field: teal on focus, coral when invalid.

## Shapes

Corners are square and no radius is set. Letters are drawn on a 7 by 12 grid of cells, 11 cells apart. List markers are squares. The site icon is an H made from the same cells.

## Components

### Sculpture

The signature element, `Sculpture` in `js/grid.js`. A host element plus a layout function gives a canvas that redraws on resize.

- Generation 0 is always bone, eight layers thick, with faint navy hairlines between cells. After that, cells are coral when newborn, teal when they die next, bone otherwise.
- Growth takes 0.9 to 3.2 seconds and starts slowly. The new word grows over the old one.
- The homepage grows HARRY and signs off with CHEERS; both can be edited cell by cell. An article grows its `data-word` in the banner, which cannot.
- The visitor's rule is kept for the session and used on every page. The default is B3/S23.
- The canvas is hidden from screen readers, so nothing may be said only in the drawing.
- Words use the letters in `GLYPHS`: A to I, K, M to P, R to U, Y, Z and 2. Add a glyph before using any other.

### Post row

Title, optional one-line excerpt, date. The whole row is the link. Hover turns the title coral; focus outlines the row in teal. With a mouse or keyboard on wide screens, resting on a row for 180ms grows its word, and the name returns 1.4 seconds after leaving.

### Links and buttons

There are no filled buttons. Actions are bone text with a 2px underline ("Read it", "Try HighLife") that turns coral on hover; the "Read it" underline also moves closer. Navigation has no underline until hover, then a 3px coral one.

### Rule field

A borderless input set as display type, with its label below. It applies 550ms after typing stops, or on Enter. The note underneath gives a hint, then "Growing…", then the counts. Errors say what to type and use `born-text`.

### Demo frame

`<demo-specimen>` in `js/specimen.js`. A `ground-raised` box with a bold label, optional controls, a Reset button, the stage and a caption. `frame="browser"` adds an address bar and a white window. The demos inside keep their own look; `css/article.css` maps the color and font names they ask for onto this system.

### Code

Blocks on `code-ground`, scrolling sideways, with teal keys and `born-code` strings. Inline code sits on `ground-raised` in bone.

### Bands

About (homepage) and next post (article) are full-width bone sections that follow the main content.

### Motion and focus

Interface transitions take 0.2 to 0.4 seconds with `--out`, cubic-bezier(0.16, 1, 0.3, 1). With reduced motion, the drawing appears finished, posts do not plant their words, and scrolling does not animate. The focus outline is 3px, offset 4px.

## Do's and Don'ts

### Do:

- **Do** give every new post a `data-word` that can be drawn with the existing glyphs, or draw the missing one.
- **Do** keep article text to 41rem and let only demos go wider, up to 56rem.
- **Do** use coral for hover and change, and teal for focus.
- **Do** switch focus outlines to navy on bone.
- **Do** keep every post readable and reachable without the drawing.

### Don't:

- **Don't** add rounded corners, drop shadows, glows or gradients to the interface.
- **Don't** use the side and underside tones outside the drawing.
- **Don't** add another typeface, or set anything but code in the mono.
- **Don't** put posts in cards or draw lines between them.
- **Don't** put another sculpture beside article text; the banner is the only one there.
