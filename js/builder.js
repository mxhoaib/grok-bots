/* "Upload your own Grok Bot": builder form, live preview, localStorage gallery,
   JSON export/import. Everything stays in the visitor's browser. */
(function () {
  "use strict";
  var GB = window.GB, S = window.SITE;
  var KEY = "gbt.community.v1";
  var LIM = { name: 40, desc: 160, inst: 4000, routine: 600, skill: 40, skills: 12, emoji: 4, imgIn: 300 * 1024, imgOut: 150000, file: 700 * 1024, bots: 30 };
  var $ = function (id) { return document.getElementById(id); };
  var f = {
    form: $("botForm"), name: $("fName"), desc: $("fDesc"), cat: $("fCat"), emoji: $("fEmoji"), image: $("fImage"), clearImg: $("clearImage"),
    inst: $("fInst"), skill: $("fSkill"), addSkill: $("addSkill"), skillList: $("skillList"), routine: $("fRoutine"),
    status: $("formStatus"), preview: $("previewCard"), instText: $("instText"), imp: $("importFile")
  };
  var state = { skills: [], image: "" };
  var colors = ["#ff7a45", "#2e90fa", "#4caf8a", "#9a7bd8", "#e86a8a", "#f2b53f"];

  /* ---- helpers ---- */
  function clean(s, max, multiline) {
    s = String(s == null ? "" : s).replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, "");
    s = s.replace(/[\u202A-\u202E\u2066-\u2069]/g, "");
    return s.trim().slice(0, max);
  }
  function validCat(c) { return S.categories.some(function (x) { return x.id === c; }) ? c : "productivity"; }
  function newId() { return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function slug(s) { return (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "grok-bot").slice(0, 40); }
  function colorFor(name) { var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0; return colors[Math.abs(h) % colors.length]; }

  /* Normalise any object (form, import, storage) into a safe bot record. */
  function sanitize(o) {
    o = o && typeof o === "object" ? o : {};
    var skills = [];
    (Array.isArray(o.skills) ? o.skills : []).forEach(function (s) {
      s = clean(s, LIM.skill);
      if (s && skills.length < LIM.skills && skills.map(function (x) { return x.toLowerCase(); }).indexOf(s.toLowerCase()) === -1) skills.push(s);
    });
    var name = clean(o.name, LIM.name);
    var bot = {
      id: typeof o.id === "string" && /^[a-z0-9]{3,30}$/.test(o.id) ? o.id : newId(),
      name: name,
      description: clean(o.description, LIM.desc),
      category: validCat(o.category),
      emoji: clean(o.emoji, LIM.emoji),
      image: GB.safeImage(o.image) && o.image.length <= LIM.imgOut ? o.image : "",
      instructions: clean(o.instructions, LIM.inst, true),
      skills: skills,
      routines: clean(o.routines, LIM.routine, true),
      created: typeof o.created === "number" ? o.created : Date.now()
    };
    bot.color = colorFor(name || "bot");
    return bot;
  }
  function validate(bot) {
    var e = {};
    if (bot.name.length < 2) e.name = "Give your bot a name (2 to 40 characters).";
    if (bot.description.length < 10) e.desc = "Add a short description (at least 10 characters).";
    if (bot.instructions.length < 20) e.inst = "Instructions need at least 20 characters so the bot has a clear job.";
    return e;
  }
  function showErrors(e) {
    [["name", "eName", f.name], ["desc", "eDesc", f.desc], ["inst", "eInst", f.inst]].forEach(function (p) {
      $(p[1]).textContent = e[p[0]] || "";
      if (e[p[0]]) p[2].setAttribute("aria-invalid", "true"); else p[2].removeAttribute("aria-invalid");
    });
  }
  function say(msg, ok) { f.status.textContent = msg; f.status.className = "status " + (ok ? "ok" : "bad"); }

  function readForm() {
    return sanitize({
      name: f.name.value, description: f.desc.value, category: f.cat.value, emoji: f.emoji.value, image: state.image,
      instructions: f.inst.value, skills: state.skills, routines: f.routine.value, id: "tmp0"
    });
  }

  /* ---- storage ---- */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(sanitize).filter(function (b) { return b.name; }) : [];
    } catch (e) { return []; }
  }
  function save(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
  }

  /* ---- render ---- */
  function renderSkills() {
    f.skillList.textContent = "";
    state.skills.forEach(function (s, i) {
      var b = GB.el("button", { type: "button", "aria-label": "Remove skill " + s }, [GB.icon("i-x")]);
      b.addEventListener("click", function () { state.skills.splice(i, 1); renderSkills(); renderPreview(); });
      f.skillList.appendChild(GB.el("li", null, [GB.el("span", { text: s }), b]));
    });
  }
  function renderPreview() {
    var b = readForm();
    var shown = {
      name: b.name || "Your bot's name", blurb: b.description || "A short description of what your bot does will show here.",
      category: b.category, emoji: b.emoji, image: b.image, skills: b.skills, color: b.name ? b.color : "#a0a0a8", icon: "i-spark"
    };
    f.preview.replaceWith((f.preview = (function () { var c = GB.botCard(shown); c.id = "previewCard"; c.className += " preview-card"; return c; })()));
    f.instText.textContent = b.instructions || "Your instructions will show here.";
    $("cDesc").textContent = f.desc.value.length + "/" + LIM.desc;
    $("cInst").textContent = f.inst.value.length + "/" + LIM.inst;
    if (f.form.querySelector("[aria-invalid=true]")) showErrors(validate(b));
  }
  var pendingDelete = null;
  function renderCommunity() {
    var grid = $("communityGrid"), arr = load();
    grid.textContent = "";
    $("communityEmpty").hidden = arr.length > 0;
    arr.slice().reverse().forEach(function (b) {
      var card = GB.botCard({ id: b.id, name: b.name, blurb: b.description, category: b.category, emoji: b.emoji, image: b.image, skills: b.skills, instructions: b.instructions, routines: b.routines, color: b.color, icon: "i-spark" },
        { details: true, actions: [{ act: "download", icon: "i-download", label: "Download" }, { act: pendingDelete === b.id ? "confirm-delete" : "delete", icon: "i-trash", label: pendingDelete === b.id ? "Confirm delete" : "Delete" }] });
      card.setAttribute("data-bot", b.id);
      grid.appendChild(card);
    });
  }

  /* ---- download / import ---- */
  function toFile(b) {
    return { format: "grok-bot", version: 1, name: b.name, description: b.description, category: b.category, emoji: b.emoji, image: b.image,
      instructions: b.instructions, skills: b.skills, routines: b.routines, exportedFrom: "Shoaib's Grok Bot Team builder" };
  }
  function download(b) {
    var blob = new Blob([JSON.stringify(toFile(b), null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = slug(b.name) + ".grokbot.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function fillForm(b) {
    f.name.value = b.name; f.desc.value = b.description; f.cat.value = b.category; f.emoji.value = b.emoji;
    f.inst.value = b.instructions; f.routine.value = b.routines;
    state.skills = b.skills.slice(); state.image = b.image; f.clearImg.hidden = !b.image; f.image.value = "";
    renderSkills(); renderPreview();
  }

  /* ---- image: validate, downscale to 160px (also strips any embedded data) ---- */
  function handleImage(file) {
    $("eImage").textContent = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { $("eImage").textContent = "Use a PNG, JPG, WebP or GIF image."; f.image.value = ""; return; }
    if (file.size > LIM.imgIn) { $("eImage").textContent = "That image is over 300 KB. Pick a smaller one."; f.image.value = ""; return; }
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas"); c.width = c.height = 160;
      var ctx = c.getContext("2d"), s = Math.min(img.width, img.height) || 1;
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      URL.revokeObjectURL(url);
      var out = c.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.85);
      if (!GB.safeImage(out) || out.length > LIM.imgOut) out = c.toDataURL("image/jpeg", 0.7);
      if (!GB.safeImage(out) || out.length > LIM.imgOut) { $("eImage").textContent = "Could not shrink that image enough. Try another."; return; }
      state.image = out; f.clearImg.hidden = false; renderPreview();
    };
    img.onerror = function () { URL.revokeObjectURL(url); $("eImage").textContent = "That file could not be read as an image."; f.image.value = ""; };
    img.src = url;
  }

  /* ---- events ---- */
  S.categories.forEach(function (c) { f.cat.appendChild(GB.el("option", { value: c.id, text: c.label })); });
  f.cat.value = "productivity";
  ["input", "change"].forEach(function (ev) {
    [f.name, f.desc, f.cat, f.emoji, f.inst, f.routine].forEach(function (i) { i.addEventListener(ev, renderPreview); });
  });
  function addSkill() {
    var s = clean(f.skill.value, LIM.skill), err = $("eSkill");
    err.textContent = "";
    if (!s) return;
    if (state.skills.length >= LIM.skills) { err.textContent = "You can add up to " + LIM.skills + " skills."; return; }
    if (state.skills.map(function (x) { return x.toLowerCase(); }).indexOf(s.toLowerCase()) !== -1) { err.textContent = "That skill is already in the list."; return; }
    state.skills.push(s); f.skill.value = ""; renderSkills(); renderPreview(); f.skill.focus();
  }
  f.addSkill.addEventListener("click", addSkill);
  f.skill.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addSkill(); } });
  f.image.addEventListener("change", function () { handleImage(f.image.files[0]); });
  f.clearImg.addEventListener("click", function () { state.image = ""; f.image.value = ""; f.clearImg.hidden = true; renderPreview(); });

  f.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var b = readForm(), errs = validate(b);
    showErrors(errs);
    if (Object.keys(errs).length) { say("Please fix the highlighted fields.", false); var first = f.form.querySelector("[aria-invalid=true]"); if (first) first.focus(); return; }
    var arr = load();
    if (arr.length >= LIM.bots) { say("You have " + LIM.bots + " saved bots, the maximum. Delete one first.", false); return; }
    b.id = newId();
    arr.push(b);
    if (!save(arr)) { say("Could not save: your browser blocked local storage or it is full. Use Download .json instead.", false); return; }
    say("Saved \u201C" + b.name + "\u201D to this browser. See it in Community bots below.", true);
    fillForm(sanitize({ category: f.cat.value }));
    f.name.value = ""; showErrors({});
    renderCommunity();
  });
  $("dlBtn").addEventListener("click", function () {
    var b = readForm(), errs = validate(b);
    showErrors(errs);
    if (Object.keys(errs).length) { say("Fill in the name, description and instructions before downloading.", false); return; }
    download(b); say("Downloaded " + slug(b.name) + ".grokbot.json", true);
  });
  $("resetBtn").addEventListener("click", function () { fillForm(sanitize({})); showErrors({}); $("eSkill").textContent = ""; $("eImage").textContent = ""; say("", true); });

  $("communityGrid").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var id = btn.getAttribute("data-id"), act = btn.getAttribute("data-act"), arr = load();
    var b = arr.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    if (act === "download") download(b);
    else if (act === "delete") { pendingDelete = id; renderCommunity(); setTimeout(function () { if (pendingDelete === id) { pendingDelete = null; renderCommunity(); } }, 4000); }
    else if (act === "confirm-delete") { pendingDelete = null; save(arr.filter(function (x) { return x.id !== id; })); renderCommunity(); say("Deleted \u201C" + b.name + "\u201D.", true); }
  });

  f.imp.addEventListener("change", function () {
    var file = f.imp.files[0], err = $("eImport");
    err.textContent = "";
    if (!file) return;
    if (file.size > LIM.file) { err.textContent = "That file is too large for a bot file."; f.imp.value = ""; return; }
    var r = new FileReader();
    r.onload = function () {
      try {
        var o = JSON.parse(String(r.result));
        if (!o || typeof o !== "object" || Array.isArray(o) || o.format !== "grok-bot") throw new Error("format");
        var b = sanitize(o), errs = validate(b);
        if (!b.name) throw new Error("name");
        fillForm(b); showErrors({});
        say(Object.keys(errs).length ? "Imported, but some fields are incomplete. Fix them, then save." : "Imported \u201C" + b.name + "\u201D into the form. Press Save to add it to your gallery.", !Object.keys(errs).length);
        f.form.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (x) { err.textContent = "That does not look like a Grok Bot .json file from this builder."; }
      f.imp.value = "";
    };
    r.onerror = function () { err.textContent = "Could not read that file."; };
    r.readAsText(file);
  });

  /* Let the directory's "Edit in builder" button load a bot into the form. */
  window.GBBuilder = {
    load: function (o) {
      var b = sanitize(o);
      fillForm(b); showErrors({});
      say("Loaded \u201C" + b.name + "\u201D from the directory. Edit it, then press Save to add it to your gallery.", true);
      var sec = document.getElementById("build");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  renderPreview(); renderCommunity();
})();
