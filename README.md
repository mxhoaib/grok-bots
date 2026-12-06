# Shoaib's Grok Bot Team

Static showcase of Shoaib Hussan's Grok Bots, plus an "Upload your own Grok Bot" builder.
Plain HTML, CSS and JS. No build step, no backend, no external requests.

- `index.html`: page and SVG icon sprite
- `css/style.css`: styles
- `js/bots.js`: **edit this** to add, remove or reword bots and projects
- `js/app.js`: renders the roster, projects, nav
- `js/builder.js`: builder form, localStorage gallery, .json export/import
- `assets/`: favicon, OG image

Builder data is stored only in the visitor's browser (`localStorage` key `gbt.community.v1`).
Bot file format: `{"format":"grok-bot","version":1,"name","description","category","emoji","image","instructions","skills":[],"routines"}`.

Preview locally: `python3 -m http.server` then open http://localhost:8000
Contact: info@d3ddd.com
