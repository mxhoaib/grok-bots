# Grok Bot Team: bot directory + custom bot teams

Static site by Shoaib Hussan (D3DDD): a dark, searchable directory of ready-to-use Grok Bot templates
(165 bots in 23 categories), a services/hire section with a mailto contact form, and a free
"build your own bot" tool. Plain HTML, CSS and JS. No build step, no backend, no external requests.

## Files

- `index.html`: page, SVG icon sprite, install modal, SEO meta and JSON-LD
- `css/style.css`: dark theme
- `js/bots.js`: **the bot data. Edit this to add, remove or reword bots and categories**
- `js/app.js`: directory (search, category filter, sort, hash deep links), install modal, My bots, nav
- `js/builder.js`: builder form, localStorage gallery, .json export/import
- `js/contact.js`: contact form (opens a pre-filled mailto to info@d3ddd.com)
- `assets/`: favicon, apple-touch icon, `og.png` (dark social card)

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

## Behaviour

- Search matches name, purpose, bullets and category. Counts in the category list follow the search.
- Deep links: `#bots/<category-id>` (for example `#bots/science`, `#bots/featured`, `#bots/mine`) and `#bot/<bot-id>` opens a bot's install modal.
- Install modal: instructions to paste, suggested routines, Copy setup, Download .json / .md, Add to my bots, Edit in builder.
- My bots is saved in `localStorage` key `gbt.myteam.v1`; builder bots in `gbt.community.v1`. Nothing leaves the browser.
- Bot file format: `{"format":"grok-bot","version":1,"name","description","category","emoji","image","instructions","skills":[],"routines"}`.

Preview locally: `python3 -m http.server` then open http://localhost:8000
Contact: info@d3ddd.com
