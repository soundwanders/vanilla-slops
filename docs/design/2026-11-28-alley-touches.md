# The alley on the homepage: three small touches

Shipped as 1.8.1, 1.8.2 and 1.8.3 (2026-11-28), each approved from mock-ups
on the live page.

## Why

The homepage is built to present data, and it should stay that way. But it
had nothing of its own. The dead-end pages (`2026-11-27-alley-404.md`) gave
the site a small world, and these touches borrow three pieces of it.

The rule: **each touch is one piece of the alley, doing a real job, in its
own spot.** The homepage only hints. A visitor half-notices a cat, or a
tanuki after a bad search, and if they ever reach a dead end, the whole alley
is there and the pieces make sense.

Each touch is its own release, so any one can be reverted alone:

| Version | Touch |
|---|---|
| 1.8.1 | The cat on the catalogue |
| 1.8.2 | The tanuki on every "nothing matched" state |
| 1.8.3 | The closed sign on the failure panels |

## Rules

- Every sprite is drawn from the scene's own palette and pixel maps, never
  redrawn by hand.
- Whole-number scales and `image-rendering: pixelated`, as on the dead ends.
- No new script and no CSP change. The cat's glance is CSS (`:has()`); the
  other two touches swap an emoji in markup that already renders.
- Decorative only. Every sprite is an empty `aria-hidden` element, and no
  copy, heading or control changes.
- Nothing on the homepage shows the scene, the door or the alley. That is the
  dead ends' to reveal.
- The cat never covers a control or takes a click, and nothing moves faster
  than the scene does.

## The art

`scripts/art/ramen-alley.py` draws all three into `alley/v2/`, beside the
scene. Adding them left every scene file byte-identical.

**The cat** (`cat-ledge.png`, `cat-ledge-moon.png`) is the black cat from the
bin, sitting on a ledge.
- The body is the scene cat's, except the tail. It leaves the haunch two
  pixels thick, thins to one, hangs straight down over the edge and curls in
  at the tip. The scene's own cat keeps its curled tail. The draped tail is
  what makes the cat read as sitting *on* the edge rather than misaligned
  with it.
- Three 12×20 frames per sheet: eyes open, eyes shut, and glancing up-left at
  the search box.
- The light sheet is a plain silhouette with green eyes. The scene's orange
  door-side rim light read as a stripe once the cat was away from the door.
  The dark sheet adds one row of moonlight on every edge that faces up. A
  full moonlit outline looked like a wireframe.

**The tanuki** (`tanuki-counter.png`, 21×15) is the headbanded tanuki from
the shop's doorway, leaning on a short lamplit counter.
- The counter starts just under its nose, so the ears, headband, eyes and
  nose show and the rest is hidden. Two dark paws hang over its top edge.
- It stays still. An empty state is a moment for reading, and the cat
  already carries the homepage's motion.

**The closed sign** (`closed-sign.png`, 25×13) is the sign from the 503's
door on its own: nail, two cords, and CLOSED on the plum board. A crop of the
whole shut door was tried and dropped: on the light theme it read as a heavy
dark rectangle, and it gave away the 503's scene.

## Where each one goes

### The cat

- It sits on the catalogue card's top edge, towards the right, its paws one
  art pixel over the edge and its tail hanging over the card's face.
- The card clips its overflow, so the cat lives outside it, in an empty
  zero-height `div.world-cat` placed just before the card in `#app`.
- Scale 2 below 560 px, 3 from 560 px.
- From 769 px it sits just left of Sort, at `right: round(12.75rem, 1px)`.
  The offset is in rem because Sort is as wide as its text: a fixed 193 px
  put the cat on top of Sort for anyone with their browser's text at 125% or
  more, and left it under a pixel of room while the webfont loaded. Sort
  measures about 11.25rem with the webfont and 12rem with the fallback.
- It blinks twice per 6.1 s, as the scene cat does, with `step-end`.
- While the search box holds text,
  `body:has(#searchInput:not(:placeholder-shown))` shows the glance frame and
  stops the blink. That's a state, not motion, so it holds under reduced
  motion, which otherwise stills the cat. A browser without `:has()` just
  never glances.
- `pointer-events: none`, hidden in print.
- On phones `#app` is `overflow-x: clip` with `display: flow-root`.
  `overflow-x: hidden` clipped vertically too and cut the cat down to its
  paws and tail. `clip` alone stopped containing the pagination's bottom
  margin and raised the footer by 24 px, which `flow-root` puts back. A
  browser without `overflow: clip` gets no cat.

### The tanuki

The three "nothing matched" renderers in `src/client/js/ui/empty-states.js`
used 🔍, 🎛️ and 🎮. They all mean the same thing, so the tanuki replaces all
three, at scale 4, or 5 from 560 px.

### The closed sign

It replaces the icon on the two panels that mean the catalogue couldn't be
reached: the ⚠ in `showErrorState` (`main.js`) and the 🗄️ in the
empty-catalogue state. The per-game launch-options error in `table.js` keeps
its plain panel, because a sign inside a table row is too much.

## Constraints

- The touches live in `styles/world.css`, not `alley.css`. The static 404
  inlines `alley.css` byte for byte, so anything added there would ship on
  every 404.
- `.empty-icon` floats and dims for the emoji it used to hold. The sprites
  undo both, which would otherwise resample and fade them.
- `npm run smoke` covers the controls beside the cat. The failure panels can
  only be seen by forcing a failed request, for example a Playwright
  `page.route` answering `/api/games` with a 503.

## Ideas left out

From five first ideas, two were dropped and one was parked:
- **Steam on copy:** it read as a smudge on top of the existing green flash.
- **A lantern-coloured focus ring:** the site's colours are deliberate.
- **The goldfish cameo:** parked as a gag rather than a touch.

The cat was first placed on the search bar. There it read as a stuck icon,
and the 12 px above the bar would have cut it off.
