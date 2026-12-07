/* Contact form: validates, then opens a pre-filled mailto: to info@d3ddd.com.
   No backend and no external form service. Nothing is stored. */
(function () {
  "use strict";
  var TO = "info@d3ddd.com";
  var SERVICES = ["Custom Grok Bot team build", "AI sales and lead-gen bots", "Social media and content bots", "AI websites and web apps", "Workflow automation", "Not sure yet"];
  var PACKAGES = ["Not sure yet", "Starter bot", "Bot team", "Full automation"];
  var BUDGETS = ["Not sure yet", "Under $1,000", "$1,000 to $3,000", "$3,000 to $10,000", "$10,000 or more"];
  var $ = function (id) { return document.getElementById(id); };
  var f = { form: $("contactForm"), name: $("cName"), email: $("cEmail"), company: $("cCompany"), service: $("cService"), pack: $("cPackage"), budget: $("cBudget"), msg: $("cMsg") };
  if (!f.form) return;

  function fill(sel, list) {
    list.forEach(function (v) { var o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
  }
  fill(f.service, SERVICES); fill(f.pack, PACKAGES); fill(f.budget, BUDGETS);
  f.service.value = "Not sure yet";

  function clean(s, max, multi) {
    s = String(s == null ? "" : s).replace(multi ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, "");
    s = s.replace(/[\u202A-\u202E\u2066-\u2069]/g, "");
    return s.trim().slice(0, max);
  }
  var EMAIL = /^[^\s@<>()\[\]\\,;:"]+@[^\s@<>()\[\]\\,;:"]+\.[A-Za-z]{2,}$/;

  function read() {
    return {
      name: clean(f.name.value, 80), email: clean(f.email.value, 120), company: clean(f.company.value, 100),
      service: f.service.value, pack: f.pack.value, budget: f.budget.value, message: clean(f.msg.value, 1200, true)
    };
  }
  function validate(v) {
    var e = {};
    if (v.name.length < 2) e.name = "Please enter your name.";
    if (!EMAIL.test(v.email)) e.email = "Please enter a valid email address.";
    if (v.message.length < 10) e.msg = "Tell us a little about what you need (at least 10 characters).";
    return e;
  }
  function show(e) {
    [["name", "ecName", f.name], ["email", "ecEmail", f.email], ["msg", "ecMsg", f.msg]].forEach(function (p) {
      $(p[1]).textContent = e[p[0]] || "";
      if (e[p[0]]) p[2].setAttribute("aria-invalid", "true"); else p[2].removeAttribute("aria-invalid");
    });
  }
  function subject(v) {
    var s = "Quote request: " + v.service + (v.pack !== "Not sure yet" ? " (" + v.pack + ")" : "") + " - " + v.name;
    if (window.GBContact.offerLine) s += " — " + window.GBContact.offerLine;
    return s;
  }
  function body(v) {
    return [
      "Name: " + v.name,
      "Email: " + v.email,
      "Company: " + (v.company || "-"),
      "Service of interest: " + v.service,
      "Starting point: " + v.pack,
      "Budget range: " + v.budget,
      "",
      "Message:",
      v.message.replace(/\r?\n/g, "\r\n"),
      "",
      "Sent from https://mxhoaib.github.io/grok-bots/"
    ].join("\r\n");
  }
  function mailto(v) { return "mailto:" + TO + "?subject=" + encodeURIComponent(subject(v)) + "&body=" + encodeURIComponent(body(v)); }
  function plain(v) { return "To: " + TO + "\r\nSubject: " + subject(v) + "\r\n\r\n" + body(v); }

  /* Exposed so every CTA on the page can preselect a service / starting point. */
  window.GBContact = {
    offerLine: "",
    preselect: function (service, pack) {
      if (service && SERVICES.indexOf(service) !== -1) f.service.value = service;
      if (pack && PACKAGES.indexOf(pack) !== -1) f.pack.value = pack;
    },
    setOffer: function (line) {
      this.offerLine = line || "";
      if (!this.offerLine) return;
      var cur = f.msg.value;
      if (cur.indexOf("Offer:") === -1) {
        f.msg.value = this.offerLine + (cur ? "\n\n" + cur : "\n\n");
        $("ccMsg").textContent = f.msg.value.length + "/1200";
      }
    },
    build: function () { var v = read(); return { values: v, errors: validate(v), url: mailto(v) }; }
  };

  f.msg.addEventListener("input", function () {
    $("ccMsg").textContent = f.msg.value.length + "/1200";
    if (f.msg.getAttribute("aria-invalid")) show(validate(read()));
  });
  [f.name, f.email].forEach(function (i) { i.addEventListener("input", function () { if (i.getAttribute("aria-invalid")) show(validate(read())); }); });

  f.form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = read(), errs = validate(v);
    show(errs);
    if (Object.keys(errs).length) {
      var first = f.form.querySelector("[aria-invalid=true]"); if (first) first.focus();
      return;
    }
    var url = mailto(v), link = $("mailtoLink");
    link.href = url;
    $("fbText").value = plain(v);
    $("copyStatus").textContent = "";
    $("fallback").hidden = false;
    $("sendStatus").textContent = url.length > 2000
      ? "Your message is long, so your email app may not accept it. Use Copy message below."
      : "Your email app should open now, with the message ready to send.";
    try { link.click(); } catch (x) { /* fallback panel is already visible */ }
    $("fallback").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  $("copyBtn").addEventListener("click", function () {
    var t = $("fbText"), st = $("copyStatus");
    function done(ok) { st.textContent = ok ? "Copied. Paste it into an email to " + TO + "." : "Could not copy automatically. Select the text and copy it."; st.className = "status " + (ok ? "ok" : "bad"); }
    function legacy() { t.focus(); t.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) {} done(ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(function () { done(true); }, legacy);
    else legacy();
  });
})();
