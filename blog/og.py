"""
Open Graph images: the 1200x630 cards shown when a page is shared.
"""

import logging
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

logger = logging.getLogger(__name__)

# The site's own variable font; Pillow reads WOFF2
SANS = (
    Path(__file__).parent.resolve()
    / "static/fonts/atkinson-hyperlegible-next-latin.woff2"
)
TITLE_WEIGHT, SMALL_WEIGHT = 740, 500

WIDTH, HEIGHT = 1200, 630
PADDING = 80
ACCENT_WIDTH = 12

# The site's colours, from styles.css
BACKGROUND = "#0b1236"
HEADING = "#f4f0e4"
MUTED = "#a9b0cf"
LINE = "#2b3568"
ACCENT = "#ff5f3d"

TITLE_SIZES = (76, 68, 60, 54, 48)
TITLE_MAX_LINES = 4
TITLE_LINE_HEIGHT = 1.18
SMALL_SIZE = 28


def _font(weight: int, size: int) -> ImageFont.FreeTypeFont:
    """
    Load the font at *weight* and *size*, or Pillow's own if it can't be read.
    """
    try:
        font = ImageFont.truetype(SANS, size)
        font.set_variation_by_axes([weight])
        return font
    except OSError as e:
        logger.warning("Can't load font %s (%s), using the default", SANS.name, e)
        return ImageFont.load_default(size)


def _wrap(text: str, font: ImageFont.FreeTypeFont, width: int) -> list[str]:
    """
    Break *text* into lines no wider than *width*, splitting on spaces.
    """
    lines: list[str] = []
    for word in text.split():
        candidate = f"{lines[-1]} {word}" if lines else word
        if lines and font.getlength(candidate) <= width:
            lines[-1] = candidate
        else:
            lines.append(word)
    return lines


def _fit_title(text: str, width: int) -> tuple[ImageFont.FreeTypeFont, list[str]]:
    """
    Pick the largest title size that fits, clipping the last line if none do.
    """
    for size in TITLE_SIZES:
        font = _font(TITLE_WEIGHT, size)
        lines = _wrap(text, font, width)
        if len(lines) <= TITLE_MAX_LINES:
            return font, lines

    lines = lines[:TITLE_MAX_LINES]
    last = lines[-1]
    while last and font.getlength(last + "…") > width:
        last = last.rsplit(" ", 1)[0] if " " in last else last[:-1]
    lines[-1] = last.rstrip(" .,;:-") + "…"
    return font, lines


def render_card(title: str, footer: str, out_path: Path, tags: list[str] = ()) -> None:
    """
    Draw a card with the site name, *title*, *footer* and optional *tags*.
    """
    image = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(image)
    small = _font(SMALL_WEIGHT, SMALL_SIZE)
    text_width = WIDTH - 2 * PADDING

    draw.rectangle((0, 0, ACCENT_WIDTH - 1, HEIGHT), fill=ACCENT)
    draw.text((PADDING, PADDING), "Harry's Blog", font=small, fill=MUTED, anchor="lt")

    # Title, centered vertically between the header and the footer rule
    font, lines = _fit_title(title, text_width)
    line_height = round(font.size * TITLE_LINE_HEIGHT)
    block_height = line_height * len(lines)
    rule_y = HEIGHT - PADDING - SMALL_SIZE - 32
    top = PADDING + SMALL_SIZE
    y = top + (rule_y - top - block_height) // 2
    for line in lines:
        draw.text((PADDING, y), line, font=font, fill=HEADING, anchor="lt")
        y += line_height

    draw.line((PADDING, rule_y, WIDTH - PADDING, rule_y), fill=LINE, width=2)
    footer_y = HEIGHT - PADDING
    draw.text((PADDING, footer_y), footer, font=small, fill=MUTED, anchor="ls")

    # Tags sit at the right edge; keep as many as fit beside the footer
    room = text_width - small.getlength(footer) - 48
    shown = ""
    for tag in (f"#{t.lower()}" for t in tags):
        candidate = f"{shown}  {tag}" if shown else tag
        if small.getlength(candidate) > room:
            break
        shown = candidate
    if shown:
        draw.text((WIDTH - PADDING, footer_y), shown, font=small, fill=ACCENT, anchor="rs")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(out_path, optimize=True)
