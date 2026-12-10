/* Szabad Hétvége v20: automatikus vendégüzenetek (a szállásadó sablonjai) — tiszta logika, DOM nélkül.
   Böngészőben: window.SHMSG. A beállító felület (beallitasok.html, „Vendégüzenetek” fül) és a próba is ezt használja.
   DEMÓ: valódi e-mail vagy SMS NEM megy ki; a napló csak kiszámolja, melyik üzenet mikor MENNE ki. */
(function (root) {
  "use strict";
  var KEY = "szabad-hetvege-weboldal-v2:vendeguzenetek";
  var SEND_HOUR = "10:00"; /* az érkezéshez/távozáshoz kötött üzenetek ebben az órában (helyi idő) mennek */
  var CHANNELS = ["email", "sms"];
  var KINDS = ["foglalaskor", "erkezes_elott", "tavozas_utan"];
  var PH = [
    ["vendeg_neve", "a vendég neve"], ["erkezes", "érkezés napja"], ["tavozas", "távozás napja"],
    ["szallas_neve", "a szállás neve"], ["cim", "a szállás címe"], ["ertekelo_link", "értékelő link"]
  ];
  var PH_RE = /\{([a-z_]+)\}/g;

  /* ---------- dátum (UTC-alapú napi aritmetika: nincs nyári/téli időszámítás-csúszás) ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isDate(s) { if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; var d = parse(s); return iso(d) === s; }
  function parse(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); }
  function iso(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function addDays(s, n) { var d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  /* helyi idő „ÉÉÉÉ-HH-NN ÓÓ:PP” alakban egy Date-ből (a böngésző/folyamat időzónájában) */
  function localStamp(dt) { return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()) + " " + pad(dt.getHours()) + ":" + pad(dt.getMinutes()); }
  var HMON = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
  var HDOW = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
  function huDate(s) { if (!isDate(s)) return ""; var d = parse(s); return d.getUTCFullYear() + ". " + HMON[d.getUTCMonth()] + " " + d.getUTCDate() + ". (" + HDOW[d.getUTCDay()] + ")"; }

  /* ---------- alap-sablonok ---------- */
  function defaults() {
    return [
      { id: "visszaigazolas", on: true, name: "Foglalás-visszaigazolás", channel: "email", kind: "foglalaskor", days: 0, late: "azonnal",
        subject: "Megkaptuk a foglalásod: {szallas_neve}",
        body: "Kedves {vendeg_neve}!\n\nKöszönjük a foglalást, már nagyon várunk! A foglalásod: {erkezes} – {tavozas}.\n\nAmit érdemes magatokkal hozni:\n– túracipő és esőkabát az erdei utakhoz\n– papucs és fürdőköpeny a dézsához\n– zseblámpa az esti sétához\n\nA cím: {cim}\nHa kérdésed van, válaszolj erre a levélre.\n\nÜdvözlettel:\n{szallas_neve}" },
      { id: "emlekezteto7", on: true, name: "Emlékeztető 7 nappal érkezés előtt", channel: "email", kind: "erkezes_elott", days: 7, late: "kihagy",
        subject: "Egy hét múlva találkozunk: {szallas_neve}",
        body: "Kedves {vendeg_neve}!\n\nEgy hét múlva, {erkezes} napján várunk. Ha a létszám vagy az érkezés ideje változott, kérjük, írd meg.\n\nÜdvözlettel:\n{szallas_neve}" },
      { id: "utvonal1", on: true, name: "Útvonal és bejelentkezés 1 nappal előtte", channel: "email", kind: "erkezes_elott", days: 1, late: "azonnal",
        subject: "Holnap érkezel: útvonal és bejelentkezés",
        body: "Kedves {vendeg_neve}!\n\nHolnap, {erkezes} napján várunk.\nA cím: {cim}\nA bejelentkezés 15 órától lehetséges; ha később érkeztek, hívjatok.\nAz utolsó kilométer földút, lassan gyertek.\n\nJó utat!\n{szallas_neve}" },
      { id: "koszono", on: true, name: "Köszönő levél távozás után, értékelő linkkel", channel: "email", kind: "tavozas_utan", days: 1, late: "azonnal",
        subject: "Köszönjük, hogy nálunk voltál!",
        body: "Kedves {vendeg_neve}!\n\nKöszönjük, hogy nálunk töltöttétek a {erkezes} – {tavozas} közötti napokat. Ha egy percetek van, írjatok értékelést, nagy segítség a többi vendégnek:\n{ertekelo_link}\n\nReméljük, hamarosan újra találkozunk!\n{szallas_neve}" }
    ];
  }
  function str(v, def, max) { return typeof v === "string" ? v.slice(0, max) : def; }
  function intIn(v, def, lo, hi) { var n = Math.round(Number(v)); return isFinite(n) && n >= lo && n <= hi ? n : def; }
  /* tárolt sablon tisztítása: ismeretlen mező eldobva, hibás típus alapértékre */
  function cleanTpl(t, i) {
    if (!t || typeof t !== "object") return null;
    var kind = KINDS.indexOf(t.kind) >= 0 ? t.kind : "foglalaskor";
    return {
      id: typeof t.id === "string" && /^[a-z0-9-]{1,40}$/.test(t.id) ? t.id : "sablon-" + (i + 1), on: t.on !== false,
      name: str(t.name, "Üzenet " + (i + 1), 80).trim() || "Üzenet " + (i + 1),
      channel: CHANNELS.indexOf(t.channel) >= 0 ? t.channel : "email", kind: kind,
      days: kind === "foglalaskor" ? 0 : intIn(t.days, 1, 0, 365), late: t.late === "kihagy" ? "kihagy" : "azonnal",
      subject: str(t.subject, "", 160), body: str(t.body, "", 2000)
    };
  }
  function cleanSettings(o) {
    var d = { templates: defaults(), smsAddon: false, smsPrice: "" };
    if (!o || typeof o !== "object" || Array.isArray(o)) return d;
    if (Array.isArray(o.templates)) { var seen = {}; d.templates = o.templates.slice(0, 20).map(cleanTpl).filter(function (t) { if (!t || seen[t.id]) return false; seen[t.id] = 1; return true; }); }
    d.smsAddon = o.smsAddon === true;
    /* a darabár a demóban szerkeszthető FELTÉTELEZÉS; üresen „ár: később” */
    d.smsPrice = typeof o.smsPrice === "number" && isFinite(o.smsPrice) && o.smsPrice >= 0 && o.smsPrice <= 1000 ? o.smsPrice : "";
    return d;
  }
  function readAll(store) { try { var o = JSON.parse((store || root.localStorage).getItem(KEY) || "null"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function load(propId, store) { return cleanSettings(readAll(store)[propId]); }
  function save(propId, s, store) { try { var all = readAll(store); all[propId] = cleanSettings(s); (store || root.localStorage).setItem(KEY, JSON.stringify(all)); return true; } catch (e) { return false; } }

  /* ---------- helyettesítés ---------- */
  function placeholders(text) { var out = [], m; PH_RE.lastIndex = 0; while ((m = PH_RE.exec(String(text || "")))) out.push(m[1]); return out; }
  function unknownPh(text) { var known = PH.map(function (x) { return x[0]; }); return placeholders(text).filter(function (k, i, a) { return known.indexOf(k) < 0 && a.indexOf(k) === i; }); }
  /* ctx: { vendeg_neve, erkezes (ÉÉÉÉ-HH-NN), tavozas, szallas_neve, cim, ertekelo_link } -> sima szöveg (a kiíró escape-eli) */
  function fill(text, ctx) {
    ctx = ctx || {};
    return String(text || "").replace(PH_RE, function (all, k) {
      if (k === "erkezes" || k === "tavozas") return isDate(ctx[k]) ? huDate(ctx[k]) : all;
      return Object.prototype.hasOwnProperty.call(ctx, k) && ctx[k] != null && PH.some(function (x) { return x[0] === k; }) ? String(ctx[k]) : all;
    });
  }

  /* ---------- időzítés ---------- */
  /* booking: { from, to, createdAt (ISO) }. Visszaad: { at: "ÉÉÉÉ-HH-NN ÓÓ:PP" (helyi), late: bool, skip: bool, why } */
  function sendTime(tpl, booking) {
    var created = Date.parse(booking.createdAt), cAt = isFinite(created) ? localStamp(new Date(created)) : null;
    if (tpl.kind === "foglalaskor") return { at: cAt, late: false, skip: !cAt, why: cAt ? "" : "nincs foglalási időbélyeg" };
    var day = tpl.kind === "erkezes_elott" ? addDays(booking.from, -tpl.days) : addDays(booking.to, tpl.days);
    var at = day + " " + SEND_HOUR;
    if (tpl.kind === "erkezes_elott" && cAt && at < cAt) {
      /* a foglalás később jött létre, mint az üzenet ideje: a sablon dönt — azonnal (a foglaláskor), vagy kimarad.
         Az érkezés napja után már semmiképp. */
      if (tpl.late === "kihagy" || cAt.slice(0, 10) > booking.from) return { at: at, late: true, skip: true, why: "a foglalás később jött létre" };
      return { at: cAt, late: true, skip: false, why: "késői foglalás: a foglaláskor azonnal" };
    }
    return { at: at, late: false, skip: false, why: "" };
  }
  /* kiküldési napló: minden (foglalás × bekapcsolt sablon) párra: mikor menne, és a „most” pillanathoz képest elment volna-e már */
  function schedule(settings, bookings, nowStamp) {
    var rows = [];
    (bookings || []).forEach(function (b) {
      if (!b || !isDate(b.from) || !isDate(b.to) || b.from >= b.to) return;
      var cancelled = /lemond|torol|töröl|elutas/i.test(String(b.status || ""));
      settings.templates.forEach(function (t) {
        var st = sendTime(t, b), status;
        if (!t.on) status = "kikapcsolva";
        else if (cancelled) status = "lemondva";
        else if (st.skip) status = "kimarad";
        else if (t.channel === "sms" && !settings.smsAddon) status = "sms-ki";
        else status = st.at <= nowStamp ? "elment-volna" : "kimenne";
        rows.push({ no: b.no, guest: b.name || "", tplId: t.id, tplName: t.name, channel: t.channel, at: st.at, status: status, why: st.why, late: st.late });
      });
    });
    rows.sort(function (a, b) { return a.at === b.at ? (a.no < b.no ? -1 : 1) : (a.at < b.at ? -1 : 1); });
    return rows;
  }

  /* ---------- SMS-darabszám ---------- */
  /* GSM 03.38 alap-karakterkészlet; a kiterjesztett jelek (^{}\[~]|€) kettőnek számítanak. Ami ezen kívül esik (pl. á, í, ó, ő, ú, ű),
     az UCS-2 kódolást kényszerít: 70 karakter egy SMS, összefűzve 67-es szeletek. GSM-7-ben 160, összefűzve 153. */
  var GSM = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
  var GSM_EXT = "^{}\\[~]|€\f";
  function smsInfo(text) {
    text = String(text || "");
    var gsm = true, units = 0;
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (GSM.indexOf(c) >= 0) units += 1; else if (GSM_EXT.indexOf(c) >= 0) units += 2; else { gsm = false; break; }
    }
    if (gsm) return { encoding: "GSM-7", chars: units, parts: units === 0 ? 0 : units <= 160 ? 1 : Math.ceil(units / 153), single: 160, multi: 153 };
    var n = text.length; /* UTF-16 kódegység: egy emoji kettő */
    return { encoding: "UCS-2", chars: n, parts: n <= 70 ? 1 : Math.ceil(n / 67), single: 70, multi: 67 };
  }
  function stripAccents(s) {
    var M = { "á": "a", "í": "i", "ó": "o", "ő": "ö", "ú": "u", "ű": "ü", "Á": "A", "Í": "I", "Ó": "O", "Ő": "Ö", "Ú": "U", "Ű": "Ü", "–": "-", "—": "-", "„": "\"", "”": "\"", "’": "'" };
    return String(s || "").replace(/[áíóőúűÁÍÓŐÚŰ–—„”’]/g, function (c) { return M[c]; });
  }

  /* ---------- demó-foglalások (kitalált vendégek), a „ma” naphoz viszonyítva ---------- */
  function demoBookings(today) {
    function at(dayOff, hhmm) { var d = addDays(today, dayOff), p = d.split("-"); var h = hhmm.split(":"); return new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]).toISOString(); }
    return [
      { no: "DEMO-1", name: "Kovács Anna (demó)", from: addDays(today, 12), to: addDays(today, 14), createdAt: at(-9, "20:15"), demo: true },
      { no: "DEMO-2", name: "Nagy Péter (demó)", from: addDays(today, 3), to: addDays(today, 5), createdAt: at(-1, "09:40"), demo: true },
      { no: "DEMO-3", name: "Szabó Eszter (demó)", from: addDays(today, -4), to: addDays(today, -1), createdAt: at(-30, "18:05"), demo: true },
      { no: "DEMO-4", name: "Tóth Bence (demó)", from: addDays(today, 40), to: addDays(today, 43), createdAt: at(0, "08:30"), demo: true }
    ];
  }

  var API = {
    KEY: KEY, SEND_HOUR: SEND_HOUR, PH: PH, KINDS: KINDS, CHANNELS: CHANNELS, defaults: defaults, cleanSettings: cleanSettings, cleanTpl: cleanTpl,
    load: load, save: save, fill: fill, placeholders: placeholders, unknownPh: unknownPh, sendTime: sendTime, schedule: schedule,
    smsInfo: smsInfo, stripAccents: stripAccents, demoBookings: demoBookings, huDate: huDate, addDays: addDays, localStamp: localStamp, isDate: isDate
  };
  root.SHMSG = API;
})(typeof window !== "undefined" ? window : globalThis);
