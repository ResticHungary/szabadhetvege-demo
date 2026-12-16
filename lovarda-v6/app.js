/* Lovarda app minta – felület. A logika a logika.js-ben (window.Lovarda). */
(function () {
  'use strict';
  var L = window.Lovarda;
  var ADAT_KULCS = 'lovarda-minta-adat-v3';
  var UI_KULCS = 'lovarda-minta-ui-v3';
  var app = document.getElementById('app');
  var MA = L.ma();
  var SZEREPEK = { admin: 'Admin (előfizető)', vezeto: 'Vezető', oktato: 'Oktató', lovasz: 'Lovász', apolo: 'Ápoló', munkalovas: 'Munkalovas', berto: 'Bértartó',
                   tanulo: 'Tanítvány', szulo: 'Szülő', gyerek: 'Gyerek', foglalo: 'Látogató (nyilvános)' };
  var SZEREP_SORREND = ['admin', 'vezeto', 'oktato', 'lovasz', 'apolo', 'munkalovas', 'berto', 'tanulo', 'szulo', 'gyerek', 'foglalo'];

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
        // v6 / A4: a tárolt állapot csak egyező adat-verzió ÉS kiadás-bélyeg mellett marad; különben a minta szó nélkül újratöltődik
        if (x && x.verzio === L.ADAT_VERZIO && x.kiadas === L.KIADAS && Array.isArray(x.lovardak) && x.lovardak.length) {
          T = x; T.lovardak.forEach(function (lv) { L.v4Kiegeszit(lv.adat); }); aktival(); return;
        }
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
             tFul: 'orak', tanuloEn: '', szuloGyerek: '', gyerekEn: '', rutinNezet: 'nap', rutinDatum: MA, rutinHatokor: 'nap', rutinSzerk: false,
             rutinHiba: [], terhelesHet: L.hetfo(MA), keresoSzoveg: '', keresoOktatas: '', keresoSzint: '', nyilvLv: '', tartasKerdes: null,
             berletHiba: [], kiadHiba: [], palyaHiba: [], szabHiba: [], ismHiba: [], tmTipus: 'tanulo', tmHiba: '', tmNyitva: false, palyaKezNyitva: false,
             apFul: 'apolas', mFul: 'lomozgatas', apoloId: 's5', munkalovasId: 's4', beallHiba: [], rosszHiba: [], rosszEredmeny: null, tagHiba: '', tagSzerk: '',
             takUjSor: {}, takHiba: {}, bkHiba: {}, vjFid: '', mozgHiba: [],
             szuloEn: '', szFul: 'orak', loRejt: false, gyHiba: '', gvHiba: '', kkHiba: '', atHiba: '',
             // v6 / B blokk
             loSzuro: '', berAllapot: 'aktiv', berNev: '', berKiadTol: '', berKiadIg: '', berLejTol: '', berLejIg: '', berErvenyes: '', tanOktSzuro: '', tanSzintSzuro: '', tanReszlet: false, szReszlet: false, gyReszlet: false, fmHiba: {}, lovjHiba: '', csopHiba: '', dijHiba: '', loNaploHiba: null, loNaploId: '', kezUrlap: null };
  var UI_MENTETT = ['szerep', 'vFul', 'oFul', 'lFul', 'bFul', 'aFul', 'apFul', 'mFul', 'apoloId', 'munkalovasId', 'oktatoId', 'lovaszId', 'berto', 'statIdo', 'tipus', 'menuZart', 'szemely', 'palyaNezet',
                    'tFul', 'tanuloEn', 'szuloGyerek', 'gyerekEn', 'rutinNezet', 'szuloEn', 'szFul', 'loRejt', 'loSzuro', 'berAllapot', 'berNev', 'berKiadTol', 'berKiadIg', 'berLejTol', 'berLejIg', 'berErvenyes', 'tanOktSzuro', 'tanSzintSzuro', 'tanReszlet', 'szReszlet', 'gyReszlet'];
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
  function lo(id) { return L.keres(S.lovak, id) || { nev: '(törölt ló)', szin: '#888', id: id }; }
  function szemely(id) { return L.keres(S.szemelyzet, id) || { nev: '(ismeretlen)', szerep: '' }; }
  function tanulo(id) { return L.keres(S.tanulok, id); }
  function palya(id) { return L.keres(S.palyak, id) || { nev: 'Terep (pályán kívül)', kapacitas: 0 }; }
  function oktatok() { return S.szemelyzet.filter(function (s) { return s.szerep === 'oktato' && !s.torolve; }); }
  function bertartok() {
    var n = [];
    S.lovak.forEach(function (l) { if (l.tulajdon === 'berto' && l.gazdaNev && n.indexOf(l.gazdaNev) < 0) n.push(l.gazdaNev); });
    (S.bertartok || []).forEach(function (x) { if (n.indexOf(x) < 0) n.push(x); });
    return n;
  }
  function latjaTanulot() { return UI.szerep === 'vezeto' || UI.szerep === 'oktato'; }
  /* Fotó csak saját (canvasszal kicsinyített) data:image URL lehet. */
  function biztosFoto(x) { return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(x || '')) ? x : ''; }
  function avatar(l, nagy) {
    if (biztosFoto(l.foto)) return '<img class="monogram' + (nagy ? ' nagy' : '') + '" src="' + esc(biztosFoto(l.foto)) + '" alt="' + esc(l.nev) + ' fotója">';
    var m = String(l.nev || '?').slice(0, 2).toUpperCase();
    return '<span class="monogram' + (nagy ? ' nagy' : '') + '" aria-hidden="true">' + esc(m) + '</span>';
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
  function csempe(szam, felirat, sig) {
    return '<div class="csempe"' + (sig ? ' style="--sig:var(--' + sig + ')"' : '') + '><span class="szam">' + esc(szam) + '</span><span class="felirat">' + esc(felirat) + '</span></div>';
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
    var sz = L.szemelyAktivSzerepei(T, p.id, T.aktiv); // v5: a tiltott tag nem léphet be
    return SZEREP_SORREND.filter(function (x) { return sz.indexOf(x) >= 0; });
  }
  /* Ki vagyok ebben a lovardában: 'vezeto' · 'oktato:<id>' · 'lovasz:<id>' · 'berto:<név>' (a vendég: null). */
  function en() {
    if (UI.szerep === 'vezeto' || UI.szerep === 'admin') return 'vezeto';
    if (UI.szerep === 'oktato') return UI.oktatoId ? 'oktato:' + UI.oktatoId : null;
    if (UI.szerep === 'lovasz') return UI.lovaszId ? 'lovasz:' + UI.lovaszId : null;
    if (UI.szerep === 'berto') return UI.berto ? 'berto:' + UI.berto : null;
    if (UI.szerep === 'apolo') return UI.apoloId ? 'apolo:' + UI.apoloId : null;
    if (UI.szerep === 'munkalovas') return UI.munkalovasId ? 'munkalovas:' + UI.munkalovasId : null;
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
      var lv = L.szemelyAktivLovardai(T, p.id);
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
        if (UI.szerep === 'apolo') UI.apoloId = tg.ref;
        if (UI.szerep === 'munkalovas') UI.munkalovasId = tg.ref;
        if (UI.szerep === 'tanulo') { UI.tanuloEn = tg.ref; var tn = tanulo(tg.ref); if (tn && !UI.keresTel) UI.keresTel = tn.telefon; }
        if (UI.szerep === 'szulo') { UI.szuloEn = L.szuloGondviseloId(S, tg.ref); if (L.keres(S.tanulok, tg.ref) && !L.keres(szuloGyerekei(), UI.szuloGyerek)) UI.szuloGyerek = tg.ref; }
        if (UI.szerep === 'gyerek') UI.gyerekEn = tg.ref;
      }
    }
    var ft = felnottTanulok(), kt = kiskoruTanulok();
    if (!L.keres(ft, UI.tanuloEn)) UI.tanuloEn = (ft[0] || {}).id || '';
    // v6 / A1: a szülő = gondviselő (egy szülő alatt több gyerek); a régi mentett gyerek-választásból is visszatalál
    if (!L.keres(szulok(), UI.szuloEn)) {
      var gyT = L.keres(kt, UI.szuloGyerek);
      UI.szuloEn = gyT && gyT.gondviseloId ? gyT.gondviseloId : ((szulok()[0] || {}).id || '');
    }
    var sgy = szuloGyerekei();
    if (!L.keres(sgy, UI.szuloGyerek)) UI.szuloGyerek = (sgy[0] || {}).id || '';
    if (!L.keres(kt, UI.gyerekEn)) UI.gyerekEn = (kt[0] || {}).id || '';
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
    UI.tartasKerdes = null; UI.rutinSzerk = false; UI.rutinHiba = []; UI.berletHiba = []; UI.kiadHiba = []; UI.palyaHiba = []; UI.szabHiba = []; UI.ismHiba = [];
    UI.tmHiba = ''; UI.nyilvLv = ''; UI.rutinDatum = MA; UI.loNaploHiba = null; UI.kezUrlap = null;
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
      opciok(lista, ertek) + '</select></div></div>';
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
          '<div class="sor ora-allapot">' + fizetesCimke(f) + ' ' + rendezesCimke(f) + '</div>' + (opts.naptar ? oraExtrak(f) : '') +
          (L.etetesUtkozes(S, f.loId, f.datum, f.kezdes, L.idotartam(f)) ? '<div class="kicsi figy-szoveg">⚠ ' + esc(L.etetesFigyelmeztetes(S, f.loId, f.datum, f.kezdes, L.idotartam(f))) + '</div>' : '') + '</span>' +
          (opts.lemond && L.lemondhatoE(f, most()) ? oraLemondGombok(f) : '') + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="kicsi halvany">Iskola lovak: ' + fs.map(function (f) { return esc(lo(f.loId).nev); }).join(', ') + '</div>';
    }
    return h + '</li>';
  }

  /* v6 / B2: az oktató nem közvetlenül mond le: átadásra teszi (minden szabad oktató értesül, az első elfogadó kapja; a tanítvány
     csak az átvételkor értesül). A vezető lemondhat, vagy közvetlenül áttehet másik oktatóhoz (a csak-saját-oktató szabály itt nem él). */
  function oraLemondGombok(f) {
    if (UI.szerep === 'oktato') {
      if (f.oktatoId !== UI.oktatoId) return '';
      var na = L.nyitottAtadas(S, f.id);
      return na ? '<span class="cimke cimke-figy atadas-var">átadásra vár (határidő: ' + esc(na.hatarido) + ')</span>'
        : '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="atadaskezd" data-id="' + esc(f.id) + '">Nem tudom megtartani</button>';
    }
    var masok = oktatok().filter(function (o) { return o.id !== f.oktatoId && !o.tiltva; });
    return '<span class="sor ora-lemond"><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button>' +
      (UI.szerep === 'vezeto' && masok.length ? '<select data-chg="oraattesz" data-id="' + esc(f.id) + '" aria-label="Áttevés másik oktatóhoz" class="attesz"><option value="">Áttesz másik oktatóhoz…</option>' +
        opciok(masok.map(function (o) { return { v: o.id, t: o.nev }; })) + '</select>' : '') + '</span>';
  }
  /* Az oktató „Óráim” fülén: átvehető órák (első elfogadó kapja) és a saját, átadásra váró órái. */
  function atadasPanel() {
    var m = most(), sajat = [], atveheto = [];
    (S.atadasok || []).forEach(function (a) {
      if (a.allapot !== 'nyitott') return;
      var f = L.keres(S.foglalasok, a.foglalasId);
      if (!f) return;
      if (a.eredetiOktatoId === UI.oktatoId) sajat.push([a, f]);
      else if (!L.oktatoFoglaltOka(S, UI.oktatoId, f)) atveheto.push([a, f]);
    });
    void m;
    if (!sajat.length && !atveheto.length) return '';
    return '<section class="kartya kiemelt-keret" id="atadasok"><h2>🔁 Óra-átadás</h2>' +
      (atveheto.length ? '<h3>Átvehető órák (az első elfogadó kapja)</h3><ul class="lista">' + atveheto.map(function (x) {
        return '<li class="sor-szet" data-atadas="' + esc(x[0].id) + '"><span>' + esc(oraSor(x[1])) + ' · <strong>' + esc(x[1].nev) + '</strong><br><span class="kicsi halvany">' + esc(szemely(x[0].eredetiOktatoId).nev) + ' adja át' + (x[0].ok ? ': ' + esc(x[0].ok) : '') + ' · határidő: ' + esc(x[0].hatarido) + (x[0].rovidAblak ? ' (rövid átvételi ablak)' : '') + '</span></span>' +
          '<button type="button" class="gomb nagy-gomb" data-act="atadaselfogad" data-id="' + esc(x[0].id) + '">Átveszem</button></li>';
      }).join('') + '</ul>' : '') +
      (sajat.length ? '<h3>Átadásra vár</h3><ul class="lista">' + sajat.map(function (x) {
        return '<li data-atadas="' + esc(x[0].id) + '">' + esc(oraSor(x[1])) + ' · ' + esc(x[1].nev) + '<br><span class="kicsi halvany">Ha ' + esc(x[0].hatarido) + '-ig senki nem veszi át, a rendszer lemondja, és a tanítvány új időpontot kap.</span></li>';
      }).join('') + '</ul>' : '') + '</section>';
  }

  /* =================== VEZETŐ =================== */
  function vezeto() {
    var db = L.nyugtazatlanJelzesek(S, 'vezeto').length;
    var rdb = S.foglalasok.filter(function (f) { return L.oraRendezes(S, f, most()).rendezetlen; }).length;
    var szdb = (S.szabadsagok || []).filter(function (x) { return x.allapot === 'fuggo'; }).length;
    var h = menuFulek('vezeto', UI.vFul, 'vful', { rendezes: rdb, feladatok: szdb, jelzesek: db }) + kezUrlapPanel();
    switch (UI.vFul) {
      case 'tagok': return h + tagokNezet();
      case 'beallitasok': return h + beallitasokNezet();
      case 'lovak': return h + (UI.loId ? loAdatlap(UI.loId) : lovakLista());
      case 'istallo': return h + istalloNezet();
      case 'palyak': return h + palyakNezet();
      case 'naptar': return h + naptarNezet(null);
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'stat': return h + statNezet();
      case 'jelzesek': return h + jelzesLista();
      case 'feladatok': return h + feladatokVezeto();
      case 'piheno': return h + terhelesNezet();
      case 'rendezes': return h + rendezesNezet();
      case 'berletek': return h + berletekNezet();
      case 'nyilvanos': return h + ismertetoUrlap();
      default: UI.vFul = 'attekintes'; return h + attekintes();
    }
  }

  /* 3. ütem / B2: az áttekintő kártyái a vázlat v2 szerint, a logika egy összegzéséből (napOsszegzo) */
  var NAP_ROVID = ['Va', 'Hé', 'Ke', 'Sze', 'Cs', 'Pé', 'Szo'];
  function sigStilus(kod) { return ' style="--sig:var(--' + ({ zold: 'zold', sarga: 'sarga', narancs: 'sarga', piros: 'piros' }[kod] || 'kiem') + ')"'; }
  function maKartya(mai) {
    return '<section class="kartya a-ma" id="att-ma"><div class="kartyafej"><h2>Ma</h2><button type="button" class="link" data-act="vful" data-ful="naptar">Naptár</button></div>' + (mai.orak.length ? mai.orak.map(function (o) {
      return '<div class="ma-ora"' + sigStilus(o.kod) + '><b class="ido">' + esc(o.kezdes) + '</b><div class="info"><div class="nev">' + esc(tipusNev(o.tipus)) + (o.tipus === 'terep' ? '' : ' óra') + ' <span class="hely"><i></i>' + o.lovas + '/' + o.kapacitas + ' hely</span></div>' +
        '<div class="halvany">' + esc(o.tipus === 'terep' ? 'Pályán kívül' : palya(o.palyaId).nev) + ' · ' + esc(szemely(o.oktatoId).nev) + '</div></div></div>';
    }).join('') : '<p class="ures">Ma nincs óra.</p>') + '</section>';
  }
  function napcsikKartya(napok) {
    var db = 0, szabad = 0;
    return '<section class="kartya a-nap" id="att-nap"><div class="kartyafej"><h2>A következő 7 nap</h2></div><div class="napcsik">' + napok.map(function (n) {
      db += n.oraDb; szabad += n.szabad;
      return '<button type="button" data-act="naptarnap" data-d="' + n.datum + '"' + (n.datum === MA ? ' class="ma"' : '') + sigStilus(n.kod) + ' aria-label="' + esc(L.datumSzoveg(n.datum, true)) + ': ' + n.oraDb + ' óra, ' + n.szabad + ' szabad hely">' +
        '<span class="nn">' + NAP_ROVID[new Date(n.datum + 'T12:00').getDay()] + '</span><span class="nd">' + (+n.datum.slice(8)) + '</span><span class="nh">' + n.oraDb + ' óra</span><span class="sav"><i style="width:' + Math.round(n.arany * 100) + '%"></i></span></button>';
    }).join('') + '</div><p class="osszeg halvany">Összesen <strong>' + db + ' óra</strong>, szabad hely <strong>' + szabad + '</strong>. Koppints egy napra a részletekért.</p></section>';
  }
  function dontesKartya(lista) {
    return '<section class="kartya a-dont" id="att-dont"><div class="kartyafej"><h2>Döntésre váró</h2>' + (lista.length ? '<button type="button" class="link" data-act="vful" data-ful="feladatok">Mind (' + lista.length + ')</button>' : '') + '</div>' +
      (lista.length ? lista.slice(0, 5).map(function (x) {
        return '<div class="dont" data-szabadsag="' + esc(x.id) + '"><div class="szoveg"><strong>' + esc(szemely(L.szabadsagSzemely(x)).nev) + ', szabadság</strong><br><span class="halvany">' + esc(L.datumSzoveg(x.datum, true)) + (x.ig ? ' – ' + esc(L.datumSzoveg(x.ig, true)) : '') + (x.megjegyzes ? ' · ' + esc(x.megjegyzes) : '') + '</span>' + szabadsagOraSzam(x, true) + '</div>' +
          '<div class="gombok"><button type="button" class="gomb" data-act="szabaddont" data-id="' + esc(x.id) + '" data-d="elfogadva">Elfogadom</button><button type="button" class="gomb gomb-masod" data-act="szabaddont" data-id="' + esc(x.id) + '" data-d="elutasitva">Elutasítom</button></div></div>';
      }).join('') : '<p class="ures">Nincs döntésre váró kérés.</p>') + '</section>';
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
    var napok = L.napokOsszegzo(S, MA, 7), mai = napok[0], dont = (S.szabadsagok || []).filter(function (x) { return x.allapot === 'fuggo'; });
    var h = '<h1>Áttekintés</h1><p class="halvany att-alcim">' + esc(L.datumSzoveg(MA, true)) + ' · ennyi történik ma és a héten</p>' + veszAttekintes() +
      '<div class="csempek csempek-ot">' + csempe(mai.oraDb, 'mai óra') + csempe(dont.length, 'döntésre vár', 'sarga') + csempe(mai.lovasDb, 'foglalt lovas', 'zold') +
      csempe(mai.szabad, 'szabad hely ma', 'zold') + csempe(nyitott.length, 'nyitott jelzés', 'piros') + '</div>' +
      '<div class="racs-attekintes">' + maKartya(mai) + napcsikKartya(napok) + dontesKartya(dont) +
      '<div class="a-ev">' + (uzenetPanel('vezeto') || '<section class="kartya uzenetek"><h2>🔔 Értesítések</h2><p class="ures">Nincs értesítés.</p></section>') + '</div></div>' +
      '<h2 class="szakasz">Részletek</h2><div class="csempek">' +
      csempe(fl.filter(function (x) { return x.kesz; }).length + ' / ' + fl.length, 'lovász-feladat kész ma') +
      csempe(surg, 'sürgős jelzés, nem nyugtázott') +
      csempe(S.lovak.length, 'ló (' + S.lovak.filter(function (l) { return l.tulajdon === 'iskola'; }).length + ' iskola ló)') +
      csempe(et.kesz + ' / ' + et.osszes, 'mai etetés kész') +
      csempe(naplo.length, 'pálya-bejegyzés ma') +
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
    h += '</ul><h3 style="margin-top:12px">Mai órák lovasokkal</h3>' +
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

  /* v6 / B3: alap szűrők (saját / iskola / bértartott) + a lovarda saját csoportjai (pl. csikók) további szűrőként. */
  function loCimke(l) { return (l.tulajdon === 'berto' ? 'Bértartott: ' + esc(l.gazdaNev) : esc(L.LO_KATEGORIAK[L.loKategoria(l)])) + besorolasSzoveg(l); }
  /* 3. ütem / D, E: „ · póni, kezdőknek való · lovas legfeljebb 70 kg” (ami nincs megadva, az kimarad) */
  function besorolasSzoveg(l) {
    var b = L.loBesorolas(l), su = L.sulyhatarSzoveg(l);
    return (b.length ? ' · <span class="lo-besorolas">' + esc(b.join(', ')) + '</span>' : '') + (su ? ' · <span class="lo-sulyhatar">' + esc(su) + '</span>' : '');
  }
  /* A ló-szűrő: fő chipek, és CSAK az „Iskola ló” szűrőnél egy második sor az alcsoportokkal (UI.loSzuro: 'iskola' vagy 'iskola:<alcsoport>'). */
  function loSzuroSav() {
    var szurok = [{ v: '', t: 'Mind (' + S.lovak.length + ')' }].concat(Object.keys(L.LO_KATEGORIAK).map(function (k) { return { v: k, t: L.LO_KATEGORIAK[k] + ' (' + L.lovakSzurve(S, k).length + ')' }; }),
      (S.loCsoportok || []).map(function (c) { return { v: 'csoport:' + c.id, t: c.nev + ' (' + L.lovakSzurve(S, 'csoport:' + c.id).length + ')' }; }));
    var alcs = Object.keys(L.ISKOLA_ALCSOPORTOK).map(function (k) { return { v: 'iskola:' + k, t: L.ISKOLA_ALCSOPORTOK[k] + ' (' + L.lovakSzurve(S, 'iskola:' + k).length + ')' }; });
    if (!szurok.concat(alcs).some(function (x) { return x.v === UI.loSzuro; })) UI.loSzuro = '';
    var fo = UI.loSzuro.split(':')[0] === 'iskola' ? 'iskola' : UI.loSzuro;
    return chipek('loszuro', szurok, fo, 'Lovak szűrése') + (fo === 'iskola' ? '<div class="lo-alcsoport"><p class="kicsi halvany">Iskola ló, ezen belül:</p>' + chipek('loalcsoport', alcs, UI.loSzuro, 'Iskola ló alcsoportjai') + '</div>' : '');
  }
  function loCsoportPanel() {
    return '<details class="kartya szerkeszto" id="locsoportok"' + (UI.csopNyitva ? ' open' : '') + '><summary><strong>Csoportok kezelése</strong> <span class="halvany kicsi">(pl. csikók, 3 évesek)</span></summary>' +
      (UI.csopHiba ? hibaDoboz([UI.csopHiba]) : '') + '<ul class="lista">' + (S.loCsoportok || []).map(function (c) {
        var db = S.lovak.filter(function (l) { return (l.csoportIdk || []).indexOf(c.id) >= 0; }).length;
        return '<li><form data-form="locsoport" data-id="' + esc(c.id) + '" class="sor"><input name="nev" value="' + esc(c.nev) + '" maxlength="30" aria-label="Csoport neve" style="flex:2;min-width:140px">' +
          '<span class="halvany kicsi">' + db + ' ló</span><button class="gomb gomb-masod gomb-kicsi" type="submit">Átnevezés</button>' +
          '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="locsoporttorol" data-id="' + esc(c.id) + '">Törlés</button></form></li>';
      }).join('') + '</ul><form data-form="locsoport" class="sor" style="margin-top:8px"><input name="nev" id="lcs-uj" maxlength="30" required placeholder="Új csoport, pl. Csikók" style="flex:2;min-width:160px">' +
      '<button class="gomb" type="submit">+ Csoport</button></form><p class="halvany kicsi">A lovat a csoportba a ló adatlapján teszed (több csoport is lehet).</p></details>';
  }
  /* A fotó helye, amíg a lóhoz nincs feltöltött kép (a vázlat sziluettje). */
  var LO_SZILUETT = '<svg viewBox="0 0 140 110" aria-hidden="true"><path fill="currentColor" d="M16 110 C20 84 28 58 40 38 L38 12 L50 24 C58 24 66 28 74 34 C88 44 102 60 114 76 C121 83 124 90 119 96 C113 101 105 97 100 92 C94 88 90 82 86 78 C80 86 76 98 80 110 Z"></path><circle class="szem" cx="62" cy="40" r="3"></circle></svg>';
  /* A ló következő órája; ha nincs, a legközelebbi, még nem lejárt esedékessége (oltás, patkolás, kontroll). */
  function loKovetkezoSzoveg(l, esedekes) {
    var f = L.loKovetkezoOra(S, l.id, most());
    if (f) return (f.datum === MA ? 'ma' : L.datumSzoveg(f.datum)) + ' ' + f.kezdes + ', ' + tipusNev(f.tipus) + (f.tipus === 'terep' ? '' : ' óra');
    var e = esedekes.filter(function (x) { return x.kovetkezo >= MA; }).sort(function (a, b) { return a.kovetkezo < b.kovetkezo ? -1 : 1; })[0];
    return e ? e.tipus + ': ' + L.datumSzoveg(e.kovetkezo) : 'nincs foglalt óra';
  }
  function lovakLista() {
    var lejaro = L.lejaroTetelek(S, MA);
    var szuroSav = loSzuroSav();
    var lista = L.lovakSzurve(S, UI.loSzuro);
    var h = '<div class="lovak-fej"><h1>Lovak (' + S.lovak.length + ')</h1>' + (UI.szerep === 'vezeto' ? '<button type="button" class="gomb" data-act="ujlogomb">+ Új ló</button>' : '') + '</div>' + szuroSav + '<div class="lovak-racs">';
    if (!lista.length) h += '<p class="ures">Ebben a szűrőben nincs ló.</p>';
    lista.forEach(function (l) {
      var sajat = lejaro.filter(function (x) { return x.loId === l.id; });
      var lejart = sajat.filter(function (x) { return x.esedekesseg.szint === 'lejart'; }).length;
      var nyitott = S.jelzesek.filter(function (j) { return j.loId === l.id && j.allapot === 'nyitott'; }).length;
      var szint = L.loKategoria(l) === 'iskola' ? L.LO_SZINTEK[l.lovasSzint] : '';
      h += '<button type="button" class="lo-kartya lo-nagy" data-act="lonyit" data-id="' + esc(l.id) + '"><span class="fotohely">' + (biztosFoto(l.foto) ? '<img src="' + esc(biztosFoto(l.foto)) + '" alt="' + esc(l.nev) + ' fotója">' : LO_SZILUETT) +
        (szint ? '<span class="szint">' + esc(szint) + '</span>' : '') + '</span>' +
        '<span class="lo-nev">' + esc(l.nev) + '</span><span class="lo-adat halvany">' + esc(l.fajta) + ' · ' + esc(l.kor) + ' éves' + esc(loNemSzoveg(l)) + ' · box ' + esc(l.box || '–') + '</span>' +
        '<span class="lo-adat halvany">' + loCimke(l) + erkezesRovid(l) + ((l.csoportIdk || []).length ? ' · ' + esc(l.csoportIdk.map(function (id) { return (L.keres(S.loCsoportok, id) || {}).nev; }).filter(Boolean).join(', ')) : '') + '</span>';
      var cim = (lejart ? '<span class="cimke cimke-veszely">' + lejart + ' lejárt</span>' : '') +
        (sajat.length - lejart ? '<span class="cimke cimke-figy">' + (sajat.length - lejart) + ' hamarosan</span>' : '') +
        (nyitott ? '<span class="cimke cimke-jelzes">' + nyitott + ' jelzés</span>' : '') +
        (l.gyogyszer && l.gyogyszer.kell ? '<span class="cimke cimke-veszely">gyógyszer</span>' : '') +
        (l.vitamin && l.vitamin.kell ? '<span class="cimke cimke-info">vitamin</span>' : '') +
        ((l.pihenonapok || []).indexOf(MA) >= 0 ? '<span class="cimke cimke-figy">ma pihen</span>' : '');
      h += (cim ? '<span class="cimkek">' + cim + '</span>' : '') + '<span class="kov"><span class="cimke-sor">Következő</span> <strong>' + esc(loKovetkezoSzoveg(l, sajat)) + '</strong></span></button>';
    });
    h += '</div>' + (UI.szerep === 'vezeto' ? loCsoportPanel() : '');
    h += '<section class="kartya" id="ujlo-urlap"><h2>Új ló felvétele</h2><form data-form="ujlo" class="naplo-urlap"><div class="mezok">' +
      '<div><label for="ul-nev">Név</label><input id="ul-nev" name="nev" required maxlength="40" value="' + esc(hibaErtek('ujlo', '', 'nev', '')) + '"></div>' +
      '<div><label for="ul-fajta">Fajta</label><input id="ul-fajta" name="fajta" maxlength="40" value="' + esc(hibaErtek('ujlo', '', 'fajta', '')) + '"></div>' +
      '<div><label for="ul-kor">Kor (év)</label><input id="ul-kor" name="kor" type="number" min="0" max="40" value="' + esc(hibaErtek('ujlo', '', 'kor', '8')) + '"></div>' +
      '<div><label for="ul-t">Tulajdon</label><select id="ul-t" name="tulajdon">' + opciok([{ v: 'iskola', t: 'Iskola ló' }, { v: 'berto', t: 'Bértartott' }, { v: 'sajat', t: 'Saját ló (nem iskola ló)' }], hibaErtek('ujlo', '', 'tulajdon', 'iskola')) + '</select></div>' +
      '<div><label for="ul-nem">Nem</label><select id="ul-nem" name="nem">' + nemOpciok(hibaErtek('ujlo', '', 'nem', '')) + '</select></div>' +
      '<div><label for="ul-er">Érkezés napja</label><input id="ul-er" name="erkezesDatum" type="date" value="' + esc(hibaErtek('ujlo', '', 'erkezesDatum', MA)) + '"></div>' +
      '<div><label for="ul-hn">Honnan (nem kötelező)</label><input id="ul-hn" name="honnan" maxlength="80" value="' + esc(hibaErtek('ujlo', '', 'honnan', '')) + '"></div>' +
      '</div>' + loNaploHiba('ujlo', '') + '<button class="gomb nagy-gomb" type="submit">Felvétel</button></form></section>';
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
      esc(l.fajta) + ' · ' + esc(l.kor) + ' éves' + esc(loNemSzoveg(l)) + ' · box ' + esc(l.box || '–') + ' · karám: ' + esc((L.keres(S.istallo.karamok, l.karamId) || { nev: '–' }).nev) + ' · ' + esc(L.LO_KATEGORIAK[L.loKategoria(l)].toLowerCase()) + besorolasSzoveg(l) + '</span>' +
      erkezesSor(l) + '<div class="sor" style="margin-top:6px"><label class="gomb gomb-masod gomb-kicsi foto-gomb" for="foto-in">' + (l.foto ? 'Fotó cseréje' : 'Fotó feltöltése') + '</label>' +
      '<input id="foto-in" class="rejtett" type="file" accept="image/*" data-chg="foto" data-id="' + esc(l.id) + '">' +
      (l.foto ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="fototorol" data-id="' + esc(l.id) + '">Fotó törlése</button>' : '') + '</div></div></div>';
    h += '<section class="kartya"><h2>Alapadatok</h2><form data-form="loadat" class="naplo-urlap" data-id="' + esc(l.id) + '"><div class="mezok">' +
      '<div><label for="la-nev">Név</label><input id="la-nev" name="nev" value="' + esc(l.nev) + '" required maxlength="40"></div>' +
      '<div><label for="la-fajta">Fajta</label><input id="la-fajta" name="fajta" value="' + esc(l.fajta) + '" maxlength="40"></div>' +
      '<div><label for="la-kor">Kor (év)</label><input id="la-kor" name="kor" type="number" min="0" max="40" value="' + esc(l.kor) + '"></div>' +
      '<div><label for="la-nem">Nem</label><select id="la-nem" name="nem">' + nemOpciok(l.nem) + '</select></div>' +
      '<div><label for="la-er">Érkezés napja</label><input id="la-er" name="erkezesDatum" type="date" value="' + esc(l.erkezesDatum || '') + '"></div>' +
      '<div><label for="la-hn">Honnan (nem kötelező)</label><input id="la-hn" name="honnan" maxlength="80" value="' + esc(l.honnan || '') + '"></div>' +
      '<div><label for="la-t">Tulajdon</label><select id="la-t" name="tulajdon">' + opciok([{ v: 'iskola', t: 'Iskola ló' }, { v: 'berto', t: 'Bértartott ló' }, { v: 'sajat', t: 'Saját ló (nem iskola ló)' }], l.tulajdon) + '</select></div>' +
      '<div><label for="la-gn">Gazda neve</label><input id="la-gn" name="gazdaNev" value="' + esc(l.gazdaNev) + '" maxlength="60"></div>' +
      '<div><label for="la-gt">Gazda telefonszáma</label><input id="la-gt" name="gazdaTel" type="tel" value="' + esc(l.gazdaTel) + '" maxlength="30"></div>' +
      '<div><label for="la-av">Állatorvos</label><input id="la-av" name="allatorvos" value="' + esc(l.allatorvos) + '" maxlength="80"></div>' +
      '<div><label for="la-kv">Kovács</label><input id="la-kv" name="kovacs" value="' + esc(l.kovacs) + '" maxlength="80"></div>' +
      '<div><label for="la-box">Box</label><select id="la-box" name="box"><option value="">nincs boxa</option>' + opciok(boxok, l.box) + '</select></div>' +
      '<div><label for="la-k">Karám</label><select id="la-k" name="karamId"><option value="">nincs</option>' + opciok(S.istallo.karamok.map(function (k) { return { v: k.id, t: k.nev }; }), l.karamId) + '</select></div>' +
      '<div><label for="la-max">Napi max. óraszám (iskola ló)</label><input id="la-max" name="maxNapiOra" type="number" min="0" max="8" step="0.5" value="' + esc(l.maxNapiOra) + '"></div>' +
      (l.iskolalo ? '<div><label for="la-ks">Kinek való</label><select id="la-ks" name="lovasSzint">' + opciok((l.lovasSzint ? [] : [{ v: '', t: 'nincs megadva' }]).concat(Object.keys(L.LO_SZINTEK).map(function (k) { return { v: k, t: L.LO_SZINTEK[k] }; })), l.lovasSzint || '') + '</select></div>' +
        '<div><label for="la-sh">A lovas legfeljebb (kg)</label><input id="la-sh" name="maxLovasSulyKg" type="number" inputmode="numeric" min="' + L.SULYHATAR_MIN + '" max="' + L.SULYHATAR_MAX + '" step="1" placeholder="nincs határ" value="' + esc(l.maxLovasSulyKg || '') + '"></div>' : '') +
      '<div class="mezo-teljes kezeles"><label class="pipa"><input type="checkbox" name="poni"' + (L.loPoni(l) ? ' checked' : '') + '> Póni</label></div>' +
      '<div class="mezo-teljes kezeles"><label class="pipa"><input type="checkbox" name="vitKell"' + (vit.kell ? ' checked' : '') + '> Vitamin / kiegészítő kell</label>' +
      '<div class="mezok" style="margin:6px 0 0"><div><label for="la-vm">Mi?</label><input id="la-vm" name="vitMi" value="' + esc(vit.mi) + '" maxlength="80"></div>' +
      '<div><label for="la-va">Adagolás</label><input id="la-va" name="vitAdag" value="' + esc(vit.adagolas) + '" maxlength="80"></div></div></div>' +
      '<div class="mezo-teljes kezeles"><label class="pipa"><input type="checkbox" name="gyKell"' + (gy.kell ? ' checked' : '') + '> Gyógyszer kell</label>' +
      '<div class="mezok" style="margin:6px 0 0"><div><label for="la-gm">Mi?</label><input id="la-gm" name="gyMi" value="' + esc(gy.mi) + '" maxlength="80"></div>' +
      '<div><label for="la-ga">Adagolás</label><input id="la-ga" name="gyAdag" value="' + esc(gy.adagolas) + '" maxlength="80"></div></div></div>' +
      '<div class="mezo-teljes"><label for="la-megj">Megjegyzés</label><textarea id="la-megj" name="megjegyzes" maxlength="300">' + esc(l.megjegyzes) + '</textarea></div>' +
      '</div>' + loNaploHiba('loadat', l.id) + '<button class="gomb" type="submit">Mentés</button></form></section>';
    if ((S.loCsoportok || []).length) {
      h += '<section class="kartya" id="lo-csoportjai"><h2>Csoportok</h2><form data-form="locsoportjai" data-id="' + esc(l.id) + '"><div class="radio-sor">' + S.loCsoportok.map(function (c) {
        return '<label><input type="checkbox" name="csoport" value="' + esc(c.id) + '"' + ((l.csoportIdk || []).indexOf(c.id) >= 0 ? ' checked' : '') + '> ' + esc(c.nev) + '</label>';
      }).join('') + '</div><button class="gomb gomb-masod gomb-kicsi" type="submit">Csoportok mentése</button></form></section>';
    }
    var lvj = L.loVisszajelzesei(S, l.id);
    h += '<section class="kartya" id="lo-visszajelzes"><h2>A munkalovas visszajelzései</h2>' + (lvj.length ? '<ul class="lista">' + lvj.slice(0, 10).map(function (x) {
      return '<li><div class="kicsi halvany">' + esc(idoSzoveg(x.ido)) + (x.kiNev ? ' · ' + esc(x.kiNev) : '') + (x.mozgatas ? ' · ' + esc(x.mozgatas) : '') + '</div><div>' + esc(x.szoveg) + '</div></li>';
    }).join('') + '</ul>' : '<p class="ures">Még nincs visszajelzés.</p>') + '</section>';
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
    h += loNaploSzekciok(l, en());
    return h;
  }

  /* ---------- 3. ütem / C: ló-nyilvántartás (érkezés, nem, ellés-, ciklus- és kezelésnapló) ----------
     A jogot a logika (L.loNaploNezet és az író függvények) érvényesíti; itt csak a megjelenítés van. Nyilvántartás, nem orvosi tanács. */
  function loNemSzoveg(l) { return l && l.nem && L.LO_NEMEK[l.nem] ? ' · ' + l.nem : ''; }
  function nemOpciok(ert) {
    return '<option value="">nincs megadva</option>' + Object.keys(L.LO_NEMEK).map(function (k) { return '<option value="' + esc(k) + '"' + (k === ert ? ' selected' : '') + '>' + esc(L.LO_NEMEK[k]) + '</option>'; }).join('');
  }
  function erkezesRovid(l) { var e = L.erkezesOta(l, MA); return e ? ' · ' + esc(e.szoveg) : ''; }
  function erkezesSor(l) {
    var e = L.erkezesOta(l, MA);
    if (!e) return '';
    return '<br><span class="kicsi lo-erkezes">' + esc(e.szoveg) + (e.eltelt ? ' (' + esc(e.eltelt) + ')' : '') + (e.honnan ? ' · honnan: ' + esc(e.honnan) : '') + '</span>';
  }
  /* Hibás mentés után az űrlap megtartja, amit beírtál (a nézet újrarajzolódik, de a mezők nem ürülnek ki). */
  function hibaErtek(gy, loId, mezo, alap) {
    var x = UI.loNaploHiba;
    return x && x.gy === gy && x.loId === loId && x.ertek && x.ertek[mezo] != null ? x.ertek[mezo] : alap;
  }
  function urlapErtekek(fd) { var o = {}; fd.forEach(function (val, k) { o[k] = String(val); }); return o; }
  function loNaploHiba(gy, loId) {
    var x = UI.loNaploHiba;
    return x && x.gy === gy && x.loId === loId ? hibaDoboz([x.szoveg]) : '';
  }
  function kezelesUrlap(loId, elo, jelzesId, p) {
    elo = elo || {};
    return '<form data-form="kezeles" data-id="' + esc(loId) + '" class="naplo-urlap" style="margin-top:12px"><input type="hidden" name="jelzesId" value="' + esc(jelzesId || '') + '"><div class="mezok">' +
      '<div><label for="' + p + '-d">A kezelés napja</label><input id="' + p + '-d" name="datum" type="date" value="' + esc(hibaErtek('kezeles', loId, 'datum', elo.datum || MA)) + '"></div>' +
      '<div><label for="' + p + '-p">Panasz (mi volt)</label><input id="' + p + '-p" name="panasz" maxlength="160" value="' + esc(hibaErtek('kezeles', loId, 'panasz', elo.panasz || '')) + '"></div>' +
      '<div><label for="' + p + '-m">Mivel (szer vagy eljárás)</label><input id="' + p + '-m" name="mivel" maxlength="160" value="' + esc(hibaErtek('kezeles', loId, 'mivel', '')) + '"></div>' +
      '<div><label for="' + p + '-k">Ki végezte</label><select id="' + p + '-k" name="ki"><option value="">Válassz…</option>' +
        L.KEZELO_KIK.map(function (k) { return '<option value="' + esc(k) + '"' + (k === hibaErtek('kezeles', loId, 'ki', '') ? ' selected' : '') + '>' + esc(k.charAt(0).toUpperCase() + k.slice(1)) + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="' + p + '-c">Kontroll napja (nem kötelező)</label><input id="' + p + '-c" name="kontroll" type="date" value="' + esc(hibaErtek('kezeles', loId, 'kontroll', '')) + '"></div>' +
      '</div>' + loNaploHiba('kezeles', loId) + '<button class="gomb gomb-masod nagy-gomb" type="submit">Kezelés rögzítése</button></form>';
  }
  /* A jelzés lezárásakor felkínált űrlap, minden vezetői fülön látszik, amíg ki nem töltöd vagy el nem veted. */
  function kezUrlapPanel() {
    var k = UI.kezUrlap;
    if (!k || UI.szerep !== 'vezeto' || !lo(k.loId)) return '';
    return '<section class="kartya kez-felkinalas" id="kez-felkinalas"><div class="sor-szet"><h2>Kezelés rögzítése: ' + esc(lo(k.loId).nev) + '</h2>' +
      '<button type="button" class="gomb gomb-szellem nagy-gomb" data-act="kezurlapbe">Most nem</button></div>' +
      '<p class="halvany kicsi">A jelzést lezártad. Ha kezelés is történt, jegyezd fel (a dátum és a panasz a jelzésből előre kitöltve).</p>' +
      kezelesUrlap(k.loId, k, k.jelzesId, 'kf') + '</section>';
  }
  function naploTorolGomb(gy, id) {
    return '<button type="button" class="gomb gomb-veszely nagy-gomb" data-act="naplotorol" data-gy="' + gy + '" data-id="' + esc(id) + '" aria-label="Bejegyzés törlése">✕</button>';
  }
  function loNaploSzekciok(l, kulcs) {
    var n = L.loNaploNezet(S, kulcs, l.id, MA);
    if (!n.ok) return '';
    var ir = n.jog.ir, cir = n.jogok.ciklus.ir, berto = kulcs.split(':')[0] === 'berto', p = 'ln-' + l.id, h = '<div class="lo-naplo" data-lo-naplo="' + esc(l.id) + '">';
    h += '<section class="kartya"><h2>Érkezés és nem</h2><p style="margin:0">' + (n.erkezes ? esc(n.erkezes.szoveg) + (n.erkezes.eltelt ? ' (' + esc(n.erkezes.eltelt) + ')' : '') +
      (n.erkezes.honnan ? '<br><span class="halvany kicsi">Honnan: ' + esc(n.erkezes.honnan) + '</span>' : '') : '<span class="ures">Az érkezés napja nincs megadva.</span>') + '</p>' +
      '<p class="kicsi halvany" style="margin:6px 0 0">Nem: ' + (n.lo.nem ? esc(n.lo.nem) : 'nincs megadva') + '</p>' +
      (ir && !n.lo.nem ? '<p class="kicsi halvany" style="margin:4px 0 0">' + (kulcs === 'vezeto' ? 'A nemet az Alapadatok részben állíthatod; kancánál megjelenik az ellés- és a ciklusnapló.' : 'A nem megadását kérd a vezetőtől; kancánál megjelenik az ellés- és a ciklusnapló.') + '</p>' : '') + '</section>';
    if (n.kanca) {
      h += '<section class="kartya"><h2>Ellésnapló</h2>' + (n.ellesek.length ? '<ul class="lista">' + n.ellesek.map(function (e) {
        return '<li class="sor-szet"><span><strong>' + esc(L.datumSzoveg(e.datum)) + ' ' + esc(e.datum.slice(0, 4)) + '</strong>' + (e.csiko ? ' · ' + esc(e.csiko) : '') +
          (e.megjegyzes ? '<br><span class="kicsi">' + esc(e.megjegyzes) + '</span>' : '') + '</span>' + (ir ? naploTorolGomb('ellesNaplo', e.id) : '') + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs ellés rögzítve.</p>');
      if (ir) h += '<form data-form="elles" data-id="' + esc(l.id) + '" class="naplo-urlap" style="margin-top:12px"><h3>Új ellés</h3><div class="mezok">' +
        '<div><label for="' + p + '-ed">Az ellés napja</label><input id="' + p + '-ed" name="datum" type="date" value="' + esc(hibaErtek('elles', l.id, 'datum', MA)) + '"></div>' +
        '<div><label for="' + p + '-ec">Csikó (nem kötelező)</label><input id="' + p + '-ec" name="csiko" maxlength="60" value="' + esc(hibaErtek('elles', l.id, 'csiko', '')) + '"></div>' +
        '<div class="mezo-teljes"><label for="' + p + '-em">Megjegyzés</label><input id="' + p + '-em" name="megjegyzes" maxlength="300" value="' + esc(hibaErtek('elles', l.id, 'megjegyzes', '')) + '"></div></div>' +
        loNaploHiba('elles', l.id) + '<button class="gomb gomb-masod nagy-gomb" type="submit">Ellés rögzítése</button></form>';
      h += '</section>';
      var kc = n.kovetkezoCiklus;
      h += '<section class="kartya ciklusnaplo"><h2>Ciklusnapló</h2>' + (n.ciklusKapcsol ? '<div class="sor-szet ciklus-kapcsolo"><span>Ciklus-követés: <strong>' + (n.ciklusKovetes ? 'bekapcsolva' : 'kikapcsolva') + '</strong>' +
        (n.ciklusKovetes ? '' : '<br><span class="halvany kicsi">Nincs előrejelzés; a rögzített napló megmarad.' + (berto ? ' Bekapcsolva te is írhatod.' : '') + '</span>') + '</span>' +
        '<button type="button" class="gomb gomb-masod nagy-gomb" data-act="cikluskovetes" data-id="' + esc(l.id) + '" data-be="' + (n.ciklusKovetes ? '0' : '1') + '" aria-pressed="' + n.ciklusKovetes + '">' + (n.ciklusKovetes ? 'Kikapcsolom' : 'Bekapcsolom') + '</button></div>' : '') + (n.ciklusok.length ? '<ul class="lista">' + n.ciklusok.map(function (c) {
        return '<li class="sor-szet"><span><strong>' + esc(L.datumSzoveg(c.kezdet)) + ' ' + esc(c.kezdet.slice(0, 4)) + '</strong> kezdet' + (c.megjegyzes ? '<br><span class="kicsi">' + esc(c.megjegyzes) + '</span>' : '') + '</span>' +
          (cir && (!berto || c.ki === kulcs) ? naploTorolGomb('ciklusNaplo', c.id) : '') + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs ciklus rögzítve.</p>') +
        (kc ? '<p class="ciklus-elo" style="margin:8px 0 0"><strong>' + esc(kc.szoveg.charAt(0).toUpperCase() + kc.szoveg.slice(1)) + '</strong><br><span class="halvany kicsi">Átlagosan ' + L.CIKLUS_NAP + ' nap; a ciklus lovanként változik, az app ezzel semmit nem tilt.' +
          (kc.elmult ? ' A legutóbbi kezdet óta ennél több telt el: rögzítsd az újat, ha volt.' : '') + '</span></p>' : '');
      if (cir) h += '<form data-form="ciklus" data-id="' + esc(l.id) + '" class="naplo-urlap" style="margin-top:12px"><h3>Új ciklus</h3><div class="mezok">' +
        '<div><label for="' + p + '-cd">A ciklus kezdete</label><input id="' + p + '-cd" name="kezdet" type="date" value="' + esc(hibaErtek('ciklus', l.id, 'kezdet', MA)) + '"></div>' +
        '<div><label for="' + p + '-cm">Megjegyzés</label><input id="' + p + '-cm" name="megjegyzes" maxlength="300" value="' + esc(hibaErtek('ciklus', l.id, 'megjegyzes', '')) + '"></div></div>' +
        loNaploHiba('ciklus', l.id) + '<button class="gomb gomb-masod nagy-gomb" type="submit">Ciklus rögzítése</button></form>';
      h += '</section>';
    }
    h += '<section class="kartya"><h2>Kezelésnapló</h2><p class="halvany kicsi" style="margin-top:0">Nyilvántartás: mi volt, mivel és ki kezelte. Orvosi tanácsot az app nem ad.</p>' +
      (n.kezelesek.length ? '<ul class="lista">' + n.kezelesek.map(function (k) {
        var ked = k.kontrollMegvolt ? '<span class="cimke cimke-ok">kontroll megvolt: ' + esc(L.datumSzoveg(k.kontrollMegvolt)) + '</span>' :
          (k.kontroll ? '<span class="cimke-sor kicsi">Kontroll: ' + esc(L.datumSzoveg(k.kontroll)) + '</span> ' + esedCimke(k.esedekesseg) : '');
        return '<li class="kezeles-sor"><div class="sor-szet"><span><strong>' + esc(L.datumSzoveg(k.datum)) + ' ' + esc(k.datum.slice(0, 4)) + '</strong> · ' + esc(k.panasz) +
          '<br><span class="kicsi">' + (k.mivel ? 'Mivel: ' + esc(k.mivel) + ' · ' : '') + 'Ki: ' + esc(k.ki || '–') + '</span>' + (k.megjegyzes ? '<br><span class="kicsi">' + esc(k.megjegyzes) + '</span>' : '') + '</span>' +
          (ir ? naploTorolGomb('kezelesNaplo', k.id) : '') + '</div>' + (ked ? '<div class="sor" style="margin-top:6px">' + ked + '</div>' : '') +
          (ir && k.kontroll && !k.kontrollMegvolt ? '<form data-form="kontrollkesz" data-id="' + esc(k.id) + '" class="sor naplo-urlap" style="margin-top:6px"><input name="datum" type="date" value="' + esc(MA) + '" aria-label="A kontroll napja" style="flex:1;min-width:150px">' +
            '<button class="gomb gomb-masod nagy-gomb" type="submit">Kontroll megvolt</button></form>' + loNaploHiba('kontroll:' + k.id, '') : '') + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs kezelés rögzítve.</p>');
    if (ir) h += kezelesUrlap(l.id, null, '', p + '-k');
    h += '</section></div>';
    return h;
  }
  /* A lovász „Lovak” füle: a ló kiválasztása, majd a napló (ír). Az Alapadatokhoz és a takarmányhoz nincs hozzáférése. */
  function lovaszLovak() {
    var h = '<h1>Lovak, napló</h1><p class="halvany kicsi">Érkezés, ellés, ciklus és kezelés. Nyilvántartás, nem orvosi tanács.</p>';
    if (!S.lovak.length) return h + '<p class="ures">Még nincs ló.</p>';
    h += '<div class="lo-valaszto">' + loSzuroSav() + '</div>';
    var szurt = L.lovakSzurve(S, UI.loSzuro);
    if (!szurt.length) return h + '<p class="ures">Ebben a szűrőben nincs ló.</p>';
    if (!L.keres(szurt, UI.loNaploId)) UI.loNaploId = szurt[0].id;
    h += '<div class="lo-valaszto">' + chipek('lonaplo', szurt.map(function (x) { return { v: x.id, t: x.nev }; }), UI.loNaploId, 'Ló választása') + '</div>';
    var vl = L.keres(S.lovak, UI.loNaploId);
    return h + '<p class="kicsi lo-sor"><strong>' + esc(vl.nev) + '</strong> · ' + loCimke(vl) + '</p>' + loNaploSzekciok(vl, en());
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
        '<div><label>Elrendezés</label><select name="tipus">' + opciok([{ v: 'egyes', t: 'Egysoros boxsor' }, { v: 'dupla', t: 'Kétsoros boxsor (két oldal)' }], s.tipus) + '</select></div>' +
        '<div><label>Box ' + (s.tipus === 'dupla' ? 'összesen (két oldal)' : 'száma') + '</label><input name="boxDb" type="number" min="1" max="60" value="' + esc(L.boxOsszesDb(s)) + '"></div>' +
        '<div class="sor mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Sor mentése</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="sortorol" data-id="' + esc(s.id) + '">Sor törlése</button></div></form></section>';
    });
    h += '</div><section class="kartya"><h2>Új istállósor</h2><form data-form="ujsor" class="mezok">' +
      '<div><label for="us-n">Név</label><input id="us-n" name="nev" placeholder="pl. C sor (új épület)" maxlength="40" required></div>' +
      '<div><label for="us-k">Jel (betű)</label><input id="us-k" name="kod" maxlength="3" required></div>' +
      '<div><label for="us-t">Elrendezés</label><select id="us-t" name="tipus">' + opciok([{ v: 'egyes', t: 'Egysoros boxsor' }, { v: 'dupla', t: 'Kétsoros boxsor (két oldal)' }]) + '</select></div>' +
      '<div><label for="us-b">Box száma (kétsorosnál összesen)</label><input id="us-b" name="boxDb" type="number" min="1" max="60" value="4"></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Sor hozzáadása</button></div></form></section>';
    h += '<section class="kartya"><h2>Karámok</h2><ul class="lista">';
    ist.karamok.forEach(function (k) {
      var lakok = S.lovak.filter(function (l) { return l.karamId === k.id; });
      h += '<li><div class="sor-szet"><strong>' + esc(k.nev) + ' <span class="halvany kicsi">· ' + (k.tipus === 'egyeni' ? 'egyéni karám' : 'csoportos karám') + '</span></strong><span class="cimke ' + (lakok.length > k.kapacitas ? 'cimke-veszely' : 'cimke-ok') + '">' + lakok.length + ' / ' + esc(k.kapacitas) + ' ló</span></div>' +
        '<div class="halvany kicsi">' + (lakok.map(function (l) { return esc(l.nev); }).join(', ') || 'üres') + '</div>' +
        '<form data-form="karam" data-id="' + esc(k.id) + '" class="sor" style="margin-top:6px"><input name="nev" value="' + esc(k.nev) + '" aria-label="Karám neve" style="flex:2;min-width:140px">' +
        '<input name="kapacitas" type="number" min="1" max="50" value="' + esc(k.kapacitas) + '" aria-label="Férőhely" style="flex:1;min-width:70px">' +
        '<button class="gomb gomb-masod gomb-kicsi" type="submit">Mentés</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="karamtorol" data-id="' + esc(k.id) + '">Törlés</button></form></li>';
    });
    h += '</ul><form data-form="ujkaram" class="sor" style="margin-top:12px"><input name="nev" placeholder="Új karám neve" required maxlength="40" style="flex:2;min-width:160px">' +
      '<select name="tipus" aria-label="Karám fajtája" style="flex:1;min-width:120px">' + opciok([{ v: 'csoportos', t: 'Csoportos karám' }, { v: 'egyeni', t: 'Egyéni karám' }]) + '</select>' +
      '<input name="kapacitas" type="number" min="1" max="50" value="4" aria-label="Férőhely (egyéni karámnál 1)" style="flex:1;min-width:70px"><button class="gomb" type="submit">Karám hozzáadása</button></form></section>';
    h += '<section class="kartya" id="egyeb-elemek"><h2>Egyéb elemek</h2><p class="halvany kicsi">Pl. nyerges szoba, szénatároló, trágyatároló.</p><ul class="lista">' + (ist.egyeb || []).map(function (e) {
      return '<li><form data-form="ielematnevez" data-id="' + esc(e.id) + '" class="sor"><input name="nev" value="' + esc(e.nev) + '" maxlength="40" aria-label="Elem neve" style="flex:2;min-width:140px">' +
        '<button class="gomb gomb-masod gomb-kicsi" type="submit">Átnevezés</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="ielemtorol" data-id="' + esc(e.id) + '">Törlés</button></form></li>';
    }).join('') + '</ul><form data-form="ielemuj" class="sor" style="margin-top:8px"><input name="nev" placeholder="Új elem neve" required maxlength="40" style="flex:2;min-width:160px"><button class="gomb" type="submit">Hozzáadás</button></form></section>';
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
    var ist = S.istallo, egyeb = ist.egyeb || [];
    var s = '<div class="mini-terkep" role="group" aria-label="Az istállók és a karámok térképe"><div class="t-oszlop"><span class="t-cim">Istállók</span>';
    ist.sorok.forEach(function (r) {
      var kodok = L.boxKodok(r), lakott = kodok.filter(function (k) { return L.boxLakoja(S, k).length; }).length;
      s += '<button type="button" class="t-elem" data-act="istallohely" data-id="sor:' + esc(r.id) + '"><strong>' + esc(r.nev) + '</strong><span class="t-kicsi">' +
        kodok.length + ' box · ' + lakott + ' ló' + (r.tipus === 'dupla' ? ' · két oldal' : '') + '</span></button>';
    });
    s += '</div><div class="t-oszlop"><span class="t-cim">Karámok</span>';
    ist.karamok.forEach(function (k) {
      var db = S.lovak.filter(function (l) { return l.karamId === k.id; }).length;
      s += '<button type="button" class="t-elem t-karam" data-act="istallohely" data-id="karam:' + esc(k.id) + '"><strong>' + esc(k.nev) + '</strong><span class="t-kicsi">' + db + ' / ' + esc(k.kapacitas) + ' ló</span></button>';
    });
    s += '</div>' + (egyeb.length ? '<div class="t-egyebek">' + egyeb.map(function (e) { return '<span class="t-egyeb">' + esc(e.nev) + '</span>'; }).join('') + '</div>' : '');
    return '<section class="kartya"><p class="halvany kicsi">Koppints egy istállóra vagy karámra: megnyílik, és látod, melyik oldalon hányadik boxban ki áll, fotóval.</p>' + s + '</div></section>';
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
      var kr = L.keres(S.istallo.karamok, l.karamId);
      h += '<span class="kicsi box-karam">karám: ' + esc(kr ? kr.nev : 'nincs') + '</span>';
      if (UI.szerep === 'vezeto') h += elhelyezValaszto(l) + '<a href="#" data-act="lonyit" data-id="' + esc(l.id) + '" class="kicsi">adatlap</a>';
    });
    return h + '</div>';
  }
  /* v6 / B3: a ló boxa ÉS karámja egyszerre, két választóval, közvetlenül a térképen (vezető). */
  function elhelyezValaszto(l) {
    return '<span class="elhelyez"><select data-chg="elhbox" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' boxa"><option value="">nincs box</option>' + opciok(L.osszesBox(S), l.box) + '</select>' +
      '<select data-chg="elhkaram" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' karámja"><option value="">nincs karám</option>' +
      opciok(S.istallo.karamok.map(function (k) { return { v: k.id, t: k.nev }; }), l.karamId) + '</select></span>';
  }
  function sorTerkep(r) {
    if (!r) return '';
    var kodok = L.boxKodok(r), n = L.balOldalDb(r);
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
        return '<li class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">box: ' + esc(L.helySzoveg(S, l.box)) +
          (l.karamozas && +l.karamozas.oraNap > 0 ? ' · kért karámozás: napi ' + esc(l.karamozas.oraNap) + ' óra' : '') + '</span>' + (UI.szerep === 'vezeto' ? elhelyezValaszto(l) : '') + '</span></li>';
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
    if (UI.szerep === 'vezeto') h += rosszIdoPanel() + palyaKezeloPanel() + karbantartasPanel(lista);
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
        h += '<div class="ora-cella szint-' + t.kod + (t.zarva ? ' zarva' : '') + '" title="' + esc(t.kezdes + ': ' + (t.zarva ? zarasNev(t.zarva) + ', lezárva' : t.szoveg + ', ' + t.bent + '/' + t.kap + ' lovas')) +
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
          h += '<span class="cella szint-' + t.kod + '" title="' + esc(L.datumSzoveg(d) + ' ' + t.kezdes + ': ' + (t.zarva ? 'lezárva (' + zarasNev(t.zarva).toLowerCase() + ')' : t.szoveg + ', ' + t.bent + '/' + t.kap)) + '">' + (t.zarva ? '✕' : (t.bent || '')) + '</span>';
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
    return h + '<p class="halvany kicsi">A nap színe az egész napos átlagos telítettség (25% alatt zöld, 50% alatt sárga, 75% alatt sárga hosszabb sávval, fölötte piros); az „sz.” a teljesen szabad órák száma.</p>';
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
    var nyitva = UI.naploHiba.length || UI.naploFigy.length || UI.naploElo;
    return '<details class="kartya" id="naploform"' + (nyitva ? ' open' : '') + '><summary><strong>+ Pálya foglalása / beírása</strong> <span class="halvany kicsi">(saját edzés: futószár, sík vagy ugró)</span></summary>' +
      hibaDoboz(UI.naploHiba) + '<form data-form="naplo" style="margin-top:12px">' +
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
      (UI.szerep === 'vezeto' ? '<div><label for="n-hasz">Ki használja</label><select id="n-hasz" name="hasznalo">' + opciok([{ v: 'vezeto', t: 'A lovarda (saját edzés)' }, { v: 'kulso', t: 'Külső bérlő' }, { v: 'rendezveny', t: 'Rendezvény' }], e.szerep || 'vezeto') + '</select></div>' : '') +
      '<div><label for="n-n">Ki lovagol / ki írja be</label><input id="n-n" name="nev" value="' + esc(e.nev || nev) + '" maxlength="60" required' + (UI.szerep === 'berto' && szemelyem() ? ' readonly' : '') + '></div>' +
      '<div><label for="n-l">Ló</label><select id="n-l" name="loId">' + (UI.szerep === 'berto' ? '' : '<option value="">nincs megadva</option>') +
      opciok(lovak.map(function (l) { return { v: l.id, t: l.nev }; }), e.loId) + '</select></div>' +
      '<div><label for="n-db">Lovasok száma</label><input id="n-db" name="lovasDb" type="number" min="1" max="10" value="' + esc(e.lovasDb || 1) + '"></div>' +
      // v6 / C2: a Kiegészítők lista kikerült a foglalási űrlapokról (a Megjegyzés marad)
      (UI.szerep === 'berto' ? '<details class="mezo-teljes ismetles" id="ismetles"><summary><strong>Ismétlődő foglalás</strong> <span class="halvany kicsi">(heti minta, meddig)</span></summary>' +
        '<label class="pipa" style="margin-top:6px"><input type="checkbox" name="ismetlodo"><span>Hetente ismétlődjön</span></label><fieldset class="nap-pipak"><legend>A hét napjai</legend>' + NAP_ROVID.map(function (n, i) {
          return '<label><input type="checkbox" name="ismnap" value="' + i + '"' + (i === L.hetNapja(e.datum || (d >= MA ? d : MA)) ? ' checked' : '') + '> ' + n + '</label>';
        }).join('') + '</fieldset><label for="n-ig">Meddig</label><input id="n-ig" name="ismIg" type="date" min="' + MA + '" value="' + L.napHozzaad(MA, 28) + '">' +
        '<p class="halvany kicsi">Ha egy alkalom később ütközik (pl. pályazárás), értesítést kapsz.</p></details>' : '') +
      '<div class="mezo-teljes"><label for="n-m">Megjegyzés' + (UI.szerep === 'berto' ? ' (szabadon, nem kötelező)' : '') + '</label><input id="n-m" name="megjegyzes" maxlength="120" value="' + esc(e.megjegyzes || '') + '" placeholder="pl. akadályokat felállítom, utána visszapakolom"></div>' +
      '</div><button class="gomb" type="submit">Beírás</button>' + (UI.naploElo ? ' <button type="button" class="gomb gomb-szellem" data-act="naplomegse">Mégse</button>' : '') + '</form></details>';
  }

  /* ---------- naptár (oktató: saját; vezető: mind) ---------- */
  /* v6 / B3: a naptár szűrője minden pályahasználóra (oktató, bértartó saját edzése, tanuló, külső bérlő, rendezvény). */
  function naptarSzuroValaszto() {
    var sz = L.naptarSzereplok(S), csop = {};
    sz.forEach(function (x) { (csop[x.fajta] = csop[x.fajta] || []).push(x); });
    var ertek = UI.naptarOktato && UI.naptarOktato.indexOf(':') < 0 && UI.naptarOktato !== 'rendezveny' ? 'oktato:' + UI.naptarOktato : UI.naptarOktato;
    return '<div class="kartya" style="padding:12px"><label for="nt-o">Ki használja a pályát</label><select id="nt-o" data-chg="naptaroktato"><option value="">Mindenki</option>' +
      Object.keys(L.NAPTAR_FAJTAK).filter(function (k) { return csop[k]; }).map(function (k) {
        return '<optgroup label="' + esc(L.NAPTAR_FAJTAK[k]) + '">' + opciok(csop[k].map(function (x) { return { v: x.kulcs, t: x.nev }; }), ertek) + '</optgroup>';
      }).join('') + '</select></div>';
  }
  function naptarEgyeb(d, szuro) {
    var e = L.naptarTetelek(S, d, szuro).egyeb;
    return e.length ? '<ul class="lista kicsi naptar-egyeb">' + e.map(function (x) {
      return '<li data-fajta="' + esc(x.fajta) + '"><strong>' + esc(x.kezdes + '–' + x.veg) + '</strong> · ' + esc(x.cim) + ' <span class="halvany">· ' + esc(palya(x.palyaId).nev) + '</span></li>';
    }).join('') + '</ul>' : '';
  }
  function naptarNezet(sajatOktatoId) {
    var sz0 = sajatOktatoId ? 'oktato:' + sajatOktatoId : UI.naptarOktato;
    if (sz0 && sz0.indexOf(':') < 0 && sz0 !== 'rendezveny') sz0 = 'oktato:' + sz0; // régi mentett érték (csak oktató-azonosító)
    var szuro = sz0;
    var h = '<h1>Naptár' + (sajatOktatoId ? ' – ' + esc(szemely(sajatOktatoId).nev) : '') + '</h1>';
    if (!sajatOktatoId) h += naptarSzuroValaszto();
    if (UI.ujOra) h += oraUrlap();
    h += jelmagyarazat() + hetNav('naptarhet', UI.naptarHet) + '<div class="napok">';
    for (var i = 0; i < 7; i++) {
      var d = L.napHozzaad(UI.naptarHet, i);
      var szOrak = L.naptarTetelek(S, d, szuro).orak.map(function (f) { return f.id; });
      var csop = orakCsoportositva(napFoglalasai(d, function (f) { return szOrak.indexOf(f.id) >= 0; }));
      h += '<div class="nap' + (d === MA ? ' ma' : '') + '" id="nap-' + d + '" tabindex="-1"><div class="sor-szet"><h3>' + esc(L.datumSzoveg(d, true)) + '</h3>' +
        (d >= MA ? '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="ujora" data-d="' + d + '" aria-label="Új óra ' + esc(L.datumSzoveg(d)) + '">+ Óra</button>' : '') + '</div>' + napiCsik(d) +
        (csop.length ? '<ul class="lista">' + csop.map(function (fs) { return oraKartya(fs, { lemond: true, naptar: true }); }).join('') + '</ul>' : '<p class="ures kicsi">Nincs óra</p>') + naptarEgyeb(d, szuro) + '</div>';
    }
    h += '</div><p class="halvany kicsi" style="margin-top:12px">Ez a naptár lesz később az online időpontfoglaló alapja: a vendég az oktató szabad idősávjaiból választ majd.</p>';
    return h;
  }

  function oraAlap() {
    var u = UI.ujOra;
    return { datum: u.datum, kezdes: u.kezdes, tipus: u.tipus, oktatoId: u.oktatoId, palyaId: u.tipus === 'terep' ? null : u.palyaId };
  }
  /* 3. ütem / G: sárga pont + szöveg, a mentést nem akadályozza */
  function szintFigyDoboz(lista) {
    return (lista || []).map(function (t) { return '<div class="szint-figy" role="alert"><i class="figy-pont" aria-hidden="true"></i><span>' + esc(t) + '</span></div>'; }).join('');
  }
  function oraUrlap() {
    var u = UI.ujOra, alap = oraAlap(), t = L.ORATIPUSOK[u.tipus];
    var kulcs = enV4(), vez = kulcs === 'vezeto';
    /* v6 / A2: csak a szabad ló választható; a nem választható szürkítve, okkal (vagy egy kapcsolóval rejtve).
       Pihenőnapos, állatorvosi tiltás vagy jelzés alatt álló, illetve a plafonját elért lovat az oktató (a saját óráján)
       és a vezető okkal, naplózva felülbírálhat; másik órára foglalt lovat soha. */
    var lv = L.loValasztoLista(S, Object.assign({}, alap, { loId: '', tanuloId: u.tanuloId || '', szint: u.ujSzint }), kulcs);
    var allapotok = lv.lovak, kozos = lv.kozos, iskolaLovak = allapotok.map(function (x) { return x.lo; });
    var felul = !!u.felulir && lv.felulbiralhat;
    function valaszthato(x) { return x.valaszthato || (felul && x.felulirhato); }
    if (u.loId && !allapotok.some(function (x) { return x.lo.id === u.loId && valaszthato(x); })) u.loId = '';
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
    var loJog = L.oraLoJog(S, kulcs, { oktatoId: u.oktatoId });
    if (!loJog) {
      var jl0 = L.javasoltLo(S, Object.assign({}, alap, { loId: '', tanuloId: u.tanuloId || '', szint: u.ujSzint }), null, { beosztas: false });
      h += '<p class="mezo-teljes figy-doboz lobeosztas-info">Ebben a lovardában a lovakat a vezető osztja be. Az óra a javasolt lóval jön létre' + (jl0 ? ' (most: ' + esc(jl0.nev) + ')' : '') + ', a vezető később cserélheti.</p></div>' + (jl0 ? szintFigyDoboz(L.foglalasFigyelmeztetesek(S, { loId: jl0.id, tanuloId: u.tanuloId || '', szint: u.ujSzint })) : '');
    } else {
      var sor = kozos.length ? [] : allapotok.filter(function (x) { return valaszthato(x) || !UI.loRejt; })
        .sort(function (x, y) { return (valaszthato(x) ? 0 : 1) - (valaszthato(y) ? 0 : 1) || x.szintFigyelmeztetes.length - y.szintFigyelmeztetes.length; });
      h += '<div class="mezo-teljes lovalaszto"><label for="o-l">Iskola ló – ' + lv.valaszthatoDb + ' / ' + iskolaLovak.length + ' szabad ebben az idősávban</label>' +
        '<select id="o-l" data-chg="ujora" data-mezo="loId"><option value="">Válassz lovat…</option>' + sor.map(function (x) {
          var perc = L.loNapiPerc(S, x.lo.id, u.datum), sz = x.szin || {}, mehet = valaszthato(x);
          var t0 = terhelesJel(sz.kod) + ' ' + x.lo.nev + (mehet && x.valaszthato ? ' – ma már ' + (perc / 60) + ' / ' + L.loNapiMaxOra(x.lo, u.datum) + ' óra · heti ' + sz.hetiNap + '/' + sz.hetiMax + ' nap' : ' – ' + (x.valaszthato ? '' : (mehet ? 'csak felülbírálással: ' : 'nem választható: ') + x.ok)) +
            ' · ' + (L.LO_SZINTEK[x.lo.lovasSzint] || '').toLowerCase() + (L.etetesUtkozes(S, x.lo.id, u.datum, u.kezdes, t.perc) ? ' · ⚠ etetés után' : '') + (x.figyelmeztetes ? ' · 🟡 étvágytalanság jelezve' : '') + (x.szintFigyelmeztetes.length ? ' · 🟡 a lovas kezdő' : '');
          return '<option value="' + esc(x.lo.id) + '"' + (x.lo.id === u.loId ? ' selected' : '') + (mehet ? '' : ' disabled') + ' data-ok="' + esc(x.ok) + '">' + esc(t0) + '</option>';
        }).join('') + '</select>' +
        '<label class="pipa kicsi lo-rejt"><input type="checkbox" id="o-rejt" data-chg="lorejt"' + (UI.loRejt ? ' checked' : '') + '><span>A nem választható lovak elrejtése</span></label></div></div>';
    }
    var valasztott = u.loId ? allapotok.filter(function (x) { return x.lo.id === u.loId; })[0] : null;
    if (lv.felulbiralhat && !kozos.length && allapotok.some(function (x) { return x.felulirhato; })) {
      h += '<div class="felulbiralas"><label class="pipa"><input type="checkbox" id="o-felulir" data-chg="ujora" data-mezo="felulir"' + (u.felulir ? ' checked' : '') + '><span>Tiltott lovat választok (felülbírálás)</span></label>' +
        (u.felulir ? '<label for="o-ind" class="kicsi">A felülbírálás oka (naplózzuk)</label><input id="o-ind" data-chg="ujora" data-mezo="felulIndok" maxlength="200" value="' + esc(u.felulIndok || '') + '" placeholder="pl. az állatorvos ma délben engedte könnyű munkára">' : '') + '</div>';
    }
    if (valasztott && !valasztott.valaszthato) h += '<div class="figy-doboz" role="alert">🔴 ' + esc(valasztott.lo.nev + ': ' + valasztott.ok + '.') + ' Csak felülbírálással, okkal: a döntés a naplóba kerül.</div>';
    else if (valasztott && valasztott.szin && valasztott.szin.kod === 'narancs') h += '<div class="figy-doboz" role="alert">🟠 Figyelem: ' + esc(valasztott.lo.nev) + ' ma már csak 1 órát mehet.</div>';
    // A-utánpótlás: a „Nem evett” jelzés nem tilt, csak sárga figyelmeztetés; a döntés az oktatóé
    if (valasztott && valasztott.figyelmeztetes) h += '<div class="figy-doboz sarga-figy etvagy-figy" role="alert">🟡 ' + esc(valasztott.lo.nev + ': ' + valasztott.figyelmeztetes + '.') + '</div>';
    if (valasztott) h += szintFigyDoboz(valasztott.szintFigyelmeztetes);
    h += '<details class="kicsi terheles-osszegzo"' + (vez ? '' : ' open') + '><summary>Iskolalovak terhelése ezen a napon (szín: a vezető keretéből)</summary><ul class="lista">' + allapotok.map(function (x) {
      var sz = x.szin || { kod: 'zold', ok: '' };
      return '<li class="sor-szet"><span>' + terhelesJel(sz.kod) + ' <strong>' + esc(x.lo.nev) + '</strong> <span class="halvany">· ' + esc((L.LO_SZINTEK[x.lo.lovasSzint] || '').toLowerCase()) + '</span></span><span class="cimke szint-' + sz.kod + '">' + esc(sz.ok) + '</span></li>';
    }).join('') + '</ul></details>';
    if (u.loId && L.etetesUtkozes(S, u.loId, u.datum, u.kezdes, t.perc)) h += '<div class="figy-doboz" role="alert">⚠ ' + esc(L.etetesFigyelmeztetes(S, u.loId, u.datum, u.kezdes, t.perc)) + ' Válassz másik lovat vagy időpontot, ha komoly munka lesz.</div>';
    if (kozos.length) h += hibaDoboz(kozos);
    var rejtett = UI.loRejt && !kozos.length ? allapotok.filter(function (x) { return !valaszthato(x); }) : [];
    if (rejtett.length) {
      h += '<details class="kicsi" style="margin-bottom:12px"><summary>Elrejtett lovak (' + rejtett.length + ') és miért</summary><ul>' +
        rejtett.map(function (x) { return '<li><strong>' + esc(x.lo.nev) + '</strong>: ' + esc(x.ok || x.hibak[0] || '') + '</li>'; }).join('') + '</ul></details>';
    }
    h += '<p class="halvany kicsi">Vége: ' + esc(oraVege(u.kezdes, t.perc)) + (t.kapacitas > 1 ? ' · csoportos: ugyanerre az időpontra több tanítvány is felvehető (max. ' + t.kapacitas + ')' : '') + '</p>' +
      '<button class="gomb" type="submit">Óra rögzítése</button></form></section>';
    return h;
  }

  /* ---------- tanítványok ---------- */
  /* v6 / B3: szűrés felelős oktatóra ÉS tudásszintre (kombinálható, a névkereséssel együtt); a kártyán a bérlet állása (x/y),
     hanyadik bérlete, és mióta jár (első óra dátuma). */
  function tanulokLista() {
    if (UI.tanOktSzuro && !L.keres(oktatok(), UI.tanOktSzuro)) UI.tanOktSzuro = '';
    var lista = L.tanulokSzurve(S, { oktatoId: UI.tanOktSzuro, szint: UI.tanSzintSzuro, keres: UI.tanKeres });
    var h = '<h1>Tanítványok (' + S.tanulok.length + ')</h1>' + tanitvanyMeghivo() + '<div class="kartya mezok tanulo-szurok" style="padding:12px">' +
      '<div><label for="tk">Keresés név szerint</label><input id="tk" type="search" data-chg="tankeres" value="' + esc(UI.tanKeres) + '"></div>' +
      '<div><label for="tsz-o">Felelős oktató</label><select id="tsz-o" data-chg="tanoktszuro"><option value="">Mindegyik</option>' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.tanOktSzuro) + '</select></div>' +
      '<div><label for="tsz-s">Tudásszint</label><select id="tsz-s" data-chg="tanszintszuro"><option value="">Mindegyik</option>' + opciok(L.SZINTEK, UI.tanSzintSzuro) + '</select></div>' +
      '<p class="mezo-teljes halvany kicsi" id="tan-db">' + lista.length + ' tanítvány a szűrőben</p></div><div class="racs">';
    var mm = most();
    lista.forEach(function (t) {
      var ka = L.tanuloKartyaAdat(S, t.id, mm);
      var kartyaSor = '<span class="tan-kartya-adat">' + (ka.berlet ? 'Bérlet: <strong>' + ka.berlet.felhasznalt + '/' + ka.berlet.osszes + '</strong> alkalom · ' + ka.hanyadik + '. bérlete' + (ka.berlet.lejart ? ' (lejárt)' : '') : 'Nincs bérlete (alkalmi)') +
        (ka.elsoOra ? ' · jár ' + esc(ka.elsoOra.slice(0, 4)) + '. ' + esc(L.datumSzoveg(ka.elsoOra)) + ' óta' : '') + '</span>';
      var naplo = S.edzesnaplo.filter(function (n) { return n.tanuloId === t.id; }).sort(function (a, b) { return a.datum < b.datum ? 1 : -1; });
      h += '<button type="button" class="kartya lo-kartya" data-act="tannyit" data-id="' + esc(t.id) + '"><span class="monogram" aria-hidden="true">' +
        esc(t.nev.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2)) + '</span><span class="adat"><strong>' + esc(t.nev) + '</strong><br><span class="halvany kicsi">' +
        esc(t.szint) + ' · ' + esc(szemely(t.oktatoId).nev) + (t.kiskoru ? ' · kiskorú, szülő: ' + esc(t.szuloNev || '') : '') + '<br>' + kartyaSor + '<br>' + nyitottDijJel(t.id) + (naplo.length ? 'Utolsó edzés: ' + esc(L.datumSzoveg(naplo[0].datum)) + ' – ' + esc(naplo[0].focel) : 'Még nincs edzésnapló') + '</span></span></button>';
    });
    if (!lista.length) h += '<p class="ures">Nincs találat.</p>';
    return h + '</div>';
  }

  /* BC-utánpótlás (9.): nyitott lemondási díj = jelzés a tanítvány kártyáján (vezető, oktató); a foglalást nem tiltja. */
  function nyitottDijJel(tid) {
    var n = L.tanuloNyitottDijai(S, tid).length;
    return n ? '<span class="cimke cimke-figy nyitott-dij">nyitott lemondási díj' + (n > 1 ? ' (' + n + ')' : '') + '</span><br>' : '';
  }
  function tanuloAdatlap(id) {
    var t = tanulo(id);
    if (!t) { UI.tanuloId = null; return tanulokLista(); }
    var naplo = S.edzesnaplo.filter(function (n) { return n.tanuloId === t.id; }).sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0; });
    var jovo = S.foglalasok.filter(function (f) { return f.tanuloId === t.id && f.datum >= MA && f.allapot !== 'lemondva'; })
      .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
    var en = UI.szerep === 'oktato' ? UI.oktatoId : t.oktatoId;
    var h = '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="tanvissza">‹ Vissza a tanítványokhoz</button><h1 style="margin-top:12px">' + esc(t.nev) + '</h1>' +
      '<p class="halvany">' + esc(t.telefon) + ' · ' + esc(t.szint) + ' · felelős oktató: ' + esc(szemely(t.oktatoId).nev) + '</p>' + nyitottDijJel(t.id).replace('<br>', '');
    if (UI.szerep === 'oktato' && t.oktatoId !== UI.oktatoId) h += '<p class="cimke cimke-info" style="white-space:normal">Másik oktató tanítványa – az alábbiakból látod, hol tart és mit érdemes fejleszteni.</p>';
    h += tanuloAdatlapResz(t) + gondviseloResz(t);
    // v6 / B2: a tanítvány-jelölő (a vezető vagy a felelős oktató állítja); a választó csak akkor jelenik meg, ha a lovarda kínálja
    var ejJog = enV4() === 'vezeto' || (UI.szerep === 'oktato' && t.oktatoId === UI.oktatoId);
    h += '<section class="kartya" id="elokeszites-jelolo"><label class="pipa"><input type="checkbox" data-chg="elokjelol" data-id="' + esc(t.id) + '"' + (t.elokeszitesKerheto ? ' checked' : '') + (ejJog ? '' : ' disabled') + '>' +
      '<span>Kérheti, hogy a lovat előkészítsék neki (ápolás, nyergelés)</span></label>' +
      (L.beallitas(S, 'elokeszitesOpcio') ? '' : '<p class="halvany kicsi">Ebben a lovardában most nincs „más készíti elő” opció (Beállítások), ezért a foglalásnál nem jelenik meg.</p>') + '</section>';
    var euLat = L.egeszsegLathato(S, t.id, enV4());
    /* A-utánpótlás (GDPR): kiskorúnál a gyerek adatait (név, telefon, egészségügyi megjegyzés) a szülő és a vezető
       módosítja (a vezetőé naplózva, a lenti „A gyerek adatai” részben); az oktató csak olvassa. */
    var kisk = !!t.kiskoru, ro = kisk ? ' readonly aria-readonly="true"' : '';
    if (kisk) h += gyerekAdatVezetoResz(t);
    h += '<div class="racs-ketto"><section class="kartya"><h2>Hol tart, mik a célok</h2><form data-form="tanulo" data-id="' + esc(t.id) + '"><div class="mezok">' +
      '<div><label for="ta-n">Név</label><input id="ta-n" name="nev" value="' + esc(t.nev) + '" maxlength="60" required' + ro + '></div>' +
      '<div><label for="ta-t">Telefon</label><input id="ta-t" name="telefon" type="tel" value="' + esc(t.telefon) + '" maxlength="30"' + ro + '></div>' +
      (kisk ? '<p class="mezo-teljes halvany kicsi gyerek-adat-jog">Kiskorú: a nevét, a telefonját és az egészségügyi megjegyzést a szülő' + (enV4() === 'vezeto' ? ' és a vezető (fent, naplózva)' : ' és a vezető') + ' módosítja.</p>' : '') +
      '<div><label for="ta-s">Szint</label><select id="ta-s" name="szint">' + opciok(L.SZINTEK, t.szint) + '</select></div>' +
      '<div><label for="ta-o">Felelős oktató' + (enV4() === 'vezeto' ? '' : ' (a vezető állítja)') + '</label><select id="ta-o" name="oktatoId"' + (enV4() === 'vezeto' ? '' : ' disabled') + '>' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), t.oktatoId) + '</select></div>' +
      '<div class="mezo-teljes"><label for="ta-tu">Mit tud már</label><textarea id="ta-tu" name="tudas" maxlength="500">' + esc(t.tudas) + '</textarea></div>' +
      '<div class="mezo-teljes"><label for="ta-c">Célok</label><textarea id="ta-c" name="celok" maxlength="500">' + esc(t.celok) + '</textarea></div>' +
      '<div class="mezo-teljes"><label for="ta-f">Mit érdemes fejleszteni</label><textarea id="ta-f" name="fejlesztendo" maxlength="500">' + esc(t.fejlesztendo) + '</textarea></div>' +
      (euLat && !kisk ? '<div class="mezo-teljes"><label for="ta-eu">Egészségügyi megjegyzés (pl. ételallergia, cukorbetegség; csak a saját oktatója és a vezető látja)</label><textarea id="ta-eu" name="egeszseg" maxlength="300">' + esc(t.egeszseg || '') + '</textarea></div>' : '') +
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
      (l ? avatar(l) : '<span class="monogram" aria-hidden="true">!</span>') + '<span><strong>' + (l ? esc(l.nev) : 'Általános') + '</strong> – ' + esc(j.tipus) +
      '<br><span class="halvany kicsi">' + esc(j.kuldoNev || '') + ' · ' + esc(idoSzoveg(j.ido)) + '</span></span></span>' +
      '<span class="sor">' + surgCimke(j.surgosseg) + (j.allapot === 'lezart' ? '<span class="cimke cimke-ok">lezárva</span>' : '') + '</span></div>' +
      (j.szoveg ? '<p class="jelzes-szoveg" style="margin:6px 0 0">' + esc(j.szoveg) + '</p>' : '') +
      '<div class="kicsi halvany">Címzett: ' + (cimz || '–') + (j.surgosseg === 'sürgős' ? ' · hangjelzéssel' : '') + '</div>' +
      (nekem ? '<button type="button" class="gomb gomb-kicsi" style="margin-top:6px" data-act="jnyugta" data-id="' + esc(j.id) + '">Láttam, nyugtázom</button> ' : '') +
      (UI.szerep === 'vezeto' ? '<button type="button" class="gomb gomb-kicsi ' + (j.allapot === 'nyitott' ? 'gomb-masod' : 'gomb-masod') + '" style="margin-top:6px" data-act="jelzesvalt" data-id="' + esc(j.id) + '">' +
        (j.allapot === 'nyitott' ? 'Lezárás' : 'Újranyitás') + '</button>' : '') +
      (UI.szerep === 'vezeto' && j.allapot === 'lezart' && j.loId && lo(j.loId) && !(S.kezelesNaplo || []).some(function (k) { return k.jelzesId === j.id; })
        ? ' <button type="button" class="gomb gomb-masod nagy-gomb" style="margin-top:6px" data-act="kezurlap" data-id="' + esc(j.id) + '">Kezelés rögzítése</button>' : '') + '</li>';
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
    vezeto: 'A lovásznak megy. Ha sürgős: hangjelzéssel.',
    apolo: 'A vezetőnek megy (bértartott lónál a gazdájának is). Ha sürgős: a lovász is hangjelzést kap.',
    munkalovas: 'A vezetőnek megy (bértartott lónál a gazdájának is), pl. ha sánta a ló. Ha sürgős: a lovász is hangjelzést kap.'
  };
  function jelzesKuldes(kuldo) {
    if (!kuldo) return '<p class="ures">Előbb válaszd ki, ki vagy.</p>';
    var szerep = String(kuldo).split(':')[0];
    var lovak = szerep === 'berto' ? S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; }) : S.lovak;
    if (szerep === 'munkalovas') jelzesHiba = jelzesHiba || [];
    var bejovo = S.jelzesek.filter(function (j) { return L.jelzesNekem(j, kuldo); }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    var sajat = S.jelzesek.filter(function (j) { return j.kuldo === kuldo; }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    var h = '<section class="kartya"><h1>' + (szerep === 'berto' ? 'Jelzés a lovásznak' : 'Jelzés küldése') + '</h1><p class="halvany kicsi">' + esc(JELZES_UTVONAL[szerep] || '') +
      '</p>' + hibaDoboz(jelzesHiba) +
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
  function feladatLista(datum, pipalhato, kinek) {
    var fl = L.napiFeladatok(S, datum, kinek), kesz = fl.filter(function (x) { return x.kesz; }).length;
    var pct = fl.length ? Math.round(kesz / fl.length * 100) : 0;
    var h = '<div class="sor-szet"><span id="feladat-db">' + kesz + ' / ' + fl.length + ' feladat kész</span><span class="halvany">' + pct + '%</span></div>' +
      '<div class="halado" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div><ul class="lista feladatok">';
    fl.forEach(function (x) { h += feladatSor(x, pipalhato); });
    return h + '</ul>';
  }
  /* Egy feladat-sor (a régi egy-listás nézet és a v6 két blokkja is ezt használja). */
  function feladatSor(x, pipalhato) {
    var lovak = (x.loIdk || []).length && x.tipus !== 'etetes' && x.tipus !== 'almolas' ? '<div class="kicsi">' + x.loIdk.map(function (id) { return esc(lo(id).nev); }).join(', ') + '</div>' : '';
    var belso = '<span class="f-ido">' + esc(x.ido || '–') + '</span><span class="f-tart"><strong>' + esc(x.cim) + '</strong>' + (x.reszlet ? '<br><span class="halvany kicsi">' + esc(x.reszlet) + '</span>' : '') +
      (x.felelos ? '<br><span class="kicsi cimke cimke-info">kiosztva: ' + esc(kulcsNev(x.felelos)) + '</span>' : '') +
      lovak + (x.kesz ? '<br><span class="kicsi f-kesz">✓ kész ' + esc(x.kesz) + '</span>' : '') + '</span>';
    var torol = UI.szerep === 'vezeto' && x.kulcs.indexOf('feladat:') === 0 ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="feladattorol" data-id="' + esc(x.kulcs.slice(8)) + '" aria-label="Feladat törlése">✕</button>' : '';
    if (pipalhato && !x.csakLista) {
      var chg = x.kulcs.indexOf('rutin:') === 0 ? 'data-chg="blokkrutin" data-k="' + esc(x.kulcs.slice(6)) + '"' : 'data-chg="feladat" data-k="' + esc(x.kulcs) + '"';
      return '<li class="feladat' + (x.kesz ? ' kesz' : '') + '" data-tipus="' + esc(x.tipus) + '"><label class="pipa"><input type="checkbox" ' + chg + (x.kesz ? ' checked' : '') + '>' + belso + '</label></li>';
    }
    return '<li class="feladat' + (x.kesz ? ' kesz' : '') + '" data-tipus="' + esc(x.tipus) + '"><div class="pipa"><span class="f-jel" aria-hidden="true">' + (x.csakLista ? '↓' : x.kesz ? '✓' : '○') + '</span>' + belso + torol + '</div></li>';
  }
  /* v6 / B1: a nap feladatai két blokkban. Rutin: csoportonként EGY nagy gomb („Etetés reggel 9/9”), alatta a tételek tömören;
     egyedi: gazda-kérés, állatorvos, kovács, sebkezelés, egyéb. A gombok és a pipák kesztyűben is eltalálhatók (nagy felület). */
  function feladatBlokkNezet(datum, pipalhato, kinek) {
    var b = L.feladatBlokkok(S, datum, kinek), pct = b.osszes ? Math.round(b.kesz / b.osszes * 100) : 0;
    var h = '<div class="sor-szet"><span id="feladat-db">' + b.kesz + ' / ' + b.osszes + ' feladat kész</span><span class="halvany">' + pct + '%</span></div>' +
      '<div class="halado" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div><div class="feladatok feladat-blokkok">';
    if (b.rutin.length) {
      h += '<section class="kartya feladat-blokk" id="rutin-blokk"><h2>Rutin</h2>' + b.rutin.map(function (g) {
        var gomb = pipalhato ? '<button type="button" class="csoport-pipa' + (g.mindKesz ? ' kesz' : '') + '" data-act="rutincsoport" data-k="' + esc(g.kulcs) + '" aria-pressed="' + g.mindKesz + '">' +
          '<span class="cs-jel" aria-hidden="true">' + (g.mindKesz ? '✓' : '○') + '</span><span class="cs-cim">' + esc(g.cim) + '</span><span class="cs-db">' + g.kesz + '/' + g.osszes + '</span></button>'
          : '<div class="csoport-pipa csak-nez' + (g.mindKesz ? ' kesz' : '') + '"><span class="cs-cim">' + esc(g.cim) + '</span><span class="cs-db">' + g.kesz + '/' + g.osszes + '</span></div>';
        return '<div class="rutin-csoport" data-csoport="' + esc(g.kulcs) + '">' + gomb + '<ul class="lista feladatok tomor">' + g.tetelek.map(function (x) { return feladatSor(x, pipalhato); }).join('') + '</ul></div>';
      }).join('') + '</section>';
    }
    h += '<section class="kartya feladat-blokk" id="egyedi-blokk"><h2>Egyedi feladatok</h2>' + (b.egyedi.length ? '<ul class="lista feladatok nagy">' + b.egyedi.map(function (x) { return feladatSor(x, pipalhato); }).join('') + '</ul>' : '<p class="ures">Ma nincs egyedi feladat.</p>') + '</section>';
    return h + '</div>';
  }
  /* v6 / B1: vezetői nézet dolgozónként: ki mit csinál ma; ott szerkeszthető (átadás másnak, idő, új tétel, törlés).
     Minden módosításról az érintett dolgozó értesítést kap (a logika küldi). */
  function feladatKinekOpciok(ertek) {
    return [{ v: '', t: 'Bármelyik lovász' }].concat(['lovasz', 'apolo', 'munkalovas'].reduce(function (a, sz) {
      return a.concat(aktivSzemelyzet(sz).map(function (x) { return { v: sz + ':' + x.id, t: x.nev + ' (' + SZEREPEK[sz].toLowerCase() + ')' }; }));
    }, []));
  }
  function dolgozonkentPanel(datum) {
    var h = '<section class="kartya" id="dolgozonkent"><h2>Dolgozónként · ' + esc(L.datumSzoveg(datum, true)) + '</h2><p class="halvany kicsi">Itt szerkesztheted a mai listát: átadás másnak, időpont, új tétel, törlés. Az érintett dolgozó minden módosításról értesítést kap.</p><div class="racs-ketto">';
    L.dolgozoiFeladatok(S, datum).forEach(function (d) {
      var hib = UI.fmHiba[d.kulcs || 'barki'];
      h += '<div class="kartya dolgozo" data-dolgozo="' + esc(d.kulcs || 'barki') + '"><div class="sor-szet"><h3>' + esc(d.szemely.nev) + '</h3>' +
        (d.szabadsagon ? '<span class="cimke cimke-figy">szabadságon</span>' : '<span class="cimke cimke-semleges">' + (d.feladatok.length + d.rutin.length) + ' tétel</span>') + '</div>' +
        (hib ? hibaDoboz([hib]) : '') + szabadsagFeladatJelzes(d) + '<ul class="lista">';
      d.rutin.forEach(function (r) { h += '<li class="kicsi halvany">' + esc((r.ido || '–') + ' ' + r.cim) + ' · rutin-sor (a Napi rutin részben szerkeszthető)' + (r.kesz ? ' ✓' : '') + '</li>'; });
      d.feladatok.forEach(function (f) {
        h += '<li class="fm-sor' + (d.szabadsagon && !f.kesz ? ' szab-feladat' : '') + '" data-feladat="' + esc(f.id) + '"><div><strong>' + esc(L.FELADAT_TIPUSOK[f.tipus] || f.tipus) + '</strong>' + ((f.loIdk || []).length ? ' · ' + esc(f.loIdk.map(function (id) { return lo(id).nev; }).join(', ')) : '') +
          (f.kesz ? ' <span class="cimke cimke-ok">kész ' + esc(f.kesz) + '</span>' : '') + '</div>' +
          '<form data-form="feladatmod" data-id="' + esc(f.id) + '" data-dolgozo="' + esc(d.kulcs || 'barki') + '" class="fm-urlap">' +
          '<select name="felelos" aria-label="Kinek">' + opciok(feladatKinekOpciok(), f.felelos || '') + '</select>' +
          '<select name="ido" aria-label="Időpont"><option value="">nincs időpont</option>' + idoOpciok(f.ido) + '</select>' +
          '<input name="megjegyzes" maxlength="160" aria-label="Megjegyzés" value="' + esc(f.megjegyzes || '') + '">' +
          '<span class="sor"><button class="gomb gomb-masod gomb-kicsi nagy-gomb" type="submit">Mentés</button>' +
          '<button type="button" class="gomb gomb-veszely gomb-kicsi nagy-gomb" data-act="feladattorol" data-id="' + esc(f.id) + '" aria-label="Feladat törlése">✕</button></span></form></li>';
      });
      if (!d.feladatok.length && !d.rutin.length) h += '<li class="ures kicsi">Ma nincs tétele.</li>';
      h += '</ul>';
      if (!d.szabadsagon) {
        h += '<form data-form="feladatuj" data-felelos="' + esc(d.kulcs) + '" class="fm-urlap uj"><select name="tipus" aria-label="Új tétel">' +
          opciok(Object.keys(L.FELADAT_TIPUSOK).map(function (k) { return { v: k, t: L.FELADAT_TIPUSOK[k] }; }), d.szemely.szerep === 'apolo' ? 'elokeszites' : d.szemely.szerep === 'munkalovas' ? 'lomozgatas' : 'egyeb') + '</select>' +
          '<select name="ido" aria-label="Időpont">' + idoOpciok('10:00') + '</select>' +
          '<select name="lo" aria-label="Ló"><option value="">ló nélkül</option>' + opciok(S.lovak.map(function (l) { return { v: l.id, t: l.nev }; })) + '</select>' +
          '<input name="megjegyzes" maxlength="160" placeholder="Mit, pl. sebkezelés előírás szerint" aria-label="Megjegyzés">' +
          '<button class="gomb gomb-kicsi nagy-gomb" type="submit">+ Új tétel</button></form>';
      }
      h += '</div>';
    });
    return h + '</div></section>';
  }
  /* BC3-utánpótlás (3.): szabadságnál nincs automatikus feladat-átadás; a szabadságon lévő dolgozó még kiosztott (kész nélküli)
     feladatai kiemelve látszanak, hogy a vezető átadhassa őket. */
  function szabadsagFeladatJelzes(d) {
    var n = d.szabadsagon ? d.feladatok.filter(function (f) { return !f.kesz; }).length : 0;
    return n ? '<p class="figy-szoveg kicsi szab-feladat-jelzes">Szabadságon van, de ' + n + ' kiosztott feladata még nála van: add át másnak (Kinek).</p>' : '';
  }
  function feladatUrlap() {
    return '<section class="kartya"><h2>' + (UI.szerep === 'vezeto' ? 'Új feladat (lovász, ápoló, munkalovas)' : '+ Saját feladat') + '</h2>' + hibaDoboz(UI.feladatHiba) + '<form data-form="feladat"><div class="mezok">' +
      '<div><label for="fd-t">Feladat</label><select id="fd-t" name="tipus">' + opciok(Object.keys(L.FELADAT_TIPUSOK).map(function (k) { return { v: k, t: L.FELADAT_TIPUSOK[k] }; }), 'karamba') + '</select></div>' +
      '<div><label for="fd-d">Nap</label><input id="fd-d" name="datum" type="date" min="' + MA + '" value="' + MA + '"></div>' +
      '<div><label for="fd-i">Időpont</label><select id="fd-i" name="ido">' + idoOpciok('09:00') + '</select></div>' +
      (UI.szerep === 'vezeto' ? '<div><label for="fd-k">Kinek (csak a vezető oszt ki)</label><select id="fd-k" name="felelos">' + opciok([{ v: '', t: 'Lovász (bármelyik)' }].concat(aktivSzemelyzet('lovasz').map(function (x) { return { v: 'lovasz:' + x.id, t: x.nev + ' (lovász)' }; }),
        aktivSzemelyzet('apolo').map(function (x) { return { v: 'apolo:' + x.id, t: x.nev + ' (ápoló, időponttal)' }; }), aktivSzemelyzet('munkalovas').map(function (x) { return { v: 'munkalovas:' + x.id, t: x.nev + ' (munkalovas)' }; })), '') + '</select></div>' : '') +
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
    return '<h1>Feladatok · ' + esc(L.datumSzoveg(MA, true)) + '</h1>' + szabadsagVezeto() + dolgozonkentPanel(MA) + '<h2>A mai lista blokkonként</h2>' + feladatBlokkNezet(MA, false, '') +
      rutinPanel(true) + alomPanel(false) + feladatUrlap() + napirendUrlap();
  }
  function almolasPanel() {
    var h = '<section class="kartya" id="almolas"><h2>Almolás</h2><p class="halvany kicsi">Napi almolás lovanként: a box trágyaszedéseként számít. A teljes almolás-cserét fent, boxonként jelöld. Az alom típusa lovanként választható, új típus lent felvehető.</p><ul class="lista">';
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
    var h = '<div class="kartya kicsi admin-fej"><strong>' + esc(lovardaNev()) + '</strong> · Admin (előfizető): ő fizeti a lovarda előfizetését; a meghívottak ingyen töltik le és használják az appot, és csak a saját szerepkörük felületét látják.</div>';
    h += menuFulek('admin', UI.aFul, 'aful');
    return h + (UI.aFul === 'tagok' ? tagokNezet() : meghivoNezet());
  }
  function meghivoNezet() {
    var h = '<section class="kartya"><h1>Meghívó küldése</h1><p class="halvany kicsi">A meghívó e-mailben vagy SMS-ben megy ki; a meghívott az ingyenes appot tölti le, és a kóddal vagy a meghívó-linkkel lép be.</p>' +
      (UI.meghivoHiba && !UI.meghivoUrlap ? hibaDoboz([UI.meghivoHiba]) : '') + '<form data-form="meghivo"><div class="mezok">' +
      '<div><label for="mh-n">Név</label><input id="mh-n" name="nev" maxlength="60" required></div>' +
      '<div><label for="mh-e">E-mail</label><input id="mh-e" name="email" type="email" maxlength="80"></div>' +
      '<div><label for="mh-t">Telefon</label><input id="mh-t" name="telefon" type="tel" maxlength="30" placeholder="+36 30 000 0000"></div>' +
      '<div><label for="mh-sz">Szerepkör</label><select id="mh-sz" name="szerep">' + opciok(L.MEGHIVO_SZEREPEK.filter(function (k) { return k !== 'szulo' && k !== 'gyerek'; }).map(function (k) { return { v: k, t: L.MEGHIVO_SZEREP_NEV[k] }; })) + '</select>' +
        '<span class="halvany kicsi">Kiskorú tanítványt (szülő + gyerek fiók) a Vezető › Tanítványok fülön lehet meghívni.</span></div>' +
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
  function meghivoElfogadUrlap() {
    return '<section class="kartya kiemelt-keret" id="elfogad"><div class="sor-szet"><h2>Meghívó elfogadása</h2><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="meghivomegse">Mégse</button></div>' +
      '<p class="halvany kicsi">Írd be a meghívó kódját.</p>' +
      (UI.meghivoHiba ? hibaDoboz([UI.meghivoHiba]) : '') +
      '<form data-form="elfogad" class="sor"><div style="flex:1;min-width:160px"><label for="mk">Meghívó-kód</label><input id="mk" name="kod" value="' + esc(UI.meghivoKod) + '" maxlength="12" autocomplete="off"></div>' +
      '<button class="gomb" type="submit" style="align-self:flex-end">Elfogadom</button></form></section>';
  }
  function fiokSor() {
    var el = document.getElementById('fiok');
    if (!el) return;
    var p = szemelyem();
    var lvIds = p ? L.szemelyAktivLovardai(T, p.id) : T.lovardak.map(function (x) { return x.id; });
    el.innerHTML = '<div class="fiok-mezo"><label for="fk-sz">Nézet:</label><select id="fk-sz" data-chg="szemely"><option value="">Minden szerepkör</option>' +
      opciok(T.szemelyek.map(function (x) { return { v: x.id, t: x.nev }; }), UI.szemely) + '</select></div>' +
      '<div class="fiok-mezo"><label for="fk-lv">Lovarda</label><select id="fk-lv" data-chg="lovarda">' +
      opciok(T.lovardak.filter(function (x) { return lvIds.indexOf(x.id) >= 0; }).map(function (x) { return { v: x.id, t: x.nev }; }), T.aktiv) + '</select></div>';
  }

  /* =================== OKTATÓ =================== */
  function oktatoNezet() {
    if (!oktatok().length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában nincs oktató.</p>';
    if (!L.keres(oktatok(), UI.oktatoId)) UI.oktatoId = oktatok()[0].id;
    var h = kivalaszto('Melyik oktató vagy?', 'okt', 'oktato', oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoId);
    var db = L.nyugtazatlanJelzesek(S, en()).length;
    var odb = L.oktatoOrai(S, UI.oktatoId, most()).igazolasra.length;
    h += menuFulek('oktato', UI.oFul, 'oful', { orak: odb, jelzes: db }) + uzenetPanel(en());
    switch (UI.oFul) {
      case 'orak': return h + oktatoOrakNezet();
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'palyak': return h + palyakNezet();
      case 'piheno': return h + terhelesNezet();
      case 'szabadsag': return h + szabadsagLovasz();
      case 'jelzes': return h + jelzesKuldes(en());
      default: UI.oFul = 'naptar'; return h + naptarNezet(UI.oktatoId);
    }
  }

  /* =================== LOVÁSZ =================== */
  function lovaszNezet() {
    var lovaszok = aktivSzemelyzet('lovasz');
    if (!lovaszok.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs lovász. Az admin meghívóval veheti fel.</p>';
    var h = kivalaszto('Ki vagy?', 'lsz', 'lovasz', lovaszok.map(function (o) { return { v: o.id, t: o.nev }; }), UI.lovaszId);
    var db = L.nyugtazatlanJelzesek(S, en()).length;
    h += menuFulek('lovasz', UI.lFul, 'lful', { jelzes: db }) + uzenetPanel(en());
    if (UI.lFul === 'jelzes') return h + jelzesKuldes(en());
    if (UI.lFul === 'szabadsag') return h + szabadsagLovasz();
    if (UI.lFul === 'istallo') return h + istalloNezet();
    if (UI.lFul === 'etetes') return h + etetesNezet();
    if (UI.lFul === 'lovak') return h + lovaszLovak();
    UI.lFul = 'feladatok';
    return h + '<h1>Napi feladatok · ' + esc(L.datumSzoveg(MA, true)) + '</h1>' + feladatBlokkNezet(MA, true, en()) + rutinPanel(true) + alomPanel(true) + almolasPanel() + feladatUrlap();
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
  /* v6 / A2: állatorvosi tiltás (a ló-választó szürkítve mutatja) és a felülbírálások naplója. */
  function allatorvosPanel() {
    var ma0 = MA, lista = [];
    S.lovak.forEach(function (l) { (l.allatorvosiTiltasok || []).forEach(function (x) { if (x.ig >= ma0) lista.push({ lo: l, x: x }); }); });
    var naplo = (S.loFelulbiralasok || []).slice(-10).reverse();
    return '<section class="kartya" id="allatorvosi-tiltas"><h2>Állatorvosi tiltás</h2>' +
      (lista.length ? '<ul class="lista">' + lista.map(function (y) {
        return '<li class="sor-szet"><span><strong>' + esc(y.lo.nev) + '</strong> · ' + esc(L.datumSzoveg(y.x.tol)) + '–' + esc(L.datumSzoveg(y.x.ig)) + ' · ' + esc(y.x.ok) + '</span>' +
          '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="allatorvostorol" data-id="' + esc(y.lo.id) + '" data-x="' + esc(y.x.id) + '">Feloldás</button></li>';
      }).join('') + '</ul>' : '<p class="ures">Nincs érvényes tiltás.</p>') +
      '<form data-form="allatorvos" class="mezok" style="margin-top:12px"><div><label for="at-l">Ló</label><select id="at-l" name="loId">' + opciok(S.lovak.filter(function (l) { return l.iskolalo; }).map(function (l) { return { v: l.id, t: l.nev }; }), '') + '</select></div>' +
      '<div><label for="at-t">Ettől</label><input id="at-t" name="tol" type="date" value="' + MA + '" required></div>' +
      '<div><label for="at-i">Eddig</label><input id="at-i" name="ig" type="date" value="' + MA + '" required></div>' +
      '<div class="mezo-teljes"><label for="at-o">Ok</label><input id="at-o" name="ok" maxlength="120" placeholder="pl. sántaság, 3 nap pihenő"></div>' +
      '<div class="mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Tiltás rögzítése</button></div></form></section>' +
      '<section class="kartya" id="felulbiralasok"><h2>Ló-felülbírálások naplója</h2>' + (naplo.length ? '<ul class="lista">' + naplo.map(function (n) {
        return '<li><strong>' + esc(lo(n.loId).nev) + '</strong> · ' + esc(L.datumSzoveg(n.datum)) + ' ' + esc(n.kezdes) + ' · ' + esc(kulcsNevV4(n.ki)) +
          '<div class="kicsi">Akadály: ' + esc(n.akadalyok.join(', ')) + ' · ok: ' + esc(n.indok) + '</div></li>';
      }).join('') + '</ul>' : '<p class="ures">Még nem volt felülbírálás.</p>') + '</section>';
  }
  function pihenoNezet() {
    var d = UI.pihenoDatum;
    var h = '<section class="kartya" id="pihenonap"><h2>Pihenőnap jelölése napra</h2><p class="halvany kicsi">Pihenőnapot csak a vezető tesz be (a lovász a napi listájában, az oktató a terhelés-áttekintőben látja). Pihenőnapos lóra az oktató nem tehet órát.</p>' +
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
    h += menuFulek('berto', UI.bFul, 'bful', { jelzes: db }) + uzenetPanel(en());
    if (UI.bFul === 'palyak') return h + '<p class="halvany kicsi">Az iskolai órákból csak azt látod, hány lovas lesz bent és ki az oktató; a tanulók adatai nem látszanak.</p>' + bertoSorozatok() + palyakNezet();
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
    var h = '<section class="kartya berto-lo" data-lo="' + esc(l.id) + '"><div class="sor">' + avatar(l, true) + '<div><h2 style="margin:0">' + esc(l.nev) + '</h2><span class="halvany kicsi">' + esc(L.helySzoveg(S, l.box)) + '</span>' + erkezesSor(l) + '</div></div>' +
      bertoFotoResz(l) +
      '<h3 style="margin-top:12px">Mikor eszik</h3><ul class="lista etetes-idok">' + (etetes || '<li class="ures">Nincs takarmány megadva.</li>') + '</ul>' +
      bertoTakarmanyUrlap(l) + bertoKeresek(l) +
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
    return h + rekordSzekcio(l, 'oltasok', l.nev + ' – oltások', [], 0, false, true) + rekordSzekcio(l, 'egeszseg', l.nev + ' – féregtelenítés, állatorvos', [], 0, false, true) + loNaploSzekciok(l, en());
  }

  /* =================== IDŐPONTFOGLALÓ (előzetes, egyszerűsített) =================== */
  var foglalasHiba = [];
  function vendegNezet() {
    var tanF = foglaloTanulo();
    var h = '<h1>Lovasiskola – időpontfoglalás</h1>' + (UI.szerep === 'szulo' && tanF ? '<p class="kicsi foglalo-nev">A foglalás <strong>' + esc(tanF.nev) + '</strong> nevére szól.</p>' : '') +
      '<div class="kartya"><div class="mezok" style="margin-bottom:0">' +
      '<div><label for="v-t">Óratípus</label><select id="v-t" data-chg="vtipus">' + opciok(Object.keys(L.ORATIPUSOK).map(function (k) {
        var t = L.ORATIPUSOK[k]; return { v: k, t: t.nev + ' (' + t.perc + ' perc' + (t.kapacitas > 1 ? ', max. ' + t.kapacitas + ' fő' : '') + ')' };
      }), UI.tipus) + '</select></div>' +
      vendegOktatoValaszto() + '</div></div>';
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
    // Szilvi kérése (A-blokk visszajelzés): a lemondás az „Óráim” fülön, az óra kártyáján van; itt nincs külön lemondás-blokk
    return h + '</div>';
  }
  /* v5 / 1.2: a vezető kapcsolója szerint a tanítvány bármelyik oktatóhoz, vagy csak a sajátjához foglalhat. */
  function vendegOktatoValaszto() {
    var tanEn = foglaloTanulo(), lista = tanEn ? L.tanuloOktatoi(S, tanEn.id) : oktatok();
    var sajat = L.beallitas(S, 'tanuloOktato') === 'sajat';
    if (sajat) {
      if (!L.keres(lista, UI.oktatoSzuro)) UI.oktatoSzuro = (lista[0] || {}).id || '__nincs__';
      return '<div><label for="v-o">Oktató</label><select id="v-o" data-chg="voktato">' + opciok(lista.map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoSzuro) + '</select>' +
        '<span class="halvany kicsi">Ebben a lovardában csak a saját oktatódhoz foglalhatsz.</span></div>';
    }
    return '<div><label for="v-o">Oktató</label><select id="v-o" data-chg="voktato"><option value="">Bármelyik</option>' + opciok(lista.map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoSzuro) + '</select></div>';
  }
  /* A foglaló tanítvány: a Tanítvány nézetben kiválasztott tanítvány. */
  function foglaloTanulo() { var id = UI.szerep === 'szulo' ? UI.szuloGyerek : UI.tanuloEn; return id ? tanulo(id) || null : null; }
  function foglaloUrlap() {
    var v = UI.valasztott, t = L.ORATIPUSOK[UI.tipus];
    var tanEn = foglaloTanulo();
    if (!tanEn) return '<section class="kartya kiemelt-keret" id="foglalo"><p class="ures">Előbb válaszd ki, melyik tanítvány vagy.</p></section>';
    return '<section class="kartya kiemelt-keret" id="foglalo"><div class="sor-szet"><h2>Foglalás: ' + esc(L.datumSzoveg(v.datum, true)) + ', ' + esc(v.kezdes) + '–' + esc(oraVege(v.kezdes, t.perc)) + '</h2>' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="megse">Mégse</button></div><p class="halvany">' + esc(t.nev) + ' óra · oktató: ' + esc(szemely(v.oktatoId).nev) + ' · a lovat az oktató osztja be</p>' +
      hibaDoboz(foglalasHiba) + '<form data-form="foglal"><div class="mezok">' +
      '<div><label for="f-n">Név</label><input id="f-n" name="nev" readonly aria-readonly="true" value="' + esc(tanEn.nev) + '"></div>' +
      '<div><label for="f-t">Telefon</label><input id="f-t" name="telefon" type="tel" readonly aria-readonly="true" value="' + esc(tanEn.telefon) + '"></div>' +
      '<div><label for="f-sz">Szint</label><select id="f-sz" name="szint">' + opciok(L.SZINTEK, tanEn.szint) + '</select></div>' +
      '<p class="mezo-teljes kicsi halvany">A foglalás a kiválasztott tanítvány nevére szól; a nevet és a telefonszámot a vezető módosíthatja.</p>' +
      // v6 / C2: a Kiegészítők lista kikerült a foglalási űrlapról; a Megjegyzés marad
      (L.elokeszitesValaszthato(S, tanEn.id) ? '<div class="mezo-teljes elokeszites-valaszto"><label>A ló előkészítése</label><div class="radio-sor">' +
        '<label><input type="radio" name="elokeszites" value="sajat" checked> Magam szerelem fel</label><label><input type="radio" name="elokeszites" value="kerem"> Készítsék elő (ápolás, nyergelés)</label></div></div>' : '') +
      '<div class="mezo-teljes"><label for="f-m">Megjegyzés (nem kötelező)</label><input id="f-m" name="megjegyzes" maxlength="200"></div>' +
      '</div><button class="gomb" type="submit">Foglalás rögzítése</button></form></section>';
  }

  /* =================== v4 felület: tanítvány, szülő, gyerek, visszaigazolás, bérlet, terhelés, lovász-sablon,
     szabadság, pálya-kezelés, nyilvános réteg. A „javaslat” jelölésű elemek szakértői javaslatot követnek. =================== */
  function most() { return L.ma() + 'T' + mostIdo(); }
  /* A visszaigazoláshoz használt saját kulcs: 'vezeto' · 'oktato:<id>' · 'tanulo:<id>' · 'szulo:<gyerek id>' · 'gyerek:<id>'. */
  function enV4() {
    if (UI.szerep === 'vezeto' || UI.szerep === 'admin') return 'vezeto';
    if (UI.szerep === 'oktato') return UI.oktatoId ? 'oktato:' + UI.oktatoId : null;
    if (UI.szerep === 'tanulo') return UI.tanuloEn ? 'tanulo:' + UI.tanuloEn : null;
    if (UI.szerep === 'szulo') return UI.szuloGyerek ? 'szulo:' + UI.szuloGyerek : null;
    if (UI.szerep === 'gyerek') return UI.gyerekEn ? 'gyerek:' + UI.gyerekEn : null;
    return null;
  }
  function felnottTanulok() { return S.tanulok.filter(function (t) { return !t.kiskoru && !t.tiltva && !t.torolve; }); }
  function kiskoruTanulok() { return S.tanulok.filter(function (t) { return t.kiskoru && !t.tiltva && !t.torolve; }); }
  function oraSor(f) { return L.datumSzoveg(f.datum, true) + ' ' + f.kezdes + '–' + oraVege(f.kezdes, L.idotartam(f)) + ' · ' + tipusNev(f.tipus) + ' · ' + szemely(f.oktatoId).nev + ' · ló: ' + lo(f.loId).nev; }
  function terhelesJel(kod) { return { zold: '🟢', sarga: '🟡', narancs: '🟠', piros: '🔴' }[kod] || ''; }
  function zarasNev(z) { return z.tipus === 'lezaras' ? 'Lezárva: ' + (z.ok || '') : z.tipus === 'ablak' ? 'Foglalási időn kívül' : (L.KARBANTARTAS_TIPUSOK[z.tipus] || z.tipus); }
  function fizetesCimke(f) {
    if (f.fizetesMod === 'berlet') { var b = L.keres(S.berletek, f.berletId); return '<span class="cimke cimke-info">bérletből' + (b ? ': ' + esc(b.nev) : '') + '</span>'; }
    return '<span class="cimke cimke-semleges">alkalmi (fizetős)</span>';
  }
  /* Egy óra állapot-címkéi a tanítvány / oktató / vezető számára. */
  function rendezesCimke(f) {
    var m = most(), r = L.oraRendezes(S, f, m);
    if (r.megtartott) { var sz = L.berletSorszam(S, f, m); return '<span class="cimke cimke-ok">megtartva' + (sz ? ' · ' + sz + '. alkalom' : '') + '</span>'; }
    if (r.rendezetlen) return '<span class="cimke cimke-veszely">rendezésre vár: ' + esc(r.hianyzik.join(', ')) + '</span>';
    var fg = L.foglalasFuggo(S, f, m);
    if (fg) return '<span class="cimke cimke-figy fuggo-cimke">⏳ függőben: előbb a(z) ' + esc(L.datumSzoveg(fg.oka[0].datum)) + '-i órát kell rendezni</span>';
    return '';
  }
  function ertesitesPanel(kulcs) {
    if (!kulcs) return '';
    var lista = L.ertesitesekNekem(S, kulcs, most()).filter(function (e) { return e.db > 0; });
    if (!lista.length) return '';
    return '<section class="kartya ertesitesek" role="status"><h2>🔔 Értesítések (' + lista.length + ')</h2><p class="halvany kicsi">Az óra vége után 2 órával, utána naponta, amíg rendezve nincs.</p><ul class="lista">' +
      lista.map(function (e) {
        var f = L.keres(S.foglalasok, e.foglalasId);
        return '<li><strong>' + esc(oraSor(f)) + '</strong><div class="kicsi">Hiányzik: ' + esc(e.hianyzik.join(', ')) + '</div><div class="kicsi halvany">' + e.db + '. értesítés · következő: ' + esc(e.kovetkezo) + '</div></li>';
      }).join('') + '</ul></section>';
  }
  /* Gombok egy órához: mindenki CSAK a saját gombját látja (kettős visszaigazolás, javaslat: külön fiók, külön gomb). */
  function oraGombok(f, kulcs) {
    if (!kulcs) return '';
    var m = most(), r = L.oraRendezes(S, f, m), h = '', sz = kulcs.split(':')[0];
    if (f.allapot === 'lemondva') return '';
    var lezajlott = L.mostPerc(m) >= L.oraVegePerc(f);
    if (lezajlott && (sz === 'oktato' || sz === 'tanulo' || sz === 'szulo')) {
      var sajat = sz === 'oktato' ? r.oktatoIgazolta : r.tanuloIgazolta;
      h += sajat ? '<span class="cimke cimke-ok">✓ igazoltad, hogy megvolt</span>' : (sz === 'oktato' ? zarasVjMezo(f) : '') + '<button type="button" class="gomb gomb-kicsi nagy-gomb" data-act="v4igazol" data-id="' + esc(f.id) + '">✓ Megvolt az óra</button>';
    }
    if (f.fizetesMod === 'alkalmi') {
      if (kulcs === L.fizetoKulcs(S, f)) h += r.fizetve ? '<span class="cimke cimke-ok">„fizetve” jelezve</span>' : '<button type="button" class="gomb gomb-masod gomb-kicsi nagy-gomb" data-act="v4fizetve" data-id="' + esc(f.id) + '">Fizetve</button>';
      if (kulcs === L.atvevoKulcs(S, f)) h += r.megkapta ? '<span class="cimke cimke-ok">„megkaptam” jelezve</span>' : '<button type="button" class="gomb gomb-masod gomb-kicsi nagy-gomb" data-act="v4megkaptam" data-id="' + esc(f.id) + '">Megkaptam a pénzt</button>';
    }
    return h ? '<div class="sor ora-gombok">' + h + '</div>' : '';
  }
  /* v6 / A1: nem kötelező rövid szöveg a lezáráshoz; kiskorúnál a szülő, felnőttnél a tanítvány kapja értesítésben. */
  function zarasVjMezo(f) {
    if (f.zarasiVisszajelzes) return '';
    var kisk = (tanulo(f.tanuloId) || {}).kiskoru;
    return '<label class="zaras-vj kicsi"><span>Rövid visszajelzés ' + (kisk ? 'a szülőnek' : 'a tanítványnak') + ' (nem kötelező)</span>' +
      '<input id="zvj-' + esc(f.id) + '" maxlength="300" placeholder="pl. ügyes volt, a sarkát figyelje"></label>';
  }
  function berletKartya(tid, reszletes) {
    var lista = L.tanuloBerletei(S, tid), m = most();
    if (!lista.length) return '<section class="kartya"><h2>Bérlet</h2><p class="ures">Nincs bérlete: az órák alkalmiként (fizetősen) mennek. Bérletet a vezető ad ki.</p></section>';
    return '<section class="kartya"><h2>Bérlet</h2><ul class="lista">' + lista.map(function (b) {
      var a = L.berletAllas(S, b.id, m);
      return '<li class="berlet" data-berlet="' + esc(b.id) + '"><div class="sor-szet"><strong>' + esc(b.nev) + '</strong>' + (a.lejart ? '<span class="cimke cimke-veszely">lejárt</span>' : '<span class="cimke cimke-ok">érvényes ' + esc(L.datumSzoveg(b.lejarat)) + '-ig</span>') + '</div>' +
        '<div class="berlet-allas"><strong>' + a.felhasznalt + ' / ' + a.osszes + '</strong> alkalom felhasználva · a következő óra a(z) <strong>' + a.kovetkezoSorszam + '. alkalom</strong></div>' +
        sav(a.osszes ? a.felhasznalt / a.osszes : 0) +
        (reszletes ? '<div class="kicsi halvany">Rendezésre vár: ' + a.folyamatban + ' · lefoglalva: ' + a.lefoglalt + ' · szabad: ' + a.szabad +
          ((b.oratipusok || []).length ? ' · érvényes: ' + esc(b.oratipusok.map(tipusNev).join(', ')) : ' · minden óratípusra') + '</div>' : '') + '</li>';
    }).join('') + '</ul></section>';
  }
  /* A-tétel: rendezendő tételek (lemondási díj). A fizető „Fizetve”, az átvevő „Megkaptam”; a vezető elengedheti, indokkal (naplózva). */
  function dijPanel(kulcs, tid) {
    if (!kulcs) return '';
    var lista = L.rendezendoTetelek(S, kulcs, true).filter(function (t) { return !tid || t.tanuloId === tid; });
    if (!lista.length) return '';
    return '<section class="kartya" id="dijak"><h2>💳 Rendezendő tételek (' + lista.length + ')</h2>' + (UI.dijHiba ? hibaDoboz([UI.dijHiba]) : '') + '<ul class="lista">' + lista.map(function (t) {
      var tn = tanulo(t.tanuloId) || { nev: '' }, h = '<li data-dij="' + esc(t.id) + '"><div><strong>' + esc(t.nev) + '</strong> · ' + esc(tn.nev) + ' · ' + esc(L.datumSzoveg(t.datum, true) + ' ' + t.kezdes) + ' · ' + esc(tipusNev(t.tipus)) + '</div>' +
        '<div class="kicsi halvany">' + (t.fizetve ? '„fizetve” jelezve' : 'fizetésre vár') + ' · ' + (t.megkapta ? 'átvéve' : 'átvételre vár') + '</div><div class="sor">';
      if (kulcs === t.fizeto && !t.fizetve) h += '<button type="button" class="gomb gomb-masod gomb-kicsi nagy-gomb" data-act="dijfizetve" data-id="' + esc(t.id) + '">Fizetve</button>';
      if (kulcs === L.dijAtvevo(S, t) && !t.megkapta) h += '<button type="button" class="gomb gomb-masod gomb-kicsi nagy-gomb" data-act="dijmegkaptam" data-id="' + esc(t.id) + '">Megkaptam a díjat</button>';
      if (kulcs === 'vezeto') h += '<form data-form="dijelenged" data-id="' + esc(t.id) + '" class="sor dij-elenged"><input name="indok" maxlength="200" placeholder="Miért engeded el? (naplózzuk)" aria-label="Az elengedés oka" style="flex:1;min-width:160px"><button class="gomb gomb-kicsi" type="submit">Elengedem</button></form>';
      return h + '</div></li>';
    }).join('') + '</ul></section>';
  }
  /* v6 / B2: az át nem vett óra helyett a lovarda új időpontot ajánl (módosítási kérelem); a tanítvány / szülő választ. */
  function modositasPanel(tid, kulcs) {
    var l = L.nyitottKerelmek(S, tid);
    if (!l.length) return '';
    return '<section class="kartya kiemelt-keret" id="modositas"><h2>Új időpont-ajánlat</h2>' + l.map(function (k) {
      return '<div data-kerelem="' + esc(k.id) + '"><p>Elnézést kérünk: a(z) <strong>' + esc(L.datumSzoveg(k.eredeti.datum, true) + ' ' + k.eredeti.kezdes) + '</strong>-s óra elmaradt (az oktató nem tudta megtartani, és nem találtunk helyettest). A bérlet-alkalom nem vonódott le. Válassz új időpontot:</p>' +
        (k.ajanlatok.length ? '<div class="sor">' + k.ajanlatok.map(function (x, i) {
          return (kulcs ? '<button type="button" class="gomb gomb-masod nagy-gomb" data-act="modelfogad" data-id="' + esc(k.id) + '" data-i="' + i + '">' : '<span class="cimke cimke-info">') + esc(L.datumSzoveg(x.datum, true) + ' ' + x.kezdes + ' · ' + x.oktatoNev) + (kulcs ? '</button>' : '</span>');
        }).join('') + '</div>' : '<p class="ures">Most nincs szabad időpont: a lovarda keres.</p>') +
        (kulcs ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="modelutasit" data-id="' + esc(k.id) + '">Egyik sem jó</button>' : '') + '</div>';
    }).join('') + '</section>';
  }
  /* Szilvi kérése (A-blokk visszajelzés): a lemondás gombja az óra kártyáján, mellette EGY rövid sor a következménnyel. */
  function lemondKovetkezmeny(f) {
    var lf = L.lemondasFeltetel(S, f, most());
    if (!lf.kesoi) { var h = L.lemondasiHatarido(S, f); return { kesoi: false, szoveg: 'díjmentes ' + L.datumSzoveg(h.datum) + ' ' + h.ido + '-ig' }; }
    return { kesoi: true, szoveg: lf.berlet ? 'alkalom levonódik' : 'díj fizetendő' };
  }
  /* Tanítvány / szülő / gyerek: saját órák. A gyerek csak az óráit látja (nem igazol, nem fizet). */
  function sajatOrakPanel(tid, kulcs, gyerek, elsoNelkul) {
    var m = most(), mp = L.mostPerc(m);
    var orak = S.foglalasok.filter(function (f) { return f.tanuloId === tid && f.allapot !== 'lemondva'; })
      .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
    var jovo = orak.filter(function (f) { return L.oraVegePerc(f) > mp; });
    if (elsoNelkul) jovo = jovo.slice(1); // v6 / C3: a következő óra a tanuló felületén fent, nagyban szerepel
    var mult = orak.filter(function (f) { return L.oraVegePerc(f) <= mp; }).reverse().slice(0, 12);
    var h = '';
    // a tanuló egyszerűsített felületén (C3) az ajánlat és a díj fent, a kezdő részben áll: itt nem ismételjük
    if (!gyerek) h += uzenetPanel(kulcs) + (elsoNelkul ? '' : modositasPanel(tid, kulcs) + dijPanel(kulcs, tid)) + ertesitesPanel(kulcs) + berletKartya(tid, true);
    else if (!elsoNelkul) h += modositasPanel(tid, null); // a gyerek kezdőlapján (BC3) fent áll
    var lemondJog = !gyerek && kulcs && L.tanuloNevebenJog(S, kulcs, tid);
    h += '<section class="kartya"><h2>Következő óráim</h2>' + (jovo.length ? '<ul class="lista">' + jovo.map(function (f) {
      var lk = lemondJog && L.lemondhatoE(f, m) ? lemondKovetkezmeny(f) : null;
      return '<li data-ora="' + esc(f.id) + '"' + (lk ? ' data-lemond="' + esc(f.id) + '"' : '') + '><div>' + esc(oraSor(f)) + '</div>' + (gyerek ? '' : '<div class="sor ora-allapot">' + fizetesCimke(f) + ' ' + rendezesCimke(f) + '</div>' + oraGombok(f, kulcs)) +
        (lk ? '<div class="sor lemond-sor"><button type="button" class="gomb gomb-veszely gomb-kicsi nagy-gomb" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button><span class="lemond-kov kicsi' + (lk.kesoi ? ' figy-szoveg kesoi' : ' halvany') + '">' + esc(lk.szoveg) + '</span></div>' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="ures">Nincs foglalt órád.</p>') + '</section>';
    h += '<section class="kartya"><h2>Lezajlott órák</h2>' + (mult.length ? '<ul class="lista">' + mult.map(function (f) {
      return '<li data-ora="' + esc(f.id) + '"><div>' + esc(oraSor(f)) + '</div>' + (gyerek ? '' : '<div class="sor ora-allapot">' + fizetesCimke(f) + ' ' + rendezesCimke(f) + '</div>' + oraGombok(f, kulcs)) + '</li>';
    }).join('') + '</ul>' : '<p class="ures">Még nincs lezajlott órád.</p>') + '</section>';
    return h;
  }
  function tanuloNezet() {
    var lista = felnottTanulok();
    if (!lista.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs felnőtt tanítvány.</p>';
    var h = kivalaszto('Melyik tanítvány vagy?', 'tan-en', 'tanuloen', lista.map(function (t) { return { v: t.id, t: t.nev }; }), UI.tanuloEn);
    h += menuFulek('tanulo', UI.tFul, 'tful');
    if (UI.tFul === 'foglalas') return h + vendegNezet();
    UI.tFul = 'orak';
    var t = tanulo(UI.tanuloEn);
    return h + tanuloKezdo(t) + '<details class="kartya reszletek" id="tanulo-reszletek"' + (UI.tanReszlet ? ' open' : '') + '><summary data-act="tanreszlet"><strong>Részletek</strong> <span class="halvany kicsi">(további órák, értesítések, bérlet, lezajlott órák)</span></summary>' +
      sajatOrakPanel(UI.tanuloEn, enV4(), false, true) + '</details>';
  }
  /* v6 / C3: egyszerűsített tanulói felület: minimál szöveg, elöl a 3-4 fő funkció (következő óra, lemondás egy gombbal a
     határidővel, bérlet nagyban: meddig érvényes és hány alkalom maradt, foglalás); a többi a „Részletek” alatt, lenyitható. */
  /* BC3-utánpótlás (4.): a gyerek csak-olvasó fiókja (csakOlvaso) ugyanezt a kezdőlapot kapja, gombok nélkül: nem foglal, nem mond
     le, nem igazol; a bérlet és a díj (fizetés) nála a korábbiak szerint nem látszik. */
  function tanuloKezdo(t, szulo, csakOlvaso) {
    if (!t) return '';
    var m = most(), kulcs = csakOlvaso ? null : enV4(), f = L.kovetkezoOra(S, t.id, m);
    var h = (szulo ? '<h2 class="gyerek-cim">' + esc(t.nev) + '</h2>' : '<h1>Szia, ' + esc(t.nev.split(' ').slice(-1)[0]) + '!' + (csakOlvaso ? ' Az óráid' : '') + '</h1>') +
      (csakOlvaso ? '<p class="halvany kicsi">Foglalni és lemondani a szüleid tudnak.</p>' + modositasPanel(t.id, null) : modositasPanel(t.id, kulcs) + dijPanel(kulcs, t.id)) +
      '<div class="tanulo-kezdo" id="' + (szulo ? 'szulo-kezdo' : csakOlvaso ? 'gyerek-kezdo' : 'tanulo-kezdo') + '">';
    h += '<section class="kartya kezdo-ora"' + (f ? ' data-ora="' + esc(f.id) + '"' : '') + '><h2>' + (szulo ? 'Következő órája' : 'Következő órám') + '</h2>';
    if (f && csakOlvaso) {
      h += '<p class="nagy-szoveg"><strong>' + esc(L.datumSzoveg(f.datum, true)) + ' ' + esc(f.kezdes) + '</strong></p><p>' + esc(tipusNev(f.tipus) + ' · ' + szemely(f.oktatoId).nev + ' · ló: ' + lo(f.loId).nev) + '</p>';
    } else if (f) {
      var lk = L.lemondhatoE(f, m) ? lemondKovetkezmeny(f) : null;
      h += '<p class="nagy-szoveg"><strong>' + esc(L.datumSzoveg(f.datum, true)) + ' ' + esc(f.kezdes) + '</strong></p><p>' + esc(tipusNev(f.tipus) + ' · ' + szemely(f.oktatoId).nev + ' · ló: ' + lo(f.loId).nev) + '</p>' +
        oraGombok(f, kulcs) + (lk ? '<div class="sor lemond-sor" data-lemond="' + esc(f.id) + '"><button type="button" class="gomb gomb-veszely nagy-gomb" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button><span class="lemond-kov kicsi' + (lk.kesoi ? ' figy-szoveg kesoi' : ' halvany') + '">' + esc(lk.szoveg) + '</span></div>' : '');
    } else h += '<p class="ures">' + (szulo ? 'Nincs foglalt órája.' : 'Nincs foglalt órád.') + '</p>';
    h += '</section>';
    if (csakOlvaso) return h + '</div>';
    var bl = L.tanuloBerletei(S, t.id).filter(function (b) { return b.kezdet <= MA && MA <= b.lejarat; });
    h += '<section class="kartya kezdo-berlet"><h2>' + (szulo ? 'Bérlete' : 'Bérletem') + '</h2>' + (bl.length ? bl.map(function (b) {
      var a = L.berletAllas(S, b.id, m);
      return '<div class="berlet-nagy" data-berlet="' + esc(b.id) + '"><span class="nagy-szam">' + a.hatravan + '</span> alkalom maradt <span class="halvany">(' + a.osszes + '-ból)</span><br><span>érvényes ' + esc(L.datumSzoveg(b.lejarat)) + '-ig</span></div>';
    }).join('') : '<p class="ures">' + (szulo ? 'Nincs érvényes bérlete' : 'Nincs érvényes bérleted') + ': az órák alkalmiként mennek.</p>') + '</section>';
    h += '<section class="kartya kezdo-foglal"><button type="button" class="gomb nagy-gomb teljes" data-act="' + (szulo ? 'szfoglal' : 'tanfoglal') + '">+ Időpontot foglalok' + (szulo ? ' neki' : '') + '</button></section>';
    return h + '</div>';
  }
  /* v6 / A1: szülő = gondviselő; egy szülő alatt több gyerek, gyerekenként fül. A szülő a gyerek nevében foglal, lemond,
     bérletet lát, rendez, értesítést kap; a gyerek adatait ő adja meg és módosítja. */
  function szulok() { return (S.gondviselok || []).filter(function (g) { return L.gondviseloGyerekei(S, g.id).some(function (t) { return !t.tiltva; }); }); }
  function szuloGyerekei() { return L.gondviseloGyerekei(S, UI.szuloEn).filter(function (t) { return !t.tiltva; }); }
  function szuloNezet() {
    var lista = szulok();
    if (!lista.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs kiskorú tanítvány.</p>';
    var h = kivalaszto('Melyik szülő vagy?', 'szl-en', 'szuloen', lista.map(function (g) {
      return { v: g.id, t: g.nev + ' (' + L.gondviseloGyerekei(S, g.id).map(function (t) { return t.nev; }).join(', ') + ')' };
    }), UI.szuloEn);
    var gy = szuloGyerekei(), t = tanulo(UI.szuloGyerek);
    h += '<h1>Szülői felület</h1><div class="fulek gyerek-fulek" role="tablist" aria-label="Gyerekeim">' + gy.map(function (x) {
      var uj = L.uzenetekNekem(S, 'szulo:' + x.id, true).length + L.ertesitesekNekem(S, 'szulo:' + x.id, most()).filter(function (e) { return e.db > 0; }).length;
      return '<button type="button" role="tab" data-act="szgyerek" data-id="' + esc(x.id) + '" aria-selected="' + (x.id === UI.szuloGyerek) + '">' + esc(x.nev) + (uj ? ' <span class="jelveny">' + uj + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    h += menuFulek('szulo', UI.szFul, 'szful');
    if (UI.szFul === 'foglalas') return h + vendegNezet();
    if (UI.szFul === 'adatok') return h + gyerekAdatPanel(t);
    UI.szFul = 'orak';
    // BC-utánpótlás (6.): a C3 egyszerűsített kezdőlap a szülőnél is, gyerekenként; a részletek lenyithatók, alapból csukva
    return h + tanuloKezdo(t, true) + '<details class="kartya reszletek" id="szulo-reszletek"' + (UI.szReszlet ? ' open' : '') + '><summary data-act="szreszlet"><strong>Részletek</strong> <span class="halvany kicsi">(további órák, értesítések, bérlet, lezajlott órák)</span></summary>' +
      sajatOrakPanel(UI.szuloGyerek, enV4(), false, true) + '</details>';
  }
  /* GDPR: a gyerek adatait a szülő adja meg és módosítja; a saját elérhetősége a vészhelyzeti kontakt. */
  function gyerekAdatPanel(t) {
    if (!t) return '';
    var g = L.tanuloGondviseloje(S, t.id) || {};
    return '<section class="kartya" id="gyerek-adatok"><h2>' + esc(t.nev) + ' adatai</h2><p class="halvany kicsi">Ezeket te adod meg és módosítod. A lovarda vezetője és a gyerek oktatója látja; elírást a vezető is javíthat (naplózva).</p>' +
      hibaDoboz(UI.gyHiba ? [UI.gyHiba] : []) + '<form data-form="gyerekadat" data-id="' + esc(t.id) + '"><div class="mezok">' +
      '<div><label for="gy-n">Név</label><input id="gy-n" name="nev" maxlength="60" required value="' + esc(t.nev) + '"></div>' +
      '<div><label for="gy-t">Saját telefonja (nem kötelező)</label><input id="gy-t" name="telefon" type="tel" maxlength="30" value="' + esc(t.telefon || '') + '"></div>' +
      '<div class="mezo-teljes"><label for="gy-e">Egészségügyi megjegyzés (pl. allergia, gyógyszer)</label><textarea id="gy-e" name="egeszseg" maxlength="300">' + esc(t.egeszseg || '') + '</textarea></div>' +
      '</div><button class="gomb" type="submit">Mentés</button></form></section>' +
      '<section class="kartya" id="gondviselo-adatok"><h2>Az elérhetőséged</h2><p class="halvany kicsi">Vészhelyzetben ezen keres a lovarda.</p>' +
      hibaDoboz(UI.gvHiba ? [UI.gvHiba] : []) + '<form data-form="gondviselo" data-id="' + esc(g.id || '') + '"><div class="mezok">' +
      '<div><label for="gv-n">Neved</label><input id="gv-n" name="nev" maxlength="60" required value="' + esc(g.nev || '') + '"></div>' +
      '<div><label for="gv-t">Telefon</label><input id="gv-t" name="telefon" type="tel" maxlength="30" required value="' + esc(g.telefon || '') + '"></div>' +
      '<div><label for="gv-e">E-mail</label><input id="gv-e" name="email" type="email" maxlength="80" value="' + esc(g.email || '') + '"></div>' +
      '</div><button class="gomb gomb-masod" type="submit">Mentés</button></form></section>';
  }
  function gyerekNezet() {
    var lista = kiskoruTanulok();
    if (!lista.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs kiskorú tanítvány.</p>';
    var h = kivalaszto('Ki vagy?', 'gy-en', 'gyereken', lista.map(function (t) { return { v: t.id, t: t.nev }; }), UI.gyerekEn);
    var t = tanulo(UI.gyerekEn);
    menuFulek('gyerek', 'orak', 'nezet');
    if (!t) return h;
    return h + tanuloKezdo(t, false, true) + '<details class="kartya reszletek" id="gyerek-reszletek"' + (UI.gyReszlet ? ' open' : '') + '><summary data-act="gyreszlet"><strong>Részletek</strong> <span class="halvany kicsi">(további órák, lezajlott órák)</span></summary>' +
      sajatOrakPanel(UI.gyerekEn, null, true, true) + '</details>';
  }
  function oktatoOrakNezet() {
    var m = most(), o = L.oktatoOrai(S, UI.oktatoId, m), k = enV4();
    var h = '<h1>Óráim visszaigazolása</h1>' + atadasPanel() + dijPanel(k) + ertesitesPanel(k);
    h += '<section class="kartya"><h2>Igazolásra vár (' + o.rendezetlen.length + ')</h2><p class="halvany kicsi">Az óra csak akkor számít megtartottnak (és csak akkor megy le a bérletből), ha te ÉS a tanítvány (kiskorúnál a szülő) is igazolja. A vezető nem zárhatja le helyettetek.</p>' +
      (o.rendezetlen.length ? '<ul class="lista">' + o.rendezetlen.map(function (f) {
        return '<li data-ora="' + esc(f.id) + '"><div><strong>' + esc(f.nev) + '</strong> · ' + esc(oraSor(f)) + '</div><div class="sor ora-allapot">' + fizetesCimke(f) + ' ' + rendezesCimke(f) + '</div>' + oraGombok(f, k) + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Minden lezajlott órád rendezve.</p>') + '</section>';
    h += '<section class="kartya"><div class="sor-szet"><h2>Leadott óráim</h2><span class="cimke cimke-ok">' + o.leadott.length + ' óra · ' + o.leadottOra + ' óra idő</span></div>' +
      (o.leadott.length ? '<ul class="lista">' + o.leadott.slice(0, 20).map(function (f) {
        var sz = L.berletSorszam(S, f, m);
        return '<li>' + esc(oraSor(f)) + ' · <strong>' + esc(f.nev) + '</strong>' + (sz ? ' <span class="cimke cimke-info">bérlet ' + sz + '. alkalom</span>' : ' <span class="cimke cimke-semleges">alkalmi, fizetve</span>') + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Még nincs megtartott órád.</p>') + '</section>';
    return h;
  }
  /* Vezető: minden rendezetlen óra (felülbírálás nélkül) + kinél fizetnek. */
  function rendezesNezet() {
    var m = most(), k = enV4();
    var lista = S.foglalasok.filter(function (f) { return L.oraRendezes(S, f, m).rendezetlen; })
      .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? 1 : -1; });
    var ert = L.ertesitesek(S, m);
    var h = '<h1>Órák rendezése</h1><section class="kartya"><h2>Kinél fizetnek az alkalmi óráért?</h2><label for="fk-kinel">Ebben a lovardában</label><select id="fk-kinel" data-chg="fizeteskinel">' +
      opciok(Object.keys(L.FIZETES_KINEL).map(function (x) { return { v: x, t: L.FIZETES_KINEL[x] }; }), S.beallitasok.fizetesKinel) + '</select>' +
      '<p class="halvany kicsi">A „fizetve” gombot a tanítvány (kiskorúnál a szülő) nyomja, a „megkaptam”-ot az, akinél a pénz van.</p></section>';
    h += dijPanel('vezeto') + ertesitesPanel(k);
    h += '<section class="kartya"><h2>Rendezetlen órák (' + lista.length + ')</h2><p class="cimke cimke-info" style="white-space:normal">A vezető nem zárhatja le a függő órát a felek helyett: csak az oktató és a tanítvány saját igazolása zárja le.</p>' +
      (lista.length ? '<ul class="lista">' + lista.map(function (f) {
        var e = ert.filter(function (x) { return x.foglalasId === f.id; })[0];
        return '<li data-ora="' + esc(f.id) + '"><div><strong>' + esc(f.nev) + '</strong> · ' + esc(oraSor(f)) + '</div><div class="sor ora-allapot">' + fizetesCimke(f) + ' ' + rendezesCimke(f) + '</div>' +
          (e ? '<div class="kicsi halvany">Értesítés: ' + (e.db ? e.db + ' ment ki, következő ' + esc(e.kovetkezo) : 'első: ' + esc(e.elso)) + ' · címzett: ' + esc(e.cimzettek.map(kulcsNevV4).join(', ')) + '</div>' : '') +
          oraGombok(f, k) + '</li>';
      }).join('') + '</ul>' : '<p class="ures">Nincs rendezetlen óra.</p>') + '</section>';
    return h;
  }
  function kulcsNevV4(k) {
    var p = String(k).split(':'), t = tanulo(p[1]);
    if (p[0] === 'tanulo') return (t ? t.nev : 'tanítvány');
    if (p[0] === 'szulo') return (t ? (t.szuloNev || 'szülő') + ' (szülő)' : 'szülő');
    if (p[0] === 'vezeto') return 'tulajdonos';
    return kulcsNev(k);
  }
  /* 3. ütem A: bérlet-szűrők. A szűrés a logika.js-ben (L.berletSzures), itt csak megjelenítés. A „ma” a most() (a böngésző órája). */
  function berSzuro() {
    return { allapot: UI.berAllapot, nev: UI.berNev, kiadTol: UI.berKiadTol, kiadIg: UI.berKiadIg, lejTol: UI.berLejTol, lejIg: UI.berLejIg, ervenyes: UI.berErvenyes };
  }
  function berCsikokHtml(r) {
    return chipek('berallapot', [{ v: 'aktiv', t: 'Aktív (' + r.darab.aktiv + ')' }, { v: 'inaktiv', t: 'Inaktív (' + r.darab.inaktiv + ')' }, { v: 'mind', t: 'Mind (' + r.darab.mind + ')' }], UI.berAllapot, 'Bérletek szűrése állapot szerint') +
      (L.berletSzuroAlapE(berSzuro()) ? '' : '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="berszurotorol">Szűrők törlése</button>');
  }
  function berHintHtml(r) {
    return (r.felcserelve.kiad ? '<p class="halvany kicsi">A kiadás két dátuma fel van cserélve a szűrésben.</p>' : '') +
      (r.felcserelve.lej ? '<p class="halvany kicsi">A lejárat két dátuma fel van cserélve a szűrésben.</p>' : '');
  }
  function berletSzuroUrlap() {
    function mezo(kulcs, id, cimke, ertek) {
      return '<div><label for="' + id + '">' + cimke + '</label><input id="' + id + '" type="date" data-bk="' + kulcs + '" value="' + esc(ertek) + '"></div>';
    }
    return '<div id="bk-csikok">' + berCsikokHtml(L.berletSzures(S, berSzuro(), most())) + '</div>' +
      '<div class="mezok bk-mezok"><div class="mezo-teljes"><label for="bk-nev">Keresés név szerint</label><input id="bk-nev" type="search" data-bk="berNev" value="' + esc(UI.berNev) + '" autocomplete="off"></div>' +
      mezo('berKiadTol', 'bk-kt', 'Kiadva ettől', UI.berKiadTol) + mezo('berKiadIg', 'bk-ki', 'Kiadva eddig', UI.berKiadIg) +
      mezo('berLejTol', 'bk-lt', 'Lejár ettől', UI.berLejTol) + mezo('berLejIg', 'bk-li', 'Lejár eddig', UI.berLejIg) +
      mezo('berErvenyes', 'bk-ev', 'Érvényes ezen a napon', UI.berErvenyes) + '</div><div id="bk-hint">' + berHintHtml(L.berletSzures(S, berSzuro(), most())) + '</div>';
  }
  function berletSorHtml(x) {
    var b = x.berlet, a = x.allas;
    return '<li><div class="sor-szet"><strong>' + esc(x.nev) + '</strong><span class="halvany kicsi">' + esc(b.nev) + ' · ' + esc(L.datumSzoveg(b.kezdet)) + ' – ' + esc(L.datumSzoveg(b.lejarat)) + '</span></div>' +
      '<div class="kicsi">' + a.felhasznalt + ' / ' + a.osszes + ' felhasználva · rendezésre vár ' + a.folyamatban + ' · lefoglalva ' + a.lefoglalt + (x.ok ? ' · <strong>' + esc(x.ok) + '</strong>' : '') + '</div></li>';
  }
  function berletListaHtml() {
    var r = L.berletSzures(S, berSzuro(), most());
    return r.sorok.length ? '<ul class="lista">' + r.sorok.map(berletSorHtml).join('') + '</ul>' : '<p class="ures">Ebben a szűrőben nincs bérlet.</p>';
  }
  /* Gépelés közben csak a gombsor, a figyelmeztetés és a lista cserélődik: a beviteli mezők (fókusz, kurzor) érintetlenek. */
  function berletSzuroFrissit() {
    var cs = document.getElementById('bk-csikok'), li = document.getElementById('bk-lista'), hi = document.getElementById('bk-hint');
    if (!cs) return;
    var r = L.berletSzures(S, berSzuro(), most());
    cs.innerHTML = berCsikokHtml(r);
    if (hi) hi.innerHTML = berHintHtml(r);
    if (li) li.innerHTML = berletListaHtml();
    uiMent();
  }
  /* Vezető: bérletfajták + kiadás. */
  function berletekNezet() {
    var m = most();
    var h = '<h1>Bérletek</h1><section class="kartya"><h2>Bérletfajták ebben a lovardában</h2>' + hibaDoboz(UI.berletHiba) + '<ul class="lista">';
    S.berletTipusok.forEach(function (bt) {
      h += '<li><form data-form="berlettipus" data-id="' + esc(bt.id) + '" class="mezok">' + berletTipusMezok(bt, bt.id) +
        '<div class="sor mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Mentés</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="berlettipustorol" data-id="' + esc(bt.id) + '">Törlés</button></div></form></li>';
    });
    h += '</ul><h3>Új bérletfajta</h3><form data-form="berlettipus" class="mezok">' + berletTipusMezok({ nev: '', alkalom: 10, ervenyesNap: 60, oratipusok: [] }, 'uj') +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Bérletfajta hozzáadása</button></div></form></section>';
    h += '<section class="kartya"><h2>Bérlet kiadása tanítványnak</h2>' + hibaDoboz(UI.kiadHiba) + '<form data-form="berletkiad" class="mezok">' +
      '<div><label for="bk-t">Tanítvány</label><select id="bk-t" name="tanuloId">' + opciok(S.tanulok.slice().sort(function (a, b) { return a.nev.localeCompare(b.nev, 'hu'); }).map(function (t) { return { v: t.id, t: t.nev + (t.kiskoru ? ' (kiskorú)' : '') }; })) + '</select></div>' +
      '<div><label for="bk-b">Bérletfajta</label><select id="bk-b" name="tipusId">' + opciok(S.berletTipusok.map(function (b) { return { v: b.id, t: b.nev + ' (' + b.alkalom + ' alkalom, ' + b.ervenyesNap + ' nap)' }; })) + '</select></div>' +
      '<div><label for="bk-k">Kezdete</label><input id="bk-k" name="kezdet" type="date" value="' + MA + '" required></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Bérlet kiadása</button></div></form></section>';
    h += '<section class="kartya" id="bk-kartya"><h2>Kiadott bérletek</h2>' + (S.berletek.length ? berletSzuroUrlap() + '<div id="bk-lista">' + berletListaHtml() + '</div>' : '<p class="ures">Még nincs kiadott bérlet.</p>') + '</section>';
    return h;
  }
  function berletTipusMezok(bt, kulcs) {
    var id = 'bt-' + kulcs;
    return '<div><label for="' + id + '-n">Név</label><input id="' + id + '-n" name="nev" value="' + esc(bt.nev) + '" maxlength="60" required placeholder="pl. Felnőtt bérlet"></div>' +
      '<div><label for="' + id + '-a">Alkalom</label><input id="' + id + '-a" name="alkalom" type="number" min="1" max="100" step="1" value="' + esc(bt.alkalom) + '" required></div>' +
      '<div><label for="' + id + '-e">Érvényes (nap)</label><input id="' + id + '-e" name="ervenyesNap" type="number" min="1" max="730" step="1" value="' + esc(bt.ervenyesNap) + '" required></div>' +
      '<div class="mezo-teljes"><label>Melyik órákra (javaslat; ha egy sincs bejelölve: mindegyikre)</label><div class="radio-sor">' + Object.keys(L.ORATIPUSOK).map(function (k) {
        return '<label><input type="checkbox" name="oratipus" value="' + esc(k) + '"' + ((bt.oratipusok || []).indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(L.ORATIPUSOK[k].nev) + '</label>';
      }).join('') + '</div></div>';
  }
  /* Iskolaló-terhelés: heti áttekintő; a keretet és a pihenőnapot CSAK a vezető állítja, az oktató csak látja. */
  function terhelesNezet() {
    var vez = L.terhelesJog(S, enV4()), het = UI.terhelesHet || L.hetfo(MA); // v5: a vezető ÉS a vezető edző
    var att = L.hetiTerhelesAttekinto(S, het), sulyLathato = UI.szerep === 'vezeto'; // a súlyhatárt a kérés szerint a többi szerep (oktató) nem látja
    var h = '<h1>Iskolalovak terhelése</h1><p class="halvany kicsi">A szín automatikus a vezető keretéből (javasolt küszöbök): 🟢 50% alatt · 🟡 50–75% · 🟠 már csak 1 óra fér · 🔴 betelt, pihenőnap, vagy elfogyott a heti nap-keret. ' +
      (vez ? 'Itt állítod a keretet, a napi kivételt és a pihenőnapot.' : 'A keretet, a napi kivételt és a pihenőnapot a vezető és a vezető edző állítja; te csak látod.') + '</p>' + hetNav('terheleshet', het);
    h += '<div class="terheles-lista">';
    att.forEach(function (x) {
      var l = x.lo;
      h += '<section class="kartya terheles-lo" data-lo="' + esc(l.id) + '"><div class="sor-szet"><span class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong><br><span class="halvany kicsi">' +
        esc(L.LO_SZINTEK[l.lovasSzint] || '') + (sulyLathato && L.sulyhatarSzoveg(l) ? ' · <span class="lo-sulyhatar">' + esc(L.sulyhatarSzoveg(l)) + '</span>' : '') + '</span></span></span><span class="cimke ' + (x.munkanap > x.hetiMaxNap ? 'cimke-veszely' : 'cimke-semleges') + '">heti ' + x.hetiOra + ' óra · ' + x.munkanap + ' / ' + x.hetiMaxNap + ' nap</span></div>';
      h += '<div class="terheles-het" role="list">' + x.napok.map(function (n, i) {
        var sz = n.szin || { kod: 'zold', ok: '' };
        var cim = L.datumSzoveg(n.datum, true) + ': ' + (n.perc / 60) + ' / ' + n.maxOra + ' óra' + (n.kivetel != null ? ' (napi kivétel)' : '') + ' · ' + sz.ok;
        var belso = '<span class="tn-nap">' + NAP_ROVID[i] + '</span><b>' + (n.pihenonap ? 'P' : (n.perc / 60)) + (n.kivetel != null ? '<sup>*</sup>' : '') + '</b>';
        return vez ? '<button type="button" role="listitem" class="tn-cella szint-' + sz.kod + '" data-act="pihenocella" data-id="' + esc(l.id) + '" data-d="' + n.datum + '" title="' + esc(cim + ' · koppints: pihenőnap be/ki') + '" aria-label="' + esc(cim) + '" aria-pressed="' + n.pihenonap + '">' + belso + '</button>'
          : '<span role="listitem" class="tn-cella szint-' + sz.kod + '" title="' + esc(cim) + '" aria-label="' + esc(cim) + '">' + belso + '</span>';
      }).join('') + '</div>';
      if (vez) {
        h += '<form data-form="loterheles" data-id="' + esc(l.id) + '" class="mezok terheles-urlap">' +
          '<div><label for="tl-n-' + esc(l.id) + '">Heti max. nap</label><input id="tl-n-' + esc(l.id) + '" name="hetiMaxNap" type="number" min="0" max="7" step="1" value="' + esc(x.hetiMaxNap) + '"></div>' +
          '<div><label for="tl-o-' + esc(l.id) + '">Napi max. óra</label><input id="tl-o-' + esc(l.id) + '" name="maxNapiOra" type="number" min="0" max="8" step="0.5" value="' + esc(x.maxNapiOra) + '"></div>' +
          '<div><label for="tl-s-' + esc(l.id) + '">Kinek való</label><select id="tl-s-' + esc(l.id) + '" name="lovasSzint">' + opciok(Object.keys(L.LO_SZINTEK).map(function (k) { return { v: k, t: L.LO_SZINTEK[k] }; }), l.lovasSzint) + '</select></div>' +
          '<div style="align-self:end"><button class="gomb gomb-masod gomb-kicsi" type="submit">Keret mentése</button></div></form>' + kivetelResz(l);
      } else {
        h += '<p class="kicsi halvany">Keret: heti ' + x.hetiMaxNap + ' nap, napi ' + x.maxNapiOra + ' óra.</p>';
      }
      h += '</section>';
    });
    h += '</div>';
    if (vez) h += pihenoNezet() + allatorvosPanel();
    return h;
  }

  /* ---------- lovász napi lista (sablon) ---------- */
  function lovaszok() { return S.szemelyzet.filter(function (s) { return s.szerep === 'lovasz' && !s.torolve; }); }
  function rutinPanel(pipalhato) {
    var d = UI.rutinDatum || MA, ll = S.lovaszLista, vez = UI.szerep === 'vezeto';
    var h = '<section class="kartya rutin" id="rutin"><div class="sor-szet"><h2>Napi rutin</h2><span class="cimke cimke-semleges">' + esc(L.TARTASMODOK[ll.tartasmod] || '') + ' tartás</span></div>';
    if (vez) {
      h += '<div class="mezok" style="margin-bottom:8px"><div><label for="tm-v">Tartásmód (lovardánként)</label><select id="tm-v" data-chg="tartasmod">' +
        opciok(Object.keys(L.TARTASMODOK).map(function (k) { return { v: k, t: L.TARTASMODOK[k] }; }), ll.tartasmod) + '</select></div></div>';
      if (UI.tartasKerdes) {
        h += '<div class="figy-doboz" role="alertdialog" id="tartaskerdes"><p>' + esc(UI.tartasKerdes.szoveg) + '</p><div class="sor">' +
          '<button type="button" class="gomb gomb-kicsi" data-act="tartasdont" data-id="megtart">Megtartom az átírt sablont</button>' +
          '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="tartasdont" data-id="uj">Új alaplista (a régi elmentve)</button>' +
          '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="tartasdont" data-id="">Mégse</button></div></div>';
      }
      if (ll.elozoSablon) h += '<p class="kicsi"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="elozovissza">↺ Korábbi sablon visszahozása</button></p>';
    }
    h += fulek([['nap', 'Nap'], ['het', 'Hét'], ['ho', 'Hónap']], UI.rutinNezet, 'rutinnezet');
    if (UI.rutinNezet === 'het') return h + rutinHet(d) + '</section>';
    if (UI.rutinNezet === 'ho') return h + rutinHo(d) + '</section>';
    UI.rutinNezet = 'nap';
    var r = L.napiRutin(S, d);
    h += '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rutinnap" data-d="-1" aria-label="Előző nap">‹</button>' +
      '<input type="date" data-chg="rutindatum" value="' + esc(d) + '" aria-label="Nap" style="max-width:180px">' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rutinnap" data-d="1" aria-label="Következő nap">›</button></div>' +
      '<p class="halvany kicsi" style="text-align:center">' + esc(L.datumSzoveg(d, true)) + ' · ' + esc({ nap: 'a napi sablon (minden nap ismétlődik)', het: 'a hét ezen napjának sablonja (minden héten ismétlődik)', egyszeri: 'csak erre a napra módosított lista' }[r.forras]) + '</p>';
    h += '<div class="sor" style="justify-content:flex-end;margin-bottom:8px"><button type="button" class="gomb ' + (UI.rutinSzerk ? '' : 'gomb-masod ') + 'gomb-kicsi" data-act="rutinszerk" aria-pressed="' + !!UI.rutinSzerk + '">' + (UI.rutinSzerk ? '✓ Kész a szerkesztés' : '✎ Szerkesztés') + '</button></div>';
    if (UI.rutinSzerk) return h + rutinSzerkeszto(d, r) + '</section>';
    h += '<ul class="lista rutin-lista">' + r.sorok.map(function (s) {
      var lsz = s.lovaszId ? szemely(s.lovaszId).nev : '';
      var id = 'rp-' + s.id;
      return '<li class="rutin-sor' + (s.kesz ? ' kesz' : '') + '"><label class="pipa nagy-pipa' + (s.kesz ? ' kesz' : '') + '" for="' + id + '"><input type="checkbox" id="' + id + '" data-chg="rutinpipa" data-k="' + esc(s.id) + '"' + (s.kesz ? ' checked' : '') + (pipalhato ? '' : ' disabled') + '>' +
        '<span><strong>' + esc(s.ido || '–') + '</strong> ' + esc(s.cim) + (lsz ? '<br><span class="kicsi halvany">' + esc(lsz) + (s.szabadsagon ? ' · <span class="figy-szoveg">szabadságon!</span>' : '') + '</span>' : '') +
        (s.kesz ? '<br><span class="kicsi">kész ' + esc(s.kesz) + (s.keszNev ? ' · ' + esc(s.keszNev) : '') + '</span>' : '') + '</span></label></li>';
    }).join('') + '</ul>';
    return h + '</section>';
  }
  function rutinSzerkeszto(d, r) {
    var hk = UI.rutinHatokor || 'nap', nap = L.NAPNEVEK[L.hetNapja(d)];
    var h = '<div class="kicsi" style="margin-bottom:6px">Mire vonatkozzon a módosítás?</div>' + chipek('rutinhatokor', [{ v: 'nap', t: 'Minden napra (alap sablon)' }, { v: 'het', t: 'Minden ' + nap + 'ra' }, { v: 'egyszeri', t: 'Csak erre a napra' }], hk, 'Hatókör');
    if (hk !== 'nap' && (r.forras === hk)) h += '<p class="kicsi"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rutinvissza">↺ ' + (hk === 'het' ? 'Vissza az alap sablonra ezen a napon' : 'Egyszeri módosítás elvetése') + '</button></p>';
    var lista = hk === 'nap' ? S.lovaszLista.napSablon : hk === 'het' ? (S.lovaszLista.hetSablon[L.hetNapja(d)] || S.lovaszLista.napSablon) : (S.lovaszLista.kivetelek[d] || r.sorok);
    var lszOpc = [{ v: '', t: 'bárki' }].concat(lovaszok().map(function (s) { return { v: s.id, t: s.nev }; }), aktivSzemelyzet('apolo').map(function (s) { return { v: s.id, t: s.nev + ' (ápoló)' }; }));
    h += hibaDoboz(UI.rutinHiba) + '<p class="halvany kicsi">Húzd a sort a ⠿ fogónál, vagy használd a ▲▼ gombokat (telefonon ez a kényelmesebb).</p><ul class="lista rutin-szerk" id="rutin-szerk">' + lista.map(function (s, i) {
      return '<li class="rutin-sor szerk" data-sor="' + esc(s.id) + '"><form data-form="rutinsor" data-id="' + esc(s.id) + '" class="rutin-urlap">' +
        '<span class="fogo" draggable="true" title="Húzd a sort a helyére" aria-hidden="true">⠿</span>' +
        '<input name="ido" type="time" value="' + esc(s.ido) + '" aria-label="Időpont" class="rutin-ido">' +
        '<input name="cim" value="' + esc(s.cim) + '" maxlength="80" aria-label="Feladat" class="rutin-cim" required>' +
        '<select name="lovaszId" aria-label="Melyik lovász" class="rutin-lsz">' + opciok(lszOpc, s.lovaszId) + '</select>' +
        '<span class="rutin-gombok"><button type="button" class="gomb gomb-szellem gomb-kicsi nagy-gomb" data-act="rutinmozgat" data-id="' + esc(s.id) + '" data-d="-1" aria-label="Feljebb"' + (i === 0 ? ' disabled' : '') + '>▲</button>' +
        '<button type="button" class="gomb gomb-szellem gomb-kicsi nagy-gomb" data-act="rutinmozgat" data-id="' + esc(s.id) + '" data-d="1" aria-label="Lejjebb"' + (i === lista.length - 1 ? ' disabled' : '') + '>▼</button>' +
        '<button class="gomb gomb-masod gomb-kicsi nagy-gomb" type="submit" aria-label="Sor mentése">Mentés</button>' +
        '<button type="button" class="gomb gomb-veszely gomb-kicsi nagy-gomb" data-act="rutintorol" data-id="' + esc(s.id) + '" aria-label="Sor törlése">✕</button></span></form></li>';
    }).join('') + '</ul>';
    h += '<form data-form="rutinuj" class="rutin-urlap uj-sor"><input name="ido" type="time" aria-label="Új sor időpontja" class="rutin-ido"><input name="cim" maxlength="80" placeholder="Új feladat, pl. Itatók tisztítása" aria-label="Új feladat" class="rutin-cim" required>' +
      '<select name="lovaszId" aria-label="Melyik lovász" class="rutin-lsz">' + opciok(lszOpc, '') + '</select><button class="gomb nagy-gomb" type="submit">+ Új sor</button></form>';
    return h;
  }
  function rutinHet(d) {
    var h0 = L.hetfo(d), h = hetNav('rutinhet', h0) + '<div class="napok rutin-het">';
    for (var i = 0; i < 7; i++) {
      var nd = L.napHozzaad(h0, i), r = L.napiRutin(S, nd);
      h += '<div class="nap' + (nd === MA ? ' ma' : '') + '"><div class="sor-szet"><h3><a href="#" data-act="rutinnapra" data-d="' + nd + '">' + esc(L.datumSzoveg(nd, true)) + '</a></h3>' +
        (r.forras !== 'nap' ? '<span class="cimke cimke-info">' + (r.forras === 'het' ? 'heti sablon' : 'egyszeri') + '</span>' : '') + '</div><ul class="lista kicsi">' +
        r.sorok.map(function (s) { return '<li>' + esc((s.ido || '–') + ' ' + s.cim) + (s.lovaszId ? ' <span class="halvany">· ' + esc(szemely(s.lovaszId).nev) + '</span>' : '') + (s.kesz ? ' ✓' : '') + '</li>'; }).join('') + '</ul>' +
        szabadsagNapon(nd) + '</div>';
    }
    return h + '</div>';
  }
  function rutinHo(d) {
    var ho = d.slice(0, 7), elso = ho + '-01', h0 = L.hetfo(elso);
    var h = '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rutinho" data-d="-1" aria-label="Előző hónap">‹</button><strong>' + esc(ho.slice(0, 4) + '. ' + HO_NEV[+ho.slice(5) - 1]) + '</strong>' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="rutinho" data-d="1" aria-label="Következő hónap">›</button></div><div class="ho-racs rutin-ho">' +
      NAP_ROVID.map(function (n) { return '<span class="ho-fej">' + n + '</span>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var nd = L.napHozzaad(h0, i);
      if (i >= 35 && nd.slice(0, 7) !== ho) break;
      var r = L.napiRutin(S, nd), kesz = r.sorok.filter(function (s) { return s.kesz; }).length;
      var szab = (S.szabadsagok || []).filter(function (x) { return x.datum === nd && x.allapot !== 'elutasitva'; }).length;
      h += '<button type="button" class="ho-nap' + (nd.slice(0, 7) !== ho ? ' mas-ho' : '') + (nd === MA ? ' ma' : '') + '" data-act="rutinnapra" data-d="' + nd + '" aria-label="' + esc(L.datumSzoveg(nd, true)) + '">' +
        '<span>' + (+nd.slice(8)) + '</span><small>' + r.sorok.length + ' teendő' + (kesz ? ', ' + kesz + ' ✓' : '') + '</small>' + (r.forras !== 'nap' ? '<i class="jel-mod" title="módosított nap">●</i>' : '') + (szab ? '<i class="jel-szab" title="szabadság">🌴</i>' : '') + '</button>';
    }
    return h + '</div><p class="halvany kicsi">● módosított nap · 🌴 szabadság (kért vagy elfogadott). Egy napra koppintva a napi lista nyílik meg.</p>';
  }
  function szabadsagNapon(d) {
    var l = (S.szabadsagok || []).filter(function (x) { return x.datum === d && x.allapot === 'elfogadva'; });
    return l.length ? '<div class="kicsi figy-szoveg">🌴 ' + l.map(function (x) { return esc(szemely(x.lovaszId).nev); }).join(', ') + ' szabadságon</div>' : '';
  }
  var SZAB_ALLAPOT = { fuggo: ['cimke-figy', 'elfogadásra vár'], elfogadva: ['cimke-ok', 'elfogadva'], elutasitva: ['cimke-veszely', 'elutasítva'] };
  function szabadsagSor(x, dontheto) {
    var a = SZAB_ALLAPOT[x.allapot] || SZAB_ALLAPOT.fuggo, sz = szemely(L.szabadsagSzemely(x));
    return '<li class="sor-szet" data-szabadsag="' + esc(x.id) + '"><span><strong>' + esc(L.datumSzoveg(x.datum, true)) + (x.ig ? ' – ' + esc(L.datumSzoveg(x.ig, true)) : '') + '</strong> · ' + esc(sz.nev) +
      (sz.szerep ? ' <span class="halvany kicsi">(' + esc((SZEREPEK[sz.szerep] || '').toLowerCase()) + ')</span>' : '') + ' · ' + (x.tipus === 'elore' ? 'előre beírt szabadnap' : 'kérelem') +
      (x.megjegyzes ? ' <span class="halvany kicsi">– ' + esc(x.megjegyzes) + '</span>' : '') + szabadsagOraSzam(x, dontheto) + '</span><span class="sor"><span class="cimke ' + a[0] + '">' + a[1] + '</span>' +
      (dontheto && x.allapot === 'fuggo' ? '<button type="button" class="gomb gomb-kicsi" data-act="szabaddont" data-id="' + esc(x.id) + '" data-d="elfogadva">Elfogadom</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="szabaddont" data-id="' + esc(x.id) + '" data-d="elutasitva">Elutasítom</button>' : '') + '</span></li>';
  }
  /* BC-utánpótlás (5.): a vezető a döntés előtt látja, hány órát érint; elfogadáskor ezek automatikusan átadásra kerülnek. */
  function szabadsagOraSzam(x, dontheto) {
    if (!dontheto || x.allapot !== 'fuggo') return '';
    var n = L.szabadsagErintettOrak(S, x.id, most()).length;
    return n ? '<br><span class="kicsi figy-szoveg szab-orak">' + n + ' órát érint: elfogadáskor automatikusan átadásra kerülnek</span>' : '';
  }
  /* v6 / B4: minden dolgozó szabadsága egy helyen (oktató, lovász, ápoló, munkalovas). */
  function szabadsagVezeto() {
    var l = (S.szabadsagok || []).slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
    return '<section class="kartya" id="szabadsagok"><h2>Szabadságok (minden dolgozó)</h2><p class="halvany kicsi">Az elfogadott szabadság alatt az illetőnek nem osztható feladat, és oktatónál nem foglalható óra.</p>' + (l.length ? '<ul class="lista">' + l.map(function (x) { return szabadsagSor(x, true); }).join('') + '</ul>' : '<p class="ures">Nincs szabadság-kérés.</p>') + '</section>';
  }
  /* A bejelentkezett dolgozó személyzeti azonosítója (szabadság-kérelemhez). */
  function sajatSzemelyId() {
    return { lovasz: UI.lovaszId, oktato: UI.oktatoId, apolo: UI.apoloId, munkalovas: UI.munkalovasId }[UI.szerep] || '';
  }
  function szabadsagLovasz() {
    var en0 = sajatSzemelyId();
    var l = (S.szabadsagok || []).filter(function (x) { return L.szabadsagSzemely(x) === en0; }).sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
    return '<h1>Szabadság</h1><section class="kartya"><h2>Szabadnap kérése</h2><p class="halvany kicsi">Kérelmet küldhetsz, vagy előre beírhatod a szabadnapjaidat; mindkettőt a vezető fogadja el.</p>' + hibaDoboz(UI.szabHiba) +
      '<form data-form="szabadsag" class="mezok"><div><label for="sz-d">Nap (első nap)</label><input id="sz-d" name="datum" type="date" min="' + MA + '" value="' + MA + '" required></div>' +
      '<div><label for="sz-ig">Utolsó nap (ha több nap)</label><input id="sz-ig" name="ig" type="date" min="' + MA + '"></div>' +
      '<div><label for="sz-t">Fajta</label><select id="sz-t" name="tipus">' + opciok([{ v: 'kerelem', t: 'Kérelem' }, { v: 'elore', t: 'Előre beírt szabadnap' }]) + '</select></div>' +
      '<div class="mezo-teljes"><label for="sz-m">Megjegyzés (nem kötelező)</label><input id="sz-m" name="megjegyzes" maxlength="120"></div>' +
      '<div class="mezo-teljes"><button class="gomb nagy-gomb" type="submit">Elküldöm</button></div></form></section>' +
      '<section class="kartya"><h2>Kéréseim</h2>' + (l.length ? '<ul class="lista">' + l.map(function (x) { return szabadsagSor(x, false); }).join('') + '</ul>' : '<p class="ures">Még nincs kérésed.</p>') + '</section>';
  }

  /* ---------- pályák kezelése (vezető) ---------- */
  function palyaKezeloPanel() {
    var h = '<details class="kartya szerkeszto" id="palyakezelo"' + (UI.palyaKezNyitva ? ' open' : '') + '><summary><strong>Pályák kezelése</strong> <span class="halvany kicsi">(hozzáad, szerkeszt, lezár, megszüntet)</span></summary>' + hibaDoboz(UI.palyaHiba);
    var allo = L.lezartPalyanAllo(S, MA);
    if (allo.length) h += '<div class="figy-doboz" role="alert">⚠ Lezárt pályán álló órák / bejegyzések (javaslat: értesíteni kell őket): <ul>' + allo.map(function (x) {
      var t = x.tetel; return '<li>' + esc(x.palya.nev + ': ' + L.datumSzoveg(t.datum) + ' ' + t.kezdes + ' · ' + (t.nev || '')) + '</li>';
    }).join('') + '</ul></div>';
    S.palyak.forEach(function (p) {
      h += '<section class="kartya palya-kez" data-palya="' + esc(p.id) + '"><form data-form="palyament" data-id="' + esc(p.id) + '" class="mezok">' +
        '<div><label for="pk-n-' + esc(p.id) + '">Név</label><input id="pk-n-' + esc(p.id) + '" name="nev" value="' + esc(p.nev) + '" maxlength="40" required></div>' +
        '<div><label for="pk-k-' + esc(p.id) + '">Férőhely (lovas)</label><input id="pk-k-' + esc(p.id) + '" name="kapacitas" type="number" min="1" max="50" step="1" value="' + esc(p.kapacitas) + '" required></div>' +
        '<div class="mezo-teljes"><label class="pipa"><input type="checkbox" name="fedett"' + (p.fedett ? ' checked' : '') + '><span>Fedett pálya (rossz időben ide javasol átfoglalást)</span></label></div>' +
        '<div class="sor mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Mentés</button><button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="palyatorol" data-id="' + esc(p.id) + '">Megszüntetés</button></div></form>';
      (p.lezarasok || []).forEach(function (z) {
        h += '<div class="sor-szet kicsi lezaras"><span><span class="cimke szint-piros">lezárva</span> ' + esc(z.ok) + ' · ' + esc(L.datumSzoveg(z.tol)) + ' – ' + esc(L.datumSzoveg(z.ig)) + (z.tolIdo ? ', ' + esc(z.tolIdo + '–' + z.igIdo) : ', egész nap') + '</span>' +
          '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="lezarfelold" data-id="' + esc(p.id) + '" data-z="' + esc(z.id) + '">Feloldás</button></div>';
      });
      h += '<form data-form="palyalezar" data-id="' + esc(p.id) + '" class="mezok" style="margin-top:8px">' +
        '<div><label for="pz-o-' + esc(p.id) + '">Lezárás oka</label><select id="pz-o-' + esc(p.id) + '" name="ok">' + opciok(L.PALYA_LEZARAS_OKOK) + '</select></div>' +
        '<div><label for="pz-t-' + esc(p.id) + '">Mettől</label><input id="pz-t-' + esc(p.id) + '" name="tol" type="date" value="' + MA + '" required></div>' +
        '<div><label for="pz-i-' + esc(p.id) + '">Meddig</label><input id="pz-i-' + esc(p.id) + '" name="ig" type="date" value="' + MA + '" required></div>' +
        '<div><label for="pz-ot-' + esc(p.id) + '">Órától (üres: egész nap)</label><select id="pz-ot-' + esc(p.id) + '" name="tolIdo"><option value="">egész nap</option>' + idoOpciok('') + '</select></div>' +
        '<div><label for="pz-oi-' + esc(p.id) + '">Óráig</label><select id="pz-oi-' + esc(p.id) + '" name="igIdo"><option value="">egész nap</option>' + idoOpciokVeg('') + '</select></div>' +
        '<div style="align-self:end"><button class="gomb gomb-veszely gomb-kicsi" type="submit">Lezárás</button></div></form></section>';
    });
    h += '<section class="kartya"><h3>Új pálya</h3><form data-form="palyament" class="mezok"><div><label for="pk-uj-n">Név</label><input id="pk-uj-n" name="nev" maxlength="40" required placeholder="pl. Kis futtató"></div>' +
      '<div><label for="pk-uj-k">Férőhely (lovas)</label><input id="pk-uj-k" name="kapacitas" type="number" min="1" max="50" step="1" value="4" required></div>' +
      '<div style="align-self:end"><button class="gomb" type="submit">Pálya hozzáadása</button></div></form></section></details>';
    return h;
  }

  /* ---------- tanítványi meghívó (vezető vagy oktató) ---------- */
  function tanitvanyMeghivo() {
    var k = enV4();
    if (!k || (k !== 'vezeto' && k.indexOf('oktato:') !== 0)) return '';
    var sajat = (T.meghivok || []).filter(function (m) { return m.lovardaId === T.aktiv && ['tanulo', 'szulo', 'gyerek'].indexOf(m.szerep) >= 0 && (k === 'vezeto' || m.kuldo === k); }).slice(-5).reverse();
    var tip = UI.tmTipus || 'tanulo';
    var h = '<details class="kartya szerkeszto" id="tanmeghivo"' + (UI.tmNyitva ? ' open' : '') + '><summary><strong>Tanítvány meghívása</strong> <span class="halvany kicsi">(saját fiók az appban)</span></summary>' +
      (UI.tmHiba ? hibaDoboz([UI.tmHiba]) : '') + '<form data-form="tmeghivo" class="mezok">' +
      '<div><label for="tm-t">Kit hívsz meg?</label><select id="tm-t" name="szerep" data-chg="tmtipus">' + opciok([{ v: 'tanulo', t: 'Felnőtt tanítvány' }, { v: 'szulo', t: 'Kiskorú tanítvány szülője' }, { v: 'gyerek', t: 'Kiskorú tanítvány (gyerek fiók)' }], tip) + '</select></div>' +
      '<div><label for="tm-n">' + (tip === 'szulo' ? 'Szülő neve' : 'Név') + '</label><input id="tm-n" name="nev" maxlength="60" required></div>';
    if (tip === 'szulo') h += '<div><label for="tm-g">Gyerek neve</label><input id="tm-g" name="gyerekNev" maxlength="60" required></div>';
    if (tip === 'gyerek') h += '<div><label for="tm-gy">Melyik kiskorú tanítvány</label><select id="tm-gy" name="tanuloId">' + opciok(kiskoruTanulok().map(function (t) { return { v: t.id, t: t.nev }; })) + '</select></div>';
    h += '<div><label for="tm-e">E-mail</label><input id="tm-e" name="email" type="email" maxlength="80"></div><div><label for="tm-tel">Telefon</label><input id="tm-tel" name="telefon" type="tel" maxlength="30" placeholder="+36 30 000 0000"></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Meghívó küldése</button></div></form>';
    if (sajat.length) h += '<ul class="lista kicsi">' + sajat.map(function (m) {
      return '<li class="sor-szet"><span>' + esc(m.nev) + ' · ' + esc(L.MEGHIVO_SZEREP_NEV[m.szerep]) + (m.gyerekNev ? ' (gyerek: ' + esc(m.gyerekNev) + ')' : '') + '</span><span><code class="mh-kod">' + esc(m.kod) + '</code> ' +
        (m.felhasznalva ? '<span class="cimke cimke-ok">elfogadva</span>' : '<span class="cimke cimke-figy">függőben</span>') + '</span></li>';
    }).join('') + '</ul>';
    return h + '</details>';
  }

  /* ---------- nyilvános réteg (meghívó nélkül) ---------- */
  function nyilvanosNezet() {
    menuFulek('foglalo', 'kereso', 'nezet');
    var sz = { szoveg: UI.keresoSzoveg, oktatas: UI.keresoOktatas, szint: UI.keresoSzint };
    var lista = L.nyilvanosLovardak(T, sz);
    var h = '<div class="kartya" style="margin-top:16px;border-left:4px solid var(--sarga)"><strong>Nyilvános felület, meghívó nélkül.</strong> <span class="halvany">Lovardát kereshetsz és megnézheted, mit kínál. Időpontot foglalni és az óráidat látni a lovarda meghívója után tudsz (lent: „Meghívó elfogadása”).</span></div>' +
      '<h1>Lovarda-kereső</h1><form data-form="nyilvkereso" class="kartya mezok"><div><label for="ny-q">Név vagy település</label><input id="ny-q" name="szoveg" type="search" maxlength="60" value="' + esc(UI.keresoSzoveg) + '"></div>' +
      '<div><label for="ny-o">Oktatás</label><select id="ny-o" name="oktatas"><option value="">mindegy</option>' + opciok(Object.keys(L.OKTATAS_FAJTAK).map(function (k) { return { v: k, t: L.OKTATAS_FAJTAK[k] }; }), UI.keresoOktatas) + '</select></div>' +
      '<div><label for="ny-s">Szint</label><select id="ny-s" name="szint"><option value="">mindegy</option>' + opciok(Object.keys(L.ISKOLA_SZINTEK).map(function (k) { return { v: k, t: L.ISKOLA_SZINTEK[k] }; }), UI.keresoSzint) + '</select></div>' +
      '<div style="align-self:end"><button class="gomb" type="submit">Keresés</button></div></form>';
    h += '<section class="kartya"><h2>Térkép</h2>' + nyilvanosTerkep(lista) + '<p class="halvany kicsi">Vázlatos térkép (kitalált helyek); élesben valódi térkép lesz, a lovardák pontjával.</p></section>';
    h += '<div class="racs">' + (lista.length ? lista.map(function (x) {
      return '<button type="button" class="kartya lo-kartya" data-act="nyilvlv" data-id="' + esc(x.id) + '" aria-pressed="' + (UI.nyilvLv === x.id) + '"><span class="adat"><strong>' + esc(x.nev) + '</strong><br><span class="halvany kicsi">' + esc(x.varos) + ' · ' +
        esc(x.oktatas.map(function (o) { return L.OKTATAS_FAJTAK[o]; }).join(', ')) + '</span></span></button>';
    }).join('') : '<p class="ures">Nincs a keresésnek megfelelő lovarda.</p>') + '</div>';
    var v = lista.filter(function (x) { return x.id === UI.nyilvLv; })[0];
    if (v) h += ismertetoKartya(v);
    return h;
  }
  function nyilvanosTerkep(lista) {
    // vázlatos Magyarország-keret: hosszúság 16,1–22,9, szélesség 45,7–48,6
    var W = 320, H = 180, x = function (lng) { return ((lng - 16.1) / 6.8 * (W - 20) + 10).toFixed(1); }, y = function (lat) { return ((48.6 - lat) / 2.9 * (H - 20) + 10).toFixed(1); };
    var s = '<svg class="ny-terkep" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Lovardák vázlatos térképe">' +
      '<path class="ny-orszag" d="M14 70 L40 40 L90 30 L140 18 L200 14 L250 22 L300 30 L312 60 L300 95 L280 120 L250 150 L200 165 L150 168 L100 158 L60 140 L30 115 Z"></path>';
    lista.forEach(function (lv) {
      if (!(lv.lat > 0 && lv.lng > 0)) return;
      var jobb = +x(lv.lng) > W / 2;
      s += '<g class="ny-pont" data-act="nyilvlv" data-id="' + esc(lv.id) + '" tabindex="0" role="button" aria-label="' + esc(lv.nev) + '"><circle cx="' + x(lv.lng) + '" cy="' + y(lv.lat) + '" r="22" class="ny-erint"></circle><circle cx="' + x(lv.lng) + '" cy="' + y(lv.lat) + '" r="7" class="ny-potty"></circle>' +
        '<text x="' + (+x(lv.lng) + (jobb ? -11 : 11)) + '" y="' + (+y(lv.lat) + 5) + '"' + (jobb ? ' text-anchor="end"' : '') + '>' + esc(rovid(lv.nev, 18)) + '</text></g>';
    });
    return s + '</svg>';
  }
  function ismertetoKartya(v) {
    return '<section class="kartya ismerteto" id="ismerteto"><h2>' + esc(v.nev) + '</h2><p class="halvany">' + esc(v.varos + (v.cim ? ', ' + v.cim : '')) + '</p>' +
      (v.leiras ? '<p>' + esc(v.leiras) + '</p>' : '') +
      '<dl class="ism-lista"><dt>Elérhetőség</dt><dd>' + esc([v.telefon, v.email].filter(Boolean).join(' · ') || '–') + '</dd>' +
      '<dt>Nyitvatartás</dt><dd>' + esc(v.nyitvatartas || '–') + '</dd>' +
      '<dt>Tartásmód</dt><dd>' + esc(L.TARTASMODOK[v.tartasmod] || '–') + '</dd>' +
      '<dt>Bértartás</dt><dd>' + (v.berTartas.length ? '<ul class="lista">' + v.berTartas.map(function (b) { return '<li class="sor-szet"><span>' + esc(b.nev) + '</span><strong>' + esc(b.ar.toLocaleString('hu-HU')) + ' Ft / hó</strong></li>'; }).join('') + '</ul>' : 'nincs megadva') + '</dd>' +
      '<dt>Oktatás</dt><dd>' + esc(v.oktatas.map(function (o) { return L.OKTATAS_FAJTAK[o]; }).join(', ') || '–') + '</dd>' +
      '<dt>Szint</dt><dd>' + esc(v.szintek.map(function (o) { return L.ISKOLA_SZINTEK[o]; }).join(', ') || '–') + '</dd>' +
      '<dt>Oktatók</dt><dd>' + esc(v.oktatok.join(', ') || '–') + '</dd></dl></section>';
  }
  /* Vezető: a nyilvános adatlap kitöltése (javaslat: a vezető tölti ki a saját beállításaiból). */
  function ismertetoUrlap() {
    var i = S.ismerteto, bt = (i.berTartas || []).concat([{ nev: '', ar: '' }, { nev: '', ar: '' }]).slice(0, Math.max(3, (i.berTartas || []).length + 1));
    var h = '<h1>Nyilvános adatlap</h1><p class="halvany kicsi">Ezt látja a meghívó nélküli látogató a lovarda-keresőben (javaslat: a mezőket a vezető tölti ki). A tartásmód és az oktatók listája a lovarda beállításaiból jön.</p>' +
      hibaDoboz(UI.ismHiba) + '<form data-form="ismerteto" class="kartya mezok">' +
      '<div><label for="is-v">Település</label><input id="is-v" name="varos" maxlength="40" value="' + esc(i.varos) + '" required></div>' +
      '<div><label for="is-c">Cím</label><input id="is-c" name="cim" maxlength="80" value="' + esc(i.cim) + '"></div>' +
      '<div><label for="is-t">Telefon</label><input id="is-t" name="telefon" maxlength="30" value="' + esc(i.telefon) + '"></div>' +
      '<div><label for="is-e">E-mail</label><input id="is-e" name="email" type="email" maxlength="60" value="' + esc(i.email) + '"></div>' +
      '<div class="mezo-teljes"><label for="is-ny">Nyitvatartás</label><input id="is-ny" name="nyitvatartas" maxlength="80" value="' + esc(i.nyitvatartas) + '"></div>' +
      '<div class="mezo-teljes"><label for="is-l">Bemutatkozás</label><textarea id="is-l" name="leiras" maxlength="400">' + esc(i.leiras) + '</textarea></div>' +
      '<div><label for="is-lat">Térkép: szélesség</label><input id="is-lat" name="lat" type="number" step="0.01" min="45.7" max="48.6" value="' + esc(i.lat) + '"></div>' +
      '<div><label for="is-lng">Térkép: hosszúság</label><input id="is-lng" name="lng" type="number" step="0.01" min="16.1" max="22.9" value="' + esc(i.lng) + '"></div>' +
      '<div class="mezo-teljes"><label>Oktatás</label><div class="radio-sor">' + Object.keys(L.OKTATAS_FAJTAK).map(function (k) { return '<label><input type="checkbox" name="oktatas" value="' + k + '"' + (i.oktatas.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(L.OKTATAS_FAJTAK[k]) + '</label>'; }).join('') + '</div></div>' +
      '<div class="mezo-teljes"><label>Szint</label><div class="radio-sor">' + Object.keys(L.ISKOLA_SZINTEK).map(function (k) { return '<label><input type="checkbox" name="szintek" value="' + k + '"' + (i.szintek.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(L.ISKOLA_SZINTEK[k]) + '</label>'; }).join('') + '</div></div>' +
      '<div class="mezo-teljes"><label>Bértartási csomagok és árak (Ft / hó)</label>' + bt.map(function (b, n) {
        return '<div class="sor" style="margin-bottom:6px"><input name="btNev" maxlength="60" value="' + esc(b.nev) + '" aria-label="' + (n + 1) + '. csomag neve" placeholder="pl. Boxos bértartás" style="flex:2;min-width:150px">' +
          '<input name="btAr" type="number" min="0" max="10000000" step="1" value="' + esc(b.ar) + '" aria-label="' + (n + 1) + '. csomag ára" placeholder="Ft" style="flex:1;min-width:90px"></div>';
      }).join('') + '</div>' +
      '<div class="mezo-teljes"><label><input type="checkbox" name="nyilvanos"' + (i.nyilvanos !== false ? ' checked' : '') + '> Megjelenik a nyilvános keresőben</label></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Adatlap mentése</button></div></form>';
    var v = L.nyilvanosLovardak(T).filter(function (x) { return x.id === T.aktiv; })[0];
    return h + (v ? '<h2>Így látszik:</h2>' + ismertetoKartya(v) : '<p class="ures">Most nem jelenik meg a nyilvános keresőben.</p>');
  }

  /* =================== v5 – 1. ütem felület: szerepkör-menük, beállítások, tagok, bértartó, oktató, lovász, ápoló, munkalovas =================== */
  var UZENET_TIPUS = { rosszido: '☔ Rossz idő', utkozes: '⚠ Ütközés az ismétlődő foglalásban', napvege: '🌙 Ma kimaradt', visszajelzes: '📨 Óra utáni visszajelzés', atfoglalas: '↪ Átfoglalás',
                      palyalezaras: '🚧 Pálya lezárva', feladat: '📋 Feladat', atadas: '🔁 Óra-átadás', szabadsag: '🌴 Szabadság', lemondasidij: '💳 Lemondási díj', kontroll: '🩺 Kontroll',
                      // v6 / A4: vezetői egy soros értesítések
                      elmaradt: '⏰ Nem történt meg', almolas: '🧹 Almolás', jelzes: '🩺 Jelzés', kerelem: '✋ Kérelem', rendezetlen: '🧾 Rendezetlen óra' };
  /* 3. ütem / B1: a menü a logikában rögzített szerepkör-menüből és csoport-térképből jön (minden szerepkör csak a sajátját látja),
     és a héjba kerül: 1024 px fölött oldalsáv, alatta a „Menü” gombbal nyíló, csoportosított chipek. A nézet csak bejegyzi; a render rajzolja ki. */
  var MENU = null;
  function menuFulek(szerep, aktiv, act, db) { MENU = { szerep: szerep, aktiv: aktiv, act: act, db: db || {} }; return ''; }
  function menuHtml() {
    if (!MENU) return '';
    return L.menuCsoportok(MENU.szerep).map(function (c) {
      return '<div class="csoport"><h2 class="csoportcim">' + esc(c.cim) + '</h2><ul>' + c.tetelek.map(function (x) {
        var n = MENU.db[x[0]];
        return '<li><button type="button" data-act="' + MENU.act + '" data-ful="' + x[0] + '"' + (x[0] === MENU.aktiv ? ' aria-current="page"' : '') + ' title="' + esc(x[1]) + '"><span class="ik" aria-hidden="true">' + esc(x[1].charAt(0)) + '</span>' +
          '<span class="felirat">' + esc(x[1]) + '</span>' + (n ? '<span class="jelveny">' + n + '<span class="csak-olvaso"> nyitott</span></span>' : '') + '</button></li>';
      }).join('') + '</ul></div>';
    }).join('') + '<span class="terkoz"></span><button type="button" class="osszecsuk" data-act="menuzar" aria-expanded="' + !UI.menuZart + '" title="' + (UI.menuZart ? 'Menü kinyitása' : 'Menü összecsukása') + '"><span class="ik" aria-hidden="true">' + (UI.menuZart ? '»' : '«') + '</span><span class="felirat">' +
      (UI.menuZart ? 'Menü kinyitása' : 'Menü összecsukása') + '</span></button>';
  }
  function hejKirajzol() {
    var h = document.getElementById('hej'), g = document.getElementById('menugomb');
    h.classList.toggle('zart', !!UI.menuZart); h.classList.toggle('menu-nyitva', !!UI.menuNyitva);
    g.setAttribute('aria-expanded', String(!!UI.menuNyitva)); g.textContent = UI.menuNyitva ? 'Bezár' : 'Menü';
    document.getElementById('marka-nev').textContent = UI.szerep === 'foglalo' ? 'Lovarda Kezelő' : lovardaNev();
    document.getElementById('marka-nezet').textContent = SZEREPEK[UI.szerep] + ' · demó';
    document.getElementById('menu').innerHTML = menuHtml();
  }
  function menuben(szerep, ful) { return L.szerepMenu(szerep).some(function (x) { return x[0] === ful; }); }
  function aktivSzemelyzet(szerep) { return S.szemelyzet.filter(function (s) { return s.szerep === szerep && !s.torolve; }); }
  /* v6 / A4: a vezetői értesítésben nincs napi lista (az a Feladatok nézetben van); a „Teljes napi lista” lenyíló megszűnt. */
  function uzenetPanel(kulcs) {
    var l = L.uzenetekNekem(S, kulcs).slice(0, 8);
    if (!l.length) return '';
    var uj = L.uzenetekNekem(S, kulcs, true).length;
    return '<section class="kartya uzenetek" id="uzenetek"><div class="sor-szet"><h2>🔔 Értesítések' + (uj ? ' (' + uj + ' új)' : '') + '</h2>' +
      (uj ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="uzenetolvas">Mind olvasott</button>' : '') + '</div>' +
      '<ul class="lista">' + l.map(function (u) {
        // v6 / A4: a sürgős kiemelve, a rendeződött „rendezve” jelöléssel (nem tűnik el)
        return '<li class="uzenet' + (u.olvasva ? '' : ' uj') + (u.surgos ? ' surgos' : '') + (u.rendezve ? ' rendezve' : '') + '" data-tipus="' + esc(u.tipus) + '"><div class="kicsi halvany">' + esc(UZENET_TIPUS[u.tipus] || u.tipus) +
          (u.ido ? ' · ' + esc(idoSzoveg(u.ido)) : '') + (u.rendezve ? ' · ✓ rendezve' : '') + '</div><div class="uzenet-szoveg">' + esc(u.szoveg) + '</div></li>';
      }).join('') + '</ul></section>';
  }
  function idoOpciokVeg(ertek) {
    var l = [];
    for (var m = L.percbe(L.NYITVA.tol) + 30; m <= L.percbe(L.NYITVA.ig); m += 30) l.push(L.orara(m));
    return opciok(l, ertek);
  }
  function radiok(nev, lista, ertek) {
    return Object.keys(lista).map(function (k) {
      return '<label><input type="radio" name="' + nev + '" value="' + esc(k) + '"' + (k === ertek ? ' checked' : '') + '> ' + esc(lista[k]) + '</label>';
    }).join('');
  }

  /* ---------- 1.2 vezetői beállítások ---------- */
  function beallitasokNezet() {
    var b = S.beallitasok, ab = L.foglalasiAblak(S), c = L.alomCiklus(S);
    return '<h1>Beállítások</h1><p class="halvany kicsi">' + esc(lovardaNev()) + ' · ezeket csak a vezető (tulajdonos) állítja.</p>' + hibaDoboz(UI.beallHiba) +
      '<form data-form="beallitas" class="kartya mezok" id="beallitas-urlap">' +
      '<div><label for="be-at">Foglalás ettől</label><input id="be-at" name="ablakTol" type="time" value="' + esc(ab.tol) + '" required></div>' +
      '<div><label for="be-ai">Foglalás eddig</label><input id="be-ai" name="ablakIg" type="time" value="' + esc(ab.ig) + '" required></div>' +
      '<p class="mezo-teljes halvany kicsi">Ezen kívül nem foglalható óra és pálya (a tanítvány, a bértartó és az oktató sem tud ide foglalni).</p>' +
      '<div class="mezo-teljes"><label>Ki kihez foglalhat</label><div class="radio-sor">' + radiok('tanuloOktato', L.TANULO_OKTATO, b.tanuloOktato) + '</div></div>' +
      '<div class="mezo-teljes"><label>Lóbeosztás</label><div class="radio-sor">' + radiok('loBeosztas', L.LO_BEOSZTAS, b.loBeosztas) + '</div></div>' +
      '<div><label for="be-tr">Trágyaszedés (naponként)</label><input id="be-tr" name="alomTragya" type="number" min="1" max="60" step="1" value="' + esc(c.tragya) + '"></div>' +
      '<div><label for="be-cs">Teljes almolás-csere (naponként)</label><input id="be-cs" name="alomCsere" type="number" min="1" max="60" step="1" value="' + esc(c.csere) + '"></div>' +
      // v6 / A4: nap végi vezetői összegző nincs; helyette a két türelmi idő az egy soros értesítésekhez
      '<div><label for="be-rg">Elmaradt feladat jelzése (perc a határidő után)</label><input id="be-rg" name="routine_grace_minutes" type="number" min="0" max="720" step="5" value="' + esc(L.beallitas(S, 'routine_grace_minutes')) + '"></div>' +
      '<div><label for="be-sg">Rendezetlen óra jelzése (óra az óra vége után)</label><input id="be-sg" name="settlement_grace_hours" type="number" min="0" max="168" step="1" value="' + esc(L.beallitas(S, 'settlement_grace_hours')) + '"></div>' +
      '<p class="mezo-teljes halvany kicsi">Nap végi összegző nincs: csak arról kapsz egy soros értesítést, ami baj, vagy ami nem történt meg (0 = azonnal a határidőnél).</p>' +
      '<div><label for="be-lh">Lemondási határidő (óra az óra előtt)</label><input id="be-lh" name="lemondasiHatarOra" type="number" min="0" max="168" step="1" value="' + esc(L.beallitas(S, 'lemondasiHatarOra')) + '"></div>' +
      '<p class="mezo-teljes halvany kicsi">Ezen belül a tanítvány (kiskorúnál a szülő) is lemondhatja az órát az óra kezdetéig, de a bérlet-alkalom levonódik (alkalmi óránál a díj rendezendő tétel lesz, amit elengedhetsz); ezt a lemondás előtt látja.</p>' +
      '<div><label for="be-ah">Óra-átadás határideje (óra az óra előtt)</label><input id="be-ah" name="atadasHatarOra" type="number" min="0" max="168" step="1" value="' + esc(L.beallitas(S, 'atadasHatarOra')) + '"></div>' +
      '<div><label for="be-ra">Átvételi ablak határidő után (óra)</label><input id="be-ra" name="atadasRovidAblakOra" type="number" min="0" max="24" step="1" value="' + esc(L.beallitas(S, 'atadasRovidAblakOra')) + '"></div>' +
      '<div><label for="be-az">Átvételi ablak zárása (perc az óra előtt)</label><input id="be-az" name="atadasAblakZarasPerc" type="number" min="0" max="180" step="5" value="' + esc(L.beallitas(S, 'atadasAblakZarasPerc')) + '"></div>' +
      '<div><label for="be-ek">„Más készíti elő a lovat” opció</label><select id="be-ek" name="elokeszitesOpcio">' + opciok([{ v: 'igen', t: 'Van (a jelölt tanítványok kérhetik)' }, { v: 'nem', t: 'Nincs' }], L.beallitas(S, 'elokeszitesOpcio') ? 'igen' : 'nem') + '</select></div>' +
      '<div><label for="be-ep">Előkészítés ennyivel az óra előtt (perc)</label><input id="be-ep" name="elokeszitesElottePerc" type="number" min="0" max="180" step="5" value="' + esc(L.beallitas(S, 'elokeszitesElottePerc')) + '"></div>' +
      '<p class="mezo-teljes halvany kicsi">Ha az oktató átadásra tett óráját a határidőig senki nem veszi át, az app lemondja, a tanítványnak (szülőnek) bocsánatkérő üzenetet és új időpont-ajánlatot küld; a bérlet-alkalom nem fogy; hozzád nem jön döntésre, csak tájékoztatást kapsz róla. Ha az átadás már a határidő után indul, a kollégáknak még az átvételi ablak jár (ha az óráig ennél kevesebb van hátra, a hátralévő idő fele), de legkésőbb a beállított perccel az óra előtt zárul. Ha egyetlen oktató sem szabad, az app azonnal lemondja, és erről is tájékoztatást kapsz.</p>' +
      '<p class="mezo-teljes halvany kicsi">A nap végi összegző a vezetőnek csak a kivételt küldi: lejárt rutin, egészségügyi jelzés, el nem fogadott kérelem, rendezetlen óra. A teljes napi lista az értesítésből kattintásra nyílik. A lovász a saját ki nem pipált feladatait kapja.</p>' +
      '<div class="mezo-teljes"><label for="be-vs">Óra utáni visszajelzés sablonja</label><textarea id="be-vs" name="visszajelzesSablon" maxlength="400">' + esc(b.visszajelzesSablon) + '</textarea>' +
      '<span class="halvany kicsi">Behelyettesítődik: {megszolitas}, {nev}, {datum}, {gyakorolt}, {figyeljen}, {oktato}</span></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Beállítások mentése</button></div></form>';
  }
  /* ---------- 1.2 rossz idő egy gombbal ---------- */
  function rosszIdoPanel() {
    // v6 / C1: általános „Pálya lezárása”, választható okkal; az értesítés és az átfoglalás-javaslat változatlan
    var h = '<section class="kartya" id="rosszido"><h2>🚧 Pálya lezárása</h2><p class="halvany kicsi">Egy gombbal lezárja a pályát a megadott órákra; az érintettek értesítést kapnak, és ha van szabad fedett pálya, átfoglalást javasol.</p>' +
      hibaDoboz(UI.rosszHiba) + '<form data-form="rosszido" class="mezok">' +
      '<div><label for="ri-ok">Ok</label><select id="ri-ok" name="okKod">' + opciok(Object.keys(L.LEZARAS_OKOK).map(function (k) { return { v: k, t: L.LEZARAS_OKOK[k] }; }), 'rosszido') + '</select></div>' +
      '<div><label for="ri-sz">Részletek (egyéb oknál kötelező)</label><input id="ri-sz" name="okSzoveg" maxlength="60" placeholder="pl. kerítésjavítás"></div>' +
      '<div><label for="ri-p">Pálya</label><select id="ri-p" name="palyaId">' + opciok(S.palyak.map(function (p) { return { v: p.id, t: p.nev + (p.fedett ? ' (fedett)' : '') }; }), (S.palyak.filter(function (p) { return !p.fedett; })[0] || {}).id) + '</select></div>' +
      '<div><label for="ri-d">Nap</label><input id="ri-d" name="datum" type="date" min="' + MA + '" value="' + MA + '" required></div>' +
      '<div><label for="ri-t">Ettől</label><select id="ri-t" name="tolIdo">' + idoOpciok('14:00') + '</select></div>' +
      '<div><label for="ri-i">Eddig</label><select id="ri-i" name="igIdo">' + idoOpciokVeg('18:00') + '</select></div>' +
      '<div class="mezo-teljes"><button class="gomb gomb-veszely" type="submit">Lezárás és értesítés</button></div></form>';
    var r = UI.rosszEredmeny;
    if (r) {
      h += '<div class="rossz-eredmeny" role="status"><p><strong>' + r.db + ' érintett óra / foglalás</strong> értesítve.</p>' + (r.sorok.length ? '<ul class="lista">' + r.sorok.map(function (x) {
        var t = L.keres(S.foglalasok, x.id) || L.keres(S.palyaNaplo, x.id);
        if (!t) return '';
        return '<li class="sor-szet"><span>' + esc(L.datumSzoveg(t.datum) + ' ' + t.kezdes + ' · ' + (t.nev || '') + ' · ' + palya(t.palyaId).nev) + '</span>' +
          (x.javaslat && t.palyaId !== x.javaslat ? '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="atfoglal" data-id="' + esc(x.id) + '" data-p="' + esc(x.javaslat) + '">Átteszem: ' + esc(palya(x.javaslat).nev) + '</button>' :
            t.palyaId === x.javaslat ? '<span class="cimke cimke-ok">átfoglalva</span>' : '<span class="cimke cimke-figy">nincs szabad fedett pálya</span>') + '</li>';
      }).join('') + '</ul>' : '') + '</div>';
    }
    return h + '</section>';
  }

  /* ---------- 1.1 tagok: módosítás, tiltás, törlés (adatvédelem: másik lovardáról semmi nem látszik) ---------- */
  function tagokNezet() {
    var sorok = L.tagokLista(T, T.aktiv), csop = {}, rend = [];
    sorok.forEach(function (x) { if (!csop[x.szemelyId]) { csop[x.szemelyId] = []; rend.push(x.szemelyId); } csop[x.szemelyId].push(x); });
    var h = '<section class="kartya" id="tagok"><h1>Tagok · ' + esc(lovardaNev()) + '</h1><p class="halvany kicsi">A tiltott tag nem tud belépni és foglalni, amíg a tiltást vissza nem vonod. A törlés csak ebből a lovardából vesz ki.</p>' +
      (UI.tagHiba ? hibaDoboz([UI.tagHiba]) : '') + '<ul class="lista">';
    rend.forEach(function (id) {
      var l = csop[id], x = l[0], admin = l.some(function (y) { return y.szerep === 'admin'; }), tilt = l.some(function (y) { return y.tiltva; });
      var okt = l.filter(function (y) { return y.szerep === 'oktato'; })[0];
      h += '<li class="tag-sor" data-szemely="' + esc(id) + '"><div class="sor-szet"><span><strong class="tag-nev">' + esc(x.nev) + '</strong><br><span class="halvany kicsi">' +
        esc(l.map(function (y) { return SZEREPEK[y.szerep] || y.szerep; }).join(', ')) + (x.telefon ? ' · ' + esc(x.telefon) : '') + (x.email ? ' · ' + esc(x.email) : '') + '</span></span><span class="sor">' +
        (tilt ? '<span class="cimke cimke-veszely">tiltva</span>' : '') + (okt && okt.vezetoEdzo ? '<span class="cimke cimke-info">vezető edző</span>' : '') + '</span></div>';
      if (!admin) {
        h += '<div class="sor tag-gombok"><button type="button" class="gomb gomb-masod gomb-kicsi" data-act="tagszerk" data-id="' + esc(id) + '">Módosítás</button>' +
          '<button type="button" class="gomb gomb-kicsi ' + (tilt ? 'gomb-masod' : 'gomb-veszely') + '" data-act="tagtilt" data-id="' + esc(id) + '" data-be="' + (tilt ? '0' : '1') + '">' + (tilt ? 'Tiltás visszavonása' : 'Tiltás') + '</button>' +
          '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="tagtorol" data-id="' + esc(id) + '">Törlés</button></div>';
        if (UI.tagSzerk === id) {
          h += '<form data-form="tagmod" data-id="' + esc(id) + '" class="mezok" style="margin-top:8px"><div><label for="tg-n">Név</label><input id="tg-n" name="nev" maxlength="60" value="' + esc(x.nev) + '" required></div>' +
            '<div><label for="tg-t">Telefon</label><input id="tg-t" name="telefon" type="tel" maxlength="30" value="' + esc(x.telefon) + '"></div>' +
            (okt ? '<div class="mezo-teljes"><label class="pipa"><input type="checkbox" name="vezetoEdzo"' + (okt.vezetoEdzo ? ' checked' : '') + '><span>Vezető edző (az iskolalovak terhelését is módosíthatja)</span></label></div>' : '') +
            '<div class="sor mezo-teljes"><button class="gomb gomb-kicsi" type="submit">Mentés</button><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="tagmegse">Mégse</button></div></form>';
        }
      }
      h += '</li>';
    });
    return h + '</ul></section>';
  }

  /* ---------- 1.3 bértartó: kép, takarmány, kérések, ismétlődő foglalások ---------- */
  function bertoFotoResz(l) {
    return '<div class="sor berto-foto" style="margin-top:8px"><label class="gomb gomb-masod gomb-kicsi" for="bf-' + esc(l.id) + '">📷 ' + (biztosFoto(l.foto) ? 'Kép cseréje' : 'Kép feltöltése') + '</label>' +
      '<input id="bf-' + esc(l.id) + '" type="file" accept="image/*" data-chg="bertofoto" data-id="' + esc(l.id) + '" class="rejtett-fajl">' +
      (biztosFoto(l.foto) ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="bertofototorol" data-id="' + esc(l.id) + '">Kép törlése</button>' : '') +
      '<span class="halvany kicsi">1 kép a lovadról (az új felülírja a régit)</span></div>';
  }
  function bertoTakarmanyUrlap(l) {
    var sorok = (S.takarmany[l.id] || []).map(function (r) { return r; });
    for (var i = 0; i < (UI.takUjSor[l.id] || 0); i++) sorok.push({ kategoria: 'kiegeszito', kiegFajta: 'vitamin', fajta: '', egyseg: 'adag', reggel: '', delben: '', este: '' });
    var h = '<h3>Takarmány és kiegészítők</h3><p class="halvany kicsi">Mennyit kap etetésenként (reggel / délben / este). A lovász a napi listáján látja és kipipálja.</p>' +
      hibaDoboz(UI.takHiba[l.id]) + '<form data-form="bertotakarmany" data-id="' + esc(l.id) + '" class="tak-urlap">';
    sorok.forEach(function (r, i) {
      var id = 'bt-' + l.id + '-' + i;
      h += '<div class="tak-sor mezok" data-i="' + i + '">' +
        '<div><label for="' + id + '-k">Fajta</label><select id="' + id + '-k" name="kategoria">' + opciok(Object.keys(L.TAKARMANY_KATEGORIAK).map(function (k) { return { v: k, t: L.TAKARMANY_KATEGORIAK[k] }; }), r.kategoria || (r.fajta === 'Széna' ? 'szalas' : 'abrak')) + '</select></div>' +
        '<div><label for="' + id + '-kf">Kiegészítőnél</label><select id="' + id + '-kf" name="kiegFajta">' + opciok(Object.keys(L.KIEG_FAJTAK).map(function (k) { return { v: k, t: L.KIEG_FAJTAK[k] }; }), r.kiegFajta || 'vitamin') + '</select></div>' +
        '<div><label for="' + id + '-f">Megnevezés</label><input id="' + id + '-f" name="fajta" maxlength="40" value="' + esc(r.fajta) + '" placeholder="pl. ízületvédő por"></div>' +
        '<div><label for="' + id + '-e">Egység</label><input id="' + id + '-e" name="egyseg" maxlength="12" value="' + esc(r.egyseg) + '"></div>' +
        L.ETKEZESEK.map(function (e) { return '<div><label for="' + id + '-' + e.kulcs + '">' + esc(e.nev) + '</label><input id="' + id + '-' + e.kulcs + '" name="' + e.kulcs + '" type="number" min="0" max="50" step="0.1" value="' + esc(r[e.kulcs] === 0 ? '0' : r[e.kulcs]) + '"></div>'; }).join('') +
        '<div style="align-self:end"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="taksortorol" data-id="' + esc(l.id) + '" data-i="' + i + '" aria-label="Sor törlése">✕</button></div></div>';
    });
    return h + '<div class="sor"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="takujsor" data-id="' + esc(l.id) + '">+ Új sor (pl. táp, vitamin, ízületvédő, gyógyszer)</button>' +
      '<button class="gomb gomb-masod gomb-kicsi" type="submit">Takarmány mentése</button></div></form>';
  }
  function bertoKeresek(l) {
    var lista = (S.bertoKeresek || []).filter(function (k) { return k.loId === l.id; });
    var h = '<h3>Kérések a lovásznak</h3><p class="halvany kicsi">Egyszeri (egy napra) vagy rendszeres (minden napra). A lovász listáján pipálható; itt látod, hogy ma megvolt-e.</p>' + hibaDoboz(UI.bkHiba[l.id]);
    h += lista.length ? '<ul class="lista keres-lista">' + lista.map(function (k) {
      var a = L.bertoKeresAllapot(S, k.id, MA), mai = k.rendszeres ? (!k.tol || k.tol <= MA) : k.datum === MA;
      return '<li class="sor-szet keres-sor" data-keres="' + esc(k.id) + '"><span><strong>' + esc(k.szoveg) + '</strong><br><span class="halvany kicsi">' + (k.rendszeres ? 'rendszeres, minden nap' : 'egyszeri: ' + esc(L.datumSzoveg(k.datum, true))) + (k.ido ? ' · ' + esc(k.ido) : '') + '</span></span><span class="sor">' +
        (mai ? (a ? '<span class="cimke cimke-ok keres-kesz">✓ ma megvolt ' + esc(a.ido) + (a.nev ? ' · ' + esc(a.nev) : '') + '</span>' : '<span class="cimke cimke-semleges">ma még nem</span>') : '') +
        '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="kerestorol" data-id="' + esc(k.id) + '" aria-label="Kérés törlése">✕</button></span></li>';
    }).join('') + '</ul>' : '<p class="ures">Még nincs kérésed.</p>';
    return h + '<form data-form="bertokeres" data-id="' + esc(l.id) + '" class="mezok"><div class="mezo-teljes"><label for="bk-sz-' + esc(l.id) + '">Kérés</label><input id="bk-sz-' + esc(l.id) + '" name="szoveg" maxlength="120" required placeholder="pl. takaró le, lábvédő fel a karámhoz"></div>' +
      '<div><label for="bk-i-' + esc(l.id) + '">Időpont (nem kötelező)</label><input id="bk-i-' + esc(l.id) + '" name="ido" type="time"></div>' +
      '<div><label for="bk-d-' + esc(l.id) + '">Nap (rendszeresnél: ettől)</label><input id="bk-d-' + esc(l.id) + '" name="datum" type="date" min="' + MA + '" value="' + MA + '"></div>' +
      '<div class="mezo-teljes"><label class="pipa"><input type="checkbox" name="rendszeres"><span>Rendszeres kérés (minden nap)</span></label></div>' +
      '<div class="mezo-teljes"><button class="gomb gomb-masod gomb-kicsi" type="submit">Kérés hozzáadása</button></div></form>';
  }
  function bertoSorozatok() {
    var k = en(), lista = (S.sorozatok || []).filter(function (s) { return s.gazda === k && !s.lemondva; });
    if (!lista.length) return '';
    return '<section class="kartya" id="sorozataim"><h2>Ismétlődő foglalásaim</h2><ul class="lista">' + lista.map(function (s) {
      var alk = L.sorozatAlkalmai(S, s.id, MA), utk = alk.filter(function (e) { return e.utkozes; });
      return '<li class="sorozat" data-sorozat="' + esc(s.id) + '"><div class="sor-szet"><span><strong>' + esc(s.napok.map(function (n) { return NAP_ROVID[n]; }).join(', ') + ' ' + s.minta.kezdes) + '</strong> · ' + esc(palya(s.minta.palyaId).nev) +
        ' · ' + esc(lo(s.minta.loId).nev) + '<br><span class="halvany kicsi">' + esc(L.datumSzoveg(s.tol)) + ' – ' + esc(L.datumSzoveg(s.ig)) + ' · még ' + alk.length + ' alkalom</span></span>' +
        '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="sorozattorol" data-id="' + esc(s.id) + '">Lemondás</button></div>' +
        (utk.length ? '<ul class="kicsi">' + utk.map(function (e) { return '<li class="figy-szoveg utkozes">⚠ ' + esc(L.datumSzoveg(e.datum, true) + ' ' + e.kezdes + ': ' + e.utkozes[0]) + '</li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('') + '</ul></section>';
  }

  /* ---------- 1.4 oktató: adatlap, bérlet-sorszám, ló-választás, gyors pipa, visszajelzés ---------- */
  /* v6 / A1 (vezető): 18 év alatt kötelező a gondviselő; nagykorúvá váláskor egy kapcsolóval átadható a fiók. */
  /* A-utánpótlás: a vezető (adatkezelő) is javíthatja a kiskorú adatait; minden módosítás naplózva. */
  function gyerekAdatVezetoResz(t) {
    if (enV4() !== 'vezeto' || !t.kiskoru) return '';
    var nl = L.gyerekAdatNaplo(S, t.id).slice(-5).reverse();
    return '<section class="kartya" id="gyerek-adatok-vezeto"><h2>A gyerek adatai</h2><p class="halvany kicsi">Ezeket a szülő adja meg; elírást a vezető is javíthat. A vezető módosítása naplózva van.</p>' +
      hibaDoboz(UI.gyHiba ? [UI.gyHiba] : []) + '<form data-form="gyerekadat" data-id="' + esc(t.id) + '"><div class="mezok">' +
      '<div><label for="gyv-n">Név</label><input id="gyv-n" name="nev" maxlength="60" required value="' + esc(t.nev) + '"></div>' +
      '<div><label for="gyv-t">Saját telefonja (nem kötelező)</label><input id="gyv-t" name="telefon" type="tel" maxlength="30" value="' + esc(t.telefon || '') + '"></div>' +
      '<div class="mezo-teljes"><label for="gyv-e">Egészségügyi megjegyzés</label><textarea id="gyv-e" name="egeszseg" maxlength="300">' + esc(t.egeszseg || '') + '</textarea></div>' +
      '</div><button class="gomb gomb-masod" type="submit">Javítás mentése</button></form>' +
      (nl.length ? '<h3>Vezetői módosítások</h3><ul class="lista adatmod-naplo">' + nl.map(function (n) {
        return '<li class="kicsi">' + esc(String(n.ido || '').replace('T', ' ').slice(0, 16)) + ' · a vezető módosította: ' + esc(n.mezok.join(', ')) + '</li>';
      }).join('') + '</ul>' : '') + '</section>';
  }
  function gondviseloResz(t) {
    if (enV4() !== 'vezeto') return '';
    var h = '<section class="kartya" id="gondviselo-resz"><h2>Gondviselő</h2>';
    if (t.kiskoru) {
      var gy = L.gondviseloGyerekei(S, t.gondviseloId).filter(function (x) { return x.id !== t.id; });
      h += '<p class="kicsi">Kiskorú: a foglalást, a lemondást, a rendezést és a fizetést a szülő intézi' + (gy.length ? ' (ugyanő a szülője: ' + esc(gy.map(function (x) { return x.nev; }).join(', ')) + ')' : '') + '.</p>' +
        hibaDoboz(UI.atHiba ? [UI.atHiba] : []) +
        '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="fiokatad" data-id="' + esc(t.id) + '">Nagykorú lett: a fiók átadása neki</button>';
    } else {
      var gl = S.gondviselok || [];
      h += '<details class="kiskoru-jelol"' + (UI.kkHiba ? ' open' : '') + '><summary class="kicsi">Kiskorú (18 év alatti) tanítvány? Gondviselő megadása</summary>' + hibaDoboz(UI.kkHiba ? [UI.kkHiba] : []) +
        '<form data-form="kiskoru" data-id="' + esc(t.id) + '"><div class="mezok">' +
        (gl.length ? '<div class="mezo-teljes"><label for="kk-g">Meglévő szülő</label><select id="kk-g" name="gondviseloId"><option value="">Új szülő (lent)</option>' + opciok(gl.map(function (g) { return { v: g.id, t: g.nev + ' · ' + g.telefon }; }), '') + '</select></div>' : '') +
        '<div><label for="kk-n">Szülő neve</label><input id="kk-n" name="nev" maxlength="60"></div>' +
        '<div><label for="kk-t">Szülő telefonja</label><input id="kk-t" name="telefon" type="tel" maxlength="30"></div>' +
        '<div><label for="kk-e">Szülő e-mail címe</label><input id="kk-e" name="email" type="email" maxlength="80"></div>' +
        '</div><button class="gomb gomb-masod gomb-kicsi" type="submit">Kiskorúnak jelölöm</button></form></details>';
    }
    return h + '</section>';
  }
  function tanuloAdatlapResz(t) {
    var ad = L.tanuloAdatlapAdat(S, t.id, enV4(), most());
    var h = '<section class="kartya adatlap" id="tanulo-adatlap"><h2>Adatlap</h2><dl class="ism-lista">' +
      '<dt>Mióta jár</dt><dd>' + (ad.mioJar ? esc(L.datumSzoveg(ad.mioJar) + ' ' + ad.mioJar.slice(0, 4)) : '–') + '</dd>' +
      '<dt>Alkalmak</dt><dd class="alkalom-db">' + ad.alkalom + ' megtartott óra (a következő a ' + (ad.alkalom + 1) + '. alkalom)</dd>' +
      (ad.szulo ? '<dt>Szülő (vészhelyzeti kontakt)</dt><dd class="gondviselo-kontakt">' + esc(ad.szulo.nev || '–') + (ad.szulo.telefon ? ' · <a href="tel:' + esc(ad.szulo.telefon.replace(/\s/g, '')) + '">' + esc(ad.szulo.telefon) + '</a>' : '') +
        (ad.szulo.email ? ' · ' + esc(ad.szulo.email) : '') + '</dd>' : '') +
      '<dt>Fizetés</dt><dd class="fizetes-mod">' + (ad.berlet ? 'Bérletes: ' + esc(ad.berlet.berlet.nev) + ' (' + ad.berlet.felhasznalt + ' / ' + ad.berlet.osszes + ' felhasználva)' : 'Alkalmanként fizet') + '</dd>' +
      (ad.egeszsegLathato ? '<dt>Egészségügyi megjegyzés</dt><dd class="egeszseg">' + (ad.egeszseg ? '⚕ ' + esc(ad.egeszseg) : '–') + '</dd>' : '') + '</dl>' +
      (ad.egeszsegLathato ? '' : '<p class="halvany kicsi">Az egészségügyi megjegyzést csak a tanítvány saját oktatója és a vezető látja.</p>') +
      '<h3>A korábbi 5 edzés anyaga</h3>' + (ad.utolso5.length ? '<ol class="lista utolso5">' + ad.utolso5.map(function (n) {
        return '<li><strong>' + esc(n.focel) + '</strong> <span class="halvany kicsi">· ' + esc(L.datumSzoveg(n.datum)) + ' · ' + esc(szemely(n.oktatoId).nev) + '</span>' + (n.megjegyzes ? '<div class="kicsi">' + esc(n.megjegyzes) + '</div>' : '') + '</li>';
      }).join('') + '</ol>' : '<p class="ures">Még nincs edzés-bejegyzés.</p>') + '</section>';
    return h;
  }
  function oraExtrak(f) {
    var k = enV4(), m = most(), h = '';
    var bs = L.berletSorszamTerv(S, f, m);
    if (bs) h += '<span class="cimke cimke-info berlet-sorszam">bérlet: ' + bs.sorszam + (bs.osszes ? ' / ' + bs.osszes : '') + '. alkalom (' + (bs.volt ? 'volt' : bs.rendezetlen ? 'rendezésre vár' : 'lesz') + ')</span>';
    if (L.oraLoJog(S, k, f) && L.lemondhatoE(f, m)) {
      /* A-utánpótlás: a meglévő óra lócseréjénél is ugyanaz a szabály, mint az új óránál: a tiltott (pihenő, állatorvos,
         jelzés, plafon) ló csak felülbírálással, kötelező okkal, naplózva; foglalt ló soha. */
      var lvf = L.loValasztoLista(S, f, k, f.id), fbv = UI.loCsereFb && UI.loCsereFb.fid === f.id ? UI.loCsereFb : null;
      h += '<label class="kicsi ora-lo">Ló: <select data-chg="oralo" data-id="' + esc(f.id) + '" aria-label="Ló ehhez az órához: ' + esc(f.nev) + '" style="width:auto">' +
        lvf.lovak.map(function (x) {
          var sel = fbv ? x.lo.id === fbv.loId : x.lo.id === f.loId;
          var mehet = x.lo.id === f.loId || x.valaszthato || x.felulirhato;
          var sz = x.lo.id === f.loId || x.valaszthato ? '' : (x.felulirhato ? ' – csak felülbírálással: ' : ' – ') + x.ok;
          return '<option value="' + esc(x.lo.id) + '"' + (sel ? ' selected' : '') + (mehet ? '' : ' disabled') + '>' + esc(x.lo.nev + sz + (x.figyelmeztetes ? ' · 🟡 étvágytalanság jelezve' : '')) + '</option>';
        }).join('') + '</select></label>';
      if (fbv) {
        var fx = lvf.lovak.filter(function (x) { return x.lo.id === fbv.loId; })[0];
        h += '<form data-form="locserefb" data-id="' + esc(f.id) + '" class="locsere-fb mezok" style="width:100%"><div class="mezo-teljes figy-doboz" role="alert">🔴 ' + esc(lo(fbv.loId).nev + ': ' + (fx ? fx.ok : '') + '.') + ' Csak felülbírálással, okkal: a döntés a naplóba kerül.</div>' +
          hibaDoboz(fbv.hiba ? [fbv.hiba] : []) +
          '<div class="mezo-teljes"><label for="lcf-' + esc(f.id) + '" class="kicsi">A felülbírálás oka (naplózzuk)</label><input id="lcf-' + esc(f.id) + '" name="indok" maxlength="200" placeholder="pl. az állatorvos ma délben engedte könnyű munkára"></div>' +
          '<div class="sor mezo-teljes"><button class="gomb gomb-kicsi" type="submit">Felülbírálom, ezt a lovat kérem</button><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="locseremegse">Mégse</button></div></form>';
      } else {
        var akt = lvf.lovak.filter(function (x) { return x.lo.id === f.loId; })[0];
        if (akt && akt.figyelmeztetes) h += '<span class="cimke cimke-figy etvagy-figy">🟡 ' + esc(akt.figyelmeztetes) + '</span>';
      }
    }
    var lezajlott = L.mostPerc(m) >= L.oraVegePerc(f);
    if (k === 'oktato:' + f.oktatoId && lezajlott && f.allapot !== 'lemondva') {
      if (!(f.igazolas || {}).oktato) h += zarasVjMezo(f) + '<button type="button" class="gomb gomb-kicsi gyors-pipa" data-act="v4igazol" data-id="' + esc(f.id) + '">✓ Megvolt</button>';
      if (!f.visszajelzes) h += '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="vjkuld" data-id="' + esc(f.id) + '">📨 Visszajelzés</button><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="vjnyit" data-id="' + esc(f.id) + '" aria-label="Visszajelzés szerkesztése">✎</button>';
      else h += '<span class="cimke cimke-ok vj-kesz">✓ visszajelzés elküldve</span>';
    }
    if (UI.vjFid === f.id && !f.visszajelzes) h += visszajelzesUrlap(f);
    return h ? '<div class="sor ora-extra">' + h + '</div>' : '';
  }
  function visszajelzesUrlap(f) {
    var a = L.visszajelzesAlap(S, f), t = tanulo(f.tanuloId) || {};
    return '<form data-form="visszajelzes" data-id="' + esc(f.id) + '" class="vj-urlap mezok" style="width:100%"><div class="mezo-teljes"><label for="vj-gy">Mit gyakoroltatok</label><input id="vj-gy" name="gyakorolt" maxlength="120" value="' + esc(a.gyakorolt) + '" required></div>' +
      '<div class="mezo-teljes"><label for="vj-fi">Mire figyeljen</label><input id="vj-fi" name="figyeljen" maxlength="200" value="' + esc(a.figyeljen) + '"></div>' +
      '<div class="mezo-teljes"><label for="vj-sz">Saját szöveg (ha üres: a sablon)</label><textarea id="vj-sz" name="szoveg" maxlength="600" placeholder="' + esc(L.visszajelzesSzoveg(S, f, a.gyakorolt, a.figyeljen)) + '"></textarea></div>' +
      '<div class="sor mezo-teljes"><button class="gomb gomb-kicsi" type="submit">Küldés ' + (t.kiskoru ? 'a szülőnek' : 'a tanítványnak') + '</button><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="vjmegse">Mégse</button></div></form>';
  }

  /* ---------- 1.5 lovász: almolás és trágyaszedés boxonként, színnel ---------- */
  function alomCimke(t, a) {
    return '<span class="cimke alom-' + t + ' szint-' + a.szint + '" data-szint="' + a.szint + '">' + terhelesJel(a.szint) + ' ' + esc(L.ALOM_TIPUSOK[t]) + ': ' + esc(a.szoveg) + '</span>';
  }
  function alomPanel(rogzithet) {
    var att = L.istalloAlomAttekinto(S, MA), c = L.alomCiklus(S);
    var h = '<section class="kartya" id="alom"><h2>Almolás és trágyaszedés boxonként</h2><p class="halvany kicsi">Trágyaszedés ' + c.tragya + ' naponként, teljes almolás-csere ' + c.csere +
      ' naponként (a tulaj állítja). 🟢 rendben · 🟡 esedékes · 🔴 lejárt</p>';
    att.forEach(function (s) {
      h += '<h3>' + esc(s.sor.nev) + '</h3><ul class="lista alom-lista">' + s.boxok.map(function (b) {
        if (b.ures) return '<li class="alom-sor ures" data-box="' + esc(b.kod) + '"><span class="halvany kicsi">' + esc(b.kod) + ' · üres box</span></li>';
        return '<li class="alom-sor" data-box="' + esc(b.kod) + '"><div><strong>' + esc(b.kod) + '</strong> · ' + esc(b.lakok.map(function (l) { return l.nev; }).join(', ')) + '</div>' +
          '<div class="sor alom-allapot">' + alomCimke('tragya', b.tragya) + alomCimke('csere', b.csere) + '</div>' +
          (rogzithet ? '<div class="sor"><button type="button" class="gomb gomb-masod gomb-kicsi" data-act="alomrogzit" data-id="' + esc(b.kod) + '" data-t="tragya">Trágya kiszedve</button>' +
            '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="alomrogzit" data-id="' + esc(b.kod) + '" data-t="csere">Teljes almolás-csere kész</button></div>' : '') + '</li>';
      }).join('') + '</ul>';
    });
    return h + '</section>';
  }

  /* ---------- 1.1 ápoló ---------- */
  function apoloNezet() {
    var lista = aktivSzemelyzet('apolo');
    if (!lista.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs ápoló. Az admin meghívóval veheti fel.</p>';
    if (!L.keres(lista, UI.apoloId)) UI.apoloId = lista[0].id;
    var h = kivalaszto('Ki vagy?', 'apo', 'apolo', lista.map(function (o) { return { v: o.id, t: o.nev }; }), UI.apoloId);
    h += menuFulek('apolo', UI.apFul, 'apful', { jelzes: L.nyugtazatlanJelzesek(S, en()).length });
    if (UI.apFul === 'jelzes') return h + jelzesKuldes(en());
    if (UI.apFul === 'szabadsag') return h + uzenetPanel(en()) + szabadsagLovasz();
    UI.apFul = 'apolas';
    var nl = L.apoloNapiLista(S, UI.apoloId, MA);
    h += uzenetPanel(en()) + '<h1>Ápolás · ' + esc(L.datumSzoveg(MA, true)) + '</h1>';
    // v6 / B2: az ápoló nem lát rutin-listát; a vezető időponttal ad neki feladatot
    h += '<section class="kartya" id="apolo-feladatok"><h2>Feladataim ma, időrendben</h2>' + (nl.feladatok.length ? '<ul class="lista feladatok nagy">' + nl.feladatok.map(function (x) {
      return '<li class="feladat' + (x.kesz ? ' kesz' : '') + '"><label class="pipa"><input type="checkbox" data-chg="feladat" data-k="' + esc(x.kulcs) + '"' + (x.kesz ? ' checked' : '') + '><span class="f-ido">' + esc(x.ido || '–') + '</span><span class="f-tart"><strong>' + esc(x.cim) + '</strong>' +
        (x.reszlet ? '<br><span class="halvany kicsi">' + esc(x.reszlet) + '</span>' : '') + (x.kesz ? '<br><span class="kicsi f-kesz">✓ kész ' + esc(x.kesz) + '</span>' : '') + '</span></label></li>';
    }).join('') + '</ul>' : '<p class="ures">Ma nincs kiosztott feladatod.</p>') + '</section>';
    h += '<section class="kartya" id="apolas"><h2>Melyik lóval mi volt</h2><div class="racs">' + L.apolasNap(S, MA).map(function (x) {
      return '<div class="kartya apolas-lo" data-lo="' + esc(x.lo.id) + '"><div class="sor" style="margin-bottom:6px">' + avatar(x.lo) + '<strong>' + esc(x.lo.nev) + '</strong></div>' + x.tetelek.map(function (t) {
        return '<label class="pipa' + (t.kesz ? ' kesz' : '') + '"><input type="checkbox" data-chg="apolas" data-id="' + esc(x.lo.id) + '" data-i="' + t.i + '"' + (t.kesz ? ' checked' : '') + '><span>' + esc(t.nev) + (t.kesz ? ' <span class="kicsi">· ' + esc(t.kesz.ido) + '</span>' : '') + '</span></label>';
      }).join('') + '</div>';
    }).join('') + '</div></section>';
    return h;
  }

  /* ---------- 1.1 munkalovas ---------- */
  function munkalovasNezet() {
    var lista = aktivSzemelyzet('munkalovas');
    if (!lista.length) return '<p class="ures" style="margin-top:16px">Ebben a lovardában még nincs munkalovas. Az admin meghívóval veheti fel.</p>';
    if (!L.keres(lista, UI.munkalovasId)) UI.munkalovasId = lista[0].id;
    var h = kivalaszto('Ki vagy?', 'mlo', 'munkalovas', lista.map(function (o) { return { v: o.id, t: o.nev }; }), UI.munkalovasId);
    h += menuFulek('munkalovas', UI.mFul, 'mful', { jelzes: L.nyugtazatlanJelzesek(S, en()).length });
    if (UI.mFul === 'jelzes') return h + jelzesKuldes(en());
    if (UI.mFul === 'szabadsag') return h + uzenetPanel(en()) + szabadsagLovasz();
    UI.mFul = 'lomozgatas';
    var sajat = (S.lomozgatas || []).filter(function (m) { return m.ki === en(); }).sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? 1 : -1; }).slice(0, 12);
    // v6 / B2: a munkalovas saját feladatlistája (pipál), és rövid szöveges visszajelzést írhat a lóról (csak ő); a ló lapján látszik
    var mf = L.napiFeladatok(S, MA, en()), elsoLo = (mf.filter(function (x) { return (x.loIdk || []).length; })[0] || { loIdk: [''] }).loIdk[0];
    h += uzenetPanel(en()) + '<h1>Feladataim · ' + esc(L.datumSzoveg(MA, true)) + '</h1><section class="kartya" id="munkalovas-feladatok">' +
      (mf.length ? '<ul class="lista feladatok nagy">' + mf.map(function (x) { return feladatSor(x, true); }).join('') + '</ul>' : '<p class="ures">Ma nincs kiosztott feladatod.</p>') +
      '<h3>Visszajelzés a lóról</h3><p class="halvany kicsi">Röviden: hogy ment, mire figyeljenek. A ló adatlapján látszik.</p>' + (UI.lovjHiba ? hibaDoboz([UI.lovjHiba]) : '') +
      '<form data-form="lovj" class="mezok"><div><label for="lv-l">Ló</label><select id="lv-l" name="loId">' + opciok(S.lovak.map(function (l) { return { v: l.id, t: l.nev }; }), elsoLo) + '</select></div>' +
      '<div class="mezo-teljes"><label for="lv-sz">Visszajelzés</label><textarea id="lv-sz" name="szoveg" maxlength="300" placeholder="pl. jobb kézre merev, bal kézre szépen ment"></textarea></div>' +
      '<div class="mezo-teljes"><button class="gomb nagy-gomb" type="submit">Visszajelzés mentése</button></div></form></section>';
    h += '<h1>Lómozgatás</h1><section class="kartya"><h2>Mit csináltál, melyik lóval</h2><p class="halvany kicsi">Ha bajt tapasztalsz (pl. sánta), küldj jelzést a Jelzések fülön: a vezető kapja.</p>' + hibaDoboz(UI.mozgHiba) +
      '<form data-form="lomozgatas" class="mezok"><div><label for="lm-l">Ló</label><select id="lm-l" name="loId" required><option value="">Válassz…</option>' + opciok(S.lovak.map(function (l) { return { v: l.id, t: l.nev }; })) + '</select></div>' +
      '<div><label for="lm-d">Nap</label><input id="lm-d" name="datum" type="date" value="' + MA + '" required></div>' +
      '<div><label for="lm-k">Kezdés</label><select id="lm-k" name="kezdes">' + idoOpciok('10:00') + '</select></div>' +
      '<div><label for="lm-p">Időtartam</label><select id="lm-p" name="perc">' + opciok([{ v: 15, t: '15 perc' }, { v: 30, t: '30 perc' }, { v: 45, t: '45 perc' }, { v: 60, t: '60 perc' }, { v: 90, t: '90 perc' }, { v: 120, t: '2 óra' }], 45) + '</select></div>' +
      '<div><label for="lm-m">Mit</label><select id="lm-m" name="mit">' + opciok(Object.keys(L.LOMOZGATAS_FAJTAK).map(function (k) { return { v: k, t: L.LOMOZGATAS_FAJTAK[k] }; }), 'sik') + '</select></div>' +
      '<div class="mezo-teljes"><label for="lm-t">Mit tapasztaltál</label><textarea id="lm-t" name="megjegyzes" maxlength="300" placeholder="pl. jól ment, a jobb kézre merevebb"></textarea></div>' +
      '<div class="mezo-teljes"><button class="gomb" type="submit">Rögzítés</button></div></form></section>';
    h += '<section class="kartya"><h2>Az utóbbi mozgatásaim</h2>' + (sajat.length ? '<ul class="lista mozgatasok">' + sajat.map(function (m) {
      return '<li><strong>' + esc(lo(m.loId).nev) + '</strong> · ' + esc(L.datumSzoveg(m.datum, true) + ' ' + m.kezdes + ' · ' + m.perc + ' perc · ' + (L.LOMOZGATAS_FAJTAK[m.mit] || m.mit)) + (m.megjegyzes ? '<div class="kicsi">' + esc(m.megjegyzes) + '</div>' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="ures">Még nincs rögzített mozgatásod.</p>') + '</section>';
    return h;
  }
  /* ---------- 1.2 iskolaló: napi kivétel (vezető és vezető edző) ---------- */
  function kivetelResz(l) {
    var kiv = Object.keys(l.napiKivetelek || {}).filter(function (d) { return d >= MA; }).sort();
    return '<form data-form="napikivetel" data-id="' + esc(l.id) + '" class="mezok kivetel-urlap"><div><label for="kv-d-' + esc(l.id) + '">Napi kivétel: nap</label><input id="kv-d-' + esc(l.id) + '" name="datum" type="date" min="' + MA + '" value="' + MA + '" required></div>' +
      '<div><label for="kv-o-' + esc(l.id) + '">Max. óra aznap</label><input id="kv-o-' + esc(l.id) + '" name="maxOra" type="number" min="0" max="8" step="0.5" required></div>' +
      '<div style="align-self:end"><button class="gomb gomb-masod gomb-kicsi" type="submit">Kivétel mentése</button></div></form>' +
      (kiv.length ? '<ul class="lista kicsi kivetelek">' + kiv.map(function (d) {
        return '<li class="sor-szet"><span>' + esc(L.datumSzoveg(d, true)) + ': max. <strong>' + esc(l.napiKivetelek[d]) + ' óra</strong> (alap: ' + esc(l.maxNapiOra) + ')</span><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="kiveteltorol" data-id="' + esc(l.id) + '" data-d="' + d + '" aria-label="Kivétel törlése">✕</button></li>';
      }).join('') + '</ul>' : '');
  }

  /* =================== RENDER =================== */
  var csipogott = {};
  function render() {
    azonositoRendbe();
    // v5: időzített értesítések (ismétlődő foglalás ütközése, nap végi összegző): a demóban minden megjelenítéskor ellenőrizve
    var mm = most();
    // v6 / A4: a vezetői egy soros értesítések figyelője (elmaradt rutin, box-almolás, rendezetlen óra); a nap végi ellenőrzés
    // már csak a dolgozói „Ma kimaradt” emlékeztetőt küldi
    if (L.utkozesFigyelo(S, mm).length + L.napVegiErtesites(S, L.napHozzaad(MA, -1), mm).length + L.napVegiErtesites(S, MA, mm).length + L.atadasFigyelo(S, mm).length +
        L.vezetoErtesitesFigyelo(S, mm).length) ment();
    fiokSor();
    MENU = null;
    var eng = engedettSzerepek();
    document.querySelector('.szerepek').classList.toggle('sok', eng.length > 3);
    document.querySelectorAll('.szerepek button').forEach(function (b) {
      var sz = b.getAttribute('data-szerep');
      b.hidden = eng.indexOf(sz) < 0;
      b.setAttribute('aria-selected', String(sz === UI.szerep));
    });
    var h;
    try {
      h = { admin: adminNezet, vezeto: vezeto, oktato: oktatoNezet, lovasz: lovaszNezet, apolo: apoloNezet, munkalovas: munkalovasNezet, berto: bertoNezet, tanulo: tanuloNezet, szulo: szuloNezet,
            gyerek: gyerekNezet, foglalo: nyilvanosNezet }[UI.szerep]();
    } catch (e) {
      h = '<div class="kartya hiba">Hiba a megjelenítésben: ' + esc(e.message) + '. A „Minta adatok visszaállítása” gomb helyreállítja.</div>';
      if (window.console) console.error(e);
    }
    var elo = '';
    var pTilt = szemelyem();
    if (pTilt && !L.szemelyAktivLovardai(T, pTilt.id).length) elo += '<div class="kartya hiba tiltva-jelzes" role="alert">A hozzáférésed ebben a lovardában fel van függesztve: nem tudsz belépni és foglalni. Kérdés esetén keresd a lovarda vezetőjét.</div>';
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
    h = elo + h;
    if (!TAROLO) h = '<p class="kartya kicsi halvany" style="margin-top:16px">A böngésző nem enged helyi tárolást: a módosítások csak az oldal bezárásáig élnek.</p>' + h;
    app.innerHTML = h;
    hejKirajzol();
    uiMent();
    veszEllenoriz();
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
    // B1: menüpont vagy szerep választása: telefonon a menü becsukódik, és az új nézet a tetejéről indul
    if (act !== 'menuzar' && el.closest('#menu, .szerepek')) { UI.menuNyitva = false; window.scrollTo(0, 0); }
    switch (act) {
      case 'menugomb': UI.menuNyitva = !UI.menuNyitva; hejKirajzol(); if (UI.menuNyitva) window.scrollTo(0, 0); return;
      case 'menuzar': UI.menuZart = !UI.menuZart; hejKirajzol(); uiMent(); document.querySelector('#menu .osszecsuk').focus(); return;
      case 'nezet': break;
      case 'szerep': UI.szerep = el.getAttribute('data-szerep'); UI.valasztott = null; UI.ujOra = null; UI.tanuloId = null; UI.naploElo = null; UI.naploHiba = []; UI.naploFigy = []; UI.talalat = null; break;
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
        var al = L.keres(S.lovak, id), ar0 = L.almolasRogzit(S, id, MA, mostIdo(), szemely(UI.lovaszId).nev, en() || '');
        if (!ar0.ok) { toast(ar0.hiba); return; }
        ment(); toast(al.nev + ' kialmolva (' + ar0.alom + '); a box trágyaszedéseként rögzítve.'); break;
      }
      case 'jnyugta': {
        var jn = L.keres(S.jelzesek, id), kk = en();
        if (jn && kk) { jn.nyugtazva = jn.nyugtazva || {}; jn.nyugtazva[kk] = L.ma() + 'T' + mostIdo(); ment(); toast('Nyugtázva: a küldő látja, hogy megkaptad.'); }
        break;
      }
      case 'jelzesekre':
        if (UI.szerep === 'vezeto' || UI.szerep === 'admin') { UI.szerep = 'vezeto'; UI.vFul = 'jelzesek'; }
        else if (UI.szerep === 'oktato') UI.oFul = 'jelzes'; else if (UI.szerep === 'lovasz') UI.lFul = 'jelzes'; else if (UI.szerep === 'berto') UI.bFul = 'jelzes';
        else if (UI.szerep === 'apolo') UI.apFul = 'jelzes'; else if (UI.szerep === 'munkalovas') UI.mFul = 'jelzes';
        break;
      case 'veszurlap':
        if (!en()) { toast('A tanulói / vendég felületen nincs vészjelzés: hívd a lovardát.'); return; }
        UI.veszUrlap = true; UI.menuNyitva = false; render(); window.scrollTo(0, 0); return;
      case 'veszmegse': UI.veszUrlap = false; break;
      case 'vesznyugta': {
        var vv = L.keres(S.veszjelzesek, id), k2 = en();
        if (vv && k2) { vv.nyugtazva = vv.nyugtazva || {}; vv.nyugtazva[k2] = L.ma() + 'T' + mostIdo(); ment(); toast('Vészjelzés nyugtázva.'); }
        break;
      }
      case 'feladattorol': {
        if (!window.confirm('Törlöd ezt a feladatot?')) return;
        var ftr = L.feladatTorol(S, id, en(), most()); // v6 / B1: az érintett dolgozó értesítést kap
        if (!ftr.ok) { toast(ftr.hiba); return; }
        ment(); toast('Feladat törölve, az érintett értesítést kapott.'); break;
      }
      case 'rutincsoport': {
        var rcs = L.rutinCsoportPipal(S, MA, el.getAttribute('data-k'), el.getAttribute('aria-pressed') !== 'true', mostIdo(), UI.szerep === 'lovasz' ? szemely(UI.lovaszId).nev : kulcsNev(en()), en() || '');
        if (!rcs.ok) { toast(rcs.hiba); return; }
        ment(); break;
      }
      case 'karbtorol':
        if (!window.confirm('Törlöd ezt a karbantartást? A pálya ekkor újra foglalható lesz.')) return;
        S.palyaKarbantartas = S.palyaKarbantartas.filter(function (x) { return x.id !== id; }); ment(); break;
      case 'meghivoelfogad': UI.meghivoUrlap = true; UI.meghivoHiba = ''; render(); window.scrollTo(0, 0); return;
      case 'meghivomegse': UI.meghivoUrlap = false; UI.meghivoHiba = ''; UI.meghivoKod = ''; break;
      case 'vful': UI.vFul = el.getAttribute('data-ful'); UI.loId = null; UI.tanuloId = null; UI.ujOra = null; UI.szerep = 'vezeto'; break;
      case 'oful': UI.oFul = el.getAttribute('data-ful'); UI.tanuloId = null; UI.ujOra = null; jelzesHiba = []; break;
      case 'lful': UI.lFul = el.getAttribute('data-ful'); jelzesHiba = []; break;
      case 'bful': UI.bFul = el.getAttribute('data-ful'); break;
      case 'apful': UI.apFul = el.getAttribute('data-ful'); jelzesHiba = []; break;
      case 'mful': UI.mFul = el.getAttribute('data-ful'); jelzesHiba = []; UI.mozgHiba = []; break;
      case 'uzenetolvas': L.uzenetekNekem(S, en() || enV4()).forEach(function (u) { u.olvasva = true; }); ment(); break;
      case 'tagszerk': UI.tagSzerk = UI.tagSzerk === id ? '' : id; UI.tagHiba = ''; break;
      case 'tagmegse': UI.tagSzerk = ''; UI.tagHiba = ''; break;
      case 'tagtilt': {
        var be = el.getAttribute('data-be') === '1';
        var mostT = L.ma() + 'T' + mostIdo(), th = be ? L.tiltasHatasa(T, T.aktiv, id, enV4(), mostT) : null;
        var thSzoveg = th && th.ok ? (th.lemondva ? ' ' + th.lemondva + ' még el nem kezdődött foglalása (az ismétlődőkkel együtt) lemondásra kerül.' : '') +
          (th.dontesre.length ? ' ' + th.dontesre.length + ' jövőbeli óráját tanítványokkal nem mondjuk le: ezeket nézd át (lemondod vagy átadod másik oktatónak).' : '') : '';
        if (be && !window.confirm('Kitiltod? Nem tud belépni és foglalni, amíg vissza nem vonod.' + thSzoveg)) return;
        var tt = L.tagTilt(T, T.aktiv, id, be, enV4(), mostT);
        UI.tagHiba = tt.ok ? '' : tt.hiba;
        if (tt.ok) { ment(); toast(be ? 'Kitiltva ebből a lovardából.' + thSzoveg : 'Tiltás visszavonva.'); }
        break;
      }
      case 'tagtorol': {
        if (!window.confirm('Törlöd a tagot ebből a lovardából?')) return;
        var tr = L.tagTorol(T, T.aktiv, id, enV4(), L.ma() + 'T' + mostIdo());
        UI.tagHiba = tr.ok ? '' : tr.hiba;
        if (tr.ok) { ment(); toast('A tag törölve ebből a lovardából.'); }
        break;
      }
      case 'atfoglal': {
        var af = L.atfoglal(S, id, el.getAttribute('data-p'), enV4(), most());
        if (!af.ok) { toast(af.hiba); return; }
        ment(); toast('Átfoglalva: ' + palya(el.getAttribute('data-p')).nev + '. Az érintettek értesítést kaptak.'); break;
      }
      case 'kerestorol': {
        var kt = L.bertoKeresTorol(S, id, en());
        if (!kt.ok) { toast(kt.hiba); return; }
        ment(); toast('Kérés törölve.'); break;
      }
      case 'sorozattorol': {
        if (!window.confirm('Lemondod az ismétlődő foglalás minden jövőbeli alkalmát?')) return;
        var st = L.sorozatTorol(S, id, en(), MA);
        if (!st.ok) { toast(st.hiba); return; }
        ment(); toast(st.torolve + ' alkalom lemondva.'); break;
      }
      case 'takujsor': UI.takUjSor[id] = (UI.takUjSor[id] || 0) + 1; break;
      case 'taksortorol': {
        var ti = +el.getAttribute('data-i'), mind = (S.takarmany[id] || []).slice();
        if (ti >= mind.length) { UI.takUjSor[id] = Math.max(0, (UI.takUjSor[id] || 1) - 1); break; }
        mind.splice(ti, 1);
        var tsr = L.bertoTakarmanyMent(S, id, mind, en());
        if (!tsr.ok) { toast(tsr.hibak[0]); return; }
        ment(); toast('Sor törölve.'); break;
      }
      case 'bertofototorol': { var bft = L.loFotoAllit(S, id, null, en()); if (!bft.ok) { toast(bft.hiba); return; } ment(); toast('Kép törölve.'); break; }
      case 'alomrogzit': {
        var tip = el.getAttribute('data-t');
        var ar = L.alomRogzit(S, id, tip, MA, mostIdo(), szemely(UI.lovaszId).nev, en());
        if (!ar.ok) { toast(ar.hiba); return; }
        ment(); toast(id + ': ' + L.ALOM_TIPUSOK[tip].toLowerCase() + ' rögzítve.'); break;
      }
      case 'vjnyit': UI.vjFid = UI.vjFid === id ? '' : id; break;
      case 'vjmegse': UI.vjFid = ''; break;
      case 'locseremegse': UI.loCsereFb = null; break;
      case 'vjkuld': {
        var vf = L.keres(S.foglalasok, id), va = vf ? L.visszajelzesAlap(S, vf) : {};
        if (!va.gyakorolt) { UI.vjFid = id; toast('Írd be, mit gyakoroltatok, és küldd el.'); break; }
        var vk = L.visszajelzesKuld(S, id, va, enV4(), most());
        if (!vk.ok) { toast(vk.hiba); return; }
        ment(); UI.vjFid = ''; toast('Visszajelzés elküldve (' + kulcsNevV4(vk.cimzett) + ').'); break;
      }
      case 'kiveteltorol': {
        var kt2 = L.loNapiKivetelAllit(S, id, el.getAttribute('data-d'), null, enV4());
        if (!kt2.ok) { toast(kt2.hiba); return; }
        ment(); toast('Napi kivétel törölve.'); break;
      }
      case 'jszuro': UI.jelzesSzuro = el.getAttribute('data-ful'); break;
      case 'statido': UI.statIdo = el.getAttribute('data-ful'); break;
      case 'lonyit': UI.vFul = 'lovak'; UI.loId = id; UI.szerep = 'vezeto'; window.scrollTo(0, 0); break;
      case 'vissza': UI.loId = null; break;
      case 'tannyit': UI.tanuloId = id; if (UI.szerep === 'oktato') UI.oFul = 'tanulok'; else { UI.szerep = 'vezeto'; UI.vFul = 'tanulok'; } window.scrollTo(0, 0); break;
      case 'tanvissza': UI.tanuloId = null; break;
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
        j.allapot = j.allapot === 'nyitott' ? 'lezart' : 'nyitott';
        // 3. ütem / C: lezáráskor felkínáljuk a kezelés rögzítését (előtöltött dátummal és panasszal)
        if (j.allapot === 'lezart') { j.lezarva = MA; UI.kezUrlap = L.kezelesElotolt(S, j.id, MA); } else { delete j.lezarva; if (UI.kezUrlap && UI.kezUrlap.jelzesId === j.id) UI.kezUrlap = null; }
        ment();
        toast(j.allapot === 'lezart' ? 'Jelzés lezárva.' + (UI.kezUrlap ? ' Rögzítheted a kezelést.' : '') : 'Jelzés újranyitva.'); break;
      }
      case 'kezurlap': { UI.kezUrlap = L.kezelesElotolt(S, id, MA); UI.loNaploHiba = null; break; }
      case 'kezurlapbe': { UI.kezUrlap = null; UI.loNaploHiba = null; break; }
      case 'lonaplo': { UI.loNaploId = id; UI.loNaploHiba = null; break; }
      case 'naplotorol': {
        var ngy = el.getAttribute('data-gy');
        if (!window.confirm(ngy ? 'Törlöd ezt a bejegyzést?' : 'Törlöd ezt a pálya-bejegyzést?')) return;
        if (!ngy) { S.palyaNaplo = S.palyaNaplo.filter(function (e) { return e.id !== id; }); ment(); toast('Bejegyzés törölve.'); break; }
        var ntr = L.loNaploTorol(S, ngy, id, en());
        if (ntr.ok) ment(); else toast(ntr.hiba);
        break;
      }
      case 'piheno': case 'pihenocella': {
        var l = L.keres(S.lovak, id), d = act === 'pihenocella' ? el.getAttribute('data-d') : UI.pihenoDatum;
        var i = (l.pihenonapok || []).indexOf(d);
        var pr = L.pihenonapAllit(S, id, d, i < 0, enV4());
        if (!pr.ok) { toast(pr.hiba); return; }
        ment();
        toast(i >= 0 ? l.nev + ': pihenőnap törölve.' : l.nev + ' pihenőnapos (' + L.datumSzoveg(d) + ').' + (pr.erintettOrak ? ' Figyelem: ' + pr.erintettOrak + ' óra van rá foglalva, tedd át őket.' : ''));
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
      case 'naptarnap': { // az áttekintő napcsíkjából: a Naptár a nap hetén, az adott napnál
        var nnap = el.getAttribute('data-d');
        UI.vFul = 'naptar'; UI.naptarHet = L.hetfo(nnap); UI.ujOra = null; render();
        var nk = document.getElementById('nap-' + nnap); if (nk) { nk.scrollIntoView({ block: 'start' }); nk.focus({ preventScroll: true }); }
        return;
      }
      case 'ujlogomb': { var ulf = document.getElementById('ujlo-urlap'); ulf.scrollIntoView({ block: 'start' }); document.getElementById('ul-nev').focus({ preventScroll: true }); return; }
      case 'naptarhet': UI.naptarHet = L.napHozzaad(UI.naptarHet, +el.getAttribute('data-d')); break;
      case 'ujora': {
        var nsz = String(UI.naptarOktato || ''), okt = UI.szerep === 'oktato' ? UI.oktatoId : (nsz.indexOf('oktato:') === 0 ? nsz.slice(7) : nsz && nsz.indexOf(':') < 0 && nsz !== 'rendezveny' ? nsz : oktatok()[0].id);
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
      case 'tful': UI.tFul = el.getAttribute('data-ful'); UI.valasztott = null; break;
      case 'szful': UI.szFul = el.getAttribute('data-ful'); UI.valasztott = null; UI.gyHiba = ''; UI.gvHiba = ''; break;
      case 'szgyerek': UI.szuloGyerek = id; UI.valasztott = null; UI.gyHiba = ''; UI.gvHiba = ''; break;
      case 'fiokatad': {
        var fat = L.keres(S.tanulok, id);
        if (!fat || !window.confirm(fat.nev + ' nagykorú lett: átadod neki a fiókot? Ezután ő foglal, mond le és igazol, a szülő ezt az órát már nem kezeli.')) return;
        var fa = L.fiokAtadas(T, T.aktiv, id, enV4(), most());
        UI.atHiba = fa.ok ? '' : fa.hiba;
        if (fa.ok) { ment(); toast('A fiók átadva: ' + fat.nev + ' mostantól maga intézi az óráit.'); }
        break;
      }
      case 'allatorvostorol': {
        var att = L.allatorvosiTiltasTorol(S, id, el.getAttribute('data-x'), enV4());
        if (!att.ok) { toast(att.hiba); return; }
        ment(); toast('Tiltás feloldva.'); break;
      }
      case 'v4igazol': case 'v4fizetve': case 'v4megkaptam': {
        var zvj = document.getElementById('zvj-' + id);
        var fv = { v4igazol: L.oraIgazol, v4fizetve: L.oraFizetve, v4megkaptam: L.oraMegkaptam }[act](S, id, enV4(), most(), zvj ? zvj.value : '');
        if (!fv.ok) { toast(fv.hiba); return; }
        ment();
        toast((fv.rendezes && fv.rendezes.megtartott ? 'Rendezve: az óra megtartottnak számít' + (L.keres(S.foglalasok, id).fizetesMod === 'berlet' ? ', és egy alkalom lement a bérletből.' : '.') :
              'Rögzítve. Még hiányzik: ' + fv.rendezes.hianyzik.join(', ') + '.') + (fv.visszajelzes ? ' A visszajelzés elment (' + kulcsNevV4(fv.visszajelzes.cimzett) + ').' : ''));
        break;
      }
      case 'rutinnezet': UI.rutinNezet = el.getAttribute('data-ful'); break;
      case 'rutinnap': UI.rutinDatum = L.napHozzaad(UI.rutinDatum, +el.getAttribute('data-d')); break;
      case 'rutinhet': UI.rutinDatum = L.napHozzaad(UI.rutinDatum, +el.getAttribute('data-d')); break;
      case 'rutinho': {
        var ry = +UI.rutinDatum.slice(0, 4), rmo = +UI.rutinDatum.slice(5, 7) - 1 + (+el.getAttribute('data-d'));
        ry += Math.floor(rmo / 12); rmo = ((rmo % 12) + 12) % 12; UI.rutinDatum = ry + '-' + L.pad(rmo + 1) + '-01'; break;
      }
      case 'rutinnapra': UI.rutinDatum = el.getAttribute('data-d'); UI.rutinNezet = 'nap'; break;
      case 'rutinszerk': UI.rutinSzerk = !UI.rutinSzerk; UI.rutinHiba = []; break;
      case 'rutinhatokor': UI.rutinHatokor = id || 'nap'; UI.rutinHiba = []; break;
      case 'rutinvissza': L.rutinVisszaallit(S, UI.rutinHatokor, UI.rutinDatum); ment(); toast('Visszaállítva.'); break;
      case 'rutinmozgat': case 'rutintorol': {
        if (act === 'rutintorol' && !window.confirm('Törlöd ezt a sort?')) return;
        var rz = L.rutinSzerkeszt(S, UI.rutinHatokor, UI.rutinDatum, act === 'rutintorol' ? { tipus: 'torol', id: id } : { tipus: 'mozgat', id: id, irany: +el.getAttribute('data-d') });
        if (!rz.ok) { toast(rz.hiba); return; }
        ment(); break;
      }
      case 'tartasdont': {
        var uj = UI.tartasKerdes && UI.tartasKerdes.uj;
        UI.tartasKerdes = null;
        if (!id || !uj) break;
        var td = L.tartasmodValt(S, uj, id);
        if (td.ok) { ment(); toast(td.megtartva ? 'Tartásmód: ' + L.TARTASMODOK[uj] + '. Az átírt lista maradt.' : 'Új alaplista készült; a régi sablon visszahozható.'); }
        break;
      }
      case 'elozovissza': { var ev = L.elozoSablonVissza(S); if (!ev.ok) { toast(ev.hiba); return; } ment(); toast('A korábbi sablon visszaállítva.'); break; }
      case 'szabaddont': {
        var sd = L.szabadsagDont(S, id, el.getAttribute('data-d'), enV4(), most());
        if (!sd.ok) { toast(sd.hiba); return; }
        // BC-utánpótlás (5.): az érintett órák az elfogadáskor automatikusan átadásra kerülnek; a feladatokat a vezető adja át
        var erO = (sd.atadasok || []).length, erL = (sd.atadasok || []).filter(function (x) { return x.nincsJelolt; }).length, erF = sd.erintett.feladatok.length;
        ment(); toast(el.getAttribute('data-d') === 'elfogadva' ? 'Szabadság elfogadva.' + (erO ? ' ' + erO + ' órája automatikusan átadásra került' + (erL ? ' (ebből ' + erL + ' szabad oktató híján elmarad, a tanítványok új időpontot kaptak)' : '') + '.' : '') +
          (erF ? ' ' + erF + ' kiosztott feladatát add át (Dolgozónként).' : '') : 'Szabadság elutasítva.'); break;
      }
      case 'terheleshet': UI.terhelesHet = L.napHozzaad(UI.terhelesHet, +el.getAttribute('data-d')); break;
      case 'palyatorol': {
        if (!window.confirm('Megszünteted ezt a pályát?')) return;
        var pt = L.palyaTorol(S, id, enV4(), MA);
        UI.palyaKezNyitva = true;
        if (!pt.ok) { UI.palyaHiba = [pt.hiba]; break; }
        UI.palyaHiba = []; if (UI.palyaValaszt === id) UI.palyaValaszt = ''; ment(); toast('Pálya megszüntetve.'); break;
      }
      case 'lezarfelold': { L.palyaFelold(S, id, el.getAttribute('data-z'), enV4()); UI.palyaKezNyitva = true; ment(); toast('Lezárás feloldva.'); break; }
      case 'ielemtorol': {
        if (!window.confirm('Törlöd ezt az elemet?')) return;
        L.istalloElemTorol(S, id); UI.szerkNyitva = true; ment(); break;
      }
      case 'berlettipustorol': {
        if (!window.confirm('Törlöd ezt a bérletfajtát? A már kiadott bérletek megmaradnak.')) return;
        L.berletTipusTorol(S, id); ment(); break;
      }
      case 'nyilvlv': UI.nyilvLv = id; render(); var ism = document.getElementById('ismerteto'); if (ism) ism.scrollIntoView({ block: 'start' }); return;
      case 'lemond': {
        var fg = L.keres(S.foglalasok, id);
        if (!fg) return;
        if (!L.lemondhatoE(fg, most())) { toast('Az óra már elkezdődött vagy lezajlott: nem mondható le, csak rendezhető.'); render(); return; }
        var sajatLemond = UI.szerep === 'tanulo' || UI.szerep === 'szulo' || UI.szerep === 'gyerek';
        var lfk = sajatLemond ? L.lemondasFeltetel(S, fg, most()) : null;
        if (!window.confirm('Lemondod: ' + fg.nev + ', ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + '?' + (lfk && lfk.kesoi ? '\n\n' + lfk.szoveg : ''))) return;
        // v6 / A1: a tanítvány a sajátját, kiskorúnál a szülő a gyerekéét mondhatja le (jogkör a logikában); a gyerek fiókja csak olvasó
        var lr = sajatLemond ? L.tanuloLemond(S, id, enV4(), most()) : L.foglalasLemond(S, id, most());
        if (!lr.ok) { toast(lr.hiba); break; }
        ment(); toast(lr.kesoi ? 'Óra lemondva. ' + lr.kovetkezmeny + (lr.dij ? ' A díj az Óráim oldalon rendezendő tételként látszik.' : '') : 'Óra lemondva.'); break;
      }
      // v6 / A-tétel: lemondási díj rendezése
      case 'dijfizetve': case 'dijmegkaptam': {
        var dr = act === 'dijfizetve' ? L.dijFizetve(S, id, enV4(), most()) : L.dijMegkaptam(S, id, enV4(), most());
        if (!dr.ok) { toast(dr.hiba); return; }
        ment(); toast(dr.tetel.allapot === 'rendezve' ? 'A lemondási díj rendezve.' : 'Jelezve.'); break;
      }
      // v6 / B2: módosítási kérelem (új időpont-ajánlat) és óra-átadás
      case 'modelfogad': case 'modelutasit': {
        var mvr = L.modositasValasz(S, id, act === 'modelutasit' ? -1 : +el.getAttribute('data-i'), enV4(), most());
        if (!mvr.ok) { toast(mvr.hiba); render(); return; }
        ment(); toast(mvr.elutasitva ? 'Rendben, a lovarda keres másik időpontot.' : 'Új időpont lefoglalva: ' + L.datumSzoveg(mvr.foglalas.datum) + ' ' + mvr.foglalas.kezdes + '.'); break;
      }
      case 'atadaskezd': {
        var okA = window.prompt('Nem tudod megtartani az órát. Röviden miért? (nem kötelező; a többi oktató látja)', '');
        if (okA === null) return;
        var akr = L.oraAtadasKezd(S, id, en(), most(), okA);
        if (!akr.ok) { toast(akr.hiba); return; }
        ment(); toast(akr.nincsJelolt ? 'Most egyetlen oktató sem szabad: az órát lemondtuk, a tanítvány bocsánatkérést és új időpont-ajánlatot kapott, a vezető tájékoztatást.'
          : akr.lejart ? 'Az átvételi határidő már lejárt: az órát lemondtuk, a tanítvány bocsánatkérő üzenetet és új időpont-ajánlatot kapott.'
          : 'Átadásra téve: ' + akr.jeloltek.length + ' szabad oktató kapott értesítést' + (akr.rovidAblak ? ', átvételi ablak ' + akr.atadas.hatarido.slice(-5) + '-ig' : '') + '. A tanítvány csak az átvételkor értesül.'); break;
      }
      case 'atadaselfogad': {
        var aer = L.oraAtadasElfogad(S, id, en(), most());
        if (!aer.ok) { toast(aer.hiba); render(); return; }
        ment(); toast('Átvetted az órát; a tanítvány értesítést kapott.'); break;
      }
      case 'loszuro': UI.loSzuro = id || ''; break;
      case 'loalcsoport': UI.loSzuro = UI.loSzuro === id ? 'iskola' : id; break; // újra koppintva: vissza az összes iskolalóra
      case 'cikluskovetes': {
        var ckr = L.ciklusKovetesAllit(S, id, el.getAttribute('data-be') === '1', en());
        if (!ckr.ok) { toast(ckr.hiba); return; }
        ment(); toast(lo(id).nev + ': ciklus-követés ' + (el.getAttribute('data-be') === '1' ? 'bekapcsolva.' : 'kikapcsolva, a napló megmaradt.')); break;
      }
      case 'berallapot': UI.berAllapot = L.BERLET_ALLAPOTOK.indexOf(id) >= 0 ? id : 'aktiv'; break;
      case 'berszurotorol': { var ba = L.berletSzuroAlap(); UI.berAllapot = ba.allapot; UI.berNev = ''; UI.berKiadTol = ''; UI.berKiadIg = ''; UI.berLejTol = ''; UI.berLejIg = ''; UI.berErvenyes = ''; break; }
      case 'tanreszlet': UI.tanReszlet = !UI.tanReszlet; break;
      case 'gyreszlet': UI.gyReszlet = !UI.gyReszlet; break;
      case 'tanfoglal': UI.tFul = 'foglalas'; break;
      case 'szreszlet': UI.szReszlet = !UI.szReszlet; break;
      case 'szfoglal': UI.szFul = 'foglalas'; UI.valasztott = null; break;
      case 'locsoporttorol': {
        if (!window.confirm('Törlöd ezt a csoportot? (A lovak nem törlődnek.)')) return;
        var lct = L.loCsoportTorol(S, id, en()); UI.csopNyitva = true;
        if (!lct.ok) { toast(lct.hiba); return; }
        if (UI.loSzuro === 'csoport:' + id) UI.loSzuro = '';
        ment(); toast('Csoport törölve.'); break;
      }
      default: return;
    }
    render();
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target, chg = el.getAttribute('data-chg');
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
      case 'lobox': case 'elhbox': case 'lokaram': case 'elhkaram': {
        // v6 / B3: box és karám külön mező, a logika ellenőrzi (foglalt box, betelt karám: figyelmeztetés)
        var elh = L.loElhelyez(S, id, /box$/.test(chg) ? { box: el.value } : { karamId: el.value }, en() || '');
        if (!elh.ok) { toast(elh.hiba); break; }
        ment(); toast(elh.figyelmeztetes.length ? 'Mentve. Figyelem: ' + elh.figyelmeztetes.join(' ') : lo(id).nev + ': ' + (/box$/.test(chg) ? 'box ' + (el.value || 'nincs') : 'karám mentve') + '.'); break;
      }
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
      case 'feladat':
        if (!L.feladatPipal(S, MA, el.getAttribute('data-k'), el.checked, mostIdo(), szemely(UI.szerep === 'apolo' ? UI.apoloId : UI.szerep === 'munkalovas' ? UI.munkalovasId : UI.lovaszId).nev, en() || '')) { toast('Ezt a tételt nem pipálhatod.'); break; }
        ment(); break;
      case 'apolo': UI.apoloId = el.value; break;
      case 'munkalovas': UI.munkalovasId = el.value; UI.mozgHiba = []; break;
      case 'apolas': {
        var ap = L.apolasPipal(S, MA, id, +el.getAttribute('data-i'), el.checked, mostIdo(), kulcsNev(en()), en());
        if (!ap.ok) { toast(ap.hiba); break; }
        ment(); break;
      }
      case 'apolorutin': L.rutinPipal(S, MA, el.getAttribute('data-k'), el.checked, mostIdo(), kulcsNev(en())); ment(); break;
      case 'oralo': {
        var olx = L.keres(S.foglalasok, id), olv = olx ? L.loValasztoLista(S, olx, enV4(), olx.id).lovak.filter(function (x) { return x.lo.id === el.value; })[0] : null;
        if (olv && olv.lo.id !== olx.loId && !olv.valaszthato && olv.felulirhato) { UI.loCsereFb = { fid: id, loId: el.value, hiba: '' }; break; }
        UI.loCsereFb = null;
        var ol = L.oraLoCsere(S, id, el.value, enV4(), most());
        if (!ol.ok) { toast(ol.hiba); break; }
        ment(); toast('Ló beosztva: ' + lo(el.value).nev + '.' + L.foglalasFigyelmeztetesek(S, olx).map(function (x) { return ' ' + x; }).join('')); break;
      }
      case 'bertofoto': {
        var bl = L.keres(S.lovak, id), regiF = bl.foto;
        kepKicsinyit(el.files && el.files[0], 600, function (hiba, url) {
          if (hiba) { toast(hiba); return; }
          var r0 = L.loFotoAllit(S, id, url, en());
          if (!r0.ok) { toast(r0.hiba); return; }
          if (mentVagyJelez(function () { bl.foto = regiF; })) toast('Kép mentve.');
          render();
        });
        return;
      }
      case 'loalom': L.keres(S.lovak, id).alom = el.value; ment(); return;
      case 'ujorakieg': {
        var kl = UI.ujOra.kieg = UI.ujOra.kieg || [], ki = kl.indexOf(el.value);
        if (el.checked && ki < 0) kl.push(el.value); else if (!el.checked && ki >= 0) kl.splice(ki, 1);
        return;
      }
      case 'lovasz': UI.lovaszId = el.value; break;
      case 'tanuloen': UI.tanuloEn = el.value; break;
      case 'szulogyerek': UI.szuloGyerek = el.value; break;
      case 'szuloen': UI.szuloEn = el.value; UI.szuloGyerek = ''; UI.valasztott = null; break;
      case 'lorejt': UI.loRejt = !!el.checked; break;
      case 'gyereken': UI.gyerekEn = el.value; break;
      case 'tmtipus': UI.tmTipus = el.value; UI.tmNyitva = true; break;
      case 'rutindatum': UI.rutinDatum = L.datumE(el.value) ? el.value : MA; break;
      case 'blokkrutin': L.rutinPipal(S, MA, el.getAttribute('data-k'), el.checked, mostIdo(), UI.szerep === 'lovasz' ? szemely(UI.lovaszId).nev : kulcsNev(en())); ment(); break;
      case 'rutinpipa': L.rutinPipal(S, UI.rutinDatum, el.getAttribute('data-k'), el.checked, mostIdo(), UI.szerep === 'lovasz' ? szemely(UI.lovaszId).nev : kulcsNev(en())); ment(); break;
      case 'fizeteskinel': if (L.FIZETES_KINEL[el.value]) { S.beallitasok.fizetesKinel = el.value; ment(); toast('Mentve: ' + L.FIZETES_KINEL[el.value] + '.'); } break;
      case 'tartasmod': {
        var tv = L.tartasmodValt(S, el.value);
        if (tv.kerdes) { UI.tartasKerdes = { uj: el.value, szoveg: tv.szoveg }; break; }
        if (tv.ok) { ment(); toast('Tartásmód: ' + L.TARTASMODOK[el.value] + '. Az alaplista ehhez igazodott.'); }
        break;
      }
      case 'berto': UI.berto = el.value; UI.naploHiba = []; break;
      case 'naptaroktato': UI.naptarOktato = el.value; UI.ujOra = null; break;
      case 'palyanap': UI.palyaNap = el.value || MA; UI.naploHiba = []; break;
      case 'pihenodatum': UI.pihenoDatum = el.value || MA; break;
      case 'tankeres': UI.tanKeres = el.value.trim(); break;
      case 'tanoktszuro': UI.tanOktSzuro = el.value; break;
      case 'oraattesz': {
        if (!el.value) return;
        var oat = L.oraAttesz(S, id, el.value, enV4(), most());
        if (!oat.ok) { toast(oat.hiba); break; }
        ment(); toast('Áttéve: ' + szemely(el.value).nev + ' tartja; a tanítvány és az oktatók értesítést kaptak.'); break;
      }
      case 'tanszintszuro': UI.tanSzintSzuro = el.value; break;
      case 'elokjelol': {
        var ejr = L.tanuloElokeszitesJelol(S, id, el.checked, enV4());
        if (!ejr.ok) { toast(ejr.hiba); break; }
        ment(); toast(el.checked ? 'A tanítvány a foglalásnál kérheti a ló előkészítését.' : 'Előkészítés-kérés kikapcsolva.'); break;
      }
      case 'ujora': {
        var mz = el.getAttribute('data-mezo');
        UI.ujOra[mz] = el.type === 'checkbox' ? el.checked : el.value;
        if (['ujNev', 'ujTel', 'ujSzint', 'felulIndok'].indexOf(mz) >= 0) return; // nem kell újrarajzolni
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
      case 'elles': case 'ciklus': case 'kezeles': case 'kontrollkesz': {
        var nlid = form.getAttribute('data-id'), nr;
        if (tipus === 'elles') nr = L.ellesRogzit(S, nlid, { datum: v('datum'), csiko: v('csiko'), megjegyzes: v('megjegyzes') }, en(), MA);
        else if (tipus === 'ciklus') nr = L.ciklusRogzit(S, nlid, { kezdet: v('kezdet'), megjegyzes: v('megjegyzes') }, en(), MA);
        else if (tipus === 'kezeles') nr = L.kezelesRogzit(S, nlid, { datum: v('datum'), panasz: v('panasz'), mivel: v('mivel'), ki: v('ki'), kontroll: v('kontroll'), jelzesId: v('jelzesId') }, en(), MA);
        else nr = L.kontrollMegvoltRogzit(S, form.getAttribute('data-id'), v('datum'), en(), MA);
        UI.loNaploHiba = nr.ok ? null : { gy: tipus === 'kontrollkesz' ? 'kontroll:' + form.getAttribute('data-id') : tipus, loId: tipus === 'kontrollkesz' ? '' : nlid, szoveg: nr.hiba, ertek: urlapErtekek(fd) };
        if (nr.ok) { if (tipus === 'kezeles') UI.kezUrlap = null; ment(); toast(tipus === 'kontrollkesz' ? 'Kontroll rögzítve.' : 'Bejegyzés mentve.'); }
        break;
      }
      case 'ujlo': {
        var ujNem = v('nem'), ujEr = v('erkezesDatum'), ujHb = L.loErkezesEllenorzes({ erkezesDatum: ujEr, nem: ujNem }, MA);
        if (ujHb) { UI.loNaploHiba = { gy: 'ujlo', loId: '', szoveg: ujHb, ertek: urlapErtekek(fd) }; break; }
        UI.loNaploHiba = null;
        var szinek = ['#8c5a3c', '#5e548e', '#386641', '#9c6644', '#6d597a'];
        var tul = ['iskola', 'berto', 'sajat'].indexOf(v('tulajdon')) >= 0 ? v('tulajdon') : 'iskola', isk = tul === 'iskola';
        var uj = { id: ujId('l'), nev: v('nev'), fajta: v('fajta') || 'ismeretlen', kor: +v('kor') || 0, box: '', karamId: '', nem: ujNem, erkezesDatum: ujEr, honnan: v('honnan').slice(0, 80), maxNapiOra: 2, hetiMaxNap: 5, csoportIdk: [],
                   iskolalo: isk, tulajdon: tul, gazdaNev: isk ? 'Lovarda (iskola ló)' : tul === 'sajat' ? 'Lovarda (saját ló)' : '', gazdaTel: '', allatorvos: '', kovacs: '',
                   vitamin: { kell: false, mi: '', adagolas: '' }, gyogyszer: { kell: false, mi: '', adagolas: '' },
                   pihenonapok: [], megjegyzes: '', foto: null, szin: szinek[S.lovak.length % szinek.length] };
        if (!uj.nev) return;
        S.lovak.push(uj); S.takarmany[uj.id] = []; ment(); UI.loId = uj.id; toast(uj.nev + ' felvéve. Add meg a boxát és a gazdáját.'); break;
      }
      case 'loadat': {
        var l = L.keres(S.lovak, form.getAttribute('data-id'));
        // 3. ütem / C: az érkezés napja kötelező, kivéve a régi lovat, amelyiknek még nincs (azt üresen hagyhatod)
        var ldHb = L.loErkezesEllenorzes({ erkezesDatum: v('erkezesDatum'), nem: v('nem') }, MA, !l.erkezesDatum);
        if (ldHb) { UI.loNaploHiba = { gy: 'loadat', loId: l.id, szoveg: ldHb }; break; }
        var shE = fd.has('maxLovasSulyKg') ? L.sulyhatarErtek(v('maxLovasSulyKg')) : null;
        if (shE && !shE.ok) { UI.loNaploHiba = { gy: 'loadat', loId: l.id, szoveg: shE.hiba }; break; }
        UI.loNaploHiba = null;
        if (shE) L.loSulyhatarAllit(S, l.id, v('maxLovasSulyKg'), en()); // a többi mező előtt: ha most veszik ki az iskolalovak közül, az érték tárolva marad
        if (fd.has('lovasSzint') && L.LO_SZINTEK[v('lovasSzint')]) l.lovasSzint = v('lovasSzint');
        L.loPoniAllit(S, l.id, fd.get('poni') === 'on', en());
        l.nem = v('nem'); l.erkezesDatum = v('erkezesDatum'); l.honnan = v('honnan').slice(0, 80);
        l.nev = v('nev') || l.nev; l.fajta = v('fajta'); l.kor = +v('kor') || 0;
        l.tulajdon = ['berto', 'sajat'].indexOf(v('tulajdon')) >= 0 ? v('tulajdon') : 'iskola'; l.iskolalo = l.tulajdon === 'iskola';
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
        var bdb = Math.max(1, Math.min(60, Math.floor(+v('boxDb') || 1)));
        var adat = { nev: v('nev') || kod + ' sor', kod: kod, tipus: v('tipus') === 'dupla' ? 'dupla' : 'egyes', boxDb: bdb };
        if (adat.tipus === 'dupla') { adat.boxOsszes = bdb; adat.boxDb = Math.ceil(bdb / 2); } else adat.boxOsszes = null;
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
      case 'ujkaram': {
        var kr0 = L.istalloElemHozzaad(S, v('tipus') === 'egyeni' ? 'egyeni' : 'csoportos', { nev: v('nev'), kapacitas: Math.max(1, Math.floor(+v('kapacitas') || 1)) });
        if (!kr0.ok) { toast(kr0.hiba); return; }
        ment(); toast('Karám hozzáadva.'); break;
      }
      case 'ielemuj': { var ie = L.istalloElemHozzaad(S, 'egyeb', { nev: v('nev') }); if (!ie.ok) { toast(ie.hiba); return; } ment(); UI.szerkNyitva = true; toast('Elem hozzáadva.'); break; }
      case 'ielematnevez': { var ia = L.istalloElemAtnevez(S, form.getAttribute('data-id'), v('nev')); if (!ia.ok) { toast(ia.hiba); return; } ment(); UI.szerkNyitva = true; toast('Átnevezve.'); break; }
      case 'rutinsor': case 'rutinuj': {
        var rm = tipus === 'rutinuj' ? { tipus: 'uj', ido: v('ido'), cim: v('cim'), lovaszId: v('lovaszId') } : { tipus: 'mod', id: form.getAttribute('data-id'), ido: v('ido'), cim: v('cim'), lovaszId: v('lovaszId') };
        var rr = L.rutinSzerkeszt(S, UI.rutinHatokor, UI.rutinDatum, rm);
        UI.rutinHiba = rr.ok ? [] : [rr.hiba];
        if (rr.ok) { ment(); toast(tipus === 'rutinuj' ? 'Új sor felvéve.' : 'Sor mentve.'); }
        break;
      }
      case 'lovj': {
        var lvr = L.loVisszajelzesIr(S, { loId: v('loId'), szoveg: v('szoveg') }, en(), most());
        UI.lovjHiba = lvr.ok ? '' : lvr.hiba;
        if (lvr.ok) { ment(); toast('Visszajelzés mentve: ' + lo(v('loId')).nev + ' adatlapján látszik.'); }
        break;
      }
      case 'dijelenged': {
        var der = L.dijElenged(S, form.getAttribute('data-id'), enV4(), v('indok'), most());
        UI.dijHiba = der.ok ? '' : der.hiba;
        if (der.ok) { ment(); toast('A lemondási díj elengedve (naplózva).'); }
        break;
      }
      case 'locsoport': {
        var lcm = L.loCsoportMent(S, { id: form.getAttribute('data-id') || '', nev: v('nev') }, en());
        UI.csopHiba = lcm.ok ? '' : lcm.hiba; UI.csopNyitva = true;
        if (lcm.ok) { ment(); toast('Csoport mentve: ' + lcm.csoport.nev + '.'); }
        break;
      }
      case 'locsoportjai': {
        var lca = L.loCsoportokAllit(S, form.getAttribute('data-id'), fd.getAll('csoport'), en());
        if (!lca.ok) { toast(lca.hiba); return; }
        ment(); toast('Csoportok mentve.'); break;
      }
      case 'feladatmod': {
        var fmd = form.getAttribute('data-dolgozo');
        var fmr = L.feladatModosit(S, form.getAttribute('data-id'), { felelos: v('felelos'), ido: v('ido'), megjegyzes: v('megjegyzes') }, en(), most());
        UI.fmHiba = {}; if (!fmr.ok) { UI.fmHiba[fmd] = fmr.hiba; break; }
        ment(); toast(fmr.valtozatlan ? 'Nem változott semmi.' : 'Mentve, az érintett értesítést kapott.'); break;
      }
      case 'feladatuj': {
        var fud = form.getAttribute('data-felelos');
        var fur = L.feladatFelvesz(S, { datum: MA, tipus: v('tipus'), ido: v('ido'), loIdk: v('lo') ? [v('lo')] : [], megjegyzes: v('megjegyzes'), felelos: fud, maNap: MA, most: most(), felvette: kulcsNev(en()) }, en());
        UI.fmHiba = {}; if (!fur.ok) { UI.fmHiba[fud || 'barki'] = fur.hibak[0]; break; }
        ment(); toast('Új tétel felvéve, az érintett értesítést kapott.'); break;
      }
      case 'szabadsag': {
        if (v('datum') && v('datum') < MA) { UI.szabHiba = ['Múltbeli napra nem kérhető.']; break; }
        var sk = L.szabadsagKer(S, { szemelyId: sajatSzemelyId(), datum: v('datum'), ig: v('ig') || '', tipus: v('tipus'), megjegyzes: v('megjegyzes'), most: most() });
        UI.szabHiba = sk.ok ? [] : [sk.hiba];
        if (sk.ok) { ment(); toast('Elküldve a vezetőnek elfogadásra.'); }
        break;
      }
      case 'loterheles': {
        var lt = L.loTerhelesBeallit(S, form.getAttribute('data-id'), { hetiMaxNap: v('hetiMaxNap'), maxNapiOra: v('maxNapiOra'), lovasSzint: v('lovasSzint') }, enV4());
        if (!lt.ok) { toast(lt.hiba); return; }
        ment(); toast('Keret mentve: ' + lo(form.getAttribute('data-id')).nev + '.'); break;
      }
      case 'palyament': {
        var pm = L.palyaMent(S, { id: form.getAttribute('data-id') || '', nev: v('nev'), kapacitas: v('kapacitas'), fedett: fd.get('fedett') === 'on' }, enV4());
        UI.palyaHiba = pm.ok ? [] : [pm.hiba]; UI.palyaKezNyitva = true;
        if (pm.ok) { ment(); toast('Pálya mentve: ' + pm.palya.nev + '.'); }
        break;
      }
      case 'palyalezar': {
        var pz = L.palyaLezar(S, form.getAttribute('data-id'), { ok: v('ok'), tol: v('tol'), ig: v('ig'), tolIdo: v('tolIdo'), igIdo: v('igIdo'), most: most() }, enV4());
        UI.palyaHiba = pz.ok ? [] : [pz.hiba]; UI.palyaKezNyitva = true;
        if (pz.ok) { ment(); toast('Pálya lezárva' + (pz.erintett.length ? '. Figyelem: ' + pz.erintett.length + ' óra / bejegyzés áll ott, tedd át őket.' : '.')); }
        break;
      }
      case 'berlettipus': {
        var bt0 = L.berletTipusMent(S, { id: form.getAttribute('data-id') || '', nev: v('nev'), alkalom: v('alkalom'), ervenyesNap: v('ervenyesNap'), oratipusok: fd.getAll('oratipus') });
        UI.berletHiba = bt0.ok ? [] : bt0.hibak;
        if (bt0.ok) { ment(); toast('Bérletfajta mentve: ' + bt0.tipus.nev + '.'); }
        break;
      }
      case 'berletkiad': {
        var bk = L.berletKiad(S, v('tanuloId'), v('tipusId'), v('kezdet'));
        UI.kiadHiba = bk.ok ? [] : [bk.hiba];
        if (bk.ok) { ment(); toast('Bérlet kiadva: ' + tanulo(bk.berlet.tanuloId).nev + ', ' + L.datumSzoveg(bk.berlet.lejarat) + '-ig.'); }
        break;
      }
      case 'ismerteto': {
        var bn = fd.getAll('btNev'), ba = fd.getAll('btAr');
        var im = L.ismertetoMent(S, { varos: v('varos'), cim: v('cim'), telefon: v('telefon'), email: v('email'), nyitvatartas: v('nyitvatartas'), leiras: v('leiras'),
          lat: v('lat'), lng: v('lng'), oktatas: fd.getAll('oktatas'), szintek: fd.getAll('szintek'), nyilvanos: fd.get('nyilvanos') === 'on',
          berTartas: bn.map(function (n, i) { return { nev: n, ar: String(ba[i] || '').trim() }; }) });
        UI.ismHiba = im.ok ? [] : im.hibak;
        if (im.ok) { ment(); toast('Nyilvános adatlap mentve.'); }
        break;
      }
      case 'tmeghivo': {
        var tm = L.meghivoLetrehoz(T, { lovardaId: T.aktiv, nev: v('nev'), email: v('email'), telefon: v('telefon'), szerep: v('szerep'), gyerekNev: v('gyerekNev'), tanuloId: v('tanuloId'), kuldo: enV4() }, new Date().toISOString());
        UI.tmNyitva = true;
        if (!tm.ok) { UI.tmHiba = tm.hiba; break; }
        UI.tmHiba = ''; ment(); toast('Meghívó kész, kód: ' + tm.meghivo.kod + '.'); break;
      }
      case 'beallitas': {
        var bm = L.beallitasMent(S, { ablakTol: v('ablakTol'), ablakIg: v('ablakIg'), tanuloOktato: v('tanuloOktato'), loBeosztas: v('loBeosztas'),
                                      alomTragya: v('alomTragya'), alomCsere: v('alomCsere'), routine_grace_minutes: v('routine_grace_minutes'), settlement_grace_hours: v('settlement_grace_hours'), lemondasiHatarOra: v('lemondasiHatarOra'), visszajelzesSablon: v('visszajelzesSablon'),
                                      atadasHatarOra: v('atadasHatarOra'), elokeszitesOpcio: v('elokeszitesOpcio') || null,
                                      atadasRovidAblakOra: v('atadasRovidAblakOra'), atadasAblakZarasPerc: v('atadasAblakZarasPerc'), elokeszitesElottePerc: v('elokeszitesElottePerc') }, enV4());
        UI.beallHiba = bm.ok ? [] : bm.hibak;
        if (bm.ok) { ment(); toast('Beállítások mentve.'); }
        break;
      }
      case 'rosszido': {
        var ri = L.rosszIdo(S, { palyaId: v('palyaId'), datum: v('datum'), tolIdo: v('tolIdo'), igIdo: v('igIdo'), okKod: v('okKod') || 'rosszido', okSzoveg: v('okSzoveg'), most: most() }, enV4());
        UI.rosszHiba = ri.ok ? [] : [ri.hiba];
        if (!ri.ok) { UI.rosszEredmeny = null; break; }
        UI.rosszEredmeny = { db: ri.erintett.length, sorok: ri.erintett.map(function (x) { return { id: x.tetel.id, javaslat: x.javaslat }; }) };
        ment(); toast('Lezárva (' + ri.lezaras.ok + '); ' + ri.erintett.length + ' érintett értesítve.'); break;
      }
      case 'tagmod': {
        var tmd = L.tagModosit(T, T.aktiv, form.getAttribute('data-id'), { nev: v('nev'), telefon: v('telefon'), vezetoEdzo: form.querySelector('[name="vezetoEdzo"]') ? fd.get('vezetoEdzo') === 'on' : null }, enV4());
        UI.tagHiba = tmd.ok ? '' : tmd.hiba;
        if (tmd.ok) { UI.tagSzerk = ''; ment(); toast('Tag módosítva.'); }
        break;
      }
      case 'bertotakarmany': {
        var lid = form.getAttribute('data-id'), kat = fd.getAll('kategoria'), kf = fd.getAll('kiegFajta'), fj = fd.getAll('fajta'), eg = fd.getAll('egyseg');
        var rg = fd.getAll('reggel'), db2 = fd.getAll('delben'), es = fd.getAll('este');
        var sorok = kat.map(function (k, i) { return { kategoria: k, kiegFajta: kf[i], fajta: fj[i], egyseg: eg[i], reggel: rg[i], delben: db2[i], este: es[i] }; });
        var bt = L.bertoTakarmanyMent(S, lid, sorok, en());
        UI.takHiba[lid] = bt.ok ? [] : bt.hibak;
        if (bt.ok) { UI.takUjSor[lid] = 0; ment(); toast('Takarmány mentve: a lovász napi listáján megjelenik.'); }
        break;
      }
      case 'bertokeres': {
        var bkid = form.getAttribute('data-id');
        var bk = L.bertoKeresFelvesz(S, { loId: bkid, szoveg: v('szoveg'), ido: v('ido'), datum: v('datum') || MA, rendszeres: fd.get('rendszeres') === 'on' }, en());
        UI.bkHiba[bkid] = bk.ok ? [] : [bk.hiba];
        if (bk.ok) { ment(); toast('Kérés elküldve: a lovász listáján pipálható tételként jelenik meg.'); }
        break;
      }
      case 'lomozgatas': {
        var lm = L.lomozgatasRogzit(S, { loId: v('loId'), datum: v('datum'), kezdes: v('kezdes'), perc: v('perc'), mit: v('mit'), megjegyzes: v('megjegyzes'), kiNev: kulcsNev(en()) }, en());
        UI.mozgHiba = lm.ok ? [] : (lm.hibak || [lm.hiba]);
        if (lm.ok) { ment(); toast('Rögzítve: ' + lo(lm.mozgatas.loId).nev + ', ' + lm.mozgatas.kezdes + '.'); }
        break;
      }
      case 'visszajelzes': {
        var vj = L.visszajelzesKuld(S, form.getAttribute('data-id'), { gyakorolt: v('gyakorolt'), figyeljen: v('figyeljen'), szoveg: v('szoveg') }, enV4(), most());
        if (!vj.ok) { toast(vj.hiba); return; }
        UI.vjFid = ''; ment(); toast('Visszajelzés elküldve (' + kulcsNevV4(vj.cimzett) + ').'); break;
      }
      case 'napikivetel': {
        var nk2 = L.loNapiKivetelAllit(S, form.getAttribute('data-id'), v('datum'), v('maxOra'), enV4());
        if (!nk2.ok) { toast(nk2.hiba); return; }
        ment(); toast('Napi kivétel mentve' + (nk2.tullepi ? '. Figyelem: aznapra már több óra van foglalva, mint a kivétel.' : '.')); break;
      }
      case 'nyilvkereso': UI.keresoSzoveg = v('szoveg'); UI.keresoOktatas = v('oktatas'); UI.keresoSzint = v('szint'); UI.nyilvLv = ''; break;
      case 'naplo': {
        var e = { datum: v('datum'), kezdes: v('kezdes'), perc: +v('perc') || 60, palyaId: v('palyaId'), edzestipus: v('edzestipus'), loId: v('loId'),
                  nev: v('nev'), szerep: UI.szerep === 'vezeto' && ['kulso', 'rendezveny'].indexOf(v('hasznalo')) >= 0 ? v('hasznalo') : UI.szerep, lovasDb: Math.max(1, +v('lovasDb') || 1), megjegyzes: v('megjegyzes'),
                  kiegeszitok: L.kiegeszitokNormal(fd.getAll('kieg')),
                  ar: null, fizetes: null }; // hely a későbbi (fizetős) változatnak; itt nincs használva
        if (UI.szerep === 'berto' && fd.get('ismetlodo') === 'on') {
          var ir = L.ismetlodoFoglalas(S, Object.assign({}, e, { napok: fd.getAll('ismnap'), tol: e.datum, ig: v('ismIg'), maNap: MA }), en());
          UI.naploHiba = ir.ok ? [] : [ir.hiba]; UI.naploFigy = [];
          if (!ir.ok) { UI.naploElo = e; break; }
          ment(); UI.naploElo = null; UI.palyaNap = e.datum;
          toast('Ismétlődő foglalás: ' + ir.letrehozva + ' alkalom lefoglalva' + (ir.kihagyva.length ? ', ' + ir.kihagyva.length + ' nap kimaradt (ütközés: ' + ir.kihagyva[0].hiba + ')' : '') + '.'); break;
        }
        UI.naploHiba = L.naploEllenorzes(S, e); UI.naploFigy = [];
        if (e.datum < MA) UI.naploHiba.push('Múltbeli napra nem lehet beírni.');
        if (!UI.naploHiba.length && e.loId) {
          var fw = L.etetesFigyelmeztetes(S, e.loId, e.datum, e.kezdes, e.perc);
          if (fw && fd.get('megerosit') !== 'on') UI.naploFigy = [fw];
          if (fw) e.etetesUtan = true;
        }
        if (UI.naploHiba.length || UI.naploFigy.length) { UI.naploElo = e; break; }
        e.id = ujId('pn'); S.palyaNaplo.push(e); ment(); UI.palyaNap = e.datum; UI.naploElo = null; UI.talalat = null;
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
        var ff = L.feladatFelvesz(S, { datum: v('datum') || MA, tipus: v('tipus'), ido: v('ido'), loIdk: fd.getAll('lovak'), megjegyzes: v('megjegyzes'),
                                       felelos: v('felelos'), maNap: MA, felvette: kulcsNev(en()), most: most() }, en());
        UI.feladatHiba = ff.ok ? [] : ff.hibak;
        if (!ff.ok) break;
        ment(); toast('Feladat felvéve: ' + L.FELADAT_TIPUSOK[v('tipus')] + (ff.feladat.felelos ? ' (' + kulcsNev(ff.feladat.felelos) + ')' : '') + '.'); break;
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
        UI.meghivoHiba = ''; ment(); toast('Meghívó kész, kód: ' + mr.meghivo.kod + '.'); break;
      }
      case 'elfogad': {
        var er = L.meghivoElfogad(T, v('kod'), new Date().toISOString());
        if (!er.ok) { UI.meghivoHiba = er.hiba; UI.meghivoKod = v('kod'); break; }
        ment(); UI.meghivoUrlap = false; UI.meghivoHiba = ''; UI.meghivoKod = '';
        UI.szemely = er.szemely.id; aktival(er.lovardaId); uiReset(); UI.szerep = er.szerep;
        try { history.replaceState(null, '', String(location.href).split('?')[0]); } catch (e3) { /* file:// alatt is mehet */ }
        toast('Üdv, ' + er.szemely.nev + '! ' + lovardaNev() + ' · ' + SZEREPEK[er.szerep] + '.'); break;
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
        if (f.loId || !L.oraLoJog(S, enV4(), f)) f.loId = L.oraLoValaszt(S, enV4(), Object.assign({}, f, { tanuloId: u.tanuloId || '', szint: u.ujSzint }), f.loId);
        if (!f.loId) UI.oraHiba.push(L.oraLoJog(S, enV4(), f) ? 'Válassz iskola lovat.' : 'Erre az időpontra nincs szabad iskola ló.');
        // v6 / A2: tiltott lóra (pihenő, állatorvos, jelzés, plafon) csak felülbírálással, kötelező okkal, naplózva
        var fbNaplo = null;
        if (!UI.oraHiba.length && f.loId && L.loAkadalyok(S, f).some(function (a) { return a.felulirhato; })) {
          if (!u.felulir) UI.oraHiba = ['A kiválasztott ló ebben az idősávban nem választható: pipáld be a felülbírálást, és írd be az okát, vagy válassz másik lovat.'];
          else { var fbr = L.loFelulbiralas(S, f, enV4(), u.felulIndok, most()); if (!fbr.ok) UI.oraHiba = [fbr.hiba]; else fbNaplo = fbr.naplo || null; }
        }
        var felulir = !!fbNaplo;
        if (!UI.oraHiba.length) UI.oraHiba = L.foglalasEllenorzes(S, f, null, { beosztas: false, felulir: felulir });
        if (UI.oraHiba.length) { if (fbNaplo) S.loFelulbiralasok = S.loFelulbiralasok.filter(function (x) { return x !== fbNaplo; }); break; }
        if (!t) { t = { id: ujId('t'), nev: u.ujNev.trim(), telefon: u.ujTel.trim(), szint: u.ujSzint, oktatoId: f.oktatoId, celok: '', fejlesztendo: '', tudas: '' }; S.tanulok.push(t); }
        f.kiegeszitok = L.kiegeszitokNormal(u.kieg); f.ar = null; f.fizetes = null;
        if (felulir) f.terhelesFelulirva = most();
        var fb = L.alkalmasBerlet(S, t.id, f.datum, f.tipus, most());
        f.fizetesMod = fb ? 'berlet' : 'alkalmi'; f.berletId = fb ? fb.id : null; f.igazolas = {}; f.fizetesIgazolas = {};
        f.id = ujId('f'); f.tanuloId = t.id; f.nev = t.nev; f.telefon = t.telefon; f.szint = t.szint; f.megjegyzes = ''; f.allapot = 'aktiv'; f.letrehozva = new Date().toISOString();
        if (fbNaplo) { fbNaplo.foglalasId = f.id; f.loFelulbiralva = fbNaplo.id; }
        S.foglalasok.push(f); ment(); UI.ujOra = null;
        toast('Óra rögzítve: ' + L.datumSzoveg(f.datum) + ' ' + f.kezdes + ', ' + t.nev + ', ló: ' + lo(f.loId).nev + '.'); break;
      }
      case 'tanulo': {
        var tn = tanulo(form.getAttribute('data-id'));
        // a felelős oktatót a logika állítja (csak a vezető); a letiltott választó nem küld értéket, az nem átírás
        if (fd.has('oktatoId')) { var oa = L.tanuloOktatoAllit(S, tn.id, v('oktatoId'), enV4()); if (!oa.ok) { toast(oa.hiba); return; } }
        // kiskorúnál a név és a telefon itt nem írható (szülő / vezető, naplózva: „A gyerek adatai”)
        (tn.kiskoru ? ['szint', 'tudas', 'celok', 'fejlesztendo'] : ['nev', 'telefon', 'szint', 'tudas', 'celok', 'fejlesztendo']).forEach(function (m) { tn[m] = v(m); });
        if (fd.has('egeszseg')) { var em = L.tanuloEgeszsegMent(S, tn.id, v('egeszseg'), enV4()); if (!em.ok) { toast(em.hiba); return; } }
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
        S.jelzesek.push(jj);
        L.jelzesErtesites(S, jj, jj.ido); // v6 / A4: egészségügyi vagy sürgős jelzés: azonnal egy sor a vezetőnek
        ment();
        toast('Jelzés elküldve: ' + jj.cimzettek.map(kulcsNev).join(', ') + (surg === 'sürgős' ? ' (hangjelzéssel; élesben push + SMS).' : '.')); break;
      }
      case 'foglal': {
        var sel = UI.valasztott;
        foglalasHiba = [];
        // A foglalás a kiválasztott tanítványhoz (szülőnél a kiválasztott gyerekhez) kötődik; a jogkört a logika ellenőrzi.
        var tan = foglaloTanulo();
        if (!tan) { foglalasHiba.push('Előbb válaszd ki, melyik tanítvány vagy.'); break; }
        var fr = L.tanuloFoglal(S, { datum: sel.datum, kezdes: sel.kezdes, tipus: UI.tipus, oktatoId: sel.oktatoId, tanuloId: tan.id, szint: v('szint'),
                                     megjegyzes: v('megjegyzes'), kiegeszitok: fd.getAll('kieg'), elokeszites: v('elokeszites') }, enV4(), most());
        if (!fr.ok) { foglalasHiba = fr.hibak; break; }
        var fg = fr.foglalas;
        ment(); UI.valasztott = null;
        toast('Foglalás rögzítve: ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + (UI.szerep === 'szulo' ? ' (' + fg.nev + ')' : '') + (fg.kiegeszitok.length ? ', ' + fg.kiegeszitok.length + ' kiegészítővel' : '') + '.'); break;
      }
      case 'gyerekadat': {
        var ga = L.gyerekAdatMent(S, form.getAttribute('data-id'), { nev: v('nev'), telefon: v('telefon'), egeszseg: v('egeszseg') }, enV4(), most());
        UI.gyHiba = ga.ok ? '' : ga.hiba;
        if (ga.ok) { ment(); toast(enV4() === 'vezeto' ? 'A gyerek adatai mentve (a módosítás naplózva).' : 'A gyerek adatai mentve.'); }
        break;
      }
      case 'locserefb': {
        var fbc = UI.loCsereFb;
        if (!fbc) break;
        if (!String(v('indok') || '').trim()) { fbc.hiba = 'Írd be a felülbírálás okát (naplózzuk).'; break; }
        var lc = L.oraLoCsere(S, form.getAttribute('data-id'), fbc.loId, enV4(), most(), v('indok'));
        if (!lc.ok) { fbc.hiba = lc.hiba; break; }
        UI.loCsereFb = null;
        ment(); toast('Ló beosztva felülbírálással: ' + lo(fbc.loId).nev + ' (naplózva).'); break;
      }
      case 'gondviselo': {
        var gm = L.gondviseloMent(S, form.getAttribute('data-id'), { nev: v('nev'), telefon: v('telefon'), email: v('email') }, enV4());
        UI.gvHiba = gm.ok ? '' : gm.hiba;
        if (gm.ok) { ment(); toast('Az elérhetőséged mentve.'); }
        break;
      }
      case 'kiskoru': {
        var kk = L.tanuloKiskoruJelol(S, form.getAttribute('data-id'), { gondviseloId: v('gondviseloId'), nev: v('nev'), telefon: v('telefon'), email: v('email') }, enV4());
        UI.kkHiba = kk.ok ? '' : kk.hiba;
        if (kk.ok) { ment(); toast('Kiskorúnak jelölve, gondviselő: ' + kk.gondviselo.nev + '.'); }
        break;
      }
      case 'allatorvos': {
        var av = L.allatorvosiTiltasAllit(S, v('loId'), { tol: v('tol'), ig: v('ig'), ok: v('ok') }, enV4());
        if (!av.ok) { toast(av.hiba); return; }
        ment(); toast('Tiltás rögzítve' + (av.erintettOrak ? ': ' + av.erintettOrak + ' már foglalt óráját osszátok át.' : '.')); break;
      }
      default: return;
    }
    render();
  });

  var huzott = null;
  document.addEventListener('dragstart', function (ev) {
    var li = ev.target.closest && ev.target.closest('.rutin-sor.szerk');
    if (!li) return;
    huzott = li.getAttribute('data-sor');
    try { ev.dataTransfer.setData('text/plain', huzott); ev.dataTransfer.effectAllowed = 'move'; } catch (e) { /* */ }
  });
  document.addEventListener('dragover', function (ev) { if (huzott && ev.target.closest && ev.target.closest('.rutin-sor.szerk')) ev.preventDefault(); });
  document.addEventListener('drop', function (ev) {
    var cel = ev.target.closest && ev.target.closest('.rutin-sor.szerk');
    if (!huzott || !cel) return;
    ev.preventDefault();
    var idk = Array.prototype.map.call(document.querySelectorAll('#rutin-szerk .rutin-sor'), function (x) { return x.getAttribute('data-sor'); });
    var honnan = idk.indexOf(huzott), hova = idk.indexOf(cel.getAttribute('data-sor'));
    huzott = null;
    if (honnan < 0 || hova < 0 || honnan === hova) return;
    idk.splice(hova, 0, idk.splice(honnan, 1)[0]);
    var r = L.rutinSzerkeszt(S, UI.rutinHatokor, UI.rutinDatum, { tipus: 'sorrend', idk: idk });
    if (r.ok) { ment(); render(); }
  });
  document.addEventListener('dragend', function () { huzott = null; });

  function berMezoValt(ev) {
    var el = ev.target, k = el.getAttribute && el.getAttribute('data-bk');
    if (!k || !/^ber(Nev|KiadTol|KiadIg|LejTol|LejIg|Ervenyes)$/.test(k)) return;
    UI[k] = String(el.value || ''); berletSzuroFrissit();
  }
  document.addEventListener('change', berMezoValt);
  document.addEventListener('input', berMezoValt);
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
  render();
})();
