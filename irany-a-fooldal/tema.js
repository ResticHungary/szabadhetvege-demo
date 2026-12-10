/* Szabad Hétvége: téma-kapcsoló (világos / sötét / rendszer).
   A választás a <html data-theme> attribútumot állítja ("light" / "dark"; rendszernél nincs attribútum),
   és localStorage-ba kerül (try/catch: privát ablakban is működik, csak nem emlékszik).
   Beágyazott módban (?beagyazott=1 / ?embed=1) a szülő által küldött tema= paraméter dönt, a gomb nem jelenik meg.
   A fejlécben a #tema-slot helyére kerül; ha nincs ilyen, a #lang-slot mellé. */
(function () {
  "use strict";
  var KEY = "szabad-hetvege-tema", d = document, root = d.documentElement;
  var ORDER = ["system", "light", "dark"];
  var LABEL = { system: "Rendszer", light: "Világos", dark: "Sötét" };
  var embed = /[?&](beagyazott|embed)=1(&|$)/.test(location.search);
  function read() { try { var v = localStorage.getItem(KEY); return ORDER.indexOf(v) >= 0 ? v : "system"; } catch (e) { return "system"; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function apply(v) {
    if (v === "light" || v === "dark") root.setAttribute("data-theme", v); else root.removeAttribute("data-theme");
    /* a nyitott foglaló keret (azonos eredet) is kövesse */
    try {
      var fr = d.querySelectorAll("iframe");
      for (var i = 0; i < fr.length; i++) {
        var cd = fr[i].contentDocument; if (!cd || !cd.documentElement) continue;
        if (v === "light" || v === "dark") cd.documentElement.setAttribute("data-theme", v); else cd.documentElement.removeAttribute("data-theme");
      }
    } catch (e) {}
  }
  var cur = read();
  if (!embed) apply(cur);
  function icon(v) {
    if (v === "light") return '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9 13 13M3 13l1.1-1.1M11.9 4.1 13 3"/></g></svg>';
    if (v === "dark") return '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.8 1.6A6.5 6.5 0 1 0 14.4 10 5.3 5.3 0 0 1 10.8 1.6Z" fill="currentColor"/></svg>';
    return '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4Z" fill="currentColor"/></svg>';
  }
  function mount() {
    if (embed || d.getElementById("tema-btn")) return;
    var slot = d.getElementById("tema-slot");
    if (!slot) {
      var ls = d.getElementById("lang-slot"); if (!ls || !ls.parentNode) return;
      slot = d.createElement("span"); slot.id = "tema-slot"; ls.parentNode.insertBefore(slot, ls.nextSibling);
    }
    var b = d.createElement("button"); b.type = "button"; b.id = "tema-btn"; b.className = "tema-btn";
    function paint() {
      var v = cur;
      b.innerHTML = icon(v) + '<span class="tema-t">' + LABEL[v] + "</span>";
      b.setAttribute("aria-label", "Megjelenés: " + LABEL[v].toLowerCase() + ". Váltás: " + LABEL[ORDER[(ORDER.indexOf(v) + 1) % 3]].toLowerCase());
      b.title = "Megjelenés: világos, sötét vagy a rendszer beállítása szerint";
    }
    b.addEventListener("click", function () { cur = ORDER[(ORDER.indexOf(cur) + 1) % 3]; write(cur); apply(cur); paint(); });
    paint(); slot.appendChild(b);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", mount); else mount();
})();
