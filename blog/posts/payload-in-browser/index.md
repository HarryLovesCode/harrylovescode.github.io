---
date: 12-13-2026
tags:
  - Update
  - Web
word: COOKIE
---

# Free as in beer - webcontainers.

In my [previous post](/posts/bsize-llc), I talked about the beginning of [bsize](https://bsize.dev). Part of what I want to do is get people familiar with the editor for PayloadCMS. Payload on Cloudflare Workers is great -- the majority of requests take sub-200ms, and even the heavier ones rarely exceed 400ms. To give you an idea of the pricing, it looks something like this:

| Line item | Editing only (5,000 requests) | Heavy (500,000 requests) |
|---|---|---|
| Workers Paid base | $5.00 | $5.00 |
| Requests (10M included) | $0.00 | $0.00 |
| CPU time used | 1M ms | 100M ms |
| CPU overage (above 30M ms, $0.02 per million) | $0.00 | $1.40 |
| D1 database (under 5 GB) | $0.00 | $0.00 |
| R2 media (under 10 GB) | $0.00 | $0.00 |
| **Total** | **$5.00** | **$6.40** |

This is pretty good, great even, but only in the event it is a paying customer. A free-for-all demo is another story, and I have been around long enough to know that blocking abuse *and/or* misuse is near impossible. And, to be quite honest, it might not even be intentional. The amount of bot-traffic I have seen lately has been absurd. If I have a public demo wired up to my own database and storage, every crawler that wanders in gets a vote on my bill.

<div align="center">
<p><strong>THE BOTS HITTING MY DEMO AT 3 AM</strong></p>
<p><img alt="The Joker in front of a burning pile of money" width="100%" src="/posts/images/joker-burning.gif"></p>
</div>

## No Server, No Bill

So, what if the demo did not run on my stuff at all? The whole CMS, admin UI, REST API, auth, and database, running in *your* browser tab. Enter [Lifo](https://lifo.sh), an MIT-licensed reimplementation of Node that runs in the browser (not StackBlitz's WebContainers, despite my title). All I serve is files, and [requests for static assets on Workers are free](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

```mermaid
flowchart TB
    visitor([Visitor or bot]) --> where{Where does the demo run?}
    where -->|My account| hosted["Worker, D1 and R2"]
    hosted --> bill([My bill])
    where -->|Your browser| files["Static files"]
    files --> box["Lifo box in your tab"]
    box --> app["Payload + SQLite in WASM"]
    app --> cpu([Your CPU])
```

Spoiler: it works, conditionally. The *how* is the fun part.

## Rules of the Sandbox

The app is nothing exotic: Payload 3.96 on Next.js 16.5.1 with `pages`, `posts`, and `users` collections. The catch is that Lifo (I used `@lifo-sh/core@0.11.0`) can't load native `.node` addons, which rules out the usual libSQL client. One override does the heavy lifting:

```json
"overrides": { "@libsql/client": "npm:@libsql/client-wasm@0.14.0" }
```

Payload's SQLite adapter only uses `createClient`, so the WASM client drops right in. The trade-off is that this build of SQLite has no file system support, so the database is `:memory:`. Reload the page and it is all gone.

Since there is nothing to persist, the app ships with a `/api/spike-bootstrap` route that seeds a demo user and some content. The first request does the WASM init, migrations, and seeding in one go (about 3.2s on a Node host), and every call after that is a 6ms no-op.

The build is a plain Next standalone tarball: 8.86 MB, 1,823 files, and exactly zero `.node` files.

Sidebar: keeping `sharp` out of the file trace took both `'*'` and `'/**'` in `outputFileTracingExcludes`. With only the latter, a native build quietly snuck into the artifact once.

## Booting It (or Not)

The first boot did not work. Lifo is young, and its module loader tripped on things modern packages do all the time:

1. `export * from "x"` turned into invalid JavaScript.
2. Top-level `await` failed in anything other than the entry module. This was the big one.
3. Nested `node_modules` folders could not be resolved.
4. Bare imports picked the browser flavor, and re-exports came back `undefined`.
5. Symlinked packages loaded twice and broke relative imports.

<div align="center">
<p><strong>ME WHEN TOP-LEVEL AWAIT ONLY WORKS IN THE ENTRY FILE</strong></p>
<p><img alt="A green alien cat angrily slapping a table" width="300" src="/posts/images/alien-cat-slap.gif"></p>
</div>

Rather than fork Lifo, I patched the artifact at build time. With the loader placated, the server was listening in 1.4s (still on a Node host). Victory! Then I tried to log in.

## The Case of the Vanishing Body

`POST /api/users/login` came back with a 400: "Unexpected end of JSON input". My first theory was that Next was never handed the body at all. Wrong: it got one, but by the time anything read it, there was nothing left. After a pile of probes, a tiny `node:http` server with no framework at all gave it away:

```text
/fast     → full body    (read immediately in the handler)
/slow     → EMPTY        (await 50ms, then read)
/slowrecv → full body    (await 50ms, then read req._received)
/slowreq  → EMPTY        (await 50ms, then new Request({ body: req }))
```

Lifo's HTTP server emits the body in a microtask right after calling your handler, whether or not anyone is listening. Next always awaits something before it reads the body. By then, it is gone.

```mermaid
sequenceDiagram
    participant L as Lifo http
    participant N as Next.js
    L->>N: here is your request
    Note over N: await route prep
    L--)L: emit body, nobody listening
    N->>L: ok, reading the body now
    L-->>N: what body?
```

<div align="center">
<p><strong>NEXT.JS GOING TO READ THE REQUEST BODY</strong></p>
<p><img alt="John Travolta looking around, confused" width="280" src="/posts/images/confused-travolta.gif"></p>
</div>

The fix was to patch Next's `fromNodeNextRequest()`: if the body already fired, rebuild it from the internal `_received` buffer.

Login then failed two more ways. Lifo's `node:crypto` has no `createSecretKey`, which `jose` needs to sign a JWT (a passthrough of the raw secret works for HS256, and only HS256). Its `Buffer` is also missing `latin1Slice`, which made the multipart login form 500. Two small patches later, the Node-hosted smoke tests passed 5/5.

## Who Ate My Cookie?

Then on to the browser. The admin UI rendered beautifully inside an iframe, I logged in, and... right back to the login screen. The same artifact on a Node host logged in just fine.

I ruled out seven theories on the Payload side before finding **two** problems stacked on top of each other. First, Lifo's preview is served by a service worker, and Chrome silently drops `Set-Cookie` on responses a service worker builds itself. Second, and this is the good one, guest code in Lifo gets the *host's* globals. So:

```js
const res = Response.json({ ok: true }, {
  headers: new Headers({ "Set-Cookie": "payload-token=abc" }),
});

res.headers.getSetCookie();
// Node:    ["payload-token=abc"]
// Browser: []
```

`Set-Cookie` is a forbidden response header in the browser, so Chromium quietly threw it away before any of my code could see it. Same artifact, different engine.

<div align="center">
<p><strong>CHROMIUM, THE MOMENT IT SEES SET-COOKIE</strong></p>
<p><img alt="Cookie Monster devouring cookies" width="100%" src="/posts/images/cookie-monster.gif"></p>
</div>

The fix is a bit of smuggling. A custom header name sails right past the browser, and the service worker keeps its own cookie jar:

```mermaid
flowchart TB
    login["Payload login route"] -->|X-Lifo-Set-Cookie| send["sendResponse renames it back"]
    send --> worker["Service worker stores it with cookieStore"]
    worker -->|adds Cookie header| next([Next request is logged in])
```

One caveat: `cookieStore` can't set `httpOnly`, so scripts in the preview can read the demo token. Fine for a throwaway sandbox, not fine for anything real.

## Two Ways to Box It

I got both of Lifo's embedding options working: a `Sandbox` on the page's main thread, and a `WorkerSandbox` inside a Web Worker, where the box can't touch the page. The worker route needs `SharedArrayBuffer`, which means [cross-origin isolation](https://developer.mozilla.org/en-US/docs/Web/API/Window/crossOriginIsolated) headers. A [`_headers` file](https://developers.cloudflare.com/workers/static-assets/headers/) can set those without waking a Worker.

The preview iframes need the COEP header too, or Chrome blocks them, so the service worker echoes it back. Both options were ready in about 5s from cold, and login to dashboard took 5.4s.

## Death by 600,000 Iterations

**Here is the part that stung: even with everything working, I was still wasting several seconds logging in.** The culprit is password hashing. Payload runs PBKDF2 with SHA-256, hundreds of thousands of iterations deep, and it was doing that in JavaScript. The whole program is frozen while it hashes.

| Payload 3.96.0 hash | JavaScript | Web Crypto |
|---|---|---|
| 600,000 iterations, 32 bytes | **1.8s** | **71ms** |
| 25,000 iterations, 512 bytes (older hashes) | 1.3s | 50ms |

<div align="center">
<p><strong>ME, 600,000 ITERATIONS INTO LOGGING IN</strong></p>
<p><img alt="Boromir on his knees, stuck full of arrows" width="100%" src="/posts/images/boromir-arrows.gif"></p>
</div>

So Web Crypto is about 25x faster. Conveniently, Payload calls the callback flavor of `pbkdf2`, so an async Web Crypto call has somewhere to land. Session tokens are a different story: they are signed with HS256 through the synchronous `createHmac`, so this swap does not change them.

Sidebar: these timings are from Node on my Mac, not a browser.

I have the swap running in my demo. Once I clean it up, I will see if the Lifo team wants it.

## Making It Stick

Eight patches, one command: `node build-patched-artifact.mjs`.

| Patch | Why |
|---|---|
| Rewrite libSQL's `wasm.js` | Star re-exports, top-level await, bad resolution |
| Vendor `js-base64` | Next's file trace missed it |
| Flatten nested `node_modules` | Lifo could not find them |
| Duplicate one WASM package | The symlink problem |
| Buffer the request body | Vanishing bodies |
| Stub `createSecretKey` | Missing from `node:crypto` |
| Polyfill `Buffer` slices | Multipart form 500s |
| Rename `Set-Cookie` | The browser ate it |

Every patch matches an exact string and checks how many times it appears. If a dependency bump moves something, the build fails loudly instead of patching the wrong thing.

## So, Is It Free?

Free as in beer, with an asterisk. It works, but:

- Every reload is a fresh database. For a demo, you could call that a feature.
- Eight patches against minified code is a maintenance bill of a different kind.
- So far, I have tested it in headless Chromium.
- Visitors download the artifact, which is 11.05 MB once patched.

If there is one thing I am taking away, it is to distrust my first root cause. Persistence is the next puzzle.

Also, to the Lifo team: I am sorry about the [issue spam](https://github.com/lifo-sh/lifo/issues?q=is%3Aissue+author%3AHarryLovesCode). Six in one sitting is a lot to wake up to. I appreciate you -- running Node in a browser tab is a wild thing to have built, and you gave it away for free. Please do not block me.

Until next time, cheers.
