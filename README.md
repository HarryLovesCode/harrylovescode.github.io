# brain_dump.exe

![Space Odyssey](blog/static/android-chrome-192x192.png)

A blog with a custom static-site generator based on the lovely: [Carl Öst Wilkens´ Blog](https://ostwilkens.se/). It tweaks a few things, but ~does not deviate a whole lot~ deviates a ton.

Main changes are:

- Mermaid diagrams, rendered with [Pele](https://github.com/obsidianmd/pele)
- File-watching
- Hot-reloading
- Basic front-matter support
- Images (and image resize, compression as Webp)

```
cd blog && LIVE_RELOAD=1 uv run main.py
```
