# Ground-up prototype

A fresh design for Harry's Blog: the homepage and one full article. It stands apart from the live site and needs no build step.

Run it from the repository root, then open http://localhost:8795:

    python3 -m http.server 8795 -d mockups/ground-up

It needs a server because the scripts are JavaScript modules, which browsers won't load from a file.

- `index.html`, `feedback.html`: the two pages.
- `js/grid.js`: the drawing. It runs a word through the Game of Life and stacks every generation behind the last.
- `js/home.js`, `js/article.js`: what each page does with it.
- `js/demos.js`: copied unchanged from `blog/posts/feedback/`. `js/specimen.js` is the blog's own demo frame, restyled.
- `tools_article.py`: writes `feedback.html` from the post's Markdown, words untouched. Its page shell is the part that would become a template.
- `PRODUCT.md`, `DESIGN.md`, `.impeccable/`: design notes, and the directions that were considered.

Each post plants one word, set by `data-word`. A new word can use the letters already drawn in `js/grid.js`; add a letter there if one is missing.

Not included: the other eleven posts link to the live site, as does RSS. Both pages carry `noindex`.
