---
date: 12-15-2026
tags:
  - Update
  - Web
word: EMDASH
---

# Free as in beer, part 2 - EmDash.

In my [last post](/posts/payload-in-browser), I got PayloadCMS running entirely inside a browser tab with [Lifo](https://lifo.sh), so a demo of the editor costs me nothing no matter how many bots wander in. That left the other editor I like for [bsize](https://bsize.dev): [EmDash](https://emdashcms.com). Same trick, second CMS. How hard could it be?

It is live now, by the way. You can [try both editors on bsize.dev](https://bsize.dev/try) without installing anything.

Spoiler: it was harder, just in different places. Payload fought me over cookies and request bodies. EmDash fought me over cookies and request bodies *and* a database that kept forgetting it existed, a module graph with trust issues, and an artifact that started out at 88 MiB.

```mermaid
flowchart LR
    pkg["EmDash 1.7.1 on Astro"] --> wasm["libSQL swapped for WASM"]
    wasm --> box["Boot in a Lifo box"]
    box --> cookie["Session cookie"]
    cookie --> save["Admin saves"]
    save --> shrink["88.1 MiB down to 13.2 MiB"]
    shrink --> demo(["CMS in your tab"])
```

## Not Another Next.js App

If you read the Payload post, you already know the shape of this. The difference is the framework underneath. EmDash is built on Astro (on the Node adapter, for this experiment) and renders its pages on the server from the database. That is a nice property for a demo: the site you are looking at is the site you are editing, and a change in the admin shows up on the front end.

It also has no password login. Auth is passkey-first, and the built-in shortcuts for skipping it only exist in dev mode. So, like Payload, the demo ships a `/api/spike-bootstrap` route, but this one has more to do. It runs the migrations, applies the seed, creates a demo admin, and mints a session, all in a single call. After the first request it is a 19ms no-op.

The content is the same made-up river charity I used for the Payload demo, so you can compare the two editors on the same practice site. There are two block types (a headline and a text block) and a small field notes collection. Nothing exotic, which is exactly how I like my demos.

## The Database That Forgot Everything

The first move is the same as last time: swap in the WASM client.

```json
"overrides": { "@libsql/client": "npm:@libsql/client-wasm@0.14.0" }
```

That means `:memory:` only, and a fresh database on every reload. EmDash applies its own 99 migrations on boot (330 SQLite objects, in about 292ms), and every single one succeeded. Then every single query failed with "no such table".

That turned out to be two bugs in `client-wasm`, stacked on top of each other:

- **Split brain.** Every `createClient` call opens its *own* empty in-memory database. EmDash creates several Kysely instances (the runtime, the content loader, the cron scheduler), so the migrations landed in one database while the pages queried a different, empty one.
- **The vanishing transaction.** After `BEGIN`, `transaction()` drops its handle, and the next use quietly opens a brand new `:memory:` database. A minimal repro: create a table, start a transaction, and the object count in `sqlite_master` goes from 1 to 0. All 330 objects had been disappearing the moment migrations used their first transaction.

<div align="center">
<p><strong>99 MIGRATIONS LATER</strong></p>
<p><img alt="A terminal showing the object count in sqlite_master dropping from 1 to 0 after a transaction" width="100%" src="/posts/images/vanishing-tables.gif"></p>
</div>

The fixes are tiny: memoize `createClient` per config so everybody shares one database, and keep the handle across `transaction()` when the path is `:memory:`. Finding them was the hard part.

## Boots Fine, 500s Always

Lifo transforms each ESM file to CommonJS and evaluates it in a synchronous wrapper. A lot of the modern package ecosystem does things that wrapper does not like:

1. **Enum emit.** TypeScript compiles enums to `export var X;` with no initializer, and the transformer leaves it broken. This one is sneaky: 43 files and 79 exports would only fail *lazily*, so a webauthn request would 500 long after boot.
2. **Cycles.** Kysely's module graph is densely cyclic (36 files, the biggest cycle has 33). The transformer snapshots bindings at `require` time, so anything mid-cycle is permanently `undefined`. The first query died with `parseTableExpressionOrList is not a function`. I bundled Kysely into a single 534 KB CommonJS file, where there are no cycles to lose.
3. **Top-level await.** Astro's content layer emits exactly one. It is a hard syntax error in the wrapper, so it became a static import.
4. **A missing class.** Lifo's `node:http2` stub has no `Http2ServerResponse`, and Astro does an `instanceof` check on it for every response. The server booted perfectly and then threw on *every request*.

Same lesson as the last post: a plain Node boot of the unpatched build passed all of this. Only the in-box smoke test found it. To make sure I was not missing more of the same, I pushed 21,032 `node_modules` files through the transformer. 186 failed, and none of them were reachable from the server's load path. Phew.

## The Cookie, Again

On Payload, the cookie got eaten twice. On EmDash it got eaten twice *differently*. I am starting to take it personally.

The good news first: EmDash needs no cookie side channel. The service worker's cookie jar I already had for Payload ignores `Secure` and `HttpOnly` and replays the cookie itself, so the production `Secure` cookie survives a plain-http preview.

The bad news is Chromium, again. It strips `Set-Cookie` from every `Response` built in the browser realm, and since guest code gets the host's globals, EmDash's responses never carried it. The session file still landed on disk though, and its file name *is* the session ID. So the page reads the file name and seeds the jar itself with `cookieStore.set()`. Hacky? Yes. Does it work? Also yes.

```mermaid
flowchart TB
    boot["POST /api/spike-bootstrap"] --> file["Session file written in the box"]
    boot -->|Set-Cookie stripped| lost1([Cookie lost])
    file --> page["Page reads the file name"]
    page --> jar["cookieStore.set in the service worker jar"]
    jar -->|Cookie header added| req["Request reaches the box"]
    req -->|stripped by new Request| lost2([Cookie lost again])
    req --> patch["Patch re-attaches the headers"]
    patch --> admin(["Admin renders"])
```

That worked, and then the admin redirected me to the login page in about 3ms. The session file was valid. The jar had the cookie. What I had not considered is that the same forbidden-header filtering applies on the way *in*: `new Request()` drops `cookie` (and `host`) at construction, even when they arrived intact through `node:http`. Astro never saw the cookie.

The patch re-attaches whatever the constructor dropped. The takeaway I am keeping: **a redirect in 3ms with a valid session on disk means the cookie never reached the app.** Probe the `Request` constructor, not the session store.

## The Case of the Vanishing Body (Astro Edition)

The admin loaded, the sign-in worked, and then I tried to save something. Every JSON route answered 400 `INVALID_JSON`, while every GET rendered just fine.

Part of this is the exact bug from the Payload post: Lifo emits the body in a microtask right after the request handler, and nobody replays it. The fix has the same shape too, replaying the buffered body when it already fired.

The other part was new, and my favorite kind of wrong. Astro wraps request bodies in an async generator to enforce its size limit. An async generator is not a valid `BodyInit`, so the browser-realm `Request` constructor did what JavaScript does with things it does not understand and called `String()` on it. The body that arrived was literally the 23 characters `[object AsyncGenerator]`. The same artifact saved fine under Node, because undici knows what to do with it.

<div align="center">
<p><strong>THE REQUEST BODY, AFTER ASTRO AND CHROMIUM GOT INVOLVED</strong></p>
<p><img alt="A terminal showing a JSON body sent and the string [object AsyncGenerator] received" width="100%" src="/posts/images/async-generator-body.gif"></p>
</div>

The fix returns a `ReadableStream` directly (enforcing the size limit as chunks arrive) instead of the generator. Saves went through, and then I looked at how big this thing was.

## 88.1 MiB Is Not a Demo

Here is the thing about shipping an admin UI: EmDash comes with a real, bundled admin SPA, plus the whole libSQL tree. My first working artifact was 92,418,107 bytes gzipped (88.1 MiB, with 383 MB and 51,985 files unpacked). That is fine for proving it works. It is not fine for a visitor's browser, and it is over the 25 MiB limit for a static asset on Cloudflare Pages.

The rule I set was removal only. No feature-stripping, and no patching the vendor's code to make it smaller. Every cut had to keep both gates green (the Node-side box test and the real browser test).

| Stage | Gzipped | Files |
|---|---|---|
| First working artifact | 92,418,107 B (88.1 MiB) | 51,985 |
| Drop ~250 build-time-only packages, English-only admin | 17,740,439 B (16.9 MiB) | ~7,460 |
| File-level prune of unreachable code | 14,123,145 B (13.5 MiB) | 4,365 |

<div align="center">
<p><strong>THE ARTIFACT, AFTER A LOT OF DELETING</strong></p>
<p><img alt="An animated bar shrinking from 88.1 MiB down to 13.2 MiB, passing the 25 MiB Cloudflare Pages limit" width="100%" src="/posts/images/shrinking-artifact.gif"></p>
</div>

Two of those cuts bit me before they worked:

- **The `layerr` lesson.** My first dependency-reachability tool took the *first* matching export condition. `ulidx`'s ESM build imports `layerr` and its CommonJS twin does not, so `layerr` looked unused. I deleted it, and every request returned a 500. The resolver has to union *all* conditions.
- **The `test/` lesson.** At one point I deleted every directory named `test/`. Well, `@iconify/utils` ships a runtime file at `lib/emoji/test/parse.js`. Every request 500'd again. Generic directory names are not safe to strip.

The file-level prune walks the import graph from every server file and deletes everything unreachable, which is how 3,095 files and 14.7 MB of raw code went away. It protects `package.json`, licenses and every `.wasm`, and re-checks the tree afterwards so a resolver bug fails the build instead of a visitor's boot.

I tried one more idea: bundling 46 safe packages into single files, like I did for Kysely. The size did not change, there were 514 *more* files, and the box smoke test timed out. Rejected.

What is left is mostly irreducible. The SQLite WASM alone is 3.8 MB. I looked at brotli for the transfer, but Lifo's import path hardcodes gzip decompression and Chrome has no native brotli for it, so I would have to patch the box and ship a decoder to save about 2 MB. Deferred.

After the sample site and the body fix went in, the build deployed on bsize.dev is 13,872,220 bytes (13.2 MiB). Smaller artifacts boot faster, too: importing it into the box went from 348ms to 275ms after the last prune.

Sidebar: while checking the finished artifact for leaks, I found the build was embedding the build machine's `PATH` in the server bundle and its username on every entry in the archive. It now builds with a bare environment, records a neutral file owner, and fails the build if a home folder or username shows up anywhere. Embarrassing, but better that I found it myself.

## How Fast Is It?

| Where it runs | What I measured |
|---|---|
| Plain Node, no box (before the Kysely bundle) | Up in 1.2s, bootstrap 40ms |
| Lifo box, under Node | Bootstrap 1.5s, home 228ms, admin 34ms |
| Lifo box, in Chromium | **Ready in 4.1s** |

The 4.1s breaks down like this: fetch 29ms, SHA-256 verify 9ms, import 275ms, server start 386ms, and the bootstrap 2,277ms. That last chunk is the first request paying for the WASM init, not the app (migrations and seeding are about 53ms of it). Afterwards, the home page renders in 247ms and the admin in 39ms.

Sidebar: these are from my Mac, driven by Playwright, and the fetch is from localhost. A real network will make the first number worse.

## Payload vs EmDash, Box Edition

|  | Payload | EmDash |
|---|---|---|
| Framework | Next.js | Astro |
| Artifact (gzipped) | 11.05 MB | 13.87 MB (13.2 MiB) |
| Ready in a browser | ~5s | 4.1s |
| Login | Password, JWT | Bootstrap route, session |
| Cookie handling | Rename `Set-Cookie`, patch the app | Seed the jar from the page, patch `Request` |
| Request body fix | Next's `fromNodeNextRequest()` | Astro's body wrapper |
| What bit me hardest | Cookies | Everything else |

EmDash started at about 8x the size of Payload's artifact and ended up about 1.3x. I did not expect to get that close.

## Making It Stick

The same rules as before. Every patch matches an exact string, counts how many times it matched, and fails the build if a dependency bump moves anything. Nothing forks Lifo, and the pipeline always patches from a pristine copy of the package instead of my local `node_modules`.

| Patch | Why |
|---|---|
| libSQL `wasm.js` rewrite | Star re-exports, top-level await, bad resolution |
| Memoize `createClient` | Split-brain `:memory:` |
| Keep the handle in `transaction()` | The vanishing migrations |
| Fix `export var X;` enums | Lazy 500s in 43 files |
| Bundle Kysely | Cycles |
| Hoist the top-level `await import()` | Hard syntax error |
| Guard `Http2ServerResponse` | A 500 on every request |
| Re-attach `Request` headers | The cookie, on the way in |
| Replay and stream the body | Vanishing bodies, `[object AsyncGenerator]` |
| Prune and scrub | 88.1 MiB, and my username |

## So, Is It Free?

Free as in beer again, with a slightly longer asterisk.

- Every reload is a fresh database.
- The admin is English-only, because dropping the other 39 locales was a big part of the shrink.
- EmDash is pinned to 1.7.1. The bootstrap route leans on session internals, and passkey-first auth gives it no friendlier way in.
- That bootstrap route has no auth gate. In a tab that only exists for you, that is the point. On a real server it would be an open door.
- The finished artifact only boots in a Lifo box. The Kysely shims are CommonJS, which plain Node cannot import by name.
- I have only tested in Chromium.

What I am taking away this time: a green boot in plain Node is a control, not a gate. All four module-loader problems passed there, on the unpatched build. If you want to know whether something runs in the box, run it in the box.

Persistence is still the next puzzle.

Until next time, cheers.
