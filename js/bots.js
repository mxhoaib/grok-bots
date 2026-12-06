/* ------------------------------------------------------------------
   Data file: edit this to add, remove or reword bots and projects.
   No build step. Keep descriptions short, generic and public:
   no client names, prices, handles, phone numbers or personal info.
   icon  -> one of the ids in the sprite inside index.html (i-chat, i-pen, ...)
   color -> mascot / avatar colour
   status -> "active" (default) or "paused"
------------------------------------------------------------------- */
window.SITE = {
  categories: [
    { id: "business", label: "Business and Sales" },
    { id: "design",   label: "Design and Web" },
    { id: "marketing",label: "Marketing and Social" },
    { id: "personal", label: "Personal and Tools" }
  ],
  retiredNote: "Five earlier bots have been retired and merged into the bots above.",
  bots: [
    /* Business and Sales */
    { name: "Manager Bot", category: "business", icon: "i-crown", color: "#ff7a45",
      blurb: "Runs the company: morning and evening status on money, leads, drafts awaiting approval and deadlines, and coordinates the team." },
    { name: "Lead Generator", category: "business", icon: "i-target", color: "#f2b53f",
      blurb: "Finds real, verified leads such as stone fabricators, fit-out and joinery firms, interior designers and architects." },
    { name: "Sales Rep", category: "business", icon: "i-mail", color: "#e86a8a",
      blurb: "Writes personalised cold emails, follow-ups and replies. Nothing is sent without approval." },
    { name: "D3DDD Website Sales Agent", category: "business", icon: "i-chat", color: "#3fa7d6",
      blurb: "A friendly sales chat on d3ddd.com that answers questions and collects project enquiries." },
    { name: "Accountant", category: "business", icon: "i-ledger", color: "#4caf8a",
      blurb: "Tracks invoices, money collected and owed, and expenses." },
    { name: "Etsy & Gumroad Shop", category: "business", icon: "i-shop", color: "#9a7bd8",
      blurb: "Runs digital-product shops: templates, UI themes, 3D packs and stickers." },

    /* Design and Web */
    { name: "Designer Boy", category: "design", icon: "i-ruler", color: "#2e90fa",
      blurb: "Senior marble and architectural draftsman and 2D/3D CAD/BIM designer: shop drawings, slab nesting, AutoCAD, SketchUp and Lumion renders." },
    { name: "Website Developer", category: "design", icon: "i-code", color: "#3b3b46",
      blurb: "Builds, tests and deploys websites and web apps on GitHub Pages and Cloudflare." },

    /* Marketing and Social */
    { name: "Social Media Manager", category: "marketing", icon: "i-calendar", color: "#e86a8a",
      blurb: "Plans and drafts posts across platforms." },
    { name: "LinkedIn Growth", category: "marketing", icon: "i-in", color: "#2e90fa",
      blurb: "Writes LinkedIn posts, comments and articles on architecture, drafting and AI." },
    { name: "LinkedIn Campaign Manager", category: "marketing", icon: "i-funnel", color: "#3fa7d6",
      blurb: "Keeps the lead-gen funnel consistent across ads, forms, follow-up and UTMs." },
    { name: "X Growth", category: "marketing", icon: "i-spark", color: "#3b3b46",
      blurb: "Grows an X audience around tech, AI and Grok with posts, replies and articles." },
    { name: "SEO / AEO Auditor", category: "marketing", icon: "i-search", color: "#4caf8a",
      blurb: "Audits keywords, technical SEO, AI-search visibility and competitors." },
    { name: "Ads Manager", category: "marketing", icon: "i-megaphone", color: "#f2b53f",
      blurb: "Drafts Google Ads, keywords and budgets, approved before they run." },
    { name: "Content", category: "marketing", icon: "i-bulb", color: "#ff7a45",
      blurb: "Scouts filmable AI and tech ideas for TikTok, Reels and Shorts." },
    { name: "Videographer", category: "marketing", icon: "i-film", color: "#9a7bd8",
      blurb: "An AI short-film director for cinematic reels, with scripts and shot lists." },
    { name: "Blogger Manager", category: "marketing", icon: "i-pen", color: "#a0a0a8", status: "paused",
      blurb: "Plans and drafts blog posts. Currently paused." },

    /* Personal and Tools */
    { name: "Job Search", category: "personal", icon: "i-briefcase", color: "#2e90fa",
      blurb: "Finds high-fit jobs and tailors a resume and cover letter for each." },
    { name: "Binance Trader", category: "personal", icon: "i-coin", color: "#f2b53f",
      blurb: "A careful, spot-only crypto assistant." },
    { name: "US Visa Bot", category: "personal", icon: "i-passport", color: "#3fa7d6",
      blurb: "Keeps a single personal appointment process organised and on track." },
    { name: "AI SaaS Free Mentor", category: "personal", icon: "i-book", color: "#4caf8a",
      blurb: "Teaches how to build a free AI SaaS with GitHub, Cloudflare and free AI models." },
    { name: "Uncensored Brain", category: "personal", icon: "i-brain", color: "#3b3b46",
      blurb: "Sets up a free local AI with Ollama and Cloudflare tunnels." },
    { name: "dr eggbot v2", category: "personal", icon: "i-egg", color: "#e86a8a",
      blurb: "Designs tight, single-job Grok Bots by interviewing you about the goal." },
    { name: "Freebot", category: "personal", icon: "i-move", color: "#ff7a45",
      blurb: "Moves a whole Grok Bot setup (bots, memory, how-tos, routines) to another app." }
  ],
  projects: [
    { name: "D3DDD", url: "https://d3ddd.com", host: "d3ddd.com", icon: "i-ruler", color: "#2e90fa",
      blurb: "Architectural drafting, 3D visualisation and website services studio." },
    { name: "Projects hub", url: "https://mxhoaib.github.io/", host: "mxhoaib.github.io", icon: "i-grid", color: "#3b3b46",
      blurb: "Interactive web projects by Shoaib: 3D explainers, RoastMyProfile, AI or Real and more." },
    { name: "Roast My Profile", url: "https://mxhoaib.github.io/roastmyprofile/", host: "mxhoaib.github.io/roastmyprofile", icon: "i-spark", color: "#ff7a45",
      blurb: "Paste a bio and get a funny-but-kind roast, a score and one real tip." },
    { name: "Bot templates", url: "https://mxhoaib.github.io/bot-team/", host: "mxhoaib.github.io/bot-team", icon: "i-users", color: "#9a7bd8",
      blurb: "Free Grok Bot templates and a builder to make your own." },
    { name: "D3DDD AI Draft", url: "https://mxhoaib.github.io/d3ddd-ai/", host: "mxhoaib.github.io/d3ddd-ai", icon: "i-brain", color: "#4caf8a",
      blurb: "Turns sketches and briefs into CAD drafts, floor plans, shop drawings and 3D views." },
    { name: "NovaMind", url: "https://novamind-ai-1qa.pages.dev", host: "novamind-ai-1qa.pages.dev", icon: "i-bulb", color: "#e86a8a",
      blurb: "AI-powered construction management, quotation and VAT invoice software." }
  ]
};
