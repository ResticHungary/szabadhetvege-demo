/* Szabad Hétvége, v19: nyelvváltó (magyar, angol, német).
   A nyelv sorrendje: ?lang= a címben > a korábbi választás (localStorage) > a böngésző nyelve (navigator.languages) > magyar.
   A felület szövegeit a szótár (i18n-szotar.js) fordítja: a kirajzolt szövegcsomópontokat és néhány attribútumot
   (placeholder, title, aria-label, alt, gomb-value) PONTOS egyezés vagy minta alapján írja át, textContent/nodeValue útján,
   tehát HTML-t soha nem szúr be. Magyar nyelven semmihez nem nyúl.
   A szállásadói szövegek (leírás, egységek, extrák) gépi fordítása külön út: I18N.host(...), I18N.mtNote(...).
   Ennek a fájlnak a data.js ELŐTT kell betöltődnie (a dátum- és pénzformátum a SH_LANG-ból dolgozik). */
(function (root) {
  "use strict";
  var LANGS = ["hu", "en", "de"], KEY = "szabad-hetvege-nyelv", HKEY = "szabad-hetvege-weboldal-v2:forditasok";
  var NAMES = { hu: "Magyar", en: "English", de: "Deutsch" };
  var doc = root.document;
  function ok(v) { return LANGS.indexOf(v) >= 0 ? v : null; }
  function fromUrl() { try { return ok(new URLSearchParams(root.location.search).get("lang")); } catch (e) { return null; } }
  function fromStore() { try { return ok(root.localStorage.getItem(KEY)); } catch (e) { return null; } }
  function remember(v) { try { root.localStorage.setItem(KEY, v); return true; } catch (e) { return false; } }
  function fromBrowser() {
    try {
      var a = root.navigator.languages && root.navigator.languages.length ? root.navigator.languages : [root.navigator.language];
      for (var i = 0; i < a.length; i++) { var b = ok(String(a[i] || "").toLowerCase().slice(0, 2)); if (b) return b; }
    } catch (e) { /* nincs navigator */ }
    return "hu";
  }
  var urlLang = fromUrl(), stLang = fromStore();
  var L = urlLang || stLang || fromBrowser();
  var SOURCE = urlLang ? "url" : stLang ? "tar" : "bongeszo";
  if (urlLang) remember(urlLang);
  root.SH_LANG = L;
  if (doc && doc.documentElement) { doc.documentElement.setAttribute("lang", L); doc.documentElement.setAttribute("data-lang-forras", SOURCE); }

  var DICT = (root.I18N_DICT && root.I18N_DICT[L]) || {};
  var PAT = (root.I18N_PAT && root.I18N_PAT[L]) || [];
  var hasOwn = Object.prototype.hasOwnProperty;

  /* ---------- felületi szövegek ---------- */
  function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function lookup(t) {
    if (!t) return null;
    if (hasOwn.call(DICT, t)) return DICT[t];
    for (var i = 0; i < PAT.length; i++) {
      var m = PAT[i][0].exec(t);
      if (m) { var r = PAT[i][1]; return typeof r === "function" ? r(m, lookupOr) : t.replace(PAT[i][0], r); }
    }
    return null;
  }
  function lookupOr(t) { var n = norm(t), r = lookup(n); return r == null ? t : r; }
  /* t(): kód is hívhatja, pl. üzenetekhez; ismeretlen szövegnél az eredetit adja vissza */
  function t(s) { if (L === "hu") return s; var n = norm(s), r = lookup(n); if (r == null) return s; var lead = /^\s*/.exec(s)[0], tail = /\s*$/.exec(s)[0]; return lead + r + tail; }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, TEMPLATE: 1 };
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var lastSet = typeof WeakMap === "function" ? new WeakMap() : null;
  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP_TAGS[e.tagName] || e.hasAttribute("data-i18n-skip") || e.isContentEditable) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.nodeValue; if (!v || !/[^\s\d.,:;()+\-–—/%€]/.test(v)) return;
    if (lastSet && lastSet.get(n) === v) return;
    var p = n.parentNode; if (!p || p.nodeType !== 1 || skipEl(p)) return;
    var r = fxAdd(t(v)); if (r !== v) { n.nodeValue = r; if (lastSet) lastSet.set(n, r); }
  }
  /* tájékoztató €-érték egy önálló Ft-összeg mellé (pl. „38 000 Ft”, „38 000 Ft / night”); a Ft-összeg maga változatlan */
  var MONEY = /^(\s*[-+]?\d{1,3}(?:[   ]\d{3})*)[  ]Ft(\s*(?:\/\s*\S.{0,24})?\s*)$/;
  function fxOn() { if (L === "hu") return false; try { return !/(beallitasok|moderacio)\.html$/.test(root.location.pathname); } catch (e) { return false; } }
  function fxAdd(s) {
    if (!fxOn()) return s;
    var m = MONEY.exec(s); if (!m) return s;
    var huf = +m[1].replace(/[^\d-]/g, "");
    return m[1] + " Ft (" + fxText(huf) + ")" + m[2];
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), mark = "data-i18n-" + a;
      if (el.getAttribute(mark) === v) continue;
      var r = t(v); if (r !== v) { el.setAttribute(a, r); el.setAttribute(mark, r); }
      else if (a === "alt" && L !== "hu" && /[áéíóöőúüű]/i.test(v) && !el.hasAttribute("lang")) el.setAttribute("lang", "hu"); /* le nem fordított magyar képleírás */
    }
    if (el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type) && el.value) { var r2 = t(el.value); if (r2 !== el.value) el.value = r2; }
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { doText(node); return; }
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1) { if (skipEl(node)) return; doAttrs(node); }
    var tw = doc.createTreeWalker(node, 5 /* SHOW_ELEMENT | SHOW_TEXT */, {
      acceptNode: function (x) {
        if (x.nodeType === 1) return SKIP_TAGS[x.tagName] || x.hasAttribute("data-i18n-skip") || x.isContentEditable ? 2 /* REJECT: a részfát is */ : 1;
        return 1;
      }
    });
    var x, texts = [], els = [];
    while ((x = tw.nextNode())) { if (x.nodeType === 3) texts.push(x); else els.push(x); }
    els.forEach(doAttrs); texts.forEach(doText);
  }
  var started = false;
  function start() {
    if (started || L === "hu" || !doc) return; started = true;
    walk(doc.documentElement);
    if (typeof MutationObserver !== "function") return;
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === "childList") { for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
        else if (m.type === "characterData") doText(m.target);
        else if (m.type === "attributes" && m.target.nodeType === 1 && !skipEl(m.target)) doAttrs(m.target);
      }
    }).observe(doc.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- saját cím nyelvenként, hreflang ---------- */
  function urlFor(lang) {
    try { var u = new URL(root.location.href); u.searchParams.set("lang", lang); return u.toString(); } catch (e) { return "?lang=" + lang; }
  }
  function links() {
    var head = doc.head || doc.getElementsByTagName("head")[0]; if (!head) return;
    LANGS.concat(["x-default"]).forEach(function (h) {
      var l = head.querySelector('link[rel="alternate"][hreflang="' + h + '"]');
      if (!l) { l = doc.createElement("link"); l.rel = "alternate"; l.hreflang = h; head.appendChild(l); }
      l.href = urlFor(h === "x-default" ? "hu" : h);
    });
  }
  /* ---------- nyelvválasztó ---------- */
  function selector() {
    if (doc.getElementById("lang-select")) return;
    var slot = doc.getElementById("lang-slot");
    if (!slot) { var hd = doc.querySelector("header"); if (!hd) return; slot = doc.createElement("span"); slot.id = "lang-slot"; (hd.querySelector(".wrap") || hd).appendChild(slot); }
    slot.setAttribute("data-i18n-skip", "");
    var lab = doc.createElement("label"); lab.className = "langsel";
    var sr = doc.createElement("span"); sr.className = "langsel-t"; sr.textContent = { hu: "Nyelv", en: "Language", de: "Sprache" }[L];
    var s = doc.createElement("select"); s.id = "lang-select"; s.setAttribute("aria-label", "Nyelv / Language / Sprache");
    LANGS.forEach(function (k) { var o = doc.createElement("option"); o.value = k; o.textContent = NAMES[k]; o.lang = k; if (k === L) o.selected = true; s.appendChild(o); });
    s.addEventListener("change", function () { var v = ok(s.value); if (!v) return; remember(v); root.location.href = urlFor(v); });
    lab.appendChild(sr); lab.appendChild(s); slot.appendChild(lab);
    var st = doc.createElement("style");
    st.textContent = ".langsel{display:inline-flex;align-items:center;gap:6px;font-size:.86rem;white-space:nowrap}.langsel select{font:inherit;padding:3px 6px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit;max-width:7.5em}.langsel select option{color:#17221D;background:#fff}.langsel-t{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
      ".mt-note{margin:6px 0 10px;font-size:.88rem}.mt-note>summary{cursor:pointer;color:var(--muted, #56635B)}.mt-note .mt-orig{margin:6px 0 0;padding:8px 10px;border-left:3px solid var(--line, #D3DBD2)}.mt-note .mt-orig p{margin:0 0 6px}" +
      ".mt-none{font-size:.88rem;color:var(--muted, #56635B);margin:4px 0 10px}.fx-note{font-size:.86rem;padding:6px 16px;text-align:center;background:var(--warn-soft, var(--warn-bg, #F7ECD3));color:var(--ink, #17221D)}";
    (doc.head || doc.documentElement).appendChild(st);
  }
  /* ---------- tájékoztató pénz-átváltás (a szállásadó pénzneme marad) ---------- */
  var FX = { cur: "EUR", rate: 400, assumed: true }; /* demó-árfolyam, FELTÉTELEZÉS: 1 EUR = 400 Ft; nem élő árfolyam */
  function fxText(huf) {
    var e = Math.round((+huf || 0) / FX.rate);
    if (L === "de") return "≈ " + String(e).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €";
    return "≈ €" + String(e).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function fxBanner() {
    if (!fxOn() || doc.getElementById("fx-note")) return;
    var b = doc.createElement("p"); b.id = "fx-note"; b.className = "fx-note"; b.setAttribute("data-i18n-skip", "");
    b.textContent = L === "de"
      ? "Informativ: Die Preise legt die Unterkunft in Forint (Ft) fest. Die €-Beträge (≈) sind nur eine Orientierung zum festen Demo-Kurs 1 € = " + FX.rate + " Ft (Annahme, kein Tageskurs)."
      : "For information only: prices are set by the host in Hungarian forint (Ft). The € amounts (≈) are indicative, at a fixed demo rate of €1 = " + FX.rate + " Ft (assumption, not a live rate).";
    var hd = doc.querySelector("header");
    if (hd && hd.parentNode) hd.parentNode.insertBefore(b, hd.nextSibling); else if (doc.body) doc.body.insertBefore(b, doc.body.firstChild);
  }

  /* ---------- szállásadói szövegek gépi fordítása ---------- */
  function str(v, max) { return typeof v === "string" ? v.slice(0, max || 4000) : null; }
  function cleanMap(m) {
    var o = {}; if (!m || typeof m !== "object" || Array.isArray(m)) return o;
    Object.keys(m).slice(0, 400).forEach(function (k) { var v = str(m[k]); if (typeof k === "string" && k.length <= 4000 && v != null && v.trim()) o[k] = v; });
    return o;
  }
  function savedHost() { try { var o = JSON.parse(root.localStorage.getItem(HKEY) || "null"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function builtIn(propId, lang) { var b = root.I18N_HOST && hasOwn.call(root.I18N_HOST, propId) ? root.I18N_HOST[propId] : null; return b && b[lang] ? b[lang] : null; }
  /* a szállás fordítási táblája egy nyelvre: a szállásadó által mentett (átnézett) változat felülírja a beépítettet */
  function hostMap(propId, lang) {
    var sv = savedHost()[propId], m = {};
    var b = builtIn(propId, lang); if (b) Object.keys(b).forEach(function (k) { m[k] = b[k]; });
    if (sv && sv[lang]) { var c = cleanMap(sv[lang]); Object.keys(c).forEach(function (k) { m[k] = c[k]; }); }
    return m;
  }
  function host(propId, lang) {
    lang = lang || L;
    var m = lang === "hu" ? {} : hostMap(propId, lang), any = Object.keys(m).length > 0, used = { mt: [], none: [] };
    function tr(s) {
      if (lang === "hu" || s == null || s === "") return s;
      var k = String(s);
      if (hasOwn.call(m, k)) { used.mt.push(k); return m[k]; }
      used.none.push(k); return k;
    }
    return { lang: lang, has: any, tr: tr, used: used, map: m, reviewed: !!(savedHost()[propId] || {})["reviewed_" + lang] };
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var MT = {
    en: { sum: "Machine translation — the original Hungarian text is here", none: "No translation yet — this is the host's original Hungarian text.", rev: "checked by the host" },
    de: { sum: "Maschinelle Übersetzung — hier ist der ungarische Originaltext", none: "Noch keine Übersetzung — dies ist der ungarische Originaltext der Unterkunft.", rev: "von der Unterkunft geprüft" }
  };
  /* mtNote: egy szövegblokk alá: ha volt fordítás, nyitható eredeti; ha nem, „nincs még fordítás”. Minden szöveg escape-elve. */
  function mtNote(h, origs) {
    if (!h || h.lang === "hu") return "";
    var list = (origs || []).filter(function (x) { return x != null && x !== ""; });
    var tr = list.filter(function (x) { return hasOwn.call(h.map, String(x)); });
    var M = MT[h.lang] || MT.en;
    if (!tr.length) return '<p class="mt-none" data-i18n-skip data-mt-none="1">' + esc(M.none) + "</p>";
    return '<details class="mt-note" data-i18n-skip data-mt="1"><summary>' + esc(M.sum) + (h.reviewed ? " (" + esc(M.rev) + ")" : "") + '</summary><div class="mt-orig" lang="hu">' +
      list.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div></details>";
  }

  root.I18N = {
    lang: L, source: SOURCE, LANGS: LANGS, NAMES: NAMES, t: t, urlFor: urlFor, start: start, walk: walk,
    host: host, hostMap: hostMap, builtIn: builtIn, savedHost: savedHost, HOST_KEY: HKEY, mtNote: mtNote, esc: esc, FX: FX, fxText: fxText, KEY: KEY
  };
  start();
  function ready() { links(); selector(); fxBanner(); }
  if (doc) { if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", ready); else ready(); }
})(typeof window !== "undefined" ? window : globalThis);
