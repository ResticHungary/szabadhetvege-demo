/* Lovarda app minta – felület. A logika a logika.js-ben (window.Lovarda). */
(function () {
  'use strict';
  var L = window.Lovarda;
  var ADAT_KULCS = 'lovarda-fizetos-adat-v1'; // külön kulcs: a fizetés nélküli minta adatát nem írja felül
  var UI_KULCS = 'lovarda-fizetos-ui-v1';
  var app = document.getElementById('app');
  var MA = L.ma();
  var SZEREPEK = { admin: 'Admin (előfizető)', vezeto: 'Vezető', oktato: 'Oktató', lovasz: 'Lovász', berto: 'Bértartó', foglalo: 'Tanuló / foglalás' };
  var SZEREP_SORREND = ['admin', 'vezeto', 'oktato', 'lovasz', 'berto', 'foglalo'];

  /* ---------- tárolás (localStorage nélkül is működik) ----------
     T = több lovarda + személyek + meghívók; S = az éppen kiválasztott lovarda adatai. */
  var T, S, TAROLO = true;
  try { localStorage.getItem('x'); } catch (e) { TAROLO = false; }
  function aktival(id) {
    var lv = L.keres(T.lovardak, id || T.aktiv) || T.lovardak[0];
    T.aktiv = lv.id; S = lv.adat;
  }
  function betolt() {
    try {
      var t = localStorage.getItem(ADAT_KULCS);
      if (t) {
        var x = JSON.parse(t);
        if (x && x.verzio === L.ADAT_VERZIO && Array.isArray(x.lovardak) && x.lovardak.length) { T = x; aktival(); return; }
      }
    } catch (e) { /* nincs tároló vagy sérült adat: minta-adattal indulunk */ }
    T = L.mintaLovardak(MA); aktival(); ment();
  }
  /* true = elmentve; false = a tár tele van (ezt jelezni kell); tároló nélkül csak memóriában él. */
  function ment() {
    if (!TAROLO) return true;
    try { localStorage.setItem(ADAT_KULCS, JSON.stringify(T)); return true; } catch (e) { return false; }
  }
  var UI = { szerep: 'vezeto', vFul: 'attekintes', oFul: 'naptar', lFul: 'feladatok', bFul: 'lovaim', aFul: 'meghivo',
             loId: null, tanuloId: null, jelzesSzuro: 'nyitott', oktatoId: 's1', lovaszId: 's3', berto: '',
             pihenoDatum: MA, palyaNap: MA, naptarHet: L.hetfo(MA), naptarOktato: '', statIdo: 'het',
             ujOra: null, oraHiba: [], naploHiba: [], naploFigy: [], naploElo: null, tanKeres: '',
             het: L.hetfo(MA), tipus: 'egyeni', oktatoSzuro: '', valasztott: null, keresTel: '', tema: '',
             palyaValaszt: '', palyaNezet: 'napi', palyaHet: L.hetfo(MA), palyaHo: MA.slice(0, 7),
             keres: { mod: 'szabad', tol: 8, ig: 20, perc: 60, napok: [0, 1, 2, 3, 4, 5, 6] }, talalat: null, keresHiba: '',
             istalloHely: 'terkep', veszUrlap: false, karbHiba: [], feladatHiba: [],
             szemely: '', meghivoUrlap: false, meghivoKod: '', meghivoHiba: '',
             bevIdo: 'honap', fizSzuro: '', fizet: null, szamla: null, arHiba: [], arElo: null };
  var UI_MENTETT = ['szerep', 'vFul', 'oFul', 'lFul', 'bFul', 'aFul', 'oktatoId', 'lovaszId', 'berto', 'statIdo', 'tipus', 'tema', 'szemely', 'palyaNezet'];
  function uiBetolt() {
    try {
      var t = JSON.parse(localStorage.getItem(UI_KULCS) || 'null');
      if (t) UI_MENTETT.forEach(function (k) { if (t[k] != null) UI[k] = t[k]; });
    } catch (e) { /* alapértékek */ }
    if (!SZEREPEK[UI.szerep]) UI.szerep = 'vezeto';
  }
  function uiMent() {
    try {
      var o = {}; UI_MENTETT.forEach(function (k) { o[k] = UI[k]; });
      localStorage.setItem(UI_KULCS, JSON.stringify(o));
    } catch (e) { /* nem baj */ }
  }
  function ujId(elotag) { S.kovId = (S.kovId || 1000) + 1; return elotag + S.kovId; }

  /* ---------- segédek ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lo(id) { return L.keres(S.lovak, id) || { nev: id ? '(törölt ló)' : 'saját ló', szin: '#888', id: id }; }
  function szemely(id) { return L.keres(S.szemelyzet, id) || { nev: '(ismeretlen)', szerep: '' }; }
  function tanulo(id) { return L.keres(S.tanulok, id); }
  function palya(id) { return L.keres(S.palyak, id) || { nev: 'Terep (pályán kívül)', kapacitas: 0 }; }
  function oktatok() { return S.szemelyzet.filter(function (s) { return s.szerep === 'oktato'; }); }
  function bertartok() {
    var n = [];
    S.lovak.forEach(function (l) { if (l.tulajdon === 'berto' && l.gazdaNev && n.indexOf(l.gazdaNev) < 0) n.push(l.gazdaNev); });
    (S.bertartok || []).forEach(function (x) { if (n.indexOf(x) < 0) n.push(x); });
    return n;
  }
  function latjaTanulot() { return UI.szerep === 'vezeto' || UI.szerep === 'oktato'; }
  /* A szín CSS-kontextusba kerül: csak #RGB / #RRGGBB fehérlista, minden más (pl. url(...)) => alapszín. */
  function biztosSzin(x) { return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(x || '')) ? x : '#7a6a58'; }
  /* Fotó csak saját (canvasszal kicsinyített) data:image URL lehet. */
  function biztosFoto(x) { return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(x || '')) ? x : ''; }
  function avatar(l, nagy) {
    if (biztosFoto(l.foto)) return '<img class="monogram' + (nagy ? ' nagy' : '') + '" src="' + esc(biztosFoto(l.foto)) + '" alt="' + esc(l.nev) + ' fotója">';
    var m = String(l.nev || '?').slice(0, 2).toUpperCase();
    return '<span class="monogram' + (nagy ? ' nagy' : '') + '" style="background:' + biztosSzin(l.szin) + '" aria-hidden="true">' + esc(m) + '</span>';
  }
  function esedCimke(e) {
    var o = { lejart: 'cimke-veszely', hamarosan: 'cimke-figy', rendben: 'cimke-ok', nincs: 'cimke-semleges' }[e.szint];
    return '<span class="cimke ' + o + '">' + esc(e.szoveg) + '</span>';
  }
  function surgCimke(s) {
    var o = { 'sürgős': 'cimke-veszely', 'nem sürgős': 'cimke-info' }[s] || 'cimke-semleges';
    return '<span class="cimke ' + o + '">' + esc(s) + '</span>';
  }
  function tipusNev(t) { return (L.ORATIPUSOK[t] || { nev: t }).nev; }
  function oraVege(kezdes, perc) { return L.orara(L.percbe(kezdes) + perc); }
  function opciok(lista, ertek) {
    return lista.map(function (o) {
      var v = typeof o === 'object' ? o.v : o, t = typeof o === 'object' ? o.t : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(ertek) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function idoOpciok(ertek) {
    var l = [];
    for (var m = L.percbe(L.NYITVA.tol); m < L.percbe(L.NYITVA.ig); m += 30) l.push(L.orara(m));
    return opciok(l, ertek);
  }
  function fulek(lista, aktiv, act) {
    return '<div class="fulek" role="tablist">' + lista.map(function (f) {
      return '<button type="button" role="tab" data-act="' + act + '" data-ful="' + f[0] + '" aria-selected="' + (f[0] === aktiv) + '">' + esc(f[1]) + '</button>';
    }).join('') + '</div>';
  }
  function idoSzoveg(iso) { var p = String(iso).split('T'); return L.datumSzoveg(p[0]) + ' ' + (p[1] || '').slice(0, 5); }
  function mostIdo() { var d = new Date(); return L.pad(d.getHours()) + ':' + L.pad(d.getMinutes()); }
  var toastIdo;
  function toast(t) {
    var el = document.getElementById('toast');
    el.textContent = t; el.hidden = false;
    clearTimeout(toastIdo); toastIdo = setTimeout(function () { el.hidden = true; }, 3600);
  }
  function hibaDoboz(hibak) {
    if (!hibak || !hibak.length) return '';
    return '<div class="hiba" role="alert"><strong>Nem menthető:</strong><ul>' + hibak.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></div>';
  }
  function csempe(szam, felirat) {
    return '<div class="csempe"><span class="szam">' + esc(szam) + '</span><span class="felirat">' + esc(felirat) + '</span></div>';
  }
  /* =================== 3. KÖR: közös elemek =================== */
  /* Hang: Web Audio, fájl nélkül. db = ténylegesen elindított hangjelek száma (a próba ezt méri). */
  var Hang = {
    db: 0, ctx: null, timer: null,
    _ctx: function () {
      if (!this.ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; this.ctx = new C(); }
      if (this.ctx.state === 'suspended' && this.ctx.resume) { try { this.ctx.resume(); } catch (e) { /* */ } }
      return this.ctx;
    },
    csipog: function (n, frek) {
      var c = null;
      try { c = this._ctx(); } catch (e) { c = null; }
      if (!c) return;
      for (var i = 0; i < (n || 1); i++) {
        try {
          var o = c.createOscillator(), g = c.createGain();
          o.type = 'square'; o.frequency.value = frek || 880; g.gain.value = 0.12;
          o.connect(g); g.connect(c.destination);
          var t = c.currentTime + i * 0.3; o.start(t); o.stop(t + 0.18); this.db++;
        } catch (e) { /* hang nélkül is megy */ }
      }
    },
    riaszt: function () {
      document.body.setAttribute('data-riaszt', '1');
      if (this.timer) return;
      var self = this; self.csipog(2, 1200);
      this.timer = setInterval(function () { self.csipog(2, 1200); }, 1200);
    },
    leallit: function () {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      document.body.removeAttribute('data-riaszt');
    }
  };
  window.lovardaHang = Hang;

  function szemelyem() { return UI.szemely ? L.keres(T.szemelyek, UI.szemely) : null; }
  function lovardaNev() { return (L.keres(T.lovardak, T.aktiv) || {}).nev || ''; }
  function engedettSzerepek() {
    var p = szemelyem();
    if (!p) return SZEREP_SORREND.slice();
    var sz = L.szemelySzerepei(T, p.id, T.aktiv);
    return SZEREP_SORREND.filter(function (x) { return sz.indexOf(x) >= 0; });
  }
  /* Ki vagyok ebben a lovardában: 'vezeto' · 'oktato:<id>' · 'lovasz:<id>' · 'berto:<név>' (a vendég: null). */
  function en() {
    if (UI.szerep === 'vezeto' || UI.szerep === 'admin') return 'vezeto';
    if (UI.szerep === 'oktato') return UI.oktatoId ? 'oktato:' + UI.oktatoId : null;
    if (UI.szerep === 'lovasz') return UI.lovaszId ? 'lovasz:' + UI.lovaszId : null;
    if (UI.szerep === 'berto') return UI.berto ? 'berto:' + UI.berto : null;
    return null;
  }
  function kulcsNev(k) {
    var x = L.identitasok(S).filter(function (i) { return i.kulcs === k; })[0];
    if (x) return x.nev;
    return { vezeto: 'Vezető (tulajdonos)', lovasz: 'Lovász', oktato: 'Oktató', berto: 'Bértartó' }[k] || String(k).split(':').slice(1).join(':') || k;
  }
  function azonositoRendbe() {
    if (UI.szemely && !szemelyem()) UI.szemely = '';
    var p = szemelyem();
    if (p) {
      var lv = L.szemelyLovardai(T, p.id);
      if (lv.indexOf(T.aktiv) < 0 && lv.length) aktival(lv[0]);
    }
    var eng = engedettSzerepek();
    if (eng.indexOf(UI.szerep) < 0) UI.szerep = eng[0] || 'foglalo';
    if (p) {
      var tg = L.szemelyTagsag(T, p.id, T.aktiv, UI.szerep);
      if (tg) {
        if (UI.szerep === 'oktato') UI.oktatoId = tg.ref;
        if (UI.szerep === 'lovasz') UI.lovaszId = tg.ref;
        if (UI.szerep === 'berto') UI.berto = tg.ref;
        if (UI.szerep === 'foglalo') { var tn = tanulo(tg.ref); if (tn) UI.keresTel = tn.telefon; }
      }
    }
    if (!L.keres(S.szemelyzet, UI.oktatoId) || szemely(UI.oktatoId).szerep !== 'oktato') UI.oktatoId = (oktatok()[0] || {}).id;
    var lsz = S.szemelyzet.filter(function (x) { return x.szerep === 'lovasz'; });
    if (!L.keres(lsz, UI.lovaszId)) UI.lovaszId = (lsz[0] || {}).id;
    var bn = bertartok();
    if (bn.indexOf(UI.berto) < 0) UI.berto = bn[0] || '';
  }
  function uiReset() {
    UI.loId = null; UI.tanuloId = null; UI.ujOra = null; UI.valasztott = null; UI.palyaValaszt = ''; UI.talalat = null;
    UI.keresHiba = ''; UI.istalloHely = 'terkep'; UI.naploElo = null; UI.naploHiba = []; UI.naploFigy = []; UI.keresTel = '';
    UI.karbHiba = []; UI.feladatHiba = []; UI.veszUrlap = false; UI.naptarOktato = ''; UI.oktatoSzuro = ''; jelzesHiba = [];
  }
  function szintCimke(t, elotag) {
    return '<span class="cimke szint-' + t.kod + '">' + esc((elotag || '') + t.szoveg) + (t.kap && !t.zarva ? ' (' + t.bent + '/' + t.kap + ')' : '') + '</span>';
  }
  function jelmagyarazat() {
    return '<div class="jelmagyarazat kicsi" aria-label="Jelmagyarázat">' + [['zold', 'szabad (50% alatt)'], ['sarga', 'többen vannak (50–74%)'],
      ['narancs', 'sokan vannak (75–99%)'], ['piros', 'telített vagy lezárva']].map(function (x) {
      return '<span><i class="pont szint-' + x[0] + '"></i>' + esc(x[1]) + '</span>';
    }).join('') + '</div>';
  }
  function chipek(act, lista, aktiv, cimke) {
    return '<div class="chipek" role="group" aria-label="' + esc(cimke) + '">' + lista.map(function (x) {
      return '<button type="button" class="chip" data-act="' + act + '" data-id="' + esc(x.v) + '" aria-pressed="' + (String(x.v) === String(aktiv)) + '">' + esc(x.t) + '</button>';
    }).join('') + '</div>';
  }
  function napiCsik(d) {
    var h = '<div class="nap-csik" aria-label="Pályák telítettsége óránként">';
    for (var m = L.percbe(L.NYITVA.tol); m < L.percbe(L.NYITVA.ig); m += 60) {
      var t = L.osszesPalyaSav(S, d, L.orara(m), 60);
      h += '<span class="szint-' + t.kod + '" title="' + esc(L.orara(m) + ': ' + t.szoveg + ' (' + t.bent + '/' + t.kap + ' hely foglalt)') + '"></span>';
    }
    return h + '</div>';
  }
  function kiegSzoveg(lista) {
    return (lista || []).length ? '<div class="kicsi kieg">Kiegészítők: ' + lista.map(function (k) { return esc(L.kiegeszitoNev(k)); }).join(', ') + '</div>' : '';
  }
  function kiegPipak(nev, kivalasztott, chg) {
    return '<div class="mezo-teljes"><label>Kiegészítők <span class="halvany kicsi">(nem kötelező, több is választható)</span></label><div class="radio-sor">' + L.KIEGESZITOK.map(function (k) {
      return '<label><input type="checkbox" name="' + nev + '" value="' + esc(k.kulcs) + '"' + ((kivalasztott || []).indexOf(k.kulcs) >= 0 ? ' checked' : '') +
        (chg ? ' data-chg="' + chg + '"' : '') + '> ' + esc(k.nev) + '</label>';
    }).join('') + '</div></div>';
  }
  var NAP_ROVID = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
  var HO_NEV = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
  function rovid(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function idovonal(loId, d) {
    var iv = L.loNapiIdovonal(S, loId, d), t0 = L.percbe(L.NYITVA.tol), t1 = L.percbe(L.NYITVA.ig), hossz = t1 - t0;
    if (iv.pihenonap) return '<p class="cimke cimke-semleges">Ezen a napon pihenőnapos.</p>';
    var h = '<div class="idovonal" aria-hidden="true">';
    iv.savok.forEach(function (x) {
      var a = Math.max(t0, L.percbe(x.tol)), b = Math.min(t1, L.percbe(x.ig));
      if (b <= a) return;
      h += '<span class="iv-' + x.tipus + '" style="left:' + ((a - t0) / hossz * 100).toFixed(2) + '%;width:' + ((b - a) / hossz * 100).toFixed(2) + '%"></span>';
    });
    h += '</div><div class="iv-skala kicsi halvany"><span>' + L.NYITVA.tol + '</span><span>14:00</span><span>' + L.NYITVA.ig + '</span></div><ul class="lista kicsi iv-lista">' +
      iv.savok.map(function (x) { return '<li><i class="pont iv-' + x.tipus + '"></i>' + esc(x.tol + '–' + x.ig + ' · ' + x.nev) + '</li>'; }).join('') + '</ul>';
    return h;
  }

  function napFoglalasai(datum, szuro) {
    return S.foglalasok.filter(function (f) { return f.datum === datum && f.allapot !== 'lemondva' && (!szuro || szuro(f)); })
      .sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
  }
  function hetNav(act, het) {
    return '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="' + act + '" data-d="-7" aria-label="Előző hét">‹ Előző</button>' +
      '<strong>' + esc(L.datumSzoveg(het)) + ' – ' + esc(L.datumSzoveg(L.napHozzaad(het, 6))) + '</strong>' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="' + act + '" data-d="7" aria-label="Következő hét">Következő ›</button></div>';
  }
  function sav(arany, szint) {
    var p = Math.max(0, Math.min(100, Math.round(arany * 100)));
    return '<div class="halado' + (szint ? ' ' + szint : '') + '" role="img" aria-label="' + p + '%"><span style="width:' + p + '%"></span></div>';
  }
  function kivalaszto(cimke, id, chg, lista, ertek) {
    var en0 = szemelyem();
    if (en0) return '<div class="kartya belepve kicsi">Belépve: <strong>' + esc(en0.nev) + '</strong> · ' + esc(SZEREPEK[UI.szerep]) + ' · ' + esc(lovardaNev()) + '</div>';
    return '<div class="kartya sor-szet"><div style="flex:1;min-width:200px"><label for="' + id + '">' + esc(cimke) + '</label><select id="' + id + '" data-chg="' + chg + '">' +
      opciok(lista, ertek) + '</select></div><span class="halvany kicsi">Demó: belépés nélkül választható.</span></div>';
  }

  /* =================== ISKOLAI ÓRÁK (foglalás-sor, csoportosítva) =================== */
  /* Egy idősávban ugyanannak az oktatónak ugyanaz a típusú órája = egy óra, több lovassal. */
  function orakCsoportositva(lista) {
    var csop = {}, sorrend = [];
    lista.forEach(function (f) {
      var k = f.datum + f.kezdes + f.oktatoId + f.tipus;
      if (!csop[k]) { csop[k] = []; sorrend.push(k); }
      csop[k].push(f);
    });
    return sorrend.map(function (k) { return csop[k]; });
  }
  function oraKartya(fs, opts) {
    opts = opts || {};
    var f0 = fs[0], latszik = latjaTanulot();
    var h = '<li><div class="sor-szet"><span><strong>' + esc(f0.kezdes) + '–' + esc(oraVege(f0.kezdes, L.idotartam(f0))) + '</strong> · ' + esc(tipusNev(f0.tipus)) +
      (opts.datummal ? ' · ' + esc(L.datumSzoveg(f0.datum, true)) : '') + '</span><span class="cimke cimke-info">' + fs.length + ' lovas</span></div>' +
      '<div class="halvany kicsi">' + esc(szemely(f0.oktatoId).nev) + ' · ' + esc(palya(f0.palyaId).nev) + '</div>' +
      (f0.palyaId ? '<div>' + szintCimke(L.palyaSavTelitettseg(S, f0.palyaId, f0.datum, f0.kezdes, L.idotartam(f0)), 'pálya: ') + '</div>' : '');
    if (latszik) {
      h += '<ul class="lista belso">' + fs.map(function (f) {
        var t = tanulo(f.tanuloId);
        return '<li class="sor-szet"><span>' + (t ? '<a href="#" data-act="tannyit" data-id="' + esc(t.id) + '">' + esc(f.nev) + '</a>' : esc(f.nev)) +
          ' <span class="halvany kicsi">· ' + esc(f.telefon) + ' · ' + esc(f.szint) + ' · ló: ' + esc(lo(f.loId).nev) + '</span>' + kiegSzoveg(f.kiegeszitok) +
          (L.etetesUtkozes(S, f.loId, f.datum, f.kezdes, L.idotartam(f)) ? '<div class="kicsi figy-szoveg">⚠ ' + esc(L.etetesFigyelmeztetes(S, f.loId, f.datum, f.kezdes, L.idotartam(f))) + '</div>' : '') + '</span>' +
          (opts.lemond && f.datum >= MA ? '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button>' : '') + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="kicsi halvany">Iskola lovak: ' + fs.map(function (f) { return esc(lo(f.loId).nev); }).join(', ') + '</div>';
    }
    return h + '</li>';
  }

  /* =================== VEZETŐ =================== */
  function vezeto() {
    var db = L.nyugtazatlanJelzesek(S, 'vezeto').length;
    var h = fulek([['attekintes', 'Áttekintés'], ['lovak', 'Lovak'], ['istallo', 'Istálló'], ['palyak', 'Pályák'], ['naptar', 'Naptár'],
                   ['tanulok', 'Tanítványok'], ['feladatok', 'Lovász-feladatok'], ['piheno', 'Pihenőnap'],
                   ['jelzesek', 'Jelzések' + (db ? ' (' + db + ')' : '')], ['stat', 'Statisztika'], ['fizetesek', 'Fizetések'], ['arlista', 'Árlista']], UI.vFul, 'vful');
    switch (UI.vFul) {
      case 'lovak': return h + (UI.loId ? loAdatlap(UI.loId) : lovakLista());
      case 'istallo': return h + istalloNezet();
      case 'palyak': return h + palyakNezet();
      case 'naptar': return h + naptarNezet(null);
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'stat': return h + statNezet();
      case 'fizetesek': return h + fizetesekNezet();
      case 'arlista': return h + arlistaNezet();
      case 'jelzesek': return h + jelzesLista();
      case 'feladatok': return h + feladatokVezeto();
      case 'piheno': return h + pihenoNezet();
      default: UI.vFul = 'attekintes'; return h + attekintes();
    }
  }

  function attekintes() {
    var lejaro = L.lejaroTetelek(S, MA);
    var et = L.etetesAllapot(S, MA);
    var maiOrak = orakCsoportositva(napFoglalasai(MA));
    var nyitott = S.jelzesek.filter(function (j) { return j.allapot === 'nyitott'; });
    var pihen = S.lovak.filter(function (l) { return (l.pihenonapok || []).indexOf(MA) >= 0; });
    var kezeles = S.lovak.filter(function (l) { return (l.vitamin && l.vitamin.kell) || (l.gyogyszer && l.gyogyszer.kell); });
    var naplo = (S.palyaNaplo || []).filter(function (e) { return e.datum === MA; });
    var fl = L.napiFeladatok(S, MA);
    var surg = L.nyugtazatlanJelzesek(S, 'vezeto', true).length;
    var h = '<h1>Áttekintés · ' + esc(L.datumSzoveg(MA, true)) + '</h1><p class="halvany kicsi">' + esc(lovardaNev()) + '</p>' + veszAttekintes() + '<div class="csempek">' +
      csempe(fl.filter(function (x) { return x.kesz; }).length + ' / ' + fl.length, 'lovász-feladat kész ma') +
      csempe(surg, 'sürgős jelzés, nem nyugtázott') +
      csempe(S.lovak.length, 'ló (' + S.lovak.filter(function (l) { return l.tulajdon === 'iskola'; }).length + ' iskola ló)') +
      csempe(et.kesz + ' / ' + et.osszes, 'mai etetés kész') +
      csempe(maiOrak.length, 'iskolai óra ma') +
      csempe(naplo.length, 'pálya-bejegyzés ma') +
      csempe(nyitott.length, 'nyitott jelzés') +
      csempe(lejaro.filter(function (x) { return x.esedekesseg.szint === 'lejart'; }).length + ' / ' + lejaro.length, 'lejárt / 30 napon belül') +
      '</div><div class="racs-ketto"><section class="kartya"><h2>Mai teendők</h2><ul class="lista">';
    L.ETKEZESEK.forEach(function (e) {
      var hatra = S.lovak.filter(function (l) { return L.etetesiAdag(S, l.id, e.kulcs).length && !((S.etetesNaplo[MA] || {})[l.id + '|' + e.kulcs]); });
      h += '<li class="sor-szet"><span>Etetés – ' + esc(e.nev.toLowerCase()) + '</span>' +
        (hatra.length ? '<span class="cimke cimke-figy">' + hatra.length + ' ló hátra</span>' : '<span class="cimke cimke-ok">kész</span>') + '</li>';
    });
    kezeles.forEach(function (l) {
      [['vitamin', 'Vitamin'], ['gyogyszer', 'Gyógyszer']].forEach(function (k) {
        if (l[k[0]] && l[k[0]].kell) h += '<li>' + esc(k[1]) + ': <a href="#" data-act="lonyit" data-id="' + esc(l.id) + '">' + esc(l.nev) + '</a> <span class="halvany kicsi">– ' + esc(l[k[0]].mi) + ', ' + esc(l[k[0]].adagolas) + '</span></li>';
      });
    });
    lejaro.filter(function (x) { return x.esedekesseg.nap <= 0; }).forEach(function (x) {
      h += '<li class="sor-szet"><span>' + esc(x.tipus) + ': <a href="#" data-act="lonyit" data-id="' + esc(x.loId) + '">' + esc(lo(x.loId).nev) + '</a></span>' + esedCimke(x.esedekesseg) + '</li>';
    });
    if (pihen.length) h += '<li>Pihenőnapos: ' + pihen.map(function (l) { return esc(l.nev); }).join(', ') + '</li>';
    h += '</ul><h3 style="margin-top:12px">Mai iskolai órák</h3>' +
      (maiOrak.length ? '<ul class="lista">' + maiOrak.map(function (fs) { return oraKartya(fs); }).join('') + '</ul>' : '<p class="ures">Ma nincs óra.</p>') + '</section>';
    h += '<section class="kartya"><h2>Lejáró tételek (30 nap)</h2>' + (lejaro.length ? '<ul class="lista">' + lejaro.map(function (x) {
      return '<li class="sor-szet"><span class="sor">' + avatar(lo(x.loId)) + '<span><a href="#" data-act="lonyit" data-id="' + esc(x.loId) + '"><strong>' + esc(lo(x.loId).nev) +
        '</strong></a><br><span class="halvany kicsi">' + esc(x.kategoria) + ': ' + esc(x.tipus) + ' · ' + esc(L.datumSzoveg(x.kovetkezo)) + '</span></span></span>' + esedCimke(x.esedekesseg) + '</li>';
    }).join('') + '</ul>' : '<p class="ures">Nincs lejáró tétel.</p>') + '</section></div>';
    h += '<section class="kartya"><h2>Pályák állapota</h2><ul class="lista">' + S.palyak.map(function (p) {
      var b = L.utolsoKarbantartas(S, p.id, 'boronalas'), lo2 = L.utolsoKarbantartas(S, p.id, 'locsolas');
      return '<li><strong>' + esc(p.nev) + '</strong><div class="kicsi">Boronálva: ' + (b ? esc(L.datumSzoveg(b.datum) + ' ' + b.ido) : '–') + ' · Locsolva: ' + (lo2 ? esc(L.datumSzoveg(lo2.datum) + ' ' + lo2.ido) : '–') + '</div></li>';
    }).join('') + '</ul></section>';
    h += '<section class="kartya"><div class="sor-szet"><h2>Nyitott jelzések</h2><button type="button" class="gomb gomb-masod gomb-kicsi" data-act="vful" data-ful="jelzesek">Mind</button></div>' +
      (nyitott.length ? '<ul class="lista">' + nyitott.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Nincs nyitott jelzés.</p>') + '</section>';
    return h;
  }

  function lovakLista() {
    var lejaro = L.lejaroTetelek(S, MA);
    var h = '<h1>Lovak (' + S.lovak.length + ')</h1><div class="racs">';
    S.lovak.forEach(function (l) {
      var sajat = lejaro.filter(function (x) { return x.loId === l.id; });
      var lejart = sajat.filter(function (x) { return x.esedekesseg.szint === 'lejart'; }).length;
      var nyitott = S.jelzesek.filter(function (j) { return j.loId === l.id && j.allapot === 'nyitott'; }).length;
      h += '<button type="button" class="kartya lo-kartya" data-act="lonyit" data-id="' + esc(l.id) + '">' + avatar(l) +
        '<span class="adat"><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">' + esc(l.fajta) + ' · ' + esc(l.kor) + ' éves · box ' + esc(l.box || '–') +
        '<br>' + (l.tulajdon === 'iskola' ? 'Iskola ló' : 'Bértartott: ' + esc(l.gazdaNev)) + '</span><span class="cimkek">' +
        (lejart ? '<span class="cimke cimke-veszely">' + lejart + ' lejárt</span>' : '') +
        (sajat.length - lejart ? '<span class="cimke cimke-figy">' + (sajat.length - lejart) + ' hamarosan</span>' : '') +
        (nyitott ? '<span class="cimke cimke-info">' + nyitott + ' jelzés</span>' : '') +
        (l.gyogyszer && l.gyogyszer.kell ? '<span class="cimke cimke-veszely">gyógyszer</span>' : '') +
        (l.vitamin && l.vitamin.kell ? '<span class="cimke cimke-info">vitamin</span>' : '') +
        ((l.pihenonapok || []).indexOf(MA) >= 0 ? '<span class="cimke cimke-semleges">ma pihen</span>' : '') +
        '</span></span></button>';
    });
    h += '</div><section class="kartya"><h2>Új ló felvétele</h2><form data-form="ujlo"><div class="mezok">' +
      '<div><label for="ul-nev">Név</label><input id="ul-nev" name="nev" required maxlength="40"></div>' +
      '<div><label for="ul-fajta">Fajta</label><input id="ul-fajta" name="fajta" maxlength="40"></div>' +
      '<div><label for="ul-kor">Kor (év)</label><input id="ul-kor" name="kor" type="number" min="0" max="40" value="8"></div>' +
      '<div><label for="ul-t">Tulajdon</label><select id="ul-t" name="tulajdon">' + opciok([{ v: 'iskola', t: 'Iskola ló' }, { v: 'berto', t: 'Bértartott' }]) + '</select></div>' +
      '</div><button class="gomb" type="submit">Felvétel</button></form></section>';
    return h;
  }

  function loAdatlap(id) {
    var l = L.keres(S.lovak, id);
    if (!l) { UI.loId = null; return lovakLista(); }
    var vit = l.vitamin || {}, gy = l.gyogyszer || {};
    var boxok = L.osszesBox(S).map(function (b) {
      var lak = L.boxLakoja(S, b).filter(function (x) { return x.id !== l.id; });
      return { v: b, t: b + (lak.length ? ' (foglalt: ' + lak[0].nev + ')' : ' (üres)') };
    });
    var h = '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="vissza">‹ Vissza a lovakhoz</button>';
    h += '<div class="sor" style="margin:12px 0">' + avatar(l, true) + '<div style="min-width:0;flex:1"><h1 style="margin:0">' + esc(l.nev) + '</h1><span class="halvany">' +
      esc(l.fajta) + ' · ' + esc(l.kor) + ' éves · box ' + esc(l.box || '–') + ' · ' + (l.tulajdon === 'iskola' ? 'iskola ló' : 'bértartott') + '</span>' +
      '<div class="sor" style="margin-top:6px"><label class="gomb gomb-masod gomb-kicsi foto-gomb" for="foto-in">' + (l.foto ? 'Fotó cseréje' : 'Fotó feltöltése') + '</label>' +
      '<input id="foto-in" class="rejtett" type="file" accept="image/*" data-chg="foto" data-id="' + esc(l.id) + '">' +
      (l.foto ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="fototorol" data-id="' + esc(l.id) + '">Fotó törlése</button>' : '') + '</div></div></div>';
    h += '<section class="kartya"><h2>Alapadatok</h2><form data-form="loadat" data-id="' + esc(l.id) + '"><div class="mezok">' +
      '<div><label for="la-nev">Név</label><input id="la-nev" name="nev" value="' + esc(l.nev) + '" required maxlength="40"></div>' +
      '<div><label for="la-fajta">Fajta</label><input id="la-fajta" name="fajta" value="' + esc(l.fajta) + '" maxlength="40"></div>' +
      '<div><label for="la-kor">Kor (év)</label><input id="la-kor" name="kor" type="number" min="0" max="40" value="' + esc(l.kor) + '"></div>' +
      '<div><label for="la-t">Tulajdon</label><select id="la-t" name="tulajdon">' + opciok([{ v: 'iskola', t: 'Iskola ló' }, { v: 'berto', t: 'Bértartott ló' }], l.tulajdon) + '</select></div>' +
      '<div><label for="la-gn">Gazda neve</label><input id="la-gn" name="gazdaNev" value="' + esc(l.gazdaNev) + '" maxlength="60"></div>' +
      '<div><label for="la-gt">Gazda telefonszáma</label><input id="la-gt" name="gazdaTel" type="tel" value="' + esc(l.gazdaTel) + '" maxlength="30"></div>' +
      '<div><label for="la-av">Állatorvos</label><input id="la-av" name="allatorvos" value="' + esc(l.allatorvos) + '" maxlength="80"></div>' +
      '<div><label for="la-kv">Kovács</label><input id="la-kv" name="kovacs" value="' + esc(l.kovacs) + '" maxlength="80"></div>' +
      '<div><label for="la-box">Box</label><select id="la-box" name="box"><option value="">nincs boxa</option>' + opciok(boxok, l.box) + '</select></div>' +
      '<div><label for="la-k">Karám</label><select id="la-k" name="karamId"><option value="">nincs</option>' + opciok(S.istallo.karamok.map(function (k) { return { v: k.id, t: k.nev }; }), l.karamId) + '</select></div>' +
      '<div><label for="la-max">Napi max. óraszám (iskola ló)</label><input id="la-max" name="maxNapiOra" type="number" min="0" max="8" step="0.5" value="' + esc(l.maxNapiOra) + '"></div>' +
      '<div class="mezo-teljes kezeles"><label class="pipa"><input type="checkbox" name="vitKell"' + (vit.kell ? ' checked' : '') + '> Vitamin / kiegészítő kell</label>' +
      '<div class="mezok" style="margin:6px 0 0"><div><label for="la-vm">Mi?</label><input id="la-vm" name="vitMi" value="' + esc(vit.mi) + '" maxlength="80"></div>' +
      '<div><label for="la-va">Adagolás</label><input id="la-va" name="vitAdag" value="' + esc(vit.adagolas) + '" maxlength="80"></div></div></div>' +
      '<div class="mezo-teljes kezeles"><label class="pipa"><input type="checkbox" name="gyKell"' + (gy.kell ? ' checked' : '') + '> Gyógyszer kell</label>' +
      '<div class="mezok" style="margin:6px 0 0"><div><label for="la-gm">Mi?</label><input id="la-gm" name="gyMi" value="' + esc(gy.mi) + '" maxlength="80"></div>' +
      '<div><label for="la-ga">Adagolás</label><input id="la-ga" name="gyAdag" value="' + esc(gy.adagolas) + '" maxlength="80"></div></div></div>' +
      '<div class="mezo-teljes"><label for="la-megj">Megjegyzés</label><textarea id="la-megj" name="megjegyzes" maxlength="300">' + esc(l.megjegyzes) + '</textarea></div>' +
      '</div><button class="gomb" type="submit">Mentés</button></form></section>';
    h += '<section class="kartya"><h2>A mai napja</h2>' + idovonal(l.id, MA) +
      (l.karamozas && +l.karamozas.oraNap > 0 ? '<p class="kicsi">Kért karámozás (' + esc(l.karamozas.kerte || 'gazda') + '): napi ' + esc(l.karamozas.oraNap) + ' óra, ' +
        esc((L.KARAM_SAVOK[l.karamozas.sav] || L.KARAM_SAVOK.mindegy).nev) + '.</p>' : '') + '</section>';
    var tak = S.takarmany[l.id] || [];
    h += '<section class="kartya"><h2>Mennyit eszik (takarmány-adag)</h2><p class="halvany kicsi">Mennyiség etetésenként. A módosítás azonnal mentődik, és a lovász mai listájában is megjelenik.</p>';
    tak.forEach(function (s, i) {
      var a = 'data-chg="tak" data-id="' + esc(l.id) + '" data-i="' + i + '"';
      h += '<div class="tak-sor"><div class="tak-fajta"><label>Takarmány</label><input ' + a + ' data-mezo="fajta" value="' + esc(s.fajta) + '" maxlength="40"></div>' +
        L.ETKEZESEK.map(function (e) {
          return '<div><label>' + esc(e.nev) + '</label><input ' + a + ' data-mezo="' + e.kulcs + '" type="number" min="0" step="0.1" inputmode="decimal" value="' + esc(s[e.kulcs]) + '"></div>';
        }).join('') +
        '<div><label>Egység</label><select ' + a + ' data-mezo="egyseg">' + opciok(['kg', 'l', 'adag', 'marék'], s.egyseg) + '</select></div>' +
        '<div><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="taktorol" data-id="' + esc(l.id) + '" data-i="' + i + '" aria-label="Sor törlése">✕</button></div></div>';
    });
    if (!tak.length) h += '<p class="ures">Még nincs takarmány megadva.</p>';
    h += '<button type="button" class="gomb gomb-masod" data-act="takuj" data-id="' + esc(l.id) + '">+ Takarmány hozzáadása</button></section>';
    h += rekordSzekcio(l, 'oltasok', 'Oltások', ['Lóinfluenza', 'Tetanusz', 'Veszettség', 'Herpesz (EHV)', 'Egyéb'], 365, false);
    h += rekordSzekcio(l, 'egeszseg', 'Féregtelenítés, állatorvos', ['Féregtelenítés', 'Állatorvosi vizsgálat', 'Fogászat', 'Egyéb kezelés'], 90, false);
    h += rekordSzekcio(l, 'patak', 'Körmölés / patkolás', ['Körmölés', 'Patkolás'], 49, true);
    var jel = S.jelzesek.filter(function (j) { return j.loId === l.id; });
    h += '<section class="kartya"><h2>Jelzések erről a lóról</h2>' + (jel.length ? '<ul class="lista">' + jel.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Nincs jelzés.</p>') + '</section>';
    return h;
  }

  function rekordSzekcio(l, gyujtemeny, cim, tipusok, alapIntervallum, kovaccsal, csakOlvas) {
    var lista = (S[gyujtemeny] || []).filter(function (r) { return r.loId === l.id; }).sort(function (a, b) { return a.datum < b.datum ? 1 : -1; });
    var aktualis = L.aktualisRekordok(lista).map(function (r) { return r.id; });
    var h = '<section class="kartya"><h2>' + esc(cim) + '</h2>';
    h += lista.length ? '<ul class="lista">' + lista.map(function (r) {
      var akt = aktualis.indexOf(r.id) >= 0;
      return '<li class="sor-szet"><span><strong>' + esc(r.tipus) + '</strong> <span class="halvany kicsi">· utolsó: ' + esc(L.datumSzoveg(r.datum)) + (r.kovacs ? ' · ' + esc(r.kovacs) : '') + '</span>' +
        (r.megjegyzes ? '<br><span class="kicsi">' + esc(r.megjegyzes) + '</span>' : '') +
        '<br><span class="kicsi">Következő: ' + (r.kovetkezo ? esc(L.datumSzoveg(r.kovetkezo)) : '–') + '</span></span><span class="sor">' +
        (akt ? esedCimke(L.esedekesseg(r.kovetkezo, MA)) : '<span class="cimke cimke-semleges">korábbi</span>') +
        (csakOlvas ? '' : '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rektorol" data-gy="' + gyujtemeny + '" data-id="' + esc(r.id) + '" aria-label="Bejegyzés törlése">✕</button>') + '</span></li>';
    }).join('') + '</ul>' : '<p class="ures">Nincs bejegyzés.</p>';
    if (csakOlvas) return h + '</section>';
    var p = 'r-' + gyujtemeny;
    h += '<form data-form="rekord" data-gy="' + gyujtemeny + '" data-id="' + esc(l.id) + '" style="margin-top:12px"><h3>Új bejegyzés</h3><div class="mezok">' +
      '<div><label for="' + p + '-t">Típus</label><select id="' + p + '-t" name="tipus">' + opciok(tipusok) + '</select></div>' +
      '<div><label for="' + p + '-d">Dátum</label><input id="' + p + '-d" name="datum" type="date" value="' + MA + '" required></div>' +
      '<div><label for="' + p + '-k">Következő esedékes</label><input id="' + p + '-k" name="kovetkezo" type="date" value="' + L.napHozzaad(MA, alapIntervallum) + '"></div>' +
      (kovaccsal ? '<div><label for="' + p + '-kv">Kovács</label><input id="' + p + '-kv" name="kovacs" maxlength="60" value="' + esc(l.kovacs) + '"></div>' : '') +
      '<div class="mezo-teljes"><label for="' + p + '-m">Megjegyzés</label><input id="' + p + '-m" name="megjegyzes" maxlength="200"></div>' +
      '</div><button class="gomb gomb-masod" type="submit">Hozzáadás</button></form></section>';
    return h;
  }

  /* ---------- istálló ---------- */
  function istalloSzerkeszto() {
    var ist = S.istallo, h = '';
    var hontalan = L.hontalanLovak(S);
    if (hontalan.length) h += '<div class="hiba">Box nélküli ló: ' + hontalan.map(function (l) { return esc(l.nev); }).join(', ') + '. Rendeld hozzá lent, vagy az adatlapján.</div>';
    h += '<div class="racs-ketto">';
    ist.sorok.forEach(function (s) {
      var kodok = L.boxKodok(s), n = +s.boxDb || 0;
      var oldalak = s.tipus === 'dupla' ? [kodok.slice(0, n), kodok.slice(n)] : [kodok];
      void oldalak;
      h += '<section class="kartya"><div class="sor-szet"><h2>' + esc(s.nev) + '</h2><span class="cimke cimke-semleges">' + (s.tipus === 'dupla' ? 'dupla sor' : 'egyes sor') + ' · ' + kodok.length + ' box</span></div>';
      h += '<form data-form="sor" data-id="' + esc(s.id) + '" class="mezok" style="margin-top:12px">' +
        '<div><label>Név</label><input name="nev" value="' + esc(s.nev) + '" maxlength="40"></div>' +
        '<div><label>Jel (betű)</label><input name="kod" value="' + esc(s.kod) + '" maxlength="3"></div>' +
        '<div><label>Elrendezés</label><select name="tipus">' + opciok([{ v: 'egyes', t: 'Egyes sor' }, { v: 'dupla', t: 'Dupla sor (két oldal)' }], s.tipus) + '</select></div>' +
        '<div><label>Box ' + (s.tipus === 'dupla' ? 'oldalanként' : 'száma') + '</label><input name="boxDb" type="number" min="1" max="30" value="' + esc(s.boxDb) + '"></div>' +
        '<div class="sor mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Sor mentése</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="sortorol" data-id="' + esc(s.id) + '">Sor törlése</button></div></form></section>';
    });
    h += '</div><section class="kartya"><h2>Új istállósor</h2><form data-form="ujsor" class="mezok">' +
      '<div><label for="us-n">Név</label><input id="us-n" name="nev" placeholder="pl. C sor (új épület)" maxlength="40" required></div>' +
      '<div><label for="us-k">Jel (betű)</label><input id="us-k" name="kod" maxlength="3" required></div>' +
      '<div><label for="us-t">Elrendezés</label><select id="us-t" name="tipus">' + opciok([{ v: 'egyes', t: 'Egyes sor' }, { v: 'dupla', t: 'Dupla sor (két oldal)' }]) + '</select></div>' +
      '<div><label for="us-b">Box (oldalanként)</label><input id="us-b" name="boxDb" type="number" min="1" max="30" value="4"></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Sor hozzáadása</button></div></form></section>';
    h += '<section class="kartya"><h2>Karámok</h2><ul class="lista">';
    ist.karamok.forEach(function (k) {
      var lakok = S.lovak.filter(function (l) { return l.karamId === k.id; });
      h += '<li><div class="sor-szet"><strong>' + esc(k.nev) + '</strong><span class="cimke ' + (lakok.length > k.kapacitas ? 'cimke-veszely' : 'cimke-ok') + '">' + lakok.length + ' / ' + esc(k.kapacitas) + ' ló</span></div>' +
        '<div class="halvany kicsi">' + (lakok.map(function (l) { return esc(l.nev); }).join(', ') || 'üres') + '</div>' +
        '<form data-form="karam" data-id="' + esc(k.id) + '" class="sor" style="margin-top:6px"><input name="nev" value="' + esc(k.nev) + '" aria-label="Karám neve" style="flex:2;min-width:140px">' +
        '<input name="kapacitas" type="number" min="1" max="50" value="' + esc(k.kapacitas) + '" aria-label="Férőhely" style="flex:1;min-width:70px">' +
        '<button class="gomb gomb-masod gomb-kicsi" type="submit">Mentés</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="karamtorol" data-id="' + esc(k.id) + '">Törlés</button></form></li>';
    });
    h += '</ul><form data-form="ujkaram" class="sor" style="margin-top:12px"><input name="nev" placeholder="Új karám neve" required maxlength="40" style="flex:2;min-width:160px">' +
      '<input name="kapacitas" type="number" min="1" max="50" value="4" aria-label="Férőhely" style="flex:1;min-width:70px"><button class="gomb" type="submit">Karám hozzáadása</button></form></section>';
    h += '<section class="kartya" id="elhelyezes"><h2>Lovak elhelyezése</h2><ul class="lista">' + S.lovak.map(function (l) {
      return '<li class="sor-szet"><span class="sor">' + avatar(l) + '<strong>' + esc(l.nev) + '</strong></span><span class="sor" style="flex:1;justify-content:flex-end">' +
        '<select data-chg="lobox" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' boxa" style="width:auto;min-width:110px"><option value="">nincs box</option>' + opciok(L.osszesBox(S), l.box) + '</select>' +
        '<select data-chg="lokaram" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' karámja" style="width:auto;min-width:130px"><option value="">nincs karám</option>' +
        opciok(S.istallo.karamok.map(function (k) { return { v: k.id, t: k.nev }; }), l.karamId) + '</select></span></li>';
    }).join('') + '</ul></section>';
    return h;
  }

  function istalloNezet() {
    var ist = S.istallo;
    var helyek = [{ v: 'terkep', t: 'Térkép' }].concat(ist.sorok.map(function (x) { return { v: 'sor:' + x.id, t: x.nev }; }),
      ist.karamok.map(function (k) { return { v: 'karam:' + k.id, t: k.nev }; }));
    if (!helyek.some(function (x) { return x.v === UI.istalloHely; })) UI.istalloHely = 'terkep';
    var h = '<h1>Istálló</h1>' + chipek('istallohely', helyek, UI.istalloHely, 'Istálló vagy karám');
    var hontalan = L.hontalanLovak(S);
    if (hontalan.length && UI.szerep === 'vezeto') h += '<div class="hiba">Box nélküli ló: ' + hontalan.map(function (l) { return esc(l.nev); }).join(', ') + '. Rendeld hozzá lent, az „Istálló szerkesztése” részben.</div>';
    var p = UI.istalloHely.split(':');
    if (p[0] === 'sor') h += sorTerkep(L.keres(ist.sorok, p[1]));
    else if (p[0] === 'karam') h += karamNezet(L.keres(ist.karamok, p[1]));
    else h += miniTerkep();
    if (UI.szerep === 'vezeto') h += '<details class="kartya szerkeszto" id="szerkeszto"' + (UI.szerkNyitva ? ' open' : '') + '><summary><strong>Istálló szerkesztése</strong> <span class="halvany kicsi">(sorok, karámok, elhelyezés)</span></summary>' + istalloSzerkeszto() + '</details>';
    return h;
  }
  function miniTerkep() {
    var ist = S.istallo, sorH = 48, gap = 12;
    var mag = Math.max(ist.sorok.length * (sorH + gap), ist.karamok.length * (42 + gap)) + 30;
    var s = '<svg class="mini-terkep" viewBox="0 0 320 ' + mag + '" role="img" aria-label="Az istállók és a karámok térképe">' +
      '<text x="8" y="16" class="t-cim">Istállók</text><text x="196" y="16" class="t-cim">Karámok</text>';
    ist.sorok.forEach(function (r, i) {
      var y = 24 + i * (sorH + gap), kodok = L.boxKodok(r);
      var lakott = kodok.filter(function (k) { return L.boxLakoja(S, k).length; }).length;
      s += '<g class="t-elem" data-act="istallohely" data-id="sor:' + esc(r.id) + '" tabindex="0" role="button" aria-label="' + esc(r.nev) + ' megnyitása">' +
        '<rect x="8" y="' + y + '" width="172" height="' + sorH + '" rx="6"></rect><text x="16" y="' + (y + 20) + '">' + esc(rovid(r.nev, 22)) + '</text>' +
        '<text x="16" y="' + (y + 38) + '" class="t-kicsi">' + kodok.length + ' box · ' + lakott + ' ló' + (r.tipus === 'dupla' ? ' · két oldal' : '') + '</text></g>';
    });
    ist.karamok.forEach(function (k, i) {
      var y = 24 + i * (42 + gap), db = S.lovak.filter(function (l) { return l.karamId === k.id; }).length;
      s += '<g class="t-elem t-karam" data-act="istallohely" data-id="karam:' + esc(k.id) + '" tabindex="0" role="button" aria-label="' + esc(k.nev) + ' megnyitása">' +
        '<rect x="196" y="' + y + '" width="116" height="42" rx="16"></rect><text x="206" y="' + (y + 18) + '">' + esc(rovid(k.nev, 14)) + '</text>' +
        '<text x="206" y="' + (y + 34) + '" class="t-kicsi">' + db + ' / ' + esc(k.kapacitas) + ' ló</text></g>';
    });
    return '<section class="kartya"><p class="halvany kicsi">Koppints egy istállóra vagy karámra: megnyílik, és látod, melyik oldalon hányadik boxban ki áll, fotóval.</p>' + s + '</svg></section>';
  }
  function boxKartya(kod, sorszam) {
    var lak = L.boxLakoja(S, kod);
    var h = '<div class="box' + (lak.length ? ' foglalt' : '') + (lak.length > 1 ? ' tobb' : '') + '" data-box="' + esc(kod) + '"><span class="kod">' + sorszam + '. box · ' + esc(kod) + '</span>';
    if (!lak.length) return h + '<span class="halvany">üres</span></div>';
    lak.forEach(function (l) {
      var sajat = UI.szerep !== 'berto' || l.gazdaNev === UI.berto;
      if (!sajat) { h += '<span class="halvany kicsi">foglalt</span>'; return; }
      h += '<span class="box-lo">' + avatar(l) + '<strong class="box-nev">' + esc(l.nev) + '</strong></span>';
      if (UI.szerep === 'lovasz' || UI.szerep === 'berto') {
        var et = L.utolsoEtetes(S, l.id), al = L.utolsoAlmolas(S, l.id);
        h += '<span class="box-info">etetve: ' + (et ? esc((et.datum === MA ? 'ma ' : L.datumSzoveg(et.datum) + ' ') + et.ido) : '–') +
          '<br>almolva: ' + (al ? esc((al.datum === MA ? 'ma ' : L.datumSzoveg(al.datum) + ' ') + al.ido + ', ' + al.alom) : '–') + '</span>';
      }
      if (UI.szerep === 'vezeto') h += '<a href="#" data-act="lonyit" data-id="' + esc(l.id) + '" class="kicsi">adatlap</a>';
    });
    return h + '</div>';
  }
  function sorTerkep(r) {
    if (!r) return '';
    var kodok = L.boxKodok(r), n = +r.boxDb || 0;
    var oldalak = r.tipus === 'dupla' ? [['Bal oldal', kodok.slice(0, n)], ['Jobb oldal', kodok.slice(n)]] : [['Egy oldal', kodok]];
    var h = '<section class="kartya sor-terkep"><div class="sor-szet"><h2>' + esc(r.nev) + '</h2><span class="cimke cimke-semleges">' + kodok.length + ' box</span></div><div class="istallo-terkep">';
    oldalak.forEach(function (o, i) {
      if (i === 1) h += '<div class="folyoso">folyosó</div>';
      h += '<div class="oldal-cim kicsi">' + esc(o[0]) + ' · a bejárattól számozva</div><div class="box-sor">' + o[1].map(function (kod, j) { return boxKartya(kod, j + 1); }).join('') + '</div>';
    });
    return h + '</div></section>';
  }
  function karamNezet(k) {
    if (!k) return '';
    var lakok = S.lovak.filter(function (l) { return l.karamId === k.id; });
    return '<section class="kartya"><div class="sor-szet"><h2>' + esc(k.nev) + '</h2><span class="cimke ' + (lakok.length > k.kapacitas ? 'cimke-veszely' : 'cimke-ok') + '">' + lakok.length + ' / ' + esc(k.kapacitas) + ' ló</span></div>' +
      (lakok.length ? '<ul class="lista">' + lakok.map(function (l) {
        var sajat = UI.szerep !== 'berto' || l.gazdaNev === UI.berto;
        if (!sajat) return '<li class="halvany kicsi">másik ló</li>';
        return '<li class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">' + esc(L.helySzoveg(S, l.box)) +
          (l.karamozas && +l.karamozas.oraNap > 0 ? ' · kért karámozás: napi ' + esc(l.karamozas.oraNap) + ' óra' : '') + '</span></span></li>';
      }).join('') + '</ul>' : '<p class="ures">Üres karám.</p>') + '</section>';
  }

  /* ---------- pályák (közös nézet, szerepkör szerint szűrt adatokkal) ---------- */
  function palyakNezet() {
    var h = '<h1>Pályák</h1>';
    h += chipek('palyaval', [{ v: '', t: 'Mind' }].concat(S.palyak.map(function (p) { return { v: p.id, t: p.nev }; })), UI.palyaValaszt, 'Melyik pályát nézed');
    h += fulek([['napi', 'Napi'], ['heti', 'Heti'], ['havi', 'Havi']], UI.palyaNezet, 'palyanezet') + jelmagyarazat();
    var lista = S.palyak.filter(function (p) { return !UI.palyaValaszt || p.id === UI.palyaValaszt; });
    if (!lista.length) { UI.palyaValaszt = ''; lista = S.palyak; }
    if (UI.szerep !== 'lovasz') h += naploUrlap(UI.palyaNap);
    if (UI.szerep === 'vezeto') h += karbantartasPanel(lista);
    if (UI.palyaNezet === 'heti') h += palyaHeti(lista);
    else if (UI.palyaNezet === 'havi') h += palyaHavi(lista);
    else { UI.palyaNezet = 'napi'; h += palyaNapi(lista); }
    return h + szabadHelyKereso(lista);
  }
  function palyaNapi(lista) {
    var d = UI.palyaNap;
    var h = '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyanap" data-d="-1" aria-label="Előző nap">‹</button>' +
      '<input type="date" data-chg="palyanap" value="' + esc(d) + '" aria-label="Nap" style="max-width:180px">' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyanap" data-d="1" aria-label="Következő nap">›</button></div>' +
      '<p class="halvany kicsi" style="text-align:center">' + esc(L.datumSzoveg(d, true)) + '</p><div class="racs-ketto">';
    lista.forEach(function (p) {
      var hasz = L.palyaHasznalatok(S, p.id, d), ossz = L.palyaNapOsszesito(S, p.id, d);
      h += '<section class="kartya palya-kartya" data-palya="' + esc(p.id) + '"><div class="sor-szet"><h2>' + esc(p.nev) + '</h2><span class="cimke cimke-semleges">max. ' + esc(p.kapacitas) + ' lovas</span></div>';
      h += '<div class="ora-racs" aria-label="Óránként egyszerre bent lévő lovasok">';
      ossz.orak.forEach(function (t) {
        h += '<div class="ora-cella szint-' + t.kod + (t.zarva ? ' zarva' : '') + '" title="' + esc(t.kezdes + ': ' + (t.zarva ? L.KARBANTARTAS_TIPUSOK[t.zarva.tipus] + ', lezárva' : t.szoveg + ', ' + t.bent + '/' + t.kap + ' lovas')) +
          '"><span>' + (L.percbe(t.kezdes) / 60) + '</span><b>' + (t.zarva ? '✕' : (t.bent || '')) + '</b></div>';
      });
      h += '</div><p class="kicsi halvany">' + ossz.szabadOra + ' teljesen szabad óra · ' + ossz.telitettOra + ' telített vagy lezárt óra</p>';
      var elemek = [];
      L.karbantartasok(S, p.id, d).forEach(function (k) {
        elemek.push({ kezdes: k.kezdes, html: '<li class="karb-sor"><div class="sor-szet"><span><strong>' + esc(k.kezdes) + '–' + esc(oraVege(k.kezdes, +k.perc || 30)) + '</strong> · ' +
          esc(L.KARBANTARTAS_TIPUSOK[k.tipus]) + '</span><span class="cimke szint-piros">lezárva, nem foglalható</span></div><div class="halvany kicsi">' +
          (k.kesz ? 'elvégezve ' + esc(k.kesz) + (k.keszNev ? ', ' + esc(k.keszNev) : '') : 'a lovász feladatlistáján') + '</div>' +
          (UI.szerep === 'vezeto' && !k.kesz ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" style="margin-top:4px" data-act="karbtorol" data-id="' + esc(k.id) + '">Törlés</button>' : '') + '</li>' });
      });
      orakCsoportositva(hasz.filter(function (x) { return x.forras === 'ora'; }).map(function (x) { return x.rekord; })).forEach(function (fs) {
        elemek.push({ kezdes: fs[0].kezdes, html: oraKartya(fs) });
      });
      hasz.filter(function (x) { return x.forras === 'naplo'; }).forEach(function (x) {
        var e = x.rekord;
        var sajat = UI.szerep === 'vezeto' || (UI.szerep === 'berto' && e.nev === UI.berto) || (UI.szerep === 'oktato' && e.nev === szemely(UI.oktatoId).nev);
        var fw = e.loId ? L.etetesFigyelmeztetes(S, e.loId, e.datum, e.kezdes, x.perc) : null;
        elemek.push({ kezdes: e.kezdes, html: '<li><div class="sor-szet"><span><strong>' + esc(e.kezdes) + '–' + esc(oraVege(e.kezdes, x.perc)) + '</strong> · ' + esc(L.EDZESTIPUSOK[e.edzestipus]) +
          '</span><span class="cimke cimke-semleges">' + esc(x.lovasDb) + ' lovas</span></div><div class="halvany kicsi">' + esc(e.nev) + (e.loId ? ' · ' + esc(lo(e.loId).nev) : '') +
          (e.megjegyzes ? ' · ' + esc(e.megjegyzes) : '') + '</div>' + (sajat ? kiegSzoveg(e.kiegeszitok) : '') + (fw && sajat ? '<div class="kicsi figy-szoveg">⚠ ' + esc(fw) + '</div>' : '') +
          (sajat && e.datum >= MA ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" style="margin-top:4px" data-act="naplotorol" data-id="' + esc(e.id) + '">Törlés</button>' : '') + '</li>' });
      });
      elemek.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
      h += elemek.length ? '<ul class="lista">' + elemek.map(function (x) { return x.html; }).join('') + '</ul>' : '<p class="ures">Erre a napra nincs bejegyzés.</p>';
      h += '</section>';
    });
    return h + '</div>';
  }
  function palyaHeti(lista) {
    var h = hetNav('palyahet', UI.palyaHet);
    lista.forEach(function (p) {
      h += '<section class="kartya"><h2>' + esc(p.nev) + '</h2><div class="het-racs" aria-label="' + esc(p.nev) + ' heti telítettsége"><span></span>';
      for (var m = L.percbe(L.NYITVA.tol); m < L.percbe(L.NYITVA.ig); m += 60) h += '<span class="fej">' + (m / 60) + '</span>';
      for (var i = 0; i < 7; i++) {
        var d = L.napHozzaad(UI.palyaHet, i), o = L.palyaNapOsszesito(S, p.id, d);
        h += '<button type="button" class="nap-fej' + (d === MA ? ' ma' : '') + '" data-act="palyanapra" data-d="' + d + '" title="' + esc(L.datumSzoveg(d, true)) + '">' + NAP_ROVID[i] + '<small>' + (+d.slice(8)) + '</small></button>';
        o.orak.forEach(function (t) {
          h += '<span class="cella szint-' + t.kod + '" title="' + esc(L.datumSzoveg(d) + ' ' + t.kezdes + ': ' + (t.zarva ? 'lezárva (' + L.KARBANTARTAS_TIPUSOK[t.zarva.tipus].toLowerCase() + ')' : t.szoveg + ', ' + t.bent + '/' + t.kap)) + '">' + (t.zarva ? '✕' : (t.bent || '')) + '</span>';
        });
      }
      h += '</div></section>';
    });
    return h + '<p class="halvany kicsi">A sorok a napok, az oszlopok az órák (7–20). Egy napra koppintva a napi nézet nyílik.</p>';
  }
  function palyaHavi(lista) {
    var ho = UI.palyaHo, elso = ho + '-01', utolso = L.napHozzaad(L.napHozzaad(elso, 32).slice(0, 8) + '01', -1);
    var h = '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyaho" data-d="-1" aria-label="Előző hónap">‹ Előző</button><strong>' +
      esc(ho.slice(0, 4) + '. ' + HO_NEV[+ho.slice(5) - 1]) + '</strong><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyaho" data-d="1" aria-label="Következő hónap">Következő ›</button></div>';
    lista.forEach(function (p) {
      h += '<section class="kartya"><h2>' + esc(p.nev) + '</h2><div class="ho-racs">' + NAP_ROVID.map(function (n) { return '<span class="fej">' + n + '</span>'; }).join('');
      for (var k = 0; k < L.hetNapja(elso); k++) h += '<span></span>';
      L.napok(elso, utolso).forEach(function (d) {
        var o = L.palyaNapOsszesito(S, p.id, d);
        h += '<button type="button" class="ho-nap szint-' + o.kod + (d === MA ? ' ma' : '') + '" data-act="palyanapra" data-d="' + d + '" title="' + esc(L.datumSzoveg(d, true) + ': ' + o.szabadOra + ' teljesen szabad óra') + '"><b>' + (+d.slice(8)) + '</b><small>' + o.szabadOra + ' sz.</small></button>';
      });
      h += '</div></section>';
    });
    return h + '<p class="halvany kicsi">A nap színe az egész napos átlagos telítettség (25% alatt zöld, 50% alatt sárga, 75% alatt narancs, fölötte piros); az „sz.” a teljesen szabad órák száma.</p>';
  }
  function szabadHelyKereso(lista) {
    var k = UI.keres;
    var h = '<section class="kartya" id="kereso"><h2>Szabad hely keresése</h2><p class="halvany kicsi">A következő 14 napban' + (UI.palyaValaszt ? ', ezen a pályán: ' + esc(lista[0].nev) : ', minden pályán') + '. A lezárt (boronálás, locsolás) sávok kimaradnak.</p>' +
      '<form data-form="kereses"><div class="radio-sor" style="margin-bottom:10px"><label><input type="radio" name="mod" value="szabad"' + (k.mod !== 'ures' ? ' checked' : '') + '> Van még szabad hely</label>' +
      '<label><input type="radio" name="mod" value="ures"' + (k.mod === 'ures' ? ' checked' : '') + '> Teljesen üres pálya</label></div><div class="mezok">' +
      '<div><label for="k-tol">Mikortól: <output id="k-tol-ki">' + L.pad(k.tol) + ':00</output></label><input id="k-tol" name="tol" type="range" min="7" max="20" step="1" value="' + esc(k.tol) + '" data-ki="k-tol-ki"></div>' +
      '<div><label for="k-ig">Meddig: <output id="k-ig-ki">' + L.pad(k.ig) + ':00</output></label><input id="k-ig" name="ig" type="range" min="8" max="21" step="1" value="' + esc(k.ig) + '" data-ki="k-ig-ki"></div>' +
      '<div><label for="k-p">Időtartam</label><select id="k-p" name="perc">' + opciok([{ v: 30, t: '30 perc' }, { v: 45, t: '45 perc' }, { v: 60, t: '60 perc' }, { v: 90, t: '90 perc' }, { v: 120, t: '2 óra' }], k.perc) + '</select></div></div>' +
      '<fieldset class="nap-pipak"><legend>Melyik nap jó?</legend>' + NAP_ROVID.map(function (n, i) {
        return '<label><input type="checkbox" name="nap" value="' + i + '"' + (k.napok.indexOf(i) >= 0 ? ' checked' : '') + '> ' + n + '</label>';
      }).join('') + '</fieldset><button class="gomb" type="submit">Keresés</button></form>';
    if (UI.keresHiba) h += hibaDoboz([UI.keresHiba]);
    else if (UI.talalat) {
      var t = UI.talalat;
      if (!t.length) h += '<p class="ures" id="talalat-db" data-db="0">Nincs találat ezekkel a feltételekkel. Próbálj tágabb időablakot vagy több napot.</p>';
      else {
        var csop = {}, sor = [];
        t.slice(0, 40).forEach(function (x) { if (!csop[x.datum]) { csop[x.datum] = []; sor.push(x.datum); } csop[x.datum].push(x); });
        h += '<p class="kicsi" id="talalat-db" data-db="' + t.length + '"><strong>' + t.length + ' találat</strong>' + (t.length > 40 ? ' (az első 40 látszik)' : '') + '</p><ul class="lista talalatok">' + sor.map(function (d) {
          return '<li><strong>' + esc(L.datumSzoveg(d, true)) + '</strong><div class="idopontok">' + csop[d].map(function (x) {
            return '<button type="button" class="idopont szint-' + x.kod + '" data-act="talalatbeir" data-d="' + x.datum + '" data-k="' + x.kezdes + '" data-p="' + esc(x.palyaId) + '" data-perc="' + esc(k.perc) + '">' +
              esc(x.kezdes + '–' + x.vege) + '<small>' + esc(palya(x.palyaId).nev) + ' · ' + esc(x.szoveg) + '</small></button>';
          }).join('') + '</div></li>';
        }).join('') + '</ul><p class="halvany kicsi">Koppints egy időpontra: azzal töltöm ki a beíró űrlapot.</p>';
      }
    }
    return h + '</section>';
  }
  function karbantartasPanel(lista) {
    var h = '<section class="kartya" id="karbantartas"><h2>Boronálás, locsolás</h2><p class="halvany kicsi">A betervezett karbantartás alatt a pálya le van zárva (oda senki nem foglalhat), és a lovász napi feladatai közé kerül. Az „utoljára” a lovász pipája szerint.</p><ul class="lista">';
    lista.forEach(function (p) {
      h += '<li class="karb-palya" data-palya="' + esc(p.id) + '"><strong>' + esc(p.nev) + '</strong>' + Object.keys(L.KARBANTARTAS_TIPUSOK).map(function (t) {
        var u = L.utolsoKarbantartas(S, p.id, t), kv = L.kovetkezoKarbantartas(S, p.id, t, MA);
        return '<div class="kicsi karb-' + t + '">' + esc(L.KARBANTARTAS_TIPUSOK[t]) + ': utoljára ' + (u ? '<strong>' + esc(L.datumSzoveg(u.datum, true) + ' ' + u.ido) + '</strong>' + (u.ki ? ' (' + esc(u.ki) + ')' : '') : '<em>még nem volt</em>') +
          (kv ? ' · következő: ' + esc(L.datumSzoveg(kv.datum) + ' ' + kv.kezdes) : '') + '</div>';
      }).join('') + '</li>';
    });
    h += '</ul><details' + (UI.karbHiba.length ? ' open' : '') + '><summary><strong>+ Boronálás / locsolás betervezése</strong></summary>' + hibaDoboz(UI.karbHiba) +
      '<form data-form="karb" style="margin-top:10px"><div class="mezok">' +
      '<div><label for="kb-p">Pálya</label><select id="kb-p" name="palyaId">' + opciok(S.palyak.map(function (p) { return { v: p.id, t: p.nev }; }), UI.palyaValaszt) + '</select></div>' +
      '<div><label for="kb-t">Mi</label><select id="kb-t" name="tipus">' + opciok(Object.keys(L.KARBANTARTAS_TIPUSOK).map(function (k) { return { v: k, t: L.KARBANTARTAS_TIPUSOK[k] }; })) + '</select></div>' +
      '<div><label for="kb-d">Nap</label><input id="kb-d" name="datum" type="date" min="' + MA + '" value="' + esc(UI.palyaNap >= MA ? UI.palyaNap : MA) + '"></div>' +
      '<div><label for="kb-k">Kezdés</label><select id="kb-k" name="kezdes">' + idoOpciok('07:00') + '</select></div>' +
      '<div><label for="kb-h">Időtartam</label><select id="kb-h" name="perc">' + opciok([{ v: 30, t: '30 perc' }, { v: 45, t: '45 perc' }, { v: 60, t: '60 perc' }], 30) + '</select></div>' +
      '<div><label for="kb-i">Ismétlés</label><select id="kb-i" name="ismetles">' + opciok([{ v: 1, t: 'csak ezen a napon' }, { v: 7, t: 'naponta, 7 napig' }, { v: 14, t: 'naponta, 14 napig' }], 1) + '</select></div>' +
      '</div><button class="gomb" type="submit">Betervezés</button></form></details></section>';
    return h;
  }

  function naploUrlap(d) {
    var nev = '', lovak = S.lovak, e = UI.naploElo || {};
    if (UI.szerep === 'berto') { nev = UI.berto; lovak = S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; }); }
    else if (UI.szerep === 'oktato') nev = szemely(UI.oktatoId).nev;
    var nyitva = UI.naploHiba.length || UI.naploFigy.length || UI.naploElo, fizetos = UI.szerep === 'berto';
    return '<details class="kartya" id="naploform"' + (nyitva ? ' open' : '') + '><summary><strong>+ Pálya foglalása / beírása</strong> <span class="halvany kicsi">(saját edzés: futószár, sík vagy ugró)</span></summary>' +
      hibaDoboz(UI.naploHiba) + '<form data-form="naplo"' + (fizetos ? ' data-arelo="naplo"' : '') + ' style="margin-top:12px">' +
      (UI.naploFigy.length ? '<div class="figy-doboz" role="alert"><strong>Etetés utáni pihenő:</strong><ul>' + UI.naploFigy.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
        '</ul><label class="pipa"><input type="checkbox" name="megerosit"> Tudom, mégis beírom (csak könnyű munka lesz)</label></div>' : '') +
      '<div class="mezok">' +
      '<div><label for="n-p">Pálya</label><select id="n-p" name="palyaId">' + opciok(S.palyak.map(function (p) { return { v: p.id, t: p.nev }; }), e.palyaId || UI.palyaValaszt) + '</select></div>' +
      '<div><label for="n-d">Nap</label><input id="n-d" name="datum" type="date" value="' + esc(e.datum || (d >= MA ? d : MA)) + '" min="' + MA + '" required></div>' +
      '<div><label for="n-k">Kezdés</label><select id="n-k" name="kezdes">' + idoOpciok(e.kezdes || '17:00') + '</select></div>' +
      '<div><label for="n-h">Időtartam</label><select id="n-h" name="perc">' + opciok([{ v: 30, t: '30 perc' }, { v: 45, t: '45 perc' }, { v: 60, t: '60 perc' }, { v: 90, t: '90 perc' }, { v: 120, t: '2 óra' }], e.perc || 60) + '</select></div>' +
      '<div class="mezo-teljes"><label>Edzés típusa</label><div class="radio-sor">' + Object.keys(L.EDZESTIPUSOK).map(function (k) {
        return '<label><input type="radio" name="edzestipus" value="' + k + '"' + (k === (e.edzestipus || 'sik') ? ' checked' : '') + '> ' + esc(L.EDZESTIPUSOK[k]) + '</label>';
      }).join('') + '</div></div>' +
      '<div><label for="n-n">Ki lovagol / ki írja be</label><input id="n-n" name="nev" value="' + esc(e.nev || nev) + '" maxlength="60" required' + (UI.szerep === 'berto' && szemelyem() ? ' readonly' : '') + '></div>' +
      '<div><label for="n-l">Ló</label><select id="n-l" name="loId">' + (UI.szerep === 'berto' ? '' : '<option value="">nincs megadva</option>') +
      opciok(lovak.map(function (l) { return { v: l.id, t: l.nev }; }), e.loId) + '</select></div>' +
      '<div><label for="n-db">Lovasok száma</label><input id="n-db" name="lovasDb" type="number" min="1" max="10" value="' + esc(e.lovasDb || 1) + '"></div>' +
      kiegPipak('kieg', e.kiegeszitok) +
      '<div class="mezo-teljes"><label for="n-m">Megjegyzés</label><input id="n-m" name="megjegyzes" maxlength="120" value="' + esc(e.megjegyzes || '') + '" placeholder="pl. akadályokat felállítom, utána visszapakolom"></div>' +
      (fizetos ? fizModValaszto('fizmod', e.fizmod || 'havi', true) + '<div class="mezo-teljes"><label>Fizetendő, tételesen</label><div class="ar-elo" aria-live="polite">' +
        tetelTabla(L.naploTetelek(S, { palyaId: e.palyaId || UI.palyaValaszt || (S.palyak[0] || {}).id, perc: e.perc || 60, lovasDb: e.lovasDb || 1, kiegeszitok: e.kiegeszitok || [] })) +
        '</div><p class="kicsi lemondas-szabaly">' + esc(L.lemondasSzabaly(S)) + '</p></div>' : '') +
      '</div><button class="gomb" type="submit">Beírás</button>' + (UI.naploElo ? ' <button type="button" class="gomb gomb-szellem" data-act="naplomegse">Mégse</button>' : '') + '</form></details>';
  }

  /* ---------- naptár (oktató: saját; vezető: mind) ---------- */
  function naptarNezet(sajatOktatoId) {
    var szuro = sajatOktatoId || UI.naptarOktato;
    var h = '<h1>Naptár' + (sajatOktatoId ? ' – ' + esc(szemely(sajatOktatoId).nev) : '') + '</h1>';
    if (!sajatOktatoId) {
      h += '<div class="kartya" style="padding:12px"><label for="nt-o">Oktató</label><select id="nt-o" data-chg="naptaroktato"><option value="">Mindenki</option>' +
        opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.naptarOktato) + '</select></div>';
    }
    if (UI.ujOra) h += oraUrlap();
    h += jelmagyarazat() + hetNav('naptarhet', UI.naptarHet) + '<div class="napok">';
    for (var i = 0; i < 7; i++) {
      var d = L.napHozzaad(UI.naptarHet, i);
      var csop = orakCsoportositva(napFoglalasai(d, function (f) { return !szuro || f.oktatoId === szuro; }));
      h += '<div class="nap' + (d === MA ? ' ma' : '') + '"><div class="sor-szet"><h3>' + esc(L.datumSzoveg(d, true)) + '</h3>' +
        (d >= MA ? '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="ujora" data-d="' + d + '" aria-label="Új óra ' + esc(L.datumSzoveg(d)) + '">+ Óra</button>' : '') + '</div>' + napiCsik(d) +
        (csop.length ? '<ul class="lista">' + csop.map(function (fs) { return oraKartya(fs, { lemond: true }); }).join('') + '</ul>' : '<p class="ures kicsi">Nincs óra</p>') + '</div>';
    }
    h += '</div><p class="halvany kicsi" style="margin-top:12px">Ez a naptár lesz később az online időpontfoglaló alapja: a vendég az oktató szabad idősávjaiból választ majd.</p>';
    return h;
  }

  function oraAlap() {
    var u = UI.ujOra;
    return { datum: u.datum, kezdes: u.kezdes, tipus: u.tipus, oktatoId: u.oktatoId, palyaId: u.tipus === 'terep' ? null : u.palyaId };
  }
  function oraUrlap() {
    var u = UI.ujOra, alap = oraAlap(), t = L.ORATIPUSOK[u.tipus];
    var iskolaLovak = S.lovak.filter(function (l) { return l.iskolalo; });
    var allapotok = iskolaLovak.map(function (l) { return { lo: l, hibak: L.foglalasEllenorzes(S, Object.assign({}, alap, { loId: l.id }), null, { beosztas: false }) }; });
    var elerheto = allapotok.filter(function (x) { return !x.hibak.length; });
    // ha egy ló sem elérhető: a minden lónál azonos ok (oktató foglalt, pálya tele) külön kiírva
    var kozos = elerheto.length || !allapotok.length ? [] : allapotok[0].hibak.filter(function (x) {
      return allapotok.every(function (y) { return y.hibak.indexOf(x) >= 0; });
    });
    if (u.loId && !elerheto.some(function (x) { return x.lo.id === u.loId; })) u.loId = '';
    var h = '<section class="kartya kiemelt-keret" id="oraurlap"><div class="sor-szet"><h2>Új óra: ' + esc(L.datumSzoveg(u.datum, true)) + '</h2><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="oramegse">Mégse</button></div>' +
      hibaDoboz(UI.oraHiba) + '<form data-form="ora"><div class="mezok">';
    if (UI.szerep === 'vezeto') h += '<div><label for="o-o">Oktató</label><select id="o-o" data-chg="ujora" data-mezo="oktatoId">' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), u.oktatoId) + '</select></div>';
    h += '<div><label for="o-d">Nap</label><input id="o-d" type="date" min="' + MA + '" data-chg="ujora" data-mezo="datum" value="' + esc(u.datum) + '"></div>' +
      '<div><label for="o-k">Kezdés</label><select id="o-k" data-chg="ujora" data-mezo="kezdes">' + idoOpciok(u.kezdes) + '</select></div>' +
      '<div><label for="o-t">Óratípus</label><select id="o-t" data-chg="ujora" data-mezo="tipus">' + opciok(Object.keys(L.ORATIPUSOK).map(function (k) { return { v: k, t: L.ORATIPUSOK[k].nev + ' (' + L.ORATIPUSOK[k].perc + ' perc)' }; }), u.tipus) + '</select></div>' +
      (u.tipus !== 'terep' ? '<div><label for="o-p">Pálya</label><select id="o-p" data-chg="ujora" data-mezo="palyaId">' + opciok(S.palyak.map(function (p) { return { v: p.id, t: p.nev }; }), u.palyaId) + '</select></div>' : '') +
      '<div><label for="o-tan">Tanítvány</label><select id="o-tan" data-chg="ujora" data-mezo="tanuloId"><option value="">+ Új tanítvány…</option>' +
      opciok(S.tanulok.slice().sort(function (a, b) { return a.nev.localeCompare(b.nev, 'hu'); }).map(function (x) { return { v: x.id, t: x.nev + ' (' + x.szint + ')' }; }), u.tanuloId) + '</select></div>';
    if (!u.tanuloId) {
      h += '<div><label for="o-tn">Új tanítvány neve</label><input id="o-tn" data-chg="ujora" data-mezo="ujNev" value="' + esc(u.ujNev) + '" maxlength="60"></div>' +
        '<div><label for="o-tt">Telefon</label><input id="o-tt" type="tel" data-chg="ujora" data-mezo="ujTel" value="' + esc(u.ujTel) + '" placeholder="+36 30 000 0000"></div>' +
        '<div><label for="o-ts">Szint</label><select id="o-ts" data-chg="ujora" data-mezo="ujSzint">' + opciok(L.SZINTEK, u.ujSzint) + '</select></div>';
    }
    h += '<div class="mezo-teljes"><label for="o-l">Iskola ló (csak az ebben az időpontban elérhetők) – ' + elerheto.length + ' / ' + iskolaLovak.length + ' elérhető</label>' +
      '<select id="o-l" data-chg="ujora" data-mezo="loId"><option value="">Válassz lovat…</option>' + opciok(elerheto.map(function (x) {
        var perc = L.loNapiPerc(S, x.lo.id, u.datum);
        return { v: x.lo.id, t: x.lo.nev + ' – ma már ' + (perc / 60) + ' / ' + x.lo.maxNapiOra + ' óra' + (L.etetesUtkozes(S, x.lo.id, u.datum, u.kezdes, t.perc) ? ' · ⚠ etetés után' : '') };
      }), u.loId) + '</select></div>' + kiegPipak('kieg', u.kieg, 'ujorakieg') + '</div>';
    if (u.loId && L.etetesUtkozes(S, u.loId, u.datum, u.kezdes, t.perc)) h += '<div class="figy-doboz" role="alert">⚠ ' + esc(L.etetesFigyelmeztetes(S, u.loId, u.datum, u.kezdes, t.perc)) + ' Válassz másik lovat vagy időpontot, ha komoly munka lesz.</div>';
    if (kozos.length) h += hibaDoboz(kozos);
    var nemElerheto = allapotok.filter(function (x) { return x.hibak.length; });
    if (nemElerheto.length && !kozos.length) {
      h += '<details class="kicsi" style="margin-bottom:12px"><summary>Nem elérhető lovak (' + nemElerheto.length + ') és miért</summary><ul>' +
        nemElerheto.map(function (x) { return '<li><strong>' + esc(x.lo.nev) + '</strong>: ' + esc(x.hibak[0]) + '</li>'; }).join('') + '</ul></details>';
    }
    h += '<p class="halvany kicsi">Vége: ' + esc(oraVege(u.kezdes, t.perc)) + (t.kapacitas > 1 ? ' · csoportos: ugyanerre az időpontra több tanítvány is felvehető (max. ' + t.kapacitas + ')' : '') + '</p>' +
      '<button class="gomb" type="submit">Óra rögzítése</button></form></section>';
    return h;
  }

  /* ---------- tanítványok ---------- */
  function tanulokLista() {
    var k = UI.tanKeres.toLowerCase();
    var lista = S.tanulok.filter(function (t) { return !k || t.nev.toLowerCase().indexOf(k) >= 0; })
      .sort(function (a, b) { return a.nev.localeCompare(b.nev, 'hu'); });
    var h = '<h1>Tanítványok (' + S.tanulok.length + ')</h1><div class="kartya" style="padding:12px"><label for="tk">Keresés név szerint</label><input id="tk" type="search" data-chg="tankeres" value="' + esc(UI.tanKeres) + '"></div><div class="racs">';
    lista.forEach(function (t) {
      var naplo = S.edzesnaplo.filter(function (n) { return n.tanuloId === t.id; }).sort(function (a, b) { return a.datum < b.datum ? 1 : -1; });
      h += '<button type="button" class="kartya lo-kartya" data-act="tannyit" data-id="' + esc(t.id) + '"><span class="monogram" style="background:var(--kiemelt);color:var(--kiemelt-szoveg)" aria-hidden="true">' +
        esc(t.nev.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2)) + '</span><span class="adat"><strong>' + esc(t.nev) + '</strong><br><span class="halvany kicsi">' +
        esc(t.szint) + ' · ' + esc(szemely(t.oktatoId).nev) + '<br>' + (naplo.length ? 'Utolsó edzés: ' + esc(L.datumSzoveg(naplo[0].datum)) + ' – ' + esc(naplo[0].focel) : 'Még nincs edzésnapló') + '</span></span></button>';
    });
    if (!lista.length) h += '<p class="ures">Nincs találat.</p>';
    return h + '</div>';
  }

  function tanuloAdatlap(id) {
    var t = tanulo(id);
    if (!t) { UI.tanuloId = null; return tanulokLista(); }
    var naplo = S.edzesnaplo.filter(function (n) { return n.tanuloId === t.id; }).sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0; });
    var jovo = S.foglalasok.filter(function (f) { return f.tanuloId === t.id && f.datum >= MA && f.allapot !== 'lemondva'; })
      .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
    var en = UI.szerep === 'oktato' ? UI.oktatoId : t.oktatoId;
    var h = '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="tanvissza">‹ Vissza a tanítványokhoz</button><h1 style="margin-top:12px">' + esc(t.nev) + '</h1>' +
      '<p class="halvany">' + esc(t.telefon) + ' · ' + esc(t.szint) + ' · felelős oktató: ' + esc(szemely(t.oktatoId).nev) + '</p>';
    if (UI.szerep === 'oktato' && t.oktatoId !== UI.oktatoId) h += '<p class="cimke cimke-info" style="white-space:normal">Másik oktató tanítványa – az alábbiakból látod, hol tart és mit érdemes fejleszteni.</p>';
    h += '<div class="racs-ketto"><section class="kartya"><h2>Hol tart, mik a célok</h2><form data-form="tanulo" data-id="' + esc(t.id) + '"><div class="mezok">' +
      '<div><label for="ta-n">Név</label><input id="ta-n" name="nev" value="' + esc(t.nev) + '" maxlength="60" required></div>' +
      '<div><label for="ta-t">Telefon</label><input id="ta-t" name="telefon" type="tel" value="' + esc(t.telefon) + '" maxlength="30"></div>' +
      '<div><label for="ta-s">Szint</label><select id="ta-s" name="szint">' + opciok(L.SZINTEK, t.szint) + '</select></div>' +
      '<div><label for="ta-o">Felelős oktató</label><select id="ta-o" name="oktatoId">' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), t.oktatoId) + '</select></div>' +
      '<div class="mezo-teljes"><label for="ta-tu">Mit tud már</label><textarea id="ta-tu" name="tudas" maxlength="500">' + esc(t.tudas) + '</textarea></div>' +
      '<div class="mezo-teljes"><label for="ta-c">Célok</label><textarea id="ta-c" name="celok" maxlength="500">' + esc(t.celok) + '</textarea></div>' +
      '<div class="mezo-teljes"><label for="ta-f">Mit érdemes fejleszteni</label><textarea id="ta-f" name="fejlesztendo" maxlength="500">' + esc(t.fejlesztendo) + '</textarea></div>' +
      '</div><button class="gomb" type="submit">Mentés</button></form></section>';
    h += '<section class="kartya"><h2>Edzésnapló</h2><form data-form="edzes" data-id="' + esc(t.id) + '"><div class="mezok">' +
      '<div><label for="en-d">Dátum</label><input id="en-d" name="datum" type="date" value="' + MA + '" required></div>' +
      '<div><label for="en-o">Oktató</label><select id="en-o" name="oktatoId">' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), en) + '</select></div>' +
      '<div class="mezo-teljes"><label for="en-c">Az edzés fő célja</label><input id="en-c" name="focel" maxlength="120" required placeholder="pl. vágta-felvétel jobb kézre"></div>' +
      '<div class="mezo-teljes"><label for="en-m">Hogy ment, mire figyeljen a következő oktató</label><textarea id="en-m" name="megjegyzes" maxlength="500"></textarea></div>' +
      '</div><button class="gomb gomb-masod" type="submit">Bejegyzés hozzáadása</button></form>' +
      (naplo.length ? '<ul class="lista" style="margin-top:12px">' + naplo.map(function (n) {
        return '<li><div class="sor-szet"><strong>' + esc(n.focel) + '</strong><span class="halvany kicsi">' + esc(L.datumSzoveg(n.datum)) + ' · ' + esc(szemely(n.oktatoId).nev) + '</span></div>' +
          (n.megjegyzes ? '<p class="kicsi" style="margin:4px 0 0">' + esc(n.megjegyzes) + '</p>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs bejegyzés.</p>') + '</section></div>';
    h += '<section class="kartya"><h2>Következő órái</h2>' + (jovo.length ? '<ul class="lista">' + jovo.map(function (f) {
      return '<li>' + esc(L.datumSzoveg(f.datum, true)) + ' ' + esc(f.kezdes) + ' · ' + esc(tipusNev(f.tipus)) + ' · ' + esc(szemely(f.oktatoId).nev) + ' · ló: ' + esc(lo(f.loId).nev) + '</li>';
    }).join('') + '</ul>' : '<p class="ures">Nincs foglalt órája.</p>') + '</section>';
    return h;
  }

  /* ---------- statisztika ---------- */
  function statIdoszak() {
    if (UI.statIdo === 'honap') { var e = MA.slice(0, 8) + '01'; var k = L.napHozzaad(L.napHozzaad(e, 32).slice(0, 8) + '01', -1); return [e, k, 'ez a hónap']; }
    if (UI.statIdo === '30') return [L.napHozzaad(MA, -29), MA, 'utolsó 30 nap'];
    return [L.hetfo(MA), L.napHozzaad(L.hetfo(MA), 6), 'ez a hét'];
  }
  function statNezet() {
    var ido = statIdoszak(), tol = ido[0], ig = ido[1];
    var h = '<h1>Statisztika</h1>' + fulek([['het', 'Ez a hét'], ['honap', 'Ez a hónap'], ['30', 'Utolsó 30 nap']], UI.statIdo, 'statido') +
      '<p class="halvany kicsi">' + esc(L.datumSzoveg(tol)) + ' – ' + esc(L.datumSzoveg(ig)) + ' (' + esc(ido[2]) + '). Az órák és a pályanapló bejegyzései együtt számítanak; a lemondott óra nem.</p>';
    h += '<section class="kartya"><h2>Iskola lovak terhelése</h2><ul class="lista">';
    S.lovak.filter(function (l) { return l.iskolalo; }).forEach(function (l) {
      var s = L.loStat(S, l.id, tol, ig);
      h += '<li><div class="sor-szet"><span class="sor">' + avatar(l) + '<strong>' + esc(l.nev) + '</strong></span><span class="kicsi">' + s.ora + ' óra / keret ' + s.keretOra +
        ' óra · legtöbb egy napon ' + s.csucsOra + ' (max. ' + esc(l.maxNapiOra) + ')' + (s.tulNap ? ' · <span class="cimke cimke-veszely">' + s.tulNap + ' napon túllépve</span>' : '') + '</span></div>' +
        sav(s.kihasznaltsag) + '</li>';
    });
    h += '</ul></section><div class="racs-ketto"><section class="kartya"><h2>Pályák kihasználtsága</h2><p class="halvany kicsi">Foglalt idő a nyitvatartáshoz (' + L.NYITVA.tol + '–' + L.NYITVA.ig + ') képest.</p><ul class="lista">';
    S.palyak.forEach(function (p) {
      var s = L.palyaStat(S, p.id, tol, ig);
      h += '<li><div class="sor-szet"><strong>' + esc(p.nev) + '</strong><span class="kicsi">' + Math.round(s.kihasznaltsag * 100) + '% · ' + s.foglaltOra + ' óra · ' + s.alkalom + ' alkalom · csúcs: ' + s.csucsLovas + ' / ' + esc(p.kapacitas) + ' lovas</span></div>' + sav(s.kihasznaltsag) + '</li>';
    });
    h += '</ul></section><section class="kartya"><h2>Oktatók</h2><ul class="lista">';
    oktatok().forEach(function (o) {
      var s = L.oktatoStat(S, o.id, tol, ig);
      h += '<li class="sor-szet"><strong>' + esc(o.nev) + '</strong><span class="kicsi">' + s.alkalom + ' óra (' + s.ora + ' óra idő) · ' + s.lovas + ' lovas</span></li>';
    });
    var lej = L.lejaroTetelek(S, MA);
    var kat = {};
    lej.forEach(function (x) { var k = x.tipus; kat[k] = kat[k] || { lejart: 0, hamar: 0 }; kat[k][x.esedekesseg.szint === 'lejart' ? 'lejart' : 'hamar']++; });
    h += '</ul><h2 style="margin-top:16px">Esedékességek ma</h2><ul class="lista">' + (Object.keys(kat).map(function (k) {
      return '<li class="sor-szet"><span>' + esc(k) + '</span><span class="sor">' + (kat[k].lejart ? '<span class="cimke cimke-veszely">' + kat[k].lejart + ' lejárt</span>' : '') +
        (kat[k].hamar ? '<span class="cimke cimke-figy">' + kat[k].hamar + ' 30 napon belül</span>' : '') + '</span></li>';
    }).join('') || '<li class="ures">Nincs lejáró tétel.</li>') + '</ul></section></div>';
    return h;
  }

  /* ---------- jelzések: ki kinek, sürgősség, nyugtázás ---------- */
  function jelzesSor(j) {
    var l = j.loId ? lo(j.loId) : null, k = en();
    var ny = j.nyugtazva || {};
    var cimz = (j.cimzettek || []).map(function (c) {
      var lat = Object.keys(ny).filter(function (x) { return L.cimzettE(x, c); });
      return esc(kulcsNev(c)) + (lat.length ? ' ✓' : '');
    }).join(', ');
    var nekem = k && j.allapot === 'nyitott' && L.jelzesNekem(j, k) && !ny[k];
    return '<li class="jelzes' + (j.surgosseg === 'sürgős' ? ' surgos' : '') + '" data-id="' + esc(j.id) + '"><div class="sor-szet"><span class="sor">' +
      (l ? avatar(l) : '<span class="monogram" style="background:#7a6a58" aria-hidden="true">!</span>') + '<span><strong>' + (l ? esc(l.nev) : 'Általános') + '</strong> – ' + esc(j.tipus) +
      '<br><span class="halvany kicsi">' + esc(j.kuldoNev || '') + ' · ' + esc(idoSzoveg(j.ido)) + '</span></span></span>' +
      '<span class="sor">' + surgCimke(j.surgosseg) + (j.allapot === 'lezart' ? '<span class="cimke cimke-ok">lezárva</span>' : '') + '</span></div>' +
      (j.szoveg ? '<p class="jelzes-szoveg" style="margin:6px 0 0">' + esc(j.szoveg) + '</p>' : '') +
      '<div class="kicsi halvany">Címzett: ' + (cimz || '–') + (j.surgosseg === 'sürgős' ? ' · hangjelzéssel' : '') + '</div>' +
      (nekem ? '<button type="button" class="gomb gomb-kicsi" style="margin-top:6px" data-act="jnyugta" data-id="' + esc(j.id) + '">Láttam, nyugtázom</button> ' : '') +
      (UI.szerep === 'vezeto' ? '<button type="button" class="gomb gomb-kicsi ' + (j.allapot === 'nyitott' ? 'gomb-masod' : 'gomb-masod') + '" style="margin-top:6px" data-act="jelzesvalt" data-id="' + esc(j.id) + '">' +
        (j.allapot === 'nyitott' ? 'Lezárás' : 'Újranyitás') + '</button>' : '') + '</li>';
  }
  function jelzesLista() {
    var sz = UI.jelzesSzuro;
    var r = { 'sürgős': 0, 'nem sürgős': 1 };
    var lista = S.jelzesek.filter(function (j) { return sz === 'mind' || j.allapot === sz; }).sort(function (a, b) {
      if (a.allapot !== b.allapot) return a.allapot === 'nyitott' ? -1 : 1;
      return ((r[a.surgosseg] || 1) - (r[b.surgosseg] || 1)) || (a.ido < b.ido ? 1 : -1);
    });
    var db = function (a) { return S.jelzesek.filter(function (j) { return a === 'mind' || j.allapot === a; }).length; };
    return '<h1>Jelzések</h1><p class="halvany kicsi">A vezető (tulajdonos) minden jelzést lát; a sürgősekről hangjelzéssel értesül. Élesben push-értesítés és SMS.</p>' +
      fulek([['nyitott', 'Nyitott (' + db('nyitott') + ')'], ['lezart', 'Lezárt (' + db('lezart') + ')'], ['mind', 'Mind (' + db('mind') + ')']], sz, 'jszuro') +
      '<section class="kartya">' + (lista.length ? '<ul class="lista">' + lista.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Nincs ilyen jelzés.</p>') + '</section>';
  }
  var jelzesHiba = [];
  var JELZES_UTVONAL = {
    berto: 'A lovásznak megy. Ha sürgős: hangjelzéssel, és a tulajdonos (vezető) is értesítést kap.',
    lovasz: 'Bértartott lónál a gazdájának, iskola lónál a vezetőnek megy. Ha sürgős: hangjelzéssel, és a tulajdonos (vezető) is értesítést kap.',
    oktato: 'A vezetőnek megy. Ha sürgős: a lovász is hangjelzést kap.',
    vezeto: 'A lovásznak megy. Ha sürgős: hangjelzéssel.'
  };
  function jelzesKuldes(kuldo) {
    if (!kuldo) return '<p class="ures">Előbb válaszd ki, ki vagy.</p>';
    var szerep = String(kuldo).split(':')[0];
    var lovak = szerep === 'berto' ? S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; }) : S.lovak;
    var bejovo = S.jelzesek.filter(function (j) { return L.jelzesNekem(j, kuldo); }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    var sajat = S.jelzesek.filter(function (j) { return j.kuldo === kuldo; }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    var h = '<section class="kartya"><h1>' + (szerep === 'berto' ? 'Jelzés a lovásznak' : 'Jelzés küldése') + '</h1><p class="halvany kicsi">' + esc(JELZES_UTVONAL[szerep] || '') +
      ' Élesben ez push-értesítés és SMS lenne; a demóban a címzett szerepkörére váltva látod.</p>' + hibaDoboz(jelzesHiba) +
      '<form data-form="jelzes" data-kuldo="' + esc(kuldo) + '"><div class="mezok">' +
      '<div><label for="j-lo">Ló</label><select id="j-lo" name="loId"><option value="">' + (szerep === 'lovasz' ? 'Válassz…' : 'nem lóhoz kötött') + '</option>' +
      opciok(lovak.map(function (l) { return { v: l.id, t: l.nev + ' (' + (l.box || '–') + ')' }; })) + '</select></div>' +
      '<div><label for="j-t">Mi a gond?</label><select id="j-t" name="tipus">' + opciok(L.JELZES_TIPUSOK, szerep === 'berto' ? 'Itató / víz' : '') + '</select></div>' +
      '<div class="mezo-teljes"><label>Sürgősség</label><div class="radio-sor">' + L.SURGOSSEGEK.map(function (x, i) {
        return '<label><input type="radio" name="surgosseg" value="' + esc(x) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(x) + '</label>';
      }).join('') + '</div></div>' +
      '<div class="mezo-teljes"><label for="j-sz">Mit találtál?</label><textarea id="j-sz" name="szoveg" maxlength="500" placeholder="Pl. üres az itató a 3-as boxban"></textarea></div>' +
      '</div><button class="gomb" type="submit">Jelzés küldése</button></form></section>';
    h += '<section class="kartya" id="bejovo"><h2>Nekem érkezett</h2>' + (bejovo.length ? '<ul class="lista">' + bejovo.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Nincs neked szóló jelzés.</p>') + '</section>';
    return h + '<section class="kartya"><h2>Elküldött jelzéseim</h2>' + (sajat.length ? '<ul class="lista">' + sajat.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Még nem küldtél jelzést.</p>') + '</section>';
  }

  /* ---------- lovász-feladatok (vezető felveszi, lovász pipálja) ---------- */
  function feladatLista(datum, pipalhato) {
    var fl = L.napiFeladatok(S, datum), kesz = fl.filter(function (x) { return x.kesz; }).length;
    var pct = fl.length ? Math.round(kesz / fl.length * 100) : 0;
    var h = '<div class="sor-szet"><span id="feladat-db">' + kesz + ' / ' + fl.length + ' feladat kész</span><span class="halvany">' + pct + '%</span></div>' +
      '<div class="halado" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div><ul class="lista feladatok">';
    fl.forEach(function (x) {
      var lovak = (x.loIdk || []).length && x.tipus !== 'etetes' && x.tipus !== 'almolas' ? '<div class="kicsi">' + x.loIdk.map(function (id) { return esc(lo(id).nev); }).join(', ') + '</div>' : '';
      var belso = '<span class="f-ido">' + esc(x.ido || '–') + '</span><span class="f-tart"><strong>' + esc(x.cim) + '</strong>' + (x.reszlet ? '<br><span class="halvany kicsi">' + esc(x.reszlet) + '</span>' : '') +
        lovak + (x.kesz ? '<br><span class="kicsi f-kesz">✓ kész ' + esc(x.kesz) + '</span>' : '') + '</span>';
      var torol = UI.szerep === 'vezeto' && x.kulcs.indexOf('feladat:') === 0 ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="feladattorol" data-id="' + esc(x.kulcs.slice(8)) + '" aria-label="Feladat törlése">✕</button>' : '';
      if (pipalhato && !x.csakLista) {
        h += '<li class="feladat' + (x.kesz ? ' kesz' : '') + '" data-tipus="' + esc(x.tipus) + '"><label class="pipa"><input type="checkbox" data-chg="feladat" data-k="' + esc(x.kulcs) + '"' + (x.kesz ? ' checked' : '') + '>' + belso + '</label></li>';
      } else {
        h += '<li class="feladat' + (x.kesz ? ' kesz' : '') + '" data-tipus="' + esc(x.tipus) + '"><div class="pipa"><span class="f-jel" aria-hidden="true">' + (x.csakLista ? '↓' : x.kesz ? '✓' : '○') + '</span>' + belso + torol + '</div></li>';
      }
    });
    return h + '</ul>';
  }
  function feladatUrlap() {
    return '<section class="kartya"><h2>' + (UI.szerep === 'vezeto' ? 'Új feladat a lovásznak' : '+ Saját feladat') + '</h2>' + hibaDoboz(UI.feladatHiba) + '<form data-form="feladat"><div class="mezok">' +
      '<div><label for="fd-t">Feladat</label><select id="fd-t" name="tipus">' + opciok(Object.keys(L.FELADAT_TIPUSOK).map(function (k) { return { v: k, t: L.FELADAT_TIPUSOK[k] }; }), 'karamba') + '</select></div>' +
      '<div><label for="fd-d">Nap</label><input id="fd-d" name="datum" type="date" min="' + MA + '" value="' + MA + '"></div>' +
      '<div><label for="fd-i">Időpont</label><select id="fd-i" name="ido">' + idoOpciok('09:00') + '</select></div>' +
      '<div class="mezo-teljes"><label>Melyik lovak (több is lehet)</label><div class="radio-sor">' + S.lovak.map(function (l) {
        return '<label><input type="checkbox" name="lovak" value="' + esc(l.id) + '"> ' + esc(l.nev) + '</label>';
      }).join('') + '</div></div>' +
      '<div class="mezo-teljes"><label for="fd-m">Megjegyzés</label><input id="fd-m" name="megjegyzes" maxlength="160" placeholder="pl. a kovács 14-kor jön, a lovat fogni kell"></div>' +
      '</div><button class="gomb" type="submit">Feladat felvétele</button></form></section>';
  }
  function napirendUrlap() {
    var ido = L.etetesIdok(S);
    return '<section class="kartya"><h2>Etetési időpontok és pihenő</h2><p class="halvany kicsi">Etetés után ennyi percig a ló napjában figyelmeztető sáv van: komoly edzést ilyenkor az app jelez (pálya-beírás, óra-felvétel).</p><form data-form="napirend"><div class="mezok">' +
      L.ETKEZESEK.map(function (e) { return '<div><label for="nr-' + e.kulcs + '">' + esc(e.nev) + '</label><input id="nr-' + e.kulcs + '" name="' + e.kulcs + '" type="time" value="' + esc(ido[e.kulcs]) + '"></div>'; }).join('') +
      '<div><label for="nr-p">Pihenő etetés után (perc)</label><input id="nr-p" name="piheno" type="number" min="0" max="180" step="15" value="' + esc(S.etetesUtaniPerc) + '"></div></div>' +
      '<button class="gomb gomb-masod" type="submit">Mentés</button></form></section>';
  }
  function feladatokVezeto() {
    return '<h1>Lovász-feladatok · ' + esc(L.datumSzoveg(MA, true)) + '</h1><section class="kartya">' + feladatLista(MA, false) + '</section>' + feladatUrlap() + napirendUrlap();
  }
  function almolasPanel() {
    var h = '<section class="kartya" id="almolas"><h2>Almolás</h2><p class="halvany kicsi">Boxonként jelöld, mikor és mivel almoltál. Az alom típusa lovanként választható, új típus lent felvehető.</p><ul class="lista">';
    S.lovak.filter(function (l) { return l.box; }).forEach(function (l) {
      var u = L.utolsoAlmolas(S, l.id), maVolt = u && u.datum === MA;
      h += '<li class="sor-szet almolas-sor" data-lo="' + esc(l.id) + '"><span class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong> <span class="halvany kicsi">' + esc(l.box) + '</span><br><span class="kicsi almolas-info">' +
        (u ? (maVolt ? '✓ ma ' : 'utoljára ' + esc(L.datumSzoveg(u.datum)) + ' ') + esc(u.ido) + ' · ' + esc(u.alom) : 'még nincs almolás') + '</span></span></span>' +
        '<span class="sor"><select data-chg="loalom" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' alomtípusa" style="width:auto">' + opciok(S.alomTipusok, l.alom) + '</select>' +
        '<button type="button" class="gomb gomb-kicsi' + (maVolt ? ' gomb-masod' : '') + '" data-act="almol" data-id="' + esc(l.id) + '">' + (maVolt ? 'Újra' : 'Kialmolva') + '</button></span></li>';
    });
    return h + '</ul><form data-form="alomuj" class="sor" style="margin-top:10px"><input name="nev" maxlength="30" placeholder="Új alomtípus (pl. Pellet)" aria-label="Új alomtípus" style="flex:1;min-width:160px">' +
      '<button class="gomb gomb-masod" type="submit">+ Alomtípus</button></form></section>';
  }

  /* ---------- vészjelzés ---------- */
  function veszUrlap() {
    var lovak = UI.szerep === 'berto' ? S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; }) : S.lovak;
    return '<section class="kartya vesz-urlap" id="veszurlap"><div class="sor-szet"><h2>🚨 Vészjelzés indítása</h2><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="veszmegse">Mégse</button></div>' +
      '<p class="kicsi">Ebben a lovardában mindenki megkapja (vezető, oktatók, lovász, bértartók), és náluk addig szól, amíg nem nyugtázzák. Élesben push-értesítés + SMS, a telefon ébresztőként csörög.</p>' +
      '<form data-form="vesz"><div class="mezok"><div><label for="v-lo">Ló (ha lóval van baj)</label><select id="v-lo" name="loId"><option value="">nem lóhoz kötött</option>' +
      opciok(lovak.map(function (l) { return { v: l.id, t: l.nev }; })) + '</select></div>' +
      '<div class="mezo-teljes"><label for="v-sz">Mi történt?</label><textarea id="v-sz" name="szoveg" maxlength="200" placeholder="pl. kólikás a ló, azonnal gyere a B sorhoz"></textarea></div></div>' +
      '<button class="gomb gomb-riaszt" type="submit">Riasztás indítása</button></form></section>';
  }
  function veszAttekintes() {
    var l = (S.veszjelzesek || []).slice().sort(function (a, b) { return a.ido < b.ido ? 1 : -1; }).slice(0, 3);
    if (!l.length) return '';
    return '<section class="kartya vesz-lista"><h2>Vészjelzések</h2><ul class="lista">' + l.map(function (v) {
      var ny = v.cimzettek.filter(function (c) { return (v.nyugtazva || {})[c]; });
      var nem = v.cimzettek.filter(function (c) { return !(v.nyugtazva || {})[c]; });
      return '<li><strong>' + esc(v.szoveg) + '</strong><div class="kicsi halvany">' + esc(v.kuldoNev) + ' · ' + esc(idoSzoveg(v.ido)) + '</div><div class="kicsi">Nyugtázta: ' +
        (ny.length ? ny.map(function (c) { return esc(kulcsNev(c)); }).join(', ') : '–') + (nem.length ? ' · még szól nála: ' + nem.map(function (c) { return esc(kulcsNev(c)); }).join(', ') : '') + '</div></li>';
    }).join('') + '</ul></section>';
  }
  function veszEllenoriz() {
    var el = document.getElementById('vesz');
    if (!el) return;
    var k = en(), v = k ? L.aktivVeszjelzes(S, k) : null;
    if (!v) { el.hidden = true; Hang.leallit(); return; }
    document.getElementById('vesz-szoveg').textContent = (v.loId ? lo(v.loId).nev + ': ' : '') + v.szoveg;
    document.getElementById('vesz-kuldo').textContent = 'Küldte: ' + (v.kuldoNev || '') + ' · ' + idoSzoveg(v.ido) + ' · ' + lovardaNev();
    el.querySelector('[data-act="vesznyugta"]').setAttribute('data-id', v.id);
    el.hidden = false; Hang.riaszt();
  }

  /* ---------- admin (előfizető): meghívók, tagok ---------- */
  function adminNezet() {
    var h = '<div class="kartya kicsi admin-fej"><strong>' + esc(lovardaNev()) + '</strong> · Admin (előfizető): ő fizeti a lovarda előfizetését (tagszám szerinti sáv, lásd az Előfizetés fület); a meghívottak ingyen töltik le és használják az appot, és csak a saját szerepkörük felületét látják.</div>';
    h += fulek([['meghivo', 'Meghívók'], ['tagok', 'Tagok'], ['elofizetes', 'Előfizetés']], UI.aFul, 'aful');
    return h + (UI.aFul === 'tagok' ? tagokNezet() : UI.aFul === 'elofizetes' ? elofizetesNezet() : meghivoNezet());
  }
  function meghivoNezet() {
    var h = '<section class="kartya"><h1>Meghívó küldése</h1><p class="halvany kicsi">Élesben a meghívó e-mailben vagy SMS-ben menne ki, a meghívott az ingyenes appot töltené le. A demóban a kódot és a linket itt látod.</p>' +
      (UI.meghivoHiba && !UI.meghivoUrlap ? hibaDoboz([UI.meghivoHiba]) : '') + '<form data-form="meghivo"><div class="mezok">' +
      '<div><label for="mh-n">Név</label><input id="mh-n" name="nev" maxlength="60" required></div>' +
      '<div><label for="mh-e">E-mail</label><input id="mh-e" name="email" type="email" maxlength="80"></div>' +
      '<div><label for="mh-t">Telefon</label><input id="mh-t" name="telefon" type="tel" maxlength="30" placeholder="+36 30 000 0000"></div>' +
      '<div><label for="mh-sz">Szerepkör</label><select id="mh-sz" name="szerep">' + opciok(L.MEGHIVO_SZEREPEK.map(function (k) { return { v: k, t: L.MEGHIVO_SZEREP_NEV[k] }; })) + '</select></div>' +
      '<div class="mezo-teljes"><label for="mh-l">Bértartónál: melyik lova (nem kötelező)</label><select id="mh-l" name="loId"><option value="">nincs megadva</option>' +
      opciok(S.lovak.map(function (l) { return { v: l.id, t: l.nev }; })) + '</select></div>' +
      '</div><button class="gomb" type="submit">Meghívó létrehozása</button></form></section>';
    var lista = (T.meghivok || []).filter(function (m) { return m.lovardaId === T.aktiv; }).sort(function (a, b) { return a.letrehozva < b.letrehozva ? 1 : -1; });
    var alap = String(location.href).split('#')[0].split('?')[0];
    return h + '<section class="kartya"><h2>Kiküldött meghívók</h2>' + (lista.length ? '<ul class="lista">' + lista.map(function (m) {
      return '<li class="meghivo" data-kod="' + esc(m.kod) + '"><div class="sor-szet"><span><strong class="mh-nev">' + esc(m.nev) + '</strong> · ' + esc(L.MEGHIVO_SZEREP_NEV[m.szerep]) +
        '<br><span class="halvany kicsi">' + esc([m.email, m.telefon].filter(Boolean).join(' · ')) + '</span></span>' +
        (m.felhasznalva ? '<span class="cimke cimke-ok">elfogadva</span>' : '<span class="cimke cimke-figy">függőben</span>') + '</div>' +
        '<div class="kicsi">Kód: <code class="mh-kod">' + esc(m.kod) + '</code> · <a href="' + esc(alap + '?meghivo=' + m.kod) + '">meghívó-link</a></div></li>';
    }).join('') + '</ul>' : '<p class="ures">Még nincs meghívó.</p>') + '</section>';
  }
  function tagokNezet() {
    var sorok = [];
    T.szemelyek.forEach(function (p) {
      p.tagsagok.forEach(function (tg) { if (tg.lovardaId === T.aktiv) sorok.push({ p: p, tg: tg }); });
    });
    return '<section class="kartya"><h1>Tagok · ' + esc(lovardaNev()) + '</h1><ul class="lista">' + sorok.map(function (x) {
      var mas = L.szemelyLovardai(T, x.p.id).filter(function (id) { return id !== T.aktiv; }).length;
      return '<li class="sor-szet"><span><strong>' + esc(x.p.nev) + '</strong><br><span class="halvany kicsi">' + esc(SZEREPEK[x.tg.szerep] || x.tg.szerep) + (mas ? ' · még ' + mas + ' másik lovardában is tag' : '') + '</span></span></li>';
    }).join('') + '</ul></section>';
  }
  function meghivoElfogadUrlap() {
    return '<section class="kartya kiemelt-keret" id="elfogad"><div class="sor-szet"><h2>Meghívó elfogadása</h2><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="meghivomegse">Mégse</button></div>' +
      '<p class="halvany kicsi">Élesben a linkre koppintva az ingyenes app nyílna meg. A demóban írd be a kódot: utána csak a meghívó szerinti felületet látod.</p>' +
      (UI.meghivoHiba ? hibaDoboz([UI.meghivoHiba]) : '') +
      '<form data-form="elfogad" class="sor"><div style="flex:1;min-width:160px"><label for="mk">Meghívó-kód</label><input id="mk" name="kod" value="' + esc(UI.meghivoKod) + '" maxlength="12" autocomplete="off"></div>' +
      '<button class="gomb" type="submit" style="align-self:flex-end">Elfogadom</button></form></section>';
  }
  function fiokSor() {
    var el = document.getElementById('fiok');
    if (!el) return;
    var p = szemelyem();
    var lvIds = p ? L.szemelyLovardai(T, p.id) : T.lovardak.map(function (x) { return x.id; });
    el.innerHTML = '<div class="fiok-mezo"><label for="fk-sz">Belépve (demó)</label><select id="fk-sz" data-chg="szemely"><option value="">Demó: minden szerepkör</option>' +
      opciok(T.szemelyek.map(function (x) { return { v: x.id, t: x.nev }; }), UI.szemely) + '</select></div>' +
      '<div class="fiok-mezo"><label for="fk-lv">Lovarda</label><select id="fk-lv" data-chg="lovarda">' +
      opciok(T.lovardak.filter(function (x) { return lvIds.indexOf(x.id) >= 0; }).map(function (x) { return { v: x.id, t: x.nev }; }), T.aktiv) + '</select></div>' +
      '<button type="button" class="gomb gomb-veszely gomb-kicsi vesz-gomb" data-act="veszurlap">🚨 Vészjelzés</button>';
  }

  /* =================== OKTATÓ =================== */
  function oktatoNezet() {
    if (!L.keres(S.szemelyzet, UI.oktatoId) || szemely(UI.oktatoId).szerep !== 'oktato') UI.oktatoId = oktatok()[0].id;
    var h = kivalaszto('Melyik oktató vagy?', 'okt', 'oktato', oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoId);
    var db = L.nyugtazatlanJelzesek(S, en()).length;
    h += fulek([['naptar', 'Naptár'], ['tanulok', 'Tanítványok'], ['palyak', 'Pályák'], ['piheno', 'Pihenőnap'], ['jelzes', 'Jelzések' + (db ? ' (' + db + ')' : '')]], UI.oFul, 'oful');
    switch (UI.oFul) {
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'palyak': return h + palyakNezet();
      case 'piheno': return h + pihenoNezet();
      case 'jelzes': return h + jelzesKuldes(en());
      default: UI.oFul = 'naptar'; return h + naptarNezet(UI.oktatoId);
    }
  }

  /* =================== LOVÁSZ =================== */
  function lovaszNezet() {
    var lovaszok = S.szemelyzet.filter(function (s) { return s.szerep === 'lovasz'; });
    if (!lovaszok.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs lovász. Az admin meghívóval veheti fel.</p>';
    var h = kivalaszto('Ki vagy?', 'lsz', 'lovasz', lovaszok.map(function (o) { return { v: o.id, t: o.nev }; }), UI.lovaszId);
    var db = L.nyugtazatlanJelzesek(S, en()).length;
    h += fulek([['feladatok', 'Napi feladatok'], ['etetes', 'Etetés'], ['istallo', 'Istálló'], ['jelzes', 'Jelzések' + (db ? ' (' + db + ')' : '')]], UI.lFul, 'lful');
    if (UI.lFul === 'jelzes') return h + jelzesKuldes(en());
    if (UI.lFul === 'istallo') return h + istalloNezet();
    if (UI.lFul === 'etetes') return h + etetesNezet();
    UI.lFul = 'feladatok';
    return h + '<h1>Napi feladatok · ' + esc(L.datumSzoveg(MA, true)) + '</h1><section class="kartya">' + feladatLista(MA, true) + '</section>' + almolasPanel() + feladatUrlap();
  }
  function etetesNezet() {
    var et = L.etetesAllapot(S, MA), naplo = S.etetesNaplo[MA] || {};
    var pct = et.osszes ? Math.round(et.kesz / et.osszes * 100) : 0;
    var h = '<h1>Mai etetés · ' + esc(L.datumSzoveg(MA, true)) + '</h1><div class="sor-szet"><span>' + et.kesz + ' / ' + et.osszes + ' etetés kész</span><span class="halvany">' + pct + '%</span></div>' +
      '<div class="halado" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div><div class="racs">';
    S.lovak.forEach(function (l) {
      h += '<section class="kartya"><div class="sor" style="margin-bottom:8px">' + avatar(l) + '<div><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">box ' + esc(l.box || '–') +
        ((l.pihenonapok || []).indexOf(MA) >= 0 ? ' · ma pihenőnapos' : '') + '</span></div></div>';
      if (l.vitamin && l.vitamin.kell) h += '<p class="cimke cimke-info" style="white-space:normal">Vitamin: ' + esc(l.vitamin.mi) + ' – ' + esc(l.vitamin.adagolas) + '</p> ';
      if (l.gyogyszer && l.gyogyszer.kell) h += '<p class="cimke cimke-veszely" style="white-space:normal">Gyógyszer: ' + esc(l.gyogyszer.mi) + ' – ' + esc(l.gyogyszer.adagolas) + '</p>';
      h += '<div class="etetes-sav">';
      var volt = false;
      L.ETKEZESEK.forEach(function (e) {
        var adag = L.etetesiAdag(S, l.id, e.kulcs);
        if (!adag.length) return;
        volt = true;
        var k = l.id + '|' + e.kulcs, kesz = !!naplo[k], id = 'et-' + l.id + '-' + e.kulcs;
        h += '<label class="pipa' + (kesz ? ' kesz' : '') + '" for="' + id + '"><input type="checkbox" id="' + id + '" data-chg="etet" data-k="' + esc(k) + '"' + (kesz ? ' checked' : '') + '>' +
          '<span><strong>' + esc(e.nev) + '</strong><br><span class="kicsi">' + adag.map(function (a) { return esc(a.fajta) + ' ' + esc(a.mennyiseg) + ' ' + esc(a.egyseg); }).join(', ') +
          (kesz && typeof naplo[k] === 'string' ? ' · kész ' + esc(naplo[k]) : '') + '</span></span></label>';
      });
      if (!volt) h += '<p class="ures">Nincs takarmány beállítva.</p>';
      h += '</div></section>';
    });
    return h + '</div>';
  }
  function pihenoNezet() {
    var d = UI.pihenoDatum;
    var h = '<section class="kartya"><h1>Pihenőnap jelölése</h1><p class="halvany kicsi">A lovak pihenőnapját az oktató és a vezető állítja (a lovász a napi listájában látja). Pihenőnapos lóra a naptár és a pálya-beírás nem enged órát.</p>' +
      '<div style="max-width:220px;margin-bottom:12px"><label for="p-d">Nap</label><input id="p-d" type="date" data-chg="pihenodatum" value="' + esc(d) + '" min="' + MA + '"></div><ul class="lista">';
    S.lovak.forEach(function (l) {
      var pihen = (l.pihenonapok || []).indexOf(d) >= 0;
      var orak = napFoglalasai(d, function (f) { return f.loId === l.id; }).length;
      h += '<li class="sor-szet"><span class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">' + (orak ? orak + ' foglalt óra ezen a napon' : 'nincs órája ezen a napon') + '</span></span></span>' +
        '<button type="button" class="gomb gomb-kicsi ' + (pihen ? '' : 'gomb-masod') + '" data-act="piheno" data-id="' + esc(l.id) + '" aria-pressed="' + pihen + '">' + (pihen ? '✓ Pihenőnap' : 'Pihenőnapra') + '</button></li>';
    });
    return h + '</ul></section>';
  }

  /* =================== BÉRTARTÓ =================== */
  function bertoNezet() {
    var nevek = bertartok();
    if (!nevek.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában nincs bértartó felvéve.</p>';
    var h = kivalaszto('Melyik bértartó vagy?', 'brt', 'berto', nevek, UI.berto);
    var db = L.nyugtazatlanJelzesek(S, en()).length;
    h += fulek([['lovaim', 'Lovaim'], ['palyak', 'Pályák'], ['szamla', 'Havi számla'], ['jelzes', 'Jelzés a lovásznak' + (db ? ' (' + db + ')' : '')]], UI.bFul, 'bful');
    if (UI.bFul === 'szamla') return h + bertoSzamlaNezet();
    if (UI.bFul === 'palyak') return h + '<p class="halvany kicsi">Az iskolai órákból csak azt látod, hány lovas lesz bent és ki az oktató; a tanulók adatai nem látszanak.</p>' + palyakNezet();
    if (UI.bFul === 'jelzes') return h + jelzesKuldes(en());
    UI.bFul = 'lovaim';
    var sajat = S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; });
    if (!sajat.length) return h + '<p class="ures">Még nincs hozzád rendelt ló ebben a lovardában; a vezető rendeli hozzá.</p>';
    return h + sajat.map(bertoLo).join('');
  }
  function bertoLo(l) {
    var ido = L.etetesIdok(S), etn = S.etetesNaplo[MA] || {};
    var etetes = L.ETKEZESEK.map(function (e) {
      var adag = L.etetesiAdag(S, l.id, e.kulcs);
      if (!adag.length) return '';
      var k = etn[l.id + '|' + e.kulcs];
      return '<li class="sor-szet"><span><strong>' + esc(ido[e.kulcs]) + '</strong> ' + esc(e.nev.toLowerCase()) + ' <span class="halvany kicsi">' +
        adag.map(function (a) { return esc(a.fajta + ' ' + a.mennyiseg + ' ' + a.egyseg); }).join(', ') + '</span></span>' +
        (k ? '<span class="cimke cimke-ok">ma kész ' + esc(typeof k === 'string' ? k : '') + '</span>' : '<span class="cimke cimke-semleges">még nem</span>') + '</li>';
    }).join('');
    var al = L.utolsoAlmolas(S, l.id), kar = l.karamozas || { oraNap: 0, sav: 'mindegy', megjegyzes: '' }, hely = L.boxHelye(S, l.box);
    var h = '<section class="kartya berto-lo" data-lo="' + esc(l.id) + '"><div class="sor">' + avatar(l, true) + '<div><h2 style="margin:0">' + esc(l.nev) + '</h2><span class="halvany kicsi">' + esc(L.helySzoveg(S, l.box)) + '</span></div></div>' +
      '<h3 style="margin-top:12px">Mikor eszik</h3><ul class="lista etetes-idok">' + (etetes || '<li class="ures">Nincs takarmány megadva.</li>') + '</ul>' +
      '<p class="kicsi almolas-info"><strong>Utoljára almolva:</strong> ' + (al ? esc(L.datumSzoveg(al.datum, true) + ' ' + al.ido + ' · ' + al.alom) : '–') + '</p>' +
      '<h3>A mai napja</h3>' + idovonal(l.id, MA) +
      '<p class="kicsi figy-szoveg">Etetés után ' + esc(S.etetesUtaniPerc) + ' percig ne tervezz komoly edzést: pálya-beíráskor az app szól.</p>' +
      '<h3>Karámozás kérése</h3><form data-form="karamkeres" data-id="' + esc(l.id) + '"><div class="mezok">' +
      '<div><label for="kk-' + esc(l.id) + '">Naponta hány óra</label><select id="kk-' + esc(l.id) + '" name="oraNap">' + opciok([{ v: 0, t: 'nem kérek' }, { v: 1, t: '1 óra' }, { v: 2, t: '2 óra' }, { v: 3, t: '3 óra' }, { v: 4, t: '4 óra' }, { v: 6, t: '6 óra' }, { v: 8, t: 'egész nap (8 óra)' }], kar.oraNap) + '</select></div>' +
      '<div><label for="ks-' + esc(l.id) + '">Mikor</label><select id="ks-' + esc(l.id) + '" name="sav">' + opciok(Object.keys(L.KARAM_SAVOK).map(function (k) { return { v: k, t: L.KARAM_SAVOK[k].nev }; }), kar.sav) + '</select></div>' +
      '<div class="mezo-teljes"><label for="km-' + esc(l.id) + '">Megjegyzés</label><input id="km-' + esc(l.id) + '" name="megjegyzes" maxlength="100" value="' + esc(kar.megjegyzes) + '"></div></div>' +
      '<button class="gomb gomb-masod" type="submit">Kérés mentése</button></form>' +
      '<p class="kicsi" style="margin-top:10px"><strong>Állatorvos:</strong> ' + esc(l.allatorvos) + '<br><strong>Kovács:</strong> ' + esc(l.kovacs) + '</p></section>';
    if (hely) h += '<h3>Hol áll: ' + esc(L.helySzoveg(S, l.box)) + '</h3>' + sorTerkep(hely.sor);
    return h + rekordSzekcio(l, 'oltasok', l.nev + ' – oltások', [], 0, false, true) + rekordSzekcio(l, 'egeszseg', l.nev + ' – féregtelenítés, állatorvos', [], 0, false, true);
  }

  /* =================== IDŐPONTFOGLALÓ (előzetes, egyszerűsített) =================== */
  var foglalasHiba = [];
  function vendegNezet() {
    var h = '<div class="kartya" style="margin-top:16px;border-color:var(--figy)"><strong>Tanulói időpontfoglalás.</strong> <span class="halvany">Az oktatók beosztásából mutat szabad időpontot, a pálya telítettségével; a lovat az oktató osztja be. Foglaláskor tételesen látod a végösszeget, és fizethetsz.</span></div>' + demoSav();
    h += '<h1>Lovasiskola – időpontfoglalás</h1><div class="kartya"><div class="mezok" style="margin-bottom:0">' +
      '<div><label for="v-t">Óratípus</label><select id="v-t" data-chg="vtipus">' + opciok(Object.keys(L.ORATIPUSOK).map(function (k) {
        var t = L.ORATIPUSOK[k]; return { v: k, t: t.nev + ' (' + t.perc + ' perc' + (t.kapacitas > 1 ? ', max. ' + t.kapacitas + ' fő' : '') + ')' };
      }), UI.tipus) + '</select></div>' +
      '<div><label for="v-o">Oktató</label><select id="v-o" data-chg="voktato"><option value="">Bármelyik</option>' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoSzuro) + '</select></div></div></div>';
    if (UI.valasztott) h += foglaloUrlap();
    h += jelmagyarazat() + hetNav('vhet', UI.het) + '<div class="napok">';
    var alapP = (L.ORATIPUSOK[UI.tipus] || {}).alapPalya, tperc = (L.ORATIPUSOK[UI.tipus] || { perc: 60 }).perc;
    var most = mostIdo();
    for (var i = 0; i < 7; i++) {
      var d = L.napHozzaad(UI.het, i);
      var idok = d < MA ? [] : L.szabadIdopontok(S, d, UI.tipus, UI.oktatoSzuro).filter(function (x) { return x.szabad && (d > MA || x.kezdes > most); });
      h += '<div class="nap' + (d === MA ? ' ma' : '') + '"><h3>' + esc(L.datumSzoveg(d, true)) + '</h3>';
      if (d < MA) h += '<p class="ures kicsi">Elmúlt nap</p>';
      else if (!idok.length) h += '<p class="ures kicsi">Nincs szabad időpont</p>';
      else h += '<div class="idopontok">' + idok.map(function (x) {
        var v = UI.valasztott, sel = v && v.datum === d && v.kezdes === x.kezdes && v.oktatoId === x.oktatoId;
        var tt = alapP ? L.palyaSavTelitettseg(S, alapP, d, x.kezdes, tperc) : null;
        return '<button type="button" class="idopont' + (tt ? ' szint-' + tt.kod : '') + '" data-act="valaszt" data-d="' + d + '" data-k="' + x.kezdes + '" data-o="' + x.oktatoId + '" aria-pressed="' + !!sel + '">' +
          esc(x.kezdes) + '<small>' + esc(x.oktatoNev.split(' ').slice(-1)[0]) + (x.resztvevo ? ' · ' + x.resztvevo + ' fő' : '') + (tt ? ' · ' + esc(tt.szoveg) : '') + '</small></button>';
      }).join('') + '</div>';
      h += '</div>';
    }
    h += '</div><section class="kartya" style="margin-top:16px"><h2>Foglalásaim: fizetés, számla, lemondás</h2><p class="kicsi halvany">' + esc(L.lemondasSzabaly(S)) + '</p><form data-form="keres" class="sor"><div style="flex:1;min-width:180px"><label for="k-t">Telefonszám, amivel foglaltál</label>' +
      '<input id="k-t" name="tel" type="tel" inputmode="tel" value="' + esc(UI.keresTel) + '" placeholder="+36 30 000 0000"></div><button class="gomb gomb-masod" type="submit" style="align-self:flex-end">Keresés</button></form>';
    if (UI.keresTel) {
      var n = L.telefonNormal(UI.keresTel);
      var sajat = S.foglalasok.filter(function (f) { return L.telefonNormal(f.telefon) === n && f.datum >= MA && (L.elo(f) || f.allapot === 'felszabadult'); })
        .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
      h += (sajat.length ? '<ul class="lista sajat-foglalasok" style="margin-top:12px">' + sajat.map(function (f) { return fizSor(f, 'ora'); }).join('') + '</ul>' : '') +
        (sajat.some(L.elo) ? '' : '<p class="ures">Ezzel a számmal nincs közelgő foglalás.</p>');
    }
    return h + '</section>';
  }
  function foglaloUrlap() {
    var v = UI.valasztott, t = L.ORATIPUSOK[UI.tipus];
    var tg = szemelyem() ? L.szemelyTagsag(T, UI.szemely, T.aktiv, 'foglalo') : null, tanEn = tg ? tanulo(tg.ref) : null;
    return '<section class="kartya kiemelt-keret" id="foglalo"><div class="sor-szet"><h2>Foglalás: ' + esc(L.datumSzoveg(v.datum, true)) + ', ' + esc(v.kezdes) + '–' + esc(oraVege(v.kezdes, t.perc)) + '</h2>' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="megse">Mégse</button></div><p class="halvany">' + esc(t.nev) + ' óra · oktató: ' + esc(szemely(v.oktatoId).nev) + ' · a lovarda lovát az oktató osztja be</p>' +
      hibaDoboz(foglalasHiba) + '<form data-form="foglal" data-arelo="foglal"><div class="mezok">' +
      '<div class="mezo-teljes"><label>Ló</label><div class="radio-sor"><label><input type="radio" name="lo" value="lovarda" checked> A lovarda lova</label>' +
      '<label><input type="radio" name="lo" value="sajat"> Saját lovammal jövök</label></div></div>' +
      '<div><label for="f-n">Név</label><input id="f-n" name="nev" required maxlength="60" autocomplete="name" value="' + esc(tanEn ? tanEn.nev : '') + '"></div>' +
      '<div><label for="f-t">Telefon</label><input id="f-t" name="telefon" type="tel" inputmode="tel" required placeholder="+36 30 000 0000" autocomplete="tel" value="' + esc(tanEn ? tanEn.telefon : '') + '"></div>' +
      '<div><label for="f-sz">Szint</label><select id="f-sz" name="szint">' + opciok(L.SZINTEK) + '</select></div>' +
      kiegPipak('kieg', []) +
      '<div class="mezo-teljes"><label for="f-m">Megjegyzés (nem kötelező)</label><input id="f-m" name="megjegyzes" maxlength="200"></div>' +
      fizModValaszto('fizmod', 'kartya', false) +
      '<div class="mezo-teljes"><label>Fizetendő, tételesen</label><div class="ar-elo" aria-live="polite">' + tetelTabla(L.foglalasTetelek(S, { tipus: UI.tipus, kiegeszitok: [] })) + '</div>' +
      '<p class="kicsi lemondas-szabaly">' + esc(L.lemondasSzabaly(S)) + '</p></div>' +
      '</div><button class="gomb" type="submit">Foglalás és fizetés</button></form></section>';
  }

  /* =================== FIZETŐS VÁLTOZAT (BEMUTATÓ) =================== */
  /* Valódi fizetési szolgáltató hívása NINCS, kártyaadat-mező NINCS: az eredményt a demó két gombja dönti el. */
  var FIZ_CIMKE = { var: 'cimke-figy', fizetve: 'cimke-ok', sikertelen: 'cimke-veszely', helyszinen: 'cimke-info', havi: 'cimke-info',
                    visszaterites: 'cimke-semleges', lejart: 'cimke-semleges', megszakitva: 'cimke-semleges', nincs: 'cimke-semleges' };
  function ft(n) { return L.ft(n); }
  function fizCimke(f) {
    if (!f) return '';
    return '<span class="cimke fiz-cimke ' + (FIZ_CIMKE[f.allapot] || 'cimke-semleges') + '" data-fiz="' + esc(f.allapot) + '">' +
      esc(L.FIZETES_ALLAPOTOK[f.allapot] || f.allapot) + (f.osszeg ? ' · ' + esc(ft(f.osszeg)) : '') + '</span>';
  }
  function demoSav() {
    return '<div class="demo-fiz" role="note"><strong>Bemutató fizetés — élesben Barion.</strong> Valódi pénz nem mozdul; kártyaadatot a demó nem kér és nem tárol.</div>';
  }
  function tetelTabla(o, cim) {
    return '<table class="tetelek">' + (cim ? '<caption>' + esc(cim) + '</caption>' : '') + '<tbody>' + o.tetelek.map(function (t) {
      return '<tr><td>' + esc(t.nev) + '</td><td class="osszeg">' + (t.osszeg ? esc(ft(t.osszeg)) : 'ingyenes') + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><th scope="row">Végösszeg</th><th class="osszeg vegosszeg">' + esc(ft(o.osszeg)) + '</th></tr></tfoot></table>';
  }
  function honapSzoveg(ho) { return ho.slice(0, 4) + '. ' + HO_NEV[+ho.slice(5) - 1]; }
  function rekordok(fajta) { return fajta === 'palya' ? S.palyaNaplo : S.foglalasok; }
  function szamlaId(rec) {
    var b = (S.befizetesek || []).filter(function (x) { return x.ref === rec.id && x.allapot === 'fizetve'; })[0];
    return b ? b.id : '';
  }
  function fenntartasSzoveg(f) {
    return f && f.fenntartvaIg && (f.allapot === 'var' || f.allapot === 'sikertelen') ? 'A hely ' + L.helyiIdo(f.fenntartvaIg).slice(11) + '-ig fenntartva (' + L.FENNTARTAS_PERC + ' perc), utána felszabadul.' : '';
  }
  /* Egy foglalás / pálya-beírás sora fizetési állapottal és gombokkal (tanuló, bértartó). */
  function fizSor(rec, fajta) {
    var f = rec.fizetes, gomb = '';
    var hol = fajta === 'palya' ? palya(rec.palyaId).nev + ' · ' + rec.perc + ' perc' : tipusNev(rec.tipus) + ' · ló: ' + lo(rec.loId).nev;
    if (rec.allapot === 'felszabadult') return '<li class="fiz-sor" data-id="' + esc(rec.id) + '"><span class="halvany">' + esc(L.datumSzoveg(rec.datum, true)) + ' ' + esc(rec.kezdes) + ' · ' + esc(hol) + '</span> ' + fizCimke(f) + '</li>';
    if (f && (f.allapot === 'var' || f.allapot === 'sikertelen')) gomb += '<button type="button" class="gomb gomb-kicsi" data-act="fizet" data-fajta="' + fajta + '" data-id="' + esc(rec.id) + '">Fizetés</button>';
    var sz = f && f.allapot === 'fizetve' ? szamlaId(rec) : '';
    if (sz) gomb += '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="szamla" data-id="' + esc(sz) + '">Számla (bemutató)</button>';
    gomb += '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="lemond" data-fajta="' + fajta + '" data-id="' + esc(rec.id) + '">Lemondás</button>';
    var fenn = fenntartasSzoveg(f);
    return '<li class="fiz-sor" data-id="' + esc(rec.id) + '"><div class="sor-szet"><span>' + esc(L.datumSzoveg(rec.datum, true)) + ' ' + esc(rec.kezdes) + ' · ' + esc(hol) + ' · ' + esc(rec.nev) +
      kiegSzoveg(rec.kiegeszitok) + '</span>' + fizCimke(f) + '</div>' + (fenn ? '<p class="kicsi figy-szoveg">' + esc(fenn) + '</p>' : '') + '<div class="sor gombsor">' + gomb + '</div></li>';
  }
  function fizetoAblak() {
    var u = UI.fizet;
    if (!u) return '';
    var o, cim, fenn = '';
    if (u.fajta === 'havi') {
      var sz = L.bertoHaviSzamla(S, u.berto, u.honap);
      o = { tetelek: sz.tetelek.concat(sz.befizetve ? [{ nev: 'Már befizetve', osszeg: -sz.befizetve }] : []), osszeg: sz.hatralek };
      cim = 'Havi számla · ' + u.berto + ' · ' + honapSzoveg(u.honap);
    } else {
      var r = L.keres(rekordok(u.fajta), u.id);
      if (!r || !r.fizetes) { UI.fizet = null; return ''; }
      o = { tetelek: r.fizetes.tetelek, osszeg: r.fizetes.osszeg };
      cim = (u.fajta === 'palya' ? 'Pálya-beírás · ' + palya(r.palyaId).nev : tipusNev(r.tipus) + ' óra') + ' · ' + L.datumSzoveg(r.datum, true) + ' ' + r.kezdes + ' · ' + r.nev;
      fenn = fenntartasSzoveg(r.fizetes);
    }
    return '<div class="fizeto" id="fizeto" role="dialog" aria-modal="true" aria-labelledby="fz-cim"><div class="fizeto-doboz">' +
      '<div class="demo-cimke">Bemutató fizetés — élesben Barion</div><h2 id="fz-cim">Fizetés kártyával</h2><p class="halvany kicsi fz-mit">' + esc(cim) + '</p>' +
      tetelTabla(o) + (u.hiba ? '<div class="hiba" role="alert">' + esc(u.hiba) + '</div>' : '') +
      (fenn ? '<p class="kicsi fenntartas">' + esc(fenn) + '</p>' : '') +
      '<p class="kicsi halvany">Élesben itt a Barion fizetőoldala nyílna meg, és a kártyaadatot ott adnád meg, nem nálunk. Ez a demó kártyaadatot semmilyen formában nem kér és nem tárol: a fizetés eredményét az alábbi két gomb dönti el.</p>' +
      '<div class="sor fizeto-gombok"><button type="button" class="gomb" data-act="fizsiker">Sikeres fizetés (demó)</button>' +
      '<button type="button" class="gomb gomb-veszely" data-act="fizhiba">Sikertelen fizetés (demó)</button>' +
      '<button type="button" class="gomb gomb-szellem" data-act="fizmegse">Később fizetek</button></div></div></div>';
  }
  function szamlaAblak() {
    var b = UI.szamla ? L.keres(S.befizetesek, UI.szamla) : null;
    if (!b) return '';
    var tet = b.tetelek && b.tetelek.length ? b.tetelek : [{ nev: b.leiras, osszeg: b.osszeg }];
    return '<div class="fizeto" role="dialog" aria-modal="true" aria-labelledby="sz-cim"><div class="szamla" id="szamla">' +
      '<div class="szamla-vizjel" aria-hidden="true">BEMUTATÓ</div>' +
      '<div class="sor-szet"><h2 id="sz-cim">Számla (bemutató)</h2><span class="szamla-szam">' + esc(b.szamlaSzam || '') + '</span></div>' +
      '<p class="kicsi figy-doboz">Nem valódi számla. Élesben a számlát számlázó-integráció állítja ki és küldi el e-mailben; a demó csak a kinézetet mutatja.</p>' +
      '<div class="szamla-felek"><div><span class="halvany kicsi">Eladó</span><br><strong class="sz-elado">' + esc(lovardaNev()) + '</strong></div>' +
      '<div><span class="halvany kicsi">Vevő</span><br><strong class="sz-vevo">' + esc(b.nev) + '</strong></div></div>' +
      '<p class="kicsi">Fizetve: ' + esc(String(b.ido).replace('T', ' ')) + ' (helyi idő) · Mód: bankkártya, bemutató · Tranzakció: ' + esc(b.tranzakcio) + '</p>' +
      tetelTabla({ tetelek: tet, osszeg: b.osszeg }) + '<p class="kicsi halvany sz-leiras">' + esc(b.leiras) + '</p>' +
      '<div class="sor"><button type="button" class="gomb gomb-masod" data-act="szamlanyomtat">Nyomtatás / mentés PDF-be</button>' +
      '<button type="button" class="gomb gomb-szellem" data-act="szamlazar">Bezárás</button></div></div></div>';
  }
  /* Élő ár-előnézet a foglaló és a pálya-beíró űrlapon. */
  function arEloTetelek(form) {
    var fd = new FormData(form);
    if (form.getAttribute('data-arelo') === 'foglal') return L.foglalasTetelek(S, { tipus: UI.tipus, sajatLo: fd.get('lo') === 'sajat', kiegeszitok: fd.getAll('kieg') });
    return L.naploTetelek(S, { palyaId: fd.get('palyaId'), perc: +fd.get('perc') || 60, lovasDb: Math.max(1, +fd.get('lovasDb') || 1), kiegeszitok: fd.getAll('kieg') });
  }
  function arEloFrissit(form) { var el = form.querySelector('.ar-elo'); if (el) el.innerHTML = tetelTabla(arEloTetelek(form)); }
  function fizModValaszto(mezo, alap, havi) {
    var a = L.arlista(S), ki = [];
    if (havi) ki.push(['havi', 'Havi számlára írom']);
    ki.push(['kartya', 'Fizetés kártyával (bemutató)']);
    if (a.helyszini) ki.push(['helyszin', 'Helyszínen fizetem']);
    return '<div class="mezo-teljes"><label>Fizetés</label><div class="radio-sor fizmod">' + ki.map(function (x) {
      return '<label><input type="radio" name="' + mezo + '" value="' + x[0] + '"' + (x[0] === alap ? ' checked' : '') + '> ' + esc(x[1]) + '</label>';
    }).join('') + '</div>' + (a.helyszini ? '' : '<p class="kicsi halvany">Ebben a lovardában a vezető nem engedi a helyszíni fizetést.</p>') + '</div>';
  }

  /* ---------- vezető: fizetések + árlista ---------- */
  function fizetesekNezet() {
    var id = L.idoszak(MA, UI.bevIdo), bv = L.bevetel(S, id[0], id[1]);
    var h = '<h1>Fizetések</h1>' + demoSav() +
      chipek('bevido', [{ v: 'nap', t: 'Ma' }, { v: 'het', t: 'Ez a hét' }, { v: 'honap', t: 'Ez a hónap' }], UI.bevIdo, 'Időszak') +
      '<p class="halvany kicsi">' + esc(L.datumSzoveg(id[0]) + ' – ' + L.datumSzoveg(id[1])) + ' · kitalált adatok</p>' +
      '<div class="csempek bevetel" id="bevetel" data-netto="' + bv.netto + '">' + csempe(ft(bv.netto), 'nettó bevétel') + csempe(bv.db, 'sikeres befizetés') +
      csempe(ft(bv.visszaterites), 'visszatérítés') + csempe(bv.sikertelen, 'sikertelen próbálkozás') + '</div>' +
      '<p class="kicsi">Órák: <strong>' + esc(ft(bv.tipusonkent.ora || 0)) + '</strong> · Pálya-beírások: <strong>' + esc(ft(bv.tipusonkent.palya || 0)) +
      '</strong> · Havi számlák: <strong>' + esc(ft(bv.tipusonkent.havi || 0)) + '</strong></p>';
    var napok = L.napok(id[0], id[1]);
    if (napok.length > 1) {
      var max = Math.max.apply(null, napok.map(function (d) { return bv.naponta[d] || 0; }).concat([1]));
      h += '<section class="kartya"><h2>Naponta</h2><ul class="lista bev-napok">' + napok.map(function (d) {
        var x = bv.naponta[d] || 0;
        return '<li><div class="sor-szet kicsi"><span>' + esc(L.datumSzoveg(d, true)) + '</span><strong>' + esc(ft(x)) + '</strong></div><div class="bev-sav"><span style="width:' + Math.max(0, Math.round(x / max * 100)) + '%"></span></div></li>';
      }).join('') + '</ul></section>';
    }
    var szuro = UI.fizSzuro || '';
    var lista = L.fizetesiLista(S, szuro);
    h += '<section class="kartya"><h2>Foglalások fizetési állapot szerint</h2>' +
      chipek('fizszuro', [{ v: '', t: 'Mind' }].concat(['var', 'fizetve', 'sikertelen', 'helyszinen', 'havi', 'visszaterites', 'lejart'].map(function (k) { return { v: k, t: L.FIZETES_ALLAPOTOK[k] }; })), szuro, 'Fizetési állapot') +
      '<p class="kicsi halvany" id="fiz-db" data-db="' + lista.length + '">' + lista.length + ' tétel</p>' +
      (lista.length ? '<ul class="lista fiz-lista">' + lista.slice(0, 60).map(function (x) {
        var r = x.rec, sz = r.fizetes.allapot === 'fizetve' ? szamlaId(r) : '';
        return '<li class="sor-szet" data-fiz="' + esc(r.fizetes.allapot) + '"><span>' + esc(L.datumSzoveg(r.datum, true)) + ' ' + esc(r.kezdes) + ' · ' +
          esc(x.fajta === 'palya' ? 'Pálya: ' + palya(r.palyaId).nev : tipusNev(r.tipus) + ' óra') + ' · ' + esc(r.nev) + '</span><span class="sor">' + fizCimke(r.fizetes) +
          (sz ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="szamla" data-id="' + esc(sz) + '">Számla</button>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<p class="ures">Nincs ilyen állapotú tétel.</p>') + '</section>';
    var tart = L.tartozasok(S, MA);
    var havi = (S.befizetesek || []).filter(function (b) { return b.tipus === 'havi'; }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    h += '<section class="kartya"><h2>Bértartók: tartozások és befizetések</h2>' +
      (tart.length ? '<ul class="lista tartozasok">' + tart.map(function (t) {
        return '<li class="sor-szet' + (t.lejart ? ' tartozas' : '') + '"><span><strong>' + esc(t.berto) + '</strong> · ' + esc(honapSzoveg(t.honap)) + '</span>' +
          '<span class="cimke ' + (t.lejart ? 'cimke-veszely' : 'cimke-figy') + '">' + (t.lejart ? 'lejárt tartozás' : 'folyó hónap, nyitott') + ' · ' + esc(ft(t.hatralek)) + '</span></li>';
      }).join('') + '</ul>' : '<p class="ures">Nincs nyitott bértartói számla.</p>') +
      '<h3>Befizetések</h3>' + (havi.length ? '<ul class="lista havi-befizetesek">' + havi.map(function (b) {
        return '<li class="sor-szet"><span>' + esc(String(b.ido).replace('T', ' ')) + ' · <strong>' + esc(b.nev) + '</strong> · ' + esc(honapSzoveg(b.honap)) + '</span><span class="sor">' +
          fizCimke({ allapot: b.allapot, osszeg: b.osszeg }) + (b.allapot === 'fizetve' ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="szamla" data-id="' + esc(b.id) + '">Számla</button>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs befizetés.</p>') + '</section>';
    return h;
  }
  function arlistaNezet() {
    var a = L.arlista(S), e = UI.arElo || a;
    var be = function (id, nev, ertek, cim) {
      return '<div><label for="' + id + '">' + esc(cim) + '</label><input id="' + id + '" name="' + esc(nev) + '" inputmode="numeric" autocomplete="off" maxlength="12" value="' + esc(ertek) + '"></div>';
    };
    return '<h1>Árlista</h1>' + demoSav() + '<section class="kartya"><p class="halvany kicsi">Lovardánként külön árlista; a tanuló és a bértartó foglaláskor tételesen látja. Összeg csak nemnegatív egész forint lehet; a 0 ingyenest jelent.</p>' +
      hibaDoboz(UI.arHiba) + '<form data-form="arlista" novalidate><div class="mezok">' +
      L.ARLISTA_MEZOK.map(function (m) { return be('ar-' + m[0], m[0], e[m[0]], m[1]); }).join('') +
      '<div class="mezo-teljes"><h3 style="margin:8px 0 0">Kiegészítők ára</h3></div>' +
      L.KIEGESZITOK.map(function (k, i) { return be('ar-k' + i, 'kieg-' + k.kulcs, (e.kieg || {})[k.kulcs], k.nev + ' (Ft)'); }).join('') +
      '<div class="mezo-teljes"><h3 style="margin:8px 0 0">Lemondás és fizetési mód</h3></div>' +
      be('ar-lem', 'lemondasOra', e.lemondasOra, 'Lemondási határidő (óra az óra kezdete előtt)') +
      '<div><label class="pipa" style="margin-top:28px"><input type="checkbox" name="helyszini"' + (e.helyszini ? ' checked' : '') + '> Helyszíni fizetés engedélyezve</label></div>' +
      '</div><p class="kicsi">' + esc(L.lemondasSzabaly(S)) + '</p><button class="gomb" type="submit">Árlista mentése</button></form></section>';
  }
  /* ---------- bértartó: havi számla ---------- */
  function bertoSzamlaNezet() {
    var ho = MA.slice(0, 7), sz = L.bertoHaviSzamla(S, UI.berto, ho);
    var h = demoSav() + '<section class="kartya havi-szamla" id="havi-szamla" data-osszeg="' + sz.osszeg + '" data-hatralek="' + sz.hatralek + '"><div class="sor-szet"><h2>Havi összesítő · ' + esc(honapSzoveg(ho)) + '</h2>' +
      '<span class="cimke ' + (sz.hatralek ? 'cimke-figy' : 'cimke-ok') + '">' + (sz.hatralek ? 'nyitott' : 'befizetve') + '</span></div>' +
      (sz.tetelek.length ? tetelTabla(sz) : '<p class="ures">Ebben a hónapban nincs tétel.</p>') +
      (sz.befizetve ? '<p class="kicsi">Már befizetve: <strong>' + esc(ft(sz.befizetve)) + '</strong> · hátralék: <strong>' + esc(ft(sz.hatralek)) + '</strong></p>' : '') +
      (sz.hatralek ? '<button type="button" class="gomb" data-act="havifizet" data-id="' + esc(ho) + '">Befizetem: ' + esc(ft(sz.hatralek)) + '</button>' : '') +
      '<p class="kicsi halvany">Bértartási díj + karámozás felára + a havi számlára írt extra pálya-órák. A hónap közben nőhet, ha új órát írsz be.</p></section>';
    var korabbi = [];
    for (var i = -1; i >= -3; i--) korabbi.push(L.bertoHaviSzamla(S, UI.berto, L.honapEltol(ho, i)));
    h += '<section class="kartya"><h2>Korábbi hónapok</h2><ul class="lista">' + korabbi.map(function (k) {
      return '<li class="sor-szet' + (k.hatralek ? ' tartozas' : '') + '"><span>' + esc(honapSzoveg(k.honap)) + ' · ' + esc(ft(k.osszeg)) + '</span><span class="sor">' +
        (k.hatralek ? '<span class="cimke cimke-veszely">tartozás · ' + esc(ft(k.hatralek)) + '</span><button type="button" class="gomb gomb-kicsi" data-act="havifizet" data-id="' + esc(k.honap) + '">Befizetem</button>'
                    : '<span class="cimke cimke-ok">befizetve</span>') + '</span></li>';
    }).join('') + '</ul>';
    var sajat = (S.befizetesek || []).filter(function (b) { return b.tipus === 'havi' && b.berto === UI.berto && b.allapot === 'fizetve'; }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    h += (sajat.length ? '<h3>Számláim (bemutató)</h3><ul class="lista">' + sajat.map(function (b) {
      return '<li class="sor-szet"><span>' + esc(b.szamlaSzam) + ' · ' + esc(honapSzoveg(b.honap)) + ' · ' + esc(ft(b.osszeg)) + '</span><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="szamla" data-id="' + esc(b.id) + '">Számla</button></li>';
    }).join('') + '</ul>' : '') + '</section>';
    var bej = S.palyaNaplo.filter(function (e) { return e.szerep === 'berto' && e.nev === UI.berto && e.datum >= MA && (L.elo(e) || e.allapot === 'felszabadult'); })
      .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
    h += '<section class="kartya"><h2>Közelgő pálya-beírásaim</h2><p class="kicsi halvany">' + esc(L.lemondasSzabaly(S)) + '</p>' +
      (bej.length ? '<ul class="lista">' + bej.map(function (e) { return fizSor(e, 'palya'); }).join('') + '</ul>' : '<p class="ures">Nincs közelgő beírás.</p>') + '</section>';
    return h;
  }
  /* ---------- admin: előfizetés ---------- */
  function elofizetesNezet() {
    var db = L.tagszam(T, T.aktiv), s = L.elofizetesSav(db), kov = L.ELOFIZETES_SAVOK[s.index + 1];
    return '<section class="kartya elofizetes" id="elofizetes" data-tagszam="' + db + '" data-ar="' + s.ar + '"><h1>Előfizetés · ' + esc(lovardaNev()) + '</h1>' + demoSav() +
      '<div class="csempek">' + csempe(db, 'tag most') + csempe(s.sav.nev, 'a mostani sáv') + csempe(ft(s.ar), 'a sáv ára (havonta, feltételezés)') + '</div>' +
      (kov ? '<p class="kicsi">Még <strong>' + (s.sav.max + 1 - db) + '</strong> tag, és a következő sávba lép (' + esc(kov.nev) + ': ' + esc(ft(kov.ar)) + ').</p>' : '') +
      '<table class="tetelek savok"><thead><tr><th scope="col">Tagszám</th><th scope="col" class="osszeg">Ár</th><th scope="col">Forrás</th></tr></thead><tbody>' +
      L.ELOFIZETES_SAVOK.map(function (x, i) {
        return '<tr' + (i === s.index ? ' class="aktiv-sav" aria-current="true"' : '') + '><td>' + esc(x.nev) + (i === s.index ? ' ← most' : '') + '</td><td class="osszeg">' + esc(ft(x.ar)) + '</td><td class="kicsi halvany">' + esc(x.forras) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="figy-doboz kicsi" style="margin-top:12px"><strong>A végleges árat a tulajdonos dönti el.</strong> A demóban az árak szerkeszthető konstansok (logika.js, ELOFIZETES_SAVOK). Az első két sáv a megrendelő példája („20 tag alatt 2000ft, 50 tagig 3000ft stb.”), a többi kitalált folytatás; hogy havi vagy más ciklus, az is a tulajdonos döntése.</div>' +
      '<p class="kicsi halvany">Tagnak számít minden személy, aki ebben a lovardában legalább egy szerepkörrel tag (több szerepkör egyszer számít). Élesben az előfizetés díját a platform Barionon keresztül vonja le, a számlát számlázó-integráció állítja ki.</p></section>';
  }

  /* =================== RENDER =================== */
  var csipogott = {};
  function felszabadit() {
    var db = 0, most = Date.now();
    (T.lovardak || []).forEach(function (lv) { db += L.fenntartasokFelszabadit(lv.adat, most); });
    if (db) ment();
    return db;
  }
  function render() {
    felszabadit();
    azonositoRendbe();
    fiokSor();
    var eng = engedettSzerepek();
    document.querySelectorAll('.szerepek button').forEach(function (b) {
      var sz = b.getAttribute('data-szerep');
      b.hidden = eng.indexOf(sz) < 0;
      b.setAttribute('aria-selected', String(sz === UI.szerep));
    });
    var h;
    try {
      h = { admin: adminNezet, vezeto: vezeto, oktato: oktatoNezet, lovasz: lovaszNezet, berto: bertoNezet, foglalo: vendegNezet }[UI.szerep]();
    } catch (e) {
      h = '<div class="kartya hiba">Hiba a megjelenítésben: ' + esc(e.message) + '. A „Minta adatok visszaállítása” gomb helyreállítja.</div>';
      if (window.console) console.error(e);
    }
    var elo = '';
    if (UI.meghivoUrlap) elo += meghivoElfogadUrlap();
    if (UI.veszUrlap) elo += veszUrlap();
    var k = en();
    if (k) {
      var surg = L.nyugtazatlanJelzesek(S, k, true);
      if (surg.length) {
        elo += '<div class="surgos-sav" role="alert"><span>🔔 <strong>' + surg.length + ' sürgős jelzés</strong> vár rád: ' + esc(surg.map(function (j) { return (j.loId ? lo(j.loId).nev + ' – ' : '') + j.tipus + (j.szoveg ? ': ' + (j.szoveg.length > 60 ? j.szoveg.slice(0, 59) + '…' : j.szoveg) : ''); }).join('; ')) +
          '</span><button type="button" class="gomb gomb-kicsi" data-act="jelzesekre">Megnézem</button></div>';
        var uj = surg.filter(function (j) { return !csipogott[k + '|' + j.id]; });
        if (uj.length) { uj.forEach(function (j) { csipogott[k + '|' + j.id] = 1; }); Hang.csipog(3, 990); }
      }
    }
    h = elo + h + fizetoAblak() + szamlaAblak();
    if (!TAROLO) h = '<p class="kartya kicsi halvany" style="margin-top:16px">A böngésző nem enged helyi tárolást: a módosítások csak az oldal bezárásáig élnek.</p>' + h;
    app.innerHTML = h;
    uiMent();
    veszEllenoriz();
  }
  function temaAlkalmaz() {
    if (UI.tema) document.documentElement.setAttribute('data-theme', UI.tema);
    else document.documentElement.removeAttribute('data-theme');
  }
  function mentVagyJelez(visszaallit) {
    if (ment()) return true;
    if (visszaallit) visszaallit();
    toast('Nem fért el a böngésző tárhelyén (kb. 5 MB). Törölj egy fotót, vagy válassz kisebb képet.');
    return false;
  }

  /* fotó: lekicsinyítés canvasszal kb. 600 px-re, JPEG */
  function kepKicsinyit(file, max, cb) {
    if (!file || !/^image\//.test(file.type)) { cb('Ez nem képfájl.'); return; }
    var r = new FileReader();
    r.onerror = function () { cb('A fájl nem olvasható.'); };
    r.onload = function () {
      var img = new Image();
      img.onerror = function () { cb('A kép nem nyitható meg (lehet, hogy HEIC formátum: mentsd JPEG-be).'); };
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(null, c.toDataURL('image/jpeg', 0.8));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  /* =================== ESEMÉNYEK =================== */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (el.tagName === 'A') ev.preventDefault();
    switch (act) {
      case 'szerep': UI.fizet = null; UI.szamla = null; UI.arHiba = []; UI.arElo = null; UI.szerep = el.getAttribute('data-szerep'); UI.valasztott = null; UI.ujOra = null; UI.tanuloId = null; UI.naploElo = null; UI.naploHiba = []; UI.naploFigy = []; UI.talalat = null; break;
      case 'aful': UI.aFul = el.getAttribute('data-ful'); UI.meghivoHiba = ''; break;
      case 'palyaval': UI.palyaValaszt = id || ''; UI.talalat = null; break;
      case 'palyanezet': UI.palyaNezet = el.getAttribute('data-ful'); break;
      case 'palyahet': UI.palyaHet = L.napHozzaad(UI.palyaHet, +el.getAttribute('data-d')); break;
      case 'palyaho': {
        var y = +UI.palyaHo.slice(0, 4), mo = +UI.palyaHo.slice(5) - 1 + (+el.getAttribute('data-d'));
        y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; UI.palyaHo = y + '-' + L.pad(mo + 1); break;
      }
      case 'palyanapra': UI.palyaNap = el.getAttribute('data-d'); UI.palyaNezet = 'napi'; UI.palyaHet = L.hetfo(UI.palyaNap); UI.palyaHo = UI.palyaNap.slice(0, 7); break;
      case 'talalatbeir': {
        var nev0 = UI.szerep === 'berto' ? UI.berto : UI.szerep === 'oktato' ? szemely(UI.oktatoId).nev : '';
        UI.naploElo = { datum: el.getAttribute('data-d'), kezdes: el.getAttribute('data-k'), palyaId: el.getAttribute('data-p'), perc: +el.getAttribute('data-perc') || 60,
                        edzestipus: 'sik', nev: nev0, loId: '', lovasDb: 1, megjegyzes: '', kiegeszitok: [] };
        UI.palyaNap = UI.naploElo.datum; UI.naploHiba = []; UI.naploFigy = []; render();
        var nf = document.getElementById('naploform'); if (nf) nf.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      case 'naplomegse': UI.naploElo = null; UI.naploHiba = []; UI.naploFigy = []; break;
      case 'istallohely': UI.istalloHely = id || 'terkep'; break;
      case 'almol': {
        var al = L.keres(S.lovak, id);
        S.almolasNaplo.push({ id: ujId('al'), loId: id, datum: MA, ido: mostIdo(), alom: al.alom || S.alomTipusok[0], ki: szemely(UI.lovaszId).nev });
        ment(); toast(al.nev + ' kialmolva (' + (al.alom || S.alomTipusok[0]) + ').'); break;
      }
      case 'jnyugta': {
        var jn = L.keres(S.jelzesek, id), kk = en();
        if (jn && kk) { jn.nyugtazva = jn.nyugtazva || {}; jn.nyugtazva[kk] = L.ma() + 'T' + mostIdo(); ment(); toast('Nyugtázva: a küldő látja, hogy megkaptad.'); }
        break;
      }
      case 'jelzesekre':
        if (UI.szerep === 'vezeto' || UI.szerep === 'admin') { UI.szerep = 'vezeto'; UI.vFul = 'jelzesek'; }
        else if (UI.szerep === 'oktato') UI.oFul = 'jelzes'; else if (UI.szerep === 'lovasz') UI.lFul = 'jelzes'; else if (UI.szerep === 'berto') UI.bFul = 'jelzes';
        break;
      case 'veszurlap':
        if (!en()) { toast('A tanulói / vendég felületen nincs vészjelzés: hívd a lovardát.'); return; }
        UI.veszUrlap = true; render(); window.scrollTo(0, 0); return;
      case 'veszmegse': UI.veszUrlap = false; break;
      case 'vesznyugta': {
        var vv = L.keres(S.veszjelzesek, id), k2 = en();
        if (vv && k2) { vv.nyugtazva = vv.nyugtazva || {}; vv.nyugtazva[k2] = L.ma() + 'T' + mostIdo(); ment(); toast('Vészjelzés nyugtázva.'); }
        break;
      }
      case 'feladattorol':
        if (!window.confirm('Törlöd ezt a feladatot?')) return;
        S.feladatok = S.feladatok.filter(function (x) { return x.id !== id; }); ment(); break;
      case 'karbtorol':
        if (!window.confirm('Törlöd ezt a karbantartást? A pálya ekkor újra foglalható lesz.')) return;
        S.palyaKarbantartas = S.palyaKarbantartas.filter(function (x) { return x.id !== id; }); ment(); break;
      case 'meghivoelfogad': UI.meghivoUrlap = true; UI.meghivoHiba = ''; render(); window.scrollTo(0, 0); return;
      case 'meghivomegse': UI.meghivoUrlap = false; UI.meghivoHiba = ''; UI.meghivoKod = ''; break;
      case 'vful': UI.vFul = el.getAttribute('data-ful'); UI.loId = null; UI.tanuloId = null; UI.ujOra = null; UI.szerep = 'vezeto'; break;
      case 'oful': UI.oFul = el.getAttribute('data-ful'); UI.tanuloId = null; UI.ujOra = null; jelzesHiba = []; break;
      case 'lful': UI.lFul = el.getAttribute('data-ful'); jelzesHiba = []; break;
      case 'bful': UI.bFul = el.getAttribute('data-ful'); break;
      case 'jszuro': UI.jelzesSzuro = el.getAttribute('data-ful'); break;
      case 'statido': UI.statIdo = el.getAttribute('data-ful'); break;
      case 'lonyit': UI.vFul = 'lovak'; UI.loId = id; UI.szerep = 'vezeto'; window.scrollTo(0, 0); break;
      case 'vissza': UI.loId = null; break;
      case 'tannyit': UI.tanuloId = id; if (UI.szerep === 'oktato') UI.oFul = 'tanulok'; else { UI.szerep = 'vezeto'; UI.vFul = 'tanulok'; } window.scrollTo(0, 0); break;
      case 'tanvissza': UI.tanuloId = null; break;
      case 'tema': {
        var sotet = UI.tema ? UI.tema === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
        UI.tema = sotet ? 'light' : 'dark'; temaAlkalmaz(); uiMent(); return;
      }
      case 'visszaallit':
        if (!window.confirm('Minden módosítás elvész, és a kitalált minta-adatok töltődnek vissza. Folytatod?')) return;
        T = L.mintaLovardak(MA); aktival(); ment(); UI.szemely = ''; uiReset(); Hang.leallit(); csipogott = {};
        toast('Minta adatok visszaállítva.'); break;
      case 'takuj': (S.takarmany[id] = S.takarmany[id] || []).push({ fajta: 'Új takarmány', egyseg: 'kg', reggel: 0, delben: 0, este: 0 }); ment(); break;
      case 'taktorol': S.takarmany[id].splice(+el.getAttribute('data-i'), 1); ment(); break;
      case 'rektorol': {
        var gy = el.getAttribute('data-gy');
        if (!window.confirm('Törlöd ezt a bejegyzést?')) return;
        S[gy] = S[gy].filter(function (r) { return r.id !== id; }); ment(); break;
      }
      case 'fototorol': L.keres(S.lovak, id).foto = null; ment(); toast('Fotó törölve.'); break;
      case 'jelzesvalt': {
        var j = L.keres(S.jelzesek, id);
        j.allapot = j.allapot === 'nyitott' ? 'lezart' : 'nyitott'; ment();
        toast(j.allapot === 'lezart' ? 'Jelzés lezárva.' : 'Jelzés újranyitva.'); break;
      }
      case 'piheno': {
        var l = L.keres(S.lovak, id), d = UI.pihenoDatum;
        l.pihenonapok = l.pihenonapok || [];
        var i = l.pihenonapok.indexOf(d);
        if (i >= 0) l.pihenonapok.splice(i, 1); else l.pihenonapok.push(d);
        ment();
        var db = napFoglalasai(d, function (f) { return f.loId === id; }).length;
        toast(i >= 0 ? l.nev + ': pihenőnap törölve.' : l.nev + ' pihenőnapos.' + (db ? ' Figyelem: ' + db + ' óra van rá foglalva, szólj a vezetőnek.' : ''));
        break;
      }
      case 'sortorol': {
        var sor = L.keres(S.istallo.sorok, id);
        if (!window.confirm('Törlöd: ' + sor.nev + '? A benne álló lovak box nélkül maradnak.')) return;
        S.istallo.sorok = S.istallo.sorok.filter(function (s) { return s.id !== id; }); ment(); break;
      }
      case 'karamtorol':
        if (!window.confirm('Törlöd a karámot?')) return;
        S.istallo.karamok = S.istallo.karamok.filter(function (k) { return k.id !== id; });
        S.lovak.forEach(function (x) { if (x.karamId === id) x.karamId = ''; }); ment(); break;
      case 'palyanap': UI.palyaNap = L.napHozzaad(UI.palyaNap, +el.getAttribute('data-d')); UI.naploHiba = []; break;
      case 'naplotorol':
        if (!window.confirm('Törlöd ezt a pálya-bejegyzést?')) return;
        S.palyaNaplo = S.palyaNaplo.filter(function (e) { return e.id !== id; }); ment(); toast('Bejegyzés törölve.'); break;
      case 'naptarhet': UI.naptarHet = L.napHozzaad(UI.naptarHet, +el.getAttribute('data-d')); break;
      case 'ujora': {
        var okt = UI.szerep === 'oktato' ? UI.oktatoId : (UI.naptarOktato || oktatok()[0].id);
        UI.ujOra = { datum: el.getAttribute('data-d'), kezdes: '16:00', tipus: 'egyeni', oktatoId: okt, palyaId: 'p1', tanuloId: '', loId: '', ujNev: '', ujTel: '', ujSzint: L.SZINTEK[0], kieg: [] };
        UI.oraHiba = []; render();
        var u = document.getElementById('oraurlap'); if (u) u.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      case 'oramegse': UI.ujOra = null; UI.oraHiba = []; break;
      case 'vhet': UI.het = L.napHozzaad(UI.het, +el.getAttribute('data-d')); UI.valasztott = null; break;
      case 'valaszt':
        UI.valasztott = { datum: el.getAttribute('data-d'), kezdes: el.getAttribute('data-k'), oktatoId: el.getAttribute('data-o') };
        foglalasHiba = []; render();
        var f = document.getElementById('foglalo'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      case 'megse': UI.valasztott = null; foglalasHiba = []; break;
      case 'lemond': {
        var lfaj = el.getAttribute('data-fajta') === 'palya' ? 'palya' : 'ora';
        var fg = L.keres(rekordok(lfaj), id);
        if (!fg) return;
        var li = L.lemondasInfo(S, fg, Date.now()), fiz = !!fg.fizetes && fg.fizetes.allapot === 'fizetve';
        var kerdes = 'Lemondod: ' + fg.nev + ', ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + '?' +
          (fiz ? (li.ingyenes ? '\nA befizetett ' + ft(li.osszeg) + ' visszajár (bemutató visszatérítés).' : '\nA lemondási határidőn (' + li.hatarOra + ' óra) belül vagy: a befizetett díj NEM jár vissza.') : '');
        if (!window.confirm(kerdes)) return;
        var lr = L.lemondas(S, fg, Date.now()); ment();
        toast((lfaj === 'palya' ? 'Pálya-beírás' : 'Óra') + ' lemondva.' + (lr.visszaterites ? ' Visszatérítés (bemutató): ' + ft(lr.osszeg) + '.' : fiz ? ' A díj nem jár vissza (határidőn belül).' : '')); break;
      }
      case 'fizet': UI.fizet = { fajta: el.getAttribute('data-fajta') === 'palya' ? 'palya' : 'ora', id: id }; break;
      case 'havifizet': UI.fizet = { fajta: 'havi', berto: UI.berto, honap: id }; break;
      case 'fizmegse': UI.fizet = null; toast('A fizetést később is elindíthatod.'); break;
      case 'fizsiker': case 'fizhiba': {
        var fu = UI.fizet, siker = act === 'fizsiker', fr;
        if (!fu) break;
        if (fu.fajta === 'havi') fr = L.haviBefizetes(S, fu.berto, fu.honap, siker, Date.now());
        else fr = L.fizetesEredmeny(S, L.keres(rekordok(fu.fajta), fu.id), siker, Date.now());
        ment();
        if (!fr.ok) { UI.fizet = null; toast(fr.hiba); break; }
        if (siker) { UI.fizet = null; toast('Sikeres fizetés (bemutató). A számla (bemutató) a tételnél nyitható meg.'); }
        else fu.hiba = 'A fizetés nem sikerült (bemutató). Próbáld újra, vagy válassz más módot.';
        break;
      }
      case 'szamla': UI.szamla = id; break;
      case 'szamlazar': UI.szamla = null; break;
      case 'szamlanyomtat': window.print(); return;
      case 'bevido': UI.bevIdo = id || 'honap'; break;
      case 'fizszuro': UI.fizSzuro = id || ''; break;
      default: return;
    }
    render();
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.form && el.form.getAttribute('data-arelo')) arEloFrissit(el.form);
    var chg = el.getAttribute('data-chg');
    if (!chg) return;
    var id = el.getAttribute('data-id');
    switch (chg) {
      case 'tak': {
        var sor = S.takarmany[id][+el.getAttribute('data-i')], m = el.getAttribute('data-mezo');
        sor[m] = (m === 'fajta' || m === 'egyseg') ? el.value.trim() : Math.max(0, parseFloat(String(el.value).replace(',', '.')) || 0);
        ment(); toast('Takarmány mentve.'); break;
      }
      case 'foto': {
        var l = L.keres(S.lovak, id), regi = l.foto;
        kepKicsinyit(el.files && el.files[0], 600, function (hiba, url) {
          if (hiba) { toast(hiba); return; }
          l.foto = url;
          if (mentVagyJelez(function () { l.foto = regi; })) toast('Fotó mentve (' + Math.round(url.length / 1024) + ' kB).');
          render();
        });
        return;
      }
      case 'lobox': L.keres(S.lovak, id).box = el.value; ment(); break;
      case 'lokaram': L.keres(S.lovak, id).karamId = el.value; ment(); break;
      case 'etet': {
        var k = el.getAttribute('data-k');
        S.etetesNaplo[MA] = S.etetesNaplo[MA] || {};
        if (el.checked) S.etetesNaplo[MA][k] = mostIdo(); else delete S.etetesNaplo[MA][k];
        ment(); break;
      }
      case 'oktato': UI.oktatoId = el.value; UI.ujOra = null; UI.tanuloId = null; break;
      case 'szemely': {
        UI.szemely = el.value; uiReset();
        var pp = szemelyem();
        if (pp) { var lvs = L.szemelyLovardai(T, pp.id); if (lvs.indexOf(T.aktiv) < 0 && lvs.length) aktival(lvs[0]); UI.szerep = engedettSzerepek()[0] || 'foglalo'; }
        break;
      }
      case 'lovarda': aktival(el.value); uiReset(); toast('Lovarda: ' + lovardaNev()); break;
      case 'feladat': L.feladatPipal(S, MA, el.getAttribute('data-k'), el.checked, mostIdo(), szemely(UI.lovaszId).nev); ment(); break;
      case 'loalom': L.keres(S.lovak, id).alom = el.value; ment(); return;
      case 'ujorakieg': {
        var kl = UI.ujOra.kieg = UI.ujOra.kieg || [], ki = kl.indexOf(el.value);
        if (el.checked && ki < 0) kl.push(el.value); else if (!el.checked && ki >= 0) kl.splice(ki, 1);
        return;
      }
      case 'lovasz': UI.lovaszId = el.value; break;
      case 'berto': UI.berto = el.value; UI.naploHiba = []; break;
      case 'naptaroktato': UI.naptarOktato = el.value; UI.ujOra = null; break;
      case 'palyanap': UI.palyaNap = el.value || MA; UI.naploHiba = []; break;
      case 'pihenodatum': UI.pihenoDatum = el.value || MA; break;
      case 'tankeres': UI.tanKeres = el.value.trim(); break;
      case 'ujora': {
        var mz = el.getAttribute('data-mezo');
        UI.ujOra[mz] = el.value;
        if (['ujNev', 'ujTel', 'ujSzint'].indexOf(mz) >= 0) return; // nem kell újrarajzolni
        if (mz === 'datum' && UI.ujOra.datum < MA) UI.ujOra.datum = MA;
        break;
      }
      case 'vtipus': UI.tipus = el.value; UI.valasztott = null; break;
      case 'voktato': UI.oktatoSzuro = el.value; UI.valasztott = null; break;
      default: return;
    }
    render();
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target, tipus = form.getAttribute('data-form');
    if (!tipus) return;
    ev.preventDefault();
    var fd = new FormData(form), v = function (k) { return String(fd.get(k) || '').trim(); };
    switch (tipus) {
      case 'ujlo': {
        var szinek = ['#8c5a3c', '#5e548e', '#386641', '#9c6644', '#6d597a'];
        var isk = v('tulajdon') !== 'berto';
        var uj = { id: ujId('l'), nev: v('nev'), fajta: v('fajta') || 'ismeretlen', kor: +v('kor') || 0, box: '', karamId: '', nem: '', maxNapiOra: 2,
                   iskolalo: isk, tulajdon: isk ? 'iskola' : 'berto', gazdaNev: isk ? 'Lovarda (iskola ló)' : '', gazdaTel: '', allatorvos: '', kovacs: '',
                   vitamin: { kell: false, mi: '', adagolas: '' }, gyogyszer: { kell: false, mi: '', adagolas: '' },
                   pihenonapok: [], megjegyzes: '', foto: null, szin: szinek[S.lovak.length % szinek.length] };
        if (!uj.nev) return;
        S.lovak.push(uj); S.takarmany[uj.id] = []; ment(); UI.loId = uj.id; toast(uj.nev + ' felvéve. Add meg a boxát és a gazdáját.'); break;
      }
      case 'loadat': {
        var l = L.keres(S.lovak, form.getAttribute('data-id'));
        l.nev = v('nev') || l.nev; l.fajta = v('fajta'); l.kor = +v('kor') || 0;
        l.tulajdon = v('tulajdon') === 'berto' ? 'berto' : 'iskola'; l.iskolalo = l.tulajdon === 'iskola';
        l.gazdaNev = v('gazdaNev'); l.gazdaTel = v('gazdaTel'); l.allatorvos = v('allatorvos'); l.kovacs = v('kovacs');
        l.box = v('box'); l.karamId = v('karamId');
        l.maxNapiOra = Math.max(0, parseFloat(v('maxNapiOra')) || 0);
        l.vitamin = { kell: fd.get('vitKell') === 'on', mi: v('vitMi'), adagolas: v('vitAdag') };
        l.gyogyszer = { kell: fd.get('gyKell') === 'on', mi: v('gyMi'), adagolas: v('gyAdag') };
        l.megjegyzes = v('megjegyzes');
        var tobb = L.boxLakoja(S, l.box).length > 1;
        ment(); toast(tobb ? 'Mentve. Figyelem: a(z) ' + l.box + ' boxban most két ló áll.' : 'Adatok mentve.'); break;
      }
      case 'rekord': {
        var gy = form.getAttribute('data-gy');
        if (!v('datum')) return;
        if (v('kovetkezo') && v('kovetkezo') < v('datum')) { toast('A következő esedékesség nem lehet a dátum előtt.'); return; }
        var r = { id: ujId(gy.charAt(0)), loId: form.getAttribute('data-id'), tipus: v('tipus'), datum: v('datum'), kovetkezo: v('kovetkezo') || null, megjegyzes: v('megjegyzes') };
        if (gy === 'patak') r.kovacs = v('kovacs');
        S[gy].push(r); ment(); toast('Bejegyzés hozzáadva.'); break;
      }
      case 'sor': case 'ujsor': {
        var kod = v('kod').toUpperCase();
        var masik = S.istallo.sorok.filter(function (s) { return s.kod === kod && s.id !== form.getAttribute('data-id'); });
        if (!kod || masik.length) { toast(kod ? 'Ez a jel már foglalt: ' + kod : 'Adj meg jelet (pl. C).'); return; }
        var adat = { nev: v('nev') || kod + ' sor', kod: kod, tipus: v('tipus') === 'dupla' ? 'dupla' : 'egyes', boxDb: Math.max(1, Math.min(30, +v('boxDb') || 1)) };
        if (tipus === 'ujsor') { adat.id = ujId('s'); S.istallo.sorok.push(adat); }
        else Object.assign(L.keres(S.istallo.sorok, form.getAttribute('data-id')), adat);
        ment();
        var h = L.hontalanLovak(S).length;
        toast('Istállósor mentve.' + (h ? ' ' + h + ' ló box nélkül maradt.' : '')); break;
      }
      case 'karam': {
        var k = L.keres(S.istallo.karamok, form.getAttribute('data-id'));
        k.nev = v('nev') || k.nev; k.kapacitas = Math.max(1, +v('kapacitas') || 1); ment(); toast('Karám mentve.'); break;
      }
      case 'ujkaram': S.istallo.karamok.push({ id: ujId('k'), nev: v('nev'), kapacitas: Math.max(1, +v('kapacitas') || 1) }); ment(); toast('Karám hozzáadva.'); break;
      case 'naplo': {
        var e = { datum: v('datum'), kezdes: v('kezdes'), perc: +v('perc') || 60, palyaId: v('palyaId'), edzestipus: v('edzestipus'), loId: v('loId'),
                  nev: v('nev'), szerep: UI.szerep, lovasDb: Math.max(1, +v('lovasDb') || 1), megjegyzes: v('megjegyzes'),
                  kiegeszitok: L.kiegeszitokNormal(fd.getAll('kieg')), ar: null, fizetes: null, fizmod: v('fizmod') };
        UI.naploHiba = L.naploEllenorzes(S, e); UI.naploFigy = [];
        if (e.datum < MA) UI.naploHiba.push('Múltbeli napra nem lehet beírni.');
        if (!UI.naploHiba.length && e.loId) {
          var fw = L.etetesFigyelmeztetes(S, e.loId, e.datum, e.kezdes, e.perc);
          if (fw && fd.get('megerosit') !== 'on') UI.naploFigy = [fw];
          if (fw) e.etetesUtan = true;
        }
        if (UI.naploHiba.length || UI.naploFigy.length) { UI.naploElo = e; break; }
        var nfr = L.fizetesIndit(S, e, 'palya', e.szerep === 'berto' ? (e.fizmod || 'havi') : 'nincs', Date.now());
        if (!nfr.ok) { UI.naploHiba = [nfr.hiba]; UI.naploElo = e; break; }
        delete e.fizmod;
        e.id = ujId('pn'); S.palyaNaplo.push(e); ment(); UI.palyaNap = e.datum; UI.naploElo = null; UI.talalat = null;
        if (e.fizetes.allapot === 'var') UI.fizet = { fajta: 'palya', id: e.id };
        toast('Beírva: ' + palya(e.palyaId).nev + ', ' + L.datumSzoveg(e.datum) + ' ' + e.kezdes + (e.kiegeszitok.length ? ', ' + e.kiegeszitok.length + ' kiegészítő' : '') + '.'); break;
      }
      case 'kereses': {
        var nk = fd.getAll('nap').map(Number);
        UI.keres = { mod: v('mod') === 'ures' ? 'ures' : 'szabad', tol: +v('tol') || 7, ig: +v('ig') || 21, perc: +v('perc') || 60, napok: nk };
        UI.keresHiba = ''; UI.talalat = null;
        if (!nk.length) UI.keresHiba = 'Pipálj be legalább egy napot.';
        else if ((UI.keres.ig - UI.keres.tol) * 60 < UI.keres.perc) UI.keresHiba = 'A „mikortól–meddig” ablak rövidebb, mint a kért időtartam.';
        else UI.talalat = L.szabadHelyKereses(S, { palyaIdk: UI.palyaValaszt ? [UI.palyaValaszt] : null, mod: UI.keres.mod, tol: UI.keres.tol, ig: UI.keres.ig,
                                                   perc: UI.keres.perc, napok: nk, kezdoNap: MA, napDb: 14, most: mostIdo() });
        render();
        var kr = document.getElementById('kereso'); if (kr) kr.scrollIntoView({ block: 'start' });
        return;
      }
      case 'karb': {
        UI.karbHiba = [];
        var ism = Math.max(1, +v('ismetles') || 1), db = 0, kihagy = [];
        if ((v('datum') || MA) < MA) { UI.karbHiba = ['Múltbeli napra nem lehet betervezni.']; break; }
        for (var kn = 0; kn < ism; kn++) {
          var kb = { palyaId: v('palyaId'), tipus: v('tipus'), datum: L.napHozzaad(v('datum') || MA, kn), kezdes: v('kezdes'), perc: +v('perc') || 30, kesz: null, keszNev: '' };
          var hb = L.karbantartasEllenorzes(S, kb);
          if (hb.length) { kihagy.push(L.datumSzoveg(kb.datum) + ': ' + hb[0]); continue; }
          kb.id = ujId('kb'); S.palyaKarbantartas.push(kb); db++;
        }
        if (!db) { UI.karbHiba = kihagy; break; }
        ment(); toast(db + ' karbantartás betervezve: a pálya ekkor lezárva, és a lovász listáján megjelenik.' + (kihagy.length ? ' Kihagyva ' + kihagy.length + ' nap (ütközés).' : '')); break;
      }
      case 'feladat': {
        UI.feladatHiba = [];
        var fl = fd.getAll('lovak');
        if (!L.FELADAT_TIPUSOK[v('tipus')]) UI.feladatHiba.push('Válassz feladatot.');
        if ((v('datum') || MA) < MA) UI.feladatHiba.push('Múltbeli napra nem vehető fel.');
        if (['karamba', 'allatorvos', 'kovacs'].indexOf(v('tipus')) >= 0 && !fl.length) UI.feladatHiba.push('Pipáld be, melyik lovakról van szó.');
        if (UI.feladatHiba.length) break;
        S.feladatok.push({ id: ujId('fd'), datum: v('datum') || MA, tipus: v('tipus'), ido: v('ido'), loIdk: fl, megjegyzes: v('megjegyzes'), kesz: null, felvette: kulcsNev(en()) });
        ment(); toast('Feladat felvéve: ' + L.FELADAT_TIPUSOK[v('tipus')] + '.'); break;
      }
      case 'napirend': {
        var ui = {};
        L.ETKEZESEK.forEach(function (e2) { ui[e2.kulcs] = /^\d{2}:\d{2}$/.test(v(e2.kulcs)) ? v(e2.kulcs) : L.etetesIdok(S)[e2.kulcs]; });
        S.etetesIdok = ui; S.etetesUtaniPerc = Math.max(0, Math.min(180, +v('piheno') || 0)); ment(); toast('Etetési időpontok mentve.'); break;
      }
      case 'alomuj': {
        var an = v('nev');
        if (!an) return;
        if (S.alomTipusok.some(function (x) { return x.toLowerCase() === an.toLowerCase(); })) { toast('Ez az alomtípus már megvan.'); return; }
        S.alomTipusok.push(an); ment(); toast('Új alomtípus: ' + an); break;
      }
      case 'karamkeres': {
        var kl2 = L.keres(S.lovak, form.getAttribute('data-id'));
        var ora = Math.max(0, Math.min(8, +v('oraNap') || 0));
        kl2.karamozas = ora ? { oraNap: ora, sav: L.KARAM_SAVOK[v('sav')] ? v('sav') : 'mindegy', megjegyzes: v('megjegyzes'), kerte: UI.berto, ido: L.ma() + 'T' + mostIdo() } : null;
        ment(); toast(ora ? kl2.nev + ': napi ' + ora + ' óra karámozás kérve, a lovász napi listájába került.' : kl2.nev + ': karámozás-kérés törölve.'); break;
      }
      case 'vesz': {
        var vk = en();
        if (!vk) return;
        var vj = L.veszjelzesUj(S, vk, v('szoveg'), L.ma() + 'T' + mostIdo(), v('loId')); // helyi idő (a kiírás helyi időt mutat)
        vj.id = ujId('v'); vj.kuldoNev = kulcsNev(vk);
        S.veszjelzesek = S.veszjelzesek || []; S.veszjelzesek.push(vj); ment(); UI.veszUrlap = false;
        toast('Vészjelzés elküldve ' + vj.cimzettek.length + ' címzettnek. Náluk addig szól, amíg nem nyugtázzák (válts szerepkört, és látod).'); break;
      }
      case 'meghivo': {
        var mr = L.meghivoLetrehoz(T, { lovardaId: T.aktiv, nev: v('nev'), email: v('email'), telefon: v('telefon'), szerep: v('szerep'), loId: v('loId') }, new Date().toISOString());
        if (!mr.ok) { UI.meghivoHiba = mr.hiba; break; }
        UI.meghivoHiba = ''; ment(); toast('Meghívó kész, kód: ' + mr.meghivo.kod + '. Élesben e-mailben / SMS-ben menne ki.'); break;
      }
      case 'elfogad': {
        var er = L.meghivoElfogad(T, v('kod'), new Date().toISOString());
        if (!er.ok) { UI.meghivoHiba = er.hiba; UI.meghivoKod = v('kod'); break; }
        ment(); UI.meghivoUrlap = false; UI.meghivoHiba = ''; UI.meghivoKod = '';
        UI.szemely = er.szemely.id; aktival(er.lovardaId); uiReset(); UI.szerep = er.szerep;
        try { history.replaceState(null, '', String(location.href).split('?')[0]); } catch (e3) { /* file:// alatt is mehet */ }
        toast('Üdv, ' + er.szemely.nev + '! ' + lovardaNev() + ' · ' + SZEREPEK[er.szerep] + '. Élesben ez az ingyenes appban nyílna meg.'); break;
      }
      case 'ora': {
        var u = UI.ujOra, f = oraAlap();
        f.loId = u.loId;
        UI.oraHiba = [];
        var t;
        if (u.tanuloId) t = tanulo(u.tanuloId);
        else {
          if (!u.ujNev.trim()) UI.oraHiba.push('Válassz tanítványt, vagy add meg az új tanítvány nevét.');
          if (!L.telefonErvenyes(u.ujTel)) UI.oraHiba.push('Az új tanítványhoz adj meg telefonszámot (pl. +36 30 000 0000).');
        }
        if (!f.loId) UI.oraHiba.push('Válassz iskola lovat.');
        if (!UI.oraHiba.length) UI.oraHiba = L.foglalasEllenorzes(S, f, null, { beosztas: false });
        if (UI.oraHiba.length) break;
        if (!t) { t = { id: ujId('t'), nev: u.ujNev.trim(), telefon: u.ujTel.trim(), szint: u.ujSzint, oktatoId: f.oktatoId, celok: '', fejlesztendo: '', tudas: '' }; S.tanulok.push(t); }
        f.kiegeszitok = L.kiegeszitokNormal(u.kieg);
        L.fizetesIndit(S, f, 'ora', 'nincs', Date.now()); // összeg + tételek; az oktató / vezető által felvett órát a helyszínen fizetik
        if (f.fizetes.osszeg) { f.fizetes.allapot = 'helyszinen'; f.fizetes.mod = 'helyszin'; }
        f.id = ujId('f'); f.tanuloId = t.id; f.nev = t.nev; f.telefon = t.telefon; f.szint = t.szint; f.megjegyzes = ''; f.allapot = 'aktiv'; f.letrehozva = new Date().toISOString();
        S.foglalasok.push(f); ment(); UI.ujOra = null;
        toast('Óra rögzítve: ' + L.datumSzoveg(f.datum) + ' ' + f.kezdes + ', ' + t.nev + ', ló: ' + lo(f.loId).nev + '.'); break;
      }
      case 'tanulo': {
        var tn = tanulo(form.getAttribute('data-id'));
        ['nev', 'telefon', 'szint', 'oktatoId', 'tudas', 'celok', 'fejlesztendo'].forEach(function (m) { tn[m] = v(m); });
        S.foglalasok.forEach(function (x) { if (x.tanuloId === tn.id) { x.nev = tn.nev; x.telefon = tn.telefon; } });
        ment(); toast('Tanítvány mentve.'); break;
      }
      case 'edzes': {
        if (!v('focel')) return;
        S.edzesnaplo.push({ id: ujId('n'), tanuloId: form.getAttribute('data-id'), datum: v('datum') || MA, oktatoId: v('oktatoId'), focel: v('focel'), megjegyzes: v('megjegyzes') });
        ment(); toast('Edzésnapló-bejegyzés mentve.'); break;
      }
      case 'jelzes': {
        jelzesHiba = [];
        var kuldo = form.getAttribute('data-kuldo');
        if (kuldo.indexOf('lovasz') === 0 && !v('loId')) { jelzesHiba.push('Válaszd ki a lovat.'); break; }
        if (!v('loId') && !v('szoveg')) { jelzesHiba.push('Írd le, mi nincs rendben.'); break; }
        var surg = v('surgosseg') === 'sürgős' ? 'sürgős' : 'nem sürgős';
        var jj = { id: ujId('j'), loId: v('loId'), kuldo: kuldo, kuldoNev: kulcsNev(kuldo), tipus: v('tipus'), surgosseg: surg, szoveg: v('szoveg'),
                   ido: L.ma() + 'T' + mostIdo(), allapot: 'nyitott', nyugtazva: {} };
        jj.cimzettek = L.jelzesCimzettek(S, kuldo, jj.loId, surg === 'sürgős');
        S.jelzesek.push(jj); ment();
        toast('Jelzés elküldve: ' + jj.cimzettek.map(kulcsNev).join(', ') + (surg === 'sürgős' ? ' (hangjelzéssel; élesben push + SMS).' : '.')); break;
      }
      case 'foglal': {
        var sel = UI.valasztott;
        foglalasHiba = [];
        if (!v('nev')) foglalasHiba.push('Add meg a neved.');
        if (!L.telefonErvenyes(v('telefon'))) foglalasHiba.push('Adj meg érvényes telefonszámot (pl. +36 30 000 0000).');
        var fg = { datum: sel.datum, kezdes: sel.kezdes, tipus: UI.tipus, oktatoId: sel.oktatoId, palyaId: L.ORATIPUSOK[UI.tipus].alapPalya };
        var fizmod = v('fizmod') || 'kartya';
        if (fizmod === 'helyszin' && !L.arlista(S).helyszini) foglalasHiba.push('Ebben a lovardában a helyszíni fizetés nincs engedélyezve.');
        if (v('lo') === 'sajat') { fg.sajatLo = true; fg.loId = ''; }
        else {
          var jl = L.javasoltLo(S, fg);
          if (!jl) foglalasHiba.push('Erre az időpontra már nincs szabad ló.');
          else fg.loId = jl.id;
        }
        if (!foglalasHiba.length) foglalasHiba = L.foglalasEllenorzes(S, fg);
        if (foglalasHiba.length) break;
        var nt = L.telefonNormal(v('telefon'));
        var tan = S.tanulok.filter(function (x) { return L.telefonNormal(x.telefon) === nt; })[0];
        if (!tan) { tan = { id: ujId('t'), nev: v('nev'), telefon: v('telefon'), szint: v('szint'), oktatoId: fg.oktatoId, celok: '', fejlesztendo: '', tudas: '' }; S.tanulok.push(tan); }
        fg.id = ujId('f'); fg.tanuloId = tan.id; fg.nev = v('nev'); fg.telefon = v('telefon'); fg.szint = v('szint'); fg.megjegyzes = v('megjegyzes');
        fg.allapot = 'aktiv'; fg.letrehozva = new Date().toISOString();
        fg.kiegeszitok = L.kiegeszitokNormal(fd.getAll('kieg'));
        var ffr = L.fizetesIndit(S, fg, 'ora', fizmod, Date.now());
        if (!ffr.ok) { foglalasHiba = [ffr.hiba]; break; }
        S.foglalasok.push(fg); ment(); UI.valasztott = null; UI.keresTel = fg.telefon;
        if (fg.fizetes.allapot === 'var') UI.fizet = { fajta: 'ora', id: fg.id };
        toast('Foglalás rögzítve: ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + (fg.kiegeszitok.length ? ', ' + fg.kiegeszitok.length + ' kiegészítővel' : '') +
              ' · ' + ft(fg.fizetes.osszeg) + ' · ' + L.FIZETES_ALLAPOTOK[fg.fizetes.allapot] + '.'); break;
      }
      case 'keres': UI.keresTel = v('tel'); break;
      case 'arlista': {
        var ab = { kieg: {}, lemondasOra: v('lemondasOra'), helyszini: fd.get('helyszini') === 'on' };
        L.ARLISTA_MEZOK.forEach(function (m) { ab[m[0]] = v(m[0]); });
        L.KIEGESZITOK.forEach(function (k) { ab.kieg[k.kulcs] = v('kieg-' + k.kulcs); });
        var ar = L.arlistaBeallit(S, ab);
        UI.arHiba = ar.hibak; UI.arElo = ar.ok ? null : ab;
        if (ar.ok) { ment(); toast('Árlista mentve.'); }
        break;
      }
      default: return;
    }
    render();
  });

  document.addEventListener('input', function (ev) {
    var el = ev.target, ki = el.getAttribute && el.getAttribute('data-ki');
    if (ki) { var o = document.getElementById(ki); if (o) o.textContent = L.pad(+el.value) + ':00'; }
  });
  document.addEventListener('keydown', function (ev) {
    var el = ev.target;
    if ((ev.key === 'Enter' || ev.key === ' ') && el.getAttribute && el.getAttribute('role') === 'button' && el.getAttribute('data-act') && !/^(BUTTON|A)$/.test(el.tagName)) {
      ev.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  betolt();
  uiBetolt();
  (function () {
    var q = /[?&]meghivo=([A-Za-z0-9]+)/.exec(location.search);
    if (q) { UI.meghivoUrlap = true; UI.meghivoKod = q[1]; }
  })();
  temaAlkalmaz();
  render();
  /* A 15 perces fenntartás lejárta: félpercenként ellenőrzi, és ha felszabadult hely, újrarajzol. */
  setInterval(function () { if (felszabadit()) render(); }, 30000);
})();
