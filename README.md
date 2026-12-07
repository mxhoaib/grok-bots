# Grok Bot Team: bot directory + custom bot teams

Static site by Shoaib Hussan (D3DDD): a black, hairline-grid, monospace-labelled directory of ready-to-use Grok Bot
templates (185 bots in 24 categories), including the featured **One-Person Company: 20-bot org chart** pack
(4 divisions x 5 bots, human-gated), a services/hire section with a mailto contact form, and a free
"build your own bot" tool. Plain HTML, CSS and JS. No build step, no backend, no external requests.

## Files

- `index.html`: page, SVG icon sprite, install modal, SEO meta and JSON-LD
- `css/style.css`: the design: pure black, thin gray hairlines, orange accent, division colours (orange, blue, purple, green)
- `js/bots.js`: **the bot data. Edit this to add, remove or reword bots and categories**
- `js/app.js`: directory (search, category filter, sort, hash deep links), install modal, My bots, nav
- `js/builder.js`: builder form, localStorage gallery, .json export/import
- `js/contact.js`: contact form (opens a pre-filled mailto to info@d3ddd.com)
- `js/offers.js`: weekly offer bar (rotates sale / bonus / launch pricing by ISO week, Dubai time)
- `assets/`: favicon, apple-touch icon, `og.png` (social card), `shoaib.webp` (grayscale hero portrait, transparent cutout, ~900px tall)
- `assets/fonts/`: self-hosted Latin subsets of Barlow Condensed (700, 800; headlines) and JetBrains Mono (400, 500, 700; UI labels), both SIL Open Font License 1.1. No Google Fonts requests.

## Adding a bot

Add a row to a `GBADD("category-id", [...])` block in `js/bots.js`:

```js
["Name", "i-icon-id or null", "One-line purpose",
 ["What it does (3 to 5 bullets)", "..."],
 "What the bot asks the user first",
 "How the bot formats its answer",
 ["Daily 8 AM: routine one", "Weekly: routine two"],
 "Optional extra rule"]
```

The system prompt, `.json` and `.md` setups are generated from these fields plus the category's `guard`
(safety text, such as "not medical advice") in `SITE.categories`. Icons are ids from the sprite in `index.html`.
Keep descriptions honest: no user counts, ratings, testimonials or client names, and no phone numbers.
Bots listed in `FEATURED` (top of the `GBADD` helper) show the "Built by Shoaib" badge; everything else is a template.

## The One-Person Company pack

- Category id `opc` (first category). The 20 bots are in `SITE.pack.divisions` (division number, label, colour, bot names) and their rows live in the `GBADD("opc", [...])` block. Bot ids are prefixed `opc-`.
- The org-chart table (`#orgGrid`) is rendered from that data. Each row opens the bot's install modal.
- "Install whole pack" (`#pack` deep link, `#packModal`): Copy pack, download `one-person-company-pack.json` (`format: "grok-bot-team"`, 20 bots) or `.md`, or add all 20 to My bots.
- Every pack setup tells the bot to get human approval before anything is sent, paid, published, deployed or deleted, and to report back with TASK, STATUS, OUTPUT, NEEDS APPROVAL.
- The pack bots are ready-to-use templates. "24/7 cloud VM" describes the intended setup; nothing is hosted by this site.

## Behaviour

- Search matches name, purpose, bullets and category. Counts in the category list follow the search.
- Deep links: `#bots/<category-id>` (for example `#bots/science`, `#bots/featured`, `#bots/mine`) and `#bot/<bot-id>` opens a bot's install modal, `#pack` opens the pack modal and `#org` scrolls to the org chart.
- Install modal: instructions to paste, suggested routines, Copy setup, Download .json / .md, Add to my bots, Edit in builder.
- My bots is saved in `localStorage` key `gbt.myteam.v1`; builder bots in `gbt.community.v1`. Nothing leaves the browser.
## Weekly offers

Edit the top of `js/offers.js`:

- `DISCOUNT_PERCENT` — currently `20`. Used by the SALE offer copy and the "Claim offer" prefill (`Offer: 20% off, week of …`).
- `OFFERS` — the rotating list. One offer is shown each ISO week (Monday–Sunday, Asia/Dubai): `OFFERS[(isoWeek - 1) % OFFERS.length]`. Each item has `id`, `kind` (the chip label), `label()` (short name used in the contact prefill) and `text()` (the sentence in the bar).
- The countdown ends at Sunday 23:59:59 Dubai time (UTC+4), then the next week's offer starts on its own. Closing the bar hides it for that week only (`localStorage` key `gb-offer-hide:YYYY-Www`).
- "Claim offer" scrolls to the contact form and pre-fills the message (and the email subject) with the offer name and week. Terms: bookings confirmed by Sunday 23:59 Dubai time, one offer per client. Do not add fake stock counts, fake reset timers or invented original prices.

- Bot file format: `{"format":"grok-bot","version":1,"name","description","category","emoji","image","instructions","skills":[],"routines"}`.

Preview locally: `python3 -m http.server` then open http://localhost:8000
Contact: info@d3ddd.com
