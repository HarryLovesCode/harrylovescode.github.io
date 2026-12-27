import html
import json
import logging
import math
import os
import re
import shutil
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Set, Tuple

import markdown2
import yaml
from images import compress_image, filter_invalid_images, image_size
from jinja2 import Environment, FileSystemLoader, Template
from og import render_card
from rss import SITE_URL, write_feed

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

EXCERPT_LENGTH = 250
WORDS_PER_MINUTE = 220
PHOTOS_PER_ROW = 3

# A paragraph holding nothing but one image
PHOTO_PARAGRAPH = r"<p><img [^>]*/></p>"
PHOTO_RUN = re.compile(rf"{PHOTO_PARAGRAPH}(?:\s*{PHOTO_PARAGRAPH})+")

# Which header nav item each static page belongs to
PAGE_SECTIONS = {"interests": "interests"}

# The script each kind of page runs, from static/
HOME_SCRIPT, PAGE_SCRIPT, POST_SCRIPT = "home.js", "farewell.js", "article.js"

# What the sculpture can grow: the glyphs in static/grid.js, in a width that fits
SCULPTURE_WORD = re.compile(r"[A-Z0-9]{1,9}")

# Files beside a post's index.md that are published as they are
POST_ASSET_SUFFIXES = {".js", ".css"}

# A custom element's name always holds a hyphen, e.g. <demo-specimen>
CUSTOM_ELEMENT = r"[a-z][a-z0-9]*-[a-z0-9-]*"


class BlogMarkdown(markdown2.Markdown):
    """
    Markdown that treats custom elements as block HTML.

    markdown2 only passes a fixed list of block tags through untouched, so
    `<demo-specimen>` would otherwise be wrapped in a paragraph.
    """

    _strict_tag_block_re = re.compile(
        markdown2.Markdown._strict_tag_block_re.pattern.replace(
            "<(", f"<({CUSTOM_ELEMENT}|", 1
        ),
        re.X | re.M,
    )
    _liberal_tag_block_re = re.compile(
        markdown2.Markdown._liberal_tag_block_re.pattern.replace(
            "<(", f"<({CUSTOM_ELEMENT}|", 1
        ),
        re.X | re.M,
    )


SITE_NAME = "Harry's Blog"
SITE_DESCRIPTION = "Notes and essays by Harry"
AUTHOR_NAME = "Harry"
PAGE_DESCRIPTIONS = {
    "interests": (
        "About Harry, a full-stack engineer working in Python and TypeScript, "
        "with interests in AI, developer tooling, data and self-hosting."
    ),
}
SITE_OG_IMAGE = "og/site.png"


@dataclass(frozen=True)
class Config:
    base_dir: Path = Path(__file__).parent.resolve()
    posts_dir: Path = base_dir / "posts"
    pages_dir: Path = base_dir / "pages"
    output_dir: Path = base_dir / "build"
    template_path: Path = base_dir / "static" / "template.html"
    static_dir: Path = base_dir / "static"


@dataclass(frozen=True)
class Meta:
    """
    What a page tells search engines and link previews about itself.
    """

    title: str
    description: str
    path: str  # e.g. '/posts/initial-commit'
    image_path: str = SITE_OG_IMAGE  # relative to the site root
    type: str = "website"
    published: str | None = None

    @property
    def url(self) -> str:
        return SITE_URL + self.path

    @property
    def image(self) -> str:
        return f"{SITE_URL}/{self.image_path}"

    @property
    def page_title(self) -> str:
        return self.title if self.title == SITE_NAME else f"{self.title} · {SITE_NAME}"

    @property
    def json_ld(self) -> str | None:
        """
        schema.org description of a post, ready to embed in a <script> tag.
        """
        if self.type != "article":
            return None
        data = {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": self.title,
            "description": self.description,
            "datePublished": self.published,
            "image": self.image,
            "url": self.url,
            "author": {"@type": "Person", "name": AUTHOR_NAME, "url": SITE_URL},
        }
        # "<" is escaped so that no value can close the script tag
        return json.dumps(data).replace("<", "\\u003c")


@dataclass(frozen=True)
class Page:
    name: str  # e.g. 'about'
    filename: str  # e.g. 'about.html'
    display_name: str  # e.g. 'About'


@dataclass
class Post:
    artifact: bool
    code: str
    title: str
    date: datetime
    tags: list[str]
    excerpt: str
    content_html: str  # full article, used by the feed
    body_html: str  # article without title and tags, used by the pages
    reading_minutes: int
    description: str | None  # front-matter override of the excerpt
    word: str  # what the sculpture grows for this post
    teaser: str  # one line for the landing page
    link_path: Path  # relative path used in links

    @property
    def url(self) -> str:
        return "/" + self.link_path.with_suffix("").as_posix()

    @property
    def name(self) -> str:
        """The title up to its first " - "."""
        return self.title.partition(" - ")[0]

    @property
    def subtitle(self) -> str:
        return self.title.partition(" - ")[2]

    @property
    def sections(self) -> list[tuple[str, str]]:
        """(id, text) of each H2, for the table of contents."""
        found = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', self.body_html, re.DOTALL)
        return [(id, re.sub(r"<[^>]+>", "", heading)) for id, heading in found]

    @property
    def og_image_path(self) -> str:
        return f"og/posts/{self.code}.png"

    @property
    def meta(self) -> Meta:
        return Meta(
            title=self.title,
            # The excerpt holds entities from markdown2; the template escapes again
            description=self.description
            or html.unescape(self.excerpt)
            or SITE_DESCRIPTION,
            path=self.url,
            image_path=self.og_image_path,
            type="article",
            published=self.date.strftime("%Y-%m-%d"),
        )


def load_template(template_path: Path) -> str:
    """
    Read the template file.
    """
    return template_path.read_text(encoding="utf-8")


def discover_pages(pages_dir: Path) -> List[Page]:
    """
    Return a sorted list of Page objects found in *pages_dir*.
    """
    pages = []

    for entry in sorted(pages_dir.iterdir()):
        if entry.suffix.lower() == ".html":
            name = entry.stem
            display_name = name.capitalize()
            pages.append(
                Page(name=name, filename=entry.name, display_name=display_name)
            )
    return pages


def ensure_dirs(paths: Iterable[Path]) -> None:
    """
    Create directories if they don't exist.
    """
    for path in paths:
        path.mkdir(parents=True, exist_ok=True)


def extract_front_matter(md_text: str) -> Tuple[Dict, str]:
    """
    Split *md_text* into (metadata_dict, body_text).

    Front-matter is expected to be wrapped in `---` at the start of the file.
    """
    if md_text.startswith("---"):
        parts = md_text.split("---", 2)
        front_matter_yaml = parts[1]
        body = parts[2] if len(parts) > 2 else ""
        metadata = yaml.safe_load(front_matter_yaml) or {}
        return metadata, body

    return {}, md_text


def extract_title(body: str) -> str:
    """
    Return the first H1 heading from *body*.
    Falls back to the very first non-empty line if no H1 is found.
    """
    match = re.search(r"^#\s*(.*)", body, flags=re.MULTILINE)

    if match:
        return match.group(1).strip()
    lines = [ln for ln in body.splitlines() if ln.strip()]

    return lines[0].strip() if lines else "Untitled"


def extract_tags_from_title(title: str) -> Tuple[List[str], str]:
    """
    Detect leading `[Tag]` tokens and return them along with the cleaned title.
    Example: "[news][python] My Post" → (["news", "python"], "My Post")
    """
    tags = []
    match = re.match(r"^\s*((?:$[^$]+$\s*)+)", title)
    if match:
        prefix = match.group(1)
        tags = [t.strip() for t in re.findall(r"$([^$]+)$", prefix)]
        title = title[len(prefix) :].strip()

    return tags, title


def extract_excerpt(body: str) -> str:
    """
    Grab the first paragraph (or first block of text separated by double newlines),
    convert it to Markdown → HTML → plain text and truncate to 150 chars.
    """
    paragraphs = [p for p in body.split("\n\n") if p.strip() and "#" not in p]
    if not paragraphs:
        return ""

    first_para = paragraphs[0]
    html_frag = markdown2.markdown(
        first_para,
        extras=["fenced-code-blocks", "header-ids"],
    )
    text = re.sub(r"<[^>]+>", "", html_frag).strip().replace("\n", " ")
    if len(text) > EXCERPT_LENGTH:
        clipped = text[: EXCERPT_LENGTH - 3].rsplit(" ", 1)[0]
        return clipped.rstrip(" .,;:") + "..."

    return text


def pick_word(chosen: object, title: str, post_code: str) -> str:
    """
    The word a post's sculpture grows: `word` from its front matter, or else
    the longest word of the title that fits.
    """
    if chosen is not None:
        word = str(chosen).upper()
        if SCULPTURE_WORD.fullmatch(word):
            return word
        logging.warning(
            f"Can't draw word '{chosen}' in {post_code}: use 1-9 letters or digits"
        )
    words = re.findall(r"[A-Z0-9]+", title.upper())
    fitting = [word for word in words if SCULPTURE_WORD.fullmatch(word)]
    return max(fitting, key=len, default="HARRY")


def first_sentence(text: str) -> str:
    return re.split(r"(?<=[.!?])\s", text, maxsplit=1)[0]


def convert_markdown(md: str) -> str:
    """
    Render Markdown to HTML with the required extras.
    """
    return BlogMarkdown(
        extras=["fenced-code-blocks", "header-ids", "mermaid", "tables"],
    ).convert(md)


def strip_title(html: str) -> str:
    """
    Remove the first H1, which the page templates render themselves.
    """
    return re.sub(r"<h1[^>]*>.*?</h1>\s*", "", html, count=1, flags=re.DOTALL)


def estimate_reading_minutes(html: str) -> int:
    """
    Rough reading time for rendered HTML, never less than a minute.
    """
    words = len(re.sub(r"<[^>]+>", "", html).split())
    return max(1, math.ceil(words / WORDS_PER_MINUTE))


def group_photos(html: str, post_dir: Path) -> str:
    """
    Lay consecutive images out as rows of equal height.

    Each image grows in proportion to its aspect ratio, so nothing is cropped.
    """

    def size_image(tag: str) -> str:
        src = re.search(r'src="([^"]+)"', tag)
        size = image_size(post_dir / Path(src.group(1)).name) if src else None
        if not size:
            return tag
        width, height = size
        attrs = (
            f'width="{width}" height="{height}" '
            f'style="flex-grow: {round(100 * width / height)}"'
        )
        return tag.replace("<img ", f"<img {attrs} ", 1)

    def build_rows(match: re.Match) -> str:
        images = [size_image(tag) for tag in re.findall(r"<img [^>]*/>", match.group(0))]
        rows = [
            images[i : i + PHOTOS_PER_ROW]
            for i in range(0, len(images), PHOTOS_PER_ROW)
        ]
        return "\n".join(f'<div class="photo-row">{"".join(row)}</div>' for row in rows)

    return PHOTO_RUN.sub(build_rows, html)


def process_post(
    post_code: str, post_dir: Path, output_images_dir: Path, img_set: Set[str]
) -> Post | None:
    """
    Read a single post, parse its content and return a `Post` object.

    *post_dir* must contain an `index.md`.  Images are copied/compressed to
    *output_images_dir*.  Duplicate images across posts are skipped.
    """
    index_md = post_dir / "index.md"
    if not index_md.is_file():
        logging.warning(f"Missing index.md in {post_dir}")
        return None

    md_text = index_md.read_text(encoding="utf-8")
    metadata, body = extract_front_matter(md_text)

    raw_title = extract_title(body)
    date_str = metadata.get("date", "01-01-1997")
    try:
        date_obj = datetime.strptime(date_str, "%m-%d-%Y")
    except ValueError:
        logging.warning(
            f"Invalid date '{date_str}' in {post_code}, defaulting to 01-01-1997"
        )
        date_obj = datetime(1997, 1, 1)

    # Tag get
    if isinstance(metadata.get("tags"), list):
        tags = metadata["tags"]
    elif isinstance(metadata.get("tags"), str):
        tags = [t.strip() for t in metadata["tags"].split(",") if t.strip()]
    else:
        tags = []
    title = raw_title
    if not tags:  # try to pull tags from the title itself
        extracted, cleaned = extract_tags_from_title(raw_title)
        tags = extracted
        title = cleaned

    # Front-matter can override the title
    title = metadata.get("title", title)
    body = re.sub(r"(?m)^#\s*(?:$[^$]+$\s*)*(.*)$", r"# \1", body, count=1)

    excerpt_text = extract_excerpt(body)

    # Markdown + Code helpers
    html_content = convert_markdown(body)
    # html_content = add_line_numbers(html_content)

    # Fix image paths
    html_content = html_content.replace('<img src="', '<img src="/posts/images/')

    artifact = metadata.get("artifact", False)
    body_html = strip_title(html_content)
    reading_minutes = estimate_reading_minutes(body_html)
    if artifact:
        body_html = group_photos(body_html, post_dir)

    tag_templ_src = open(Config.base_dir / "templates" / "post-tags.html").read()
    tag_templ = Template(tag_templ_src)

    # Handle tags
    if tags:
        tag_html = tag_templ.render(tags=tags)
        if "</h1>" in html_content:
            html_content = html_content.replace("</h1>", f"</h1>{tag_html}", 1)
        else:
            html_content = tag_html + html_content

    for img_name in filter_invalid_images(post_dir):
        if img_name in img_set:
            continue
        src_path = post_dir / img_name
        dst_path = output_images_dir / img_name
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        compress_image(src_path, dst_path, quality=85)
        img_set.add(img_name)

    # Scripts and styles go to their own folder, served at
    # /posts/assets/<post_code>/<name>. A folder named after the post would
    # shadow the post's own URL.
    assets_dir = output_images_dir.parent / "assets" / post_code
    for asset in post_dir.iterdir():
        if asset.is_file() and asset.suffix.lower() in POST_ASSET_SUFFIXES:
            assets_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(asset, assets_dir / asset.name)

    link_path = Path("posts") / f"{post_code}.html"

    return Post(
        artifact=artifact,
        code=post_code,
        title=title,
        date=date_obj,
        tags=tags,
        excerpt=excerpt_text,
        content_html=html_content,
        body_html=body_html,
        reading_minutes=reading_minutes,
        description=metadata.get("description"),
        word=pick_word(metadata.get("word"), title, post_code),
        # The excerpt holds entities from markdown2; the template escapes again
        teaser=metadata.get("teaser") or first_sentence(html.unescape(excerpt_text)),
        link_path=link_path,
    )


def render_template(
    template: str,
    content: str,
    pages: List[Page],
    meta: Meta,
    script: str,
    section: str | None = None,
) -> str:
    """
    Render a Jinja2 template using content + page nav context.
    """
    return Template(template).render(
        content=content, pages=pages, meta=meta, script=script, section=section
    )


def build_post_content(post: Post, older: Post | None, newer: Post | None) -> str:
    """
    Return the HTML for a single post: details, title, body and neighbors.
    """
    post_template = (Config.base_dir / "templates" / "post.html").read_text(
        encoding="utf-8"
    )

    return Template(post_template).render(post=post, older=older, newer=newer)


def render_posts(
    posts: List[Post], template: str, pages: List[Page], output_dir: Path
) -> None:
    """
    Write each post's rendered HTML to *output_dir*.

    *posts* must be sorted newest first. Artifacts are left out of the
    older/newer links.
    """
    articles = [post for post in posts if not post.artifact]

    for post in posts:
        older = newer = None
        if not post.artifact:
            index = articles.index(post)
            newer = articles[index - 1] if index > 0 else None
            older = articles[index + 1] if index + 1 < len(articles) else None

        content = build_post_content(post, older, newer)
        rendered = render_template(template, content, pages, post.meta, POST_SCRIPT)
        out_path = output_dir / f"{post.code}.html"
        out_path.write_text(rendered, encoding="utf-8")
        logging.info(f"Rendered {post.code} → {out_path.name}")


def render_pages(
    pages: List[Page],
    posts: List[Post],
    template: str,
    output_dir: Path,
) -> None:
    """
    Render the static pages. Each is a Jinja2 template that is given the posts,
    newest first, and can include the others and anything in templates/.
    """
    env = Environment(
        loader=FileSystemLoader([Config.pages_dir, Config.base_dir / "templates"])
    )

    for page in pages:
        section = PAGE_SECTIONS.get(page.name)
        content = env.get_template(page.filename).render(posts=posts, section=section)

        if page.name == "index":
            meta = Meta(title=SITE_NAME, description=SITE_DESCRIPTION, path="/")
        else:
            meta = Meta(
                title=page.display_name,
                description=PAGE_DESCRIPTIONS.get(page.name, SITE_DESCRIPTION),
                path=f"/{page.name}",
            )
        rendered_page = render_template(
            template,
            content,
            pages,
            meta,
            HOME_SCRIPT if page.name == "index" else PAGE_SCRIPT,
            section,
        )
        out_name = "index.html" if page.name == "index" else page.filename
        out_path = output_dir / out_name
        out_path.write_text(rendered_page, encoding="utf-8")
        logging.info(f"Rendered {out_name}")


def render_og_images(posts: List[Post], output_dir: Path) -> None:
    """
    Draw the link-preview card for the site and for each post.
    """
    site_host = SITE_URL.removeprefix("https://")
    render_card(SITE_DESCRIPTION, site_host, output_dir / SITE_OG_IMAGE)

    for post in posts:
        details = f"{post.date.strftime('%b')} {post.date.day}, {post.date.year}"
        if not post.artifact:
            details += f" · {post.reading_minutes} min read"
        render_card(post.title, details, output_dir / post.og_image_path, post.tags)


def write_sitemap(pages: List[Page], posts: List[Post], output_dir: Path) -> None:
    """
    List every page's canonical URL in sitemap.xml.
    """
    entries = [
        (SITE_URL + ("/" if page.name == "index" else f"/{page.name}"), None)
        for page in pages
    ]
    entries += [(post.meta.url, post.meta.published) for post in posts]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url, lastmod in entries:
        modified = f"<lastmod>{lastmod}</lastmod>" if lastmod else ""
        lines.append(f"  <url><loc>{html.escape(url)}</loc>{modified}</url>")
    lines.append("</urlset>")

    (output_dir / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def copy_static(static_dir: Path, output_dir: Path) -> None:
    """
    Copy all files (and sub-directories) from *static_dir* to *output_dir*.
    """
    for item in static_dir.iterdir():
        # The page template is a build input, not a page
        if item == Config.template_path:
            continue
        dest = output_dir / item.name
        if item.is_file():
            shutil.copy2(item, dest)
        else:
            shutil.copytree(item, dest, dirs_exist_ok=True)


def ssg() -> None:
    """
    Run the static site generator.
    """
    config = Config()

    template = load_template(config.template_path)
    pages = discover_pages(config.pages_dir)

    ensure_dirs(
        {
            config.output_dir,
            config.output_dir / "posts",
            config.output_dir / "posts" / "images",
        }
    )

    img_set: Set[str] = set()
    posts: List[Post] = []

    for entry in sorted(config.posts_dir.iterdir()):
        if not entry.is_dir():
            continue
        post = process_post(
            entry.name, entry, config.output_dir / "posts" / "images", img_set
        )
        if post:
            posts.append(post)

    posts.sort(key=lambda p: p.date, reverse=True)
    render_posts(posts, template, pages, config.output_dir / "posts")
    render_pages(pages, posts, template, config.output_dir)
    write_feed(posts, config.output_dir)
    write_sitemap(pages, posts, config.output_dir)
    render_og_images(posts, config.output_dir)
    copy_static(config.static_dir, config.output_dir)


if __name__ == "__main__":
    import argparse
    import asyncio

    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--dev", action="store_true", help="Run dev server with live reload"
    )
    parser.add_argument("--host", default="127.0.0.1", help="Dev server host")
    parser.add_argument("--port", type=int, default=8000, help="Dev server port")
    args = parser.parse_args()

    ssg()

    live_env = os.getenv("LIVE_RELOAD")
    if args.dev or (live_env and live_env != "0"):
        # Import dev server only when requested so CI remains unaffected
        from dev_server import run_dev

        try:
            asyncio.run(run_dev(ssg, host=args.host, port=args.port))
        except KeyboardInterrupt:
            print("Dev server stopped")
