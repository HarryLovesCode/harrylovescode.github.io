---
date: 12-27-2026
description: "Porting WebKit to the reMarkable 2: no GPU, 16 greys, and a screen that hates being looked at twice. With a pretend e-ink panel you can poke at."
tags:
  - E-ink
  - C++
  - Web
word: EINK
teaser: "No GPU, 16 greys, and a screen that hates being looked at twice."
---

# A Browser on Paper - Porting WebKit to the reMarkable 2
<link rel="stylesheet" href="/posts/assets/browser-on-paper/eink.css">

Back in October I [gave myself a challenge](/posts/remarkable-2-browser): port a WebKit browser to my reMarkable 2 over a lunch break. Thirty minutes later I had raw framebuffer drawing, which is a fancy way of saying I had a rectangle. A few hours after work, I had Hacker News.

![Hacker News open in the browser on a reMarkable 2, with a toolbar and address bar above it](hackernews.jpg)

That post was three photos and a shoutout. This is the long version: how you squeeze a modern browser engine onto a device designed to be a notebook, and why most of the work was convincing it to draw *less*.

One housekeeping note. This post is rendered in glorious e-ink, so if you see some leftovers of my last post smudged behind the text, that is not your monitor. We will deal with it shortly.

<script type="module" src="/posts/assets/browser-on-paper/demos.js"></script>

## The World's Least Suitable Computer

Here is what we are working with:

| | reMarkable 2 | How a browser feels about it |
|---|---|---|
| CPU | 2x Cortex-A7 | Nervous |
| RAM | 1 GB, shared with the tablet's own UI | Very nervous |
| GPU | None | Excuse me? |
| Screen | 1404 x 1872, 16 greys | Pretty! |
| Refresh rate | It depends | *It depends??* |

None of that is a knock on the tablet. It is a wonderful piece of paper. It just never asked to run JavaScript.

The good news is I did not have to start from zero. [XOVI](https://github.com/asivery/xovi) and [AppLoad](https://github.com/asivery/rm-appload) let you run your own apps *inside* the stock interface. AppLoad gives me a window, touch and pen events, and a chunk of shared memory to scribble pixels in. The modding community had already done the scary part.

For the engine I went with WPE WebKit, the flavor of WebKit made for embedded devices. It does not expect a desktop, a window manager, or happiness. All it wants is someone to hand its frames to.

```mermaid
flowchart LR
    web["The web"] --> webkit["WPE WebKit"]
    webkit -->|frame + damage| sched["Refresh scheduler"]
    sched -->|grey or 1-bit| appload["AppLoad"]
    appload --> ink(["Ink"])
```

Everything left of the scheduler is a normal browser. Everything right of it is where a normal browser would ruin your evening.

## Meet the Ghost

A regular screen shows a new picture 60 times a second and forgets the old one immediately. E-ink moves actual little particles around, and it does not forget. You tell it *how* to move them by picking a waveform, and every waveform is a compromise between speed, greys, and leftovers.

The leftovers are called ghosting. I would like to introduce you.

<demo-specimen label="01 · Pick your poison" align="stretch" height="496">
  <eink-waveforms></eink-waveforms>
  <span slot="caption">Press Fast and look for who is still there. Then try the other two.</span>
</demo-specimen>

Fast is black and white only, and it haunts you. Grey is slower and mostly polite. The full refresh is that dramatic black-and-white blink every e-reader does, and it is the only one that truly cleans up.

Speaking of cleaning up, I believe I owe you one:

<eink-refresh></eink-refresh>

So that is the whole game. A browser wants to redraw constantly. The panel wants you to think about what you have done.

## Lying About Scrolling

Scrolling is the worst case. Every pixel moves, on every frame, while a human is directly touching it and judging you.

If you send each of those frames as a proper grey update, the page politely catches up with your finger some time next week. If you send them all as fast ones, it keeps up, and then you are reading a haunted fax.

The trick is that nobody reads *while* scrolling. So the browser cheats:

1. While your finger is down, frames go out in pure black and white with the fast waveform, at most one every 60 ms.
2. It remembers every region it drew that way.
3. A quarter of a second after you let go, it redraws those regions once, in proper grey.
4. After six screens' worth of grey updates, it does one full flash to evict the ghosts.

<demo-specimen label="02 · Drag the newspaper" align="stretch" height="496">
  <eink-scroll></eink-scroll>
  <span slot="caption">Drag the page and let go (or focus it and use the arrow and page keys). The log shows every update sent to the panel. Then switch the scheduler off and drag again.</span>
</demo-specimen>

Keep an eye on the bylines. They are a light grey, so in black and white they round up to "nothing" and vanish while you drag, then fade back in when it settles. It looks deliberate. I am going to say it was deliberate.

The scheduler making those decisions is a small class with no idea what a screen is. It takes the time and some rectangles, and answers "now", "later" or "flash". That made it easy to unit test on my laptop, and it is also why it was easy to port to JavaScript for this post. The rules in that demo are the ones on the tablet. The ink itself is pretend, and I eyeballed how haunted it should be.

My favorite part is the threshold that turns a page into black and white. This is all of it:

```cpp
uint8_t l = luminance(s[i]) ^ flip;
d[i] = l & 0x80 ? 0xffff : 0x0000;
```

Brighter than half? Paper. Otherwise? Ink. And that `flip` is the entire dark mode. (If your system is set to dark, you are reading the inverted version of this post right now.)

## Only Repaint the Mess

When a checkbox changes, you do not want 2.6 million pixels to blink about it. WebKit hands over each frame with a list of *damage*: rectangles that changed since the last one. The browser converts and refreshes only those.

But a lot of tiny updates is its own kind of awful, so rectangles within 16 pixels of each other get merged. If there are still more than eight, it gives up and draws one big box around everything. Which, honestly, is also how I clean my desk.

<demo-specimen label="03 · Make a mess" align="stretch" height="496">
  <eink-damage></eink-damage>
  <span slot="caption">Tap the screen to damage it, then send it to the panel. Watch which parts blink.</span>
</demo-specimen>

## The Page That Won't Sit Still

Scrolling at least ends. Some websites have *things that move*. On a laptop, a spinner is decoration. On e-ink, it is a refresh, some battery, and a tiny strobe light in the corner of your book.

The browser fights this in two ways. By default it injects a stylesheet that freezes CSS animations on arrival. For everything else (JavaScript with opinions, mostly) there is a backoff. The first repaint waits 150 ms, then 300, then 600, until the page is only allowed to bother you every 1.2 seconds.

<demo-specimen label="04 · A very exciting website" align="stretch" height="496">
  <eink-restless></eink-restless>
  <span slot="caption">Visit the site, then switch between the three modes. Leave when you have had enough.</span>
</demo-specimen>

There is a sneaky bonus here. WebKit does not draw the next frame until you tell it the last one was shown, so I only tell it when the panel has *really* been given it. Throttling the screen throttles the whole engine. The page cannot burn CPU on frames nobody will ever see.

The browser's own interface follows the same rules. No animations at all, panels are solid sheets so opening one costs a single refresh, and the loading bar only moves in quarters. Four positions. It is the most honest loading bar I have ever shipped.

## Putting WebKit on a Diet

A stock WebKit build does a lot of things this tablet will never do. So, out they went:

- **Video, audio and WebRTC.** There is no speaker. Nobody is taking a call on this.
- **WebGL and WebXR.** Virtual reality, on paper. We call that a book.
- **The GPU process.** For the GPU we do not have.
- **PDF.js and spellcheck.** The tablet already does PDFs rather well, and my typos are my own.

What I could *not* remove is the GPU itself, sort of. WPE always composites through OpenGL, whether or not there is anything to run OpenGL on. So the bundle ships Mesa's software renderer, and one of those poor Cortex-A7 cores gets to sit there pretending to be a graphics card. It is doing its best.

Memory gets the strict parent treatment. The web process has a 220 MB limit, there is one page open at a time, and the back/forward cache is off. If a site blows through the limit, it gets killed and you see "Page used too much memory and was reloaded". I wish my laptop had that one.

## Trust Issues

The whole thing installs into a single folder, and brings *everything* with it: libraries, fonts, even its own copy of glibc and the loader. It neither uses nor touches the tablet's own libraries, because I like my tablet and would prefer that it keeps turning on.

I did assume one thing would already be there: the list of certificate authorities, which is how a browser knows that `https` means anything. Every Linux box has one of those, right?

It was not where I expected it. No list, no trust, no websites. I tried going through the usual middleman library that looks these things up, and that turned out to be unreliable in the bundle too. So now the browser packs its own list and reads the file directly. The most boring fix available, and my favorite kind.

If you want the full experience, building it takes about 25 GB of disk and hours of compiling. To produce a browser that shows text. I am at peace with it.

## Is It Any Good?

For reading? I really like it. Articles, docs, Hacker News, this blog. Text on that screen is lovely, and there is something calming about a browser that physically cannot autoplay a video at you.

For everything else:

- No downloads, no video, and no tabs. Links that want a new window open in the same one.
- There is an on-screen keyboard. It works. You will not be writing a novel on it.
- Heavy web apps are still heavy web apps, and two small cores are still two small cores.
- You can turn page JavaScript off entirely. It is faster, it is easier on the battery, and a surprising amount of the web is fine with it. The rest is a blank page, which on this device at least looks intentional.

And credit where it is due: AppLoad did the hard part of getting onto the screen, and my good buddy Sonnet 5.5 is the reason the interface is usable by humans.

What I am taking away from this one is that the port was never really about making WebKit run. It was about teaching it manners. Every fix above is some version of "do you *need* to draw that?", and most of the time the answer was no.

I would quite like to ask the rest of the web the same question.

Until next time, cheers.
