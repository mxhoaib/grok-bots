/* Site rendering: bots roster, projects, nav, reveal animations. No dependencies. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var S = window.SITE;
  var GB = (window.GB = {});

  /* ---- tiny DOM helpers (text only, never innerHTML with user text) ---- */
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
  GB.catLabel = function (id) {
    for (var i = 0; i < S.categories.length; i++) if (S.categories[i].id === id) return S.categories[i].label;
    return "Other";
  };
  GB.safeImage = function (src) {
    return typeof src === "string" && src.length < 400000 &&
      /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src);
  };
  GB.avatar = function (bot) {
    var a = GB.el("div", { class: "avatar" });
    if (bot.accent) a.className += " accent";
    if (GB.safeImage(bot.image)) {
      var img = GB.el("img", { alt: "", width: "52", height: "52" });
      img.src = bot.image;
      a.appendChild(img);
    } else if (bot.emoji) {
      a.textContent = bot.emoji;
      a.style.background = "#f5f5f7";
    } else {
      a.appendChild(GB.icon(bot.icon || "i-chat"));
    }
    return a;
  };

  /* ---- bot card (used by roster, community and preview) ---- */
  GB.botCard = function (bot, opts) {
    opts = opts || {};
    var card = GB.el("article", { class: "bot-card" });
    if (bot.status === "paused") card.appendChild(GB.el("span", { class: "status-tag", text: "Paused" }));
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
        var b = GB.el("button", { type: "button", class: "btn btn-soft", "data-act": a.act, "data-id": bot.id || "" }, [GB.icon(a.icon), document.createTextNode(a.label)]);
        row.appendChild(b);
      });
      card.appendChild(row);
    }
    return card;
  };

  /* ---- roster ---- */
  var activeCat = "all", query = "";
  function activeBots() { return S.bots; }
  function renderTabs() {
    var wrap = document.getElementById("botTabs");
    var cats = [{ id: "all", label: "All" }].concat(S.categories);
    cats.forEach(function (c) {
      var n = c.id === "all" ? S.bots.filter(function (b) { return b.status !== "paused"; }).length
        : S.bots.filter(function (b) { return b.category === c.id && b.status !== "paused"; }).length;
      var t = GB.el("button", { type: "button", class: "tab", role: "tab", "aria-selected": c.id === activeCat ? "true" : "false", "data-cat": c.id }, [
        document.createTextNode(c.label), GB.el("small", { text: String(n) })
      ]);
      t.addEventListener("click", function () {
        activeCat = c.id;
        wrap.querySelectorAll(".tab").forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
        renderBots();
      });
      wrap.appendChild(t);
    });
  }
  function renderBots() {
    var grid = document.getElementById("botGrid");
    grid.textContent = "";
    var q = query.trim().toLowerCase();
    var list = activeBots().filter(function (b) {
      if (activeCat !== "all" && b.category !== activeCat) return false;
      if (!q) return true;
      return (b.name + " " + b.blurb + " " + GB.catLabel(b.category)).toLowerCase().indexOf(q) !== -1;
    });
    list.forEach(function (b) { grid.appendChild(GB.botCard(b)); });
    document.getElementById("botEmpty").hidden = list.length > 0;
  }
  function renderProjects() {
    var grid = document.getElementById("projectGrid");
    S.projects.forEach(function (p) {
      var a = GB.el("a", { class: "bot-card proj", href: p.url, target: "_blank", rel: "noopener" }, [
        GB.el("div", { class: "bc-top" }, [
          GB.avatar({ icon: p.icon }),
          GB.el("div", { style: "min-width:0" }, [GB.el("div", { class: "bc-name", text: p.name }), GB.el("div", { class: "host", text: p.host })])
        ]),
        GB.el("p", { class: "bc-blurb", text: p.blurb }),
        GB.el("span", { class: "go" }, [document.createTextNode("Open site "), GB.icon("i-external")])
      ]);
      grid.appendChild(a);
    });
  }
  function injectBotsJsonLd() {
    var items = S.bots.filter(function (b) { return b.status !== "paused"; }).map(function (b, i) {
      return { "@type": "ListItem", position: i + 1, item: { "@type": "SoftwareApplication", name: b.name, description: b.blurb, applicationCategory: GB.catLabel(b.category) } };
    });
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: "Shoaib's Grok Bots", numberOfItems: items.length, itemListElement: items });
    document.head.appendChild(s);
  }

  /* ---- nav ---- */
  function initNav() {
    var t = document.getElementById("navToggle"), l = document.getElementById("navLinks");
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
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { io.observe(e); });
  }


  /* ---- sticky section nav: highlight the section in view ---- */
  function initSpy() {
    var links = {};
    document.querySelectorAll("[data-spy]").forEach(function (l) { links[l.getAttribute("data-spy")] = l; });
    var ids = Object.keys(links), cur = "";
    function pick() {
      var y = window.innerHeight * 0.35, best = "";
      ids.forEach(function (id) {
        var e = document.getElementById(id); if (!e) return;
        var r = e.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) best = id;
      });
      if (best !== cur) {
        cur = best;
        ids.forEach(function (id) { links[id].classList.toggle("active", id === cur); if (id === cur) links[id].setAttribute("aria-current", "true"); else links[id].removeAttribute("aria-current"); });
      }
    }
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    pick();
  }
  /* ---- every CTA scrolls to the contact form and can preselect service / package ---- */
  function initCtas() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("[data-cta]");
      if (!a) return;
      if (window.GBContact) window.GBContact.preselect(a.getAttribute("data-service"), a.getAttribute("data-package"));
    });
  }
  /* ---- mobile bottom bar: hide where it would cover a form ---- */
  function initBar() {
    var bar = document.getElementById("mbar");
    if (!bar || !("IntersectionObserver" in window)) return;
    var hidden = {};
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { hidden[x.target.id] = x.isIntersecting; });
      bar.classList.toggle("off", hidden.contact || hidden.build);
    }, { threshold: 0.05 });
    ["contact", "build"].forEach(function (id) { var e = document.getElementById(id); if (e) io.observe(e); });
  }

  document.getElementById("yr").textContent = new Date().getFullYear();
  renderTabs(); renderBots(); renderProjects(); injectBotsJsonLd(); initNav(); initReveal(); initSpy(); initCtas(); initBar();
  document.getElementById("botSearch").addEventListener("input", function (e) { query = e.target.value; renderBots(); });
  document.getElementById("retiredNote").textContent = S.retiredNote || "";
})();
