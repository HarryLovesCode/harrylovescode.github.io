---
date: 12-8-2026
tags:
  - Update
  - Web
word: BSIZE
---

# Starting Something: bsize

I started a company. It is called [bsize](https://bsize.dev), it is an LLC, and I am (probably unreasonably) excited about it. The idea is to help companies move away from WordPress, Drupal, Ghost, and the rest of the CMS crowd, and to help with design while we are at it.

## It Started With Ownership

In [A Little Update](/posts/small-update), I wrote that ownership is one thing I really value. At the time I was talking about Git repositories and a Raspberry Pi, but the thought followed me around. A company's website is some of its most public work, and a surprising number of companies do not feel like they own it.

To be fair, most people do not value data sovereignty in the strict sense. I have come to accept that, much like I accepted that not every developer wants a homelab. The companies I have talked to are not losing sleep over the philosophy of it. They are just tired.

## Plugin, Patch, Repeat

Here is what they are tired of:

- Plugin updates that never end.
- Dependency issues, where updating one thing means untangling several others.
- Urgent PHP patches, which always seem to have impeccable timing.
- Content that cannot be exported easily, so leaving feels like more trouble than staying.
- Being locked into support contracts with developers who do not leverage AI, where a high hourly rate often buys lackluster work.

I do not want to hate on these tools. WordPress and friends put an enormous number of people on the internet, and that matters. But a site that is mostly words and pictures should not need this much attention.

On that last point, my stance on AI has not changed: I love it as a tool, not a crutch. A developer who uses it well can spend less time on boilerplate and tedious content migrations, and more time on the parts that need taste and judgment. If you are paying by the hour, you should feel that difference.

## Head in the Clouds

Cloudflare in particular is a great platform. Workers runs the code close to the people visiting, D1 handles the database, and R2 holds the images and files. There is no server to babysit and no PHP version to chase. D1 is SQLite underneath and R2 speaks the S3 API, so your content is not trapped in a format only one company understands.

Yes, I am the same person who wrote about taking pride in not using someone else's cloud. At home, that still stands -- I want to learn how to deploy and manage things myself. A business usually wants the opposite: the website should work, and nobody should have to think about it.

## Editors Worth Logging Into

Moving off a CMS cannot mean handing a marketing team a folder of Markdown files and wishing them luck (as much as I enjoy that workflow). People need a good editor, and there are two I think are fantastic.

[PayloadCMS](https://payloadcms.com) is open-source and TypeScript all the way through. You describe your content in code, it gives you the admin panel, and you can preview a page live while you write it. There is even an official [Cloudflare template](https://github.com/payloadcms/payload/tree/main/templates/with-cloudflare-d1) that sets it up with D1 and R2.

![The PayloadCMS editor beside a live preview of a post](./payload-admin.webp)

*The Payload admin and live preview, running its website template on my machine.*

[EmDash](https://emdashcms.com) is Cloudflare's own open-source CMS, built on Astro. They introduced it as the spiritual successor to WordPress, and it reached 1.0 this fall. Plugins run sandboxed, which is a very welcome change, and it ships with an MCP server so AI agents can help manage content too. (An emdash I can fully endorse.)

![The EmDash post editor](./emdash-editor.webp)

*Image: [EmDash](https://emdashcms.com)*

## More Than a Moving Company

A move is also a rare chance to look at a site and ask whether it still says what you want it to say. So bsize does design work too. Carrying a tired layout over to a faster platform just gets you a tired layout that loads quickly.

## Here We Go

I do not know exactly what bsize will look like in a year, and I think that is part of the fun. What I am hopeful about is simple: companies that own their content, editors people do not dread opening, and websites that are boring to maintain in the best way. I yearn for simplicity, and it turns out I am not the only one.

Until next time, cheers.
