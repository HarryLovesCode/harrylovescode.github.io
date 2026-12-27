#!/usr/bin/env python3
"""Turn blog/posts/feedback/index.md into feedback.html, words untouched.

Standard library only, and only the Markdown this one post uses. In the real
site this is the job of blog/render.py; the page shell below is the template.
Run from this folder: python3 tools_article.py
"""
import html, re
from pathlib import Path

HERE = Path(__file__).parent
source = (HERE / "../../blog/posts/feedback/index.md").read_text()
_, front, body = source.split("---\n", 2)
words = len(re.sub(r"<[^>]+>|```.*?```", " ", body, flags=re.S).split())


def inline(text):
    codes = []
    def stash(m):
        codes.append(f"<code>{html.escape(m[1], False)}</code>")
        return f"\0{len(codes) - 1}\0"
    text = re.sub(r"`([^`]+)`", stash, text)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*(.+?)\*", r"<em>\1</em>", text)
    return re.sub(r"\0(\d+)\0", lambda m: codes[int(m[1])], text)


def json_code(text):
    text = html.escape(text, False)
    text = re.sub(r'("(?:[^"\\]|\\.)*")(\s*:)?', lambda m:
        f'<span class="k">{m[1]}</span>{m[2]}' if m[2] else f'<span class="s">{m[1]}</span>', text)
    return text


out, toc, title = [], [], ""
# Fenced code holds blank lines, so lift it out before splitting into blocks.
fences = []
def lift(m):
    fences.append(m[1])
    return f"\n\nFENCE{len(fences) - 1}\n\n"
flat = re.sub(r"```json\n(.*?)```", lift, body, flags=re.S)
for block in re.split(r"\n\s*\n", flat.strip()):
    block = block.strip()
    if m := re.fullmatch(r"FENCE(\d+)", block):
        out.append(f'<pre tabindex="0"><code>{json_code(fences[int(m[1])].rstrip())}</code></pre>')
    elif block.startswith("# "):
        title = block[2:]
    elif m := re.match(r"(##+) (.*)", block):
        level, text = len(m[1]), m[2]
        slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
        out.append(f'<h{level} id="{slug}">{html.escape(text, False)}</h{level}>')
        if level == 2:
            toc.append((slug, text))
    elif block.startswith("- "):
        items = re.split(r"\n- ", block[2:])
        out.append("<ul>\n" + "\n".join(f"  <li>{inline(i)}</li>" for i in items) + "\n</ul>")
    elif block.startswith("<script"):
        continue  # loaded in the head
    elif block.startswith("<"):
        out.append(block)
    else:
        out.append(f"<p>{inline(block)}</p>")

name, _, subtitle = title.partition(" - ")
contents = "\n".join(f'          <li><a href="#{s}">{html.escape(t, False)}</a></li>' for s, t in toc)
page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title, False)} | Harry's Blog</title>
  <meta name="description" content="Feedback has to be the most important part of an application.">
  <meta name="theme-color" content="#0b1236">
  <meta name="robots" content="noindex">
  <link rel="icon" href="assets/icon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/atkinson-hyperlegible-next-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="css/site.css">
  <link rel="stylesheet" href="css/article.css">
  <script src="js/specimen.js"></script>
  <script type="module" src="js/demos.js"></script>
  <script type="module" src="js/article.js"></script>
</head>
<body data-word="FEEDBACK">
  <a class="skip" href="#article">Skip to the article</a>
  <header class="site-header">
    <a class="site-name" href="index.html">Harry</a>
    <nav aria-label="Main">
      <a href="index.html#posts">Posts</a>
      <a href="index.html#interests">Interests</a>
      <a href="https://github.com/harrylovescode">GitHub</a>
    </nav>
  </header>

  <div class="banner"></div>

  <main class="article" id="article">
    <article class="prose">
      <header class="article-head">
        <h1>{html.escape(name, False)}</h1>
        <p class="subtitle">{html.escape(subtitle, False)}</p>
        <p class="meta"><time datetime="2026-12-19">Dec 19, 2026</time> <span>{max(1, round(words / 220))} min read</span> <span>Web, AI</span></p>
      </header>

{chr(10).join(out)}
    </article>
    <nav class="contents" aria-label="On this page">
      <h2>On this page</h2>
      <ol>
{contents}
      </ol>
    </nav>
  </main>

  <nav class="next" aria-label="More posts">
    <a href="https://harrylovescode.github.io/posts/emdash-in-browser">
      <span>Older</span>
      <strong>Free as in beer, part 2 - EmDash.</strong>
    </a>
    <a href="index.html#posts">All posts</a>
  </nav>
</body>
</html>
"""
(HERE / "feedback.html").write_text(page)
print(words, "words,", len(toc), "sections,", len(fences), "code blocks")
