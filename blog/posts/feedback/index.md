---
date: 12-19-2026
tags:
  - Web
  - AI
word: FEEDBACK
---

# The Feedback Loop - A different meaning of "Responsive Design"

Feedback has to be the most important part of an application. It doesn't matter
if you are starting from scratch, modernizing a legacy site, making minute
changes, or experimenting with the UX. In the enterprise world with clients used
to Microsoft Word, Outlook, and Excel, as full-stack engineers we are bombarded
with critique, defects, enhancements, from all angles, and while I love
feedback, it can be overwhelming.

This isn't their fault, it is what they know and are familiar with. Markdown
`CHANGELOG.md`, RCAs, etc., are not. So how can we meet in between? In
retrospect it seems to simple, and I came to the conclusion several years ago,
but have found increasing traction more so with AI. It is an old programming
meme - never leave the editor. And for these applications it is just the same:
never leave the site.

## Beauty in Simplicity

So what does never leaving the site actually look like? It starts a lot smaller than you would think. Here is the version everyone has built at least once (or been asked to build at 4:55 on a Friday).

<demo-specimen label="01 · The bare minimum" frame="browser" url="tally.app/overview" height="400">
  <feedback-basic></feedback-basic>
  <span slot="caption">A button in the corner and a text box. Try sending something.</span>
</demo-specimen>

That's it. A button and a box. It works, and honestly, it already beats an email. But read that note back a week later: *"the numbers look off."* Which numbers? On which page? On a phone or a 4K monitor? The bare minimum captures what they said, not what they saw.

So, let them show you.

<demo-specimen label="02 · Show, don't tell" frame="browser" url="tally.app/overview" height="440">
  <feedback-capture></feedback-capture>
  <span slot="caption">The same widget, with a full-page screenshot, a crop, and an element picker. Each one attaches to the note.</span>
</demo-specimen>

Now every note shows up with the context I would otherwise spend three replies asking for: the URL, the viewport, the browser, a screenshot, and the exact element they were pointing at. None of it costs the user anything. They click, they drag, they send.

The last step is the one that gets skipped. If giving feedback is a chore, nobody does it, and we are right back to the Excel sheet. It should be a joy to use, and it should look like it belongs to *your* app instead of being bolted on the side.

<demo-specimen label="03 · A joy to use" frame="browser" url="tally.app/overview" height="460">
  <feedback-theme slot="controls"></feedback-theme>
  <feedback-studio></feedback-studio>
  <span slot="caption">Comment on anything (C), drag out a region (R), or grab the page (S). Restyle it with the swatches above.</span>
</demo-specimen>

Pins, regions, a screenshot that flies into the dock. A little over the top for a blog post? Sure. But the nicer it is, the more feedback you get, and the more feedback you get, the better the next iteration is.

<script type="module" src="/posts/assets/feedback/demos.js"></script>

## Where did it go?

On this page? The abyss, on your page, that is where it gets interesting. 

See, in the introduction I was walking around the outskirts of the consequence of not having feedback. Outside the tool = slow down. This is all about increasing velocity, and what better way to increase velocity by shifting some (if not all) of these iterations to an agent. Of course, it still requires oversight, but closing the loop on feedback goes from hours if not days to minutes. It gets even more powerful if you leverage staging environments, so when it's complete, you can shift the user over immediately to see it live.

This is the future I see, the future I want. Forget copying contents of an email, an Excel sheet, a hasty teams message into an issue tracker. 

<demo-specimen label="04 · Where it goes" align="stretch" height="404">
  <feedback-route slot="controls"></feedback-route>
  <feedback-flow></feedback-flow>
  <span slot="caption">Every note lands in your database first. From there it opens an issue in GitHub or Jira for your team, or a coding agent picks it up and opens the pull request itself. Either way, the deploy brings the fix back to the page.</span>
</demo-specimen>

GitHub and Jira are where most teams are today, and that is fine. The agent lane is where it gets fun. But look at where the note ends up in every route: somewhere the person who wrote it will never look. The pull request, the review, the deploy, all of it happens out of sight. They hit send and wait for someone to tell them it is done.

What if the answer came back to the same panel?

## Closing the Loop

Enter [A2UI](https://a2ui.org). It is an open protocol (started at Google) that lets an agent answer with interface instead of a wall of text. The important part is *how*. The agent does not send HTML or JavaScript. It sends JSON that describes components from a catalog the app already trusts: a card, a button, a checkbox. The app renders them with its own components and its own styles. If it is not in the catalog, it does not render.

That last part matters a lot when the thing on the other end is a model.

So instead of a "thanks, we got it!" the panel becomes the conversation. Send the note and watch.

<demo-specimen label="05 · The agent answers - Hit 'Send to agent'" frame="browser" url="tally.app/overview" height="520">
  <feedback-agent></feedback-agent>
  <span slot="caption">The agent's reply is interface, not text: A2UI components it streams into the panel. Accept its design and watch it test, validate and ship. The Messages tab shows every message, both ways.</span>
</demo-specimen>

### What Just Happened?

Everything below your note in that panel came from the agent as messages. Flip over to the Messages tab and you can see every one of them. Three message types do almost all of the work:

- `createSurface` opens a panel (a *surface*) with a starting set of components and some data.
- `updateComponents` adds or replaces components by `id`. The list is flat, and parents point at their children by `id`.
- `updateDataModel` changes the data, and anything bound to it re-renders.

That last one is the neat part. The work steps are bound to the data model, so the agent never re-sends the step to tick it off. It just flips the value:

```json
{"version": "1.0", "updateComponents": {
  "surfaceId": "stats-feedback",
  "components": [{
    "id": "step0",
    "component": "Step",
    "label": "Found <StatCard> in StatCard.tsx",
    "state": {"@path": "/steps/0"}
  }]
}}

{"version": "1.0", "updateDataModel": {
  "surfaceId": "stats-feedback",
  "path": "/steps/0",
  "value": "done"
}}
```

It goes both ways, too. The "Preview on this page" checkbox writes straight into the same data model, which is how the cards behind the panel swap designs while you are still deciding. And hitting Accept sends an `action` back to the agent with the context it asked for:

```json
{"version": "1.0", "action": {
  "name": "accept_design",
  "surfaceId": "stats-feedback",
  "sourceComponentId": "accept",
  "timestamp": "2026-12-19T15:04:05.000Z",
  "context": {"design": "trend"}
}}
```

`Card`, `Button`, `CheckBox`, `Row` and friends come from A2UI's basic catalog. `Step`, `Thinking`, `Progress`, `Title` and `StatPreview` do not. Those are Tally's own, in its own catalog. That is the real trick here: the agent can propose a new stat card *using the app's actual stat card*, not a screenshot of one, and not some generic chat bubble that looks nothing like the product.

The renderer for all of this is under 300 lines of plain JavaScript with zero dependencies. The agent in the demo is a script, of course, but the messages are the real format.

## The Catch

There is always one.

- **Oversight doesn't go away.** In the demo, Accept ships straight to production. I would not do that. Point Accept at a staging environment (like I mentioned earlier) and keep a human on the pull request before it goes any further.
- **Who gets to accept?** The person who reported it is not always the person who owns the design. Bob from accounting should not be able to ship a new navigation bar because he could not find the export button.
- **Not every note is a fix.** A lot of feedback is a conversation, or a question, or a "this is fine, actually". Those still belong with a person, which is why the GitHub and Jira routes are not going anywhere.
- **The catalog is the guardrail and the ceiling.** The agent can only show what you have built components for. That keeps it safe, but it also means the panel is only as good as the catalog behind it.
- **It will not get it right the first time.** A real agent is slower than my script and it will miss. That is what "Try another" is for, and it is still faster than another round of emails.

Even with all of that, the shape is what I care about. The note never leaves the site, the answer never leaves the site, and the person who asked gets to watch it happen. Feedback that used to take days of emails, Teams messages and a spreadsheet becomes a few minutes and a button.

Never leave the editor. Never leave the site.

Until next time, cheers.