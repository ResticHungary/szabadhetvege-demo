/* Szabad Hétvége, főoldal-minta: „Legutóbbi kereséseid”.
   Az utolsó 5 dátumos keresés a böngésző localStorage-ában (csak ebben a böngészőben, szerverre nem megy).
   Minden olvasás és írás try/catch-ben: privát ablakban vagy tiltott tárnál a lista üres, az oldal ettől még működik. */
(function (root) {
  "use strict";
  var KEY = "szabad-hetvege:legutobbi-keresesek", MAX = 5;
  function isDate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function clean(x) {
    if (!x || typeof x !== "object" || !isDate(x.erkezes) || !isDate(x.tavozas)) return null;
    var f = Math.max(1, Math.min(10, parseInt(x.felnott, 10) || 2)), g = Math.max(0, Math.min(6, parseInt(x.gyerek, 10) || 0));
    var kor = Array.isArray(x.kor) ? x.kor.slice(0, g).map(function (a) { var n = parseInt(a, 10); return n >= 0 && n <= 17 ? n : ""; }) : [];
    return { regio: String(x.regio || "").slice(0, 40), hely: String(x.hely || "").slice(0, 60), erkezes: x.erkezes, tavozas: x.tavozas, felnott: f, gyerek: g, kor: kor };
  }
  function list() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.map(clean).filter(Boolean).slice(0, MAX) : []; } catch (e) { return []; }
  }
  function sig(x) { return [x.regio, x.hely.toLowerCase(), x.erkezes, x.tavozas, x.felnott, x.gyerek, x.kor.join(",")].join("|"); }
  function add(x) {
    x = clean(x); if (!x) return false;
    var s = sig(x), a = [x].concat(list().filter(function (y) { return sig(y) !== s; })).slice(0, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
  }
  function clear() { try { localStorage.removeItem(KEY); return true; } catch (e) { return false; } }
  /* a találati oldal címe a keresés paramétereivel (a kereses.html ezt olvassa vissza) */
  function href(x) {
    var q = ["mod=datum"];
    if (x.regio) q.push("regio=" + encodeURIComponent(x.regio));
    if (x.hely) q.push("hely=" + encodeURIComponent(x.hely));
    q.push("erkezes=" + x.erkezes, "tavozas=" + x.tavozas, "felnott=" + x.felnott, "gyerek=" + x.gyerek);
    if (x.gyerek && x.kor.length) q.push("kor=" + x.kor.map(function (a) { return a === "" ? "x" : a; }).join(","));
    return "kereses.html?" + q.join("&") + "#talalatok";
  }
  root.SHLegutobbi = { KEY: KEY, MAX: MAX, list: list, add: add, clear: clear, href: href };
})(typeof window !== "undefined" ? window : globalThis);
