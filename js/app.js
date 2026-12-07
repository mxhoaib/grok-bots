/* Site rendering: bot directory, install modal, my bots, nav, reveal animations. No dependencies,
   no network requests. Text is always set with textContent, never innerHTML. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var S = window.SITE;
  var GB = (window.GB = {});
  var MY_KEY = "gbt.myteam.v1";
  var BATCH = 24;
  var $ = function (id) { return document.getElementById(id); };

  /* ---- tiny DOM helpers ---- */
  GB.el = function (tag, props, kids) {
    var n = document.createElement(tag);
    if (props) for (var k in props) {
      if (k === "class") n.className = props[k];
      else if (k === "text") n.textContent = props[k];
      else n.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  };
  GB.icon = function (id, cls) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("class", cls || "ic");
    s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS(NS, "use");
    u.setAttribute("href", "#" + id);
    s.appendChild(u);
    return s;
  };
  var catById = {};
  S.categories.forEach(function (c) { catById[c.id] = c; });
  GB.catLabel = function (id) { return catById[id] ? catById[id].label : "Other"; };
  GB.safeImage = function (src) {
    return typeof src === "string" && src.length < 400000 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src);
  };
  GB.avatar = function (bot) {
    var a = GB.el("div", { class: "avatar" + (bot.featured ? " feat" : "") + (bot.px ? " px" : "") });
    if (bot.color) a.style.color = bot.color;
    if (GB.safeImage(bot.image)) {
      var img = GB.el("img", { alt: "", width: "52", height: "52" });
      img.src = bot.image;
      a.appendChild(img);
    } else if (bot.emoji) {
      a.textContent = bot.emoji;
    } else {
      a.appendChild(GB.icon(bot.icon || "i-chat"));
    }
    return a;
  };

  /* ---- generic card (builder preview and community gallery) ---- */
  GB.botCard = function (bot, opts) {
    opts = opts || {};
    var card = GB.el("article", { class: "bot-card" });
    card.appendChild(GB.el("div", { class: "bc-top" }, [
      GB.avatar(bot),
      GB.el("div", { style: "min-width:0" }, [
        GB.el("div", { class: "bc-name", text: bot.name || "Untitled bot" }),
        GB.el("div", { class: "bc-cat", text: GB.catLabel(bot.category) })
      ])
    ]));
    card.appendChild(GB.el("p", { class: "bc-blurb", text: bot.blurb || bot.description || "" }));
    if (bot.skills && bot.skills.length) {
      var sk = GB.el("div", { class: "skills" });
      bot.skills.forEach(function (s) { sk.appendChild(GB.el("span", { text: s })); });
      card.appendChild(sk);
    }
    if (opts.details && (bot.instructions || bot.routines)) {
      var d = GB.el("details", { class: "bc-more" }, [GB.el("summary", { text: "View instructions" })]);
      if (bot.instructions) d.appendChild(GB.el("pre", { text: bot.instructions }));
      if (bot.routines) d.appendChild(GB.el("p", { text: "Routine: " + bot.routines }));
      card.appendChild(d);
    }
    if (opts.actions) {
      var row = GB.el("div", { class: "bc-actions" });
      opts.actions.forEach(function (a) {
        row.appendChild(GB.el("button", { type: "button", class: "btn btn-soft btn-sm", "data-act": a.act, "data-id": bot.id || "" }, [GB.icon(a.icon), document.createTextNode(a.label)]));
      });
      card.appendChild(row);
    }
    return card;
  };

  /* ---- setup generation: system prompt, routines, .json, .md ---- */
  var COMMON = [
    "Be honest about what you do not know. Never invent facts, sources, quotes, links or numbers.",
    "If a request is unclear, ask one short clarifying question, then continue.",
    "Keep answers clear and concise, in the user's language, and end with a suggested next step.",
    "Never ask for or store passwords, card numbers or other secrets."
  ];
  function guardOf(b) { return (catById[b.cat] && catById[b.cat].guard) || ""; }
  function promptOf(b) {
    var rules = [guardOf(b)];
    if (b.rule) rules.push(b.rule);
    rules = rules.concat(COMMON).filter(Boolean);
    return [
      "You are " + b.name + ", a Grok Bot in the \"" + GB.catLabel(b.cat) + "\" category.",
      "Purpose: " + b.tag,
      "",
      "WHAT YOU DO",
      b.does.map(function (x) { return "- " + x; }).join("\n"),
      "",
      "HOW YOU START",
      b.ask,
      "",
      "HOW YOU ANSWER",
      b.out,
      "",
      "RULES",
      rules.map(function (x) { return "- " + x; }).join("\n")
    ].join("\n");
  }
  function routinesOf(b) { return b.routines.slice(); }
  function skillsOf(b) {
    var STOP = /\s+(and|to|the|of|a|an|for|with|by|from|into|your|you|in|on|at|or)$/i;
    return b.does.slice(0, 6).map(function (s) {
      s = s.replace(/[.:;,]+$/, "");
      if (s.length > 40) { s = s.slice(0, 40); s = s.slice(0, s.lastIndexOf(" ")); while (STOP.test(s)) s = s.replace(STOP, ""); }
      return s;
    });
  }
  GB.setup = function (b) {
    var prompt = promptOf(b), routines = routinesOf(b);
    var json = {
      format: "grok-bot", version: 1, name: b.name, description: b.tag, category: b.cat, emoji: "", image: "",
      instructions: prompt, skills: skillsOf(b), routines: routines.join("; "),
      exportedFrom: "Grok Bot Team directory (mxhoaib.github.io/grok-bots)", source: b.featured ? "featured" : "template"
    };
    var md = "# " + b.name + "\n\n" + "_" + GB.catLabel(b.cat) + (b.featured ? " · Featured, built by Shoaib" : " · Ready-to-use template") + "_\n\n" + b.tag +
      "\n\n## What it does\n\n" + b.does.map(function (x) { return "- " + x; }).join("\n") +
      "\n\n## Instructions (paste into your Grok Bot)\n\n```text\n" + prompt + "\n```\n\n## Suggested routines\n\n" +
      routines.map(function (x) { return "- " + x; }).join("\n") +
      "\n\n## How to install\n\n1. Create a new bot in your Grok Bot app.\n2. Paste the instructions above.\n3. Add the routines you want.\n4. Test with a real example before relying on it.\n";
    var copy = b.name + " (" + GB.catLabel(b.cat) + ")\n\nINSTRUCTIONS\n" + prompt + "\n\nSUGGESTED ROUTINES\n" + routines.map(function (x) { return "- " + x; }).join("\n");
    return { prompt: prompt, routines: routines, json: json, md: md, copy: copy };
  };
  function slugName(s) { return (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "grok-bot").slice(0, 40); }
  function saveFile(name, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var t = GB.el("textarea", { "aria-hidden": "true", style: "position:fixed;left:-999px;top:0;opacity:0" });
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); } t.remove();
    });
  }
  var toastT;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---- directory data prep ---- */
  var bots = S.bots.map(function (b, i) {
    b.i = i;
    b.catIdx = S.categories.map(function (c) { return c.id; }).indexOf(b.cat);
    b.hay = (b.name + " " + b.tag + " " + b.does.join(" ") + " " + GB.catLabel(b.cat) + (b.featured ? " featured built by shoaib" : " template")).toLowerCase();
    return b;
  });
  var byId = {}; bots.forEach(function (b) { byId[b.id] = b; });
  var DIVCOL = { orange: "#ff6a1a", blue: "#4f9bff", purple: "#b36bff", green: "#3ddc84" };
  var packBots = [];
  S.pack.divisions.forEach(function (d) {
    d.items = d.bots.map(function (n, i) {
      var b = bots.filter(function (x) { return x.cat === "opc" && x.label === n; })[0];
      b.div = d; b.divNo = i + 1; b.hay += " " + d.label.toLowerCase() + " pack org chart";
      packBots.push(b); return b;
    });
  });

  /* ---- my bots (localStorage) ---- */
  function loadMine() {
    try { var a = JSON.parse(localStorage.getItem(MY_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (id) { return byId[id]; }) : []; } catch (e) { return []; }
  }
  var mine = loadMine();
  function saveMine() { try { localStorage.setItem(MY_KEY, JSON.stringify(mine)); } catch (e) { toast("Your browser blocked saving. Download the setup instead."); } }
  function isMine(id) { return mine.indexOf(id) !== -1; }
  function toggleMine(id) {
    var i = mine.indexOf(id);
    if (i === -1) mine.push(id); else mine.splice(i, 1);
    saveMine(); refreshMine();
    return i === -1;
  }
  function refreshMine() {
    document.querySelectorAll("[data-mycount]").forEach(function (e) { e.textContent = String(mine.length); e.setAttribute("data-n", String(mine.length)); });
    document.querySelectorAll("#botGrid [data-save]").forEach(function (b) { b.textContent = ""; });
    refreshSaveOnly();
    renderCats();
    if (view.cat === "mine") renderGrid(true);
  }

  /* ---- filter state ---- */
  var view = { cat: "all", q: "", sort: "recommended", shown: BATCH };
  var matching = [];
  function matches(b, q) {
    for (var i = 0; i < q.length; i++) if (b.hay.indexOf(q[i]) === -1) return false;
    return true;
  }
  function tokens() { return view.q.toLowerCase().split(/\s+/).filter(Boolean); }
  function inCat(b, cat) {
    if (cat === "all") return true;
    if (cat === "featured") return b.featured;
    if (cat === "mine") return isMine(b.id);
    return b.cat === cat;
  }
  function sorted(list) {
    var l = list.slice();
    var by = view.sort;
    if (by === "az") l.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (by === "za") l.sort(function (a, b) { return b.name.localeCompare(a.name); });
    else if (by === "category") l.sort(function (a, b) { return a.catIdx - b.catIdx || a.name.localeCompare(b.name); });
    else l.sort(function (a, b) { return (b.featured - a.featured) || (a.catIdx - b.catIdx) || (a.i - b.i); });
    return l;
  }

  /* ---- render: category nav ---- */
  var catBtns = {};
  function buildCats() {
    var nav = $("catNav");
    function add(id, label, icon) {
      var b = GB.el("button", { type: "button", class: "cat", "data-cat": id, "aria-pressed": "false" }, [
        GB.icon(icon), GB.el("span", { class: "lbl", text: label }), GB.el("small", { text: "0" })
      ]);
      b.addEventListener("click", function () { setCat(id, true); });
      nav.appendChild(b); catBtns[id] = b;
    }
    add("all", "All bots", "i-grid");
    add("featured", "Built by Shoaib", "i-crown");
    add("mine", "My bots", "i-star");
    nav.appendChild(GB.el("div", { class: "cat-sep", role: "separator" }));
    S.categories.forEach(function (c) { add(c.id, c.label, c.icon); });
  }
  function renderCats() {
    var q = tokens();
    Object.keys(catBtns).forEach(function (id) {
      var n = 0;
      bots.forEach(function (b) { if (inCat(b, id) && matches(b, q)) n++; });
      var btn = catBtns[id];
      btn.querySelector("small").textContent = String(n);
      btn.setAttribute("aria-pressed", id === view.cat ? "true" : "false");
      btn.classList.toggle("zero", n === 0 && id !== view.cat);
      btn.setAttribute("aria-label", btn.querySelector(".lbl").textContent + ", " + n + (n === 1 ? " bot" : " bots"));
    });
    /* on small screens the category list is a horizontal chip bar: keep the active chip in view */
    var nav = $("catNav"), act = catBtns[view.cat];
    if (act && nav.scrollWidth > nav.clientWidth && nav.scrollLeft !== undefined && getComputedStyle(nav).flexDirection === "row") {
      nav.scrollLeft = Math.max(0, act.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2);
    }
  }

  /* ---- render: directory card ---- */
  function dirCard(b) {
    var tags = GB.el("div", { class: "bc-tags" });
    if (b.featured) tags.appendChild(GB.el("span", { class: "tag feat", text: "Built by Shoaib" }));
    else if (b.div) tags.appendChild(GB.el("span", { class: "tag div-" + b.div.color, text: "[" + b.div.n + "] " + b.div.label }));
    else tags.appendChild(GB.el("span", { class: "tag tpl", text: "Ready-to-use template" }));
    if (b.paused) tags.appendChild(GB.el("span", { class: "tag paused", text: "Paused" }));
    var save = GB.el("button", { type: "button", class: "icon-btn", "data-save": b.id, "data-act": "save", "aria-pressed": "false" });
    var card = GB.el("article", { class: "bot-card", "data-id": b.id }, [
      GB.el("div", { class: "bc-top" }, [
        GB.avatar({ icon: b.icon || (catById[b.cat] && catById[b.cat].icon), featured: b.featured, px: !!b.div, color: b.div && DIVCOL[b.div.color] }),
        GB.el("div", { style: "min-width:0" }, [GB.el("h4", { class: "bc-name", text: b.name }), GB.el("div", { class: "bc-cat", text: GB.catLabel(b.cat) })])
      ]),
      tags,
      GB.el("p", { class: "bc-blurb", text: b.tag }),
      GB.el("ul", { class: "bc-list" }, b.does.map(function (d) { return GB.el("li", { text: d }); })),
      GB.el("div", { class: "bc-actions" }, [
        GB.el("button", { type: "button", class: "btn btn-accent btn-sm", "data-act": "install", "aria-label": "Install " + b.name }, [GB.icon("i-download"), document.createTextNode("Install")]),
        save
      ])
    ]);
    return card;
  }
  function titleFor() {
    if (view.cat === "all") return ["All bots", "Every bot in the directory. Pick a category, or search."];
    if (view.cat === "featured") return ["Built by Shoaib", "The bots that run D3DDD every day, as starter templates you can install."];
    if (view.cat === "mine") return ["My bots", "Bots you added on this device. Saved only in your browser."];
    var c = catById[view.cat]; return [c.label, c.blurb];
  }
  function renderGrid(reset) {
    var grid = $("botGrid"), q = tokens();
    matching = sorted(bots.filter(function (b) { return inCat(b, view.cat) && matches(b, q); }));
    if (reset) view.shown = BATCH;
    var t = titleFor();
    $("dirTitle").textContent = t[0];
    $("dirMeta").textContent = t[1];
    $("dirCount").textContent = matching.length + (matching.length === 1 ? " bot" : " bots") + (view.q.trim() ? " matching \u201C" + view.q.trim() + "\u201D" : "");
    grid.textContent = "";
    var n = Math.min(view.shown, matching.length);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) frag.appendChild(dirCard(matching[i]));
    grid.appendChild(frag);
    $("moreBtn").hidden = n >= matching.length;
    $("moreBtn").textContent = "Show " + Math.min(BATCH, matching.length - n) + " more (" + n + " of " + matching.length + ")";
    var empty = $("botEmpty");
    empty.hidden = matching.length > 0;
    if (!matching.length) {
      empty.querySelector("b").textContent = view.cat === "mine" && !view.q.trim() ? "No bots saved yet" : "No bots match that search";
      empty.querySelector("span").textContent = view.cat === "mine" && !view.q.trim() ? "Press the + button on any bot to add it here." : "Try a shorter word, or pick All bots.";
    }
    $("mineActions").hidden = !(view.cat === "mine" && mine.length);
    refreshSaveOnly();
    renderCats();
  }
  function refreshSaveOnly() {
    document.querySelectorAll("#botGrid [data-save]").forEach(function (b) {
      var on = isMine(b.getAttribute("data-save")), nm = byId[b.getAttribute("data-save")].name;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (on ? "Remove " : "Add ") + nm + (on ? " from my bots" : " to my bots"));
      b.title = on ? "In my bots. Click to remove" : "Add to my bots";
      if (!b.firstChild) b.appendChild(GB.icon(on ? "i-check" : "i-plus"));
    });
  }
  function appendMore() {
    var grid = $("botGrid"), from = grid.children.length, to = Math.min(from + BATCH, matching.length);
    view.shown = to;
    var frag = document.createDocumentFragment();
    for (var i = from; i < to; i++) { var c = dirCard(matching[i]); c.classList.add("rise"); frag.appendChild(c); }
    grid.appendChild(frag);
    $("moreBtn").hidden = to >= matching.length;
    $("moreBtn").textContent = "Show " + Math.min(BATCH, matching.length - to) + " more (" + to + " of " + matching.length + ")";
    refreshSaveOnly();
  }

  /* ---- hash routing: #bots/<category>, #bot/<id> ---- */
  var hashLock = false;
  function setCat(id, fromUser) {
    if (id !== "all" && id !== "featured" && id !== "mine" && !catById[id]) id = "all";
    view.cat = id;
    renderGrid(true);
    if (fromUser) {
      var h = id === "all" ? "#bots" : "#bots/" + id;
      if (location.hash !== h) history.replaceState(null, "", h);
    }
  }
  function route(initial) {
    var h = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    var m;
    if ((m = /^bots\/([a-z0-9-]+)$/.exec(h))) {
      setCat(m[1], false);
      var s = $("bots"); if (s) s.scrollIntoView({ behavior: initial ? "auto" : "smooth", block: "start" });
    } else if (h === "pack") {
      openPack(true);
    } else if ((m = /^bot\/([a-z0-9-]+)$/.exec(h)) && byId[m[1]]) {
      if (initial) { setCat(byId[m[1]].cat, false); }
      openModal(byId[m[1]], true);
    }
  }

  /* ---- install modal ---- */
  var dlg = $("botModal"), current = null, lastFocus = null, prevHash = "";
  function fillModal(b) {
    var st = GB.setup(b);
    var ic = GB.avatar({ icon: b.icon || (catById[b.cat] && catById[b.cat].icon), featured: b.featured, px: !!b.div, color: b.div && DIVCOL[b.div.color] });
    var head = $("mHead"); head.textContent = "";
    var tags = GB.el("div", { class: "bc-tags", style: "margin-top:6px" });
    if (b.div) tags.appendChild(GB.el("span", { class: "tag div-" + b.div.color, text: "[" + b.div.n + "] " + b.div.label + " // " + (b.divNo < 10 ? "0" : "") + b.divNo }));
    else tags.appendChild(GB.el("span", { class: "tag " + (b.featured ? "feat" : "tpl"), text: b.featured ? "Built by Shoaib" : "Ready-to-use template" }));
    if (b.paused) tags.appendChild(GB.el("span", { class: "tag paused", text: "Paused" }));
    var close = GB.el("button", { type: "button", class: "icon-btn m-close", "aria-label": "Close", id: "mClose" }, [GB.icon("i-x")]);
    close.addEventListener("click", function () { dlg.close(); });
    head.appendChild(ic);
    head.appendChild(GB.el("div", { style: "min-width:0" }, [GB.el("h3", { id: "mTitle", text: b.name }), GB.el("div", { class: "bc-cat", text: GB.catLabel(b.cat) }), tags]));
    head.appendChild(close);
    $("mTag").textContent = b.tag;
    $("mNote").textContent = b.div
      ? "Part of the One-Person Company pack. Install it on its own, or install the whole 20-bot pack from the org chart. A ready-to-use template: it has no users or reviews yet, and it asks for your approval before anything is sent, paid or deleted."
      : b.featured
      ? "This is a starter template of the job this bot does in Shoaib's own team. His live bot's private instructions are not published here."
      : "A ready-to-use template written for this directory. Review it, adjust it to your needs and test it before you rely on it. It has no users or reviews yet.";
    var does = $("mDoes"); does.textContent = ""; b.does.forEach(function (x) { does.appendChild(GB.el("li", { text: x })); });
    $("mPrompt").textContent = st.prompt;
    var r = $("mRoutines"); r.textContent = ""; st.routines.forEach(function (x) { r.appendChild(GB.el("li", { text: x })); });
    $("mStatus").textContent = "";
    var sv = $("mSave"); sv.setAttribute("data-save", b.id); sv.className = "btn btn-soft";
    syncSaveBtn();
    var q = $("mQuote"); q.setAttribute("data-service", "Custom Grok Bot team build");
    $("mPrompt").scrollTop = 0; $("mBody").scrollTop = 0;
  }
  function syncSaveBtn() {
    if (!current) return;
    var on = isMine(current.id), sv = $("mSave");
    sv.setAttribute("aria-pressed", on ? "true" : "false");
    sv.textContent = "";
    sv.appendChild(GB.icon(on ? "i-check" : "i-plus"));
    sv.appendChild(document.createTextNode(on ? "In my bots" : "Add to my bots"));
  }
  function mstatus(msg, ok) { var s = $("mStatus"); s.textContent = msg; s.className = "status " + (ok === false ? "bad" : "ok"); }
  function openModal(b, fromHash) {
    current = b; lastFocus = document.activeElement;
    prevHash = fromHash ? (prevHash || "#bots") : (location.hash || "");
    fillModal(b);
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
    history.replaceState(null, "", "#bot/" + b.id);
    $("mCopy").focus({ preventScroll: true });
  }
  dlg.addEventListener("close", function () {
    var back = prevHash && !/^#bot\//.test(prevHash) ? prevHash : (view.cat === "all" ? "#bots" : "#bots/" + view.cat);
    history.replaceState(null, "", back); prevHash = "";
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    current = null;
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  $("mCopy").addEventListener("click", function () {
    if (!current) return;
    copyText(GB.setup(current).copy).then(function () { mstatus("Copied the full setup. Paste it into a new Grok Bot.", true); toast("Setup copied"); }, function () { mstatus("Could not copy automatically. Select the text and copy it.", false); });
  });
  $("mCopyPrompt").addEventListener("click", function () {
    if (!current) return;
    copyText(GB.setup(current).prompt).then(function () { mstatus("Copied the instructions.", true); }, function () { mstatus("Could not copy automatically. Select the text and copy it.", false); });
  });
  $("mJson").addEventListener("click", function () {
    if (!current) return;
    saveFile(slugName(current.name) + ".grokbot.json", JSON.stringify(GB.setup(current).json, null, 2), "application/json");
    mstatus("Downloaded " + slugName(current.name) + ".grokbot.json", true);
  });
  $("mMd").addEventListener("click", function () {
    if (!current) return;
    saveFile(slugName(current.name) + ".md", GB.setup(current).md, "text/markdown");
    mstatus("Downloaded " + slugName(current.name) + ".md", true);
  });
  $("mSave").addEventListener("click", function () {
    if (!current) return;
    var on = toggleMine(current.id); syncSaveBtn();
    mstatus(on ? "Added to My bots (saved in this browser)." : "Removed from My bots.", true);
  });
  $("mBuilder").addEventListener("click", function () {
    if (!current || !window.GBBuilder) return;
    var j = GB.setup(current).json;
    dlg.close();
    window.GBBuilder.load({ name: j.name, description: j.description, category: j.category, instructions: j.instructions, skills: j.skills, routines: j.routines });
  });
  $("mQuote").addEventListener("click", function () { dlg.close(); });

  /* ---- my team export ---- */
  function teamBots() { return mine.map(function (id) { return byId[id]; }).filter(Boolean); }
  $("teamJson").addEventListener("click", function () {
    saveFile("my-grok-bot-team.json", JSON.stringify({ format: "grok-bot-team", version: 1, bots: teamBots().map(function (b) { return GB.setup(b).json; }) }, null, 2), "application/json");
    toast("Team downloaded");
  });
  $("teamMd").addEventListener("click", function () {
    saveFile("my-grok-bot-team.md", teamBots().map(function (b) { return GB.setup(b).md; }).join("\n---\n\n"), "text/markdown");
    toast("Team downloaded");
  });
  $("teamClear").addEventListener("click", function () {
    if (!mine.length) return;
    if (!window.confirm("Remove all " + mine.length + " bots from My bots?")) return;
    mine = []; saveMine(); refreshMine();
  });

  /* ---- grid events ---- */
  $("botGrid").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]"); if (!btn) return;
    var card = btn.closest("[data-id]"), b = card && byId[card.getAttribute("data-id")]; if (!b) return;
    if (btn.getAttribute("data-act") === "install") openModal(b, false);
    else if (btn.getAttribute("data-act") === "save") { var on = toggleMine(b.id); toast(on ? "Added " + b.name + " to My bots" : "Removed " + b.name); }
  });
  $("moreBtn").addEventListener("click", appendMore);
  var qT;
  $("botSearch").addEventListener("input", function (e) {
    clearTimeout(qT);
    qT = setTimeout(function () { view.q = e.target.value; renderGrid(true); }, 90);
  });
  $("botSearch").addEventListener("search", function (e) { view.q = e.target.value; renderGrid(true); });
  $("botSort").addEventListener("change", function (e) { view.sort = e.target.value; renderGrid(true); });
  $("clearSearch").addEventListener("click", function () { $("botSearch").value = ""; view.q = ""; view.cat = "all"; renderGrid(true); history.replaceState(null, "", "#bots"); });

  /* ---- One-Person Company pack: org chart, pack modal, pack downloads ---- */
  var P = S.pack;
  var SHARED = [
    "Human approval before anything is sent, paid, published, deployed or deleted.",
    "Workers report to the Chief of Staff with a hand-off: TASK, STATUS, OUTPUT, NEEDS APPROVAL.",
    "Use only data the owner provides. Mark assumptions. Never invent customers, numbers or quotes.",
    "No passwords, card numbers or keys are ever shared with a bot."
  ];
  function pxIcon(b) { var s = GB.icon(b.icon || "i-px-a", "px"); return s; }
  function renderOrg() {
    var grid = $("orgGrid");
    P.divisions.forEach(function (d) {
      var rows = GB.el("ol", { class: "rows" });
      d.items.forEach(function (b) {
        var row = GB.el("button", { type: "button", class: "row", "data-id": b.id, "aria-label": "Install " + b.label + ": " + b.short }, [
          GB.el("span", { class: "n", text: (b.divNo < 10 ? "0" : "") + b.divNo }),
          pxIcon(b),
          GB.el("span", { class: "nm", text: b.label }),
          GB.el("span", { class: "ds", text: b.short }),
          GB.el("span", { class: "go", text: "Install" })
        ]);
        rows.appendChild(GB.el("li", null, [row]));
      });
      grid.appendChild(GB.el("article", { class: "div d-" + d.color }, [
        GB.el("header", { class: "div-head" }, [
          GB.el("h3", { class: "div-tag", text: "[" + d.n + "] " + d.label }),
          GB.el("span", { class: "div-count", text: d.items.length + " BOTS" })
        ]),
        rows
      ]));
    });
    grid.addEventListener("click", function (e) {
      var r = e.target.closest(".row"); if (!r) return;
      openModal(byId[r.getAttribute("data-id")], false);
    });
  }
  function packSetup() {
    var json = {
      format: "grok-bot-team", version: 1, name: P.name, description: P.blurb,
      sharedRules: SHARED,
      divisions: P.divisions.map(function (d) { return { number: d.n, name: d.label, bots: d.items.map(function (b) { return b.label; }) }; }),
      bots: [], exportedFrom: "Grok Bot Team directory (mxhoaib.github.io/grok-bots)"
    };
    var md = "# " + P.name + "\n\n" + P.blurb + "\n\n_Ready-to-use templates. Nothing is hosted for you. Test each bot before relying on it._\n\n## Rules shared by all 20 bots\n\n" + SHARED.map(function (x) { return "- " + x; }).join("\n") + "\n\n";
    var copy = P.name + "\n\nSHARED RULES\n" + SHARED.map(function (x) { return "- " + x; }).join("\n") + "\n";
    P.divisions.forEach(function (d) {
      md += "## [" + d.n + "] " + d.label + "\n\n";
      copy += "\n== [" + d.n + "] " + d.label.toUpperCase() + " ==\n";
      d.items.forEach(function (b) {
        var s = GB.setup(b), j = s.json;
        j.division = d.n + " " + d.label; j.role = b.short;
        json.bots.push(j);
        md += s.md.replace(/^# /, "### ") + "\n---\n\n";
        copy += "\n" + s.copy + "\n";
      });
    });
    return { json: json, md: md, copy: copy };
  }
  var pdlg = $("packModal"), pLast = null, pPrev = "";
  function pstatus(msg, ok) { var s = $("pStatus"); s.textContent = msg; s.className = "status " + (ok === false ? "bad" : "ok"); }
  function openPack(fromHash) {
    pLast = document.activeElement;
    pPrev = fromHash ? "#org" : (location.hash || "");
    $("pBlurb").textContent = P.blurb;
    var list = $("pList"); list.textContent = "";
    P.divisions.forEach(function (d) {
      list.appendChild(GB.el("div", { class: "pk d-" + d.color }, [
        GB.el("b", { text: "[" + d.n + "] " + d.label }),
        GB.el("span", { text: d.items.map(function (b) { return b.label; }).join(", ") })
      ]));
    });
    pstatus("", true);
    if (!pdlg.open) { if (pdlg.showModal) pdlg.showModal(); else pdlg.setAttribute("open", ""); }
    history.replaceState(null, "", "#pack");
    $("pCopy").focus({ preventScroll: true });
  }
  pdlg.addEventListener("close", function () {
    history.replaceState(null, "", pPrev && pPrev !== "#pack" ? pPrev : "#org"); pPrev = "";
    if (pLast && pLast.focus && document.contains(pLast)) pLast.focus({ preventScroll: true });
  });
  pdlg.addEventListener("click", function (e) { if (e.target === pdlg) pdlg.close(); });
  $("pClose").addEventListener("click", function () { pdlg.close(); });
  $("pQuote").addEventListener("click", function () { pdlg.close(); });
  function dlPackJson() { saveFile("one-person-company-pack.json", JSON.stringify(packSetup().json, null, 2), "application/json"); }
  function dlPackMd() { saveFile("one-person-company-pack.md", packSetup().md, "text/markdown"); }
  $("pJson").addEventListener("click", function () { dlPackJson(); pstatus("Downloaded one-person-company-pack.json (20 bots).", true); });
  $("pMd").addEventListener("click", function () { dlPackMd(); pstatus("Downloaded one-person-company-pack.md (20 bots).", true); });
  $("pCopy").addEventListener("click", function () {
    copyText(packSetup().copy).then(function () { pstatus("Copied all 20 setups. Paste them one bot at a time.", true); toast("Pack copied"); }, function () { pstatus("Could not copy automatically. Download the .md file instead.", false); });
  });
  $("pAdd").addEventListener("click", function () {
    var added = 0;
    packBots.forEach(function (b) { if (!isMine(b.id)) { mine.push(b.id); added++; } });
    saveMine(); refreshMine();
    pstatus(added ? "Added " + added + " bots to My bots." : "All 20 are already in My bots.", true);
  });
  $("packOpen").addEventListener("click", function () { openPack(false); });
  $("heroPack").addEventListener("click", function () { openPack(false); });
  $("packJson").addEventListener("click", function () { dlPackJson(); toast("Pack .json downloaded"); });
  $("packMd").addEventListener("click", function () { dlPackMd(); toast("Pack .md downloaded"); });

  /* ---- projects, SEO, nav, misc ---- */
  function renderProjects() {
    var grid = $("projectGrid");
    S.projects.forEach(function (p) {
      grid.appendChild(GB.el("a", { class: "bot-card proj", href: p.url, target: "_blank", rel: "noopener" }, [
        GB.el("div", { class: "bc-top" }, [
          GB.avatar({ icon: p.icon }),
          GB.el("div", { style: "min-width:0" }, [GB.el("div", { class: "bc-name", text: p.name }), GB.el("div", { class: "host", text: p.host })])
        ]),
        GB.el("p", { class: "bc-blurb", text: p.blurb }),
        GB.el("span", { class: "go" }, [document.createTextNode("Open site "), GB.icon("i-external")])
      ]));
    });
  }
  function injectJsonLd() {
    var items = bots.map(function (b, i) { return { "@type": "ListItem", position: i + 1, name: b.name, description: b.tag }; });
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "Grok Bot directory", numberOfItems: items.length, itemListElement: items });
    document.head.appendChild(s);
  }
  function fillCounts() {
    document.querySelectorAll("[data-botcount]").forEach(function (e) { e.textContent = String(bots.length); });
    document.querySelectorAll("[data-catcount]").forEach(function (e) { e.textContent = String(S.categories.length); });
    document.querySelectorAll("[data-featcount]").forEach(function (e) { e.textContent = String(bots.filter(function (b) { return b.featured && !b.paused; }).length); });
  }
  function initNav() {
    var t = $("navToggle"), l = $("navLinks");
    function set(o) { l.classList.toggle("open", o); t.setAttribute("aria-expanded", o ? "true" : "false"); t.setAttribute("aria-label", o ? "Close menu" : "Open menu"); }
    t.addEventListener("click", function () { set(!l.classList.contains("open")); });
    l.addEventListener("click", function (e) { if (e.target.tagName === "A") set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".nav")) set(false); });
  }
  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { io.observe(e); });
  }
  function initSpy() {
    var links = {};
    document.querySelectorAll("[data-spy]").forEach(function (l) { links[l.getAttribute("data-spy")] = l; });
    var ids = Object.keys(links), cur = "";
    function pick() {
      var y = window.innerHeight * 0.35, best = "";
      ids.forEach(function (id) { var e = $(id); if (!e) return; var r = e.getBoundingClientRect(); if (r.top <= y && r.bottom > y) best = id; });
      if (best !== cur) {
        cur = best;
        ids.forEach(function (id) { links[id].classList.toggle("active", id === cur); if (id === cur) links[id].setAttribute("aria-current", "true"); else links[id].removeAttribute("aria-current"); });
      }
    }
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    pick();
  }
  function initCtas() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-cta]"); if (!a) return;
      if (window.GBContact) window.GBContact.preselect(a.getAttribute("data-service"), a.getAttribute("data-package"));
    });
  }
  function initBar() {
    var bar = $("mbar");
    if (!bar || !("IntersectionObserver" in window)) return;
    var hidden = {};
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { hidden[x.target.id] = x.isIntersecting; });
      bar.classList.toggle("off", hidden.contact || hidden.build);
    }, { threshold: 0.05 });
    ["contact", "build"].forEach(function (id) { var e = $(id); if (e) io.observe(e); });
  }

  $("yr").textContent = new Date().getFullYear();
  buildCats(); fillCounts(); renderOrg(); renderProjects(); injectJsonLd(); initNav(); initReveal(); initSpy(); initCtas(); initBar();
  renderGrid(true); refreshMine();
  window.addEventListener("hashchange", function () { route(false); });
  route(true);
})();
