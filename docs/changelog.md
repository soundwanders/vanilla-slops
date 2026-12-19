# Changelog

All notable changes to Vanilla Slops will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

### Version Numbering
- **Major** (X.0.0): Breaking changes, major feature additions
- **Minor** (0.X.0): New features, significant improvements
- **Patch** (0.0.X): Bug fixes, small improvements

### Categories
- **Added**: New features
- **Changed**: Changes to existing functionality
- **Deprecated**: Soon-to-be removed features
- **Removed**: Removed features
- **Fixed**: Bug fixes
- **Security**: Security vulnerability fixes

## [1.13.0] - 2026-12-18 — The guides

### Added
- **"Same job, different words."** The guide's new table sets the
  windowed, borderless, resolution, renderer, skip-intro and frame-cap
  commands for Unity, Unreal and Source side by side. A cell appears only
  when the catalog has that command for that engine.
- **Linux and Steam Deck on the guide.** Seven Safe Proton variables and
  wrappers, each with its source, and the order to stack them in.
- **Every flag in the guide's tables copies on click.**
- **How It Works shows a real option.** `-novid`, read live from the
  catalog, with a numbered marker on each part and a key below. Copy and
  Details work on it.

### Changed
- **The guide is shorter.** Popular games and engine pages are compact
  link lists, and one "read first" example replaces two. Its title is now
  "Steam Launch Options & Commands".
- **How It Works is a third shorter.** It says each thing once: where the
  options come from, the three risk grades, how to read an option, what we
  claim and what we don't, and why the site exists. The contents list,
  chapter numbers and repeated how-to block are gone.
- **How It Works is accurate again.** "Last checked" dates already ship, a
  missing description is common rather than rare, options with no
  category sit under Other, and the source list matches what the scraper
  reads.

### Fixed
- **No light flash on the homepage in dark mode.** It drew the light theme
  while its script loaded, then faded to dark. The theme is now set before
  anything is drawn, as on every other page.

### Already live under 1.12.0
- **The alley scene, with its cook** (2026-12-13).
- **Page titles name the page.** Game, engine, guide and Bedrock titles no
  longer end in " — Vanilla Slops".
- **The sitemap leaves out games whose every option is hidden.**
- **`npm run db:stats`** prints every catalog figure, measured live.

## [1.12.0] - 2026-12-08 — The front page

### Changed
- **One Studio column.** Developer and publisher share a column. A
  publisher that differs follows the developer in a quieter grey, and an
  "Unknown" half is left out rather than printed.
- **The Options button rests as an outline.** It fills in when you point
  at its row, when it has focus, and while its game is open. The count
  sits behind a thin divider instead of a white chip.
- **Quieter column headers.** Smaller and greyer, so the games lead.
  The sort arrow shows only on the sorted column and the one you point at.
- **Dates set in the body type**, with even-width figures, instead of the
  code font. The gear beside each engine is gone.
- **The Steam mark** turns blue under your pointer, with no shaded patch
  behind it.

### Fixed
- **The Steam mark stays with its title.** A title that wrapped pushed the
  mark to the far edge of the column, and one that exactly filled a line
  left it alone on the next.
- **Release dates stay on one line** between 769 and 1024px wide.
- **The result count reads "3,468 games"**, with its comma, and no longer
  flashes green when it changes.
- **The Options button fits its column at tablet widths.** Between 769 and
  1024px it ran past its cell to within a pixel of the table's edge.

## [1.11.1] - 2026-12-08 — Hold still

### Fixed
- **The theme toggle keeps its place on phones.** On game pages and the
  guides it dropped onto a row of its own under the logo between 320 and
  390px wide. It now sits beside Guides at every width; on the narrowest
  phones the cook stands alone, as he does on the homepage.
- **An option holds still under your pointer.** Pointing anywhere on one
  slid its contents 2px to the right, so Details and Copy moved away just
  as you reached them.
- **A tap on the bottom edge of a source link opens the source.** When
  Details wrapped under the link, its touch area reached over the link.

### Changed
- **A quieter theme toggle.** Just the icon, no ring around it. Point at it
  and it fills in gold: an amber moon by day, a lit sun by night. On phones
  it is still a full-size tap target.
- **The Guides button** answers the same way: its text darkens and its
  arrow nudges down, with no shaded patch behind it.
- **Details looks like a button.** Gold, in a faint gold outline that draws
  in full when you point at it, with room to breathe below the source.

## [1.11.0] - 2026-12-08 — The cook

### Changed
- **A new logo: the alley's ramen cook.** A frog in vanilla rubber slops and
  an indigo bandana, drawn pixel by pixel at 32×32, with his own 16×16 for
  browser tabs. He replaces a placeholder that was a 635px painting shrunk
  to 34px, and he signs off How it works in place of the 🐸.
- **Sharp on every screen.** Each screen density gets an image made for it,
  and browser zoom shrinks only whole multiples of the drawing, so no row of
  pixels drops out. The old srcset dropped a fifth of them at 110% zoom.
- **New tab, bookmark and home-screen icons** from the same drawings.
- **Every guide in the header.** One "Guides" menu, on the homepage and
  every page, holds Steam Launch Options Explained, The Bedrock and How it
  works, each with a line on what it's for, and marks the page you're on.
  It opens without JavaScript; Escape or a click elsewhere closes it.
- **Plainer copy on How it works and The Bedrock.** Its glossary now agrees
  with the rating rules on the same page: Caution was described as
  "works, but…" and Experimental as the anti-cheat risk, the wrong way
  round.

## [1.10.0] - 2026-12-01 — Two by two

### Changed
- **Long lists go two by two on a desktop.** Wherever there is room, launch
  options sit in two columns, read left to right in ranked order, and a
  game page's options section runs wider than the text above it. Team
  Fortress 2's 30 options went from 3,372px to 1,898px at 1440px wide, on
  its game page and in the homepage's expanded row. Phones keep one option
  per row.
- **Category chips narrow a list in place.** From 8 options up, the list's
  header offers "All" and one chip per category with its count ("Display
  14", "Performance 6", "Other 5"). They combine with the filter box and
  never re-sort the list.
- **You can always find the game you opened.** On the homepage, the open
  game's row and its options glow blue. Once its row scrolls out of sight, a
  bar pinned to the top names the game and offers "Back to game" and
  "Hide". It replaces a "Close all" button that never appeared.
- **One solid blue for every button.** Options/Hide, the primary buttons,
  pagination, applied chips and the dead-end search button are now solid
  `#075985` with white text at 7.56:1, in place of a gradient whose middle
  gave 4.1:1. In dark theme a lighter edge keeps each button's outline
  crisp, and the "nothing matched" panels' dashed edge matches it.

### Fixed
- The homepage's applied option chip put white text on the dark theme's
  light blue, about 2:1.
- Copying a command no longer flashes the whole box green or red under its
  tinted text. The Copy pill carries the colour, and the box gets a soft
  ring.

## [1.9.0] - 2026-11-29 — Down the list

### Changed
- **Launch options are a list, not a wall of cards.** Each option is one
  row: the command and its category on the left, what it does on the right,
  and one line of risk, source and Details underneath. Effect, example,
  dates and the game's own citation open in place under Details. Left 4
  Dead 2's 34 options went from 6,968px of cards to 3,882px at 1440px wide,
  and from 13,585px to 7,014px on a 390px phone. The same row draws every
  list on the site: game pages, engine hubs, the guide and the homepage's
  expanded games.
- **Risk reads down the left edge** of each row in green, amber or violet,
  with a key beside the list's title. Commands are tinted (the flag in
  blue, its value in cream, `%command%` dimmed), and what is copied is
  unchanged.
- **Linux-only options have their own section** at the end of a game's
  list, under "On Linux / Steam Deck": environment variables
  (`PROTON_NO_ESYNC=1`) and wrappers (`gamemoderun %command%`), which do
  nothing on Windows. Decided by the command's shape rather than the
  Proton-Deck tag, because 32 of the 109 tagged options are ordinary game
  flags.
- **Game pages get the option filter** the homepage's expanded rows
  already had, from 8 options up.

### Fixed
- In light theme, a command box turned pale on keyboard focus (and on
  hover in the homepage's phone layout) while its text stayed light, so the
  command was unreadable at the moment of copying.
- The guide's inline-code styling showed as a pale pill inside its command
  boxes.
- A command fitted to its box before the web font loaded could overflow
  after it. Commands are fitted again once fonts are in.

## [1.8.5] - 2026-11-29 — Side by side

### Changed
- **A game's details sit beside its banner** from 860px wide, where the
  banner alone left about 40% of the row empty. Below that, and on a game
  whose developer or publisher runs past 48 characters, they stack under
  the banner as before.
- **Related games is easier to find.** On a game with no launch options it
  follows the notice directly. On a game with options it comes before "How
  to apply" instead of after it.

## [1.8.4] - 2026-11-29 — None yet

### Changed
- A game with no launch options says **"None yet"** in the table, in place
  of "— No known options yet". The column header already says what is
  missing.
- **The "nothing matched" panels take the accent.** A search or a set of
  filters that finds nothing gets a blue dashed edge, and "Clear search" is
  now the primary button. "Couldn't load any games" stays neutral: it is a
  failure, not a dead end.

### Fixed
- **Search placeholders pass AA contrast** in both themes: 4.93:1 in light
  and 4.96:1 in dark, up from 3.54:1 and 3.89:1. The option filter now uses
  the same colour instead of the browser's default.

## [1.8.3] - 2026-11-28 — Back in five

### Changed
- **The shop's CLOSED sign hangs where the catalogue fails to load.** When
  the games list can't be reached, its panel shows the sign from the
  alley's shut door, on its nail, in place of a warning icon. The message
  and the "Try again" button are unchanged.

## [1.8.2] - 2026-11-28 — Nobody here but us

### Changed
- **The tanuki peeks over its counter when nothing matches.** When a
  search or a set of filters finds no games, the tanuki from the alley's
  ramen shop looks over its counter in place of an emoji. The message and
  the buttons underneath are unchanged.

## [1.8.1] - 2026-11-28 — A cat on the shelf

### Added
- **The alley's cat sits on the catalogue.** The black cat from the
  dead-end pages sits on the top edge of the games list with its tail
  hanging over, blinks now and then, and looks up at the search box while
  there's something typed in it. It holds still for anyone who has asked
  their device for reduced motion, never covers a control, and stays out of
  printouts.

## [1.8.0] - 2026-11-28 — Down the alley

### Added
- **Every dead end opens onto a little alley.** A page that doesn't exist,
  a game or engine we have no page for, and the "briefly unavailable" page
  now show an original animated pixel-art scene: a rainy back street with a
  ramen shop, a cat on a bin and something peeking out of the door. Each
  has its own line underneath and a search box to get back to the
  catalogue. When the site is briefly unavailable the shop is shut, with a
  CLOSED sign on the door. The scene runs no script, and holds still for
  anyone who has asked their device for reduced motion.

### Changed
- **Error reports name the database's own error code.** A report for a
  failed catalogue read now says which error the database gave, so a
  stalled read and a refused one no longer look the same.

## [1.7.16] - 2026-11-25 — Need to know

### Security
- **Error reports carry less about visitors.** The error-reporting library's
  new version quietly dropped the setting that kept visitors' details out of
  reports, and in testing a report picked up a visitor's IP address. Every
  kind of data it can collect is now switched off by name, and a test fails
  if one is switched back on. Reports also no longer carry the addresses an
  earlier visitor asked for, and keep only the method and path of the request
  that failed.

### Changed
- **Dependencies updated**, including Express 5.3, the database client and
  the build tools. Two advisories in the request parser were patched; neither
  could be reached here. The startup notice from the settings loader no
  longer appears as an error in the hosting logs.

## [1.7.15] - 2026-11-22 — Says who

### Fixed
- **An option with no written description says where to read about it.**
  About four in ten options have none yet. Their card used to go straight
  from the command to the source details, with nothing about what the
  option does. It now shows a short link in that place, such as "What
  PCGamingWiki says", to the page that explains it.
- **The API no longer invents text.** An option with no description came
  back as "No description available", and one with no named source as
  "Community". Neither was in the catalogue. Both now come back empty
  (`null`), as the API documentation describes.
- **A pressed copy box no longer fades or sticks.** On touchscreens, pressing
  a command's copy box faded it, and if the press turned into a scroll it
  could stay faded until tapped again. It now responds to a press the way
  it does on game pages.

## [1.7.14] - 2026-11-22 — Nothing new to fetch

### Fixed
- **Made-up addresses no longer reach the database.** The hosting platform
  keeps one cached copy per exact address, so anything that varied the
  address got a fresh page built from the database every time. That
  covered anything added after a "?", an App ID spelled `440abc` or
  `0440`, and a made-up game or engine. Page addresses now send anything
  after "?" back to the plain address without a database read. Misspelled
  App IDs get "Page not found" without one, and a game or engine the
  catalogue doesn't hold is remembered for an hour.
- **Requests that arrive together share one database read.** A freshly
  started server used to run a separate read for each request that came in
  before the first had finished. Right after a release, that is how a burst
  of traffic arrives.
- **A page whose data failed to load is shown but never kept.** The
  catalogue page could be stored for a day with its figures missing, and a
  failed search suggestion was remembered for an hour as "no matches".
- **A game's redirects need one read instead of two,** and its page loads
  its options and related games together.
- **The installable app's colours and description match the site.** They
  still had the palette from before 1.6.0 and called the catalogue
  "community-verified".

### Changed
- **Anything after "?" in a page address is dropped,** `utm_` tracking tags
  included.
- **The header links on game, engine and guide pages are smaller,** the same
  size as the homepage's, so the header no longer feels crowded.
- **Two API endpoints are cached for a day:** a game's details and the
  catalogue statistics. A per-game API address with anything after "?" is
  redirected to the plain one.

## [1.7.13] - 2026-11-21 — Next door to the database

### Fixed
- **Pages that aren't cached are answered from beside the database.** The
  site's server code ran in Virginia while the database is in Oregon, so
  every query crossed the country and back, about 65-70 ms each, and a game
  page makes about four in a row. It now runs in Oregon too. Checked on a
  preview deployment: an uncached game page was answered from Portland.

### Security
- **The uptime checks prove who they are with a secret key.** The firewall
  let any request claiming to be one of the site's uptime monitors skip bot
  protection on the game list, and any bot could make that claim by copying
  their name. The checks now send a secret key, so the firewall's exception
  can require it.
- **An invalid year filter can no longer add fake lines to the server
  logs.** The value was written into a warning as typed, so an encoded line
  break started a log line of its own. It is now quoted. Which years the
  site accepts is unchanged.

## [1.7.12] - 2026-11-18 — Held at the edge

### Fixed
- **A burst of traffic no longer takes the homepage down.** On 14 November a
  bot sent about 2,700 requests in one minute through 15 of the hosting
  platform's regions. The homepage's game list and filter menus were kept in
  each region's cache for only minutes, so on a quiet site almost no region
  had a copy; every request went to the database, the database stopped
  answering within nine seconds, and 1,573 requests failed before the bot
  stopped. Both are now kept for a day and served from the cache for a week
  after that while a fresh copy is fetched, the same as game pages. The
  catalogue only changes when it is rescanned, so a scan can now take up to
  a day to show on the homepage, as it already did on game pages. Checked on
  a preview deployment: both were still served from the cache eight minutes
  after the first visit, where before they would have expired.

## [1.7.11] - 2026-11-15 — Nowhere is a 404

### Fixed
- **An address that doesn't exist says so.** `/game`, `/engine`, and a game
  or engine address with extra parts answered with a full copy of the
  homepage, which search engines could index as a page of its own. They now
  show a short "Page not found" page with a link to the database, and answer
  404.
- **Addresses starting with "api" get the site's own not-found page.**
  `/api-docs` and the like showed the hosting platform's page instead,
  which the site's security rules then partly blocked.
- **Every response gets its security headers exactly once.** A few addresses
  received two overlapping sets, and a few others, such as `/healthz`,
  received none.

## [1.7.10] - 2026-11-15 — One shape, one pass

### Fixed
- **Every API error has the same shape.** An unknown `/api` address answered
  in a format of its own, listing three of the API's eight endpoints, and the
  rate limit answered in another. Both now use the `{ error: { code, message } }`
  shape every other error uses, and the not-found answer carries a request id
  to quote in a bug report. Nothing a visitor sees changed.
- **A local backup can no longer pass its own check with a row missing.** The
  export read each table in pages with no fixed order, so a row deleted during
  the export could push an unchanged row out of the file while an insert put
  the count back. It now reads in key order, so every row that exists for the
  whole export is written exactly once, and it fails if a table changed while
  it ran. Measured against the live database: 18,951 rows in 6.5 seconds,
  every key once.

## [1.7.9] - 2026-11-15 — Every row counted

### Fixed
- **The option-count ranges in `/api/games/facets` count every game.** They
  were counted from a single read, which the database cuts at 1,000 rows
  without saying so: 1,000 games in a catalogue of 3,064. The database now
  counts each range itself, so the totals hold at any size. Measured against
  the live database: 3,083 games, the same total the statistics endpoint
  gives.
- **Five more figures can no longer lose rows as the catalogue grows.** The
  risk and category filters, the popular options, the catalogue page and the
  per-game option counts each relied on one read that would have dropped
  everything past row 1,000. They read in pages now. Nothing a visitor sees
  changed today; the largest of them held 627 rows.
- **A read cut short now fails loudly instead of returning a short list.**
  Every database response is checked for the cut, and one that was cut fails
  its request and is reported, rather than being shown and cached as if
  complete.

### Changed
- **The README and API reference match the live API.** Every example is a
  real response. The reference now says plainly that the API serves the site
  itself, drops parameters that had no effect, and the README notes that the
  licence covers the code, not the community data.

## [1.7.8] - 2026-11-14 — Asked once

### Fixed
- **Opening a game's options sends one request, not two.** Hovering,
  touching or focusing the Options button fetches the options ahead of the
  click, and the click then asked again before the first answer had arrived.
  The two now share one request. Measured in a browser by mouse, touch and
  keyboard: 1 request per game opened, where mouse and touch sent 2.
- **The error message in the games table no longer strands its last word.**
  Each sentence ran a little over one line, leaving "again." alone on the
  second. The two lines now come out even.

## [1.7.7] - 2026-11-14 — In plain words

### Fixed
- **A failed request is explained in one sentence.** When the games list or
  a game's options could not load, the error panel printed whatever came
  back with the failure. For a request refused by the host's firewall that
  was its challenge page, 20,791 characters of HTML source; for one of the
  site's own errors it was "[object Object]". The panel now says what
  happened: too many requests, a problem on our side, or no connection.
- **A refused request is answered at once.** It was sent three times over
  six seconds before the error appeared, though a refusal does not change on
  a second asking. Server errors and dropped connections are still retried.

## [1.7.6] - 2026-11-13 — Failing honestly

Crawlers arriving in bursts stalled the database six times in two weeks.
Each time, the site held requests open for minutes and then gave wrong
answers: real games reported missing, empty filter lists, a four-line
sitemap. This release makes a stall short and makes every answer during one
true.

### Fixed
- **A database stall no longer reports games as missing.** Any failed read
  on a game page was answered 404, which tells a search engine the page is
  gone. It now answers 503 and asks crawlers to come back in five minutes.
  Only a game the catalogue does not hold is a 404.
- **Filter lists and the sitemap are never published half-read.** Both
  quietly kept whatever had loaded before a read failed. During a stall that
  meant empty dropdowns cached for up to an hour, and a sitemap of four
  static pages cached for a day. A failed read now fails the request, and a
  failure is never cached.
- **A request gives up on the database after 8 seconds.** There was no
  limit, and one request in a stall was held open for four minutes. Rehearsed
  against a database that never answers, 51 simultaneous requests all
  finished in 8.3 seconds.
- **Server errors reach error reporting.** The API answered its own failures
  and never passed them on, so a month that included all six stalls showed
  zero issues. They are reported now, capped so a stall cannot flood it: 3
  reports per server instance per hour, and only 1 instance in 20 reports
  database failures at all.
- **The Options button keeps its size.** It grew from 141px to 181px while
  its options loaded, and shrank and dimmed on touch. It now holds one size
  through hover, press, loading, open and close.
- **Figures say what they count.** The Bedrock called every game "covered",
  including those with no option; it now counts only games that have one.
  Engine pages say they list only games with options.
- **Links in running text use the site's accent** instead of the browser's
  default blue, and the header links on game pages have room between them.

### Changed
- **One cached copy of each page, kept for a day.** The server compressed
  its own responses, and the header that adds made the cache keep a separate
  copy of every page for each kind of browser: four requests for one page
  with four different headers were four misses. Vercel compresses at the
  edge, so the server no longer does. Game pages, engine pages, the guide,
  The Bedrock and a game's options are held for a day, up from six hours,
  and served for up to a week while they refresh in the background. A new
  release still appears at once.
- **The homepage asks for its filter lists once,** not twice, per visit.
- **Three more crawlers are asked to stay away** in robots.txt: ExaSearchBot,
  ElevenlabsCrawler and SERankingBacklinksBot, a fifth of all requests in
  the two weeks measured.
- **A two-column footer on desktop.** From 769px the footer pairs up instead
  of stacking seven centred lines: 177px tall on the homepage instead of
  286px. Phones keep the centred stack.

## [1.7.5] - 2026-11-09 — Credit where it's due

### Added
- **ProtonDB is credited on every page.** ProtonDB publishes its reports
  under the Open Database License, and about 4,100 of the site's game-option
  links come from them. Every footer now says so, in the licence's own
  words, and How It Works explains how to ask for that part of the data
  under the same licence. The API docs carry the same notice.

### Changed
- **Linux wrapper citations count again.** The catalogue now keeps
  `gamemoderun` and `mangohud` only on games whose ProtonDB reports name
  them: 1,466 links, each citing that game's ProtonDB page. Game pages show
  that page as evidence again, which 1.7.4 had set aside. A wrapper still
  ranks below a game's other cited options, so it leads only where it is the
  only one, on 92 game pages.

## [1.7.4] - 2026-11-08 — Sourced, not verified

### Changed
- **"Community-verified" is now "sourced".** Every option links to where it
  came from, but nobody tests them and voting is not live, so the homepage,
  game pages and link previews no longer claim a check that never happens.
  How It Works no longer calls the crawler public; it has been private since
  1.7.3.
- **A game's own options come first.** Game pages sorted options by votes,
  which are all zero, so the order was arbitrary. Options the game's own
  documentation names now lead: Cyberpunk 2077's `--launcher-skip` moves from
  21st to 1st. Nothing is hidden. Links to the Linux wrappers `gamemoderun`
  and `mangohud` do not count: an old scraper rule cited the game's ProtonDB
  page on them whether or not a report named the wrapper, so game pages no
  longer show that page as confirming it.
- **How It Works states the whole risk rule,** including the **Caution**
  grade it never mentioned: 11 flags, such as `-noeac`, `+exec`, `-threads`
  and `-high`.
- **Less server work per visit.** The site runs on a free hosting plan billed
  by CPU time, and had used 75% of it. Game pages, their redirects and the
  options shown when you expand a row are now served from Vercel's cache for
  six hours; before, game pages were cached for one hour and the other two not
  at all. Error reporting now loads only when an error happens. Measured
  locally, a cold start fell from ~790 ms of CPU to ~350 ms, and a game page
  from ~45 ms to ~19 ms.

### Fixed
- **`/api/games/:id` answered 500 for a game the catalogue does not have,**
  such as Marvel Rivals or Deadlock. It now answers 404.

## [1.7.3] - 2026-10-19 — Only our words on the page

A security sweep. Nothing was exposed, but one bug let a link put someone
else's markup on this site.

### Security
- **A crafted link could add its own content to the page.** Search and filter
  values are read from the URL and repeated in the "No results found for…"
  and "Active filters" messages, which did not escape them. So a link to
  `/?search=<a href=…>Download the fix</a>` showed a working link to another
  site. The site's Content Security Policy kept scripts from running, but it
  cannot stop a fake link. These values now show as plain text.
- **Error responses no longer include internal error messages,** and `/health`
  reports only its status and version. It used to show the environment,
  uptime and memory.
- **Dependency advisories patched:** `proxy-addr` (critical) and `ip-address`
  (moderate). Production dependencies now audit clean.

### Fixed
- **A quotation mark in a description broke its option card.** Eight published
  descriptions contain one, such as Red Dead Redemption 2's
  `-ignorepipelinecache`, which mentions `"ERR_GFX_STATE"`. The card's
  search-within-options text stopped at the quote, so typing `err_gfx` there
  found nothing.
- **Pages past the end returned an error.** The catalogue has 150 pages; every
  page from 151 on was a server error. They now return an empty page with the
  real total.

### Changed
- **API:** free-text filters are capped at 200 characters, and a longer value
  returns `400`. The longest real value is a 137-character developer credit.
  `/api/games/facets` no longer accepts `search`, which nothing sent and which
  skipped its cache. `/api/games/test` is removed.

## [1.7.2] - 2026-09-27 — The whole command, everywhere

### Fixed
- **Long commands were still cut off in the homepage's rows on phones.** 1.7.1
  made long commands wrap instead of being cut off, but on the homepage's
  expanded rows at tablet and phone widths an older layout rule overrode how
  they break. The leading `-` wrapped onto a line of its own, and at 320px
  Helheim Hassle's 58-character flag needed five lines and was cut off at the
  four-line cap. It now shows whole, in four lines.

  This also corrects 1.7.1, which said that flag "fits in three lines on a
  320px screen". That was true on game pages; the homepage's rows are narrower,
  and there it takes four.

## [1.7.1] - 2026-09-27 — Every game speaks for itself

A launch option is stored once and shared by every game that uses it, so the
first page the scraper read used to speak for all of them. Game pages now show
each game's own documentation wherever it has some.

### Fixed
- **Game pages could show another game's text and citation.** Max Payne 3's
  `-stereo` read "Enables stereo audio support" and cited another game's wiki
  page, while its own page says "Force 3D stereo support [0–1] (1 is on)".
  Where a game's own page documents an option, that game now shows its own
  text, cites its own page, and dates it by when that page was last read: 487
  options on 137 games today. The homepage's expanded rows and the JSON API
  show the same.
- **Long commands were cut off.** A 58-character flag showed less than half of
  itself on a phone. Commands now shrink to no smaller than 13px (they went down
  to 11px), then wrap, up to four lines. That flag fits in three lines on a
  320px screen.

### Added
- **A game's own page as extra evidence.** When an option's text comes from
  another page but the game's own page also lists it, the card says so: "Also
  documented for this game on PCGamingWiki · checked Sep 27, 2026". 719
  options on 284 games show it today. The API returns it as `game_source`,
  `game_source_url` and `game_verified_at`.

### Security
- Source links in the homepage's expanded rows now accept only http(s) URLs,
  as game pages already did.

## [1.7.0] - 2026-09-27 — Easier to find, easier to read

New pages built for search: a guide that answers "Steam launch options"
itself, and a page for each engine with its own documented flags. And the
site finally has a typeface of its own, chosen so that the characters launch
options are made of can't be mistaken for each other.

### Added
- **A guide to Steam launch options**, at `/steam-launch-options`: what a
  launch option is, how to set one, how `%command%` works on Linux and Steam
  Deck, and why a flag documented for one engine does nothing in another. Its
  examples are live option cards from the catalogue, sources included, and it
  links the featured games.
- **Engine pages** for the four engines with documented flags: Unity (14
  options, 696 games), Unreal (10, 310), Source (26, 44) and id Tech (5, 29).
  Each lists the options documented for that engine, then every game in the
  catalogue built on it. A page is built from the flags labelled for its
  engine, not from which games a flag is linked to, because those links
  currently put engine flags on 345 games built on other engines.
- **Game pages link to their engine's page**, from the Engine row and the
  breadcrumb: Home / Unity Engine / Rust.
- The sitemap lists the guide and the engine pages: 2,944 URLs, up from 2,939.

### Changed
- **A typeface of its own.** The site asked for Inter and JetBrains Mono but
  never loaded either, so every visitor saw their system's default font. It
  now self-hosts Atkinson Hyperlegible Next and Mono, from the Braille
  Institute, in which I, l and 1, and 0 and O, are drawn to differ. The
  homepage preloads 34 KB of it.
- **Firmer text.** Running text is a little heavier (weight 450, from 400),
  and the grey that most descriptions use is darker: its contrast rises from
  5.65:1 to 8.20:1 in light mode and from 7.69:1 to 10.33:1 in dark mode.
  Font smoothing that thinned light-mode text on Macs now applies in dark mode
  only.

### Fixed
- **The homepage said "hundreds of games".** Its search and social
  descriptions now say thousands; the catalogue holds 2,999.
- **A command quoted in prose could break across lines** at its hyphen,
  leaving `-` on one line and `windowed` on the next. Inline commands now stay
  whole, and use the same mono as the option cards.

## [1.6.2] - 2026-09-27 — Every address lands

Two ways a URL could let a visitor down, both fixed. A trailing slash led to
the 404 page, and redirects threw away the query string. Every link the site
publishes was also crawled and found healthy: 2,939 sitemap URLs, 820
internal links and 222 outbound sources.

### Fixed
- **A trailing slash sent visitors to the 404 page.** `/how-it-works/`,
  `/catalog/` and `/game/440/` all 404'd in production. Vercel's rewrite rules
  match only the exact path, so the slash form fell through to the static 404
  page and never reached the app. `vercel.json` now sets
  `"trailingSlash": false`, which answers any slash URL with a 308 to its
  canonical form, for every route including future ones.

  No link the site publishes was affected. A crawl of production found all
  2,939 sitemap URLs return 200 with no redirects, and so do all 820 unique
  internal links on the static pages and 60 sampled game pages. These 404s
  came only from hand-typed URLs and outside links.

- **Game-page redirects threw away the query string.**
  `/game/440?utm_source=reddit` redirected to `/game/440/team-fortress-2`,
  losing the parameter. The same happened on the redirect from a merged
  duplicate App ID to the surviving game. Nothing read those parameters yet, so
  nothing broke. But a redirect should change the path, not discard what a
  link's sender put after it. Both redirects now carry the query through
  unchanged, and the page's canonical link still names the clean URL.

  The one exception is `path`. Vercel's `/game/:path*` rewrite writes the
  captured segment into the query as `path=`, overwriting any `path` the
  visitor sent, so that parameter always belongs to the platform. The first
  version of this fix forwarded it, and for a few minutes production
  redirected `/game/440` to `/game/440/team-fortress-2?path=440`. It is now
  dropped by name. A test fails if the rewrite parameter in `vercel.json` is
  ever renamed without the code that strips it.

  Visitor-controlled text now reaches a `Location` header, so it was tested
  against hostile input. `?//evil.example` stays on this site, encoded line
  breaks cannot inject a header, and markup is percent-encoded in the header
  and escaped in the redirect page.

## [1.6.1] - 2026-09-26 — The last two majors

Nothing a visitor sees changes. Every open Dependabot PR is taken, the last
two deferred majors with them, and **`npm audit` reports 0 vulnerabilities**
for the first time since Dependabot was switched on.

### Changed
- **Express 4 → 5.** It needed three changes, each reproduced on Express 5
  before being fixed:
  - Two routes, `'/game/:appid/:slug?'` and the SPA catch-all `'*'`, are
    invalid syntax under Express 5's router and stopped the server from
    loading. They are now `'/game/:appid{/:slug}'` and `'/{*splat}'`.
  - `req.query` is now a read-only getter, so the validation middleware's
    assignment would have thrown on every validated API request. The unit
    tests could not see this, because they mocked the request as a plain
    object. A new test models the getter; it failed before the fix and
    passes after.

  43 requests were run against both versions side by side. Every game
  page, redirect, trailing slash, 404, HEAD and OPTIONS request got the
  same status and body. Three things differ, all deliberately accepted:
  - `charset=UTF-8` is now lower-case.
  - The error text for malformed URLs is worded slightly differently.
  - `?search[]=x` is now ignored rather than rejected with a 400, because of
    the new default query parser. That matches how the API already treats
    unknown parameters.

  Sentry still reports 5xx errors and skips 4xx. This was checked with a
  local fake transport, so no real events were sent.

- **Zod 3 → 4**, with no schema changes. A differential run of 39 inputs
  across all five schemas gave identical parsed values and an identical error
  structure. Only Zod's own default messages are reworded; every custom
  message is unchanged.

- **GitHub Actions:** `checkout`, `setup-node` and `upload-artifact` v4 → v7,
  and `supabase/setup-cli` v1 → v3. Nothing in either workflow depends on
  what changed. `setup-cli` now installs the CLI from npm, and
  `version: latest` still works.

- **Minor and patch:** `@sentry/node` 10.75.3, `compression` 1.8.2, `vitest`
  5.0.2.

### Security
- **`npm audit`: 2 moderate → 0.** The last two advisories were `express`/`qs`,
  and only Express 5 could clear them.

## [1.6.0] - 2026-09-26 — Vanilla, at last

Users said the light theme was one large slate, and they were right. It is now
cream rather than white, and the text colours that failed AA contrast now pass.
Underneath, seven of the nine deferred dependency majors are closed (six taken,
one made moot by deleting the package), leaving Express 5 and Zod 4.

### Changed
- **The light theme is vanilla, not blank.** A warm cream ground with faint
  colour washes that drift over 70 seconds, a static paper grain, and
  warm-tinted shadows. Tables and panels sit one small step above the ground
  rather than as stark white slabs, so the page reads as one surface. The
  drift animates transform only, so it runs on the compositor, and it stops
  entirely under `prefers-reduced-motion`. Dark mode draws none of it.

- **The search box looks like the primary control it is.** It has a brand
  gradient edge, it is a step taller than the filters, and it gains a focus
  ring. The icon is now an SVG. It had been an emoji, which ignores `color`, so the
  icon's colour rules had never taken effect.

- **Ghost buttons look like buttons in light mode.** Next, Previous and "Browse
  by launch option" were outlined in a border that measured 1.17:1 on the new
  cream, which is invisible. They now have a fill and a 1.62:1 border.

- **The header is no longer a floating panel**, in either theme. The mobile
  browser bar colour (`theme-color`) follows the new backgrounds on the app and
  on the server-rendered pages.

- **Dependency maintenance — every in-range update taken, every major left.**
  `@sentry/node` 10.66 → 10.74, `@supabase/supabase-js` 2.108 → 2.116, `helmet`
  8.2 → 8.3, `playwright` 1.61 → 1.63, plus the declared floors in
  `package.json` brought up to match what is actually installed. That last part
  is why this is reviewable: `npm update` alone moves only the lockfile, because
  the caret ranges already permitted the new versions, and the commit would have
  been 1,800 lines of lockfile churn with no statement of intent anywhere in it.

  Verified beyond the unit suite, because the unit suite touches neither
  Supabase nor Sentry nor helmet: the server boots, `/api/games` returns the
  full 2,841, helmet still emits its headers, Sentry initialises without
  throwing, and `npm run smoke` passes 20/20 against the live database.

  **Nine majors were kept out of this commit on purpose**, each a breaking
  change rather than a bump. They were taken one at a time, each with its own
  verification, in the entries below. Two are still open: `express` 5, which
  carries the last `npm audit` advisory, and `zod` 4 at the API validation
  boundary.

- **Four tooling majors taken, and a fifth dependency deleted rather than
  upgraded.** `concurrently` 9 → 10, `dotenv` 16 → 17, `lint-staged` 16 → 17,
  `express-rate-limit` 7 → 8. All four are dev tooling or thin wrappers whose
  major bumps are Node-floor changes rather than API changes.

  **`body-parser` was removed outright.** Nothing imported it — `app.js` uses
  `express.json()`, and Express bundles body-parser itself — so the open
  Dependabot PR offering body-parser 2 was proposing a major upgrade to a
  package the project does not use. It is the fifth unused direct dependency
  found in this sweep, after `axios`, `supabase`, `sharp` and `serve` in 1.5.3.

  Verified where it counts rather than by the unit suite: `dotenv` loads every
  secret, so `npm run db:verify` was run against the live database (2,847 /
  19,121 / 564); `express-rate-limit` 8 still emits and decrements its headers
  on Express 4; `concurrently` 10 *is* `npm run dev`, so booting both processes
  is the test; and `lint-staged` 17 runs on the commit hook that landed this.
  Smoke 20/20.

- **ESLint 8 → 10, and the flat-config migration that comes with it.**
  `.eslintrc.json` and `.eslintignore` are replaced by `eslint.config.js`;
  ESLint 9 made that format the default and 10 dropped the old one. The `--ext`
  flag went with it, so `npm run lint` is now `eslint .` — which means it covers
  `smoke-test.mjs` for the first time, a file the old `src/`-scoped invocation
  never looked at. 78 files are linted, `src/client/dist/` still ignored.

  The port is faithful — `eslint:recommended` plus the same two rule overrides
  the project has always carried — but ESLint 10's *recommended set* is stricter
  than 8's, and it found nine real things. All nine are **fixed, not
  suppressed**, in keeping with how the last set of warnings was handled:

  - Four rethrows in `api.js` discarded the original error (`preserve-caught-error`,
    new in ESLint 10). They now pass `{ cause: error }`, so the stack survives
    into the console and into Sentry instead of being replaced by a summary.
  - Three unused `catch` bindings in `table.js` — `no-unused-vars` now checks
    caught errors by default. Rewritten as optional catch binding (`catch {}`),
    which says "the failure path does not care what threw" rather than naming a
    variable and ignoring it.
  - Two `eslint-disable-next-line no-constant-condition` directives in
    `gamesService.js` that no longer suppressed anything, because the rule stopped
    flagging `while (true)`. Flat config reports unused directives by default,
    which is how they surfaced.

  Lint is back to **0 errors, 0 warnings** on a stricter ruleset than before.

- **Vite 6 → 8 and Vitest 3 → 5**, two majors each. Neither is called directly
  by project code, so the risk was entirely in the toolchain, and the toolchain
  is what was checked:

  - The **console stripping still works.** This was the thing most likely to
    regress silently — `build.terserOptions.compress.pure_funcs` is the one
    build setting the project depends on for a guarantee it states publicly, and
    it was already inert once before (1.5.2). Verified by grepping the bundle:
    zero `console.log`, with `console.error` and `console.warn` intact.
  - The **dev proxy still reaches Express** — `/api`, `/how-it-works` and
    `/catalog` all answer through port 3000.
  - Smoke passes 20/20 against **both** Vite's dev server and the built bundle
    served by Express, the latter via `SMOKE_URL`. The built path is the one
    that ships, and it had not previously been exercised.

  Vitest 5 also runs the suite in roughly half the time (4.8s, down from ~8s).
  Vite 8's CSS minifier shaves the stylesheet to 120.87 kB from 122.16 kB.

  **`npm audit` is now 2 moderate, down from 4** — Vitest 5 resolves both
  `vitest` and `@vitest/mocker` advisories. The two left are `express`/`qs`,
  reachable only through Express 5.

### Fixed
- **Green text failed AA contrast in light mode.** The success green is tuned
  for fills and measured 3.1–3.3:1 as small text. A new `--color-success-text`
  holds 4.6–4.9:1 on every light surface. It is used by the results-count flash,
  the Safe badge, "Last checked" and the votes badge. The copy checkmark keeps
  the brighter green on purpose: it sits on the dark code block, where the
  darker one would drop to 3.45:1.

- **Secondary light-mode text was just under AA** at 4.39:1 on the old ground.
  It is now 4.85:1. Placeholders were hard to read in both themes, at 2.56:1
  in light and 2.83:1 in dark. They are now 3.54:1 and 3.89:1, still kept
  below real text so a hint never reads as a value.

- **Native controls drew in the OS theme rather than the site's.** The most
  visible symptom was a black number spinner in the light-mode pagination. Each
  theme now declares `color-scheme`, and the spinner is also hidden with
  `appearance: textfield`, which is the only rule Firefox honours. The fix is
  verified in Chromium; Firefox is yet to be checked by hand.

- **The smoke test crashed instead of reporting when the browser was missing.**
  Bumping Playwright ships a new browser revision, so the first run afterwards
  threw an unhandled exception with a stack trace before a single check had run
  — the least useful moment to be unreadable. It now exits 1 with the one
  instruction that fixes it: `npx playwright install chromium`.

## [1.5.3] - 2026-09-10 — Provisions for a quiet stretch

Nothing here changes what a visitor sees. It is the set of checks the project
needs in order to be left alone for a while, and the removal of some things that
would have rotted while nobody was looking.

### Added
- **Dependabot** (`.github/dependabot.yml`) — npm weekly, GitHub Actions
  monthly. Nobody runs `npm audit` by hand during a quiet stretch, and a quiet
  stretch is exactly when an advisory sits unread. Minor and patch updates are
  grouped into one PR per ecosystem so the noise does not train you to ignore
  it; majors stay separate, because burying a breaking change in a batch is how
  it gets merged unread. Every PR lands on `main`, so `ci.yml` gates it.

- **`npm run smoke`** — wires up `smoke-test.mjs`, which was tracked in the repo
  with no script, no CI entry and no mention in any doc.

### Fixed
- **The smoke test could not fail.** It printed observations, swallowed every
  error and ended with `process.exit(0)`. Five of its selectors had also gone
  stale — `#showAllGamesFilter`, `.slop-details`, `.launch-options-panel`,
  `.options-expanded` and `.pagination-next` exist nowhere in the source — so it
  was reporting "WARN: not found" about its own rot while still passing. Wiring
  a command to that would have been worse than leaving it unwired: a green check
  that verifies nothing is the one kind that gets believed.

  It now asserts and exits non-zero, covering table paint, search narrowing and
  restoring, expansion rendering real options, **keyboard activation of the copy
  control** (the 1.5.2 bug, which no unit test could have seen), filter
  population, pagination advancing, and console errors. 20 checks, all passing
  against the live database.

  Two of those assertions were themselves vacuous on the first pass and were
  caught by running it rather than reading it: the copy check OR'd in a
  condition that was always true, and the pagination check passed while
  reporting `"Page 1 of 143" -> "Page 1 of 143"`. Both now assert the thing
  their name claims.

### Removed
- **Four dependencies that existed only as vulnerability surface** — none of
  them imported anywhere in the repo. `axios` and `supabase` (the CLI) were in
  **`dependencies`**, so they shipped to the serverless function; `sharp` and
  `serve` were dev-only. `sharp` carried one of the two high-severity
  advisories. `backup.yml` is unaffected: it installs the Supabase CLI through
  `supabase/setup-cli@v1`, not from npm.

- **`terser` moved to `devDependencies`**, where a build-time minifier belongs.
  It is still required — `vite.config.js` sets `minify: 'terser'`.

### Security
- **`npm audit`: 8 advisories (3 high) → 4 (0 high).** Removing `sharp` took two
  high-severity entries with it; `npm audit fix` cleared `js-yaml` and bumped
  `body-parser` to 1.20.8. The four left are `express`/`qs` and
  `vitest`/`@vitest/mocker`, and neither is reachable in-range: express 4.22.2 is
  the last of its line and pins a vulnerable `qs`, so the fix is Express 5, and
  the other is Vitest 5. Both are majors, both are left deliberately, and
  Dependabot will keep offering them as separate PRs until there is appetite for
  a migration.

### Changed
- **Two things worth writing down, found while re-measuring the catalogue.**

  PostgREST caps a plain `select` at 1000 rows. Counting distinct `engine`
  values off an unpaged select returned 160 instead of the true 275 — a wrong
  number that looks entirely plausible and would have been believed. Page with
  `.range()` for anything that scans the catalogue, or use
  `{ count: 'exact', head: true }` when a count is all that is wanted.

  And uptime now has two independent watchers — `health.yml` every eight hours,
  plus an external cron-job.org monitor that alerts by email — but **backups
  have only one.** GitHub disables scheduled workflows on a public repo after 60
  days with no repository activity, so a long quiet stretch would stop
  `backup.yml` silently while the site stays up and looks perfectly healthy.
  Any commit resets the clock; if the repo has been quiet for six weeks, open
  the Actions tab.

  Current counts: 2,847 games (2,841 published), 564 launch options (475
  published), 19,121 game-option links, 275 distinct engine values.

## [1.5.2] - 2026-09-08

### Fixed
- **The copy control was unreachable by keyboard on touch-capable machines.**
  The keydown handler on `.option-command` was gated on
  `!TableState.touchDevice`, and `touchDevice` is `'ontouchstart' in window` —
  true of every touchscreen laptop, Surface and keyboard-attached tablet, not
  just phones. On any of those the control still took focus (`tabIndex = 0`)
  and still announced itself as a button (`role="button"`), and then Enter and
  Space did nothing at all.

  That is a WCAG 2.1.1 failure on the one action the site exists to offer, and
  the guard had no job to do: a keydown is a keyboard event whether or not the
  screen also accepts touch, and it cannot collide with the click handler. The
  rule now lives in `isCopyActivationKey`, which takes only the key, so a
  device-capability check cannot be folded back into it without failing a test.

- **Table cells claimed to be `gridcell`.** `gridcell` belongs to `role="grid"`,
  an interactive widget with cell-level focus management; a table's cells are
  `cell`. The explicit roles themselves stay — they are not redundant here,
  because the mobile card layout sets every table element to `display: block`,
  which drops the implicit table semantics and would otherwise leave a phone
  reading six unrelated blocks per game.

- **`/catalog-grain.js` shipped with no security headers.** The `vercel.json`
  header rule excludes the server-rendered routes via a negative lookahead, and
  the `catalog` alternative had no terminator — so it also matched the real
  static file `catalog-grain.js`, which therefore arrived with no CSP, no
  `nosniff`, no HSTS. Now `catalog(?:$|/)`, which still excludes `/catalog` and
  `/catalog/` and no longer swallows anything that merely starts with the word.

- **Console stripping was configured but inert.** `vite.config.js` carried
  `esbuild: { drop: ['console', 'debugger'] }`, which is an esbuild option,
  while `build.minify` is `'terser'`. A `NODE_ENV=production` build still
  shipped twelve `console.log` calls — verified by grepping the bundle, not
  inferred. The intent is kept as `build.terserOptions.compress.pure_funcs`,
  which the configured minifier actually reads. `console.error` and
  `console.warn` are deliberately left in: they are real error paths, and a bug
  report should be able to quote them.

### Removed
- **`src/client/js/ui/filters.js` — 644 lines that nothing imported.** A
  complete second filter implementation sitting beside the live one in
  `main.js`. It was absent from the bundle, so it cost nothing at runtime; what
  it cost was a coin flip over which file to edit next time filtering changes.

- **`SlopSearch.calculateSearchDelay()` and the config it read.** The
  progressive-debounce path lost its caller when the table stopped refetching
  on every keystroke, but `searchDelay`, `maxSearchDelay`, `minCharsForSearch`
  and `enableProgressiveDebounce` were still declared in `SlopSearch`, still
  passed in from `main.js`, and still describing behaviour that no longer
  existed. The function also scheduled an unbounded `setTimeout` per call as a
  side effect. Gone with `keystrokeCount` and `lastKeystrokeTime`, which fed
  nothing else.

- **The `configure()` call in `main.js`.** With the dead keys gone it restated
  `SlopSearch`'s own defaults key for key — and a call that repeats a default
  silently outranks it the next time the default is tuned. `configure()` stays
  on the class for a caller that genuinely wants to differ.

- **Eleven unguarded `console.log` calls** from `api.js`, `search.js` and
  `stateActions.js`, including emoji debug output on every cache hit and API
  response. The three left in `StateManager.js` are guarded by `_isProduction`
  or reachable only through the opt-in `window.__SLOPS_STATE_DEBUG` tool, and
  are the intended developer affordance.

### Changed
- **`robots.txt` turns away four backlink crawlers.** SemrushBot, AhrefsBot,
  MJ12bot and DotBot now get `Disallow: /`. The file previously said `Allow: /`
  to everyone, which is the right default for search engines and the wrong one
  for SEO tooling that crawls the catalogue and sends nothing back.

  The cost is not hypothetical. Vercel's firewall logged 146 SemrushBot requests
  in a single day (2026-09-07). Every `/game/` URL is a serverless invocation
  plus a game query and a related-games query, the sitemap lists roughly 2,800
  of them, and the page cache is an hour *per URL*, so a one-pass crawl gets no
  benefit from it at all.

  The wildcard group is untouched, so Googlebot, Bingbot and everything else see
  no change. All four of these publish that they honour robots.txt, which makes
  this the cheap layer; anything that ignores the file is a firewall rule rather
  than a changelog entry.

## [1.5.1] - 2026-09-07 — The Bedrock

### Changed
- **`/catalog` is now called The Bedrock.** The old name, "The catalog, in
  layers", was written as a page title and then reused as a link label, where it
  sat in the footer beside "How Vanilla Slops works" and read like a book title
  dropped into a list of destinations. The comma was doing literary work in a
  slot that wants a name.

  The rename is applied to every surface that names the page — the h1, the
  `<title>`, the header nav, the footer link, the breadcrumb and the JSON-LD
  breadcrumb — because a page carrying one name in the header and another in the
  footer reads as two destinations. The URL is unchanged, so no link breaks.

  The name is also now earned by the page rather than asserted over it. Tiers
  render widest-reach at the top down to single-game options at the floor, so
  the paragraph below the bed names that floor: "That bottom layer is the
  bedrock." It ties the heading to the one thing on the page it describes, and
  it makes no numeric claim that can go stale as the catalogue grows.

  The `<title>` carries the explanation the name deliberately drops —
  "The Bedrock: Every Launch Option We Publish" — so the page is still legible
  in a search result.

- **"How Vanilla Slops Works"** is title-cased in the footer link and the
  `/how-it-works` h1. Both had a lowercase "works" while that page's `<title>`
  already capitalised it. The header nav's "How it works" is a different string
  and is deliberately left in sentence case.

- **`/catalog`'s title separator is an em dash**, matching `/how-it-works` and
  every game page. It was the one page using a pipe. Em dashes remain barred
  from the page copy itself; this is metadata, and the site has a convention.

## [1.5.0] - 2026-08-23 — The catalog, in layers

### Added
- **A page for the shape of the data: `/catalog`.** Every published launch
  option, sorted by how many games it reaches and settled into layers. A few
  reach thousands; most reach exactly one. The layer's depth is how many options
  live in it and the type size is the grain, so coarse material rests on fine —
  which is what this distribution physically is.

  **It counts options, never links.** Link totals balloon whenever a documented
  engine flag is broadcast to newly identified games, so they mostly report how
  many engines have been recognised rather than how much documentation arrived.
  The vocabulary is the honest unit, and it is also the one that keeps the page
  legible as the catalogue grows: new documentation thickens a layer, and an
  option that earns wider coverage moves up through them. A design that measured
  reach instead would lose resolution exactly as coverage improved — the top
  bands are already converging, because six of the widest eight are "every Unity
  game" and grow together by definition.

  Every command is a link to that filtered search, so the page is a way in
  rather than a poster.

- **`/catalog-grain.js`** — the grains drift away from the pointer and settle
  back, as sediment does. Strictly progressive enhancement: the bed is complete,
  readable and navigable from the server-rendered markup, and the effect is
  skipped entirely for reduced-motion readers and for devices with no fine
  pointer, where pretending there is a hover is worse than stillness.

  The physics are two time constants rather than one — a 55 ms yield and a
  300 ms settle — because sediment recovers more slowly than it moves, and it is
  overdamped, so there is no bounce. They are times rather than per-frame
  fractions: an earlier draft decayed a percentage each frame and settled twice
  as fast on a 120 Hz display as on a 60 Hz one.

### Changed
- **The footer is one function instead of two hand-maintained copies.** They had
  already drifted — one read "Community-verified", the other "Community-sourced",
  and only one carried the How-it-works link. Adding a third copy for this page
  would have made the drift a habit. The tagline settles on **"sourced"**, which
  is the claim the project can defend: the `verified` column is retired, and what
  every published option carries is provenance rather than a verdict.
- The header and footer of every server-rendered page, and the home page footer,
  now link to `/catalog`; each page suppresses its own link.

### Notes
- Reach discounts links belonging to the six games hidden as duplicates, which
  the obvious query would credit twice. It is a 0.2% correction and it is still
  worth making on a page whose entire subject is the shape of the catalogue.
- Risk level was tried as a second colour on the bed and cut. The page makes one
  argument, about reach, and an unlabelled hue carrying an unrelated dimension is
  undecodable without a legend the page should not need.
- Links in the bed are marked by a tint rather than an underline. At 29px an
  underline cuts through the descenders of a monospace command and reads as
  damage; the grain taking the accent colour and a soft accent background works
  at every size in the bed. Colour alone is a weak affordance in running text,
  but every item here is a link, and keyboard focus still gets a real outline.
- New tests cover the tier boundaries and the route wiring — the latter asserts
  that `vercel.json` and `vite.config.js` agree, which CLAUDE.md flags as a place
  where "dev silently diverges from prod".

## [1.4.2] - 2026-08-23 — Clearing the decks

### Fixed
- **Every page load, filter change and sort change waited on a request nobody
  read.** `refreshFilterStatistics()` fetched `/api/games/statistics` and
  dispatched the result into `state.gameStats`. The only reader of that slice
  was `getGameStats`, whose last consumer went away when the empty state stopped
  depending on it in 1.4.1 — so the result was discarded on arrival.

  It was also `await`ed, and everything after it in the load waited: the success
  feedback, the scroll restoration, and the `finally` that re-enables the filter
  and sort controls. Measured against production, that request takes **350-950
  ms**, so every interaction paid it and the controls stayed disabled for the
  whole of it, for nothing. The call, its function, the state slice, both
  reducers and the two dead selectors are gone.

  `/api/games/statistics` itself is unchanged and still served — it is a
  documented public endpoint, and it is what a stats page would read.

### Removed
- `populateSelectOptions`' `defaultText` parameter. Three callers passed 'All
  Developers', 'All Engines' and 'All Years'; the function never read any of
  them, because `index.html` already carries the matching `<option value="">` on
  each select. The markup owns those strings.
- An unused destructured binding in `verify-database.js`.

### Notes
- **Lint is now at zero warnings**, down from four, for the first time.
- The client bundle drops from 75.98 kB to 72.78 kB.

## [1.4.1] - 2026-08-23 — The empty page that blamed the database

### Fixed
- **An empty filtered result claimed the database was empty, and offered no way
  out.** Filtering down to nothing rendered "No games in database — the game
  database appears to be empty" directly beneath the user's own filter chips,
  above a "Refresh page" button that re-issued the identical filtered request
  and returned to the identical screen. Changing the sort re-ran it and landed
  in the same place. The only escape was editing the URL.

  `determineEmptyStateType` led with `if (stats.total === 0) return
  'database-empty'`, reading `stats.total` as the size of the catalogue. It is
  not, and it never could be, for two independent reasons:

  1. **It is filter-scoped.** `refreshFilterStatistics` sends the active filters
     to `/api/games/statistics`, so `total` is the count for *the current query*.
     `total === 0` therefore means "this query matched nothing" — which is the
     exact condition that causes the empty state to render in the first place.
     The check could never distinguish an empty catalogue from an empty filter.
  2. **It is refreshed after the render, not before.** The stats request is
     awaited further down the same load, so every render reads the *previous*
     query's total.

  Together those made the bug look intermittent. The first render that fell into
  emptiness still held the previous query's non-zero total and showed the
  correct filter-aware state; every re-render after that — a sort change, a page
  change — saw `0` and flipped to the catalogue-empty message.

  The decision is now made from the filters alone, which are the only input here
  that is both known and current. A search shows the search state; filters show
  the filter state, which lists what is active and offers a working "Clear all
  filters"; neither shows the catalogue state. Pinned by tests, which is what
  was missing.

- **The existing test passed `stats` as `{ total: 2402 }`** — a value the real
  call site cannot produce when the empty state is rendering, because reaching
  that branch means the query returned nothing. It proved the function worked
  for input it never receives. A second case was named "reports an empty
  database regardless of filters", which is the defect written down as intended
  behaviour. Both are corrected, and the argument that allowed the divergence is
  gone from the signature.

- `optionSearch` counted as a filter when choosing the empty state but was
  missing from the list of active filters that state renders, so a result
  emptied by it alone showed an "Active filters:" panel naming none of them.

### Changed
- The catalogue-empty state now leads with the likelier explanation — a request
  that failed rather than an empty database — and offers "Try again" plus a link
  back to the full list. Its button moved from an inline `onclick` to the
  delegated action handler the other states already use.

### Removed
- Two unreachable empty-state renderers. `no-options-found` was returned by
  nothing, and `default` rendered "Search through 0 games" from stats that are
  zero whenever that code path is live. Their removal takes the never-read
  `TableState.currentStats` write and the `stats` argument with them.

## [1.4.0] - 2026-08-22 — A typeahead that answers a typo

### Added
- **"Did you mean…?" — a fuzzy fallback for searches that match nothing.** The
  typeahead has always answered with `ilike` matches, which is the right
  default: an `ilike` hit is a substring the user actually typed, so it is never
  a guess. What it could not do is answer a typo, and an empty dropdown gives a
  person no way to tell "you misspelled it" from "we don't have it".

  The tier runs **only when the literal search returns nothing at all**. That
  ordering is the whole design — running approximate matching alongside the
  exact pass is how these features become annoying, because guesses crowd out
  the literal result someone was typing toward. As a fallback it can only ever
  appear in place of an empty list, and it is labelled as a question rather than
  presented as a match.

  Matching is one Postgres function, `fuzzy_game_titles`, recorded in
  `docs/schema-snapshot.sql`, with arms that were each chosen against a measured
  failure of the others:
  1. **`word_similarity`** — scores the best-matching word run inside the
     target, so a typo in one word of a long title still scores: `skyrimm`
     reaches `The Elder Scrolls V: Skyrim`, where the mistake is in one word of
     five. Plain `similarity()` drowns it in the words the user never typed.
  2. **`levenshtein`** — a transposition destroys two trigrams at once, so
     `portla` vs `portal` scores about 0.33 on trigrams and is invisible to arm
     1. As an edit distance it is 2, and it is caught.

  It deliberately does not chase acronyms: `csgo` and `gta` return nothing, and
  should, because an acronym is not a misspelling and resolving one needs an
  alias table with a curation cost attached.

- **Punctuation no longer hides a game from the search box.** `F.E.A.R.` was
  unreachable by typing `fear`, and the fuzzy tier could not save it: `ilike
  '%fear%'` finds four other games, so the fallback stayed quiet by design while
  the game people actually wanted stayed invisible. Same for `stalker`,
  `halflife`, `teamfortress`, `garrys`.

  The tempting fix — "treat a high enough fuzzy score as a match" — does not
  hold up. That score measures how much of the *title* a match covers, not how
  certain it is: `fear` scores 0.99 in `F.E.A.R.`, 0.85 in `Cold Fear` and 0.77
  in `Layers of Fear`, and all three are equally certain substring matches. A
  cutoff would discard long titles, not guesses.

  What is true instead, measured over every published title across 19 queries
  with zero violations (2,847 titles on 2026-08-22, re-measured against 2,841 on
  2026-08-23 after six rows left the catalogue — the property is structural, not
  a fact about a particular row count): matching the punctuation-stripped title returns
  a strict **superset** of `ilike`. So the title arm was replaced rather than
  supplemented. It is anchored to the start of the title, because matching
  anywhere lets a query span a word boundary that punctuation used to protect —
  unanchored, `art` starts returning `War Thunder`. Anchored, it keeps all 22
  real gains across the sample and adds **zero** junk on `art`, `the` and `alk`.

  Developer and publisher keep plain `ilike`: the measured value is all in
  titles, and restricting it means one new index rather than three on a table
  `slop-scraper` writes to on every run.

### Changed
- **The typeahead is now edge-cached.** It was the only endpoint hit on a
  per-keystroke basis and the only one with no `s-maxage` at all, so every
  letter typed anywhere woke the serverless function. Query strings are part of
  the cache key, so this caches per search term — which sounds like it would
  never hit and is the opposite: people converge hard on the same prefixes, and
  a term is requested once per letter by the person typing it before anyone else
  arrives.

### Fixed
- **Typing a `+` or a `[` silently emptied the suggestions dropdown.** Match
  highlighting built a regular expression out of the raw query, so `c++`
  compiled to `/(c++)/` and threw "Nothing to repeat". Because the render runs
  inside the fetch's `try`, the throw was caught and turned into "hide the
  dropdown" — so the failure looked like "no results" and was visible only in a
  console. The quieter half of the same bug: `.` and `*` compiled fine and
  matched the wrong characters, so `s.t.a.l.k.e.r.` highlighted letters nobody
  had typed.
- **The same game or studio could appear twice in the dropdown.** Suggestions
  were keyed on the raw string, so spellings differing only by case, punctuation
  or invisible padding were two entries that looked like one. Live examples:
  `NetEase Games ` with a trailing space, ` 505 Games` with a leading one,
  `FireFly Studios` against `Firefly Studios`. Measured against the published
  catalogue: 1 title pair, 17 developer groups and 12 publisher groups. Keying
  is now on a normalised fold, and the value sent is trimmed, so which stored
  spelling happened to come back first no longer decides what is shown.
- **A value matching as both a developer and a publisher listed twice**, once
  under each heading. Picking any non-option suggestion does the same thing —
  set the search box and run a text search — so two rows that run an identical
  search were one row with two headings above it. The surviving heading is now
  resolved by rank (title, then developer, then publisher) rather than by which
  database row arrived first.
- **Five published option descriptions broke the tooltip they were rendered
  into.** Option chips put the description in a `title=` attribute using the
  element-content escaper, which by its own docstring leaves quotes alone, so a
  description containing `"` closed the attribute early. Attribute positions now
  use the attribute escaper that already existed beside it.
- A stray `console.log` fired on every suggestion selection.

### Removed
- `advancedSearch` accepted `fuzzy` and `exactMatch` parameters that were
  destructured and never referenced — no caller passed either, no request
  carried either, and the server has never had a parameter by either name. Two
  switches that do nothing are worse than no feature, because anyone reasoning
  about how search works would have found them and believed them. Fuzzy matching
  now exists and is deliberately not a switch.
- The false "all commented out" promise at the top of `docs/sql-snippets.sql`.
  Section 8 has carried five live `UPDATE`/`DELETE` statements the whole time,
  which is a trap in a file whose entire premise is pasting into a SQL editor.
  The header now says which sections are live.

### Notes
- **`docs/schema-snapshot.sql` must be regenerated after the section 11
  migration is applied.** The snapshot is captured from the live database rather
  than maintained by hand, so it cannot drift — but only if it is retaken after
  a change to an extension, function or grant.
- **Neither migration is required for this release to be safe to deploy.** Until
  they are applied PostgREST answers `PGRST202`, and each caller has a defined
  answer for that: the fuzzy tier reads it as "no close matches", and the
  primary pass drops to the exact PostgREST query it replaced. Verified against
  the live database with the functions absent — the fallback's output is
  identical to the previous release's, name for name and in the same order.

## [1.3.4] - 2026-08-22 — Correcting the record on 1.3.3

### Fixed
- **The restore hazard described in 1.3.3 does not exist, and that entry is
  wrong.** The rehearsal it asked for was finally run — the 2026-08-22 artifact
  was decrypted and inspected — and it restores. Two independent reasons, both
  checked rather than reasoned about:
  1. the Supabase CLI's `--data-only` output **already begins with `SET
     session_replication_role = replica;`**, so row triggers are disabled for
     the whole data load before anything the workflow does; and
  2. the data is emitted as **one multi-row `INSERT` per table, not `COPY`**.
     Foreign keys are AFTER ROW triggers, which Postgres queues to *statement*
     end, so a row referencing a row listed later in the same `INSERT` loads
     fine. Verified on a temp table with a self-referencing foreign key: one
     multi-row INSERT with the child before the parent succeeds; only two
     *separate* INSERTs in that order fail (`23503`). The dump never produces
     that shape.

  pg_dump's circular-FK warning fires on detecting the structure, not on
  establishing that a particular dump would break. 1.3.3 read a generic warning
  as a proven failure and asserted, in the changelog and in `docs/backups.md`,
  that the project's only backup was unrestorable. It was not. The physical-
  ordering detail in that entry (`app_id 100` stored before `80`) is accurate
  but irrelevant, because it only matters in a form this dump does not use.
- **The `session_replication_role` wrapper added in 1.3.3 stays**, with an
  honest reason. It is not what makes the artifact restorable. What it buys is
  its closing line: the CLI sets the role and never resets it, which would
  otherwise leave every statement run *after* a restore, in the same psql
  session, executing with triggers disabled. It also keeps the file correct if
  the CLI's output format ever changes to one of the shapes that would break.
- `docs/backups.md` and the comments in `.github/workflows/backup.yml` are
  rewritten to match, and the drop/re-add "recovery" procedure invented for
  pre-1.3.3 artifacts is removed — there is nothing to recover from.

### Added
- **A record that the rehearsal happened.** The artifact decrypts and carries
  2,853 games, 529 launch options and 19,051 links — an exact match for the live
  row counts at dump time — plus both views, both triggers, twelve indexes and
  the GRANTs. The backup is real. The claim about it was not.

## [1.3.3] - 2026-08-22 — A backup that restores, and one slug instead of two

### Fixed
- **The weekly backup produced a file that could not be restored.** The workflow
  had been shipping an encrypted dump and reporting success, which is precisely
  the failure a backup is supposed to rule out. `pg_dump` warned on every run —
  *"there are circular foreign-key constraints on this table: games"* — and it
  was right. `games.duplicate_of` is a foreign key pointing back at
  `games.app_id`, and it is not deferrable. The artifact is a schema dump that
  recreates that constraint followed by a `--data-only` dump, which is a `COPY`
  in physical row order, so a row whose `duplicate_of` points at a row stored
  later in the table fails on insert and aborts the entire restore. Measured
  against the live database: `app_id 100` references `80` and is stored before
  it, so a restore died on the first of the six duplicate rows. The other five
  survived on the luck of physical ordering, which any `UPDATE` or `VACUUM FULL`
  can change — this was never "five of six are fine", it was "the file is
  unrestorable and today it happens to fail here". The data section is now
  wrapped in `SET session_replication_role = replica; … DEFAULT;`, which is what
  pg_dump's own `--disable-triggers` hint does, so `psql -f restore.sql` works
  with no flags to remember on a bad day. It also stops `trg_sync_options_count`
  firing once per junction row during the load, so `total_options_count` restores
  to the values that were dumped rather than being recomputed 19,051 times.
  `docs/backups.md` gained the drop/re-add procedure that recovers an artifact
  made before this change.

### Changed
- **One slug implementation instead of two.** `slugify` existed twice — once in
  `src/server/utils/` and once hand-transcribed into `src/client/js/ui/table.js`
  — because the server 301-redirects to the canonical slug and the client must
  build links that already match it or every click pays a redirect hop. Only the
  server copy was under test, and nothing anywhere checked that the two agreed:
  the same one-rule-two-places failure the slop-scraper handoff kept reporting
  from the write side. They were compared across a 16-case corpus before merging
  and were still identical, so this changes no behaviour — the built bundle hash
  is unchanged at `index-BI9fqFvH.js`. The single implementation now lives in
  `src/shared/`, a new directory for code both sides must agree on byte for byte,
  imported across Vite's `root` in both dev and build.
- **The slug is now pinned against invisible padding.** Steam titles arrive with
  trailing spaces, doubled internal spaces, and characters of no visual width —
  the zero-width space, and the HANGUL filler guide authors use to fake table
  alignment. `app_id 2085000` lost a trailing space upstream, which would move a
  slug derived from the title. It does not here, and there are now tests saying
  so, along with a test pinning the limit of that guarantee: an invisible
  character wedged *mid-word* does change the slug, and would need fixing at the
  write path rather than being absorbed.
- **Environment files culled to one.** `.env.dev`, `.env.prod` and `.env.staging`
  each held a live `service_role` key and were read by nothing — every loader
  resolves the project root's `.env` explicitly and there is no NODE_ENV-based
  file selection anywhere. `.env.staging` set `NODE_ENV=staging`, which the
  config schema rejects outright, proving it had never been loaded.
  `.env.example` is now the single committed reference and documents all three
  deployment contexts: the local `.env`, the Vercel dashboard, and the GitHub
  repository secrets that only `backup.yml` reads.

### Removed
- `.env.dev`, `.env.prod`, `.env.staging` — dead files carrying three surplus
  copies of the most powerful credential in the project.
- `SUPABASE_ANON_KEY` and `GAME_FETCH_LIMIT` from `.env`. Neither is read
  anywhere: no `process.env` reference on the server, and the client has no
  `import.meta.env` usage at all.

## [1.3.2] - 2026-08-21 — The page stopped moving, and the search box came out of hiding

### Changed
- **The entrance stopped sliding sideways.** Loading the catalogue read as a
  flash followed by a lurch to the right, and the cause was four animations
  running at once on two different axes: `<body>` translated up 16px, the filter
  panel slid 32px right, and every table row slid 32px right on a stagger. The
  row rule matched `.games-table tbody tr`, which covers the skeleton rows *and*
  the real rows that replace them — so each row travelled its 32px as a
  skeleton, was swapped out, and travelled the same 32px again once the data
  arrived. That second pass was the lurch. Entrances are opacity-only now, the
  stagger belongs to the skeleton alone, and real rows arrive at rest. Measured
  peak horizontal movement during load went from 32px to zero.
- **An elevation ladder, applied consistently in both themes.** Surfaces were
  assigned ad hoc, and it showed most on the search box: it took
  `--color-surface-subtle`, the *lowest* step available, which put the primary
  input of the site below the secondary controls beside it. In dark mode it
  measured 0.008 luminance against a 0.005 page — effectively invisible — while
  the filter selects next to it sat at 0.018. Surfaces now run ground → subtle →
  surface → raised → input, and the new `--color-surface-input` is the top step
  in both themes, because a raised control means lighter on a dark ground and
  whiter on a light one. The search box is the brightest element on the page in
  both.
- **Light mode is no longer uniformly bright.** The table, the results header
  and the filter selects all rendered at luminance 1.000 — pure white across the
  largest areas of the viewport, which is what made the theme tiring rather than
  clean. Those panels now sit at 0.97 and 0.95 with the ground a step below
  them. Nothing lost contrast: primary text still measures 15.6:1 in light and
  12.7:1 in dark, well clear of what AA asks.
- **The filter selects were given a design.** They were a flat fill, a hairline
  border and a generic grey chevron — the arrangement was fine, the surface was
  a placeholder. They now carry a soft vertical gradient, a quieter resting
  border, and a chevron that takes the accent on hover, so the affordance is
  what brightens rather than the whole control. Grid position, sizing and
  centred labels are unchanged.
- **Launch-option cards on mobile got denser.** A game with four options was
  comfortable and a game with twenty-four was work. Card padding, margins and
  the details toggle were all trimmed, and the description is clamped to two
  lines while collapsed — the toggle already existed to reveal the rest. A
  24-option game went from 4,469px of stack to 3,926px, 12% shorter. The copy
  target is untouched at its full 44px, because that is the one thing on the
  card people are actually aiming at.
- **The game title and the Steam mark now share a scale.** At 14.4px against a
  14px glyph the mark out-measured the title's cap height, so the eye read the
  logo as the primary object and the title as a caption beside it. The title
  moved up to a 15px ceiling and the mark is now sized in `em`, so it tracks the
  title permanently instead of being set independently in pixels.
- **The sort control stopped borrowing a filter's proportions.** It inherited a
  40px height from `.filter-select` while holding 12px text, and held a 9rem
  minimum width for a label as short as "Featured" — a small centred word
  marooned in a tall wide box. It is sized to its content now.
- **Clearer wording under the browse row.** "Showing the flags that actually
  narrow a search. For anything else, type it into the search box above." became
  "Pick a flag to filter by, or search above for one that isn't listed."

### Removed
- **Two pieces of dead CSS.** `slideInLeftNoScroll` was byte-identical to
  `slideInLeft` — the name promised a variant that avoided nudging the scroll
  width, but the declarations were the same. And the `.results-container` /
  `.slops-results` rules matched no element in the markup, so the
  `slideInRight` they carried had never run.

### Fixed
- **A launch-option chip could be selected but not deselected.** Clicking a chip
  applied the filter and clicking it again did nothing, so backing out of a
  mis-click meant scrolling to the filter tag and dismissing it there — a second
  target for a mistake that should have cost one click. Chips are toggles now,
  carry `aria-pressed`, and show a filled state while applied. Dismissing the
  tag un-lights the chip, since the two are one piece of state.
- **The dark-mode chevron on every filter select never rendered.** Its data URI
  read `stroke='%9ca3af'` — a malformed percent-escape for `#9ca3af` — so the
  SVG failed to parse and dark mode drew no chevron at all. Part of why the
  selects looked unfinished there was that they were missing their only
  affordance.
- **Select styling could not be changed from the stylesheet.** `filters.js`
  appended a `<style>` block to `<head>` at runtime that re-declared the select
  chevron and padding. Landing after the stylesheet at equal specificity, it won
  every conflict, so edits to `components.css` silently had no effect. The block
  is gone and the one rule worth keeping moved into CSS.
- **A dark-mode background shorthand tiled the chevron.** Once the selects moved
  to a two-layer background, an inherited `background:` shorthand reset
  `background-repeat`, `size` and `position` along with the image, repeating the
  chevron across the whole control. Those declarations are `background-color`
  now, which was all they ever needed to set.

- **Searching for a game with a comma in its title answered 500.** "Warhammer
  40,000" matches twelve games in the catalogue and returned none of them: the
  search term was interpolated straight into a PostgREST or-filter, where a
  comma separates conditions, so the query arrived with a bare `000%` where a
  column-operator-value was expected. The sanitising rule that
  `getSearchSuggestions` already applied now lives in one place and every query
  path that builds an or-filter uses it. Ordinary searches are unaffected —
  verified byte-for-byte against the previous build across the whole API.
- **Related games could differ between one page load and the next.** The list
  was ordered by option count with nothing to break ties, so games holding
  equal counts came back in whatever order the database planner happened to
  choose, and the cut to eight entries then fell somewhere arbitrary. Two
  servers reading the same data rendered different lists for the same game.
  Ties are settled on `app_id` now, the way the featured ordering already did.

### Security
- **Escaped the structured data on game pages.** The JSON-LD block was written
  with `JSON.stringify`, which escapes quotes but not `<` or `/` — so a game
  title containing a closing script tag could have ended the block early and
  put markup into the page. The catalogue's titles come from slop-scraper
  reading Steam, which makes them data this project publishes but does not
  author, and encoding them on the way out is this repo's job. Search engines
  read exactly the same document as before; only the HTML tokeniser sees a
  difference.
- **Provenance links are checked for their scheme, not just escaped.** Escaping
  keeps a URL inside its attribute but does nothing about `javascript:`, which
  is valid attribute syntax. `source_url` must now be an absolute http(s) URL;
  anything else renders as plain text, which is the same honest fallback a
  missing URL already had. Every one of 188 links sampled from production is
  unaffected.
- **Removed a CORS rule that trusted the wrong hosts.** A bootstrap branch
  allowed any origin whose name merely *contained* `.railway.app`, which
  `foo.railway.app.evil.com` satisfies. It was unreachable in practice — it
  required `CORS_ORIGIN` to be unset, and it has been set since launch — and
  the site runs on Vercel regardless. A refused origin is now a 403 rather than
  a 500, so ordinary crawler traffic stops being reported as an outage.

## [1.3.1] - 2026-08-21 — Things you couldn't find, and numbers you couldn't trust

### Added
- **Browse by launch option.** Filtering the catalogue by a specific flag has
  worked for some time, and the only way to reach it was to focus the search box
  and type nothing — under a placeholder reading "Search games…", which
  announces the opposite. It gets its own row beneath the filters now. The list
  is deliberately not the top 24 by popularity: that ordering opens with
  `gamemoderun %command%` (on 85% of the catalogue) and `mangohud %command%`
  (84%), which filter out almost nothing, while `-novid` at 3.8% is what someone
  playing a Source game actually came for. Options are bounded to the band that
  narrows a search and still returns something worth looking at — 430 distinct
  commands become 71 candidates and 24 chips.
- **A Steam mark on each row, big enough to see.** The link out to the store was
  a `↗` at 2.20:1 contrast in an 8.5x15px box: not subtle, invisible, and failing
  WCAG on both counts. It now carries the Steam logo at 5.16:1 in a 24x24 target
  (41x41 on touch), with a focus ring. The point of the change is comprehension
  rather than loudness — a mark that says "goes to Steam" lets someone who wants
  the store leave at a glance, and everyone else ignore it without first working
  out what it was.

### Changed
- **Mobile option cards rest at command plus description.** Every option was
  rendered at full detail whether or not anyone asked, so one card was 520px and
  24 of them made a 10,082px list — 11.9 phone screens to read one game. Of that
  520px the command itself, the only thing anyone is there to copy, was 52px.
  The effect, example, categories and provenance now sit behind one tap. The
  same content, deferred: 229px a card, 6.3 screens. The per-card gradient bar
  went with it, which is what turned the expansion into a wall of blue.
- **The controller emoji is gone from the desktop title column**, and the mobile
  label gutter dropped from 42% to 35% — it was reserving 151px of a 360px card
  to render the word "PUBLISHER:". Both were paying for the wider Steam link;
  the net result is that titles wrap *less* than they did before, 4 of 20 on a
  desktop row against 6 before.

### Fixed
- **A game could promise more launch options than it would show.**
  `total_options_count` is maintained by a trigger counting junction rows;
  `public_launch_options` filters options; the difference is 55 links across 39
  games. Team Fortress 2 advertised 28 and rendered 23. The column is correct
  for what it measures and still drives sorting and filtering — the badge now
  reads a count derived from the rows the page can actually serve. (slop-scraper
  rev 14 §1f.)
- **Searching for a launch option containing `%` found nothing.** The option
  filter stripped `% , ( )` from the query before running it, guarding against an
  injection this call site cannot have: the value reaches PostgREST through
  supabase-js's `.ilike()`, which quotes it, and hostile input simply fails to
  match. What the stripping did do was break real commands. slop-scraper rev 15
  renamed the two highest-reach rows to `gamemoderun %command%` and
  `mangohud %command%` — the forms that actually work when pasted into Steam —
  and searching for either returned zero games instead of ~2,100. It had already
  been eating the comma out of `WINEDLLOVERRIDES=xaudio2_7=n,b` for as long as
  that row has existed.
- **The version was read from somewhere that is empty in production.** `/health`
  reported the app version from `process.env.npm_package_version`, which npm only
  sets for processes npm itself starts. Vercel invokes the function directly, so
  the variable was never set and the endpoint fell back to its hardcoded
  `"1.0.0"` — wrong from the first release onward, and wrong quietly, since the
  fallback looks like a plausible version rather than a failure. It now reads
  `package.json`, which is the one place a version is written. `/api/status`
  reports it too, and Sentry tags every event with it as the release, so an error
  can be traced to a version instead of only a timestamp. A test asserts the
  exported constant equals `package.json` and fails if the `1.0.0` fallback ever
  returns.

### Changed
- **`.env.example` drops `SUPABASE_ANON_KEY`.** Nothing reads it. The browser
  never talks to Supabase directly — every read goes through the Express API on
  the service_role key — and the last thing that referenced the anon key, the
  workflow's direct PostgREST ping, is gone. Listing it invited someone to set a
  variable that does nothing.

## [1.3.0] - 2026-08-17 — Every game page was a dead end

### Added
- **Game pages link to related games.** Every game page was a leaf: the sitemap
  told search engines it existed, but nothing on the site linked to it and it
  linked to no other game in turn. A reader who finished one page had to go back
  to the index and search again, and a crawler had no path from one game to the
  next. Each page now ends with up to eight related games, drawn from two signals
  in priority order. Engine leads, because engine is the thing that predicts
  whether an option transfers at all — a Source 2 flag means something on another
  Source 2 game and nothing on a Unity title, and the engine families stay
  strictly separate, so GoldSrc never mixes with Source Engine or Source 2.
  Developer is the softer fallback for the rest of the slots. Only games that
  actually carry an option are eligible, since a link to an empty page wastes a
  click and hands a crawler a dead end. Each link shows the option count and the
  reason it is there, so it says where it leads rather than asking for a blind
  click. Where neither signal finds anything the section simply doesn't render —
  the same rule the rest of the catalogue follows, which is to leave a blank
  rather than fill it with something that sounds right.
- **A health check that runs every four hours and emails when it fails.** The
  twice-weekly Supabase keepalive became a single `Health` workflow doing both
  jobs with one request: it keeps the free-tier database from being paused for
  inactivity, and it fails loudly if the live site stops serving data. A failed
  scheduled run emails the maintainer, so uptime alerting costs nothing and adds
  no third-party service. One request covers both jobs because the check is
  end to end — it appends a cache-busting parameter on purpose, since
  `/api/games` sets `s-maxage` and a plain request could be answered by the edge
  and stay green with the function or the database dead. Past the edge, the
  listing query is not cached in process, so a response containing game data
  proves the database answered. It retries three times before failing, so a
  transient blip doesn't send mail.

  The workflow briefly carried a second step that pinged PostgREST directly,
  and that step is gone. It had failed on every scheduled run since 2025,
  because the `SUPABASE_URL` and `SUPABASE_ANON_KEY` secrets it needed were
  never set on the repository — the failure was inherited from the old keepalive
  and only became visible once the schedule got frequent enough to notice.
  Setting the secrets would have bought a weaker check that duplicated the
  end-to-end one. Nothing in the workflow needs a secret now, which is the
  reason it stays working.

### Changed
- **The license is no longer MIT.** MIT granted anyone the right to clone this
  site, rebrand it and sell it — the opposite of what a live product with its own
  domain and its own database wants. The source stays public to read, which was
  never the problem; it now carries an all-rights-reserved notice that grants no
  right to use, copy, modify, deploy or redistribute it. Two limits are stated
  explicitly in the notice: third-party dependencies keep their own licenses, and
  the launch-option data is drawn from community sources and is not this
  project's to claim. Commits published before this change keep their MIT grant
  permanently — a license already given cannot be withdrawn, only ended going
  forward.
- **`package.json` declares the new terms.** `license` reads
  `SEE LICENSE IN LICENSE`, the npm convention for terms that aren't a
  recognised open-source identifier, and `private: true` prevents an accidental
  `npm publish`.
- **The README stops inviting contributions.** The Contributing section became
  "Reporting a Bug", which states plainly that the codebase is closed and pull
  requests are not accepted while keeping the two things outside readers can
  usefully send — bug reports and missing launch options — as direct
  issue-template links. Quick Start became "Local Development" and no longer
  opens with `git clone`, because that instruction described a permission the
  license no longer grants.
- **How It Works, trimmed where it kept talking after making its point.** The
  sources section carried three trailing paragraphs of unrelated facts; the two
  that belong together — one command shared across many games, and updates
  running on demand — are now one. The blank-field section stated a single
  principle twice and proved it with two named games, which spent a reader's
  attention on something they had already accepted; it is one paragraph, and the
  principle now covers both cases it applies to.
- **The closing section says what it is.** "Why this exists" described only its
  first paragraph while the second listed operating commitments, so it is now
  "Where it came from, and what it stands for". The opening paragraph spent three
  sentences setting a scene before reaching its point and now takes one, and
  names what was actually missing from the alternatives: not a list, a list that
  cites its sources.
- **The closer drops a promise nobody asked for.** "This is a small project and
  it will stay one" read as hedging against the project's own growth. It now
  states the goal rather than a ceiling — the fastest way to an option you can
  trust — using *option* rather than *flag*, which is what Steam's own field
  calls it and what the page already says four times as often.
- **A sign-off only this site would write.** "Happy hunting" could have closed
  any page on the internet. "The rest is up to you" closes *this* one — the
  subtitle opens by promising to say where the line is drawn, and this is that
  sentence finishing.

### Removed
- **`CONTRIBUTING.md` and the feature-request template.** The contributing guide
  opened by telling readers to fork the repository, which now contradicts the
  license outright. Beyond the mismatch, accepting outside pull requests without
  a contributor agreement would leave each contributor holding copyright over
  their own contribution, splitting ownership of a codebase that needs to stay
  wholly the maintainer's. The bug-report and launch-option issue templates are
  kept — neither is a copyrightable contribution, and both are useful.
- **Vote counts from the API documentation.** The response examples and the field
  table advertised `upvotes` and `downvotes`, and a note credited "community
  votes" as a trust signal. Voting has never been wired up and every stored count
  is zero, so the documentation was describing a feature that does not exist. The
  read path in the server and table stays as it is — it renders nothing while the
  counts are zero and will work unchanged if voting is ever activated.

### Fixed
- **The quiet grey failed WCAG AA everywhere it was used.**
  `--color-text-tertiary` carries the breadcrumb, the footer, pagination, option
  dates and provenance, the How It Works figures — 23 distinct places per theme.
  Measured against the backgrounds it actually lands on, it was 3.18:1 in light
  and 3.20:1 in dark, against the 4.5:1 WCAG AA asks for text this size. It is
  now `#646e7d` in light and `#828c98` in dark: the same hue and saturation,
  about ten percent of lightness in each direction, which clears 4.5:1 on the
  worst background in both themes while still reading as the quiet grey. Every
  one of the 46 usages now passes.
- **The copy affordance stopped borrowing a light-surface colour.** `.copy-indicator`
  was the one place that token was used against a dark background — it sits
  inside the command block, which is dark in both themes — so darkening the token
  for light backgrounds would have dragged it from 4.95:1 down to 3.49:1. It now
  uses `gray-400` directly, which is 7.03:1 on that panel and the same in both
  themes, and fixes the 3.74:1 it was already failing at in dark.
- **The launch-option count was the least readable thing on its own button.**
  The count badge used `brand-300` on a 12%-alpha wash of the same blue, over an
  accent-gradient button. Measured, that is 1.19:1 in dark and 1.44:1 in light,
  against the 4.5:1 WCAG asks for text this size — light blue on light blue, which
  read as muddy rather than as a number. It is now a solid white chip with a
  `brand-700` numeral, 5.93:1 in both themes, and the count reads as clearly as
  the word next to it. Only the badge changed; `--color-accent-subtle` is used in
  a dozen other places and was left alone.
- **`/health` was unreachable in production.** The route is registered on the
  server and documented in the README, but `vercel.json` had no rewrite for it,
  so the catch-all sent it to `index.html` and it answered every request with the
  client shell and a 200. Anything monitoring it would have reported the service
  healthy while the backend was down. It now routes to the function.
- **How It Works no longer calls the crawler open source.** Both repositories
  publish their source to be read rather than licensing it for reuse, which is
  source-available, not open source. The claim appeared twice, and one of the two
  sat inside the paragraph making the site's transparency commitments — the worst
  possible place to overstate one. What is actually true is the stronger claim
  anyway: the crawler is published for anyone to read.

## [1.2.16] - 2026-08-15 — The copy button told the truth about the wrong flag

### Fixed

- **A launch option could offer the opposite of what it said.** 1.2.14 taught the
  copy control that some options are stored in a form that does nothing when
  pasted: Steam replaces `%command%` with the game's executable, so `gamemode`
  has to be given as `gamemoderun %command%`. The rule was to prefer the usage
  example whenever that example wraps `%command%`.

  That was sufficient for the two wrapper tools it was written against. It stopped
  being sufficient the moment Proton environment variables were documented,
  because the dictionary carries one example per variable *name* while the
  catalogue carries a row per variable *value*. `PROTON_NO_ESYNC=0` is documented
  as `PROTON_NO_ESYNC=1 %command%` — so the row for **disabling** esync displayed
  and copied the flag that **enables** it. Six rows were affected, and three
  values of the same variable all rendered as the same string, which made them
  read as duplicates of each other.

  The example is now used only when it starts with the option's own command —
  when it is the same option spelled runnably, rather than a different one that
  happens to share a prefix of its name. Checked against every published row that
  wraps `%command%`: nine substitutions, all correct; seven correctly declined.

  The same narrowness already protected the illustrative examples — `-w 640` is
  documented as `-w 1920 -h 1080` and must never be copied in its place. This was
  that failure arriving through a different door, and the test suite now covers
  both doors.

### Notes

- **Catalogue figures are measured, never written down.** Every count the site
  shows — the How It Works figures, the results count, the empty-state
  statistics — is an exact count against `public_games` / `public_launch_options`
  at request time. When a published total disagrees with a document, the site is
  the one telling the truth: hidden rows re-enter the view on their own as the
  scraper re-confirms their provenance, so the number moves without anyone
  changing it.

## [1.2.15] - 2026-08-15 — The cold start

### Where three seconds actually went

The catalogue took up to three seconds to appear, on every device and every
connection, and searching took just under three seconds *every single time* —
warm, cold, ethernet, 4G. That consistency was the clue: a problem that ignores
the network is not a network problem.

It was one line. `fetchGames` ended by computing the filter facets and attaching
them to its response. Facets fan out into seven queries, and one of them counted
launch-option popularity by paging the entire 16,466-row junction table in
seventeen sequential round trips — to produce a list of eight. Every request for
a page of games paid for that.

Nothing ever read the result. The only two references were the server attaching
the field and the client copying it into an object nobody consulted. So the most
expensive thing the listing did was assemble a value with no reader.

Search was worse than the rest because the facets cache is skipped whenever a
search term is present, on the reasoning that facets should reflect the search.
That made the cache useless exactly when someone was waiting.

And the cache barely helped anyway. It lives in module scope, and every cold
serverless invocation gets a fresh module scope — so on a site with modest
traffic it was empty far more often than it was warm. The 3-second load was not
an occasional unlucky request. It was the normal one.

| | before | after |
|---|---|---|
| Catalogue, cold start | 3.00s | **1.04s** |
| **Search** | **2.71s** | **0.25s** |
| Filter dropdowns, cold start | 2.60s | 0.56s |
| Response size | 11.0KB | **7.1KB** |

### Changed

- **The listing no longer computes facets.** Filter dropdowns come from
  `/api/games/facets`, which is what the site was already calling on load. This
  is the fix behind almost all of the numbers above, and it is a deletion.
- **Popular options are counted in one query instead of seventeen.** The
  database can return each option's link count alongside the option, which
  turns a full scan of the junction table into a single request over 421 rows —
  2,820ms to 166ms. The eight results are identical; that was checked against
  the old implementation before the old one was removed. They are now sorted
  with a tie-break, because several flags sit on exactly the same number of
  games and the list was quietly reordering itself every time the cache warmed.
- **Catalogue responses are cacheable at the edge.** An in-process cache cannot
  survive a cold start, so it was doing the least good precisely when it was
  needed most. The CDN has no such problem: one visitor absorbs the cost and
  everyone else gets an edge hit, and `stale-while-revalidate` means no one ever
  waits for a refresh. Browsers still revalidate, so your own filter changes are
  never answered from a stale copy.
- **The table and the filter dropdowns now load at the same time.** They were
  sequential, so the games table could not appear until two requests had
  completed one after the other — on a cold function, two waits instead of one.

### Fixed

- **Expanding a game's launch options no longer feels like a stall.** The
  suspicion was that games with many options were slow to load. They are not:
  thirty-three options cost 23ms more than one, because the cost is per-request,
  not per-option. There was nothing to make faster — the delay was a round trip
  during which nothing on screen acknowledged the click, followed by an entire
  section appearing at once.

  Three changes, none of which touch the query. Options are **prefetched when
  the pointer reaches the button** (or a finger lands on it, or it takes keyboard
  focus), so by the time the click resolves the data is usually already in hand.
  The row **opens immediately** holding a placeholder, so the click has a visible
  result before the data arrives. And the content **settles in** rather than
  snapping into place.

  The placeholder's fade-in is delayed slightly, which means a prefetched
  expansion replaces it before it is ever seen — no flash of loading state on the
  fast path, and no dead air on the slow one. That delay lives in CSS rather than
  in a timer, so there is no race that can leave a spinner stranded.

### Removed

- **A dead duplicate router** (`src/server/routes.js`). Nothing imported it, and
  its own imports pointed at a directory that does not exist, so it would have
  thrown if anything ever had.

## [1.2.14] - 2026-08-15 — Reading the published catalogue

### A partial switch looks exactly like a finished one

The database grew a rule this round that the pipeline had only been following by
hand: a row that cannot answer *what confirmed this is real?* does not ship. That
rule lives in two views — `public_launch_options`, which hides 97 of 518 option
rows, and `public_games`, which hides 6 of 2,452 games that Steam publishes twice
under different App IDs.

The site was reading one of them, in one place. `getCatalogStats` counted through
`public_launch_options` while every query that actually served data still read
the tables underneath. So the headline figures described the published catalogue
and the catalogue itself didn't — the difference applied at the only spot where
it was invisible. Nothing errored, no page looked broken, and the numbers agreed
with themselves. That is what made it worth going after: there was no symptom to
notice.

This release finishes the switch. Every read the site serves now goes through a
view, and the published totals are **2,446 games and 421 launch options**.

### Fixed

- **Duplicate games no longer appear twice in the catalogue.** Steam publishes
  Counter-Strike: Condition Zero as both app 80 and app 100, and Black Ops II as
  both 202970 and 202990 — same title, same options, two rows. The listing showed
  each of them twice. Searching "Condition Zero" now returns one game.
- **A URL for the hidden App ID still works.** `/game/100` redirects to the
  canonical game rather than disappearing, which is the same "one URL per game"
  rule the slug redirect already applied. All six duplicate IDs resolve.
- **Filter chips can no longer offer a value that returns nothing.** The category
  and risk facets were built from the whole options table, so a value carried
  only by unpublished rows could appear in the dropdown and then match no games.
  The same was true of the release-year and option-count facets.
- **Game pages no longer show options with no provenance.** Joining through the
  junction table can't reach an *unlinked* row, but it can still reach an
  unsourced one — the view is what keeps a page from listing an option the
  catalogue can't say where it found.
- **The sitemap no longer publishes duplicate URLs.** It was generated from the
  games table, so both App IDs of the same game were submitted for indexing.
- **The copy button was handing out a string that does nothing.** `gamemode` and
  `mangohud` are stored as bare tool names, and Steam substitutes `%command%`
  with the game's executable — so a wrapper tool has to wrap it
  (`gamemoderun %command%`). Pasted as stored, neither did anything, across
  roughly 4,000 game-option links. The button now offers the working form.

  The rule is deliberately narrow: it triggers only when a usage example wraps
  `%command%`, never on a list of tool names, so a wrapper documented later needs
  no code change — and, more importantly, an option whose example is merely
  *illustrative* is left alone. `-w 640` documents `-w 1920 -h 1080`; copying
  that would have handed over a different resolution than the one clicked.

### Changed

- **`npm run db:verify` now checks both views**, and reports a zero count as a
  failure rather than a pass — a missing GRANT surfaces as an empty result, not
  as an error, which is precisely the case worth catching.
- **Vocabulary note:** `source = 'manual_curation'` no longer exists; those rows
  became PCGamingWiki, Steam Community and a new `Universal` value. Nothing in
  the UI was keyed on it, so no filter broke — the source label renderer handles
  it generically.
- Corrected four code comments that the data has outgrown — `usage_example` and
  `effect` described as unpopulated (46 rows, covering 90% of game-option pairs),
  freshness signals as null across the catalogue (390 of 421), `source_url` as
  "~50 rows" (411 of 421), and the metadata badges as reading columns not yet in
  the query.

## [1.2.13] - 2026-08-14 — Clearing filters actually clears them

### The bug that only happened sometimes

Filter yourself into a corner — an engine, then a year, then a category — until
the catalog runs out of matches and offers to clear everything for you. Click
the offer. Some of the time you land back on the front page. Some of the time
the chips vanish, the filters really are gone, and the page underneath doesn't
move: you are still looking at "no games match your filters", now with nothing
to clear.

It looked like a network problem, and in a sense it was — but the network only
decided which way a race fell. The button cleared the search box and then fired
a change event at each of the six filter dropdowns in turn, which produced seven
filter-change notifications inside a single synchronous burst. The loader
guarded against overlapping requests by dropping any that arrived while one was
in flight, so the first notification took the lock and the other six were
discarded. The one that survived had been assembled before a single dropdown was
touched. It went out still carrying every filter the user was trying to escape,
came back empty, and redrew the same dead end.

The six discarded calls had already updated the app's state, which is why the
chips cleared correctly and the results didn't. Whether it looked broken came
down to cache temperature: with a warm cache the first request could finish in
the gap between two event handlers, releasing the lock in time for a later one
to get through with the real query. Cold cache or a slow connection, and the
screen simply stopped responding to the button.

### Fixed

- **"Clear all filters" now goes through one path and sends one request.** The
  search component already owned the query, the filters and the sort order, and
  already knew how to reset all three and announce it once — the active-filter
  "Clear all" chip used that path and never had the bug. The empty-state button
  now uses it too, instead of reaching in and poking each control by hand.
- **A filter change made while a request is in flight is no longer thrown
  away.** The loader queues the newest one and runs it when the current request
  settles, and because the query is built from state at send time, a burst of
  changes collapses into a single request for the final state. Dropping was the
  underlying mistake: the discarded call had already changed the app's state, so
  discarding it left the screen describing a query nobody had asked for.
- **An unfiltered empty result no longer blames your filters.** The empty state
  decided whether filters were active by testing every key on the filter object,
  and sort and order always carry a value — so "your filters are too
  restrictive" was the verdict even with nothing filtered, above an active-filter
  list reading "No specific filters". Only real filters count now.
- **The first filter change no longer knocks the front page off Featured.** The
  search component's sort defaulted to Title A–Z while the app's state defaulted
  to Featured, and every filter notification carries a sort — so on a fresh
  visit, touching any filter silently swapped the curated ordering introduced in
  1.2.12 for an alphabetical one. The default now lives in one place that all
  three of the state, the URL and the search component read from.
- **Empty-state buttons no longer stack duplicate click handlers.** The handlers
  are delegated off the document and already survived redraws, but they were
  being rebound on every render, so each visit to an empty state added another
  copy that re-ran the same click.

### Changed

- **Filters, search, sort and page now live in the URL.** Only sort changes ever
  reached the address bar, so a reload restored whatever stale query happened to
  still be sitting in it — including, after all of the above, the filters you had
  just cleared. A filtered view is now something you can reload, bookmark or send
  to somebody.

  The URL is written at the moment a request goes out rather than from each
  control, which means it always describes the results on screen: changes that
  get coalesced away leave no trace, and a failed request leaves the address bar
  alone. Filter, search, sort and page changes are treated as navigation and get
  a history entry, so Back steps through them one at a time instead of dropping
  you off the site; startup, retries and reconnects replace the entry rather than
  adding one. Defaults stay out of the query string, so an unfiltered catalog is
  a bare URL again — which is what clearing every filter should leave you
  looking at.

- **How It Works subtitle, second pass.** "What we don't claim about it yet"
  described a hole; "where we draw the line" describes a decision, which is the
  truer frame for a project whose nulls are deliberate. Also dropped "on it"
  from "what every field on it means" — the pronoun reached back two clauses to
  "the data" and read like nothing anyone says aloud — and softened "every" to
  "each", since the glossary walks the fields rather than promising to exhaust
  them.

## [1.2.12] - 2026-08-13 — A curated front page

### A change in approach: the catalog now has an editorial layer

Every ordering in this project has so far been derived straight from the data —
option counts, release dates, titles. That is the right default for a catalog
whose whole pitch is that it doesn't overclaim, and it stays the rule
everywhere a number is reported. But the homepage is not a query result. It is
the first ten seconds of the project, and ranking it by `total_options_count`
optimised for *where we hold the most data* rather than *what a visitor
recognises*. Those two goals agree almost everywhere and diverge at precisely
the position where it costs the most: the top of page one.

The concrete symptom was Counter-Strike. The 2000 original carries 29 options
and Counter-Strike 2 carries 24, so a catalog of Steam launch options opened
with a game superseded a decade ago in its second row, five rows above its own
successor. Nothing about that was a data error — 1.6 genuinely has more
documented flags — which is exactly why no amount of better data would have
fixed it. It needed a judgement call.

So this release introduces a deliberately small editorial layer, bounded by
three rules that keep it from leaking into anything the project asserts:

1. **It decides reading order, and nothing else.** No game is hidden, no count
   is inflated, no row's claims change. Counter-Strike 1.6 still appears with
   its honest 29 options — at #18 instead of #2.
2. **The honest ordering stays one click away and keeps its name.** "Most
   options" remains in the sort dropdown and still returns the pure
   `total_options_count` order. Curation became a *new* sort value rather than
   a silent reshuffle of the existing one, so no control in the UI misreports
   what it does.
3. **The visitor's intent always wins.** Any active search or filter takes
   precedence over the lineup; featured games that don't match simply drop out.

The lineup is also short on purpose — sixteen entries against a twenty-row
page — so the tail of page one is still ranked by evidence and the catalog
visibly stops being hand-built before the first scroll ends.

**The rule for what earns a slot** matters more than today's list, and lives in
`src/server/config/featuredGames.js`: recognisable on sight, current rather
than merely famous, real data behind it. The subtle one is *current*: age alone
is not disqualifying — Team Fortress 2 is from 2007 and belongs there because
it is still the live product — but where the catalog holds a successor, the
successor is featured. That is the distinction between TF2 and CS 1.6, and it
is written down so future edits don't have to rediscover it.

### Added
- **A curated "Featured" ordering, now the catalog's default view.** Sixteen
  flagship games lead, then the list falls through to option count. Implemented
  as a real sort value (`sort=featured`) with its own pagination path, since the
  result set is two differently-ordered blocks and the seam between them has to
  stay coherent across pages — `app_id` breaks option-count ties so rows can't
  repeat or vanish between page requests.
- Test coverage for the lineup's invariants and the new sort default.

### Changed
- **"Most options" is now an explicit choice rather than the silent default.**
  Unchanged in behaviour; it simply no longer doubles as the landing order.
- **The whole active-filter tag is now the remove button**, not the ~24px `×`
  inside it. The mobile styles already gave the full tag a press-down state, so
  the smaller hit target was contradicting the affordance it advertised; the tag
  now carries a 44px touch target and the `×` is decoration, hidden from
  assistive tech. Removal is also one delegated listener that survives
  re-renders rather than a fresh set of handlers per tag.
- Reworded the How It Works subtitle: "and, just as importantly, what we don't
  claim about it yet" became a short closing sentence.

### Fixed
- Filter values containing a quote (`Bloody "Nine" Games`) could close an HTML
  attribute early in the active-filter markup — `escapeHtml()` serialises a text
  node and leaves quotes intact, which is correct for element content but not
  for attribute positions. Attribute values now escape through `escapeAttr()`.

## [1.2.11] - 2026-08-13 — Published figures, and a How It Works copy pass

### Changed
- **Catalog figures now count `public_launch_options` instead of the raw table.**
  The figures line advertised 518 launch options; the view the project is willing
  to stand behind holds 421. The 97-row gap is rows that are unlinked or lack
  provenance, and 88 of the 97 are unreachable from any game page — so the larger
  number claimed a catalog bigger than the one you can actually search, on the
  page that promises the opposite. `getCatalogStats` now reads the view for both
  the count and the `lastUpdated` timestamp, so the two cannot drift apart. The
  rest of the service (suggestions, facets, game pages) still reads the raw
  table; migrating those is a separate pass with its own product decisions.
- **How It Works copy pass.** Em dashes removed from the body copy entirely (ten
  of them). The "how options are categorized and risk-rated" section is cut by
  about a third and no longer leans on a rhetorical triple to make its point —
  determinism is stated plainly instead. "When a field is blank on purpose" loses
  two sentences that restated the payoff.
- **Footer lines are separated rather than stacked.** Three paragraphs at
  `margin: 0` and `line-height: 1.625` read as one block of running text. Line
  height is tightened and the breathing room moved between the lines, where it
  does the work.

### Added
- **A launch-option safety notice** in the shared "how to apply" block, so it
  appears on every game page as well as How It Works: a flag can break rendering,
  reset local settings, or trip anti-cheat, and anything above Safe deserves a
  deliberate try. Carries a caution-toned rule rather than an alert box.
- **A closing "Why this exists" section** on How It Works, covering the scattered
  state of launch-option documentation and what the project commits to. Every
  privacy claim in it was checked against the code first: no analytics of any
  kind, no cookies or session middleware, and theme preference as the only
  client-side storage. It stops short of claiming nothing is ever collected,
  because Sentry receives server-side error reports.

### Fixed
- **The Universal source example named two options that are no longer Universal.**
  1.2.10's migration 004 promoted `-novid` to PCGamingWiki and `-windowed` to
  Steam Community, leaving `-high` as the only Universal flag of the three the
  page cited — the copy went stale the moment the migration ran. Examples are now
  `-high`, `-fullscreen` and `-console`, all verified against the view. The same
  sentence claimed most Universal options have no link to follow; 7 of 9 do, so
  that claim is gone.
- **Server-rendered routes fell through to the SPA home page in local dev.** The
  Vite dev server proxied only `/api`, so `/how-it-works`, `/game/:appid` and
  `/sitemap.xml` never reached Express and its SPA fallback answered with
  `index.html`. Production was unaffected. `/assets` is proxied too, because
  those pages link the hashed bundle from `dist/index.html`, which Vite does not
  serve from source — the cause of their arriving unstyled in dev.

## [1.2.10] - 2026-08-12 — How It Works rebuilt, and the end of manual_curation

### Changed
- **The `manual_curation` source is retired.** It was a frozen batch of 42 rows
  from the first data load — the generic cross-game flags (`-novid`,
  `-windowed`, `-high`, `-dx11`) typed in by hand before the scraper pipeline
  existed. No scraper has ever emitted it. Every other value in the column names
  a *place*; this one named a *process*, which is why it read as a placeholder,
  and it reached further than its row count suggests: those options are attached
  to 500 games, about 11% of all game↔option links. It had also started
  contradicting itself, since later scrapes backfilled real source URLs onto
  rows still labelled "Manual curation". Migration 004 promotes the rows a live
  scrape has since confirmed to **PCGamingWiki** or **Steam Community**, and
  renames the remainder to **Universal** — the value the scraper already emits
  for this class of flag, describing what the option *is* rather than how it got
  here. How It Works explains the new name.
- **How It Works is reorganized into three movements** — where the data comes
  from, what you're looking at, and what we claim and don't — with chapter
  markers between them. The field glossary and the Steam how-to were buried at
  the bottom of a flat run of eight sections; they now sit in the middle, where
  someone looking up what a badge means will actually find them. Update cadence
  folds into the sourcing section and the two "honesty about gaps" sections are
  merged, taking eight headings down to six.
- **The page reads at a sane line length.** Body text ran ~95 characters per
  line, well past the 60–75 that reads comfortably. The prose column is now
  capped at 66 characters and the reclaimed width holds a sticky table of
  contents, so the page's length is navigable instead of endless. Paragraphs
  stay narrow while the glossary, claims cards, and how-to box use the full
  width — they're scanned, not read line by line.
- **The three "verified" claims are now cards** rather than bullets, and the
  source list is a numbered pipeline with a connector rail, since it genuinely
  is a priority order.

### Added
- **Catalog figures on How It Works** — games catalogued, launch options, and
  when the newest option landed. The last of those makes the "runs on demand, in
  batches" claim checkable rather than a promise. Backed by its own hour-long
  cache, deliberately separate from the facets cache that sits on the catalog's
  hot path, so it costs about 24 database reads a day whatever the traffic. The
  line is omitted entirely if the counts aren't available.

### Fixed
- **Missing static assets no longer return HTML.** The SPA catch-all served
  `index.html` for any unmatched path, including `/assets/*.css`, so a browser
  holding cached HTML after a deploy changed the bundle hash would request a
  stylesheet, receive HTML, and silently render the page unstyled. Paths with a
  file extension now 404.
- **How It Works is no longer cached for an hour in development**, where that
  guaranteed a stale bundle hash after every rebuild. Production caching is
  unchanged.

### Removed
- **Hover tint and rotating diamond on How It Works sections.** Hover feedback
  on a block of text promises interactivity that isn't there — the same mistake
  as the old `cursor: help` on option sources.
- **The staggered page-load animation**, which delayed content on a page whose
  only job is being read, and whose delays covered five of eight sections so the
  rest arrived out of rhythm.

## [1.2.9] - 2026-08-10 — Engine accuracy & honest suggestions

### Changed
- **Engine filter is now an exact match.** Filtering by an engine returns only
  that exact family — picking "Source Engine" no longer sweeps in "Source 2",
  and families like GoldSrc, id Tech, and Gamebryo each stand on their own
  instead of bleeding into one another via substring matches.
- **Game pages show the exact engine version when we have it.** A game whose
  engine we've pinned down (e.g. "id Tech 3") now displays that, falling back to
  the broader family ("id Tech") otherwise. Unknown engines are simply omitted.
- **Search suggestions no longer offer launch options that no game uses.** An
  option linked to zero games would return an empty result if picked, so those
  57 orphans are filtered out of suggestions. The filter is dynamic — the moment
  a game is added with one of those options, it becomes searchable again on its
  own, with no manual list to maintain.

### Docs
- **How It Works audit.** Added a section on why a description — or an entire
  game's option list — can be deliberately blank rather than broken, corrected
  the risk-rating explanation to match the deterministic rule set (no "human
  sign-off" step that doesn't exist), and documented the Engine field.

## [1.2.8] - 2026-08-10 — Launch-option card polish

### Changed
- **Launch-option cards now have a clear internal hierarchy.** The description
  reads as the primary answer, and the curated Effect/Example docs are grouped
  into their own inset panel — so cards with a lot of content no longer collapse
  into one undifferentiated block of gray text.
- **Experimental risk badge is now a striking violet** instead of gray. Gray
  read as "mundane / safe"; the violet marks Experimental as its own category,
  distinct from Caution's amber, without being an alarming red.
- **"Unknown" is omitted from the Engine filter** dropdown — it's the absence of
  data, not a useful choice to filter by (consistent with how "Uncategorized"
  is handled for categories).

### Fixed
- **Long commands no longer wrap onto a second line.** Commands now always fit a
  single row: the text scales down just enough to fit its container (one
  mechanism, no per-breakpoint tweaking), on both the main table and the
  server-rendered game pages. The full command is always preserved for copying.

## [1.2.7] - 2026-08-09 — Cosmetic contrast & shape fixes

### Fixed
- **Pagination contrast in dark mode.** The active page button and "Go" button
  showed muted-gray text on the bright accent (a specificity collision let the
  generic dark `.pagination-btn` color win). They now use high-contrast dark
  text on the accent.
- **Theme toggle shape on mobile.** The global 48px touch-target `min-height`
  was stretching the 40px-wide toggle into a vertical oval; its width is now
  pinned to match, so it stays a clean circle (and a comfortable touch target).

## [1.2.6] - 2026-08-09 — Popular landing, faster startup, header fix

### Changed
- The homepage now leads with the games that have the **most launch options**
  (Counter-Strike, Dota, GTA…) instead of an alphabetical list, so the first
  games you see are recognizable and useful rather than obscure A–Z entries.

### Fixed
- Removed a redundant startup pass that fired the initial games request (and the
  facets request) **twice** on page load.
- The game / SEO page header no longer wraps the theme toggle onto its own line
  on narrow screens — the logo and toggle share the top row, with the "Search
  all games" and "How it works" links on the row below.

## [1.2.5] - 2026-08-09 — Search by launch option

### Added
- **Search by launch option.** Type a flag you know (`-novid`) or a concept you
  don't (`skip`, `fps`, `vsync`) into the search bar to find the games that use
  it — suggestions match on the command *and* its description. Focusing the
  empty box shows a "Popular launch options" browse list so you can discover and
  pick one without knowing the flag. Selecting it filters to the matching games
  with a removable chip and highlights the option in each game's expansion.

### Changed
- **Calmer search.** Typing now updates the live suggestions only; the results
  table updates on an explicit action (Enter, picking a suggestion, clearing the
  box, or clicking away) instead of refetching on every keystroke. The skeleton
  loader shows only on the first load rather than flashing on every update.
- Option cards no longer show placeholder descriptions ("Launch option from
  PCGamingWiki") — they show the source link instead.

### Internal
- Added a commit-message guard hook to prevent stray co-author attribution;
  synced the slop-scraper follow-through doc to the latest snapshot.

## [1.2.4] - 2026-08-09 — Balanced filter grid

### Changed
- The desktop filter toolbar now lays out as a balanced **3 × 2** grid instead
  of an orphaned 4 + 2. Collapses to 2 columns on tablet and 1–2 on mobile as
  before.

### Fixed
- Local dev/preview over http no longer renders unstyled. Helmet's default
  `upgrade-insecure-requests` was forcing asset requests to https on
  `localhost`, blocking all CSS/JS; it's now disabled in the development CSP
  branch only (the production https CSP is unchanged).

## [1.2.3] - 2026-08-09 — Header polish

### Fixed
- The "How It Works" page header no longer wraps the theme toggle onto a second
  line — the redundant self-link to the current page is now omitted there (the
  link still appears in the header on every other page).

## [1.2.2] - 2026-08-09 — Round 1: filter payoff, usage docs & contribution path

### Added
- **Filter payoff:** when a Category/Risk filter is active, the matching options
  float to the top of a game's expansion with a "Matches filter" marker, and the
  results line reads e.g. "2,271 games with a Safe option".
- **Sort control** in the results header (most options, newest added,
  newest/oldest release, title A–Z / Z–A) plus a "Clear all" filter reset.
- **"Suggest an option"** contribution path — a prefilled GitHub issue from the
  per-game empty state and the How It Works page (no write API needed).
- Per-option **Effect / Example** rows, rendered whenever that data is present.
- **In-expansion filter** for games with 8+ launch options.
- Filter-aware empty state that lists the active filters.

### Changed
- Warmer, less formal How It Works copy.
- Performance/SEO: `theme-color` on all pages, Steam-CDN preconnect on game
  pages, async image decoding.

### Fixed
- The search suggestions dropdown could render behind the filters row; it now
  always sits in front.
- Active-filter chip labels are capitalized ("Risk: Safe"); the results count is
  now an ARIA live region for screen readers.

## [1.2.1] - 2026-08-09 — Round 1: honest provenance, freshness, filters & How It Works

### Added
- Server-rendered **/how-it-works** methodology page — sourcing, update cadence,
  how options are tagged/validated, a field glossary, and "how to apply on Steam".
- **Category / Risk filters**: filter by the launch options' own attributes, not
  just how many a game has.
- Real **source links** on options that have a source URL (e.g. ProtonDB).
- **"Added {date}"** on every option, plus a conditional **"Last checked {date}"**
  freshness chip that appears once an option has been re-verified.
- "How It Works" link in the site header.

### Fixed
- The misleading source "?" affordance (looked interactive but did nothing) is
  gone; raw source labels are now humanized (e.g. "Manual curation").

## [1.2.0] - 2026-07-26 — Facelift & mobile polish

### Changed
- **Cosmetic facelift.** New cool-primary / warm-secondary palette — crisp cobalt +
  vivid emerald in light, ice-blue + luminous cream-gold in dark. A soft cool light
  ground (no more blinding white) and clearly-stepped dark surfaces (no more flat
  blue sheet). Every pairing verified to WCAG AA.
- **Compact, data-first header.** The tall hero is replaced by a slim toolbar (logo,
  inline search, theme toggle); the games table is now visible above the fold.
- Theme toggle redesigned — circular, theme-adaptive, sun/moon icons — and moved into
  the header instead of floating as a fixed button.
- Game-page header shows the game title alone with a small "Launch Options" chip; the
  redundant "— Steam Launch Options" suffix is gone (keyword preserved in the `<title>`
  tag for SEO).
- Footer simplified to three centered lines with a GitHub icon link.
- Verified badges and the "Slops" wordmark now use the warm cream accent.

### Added
- Sentry error tracking (server-side, 5xx only, gated on `SENTRY_DSN`; flushes before
  the Vercel serverless function freezes so reports aren't dropped).

### Fixed
- Filter toolbar: removed the stale glassy hero box, fixed the mobile grid (a
  specificity bug had it stuck at 4 columns on phones), and made the selects
  token-based so they're visible in light theme.
- Smoother mobile launch options: removed swipe-to-close (it fought scrolling and
  caused accidental closes) and the double-tap blocker (it swallowed quick taps);
  double-tap-zoom is now prevented via `touch-action: manipulation`.
- Long filter-chip values no longer hide the × remove button (ellipsis truncation).
- Hide Options button restyled from a plain gray slab into a proper pill.
- Mobile long/multi-word launch options no longer collide with the copy hint.

### Removed
- Dead hero CSS orphaned by the facelift and 3 unused keyframes (net ~600 lines
  lighter across the overhaul).

## [1.1.0] - 2026-07-19 — Discoverability & simplification

### Added
- **Discoverability**: server-rendered per-game landing pages at `/game/:appid/:slug`
  with unique `<title>`/meta/canonical, Open Graph (each game's Steam header art),
  and VideoGame + BreadcrumbList JSON-LD — real crawlable content, no client JS
- Dynamic `sitemap.xml` (homepage + every game with options) and `robots.txt`
- Internal linking: homepage game titles now link to their `/game/...` page, giving
  crawlers a link path from the homepage (the ↗ remains the Steam store link)
- Release-date column sorting re-enabled now that dates are stored as ISO
- Dark mode + theme toggle on game pages (CSP-safe external script, set before
  first paint so there's no flash of light arriving from a dark homepage)
- `docs/sql-snippets.sql` — curated Supabase query reference (health, data-quality, insight)
- `docs/scraper-data-quality-handoff.md` — extractor-fix spec for the slop-scraper repo

### Changed
- **Removed the "Show All Games" toggle.** With 95.7% of the catalog having options
  (and the scraper only saving games that do), it duplicated the existing "Launch
  Options" filter. All games are now shown; those without options display
  "No known options yet" instead of being hidden — so searching a game we *do*
  have no longer dead-ends on an empty screen. Net −740 lines across 14 files.
- Facet counts now cover every game, matching the default view

### Fixed
- **Game statistics were badly wrong** (`+735` instead of `+71`): rows were counted in
  JavaScript, but Supabase caps returned rows at 1000 while `count` stays exact.
  Replaced with count-only queries; the same latent bug in facet counts is fixed
  by paging.
- Long filter-chip values (e.g. "Paradox Development Studio") overflowed and hid the
  × remove button, making filters impossible to clear — the value now truncates
  with an ellipsis and the × can never shrink or be clipped
- Mobile: filter chips, the Show All box, and the game-page header layout
- Empty-string release dates normalised to `NULL` so blanks sort last

### Removed
- Retired `performance` / `graphics` option values (they silently behaved as
  "has options"); unknown values now degrade to no filter rather than erroring
- Empty `vendor` build chunk (`@supabase/supabase-js` is server-only)

## [1.0.1] - 2026-07-19 — Post-launch hardening

### Fixed
- **Data quality**: removed 46 junk ProtonDB rows (`WINEPREFIX=` setup instructions,
  truncated fragments, trailing-punctuation, prose-words) and cleaned ~30 polluted
  descriptions (raw wiki markup from PCGamingWiki, garbled ProtonDB report fragments)
- Mobile: long / multi-word launch options no longer collide with the "Tap to copy" hint
- README Features/Architecture corrected to match reality (dropped the removed Category
  filter, the "categorized by purpose" claim, and the "Zod throughout the stack"
  overclaim); added a Visit-the-Site link and Vercel hosting note
- `.env` `DOMAIN_URL` had `NODE_ENV=production` mashed onto it (malformed value)

### Changed
- Scraper rescan: coverage grew to ~1,430 games with options; release dates now stored
  as ISO `YYYY-MM-DD` (unblocks clean chronological date sorting)

## [1.0.0] - 2026-07-12 — Public launch

First production release. Live at **launchoptions.dev**.

### Added
- Deployed to Vercel (Express as a serverless function via `api/index.js` + `vercel.json`)
- Custom domain `launchoptions.dev` (Porkbun DNS, `www` → apex 301 redirect)
- SEO meta tags pointed at production domain (canonical, Open Graph, Twitter Card, JSON-LD)
- Supabase keepalive via cron-job.org (weekly REST ping); GitHub Actions workflow kept as a manual backup
- "5+ options" and "1–4 options" launch-option count filters
- Regression tests for filter-clear behavior

### Fixed
- Clearing a filter token now actually clears it — removed filters send an explicit empty value (previously left filters stuck and caused "No games found" loops)
- "No Launch Options" filter returning 400 (contradictory validation rule + options/hasOptions precedence)
- Year filter returning 500 (raw SQL `extract()` replaced with `ilike` substring match)
- Facet dropdown counts now match the default options-first view
- Show All toggle: inverted help text, blank count badge, and now hidden when it would do nothing
- Release-year list no longer truncated to 10 newest years
- Mobile logo flashing full-size on load (explicit `width`/`height`)
- Doubled "Tap to copy" hint and duplicated source/verified/vote icons
- Dark-mode hero title now legible (ice-blue accent instead of near-invisible dark blue)

### Changed
- Compacted launch-option cards (less padding, smaller command text, tighter grid)
- Scraper rescan raised coverage from 208 → 699 games with launch options

### Removed
- Dead Category filter and non-functional Performance/Graphics filter options

## [0.9.0] - 2026-06-28 — Prototype → production overhaul

Diamond-tier hardening pass across architecture, testing, and infrastructure.

### Added
- Vitest test suite + GitHub Actions CI (lint + test on PRs)
- Husky + lint-staged pre-commit hooks
- Structured logging with pino (request id, status, duration)
- Standardized API error shape (`{ error: { code, message } }`)
- Centralized constants module (`constants.js`) for magic numbers
- Column sort (title / developer / options count) with Steam store links
- Skeleton loading screens and offline detection
- WebP logo with PNG fallback

### Changed
- Split the 1,700-line `table.js` into focused UI modules (table, empty-states, filters, mobile-gestures, pagination, search, theme)
- Consolidated stylesheet count (~17 → 9 files) around design tokens
- Server-side facets cache (5-min TTL) + N+1 launch-options query collapsed into a single nested select
- Upgraded client cache from FIFO to LRU eviction

### Fixed
- Broken inline `onclick` handlers on empty-state buttons (moved to event delegation)
- Missing `<html lang>` attribute (WCAG 3.1.1)
- Misleading JSDoc on search handlers

### Deferred
- Sentry error tracking and a formal OpenAPI spec (post-launch)

## [0.8.0] - 2025-05-30

### Added
- Smart pagination with page number display (e.g., `1 2 ... 5 6 7 ... 99 100`)
- Quick jump functionality for large datasets
- Mobile-responsive pagination controls
- ARIA labels and screen reader support for pagination
- Enhanced loading states with user feedback
- Copy buttons for launch options display
- Dark theme support across all components

### Changed
- Replaced infinite scroll with traditional pagination for better performance
- Improved table layout with card-style display on mobile devices
- Enhanced launch options layout with accent stripes
- Upgraded error handling with user-friendly retry options

### Removed
- Infinite scroll implementation due to performance concerns with large datasets
- Scroll sentinel references from HTML structure

### Fixed
- `renderPagination() not found` error preventing games from loading
- Memory usage issues with large game datasets
- Accessibility issues in table navigation

## [0.7.0] - 2025-05-29

### Added
- Complete design system with fluid typography and responsive scaling
- Token-based color system with automatic dark mode support
- Component library including buttons (6 variants, 4 sizes), forms, tables, cards, modals
- WCAG 2.1 AA compliant accessibility features
- Keyboard navigation support for all interactive components
- Performance optimizations with GPU acceleration and content visibility
- Steam-specific components for game data display

### Changed
- Migrated to mobile-first responsive design approach
- Implemented Perfect Fourth scale (1.333) for consistent spacing
- Enhanced visual hierarchy with semantic color tokens

## [0.6.2] - 2025-05-28

### Added
- ESLint configuration with ES2021 module support
- Basic test infrastructure in `src/client/__tests__/`
- Environment configuration template (`.env.example`)
- Production build scripts (`build:client`, `build`, `start`)
- Code linting scripts (`lint`, `lint:fix`)

### Fixed
- GitHub Actions workflow (`cicada.yml`) build failures
- ES module server handling in CI/CD pipeline
- Branch-specific validation for dev vs production environments

### Changed
- Optimized CI/CD triggers to run only on `main` and `dev` branches
- Updated package.json scripts for better build management

## [0.6.1] - 2025-05-28

### Added
- Dynamic filter population via API calls
- Engine filter with automatic creation and population
- "Clear All Filters" button for easy reset
- Loading states for filter operations
- Enhanced URL state management for deep linking

### Changed
- Improved search filters component with dual compatibility support
- Enhanced dropdown labels and options display
- Better visual styling for filter dropdowns

### Fixed
- Year filter display issues (automatically hidden)
- Filter synchronization across components

## [0.6.0] - 2025-05-26

### Added
- Centralized state management with AppState object
- Smart caching with TTL and size limits
- Debounced search with autocomplete suggestions
- Request deduplication and retry logic
- Loading states and error boundaries
- Active filter display with removal functionality
- Comprehensive JSDoc documentation

### Added - API Endpoints
- `GET /api/games` - Games list with search, filter, and pagination
- `GET /api/games/suggestions` - Search autocomplete
- `GET /api/games/facets` - Available filter options
- `GET /api/games/:id` - Single game with launch options
- `GET /api/games/:id/launch-options` - Game-specific launch options

### Fixed
- Missing backend service functions (`getSearchSuggestions`, `getFacets`, etc.)
- Frontend-backend contract misalignment
- Parameter mapping between frontend filters and backend expectations
- Response validation in frontend components

### Changed
- Improved coordination between search component and main controller
- Enhanced error logging with development vs production handling
- Better filter synchronization across all components

## [0.5.0] - 2025-05-20

### Added
- End-to-end data flow from user input to database rendering
- Real-time games data fetching and table rendering
- Responsive design for search controls and games table
- Design tokens for consistent styling

### Changed
- Integrated Supabase data rendering in main UI
- Unified button, card, and pagination styles
- Improved CSS utility structure

### Removed
- Unused CSS styles and redundant design elements

## [0.4.0] - 2025-05-19

### Added
- Comprehensive JSDoc documentation for client and server JavaScript files

## [0.3.2] - 2025-05-18

### Added
- Semantic HTML structure for improved accessibility
- URL state synchronization for page tracking
- Search filters system with sort selector
- Deep linking support for pagination and filtering
- URL parameter parsing on page load

### Changed
- Refactored client-side JavaScript into smaller, focused modules
- Enhanced UX for searching and filtering operations
- Improved DOM structure and HTML semantics

## [0.3.1] - 2025-05-16

### Added
- Express.js backend API foundation
- RESTful routes under `/api/games` endpoint
- Pagination and sorting query support (`?page=1&limit=20&sort=name&order=asc`)
- Request validation using Zod schemas
- Middleware for logging, CORS, error handling, and 404 responses
- Clean route/controller architecture

### Changed
- Established standardized error handling patterns
- Implemented graceful fallback defaults for API parameters

## [0.3.0] - 2025-05-14

### Added
- Improved database insert/upsert logic for launch options
- Junction table support for many-to-many relationships
- Nested query patterns for efficient data retrieval

### Fixed
- Database query error in `fetch_steam_launch_options_from_db` function
- Incorrect filtering on non-existent `app_id` column
- Many-to-many relationship integrity in normalized schema

### Changed
- Updated launch options fetching to use proper junction table queries
- Maintained separation between `games`, `launch_options`, and `game_launch_options` tables

## [0.2.0] - 2025-05-13

### Added
- Modular Python package structure with `core/`, `scrapers/`, `utils/`, and `constants/`
- CLI interface with `argparse` support
- Command-line flags: `--top-sellers`, `--top-played`, `--limit`, `--force-refresh`, `--test`
- Centralized constants for regex patterns and game engines
- Safe parameter handling for optional test results

### Changed
- Refactored `SlopScraper` class to manage state while scrapers remain stateless
- Functions now receive explicit context objects instead of relying on class state
- Deduplicated launch option patterns and engine detection logic

### Fixed
- Import errors across modules with proper exports/imports
- Operator precedence in conditional checks
- Recursion parameter passing to prevent silent failures

## [0.1.0] - 2025-04-22

### Added
- Progress bars for game filtering and source checking
- Signal handlers for graceful shutdown (SIGINT, SIGTERM)
- Periodic cache saving every 3 games during long runs
- Dedicated signal handler method in main class

### Changed
- Enhanced progress bar output with current game indication
- Improved error handling with partial result saving
- Streamlined source checking process
- Cleaner output formatting

### Fixed
- Exit handling to properly save cache and data before termination