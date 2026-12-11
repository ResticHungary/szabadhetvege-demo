/* Szabad Hétvége, főoldal-minta: színváltozat-kapcsoló (Robi, 2026-12-10). „Szín: 1 2 3 4 5 6” a fejlécben, a téma-kapcsoló előtt.
   A választás a <html data-szin> attribútumot állítja, és localStorage-ba kerül (try/catch: tár nélkül is működik, csak nem emlékszik).
   Alapértelmezés: 6 (szilva; Szilvi TG 39631 + Robi TG 39638, 2026-12-11). A színek a szinek.css-ben vannak, ez a fájl csak a kapcsoló. A <head>-ben, a tema.js után töltődik. */
(function () {
  "use strict";
  var KEY = "szabad-hetvege-szin", d = document, root = d.documentElement, N = ["1", "2", "3", "4", "5", "6"];
  var NEV = { "1": "erdőzöld", "2": "petrol", "3": "papír (mostani)", "4": "éjkék", "5": "olíva", "6": "szilva" };
  var embed = /[?&](beagyazott|embed)=1(&|$)/.test(location.search);
  function read() { try { var q = /[?&]szin=([1-6])(&|$)/.exec(location.search); if (q) return q[1]; var v = localStorage.getItem(KEY); return N.indexOf(v) >= 0 ? v : "6"; } catch (e) { return "6"; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var cur = read();
  function apply(v) {
    root.setAttribute("data-szin", v);
    try { var fr = d.querySelectorAll("iframe"); for (var i = 0; i < fr.length; i++) { var cd = fr[i].contentDocument; if (cd && cd.documentElement) cd.documentElement.setAttribute("data-szin", v); } } catch (e) {}
  }
  apply(cur);
  function mount() {
    if (embed || d.getElementById("szin-kapcs")) return;
    var tema = d.getElementById("tema-slot") || d.getElementById("lang-slot"); if (!tema || !tema.parentNode) return;
    var g = d.createElement("span"); g.id = "szin-kapcs"; g.className = "szin-kapcs"; g.setAttribute("role", "group"); g.setAttribute("aria-label", "Színváltozat");
    g.innerHTML = '<span class="szk-l" aria-hidden="true">Szín:</span>' + N.map(function (n) {
      return '<button type="button" data-szin-btn="' + n + '" aria-pressed="' + (n === cur) + '" title="' + n + '. színváltozat: ' + NEV[n] + '" aria-label="' + n + '. színváltozat: ' + NEV[n] + '"><span>' + n + "</span></button>";
    }).join("");
    g.addEventListener("click", function (e) {
      var b = e.target.closest("[data-szin-btn]"); if (!b) return;
      cur = b.getAttribute("data-szin-btn"); write(cur); apply(cur);
      Array.prototype.forEach.call(g.querySelectorAll("[data-szin-btn]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
    tema.parentNode.insertBefore(g, tema);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", mount); else mount();
})();
