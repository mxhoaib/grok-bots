/* Weekly rotating offer bar.
   Edit DISCOUNT_PERCENT and the OFFERS array below. The bar picks one offer
   per ISO week (Asia/Dubai, Monday–Sunday) with:
     OFFERS[(isoWeek - 1) % OFFERS.length]
   Times are computed from UTC with a fixed Dubai offset (UTC+4, no DST), so
   the Sunday 23:59:59 Dubai deadline is the same instant in every time zone.
   When the countdown hits zero, the next week's offer starts automatically.
   Offers are honest: no fake stock, no fake reset timers, no invented prices.
*/
(function () {
  "use strict";

  var DISCOUNT_PERCENT = 20;
  var DUBAI_OFFSET_MS = 4 * 60 * 60 * 1000;
  var STORAGE_PREFIX = "gb-offer-hide:";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* Each item needs: id, kind (short chip label), label (used in the CTA
     prefill, e.g. "20% off"), and text (the sentence shown in the bar). */
  var OFFERS = [
    {
      id: "sale",
      kind: "SALE",
      chip: "SALE",
      label: function () { return DISCOUNT_PERCENT + "% off"; },
      text: function () { return DISCOUNT_PERCENT + "% off any custom bot team booked this week"; }
    },
    {
      id: "bonus",
      kind: "BONUS",
      chip: "BONUS",
      label: function () { return "Free extra bot"; },
      text: function () { return "Free extra bot added to any Bot team or Full automation package booked this week"; }
    },
    {
      id: "launch",
      kind: "COUNTDOWN TO LOWER PRICE",
      chip: "LAUNCH",
      label: function () { return "Launch pricing"; },
      text: function () { return "Launch pricing: book a free consultation before Sunday to lock this week's rate"; }
    }
  ];

  var nowFn = function () { return Date.now(); };
  var announceBucket = null;
  var timer = null;

  function currentMs() { return nowFn(); }

  /* Treat a UTC timestamp as Dubai wall-clock by shifting +4h, then read UTC fields. */
  function dubaiParts(ms) {
    var d = new Date(ms + DUBAI_OFFSET_MS);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth(),
      d: d.getUTCDate(),
      dow: d.getUTCDay(),
      h: d.getUTCHours(),
      min: d.getUTCMinutes(),
      s: d.getUTCSeconds()
    };
  }

  /* Dubai Y-M-D (d = day of month) 00:00:00 as a UTC epoch. */
  function dubaiMidnightUtc(y, m, d) {
    return Date.UTC(y, m, d) - DUBAI_OFFSET_MS;
  }

  function addDays(y, m, d, n) {
    var dt = new Date(Date.UTC(y, m, d + n));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
  }

  /* ISO week (Mon–Sun) for a Dubai calendar date. Year is the ISO week-year. */
  function isoWeekFromYmd(y, m, d) {
    var date = new Date(Date.UTC(y, m, d));
    var dow = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dow);
    var isoYear = date.getUTCFullYear();
    var jan4 = new Date(Date.UTC(isoYear, 0, 4));
    var jan4dow = jan4.getUTCDay() || 7;
    var week1Mon = new Date(jan4);
    week1Mon.setUTCDate(jan4.getUTCDate() - (jan4dow - 1));
    var week = Math.round((date - week1Mon) / 604800000) + 1;
    return { year: isoYear, week: week };
  }

  function weekLabel(mon, sun) {
    if (mon.y === sun.y && mon.m === sun.m) {
      return "week of " + MONTHS[mon.m] + " " + mon.d + "-" + sun.d + ", " + sun.y;
    }
    if (mon.y === sun.y) {
      return "week of " + MONTHS[mon.m] + " " + mon.d + "-" + MONTHS[sun.m] + " " + sun.d + ", " + sun.y;
    }
    return "week of " + MONTHS[mon.m] + " " + mon.d + ", " + mon.y + "-" + MONTHS[sun.m] + " " + sun.d + ", " + sun.y;
  }

  function pad(n) {
    n = Math.max(0, n);
    return (n < 10 ? "0" : "") + n;
  }

  function remainParts(ms) {
    if (ms < 0) ms = 0;
    var s = Math.floor(ms / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return { d: d, h: h, m: m, s: s };
  }

  function compute(ms) {
    var p = dubaiParts(ms);
    var daysSinceMon = (p.dow + 6) % 7;
    var mon = addDays(p.y, p.m, p.d, -daysSinceMon);
    var sun = addDays(mon.y, mon.m, mon.d, 6);
    var weekEnd = dubaiMidnightUtc(sun.y, sun.m, sun.d) + (23 * 3600 + 59 * 60 + 59) * 1000 + 999;
    if (ms > weekEnd) {
      return compute(weekEnd + 1);
    }
    var iso = isoWeekFromYmd(p.y, p.m, p.d);
    var offer = OFFERS[(iso.week - 1) % OFFERS.length];
    var label = offer.label();
    var text = offer.text();
    var range = weekLabel(mon, sun);
    var key = iso.year + "-W" + pad(iso.week);
    return {
      isoWeek: iso.week,
      isoYear: iso.year,
      weekKey: key,
      weekLabel: range,
      monday: mon,
      sunday: sun,
      offerId: offer.id,
      offerKind: offer.kind,
      offerChip: offer.chip || offer.kind,
      offerText: text,
      offerLabel: label,
      ctaPrefill: "Offer: " + label + ", " + range,
      weekEnd: weekEnd,
      remaining: Math.max(0, weekEnd - ms)
    };
  }

  function storageKey(state) { return STORAGE_PREFIX + state.weekKey; }

  function isDismissed(state) {
    try { return localStorage.getItem(storageKey(state)) === "1"; } catch (e) { return false; }
  }

  function dismiss(state) {
    try { localStorage.setItem(storageKey(state), "1"); } catch (e) { /* private mode */ }
  }

  function $(id) { return document.getElementById(id); }

  function syncSticky() {
    var wrap = document.querySelector(".nav-wrap");
    var bar = $("offerBar");
    var shown = bar && !bar.hidden;
    document.documentElement.classList.toggle("has-offer", !!shown);
    var h = wrap ? Math.round(wrap.getBoundingClientRect().height) : 88;
    document.documentElement.style.setProperty("--sticky-h", h + "px");
  }

  function applyOffer(state) {
    var kind = $("offerKind"), copy = $("offerCopy"), packText = $("packOfferText"), pack = $("packOffer");
    if (kind) {
      kind.textContent = state.offerChip || state.offerKind;
      kind.setAttribute("title", state.offerKind);
    }
    if (copy) copy.textContent = state.offerText;
    if (packText) packText.textContent = state.offerText;
    if (pack) pack.hidden = false;
  }

  function paintCount(state) {
    var r = remainParts(state.remaining);
    var map = { cdD: pad(r.d), cdH: pad(r.h), cdM: pad(r.m), cdS: pad(r.s) };
    Object.keys(map).forEach(function (id) {
      var el = $(id);
      if (el && el.textContent !== map[id]) el.textContent = map[id];
    });
  }

  function announce(state, force) {
    var live = $("offerLive");
    if (!live) return;
    var bucket = Math.floor(state.remaining / 60000);
    if (!force && bucket === announceBucket) return;
    announceBucket = bucket;
    var r = remainParts(state.remaining);
    var parts = [];
    if (r.d) parts.push(r.d + (r.d === 1 ? " day" : " days"));
    if (r.h) parts.push(r.h + (r.h === 1 ? " hour" : " hours"));
    if (!r.d && r.m) parts.push(r.m + (r.m === 1 ? " minute" : " minutes"));
    if (!parts.length) parts.push("less than a minute");
    live.textContent = "This week's offer: " + state.offerText + ". " + parts.join(" ") + " remaining. Ends Sunday 23:59 Dubai time.";
  }

  function applyCta(line) {
    if (window.GBContact && typeof GBContact.setOffer === "function") {
      GBContact.setOffer(line);
    } else {
      var msg = $("cMsg");
      if (msg && msg.value.indexOf("Offer:") === -1) {
        msg.value = line + (msg.value ? "\n\n" + msg.value : "\n\n");
        var cc = $("ccMsg");
        if (cc) cc.textContent = msg.value.length + "/1200";
      }
    }
  }

  function setBarVisible(show) {
    var bar = $("offerBar");
    if (!bar) return;
    bar.hidden = !show;
    syncSticky();
  }

  function refresh() {
    var state = compute(currentMs());
    var hide = isDismissed(state);
    applyOffer(state);
    paintCount(state);
    setBarVisible(!hide);
    if (!hide) announce(state, announceBucket === null);
    window.GBOffers._state = state;
    return state;
  }

  function onClaim(ev) {
    var a = ev.target.closest(".js-claim-offer");
    if (!a) return;
    var state = compute(currentMs());
    applyCta(state.ctaPrefill);
  }

  function onClose() {
    var state = compute(currentMs());
    dismiss(state);
    setBarVisible(false);
    var terms = $("offerTerms");
    var btn = $("offerTermsBtn");
    if (terms) terms.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function onTerms() {
    var terms = $("offerTerms");
    var btn = $("offerTermsBtn");
    if (!terms || !btn) return;
    var open = terms.hidden;
    terms.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function init() {
    var bar = $("offerBar");
    if (!bar) return;
    document.addEventListener("click", onClaim);
    var close = $("offerClose");
    if (close) close.addEventListener("click", onClose);
    var termsBtn = $("offerTermsBtn");
    if (termsBtn) termsBtn.addEventListener("click", onTerms);
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var terms = $("offerTerms");
      var btn = $("offerTermsBtn");
      if (terms && !terms.hidden) {
        terms.hidden = true;
        if (btn) btn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", function (e) {
      var terms = $("offerTerms");
      var btn = $("offerTermsBtn");
      if (!terms || terms.hidden) return;
      if (e.target.closest("#offerTerms") || e.target.closest("#offerTermsBtn")) return;
      terms.hidden = true;
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
    window.addEventListener("resize", syncSticky);
    refresh();
    if (timer) clearInterval(timer);
    timer = setInterval(refresh, 1000);
  }

  window.GBOffers = {
    DISCOUNT_PERCENT: DISCOUNT_PERCENT,
    OFFERS: OFFERS,
    setNow: function (v) {
      if (typeof v === "function") nowFn = v;
      else if (typeof v === "number") nowFn = function () { return v; };
      else nowFn = function () { return Date.now(); };
      announceBucket = null;
    },
    now: function () { return currentMs(); },
    compute: compute,
    getState: function () { return compute(currentMs()); },
    refresh: refresh,
    dismiss: function () { onClose(); },
    isDismissed: function () { return isDismissed(compute(currentMs())); },
    storageKey: function (state) { return storageKey(state || compute(currentMs())); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
