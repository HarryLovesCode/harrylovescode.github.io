# brain_dump.exe

![Space Odyssey](blog/static/android-chrome-192x192.png)

A blog with a custom static-site generator based on the lovely: [Carl Öst Wilkens´ Blog](https://ostwilkens.se/). It tweaks a few things, but ~does not deviate a whole lot~ deviates a ton.

Main changes are:

- Mermaid enabled
- File-watching
- Hot-reloading
- Basic front-matter support
- Images (and image resize, compression as Webp)

```
cd blog && LIVE_RELOAD=1 uv run main.py
```

## Writing a post

Each post is a folder in `blog/posts` with an `index.md`. Its front matter takes:

- `date`: month-day-year, e.g. `12-19-2026`.
- `tags`, `title`, `description`: optional.
- `artifact: true`: optional, for a short note without a reading time or older/newer links.
- `word`: optional, what the sculpture grows for this post. One to nine letters or digits. Without it, the longest word of the title that fits.
- `teaser`: optional, one line shown once the post moves down to "Earlier". Without it, the first sentence.

A title is split at its first ` - `: the rest becomes the subtitle on the post's page.
