/* Lovarda app minta – felület. A logika a logika.js-ben (window.Lovarda). */
(function () {
  'use strict';
  var L = window.Lovarda;
  var ADAT_KULCS = 'lovarda-minta-adat-v2';
  var UI_KULCS = 'lovarda-minta-ui-v2';
  var app = document.getElementById('app');
  var MA = L.ma();
  var SZEREPEK = { vezeto: 'Vezető', oktato: 'Oktató', lovasz: 'Lovász', berto: 'Bértartó', foglalo: 'Időpontfoglaló' };

  /* ---------- tárolás (localStorage nélkül is működik) ---------- */
  var S, TAROLO = true;
  try { localStorage.getItem('x'); } catch (e) { TAROLO = false; }
  function betolt() {
    try {
      var t = localStorage.getItem(ADAT_KULCS);
      if (t) {
        var x = JSON.parse(t);
        if (x && x.verzio === L.ADAT_VERZIO && Array.isArray(x.lovak)) { S = x; return; }
      }
    } catch (e) { /* nincs tároló vagy sérült adat: minta-adattal indulunk */ }
    S = L.mintaAdat(MA);
  }
  /* true = elmentve; false = a tár tele van (ezt jelezni kell); tároló nélkül csak memóriában él. */
  function ment() {
    if (!TAROLO) return true;
    try { localStorage.setItem(ADAT_KULCS, JSON.stringify(S)); return true; } catch (e) { return false; }
  }
  var UI = { szerep: 'vezeto', vFul: 'attekintes', oFul: 'naptar', lFul: 'etetes', bFul: 'palyak',
             loId: null, tanuloId: null, jelzesSzuro: 'nyitott', oktatoId: 's1', lovaszId: 's3', berto: '',
             pihenoDatum: MA, palyaNap: MA, naptarHet: L.hetfo(MA), naptarOktato: '', statIdo: 'het',
             ujOra: null, oraHiba: [], naploHiba: [], tanKeres: '',
             het: L.hetfo(MA), tipus: 'egyeni', oktatoSzuro: '', valasztott: null, keresTel: '', tema: '' };
  var UI_MENTETT = ['szerep', 'vFul', 'oFul', 'lFul', 'bFul', 'oktatoId', 'lovaszId', 'berto', 'statIdo', 'tipus', 'tema'];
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
  function oktatok() { return S.szemelyzet.filter(function (s) { return s.szerep === 'oktato'; }); }
  function bertartok() {
    var n = [];
    S.lovak.forEach(function (l) { if (l.tulajdon === 'berto' && l.gazdaNev && n.indexOf(l.gazdaNev) < 0) n.push(l.gazdaNev); });
    return n;
  }
  function latjaTanulot() { return UI.szerep === 'vezeto' || UI.szerep === 'oktato'; }
  function avatar(l, nagy) {
    if (l.foto) return '<img class="monogram' + (nagy ? ' nagy' : '') + '" src="' + esc(l.foto) + '" alt="' + esc(l.nev) + ' fotója">';
    var m = String(l.nev || '?').slice(0, 2).toUpperCase();
    return '<span class="monogram' + (nagy ? ' nagy' : '') + '" style="background:' + esc(l.szin || '#7a6a58') + '" aria-hidden="true">' + esc(m) + '</span>';
  }
  function esedCimke(e) {
    var o = { lejart: 'cimke-veszely', hamarosan: 'cimke-figy', rendben: 'cimke-ok', nincs: 'cimke-semleges' }[e.szint];
    return '<span class="cimke ' + o + '">' + esc(e.szoveg) + '</span>';
  }
  function surgCimke(s) {
    var o = { 'sürgős': 'cimke-veszely', 'közepes': 'cimke-figy', 'alacsony': 'cimke-info' }[s] || 'cimke-semleges';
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
      '<div class="halvany kicsi">' + esc(szemely(f0.oktatoId).nev) + ' · ' + esc(palya(f0.palyaId).nev) + '</div>';
    if (latszik) {
      h += '<ul class="lista belso">' + fs.map(function (f) {
        var t = tanulo(f.tanuloId);
        return '<li class="sor-szet"><span>' + (t ? '<a href="#" data-act="tannyit" data-id="' + esc(t.id) + '">' + esc(f.nev) + '</a>' : esc(f.nev)) +
          ' <span class="halvany kicsi">· ' + esc(f.telefon) + ' · ' + esc(f.szint) + ' · ló: ' + esc(lo(f.loId).nev) + '</span></span>' +
          (opts.lemond && f.datum >= MA ? '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button>' : '') + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="kicsi halvany">Iskola lovak: ' + fs.map(function (f) { return esc(lo(f.loId).nev); }).join(', ') + '</div>';
    }
    return h + '</li>';
  }

  /* =================== VEZETŐ =================== */
  function vezeto() {
    var h = fulek([['attekintes', 'Áttekintés'], ['lovak', 'Lovak'], ['istallo', 'Istálló'], ['palyak', 'Pályák'], ['naptar', 'Naptár'],
                   ['tanulok', 'Tanítványok'], ['stat', 'Statisztika'], ['jelzesek', 'Jelzések']], UI.vFul, 'vful');
    switch (UI.vFul) {
      case 'lovak': return h + (UI.loId ? loAdatlap(UI.loId) : lovakLista());
      case 'istallo': return h + istalloNezet();
      case 'palyak': return h + palyakNezet();
      case 'naptar': return h + naptarNezet(null);
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'stat': return h + statNezet();
      case 'jelzesek': return h + jelzesLista();
      default: return h + attekintes();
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
    var h = '<h1>Áttekintés · ' + esc(L.datumSzoveg(MA, true)) + '</h1><div class="csempek">' +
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
  function istalloNezet() {
    var ist = S.istallo, h = '<h1>Istálló</h1>';
    var hontalan = L.hontalanLovak(S);
    if (hontalan.length) h += '<div class="hiba">Box nélküli ló: ' + hontalan.map(function (l) { return esc(l.nev); }).join(', ') + '. Rendeld hozzá lent, vagy az adatlapján.</div>';
    h += '<div class="racs-ketto">';
    ist.sorok.forEach(function (s) {
      var kodok = L.boxKodok(s), n = +s.boxDb || 0;
      var oldalak = s.tipus === 'dupla' ? [kodok.slice(0, n), kodok.slice(n)] : [kodok];
      h += '<section class="kartya"><div class="sor-szet"><h2>' + esc(s.nev) + '</h2><span class="cimke cimke-semleges">' + (s.tipus === 'dupla' ? 'dupla sor' : 'egyes sor') + ' · ' + kodok.length + ' box</span></div><div class="istallo-terkep">';
      oldalak.forEach(function (o, i) {
        if (i === 1) h += '<div class="folyoso">folyosó</div>';
        h += '<div class="box-sor" style="grid-template-columns:repeat(' + Math.max(1, o.length) + ',minmax(0,1fr))">' + o.map(function (kod) {
          var lak = L.boxLakoja(S, kod);
          return '<div class="box' + (lak.length ? ' foglalt' : '') + (lak.length > 1 ? ' tobb' : '') + '"><span class="kod">' + esc(kod) + '</span>' +
            (lak.length ? lak.map(function (l) { return '<a href="#" data-act="lonyit" data-id="' + esc(l.id) + '">' + esc(l.nev) + '</a>'; }).join('<br>') : '<span class="halvany">üres</span>') + '</div>';
        }).join('') + '</div>';
      });
      h += '</div><form data-form="sor" data-id="' + esc(s.id) + '" class="mezok" style="margin-top:12px">' +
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
    h += '<section class="kartya"><h2>Lovak elhelyezése</h2><ul class="lista">' + S.lovak.map(function (l) {
      return '<li class="sor-szet"><span class="sor">' + avatar(l) + '<strong>' + esc(l.nev) + '</strong></span><span class="sor" style="flex:1;justify-content:flex-end">' +
        '<select data-chg="lobox" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' boxa" style="width:auto;min-width:110px"><option value="">nincs box</option>' + opciok(L.osszesBox(S), l.box) + '</select>' +
        '<select data-chg="lokaram" data-id="' + esc(l.id) + '" aria-label="' + esc(l.nev) + ' karámja" style="width:auto;min-width:130px"><option value="">nincs karám</option>' +
        opciok(S.istallo.karamok.map(function (k) { return { v: k.id, t: k.nev }; }), l.karamId) + '</select></span></li>';
    }).join('') + '</ul></section>';
    return h;
  }

  /* ---------- pályák (közös nézet, szerepkör szerint szűrt adatokkal) ---------- */
  function palyakNezet() {
    var d = UI.palyaNap, h = '<h1>Pályák</h1>';
    h += '<div class="het-nav"><button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyanap" data-d="-1" aria-label="Előző nap">‹</button>' +
      '<input type="date" data-chg="palyanap" value="' + esc(d) + '" aria-label="Nap" style="max-width:180px">' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="palyanap" data-d="1" aria-label="Következő nap">›</button></div>';
    h += '<p class="halvany kicsi" style="text-align:center">' + esc(L.datumSzoveg(d, true)) + '</p>';
    if (UI.szerep !== 'lovasz') h += naploUrlap(d);
    h += '<div class="racs-ketto">';
    S.palyak.forEach(function (p) {
      var hasz = L.palyaHasznalatok(S, p.id, d);
      h += '<section class="kartya"><div class="sor-szet"><h2>' + esc(p.nev) + '</h2><span class="cimke cimke-semleges">max. ' + esc(p.kapacitas) + ' lovas</span></div>';
      // óránkénti telítettség-sáv
      h += '<div class="ora-racs" aria-label="Óránként egyszerre bent lévő lovasok">';
      for (var m = L.percbe(L.NYITVA.tol); m < L.percbe(L.NYITVA.ig); m += 60) {
        var n = L.egyidejuLovasok(hasz, L.orara(m), 60);
        var o = n === 0 ? '' : n >= p.kapacitas ? ' tele' : ' van';
        h += '<div class="ora-cella' + o + '" title="' + L.orara(m) + ': ' + n + ' lovas"><span>' + (m / 60) + '</span><b>' + (n || '') + '</b></div>';
      }
      h += '</div>';
      if (!hasz.length) { h += '<p class="ures">Erre a napra nincs bejegyzés.</p></section>'; return; }
      var orak = orakCsoportositva(hasz.filter(function (x) { return x.forras === 'ora'; }).map(function (x) { return x.rekord; }));
      var elemek = orak.map(function (fs) { return { kezdes: fs[0].kezdes, html: oraKartya(fs) }; });
      hasz.filter(function (x) { return x.forras === 'naplo'; }).forEach(function (x) {
        var e = x.rekord;
        var torolheto = UI.szerep === 'vezeto' || (UI.szerep === 'berto' && e.nev === UI.berto) || (UI.szerep === 'oktato' && e.nev === szemely(UI.oktatoId).nev);
        elemek.push({ kezdes: e.kezdes, html: '<li><div class="sor-szet"><span><strong>' + esc(e.kezdes) + '–' + esc(oraVege(e.kezdes, x.perc)) + '</strong> · ' + esc(L.EDZESTIPUSOK[e.edzestipus]) +
          '</span><span class="cimke cimke-semleges">' + esc(x.lovasDb) + ' lovas</span></div><div class="halvany kicsi">' + esc(e.nev) + (e.loId ? ' · ' + esc(lo(e.loId).nev) : '') +
          (e.megjegyzes ? ' · ' + esc(e.megjegyzes) : '') + '</div>' +
          (torolheto && e.datum >= MA ? '<button type="button" class="gomb gomb-szellem gomb-kicsi" style="margin-top:4px" data-act="naplotorol" data-id="' + esc(e.id) + '">Törlés</button>' : '') + '</li>' });
      });
      elemek.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
      h += '<ul class="lista">' + elemek.map(function (x) { return x.html; }).join('') + '</ul></section>';
    });
    return h + '</div>';
  }

  function naploUrlap(d) {
    var nev = '', lovak = S.lovak;
    if (UI.szerep === 'berto') { nev = UI.berto; lovak = S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; }); }
    else if (UI.szerep === 'oktato') nev = szemely(UI.oktatoId).nev;
    return '<details class="kartya"' + (UI.naploHiba.length ? ' open' : '') + '><summary><strong>+ Pálya beírása</strong> <span class="halvany kicsi">(saját edzés: futószár, sík vagy ugró)</span></summary>' +
      hibaDoboz(UI.naploHiba) + '<form data-form="naplo" style="margin-top:12px"><div class="mezok">' +
      '<div><label for="n-p">Pálya</label><select id="n-p" name="palyaId">' + opciok(S.palyak.map(function (p) { return { v: p.id, t: p.nev }; })) + '</select></div>' +
      '<div><label for="n-d">Nap</label><input id="n-d" name="datum" type="date" value="' + esc(d) + '" min="' + MA + '" required></div>' +
      '<div><label for="n-k">Kezdés</label><select id="n-k" name="kezdes">' + idoOpciok('17:00') + '</select></div>' +
      '<div><label for="n-h">Időtartam</label><select id="n-h" name="perc">' + opciok([{ v: 30, t: '30 perc' }, { v: 45, t: '45 perc' }, { v: 60, t: '60 perc' }, { v: 90, t: '90 perc' }], 60) + '</select></div>' +
      '<div class="mezo-teljes"><label>Edzés típusa</label><div class="radio-sor">' + Object.keys(L.EDZESTIPUSOK).map(function (k, i) {
        return '<label><input type="radio" name="edzestipus" value="' + k + '"' + (i === 1 ? ' checked' : '') + '> ' + esc(L.EDZESTIPUSOK[k]) + '</label>';
      }).join('') + '</div></div>' +
      '<div><label for="n-n">Ki lovagol / ki írja be</label><input id="n-n" name="nev" value="' + esc(nev) + '" maxlength="60" required></div>' +
      '<div><label for="n-l">Ló</label><select id="n-l" name="loId">' + (UI.szerep === 'berto' ? '' : '<option value="">nincs megadva</option>') +
      opciok(lovak.map(function (l) { return { v: l.id, t: l.nev }; })) + '</select></div>' +
      '<div><label for="n-db">Lovasok száma</label><input id="n-db" name="lovasDb" type="number" min="1" max="10" value="1"></div>' +
      '<div class="mezo-teljes"><label for="n-m">Megjegyzés</label><input id="n-m" name="megjegyzes" maxlength="120" placeholder="pl. akadályokat felállítom, utána visszapakolom"></div>' +
      '</div><button class="gomb" type="submit">Beírás</button></form></details>';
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
    h += hetNav('naptarhet', UI.naptarHet) + '<div class="napok">';
    for (var i = 0; i < 7; i++) {
      var d = L.napHozzaad(UI.naptarHet, i);
      var csop = orakCsoportositva(napFoglalasai(d, function (f) { return !szuro || f.oktatoId === szuro; }));
      h += '<div class="nap' + (d === MA ? ' ma' : '') + '"><div class="sor-szet"><h3>' + esc(L.datumSzoveg(d, true)) + '</h3>' +
        (d >= MA ? '<button type="button" class="gomb gomb-masod gomb-kicsi" data-act="ujora" data-d="' + d + '" aria-label="Új óra ' + esc(L.datumSzoveg(d)) + '">+ Óra</button>' : '') + '</div>' +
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
        return { v: x.lo.id, t: x.lo.nev + ' – ma már ' + (perc / 60) + ' / ' + x.lo.maxNapiOra + ' óra' };
      }), u.loId) + '</select></div></div>';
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

  /* ---------- jelzések ---------- */
  function jelzesSor(j) {
    var l = lo(j.loId);
    return '<li><div class="sor-szet"><span class="sor">' + avatar(l) + '<span><strong>' + esc(l.nev) + '</strong> – ' + esc(j.tipus) +
      '<br><span class="halvany kicsi">' + esc(szemely(j.kuldoId).nev) + ' · ' + esc(idoSzoveg(j.ido)) + '</span></span></span>' +
      '<span class="sor">' + surgCimke(j.surgosseg) + (j.allapot === 'lezart' ? '<span class="cimke cimke-ok">lezárva</span>' : '') + '</span></div>' +
      (j.szoveg ? '<p style="margin:6px 0 0">' + esc(j.szoveg) + '</p>' : '') +
      (UI.szerep === 'vezeto' ? '<button type="button" class="gomb gomb-kicsi ' + (j.allapot === 'nyitott' ? '' : 'gomb-masod') + '" style="margin-top:6px" data-act="jelzesvalt" data-id="' + esc(j.id) + '">' +
        (j.allapot === 'nyitott' ? 'Lezárás' : 'Újranyitás') + '</button>' : '') + '</li>';
  }
  function jelzesLista() {
    var sz = UI.jelzesSzuro;
    var r = { 'sürgős': 0, 'közepes': 1, 'alacsony': 2 };
    var lista = S.jelzesek.filter(function (j) { return sz === 'mind' || j.allapot === sz; }).sort(function (a, b) {
      if (a.allapot !== b.allapot) return a.allapot === 'nyitott' ? -1 : 1;
      return (r[a.surgosseg] - r[b.surgosseg]) || (a.ido < b.ido ? 1 : -1);
    });
    var db = function (a) { return S.jelzesek.filter(function (j) { return a === 'mind' || j.allapot === a; }).length; };
    return '<h1>Jelzések</h1>' + fulek([['nyitott', 'Nyitott (' + db('nyitott') + ')'], ['lezart', 'Lezárt (' + db('lezart') + ')'], ['mind', 'Mind (' + db('mind') + ')']], sz, 'jszuro') +
      '<section class="kartya">' + (lista.length ? '<ul class="lista">' + lista.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Nincs ilyen jelzés.</p>') + '</section>';
  }
  var jelzesHiba = [];
  function jelzesKuldes(kuldoId) {
    var h = '<section class="kartya"><h1>Jelzés egy lóról</h1>' + hibaDoboz(jelzesHiba) + '<form data-form="jelzes" data-kuldo="' + esc(kuldoId) + '"><div class="mezok">' +
      '<div><label for="j-lo">Ló</label><select id="j-lo" name="loId" required><option value="">Válassz…</option>' + opciok(S.lovak.map(function (l) { return { v: l.id, t: l.nev + ' (' + (l.box || '–') + ')' }; })) + '</select></div>' +
      '<div><label for="j-t">Mi a gond?</label><select id="j-t" name="tipus">' + opciok(L.JELZES_TIPUSOK) + '</select></div>' +
      '<div class="mezo-teljes"><label>Sürgősség</label><div class="radio-sor">' + L.SURGOSSEGEK.map(function (s, i) {
        return '<label><input type="radio" name="surgosseg" value="' + esc(s) + '"' + (i === 1 ? ' checked' : '') + '> ' + esc(s) + '</label>';
      }).join('') + '</div></div>' +
      '<div class="mezo-teljes"><label for="j-sz">Megjegyzés</label><textarea id="j-sz" name="szoveg" maxlength="500" placeholder="Pl. bal elsőre sántít ügetésben"></textarea></div>' +
      '</div><button class="gomb" type="submit">Jelzés küldése a vezetőnek</button></form></section>';
    var sajat = S.jelzesek.filter(function (j) { return j.kuldoId === kuldoId; }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
    return h + '<section class="kartya"><h2>Korábbi jelzéseim</h2>' + (sajat.length ? '<ul class="lista">' + sajat.map(jelzesSor).join('') + '</ul>' : '<p class="ures">Még nem küldtél jelzést.</p>') + '</section>';
  }

  /* =================== OKTATÓ =================== */
  function oktatoNezet() {
    if (!L.keres(S.szemelyzet, UI.oktatoId) || szemely(UI.oktatoId).szerep !== 'oktato') UI.oktatoId = oktatok()[0].id;
    var h = kivalaszto('Melyik oktató vagy?', 'okt', 'oktato', oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoId);
    h += fulek([['naptar', 'Naptár'], ['tanulok', 'Tanítványok'], ['palyak', 'Pályák'], ['stat', 'Statisztika'], ['jelzes', 'Jelzés']], UI.oFul, 'oful');
    switch (UI.oFul) {
      case 'tanulok': return h + (UI.tanuloId ? tanuloAdatlap(UI.tanuloId) : tanulokLista());
      case 'palyak': return h + palyakNezet();
      case 'stat': return h + statNezet();
      case 'jelzes': return h + jelzesKuldes(UI.oktatoId);
      default: return h + naptarNezet(UI.oktatoId);
    }
  }

  /* =================== LOVÁSZ =================== */
  function lovaszNezet() {
    var lovaszok = S.szemelyzet.filter(function (s) { return s.szerep === 'lovasz'; });
    if (!L.keres(lovaszok, UI.lovaszId)) UI.lovaszId = lovaszok[0].id;
    var h = kivalaszto('Ki vagy?', 'lsz', 'lovasz', lovaszok.map(function (o) { return { v: o.id, t: o.nev }; }), UI.lovaszId);
    h += fulek([['etetes', 'Mai etetés'], ['jelzes', 'Jelzés küldése'], ['piheno', 'Pihenőnap'], ['palyak', 'Pályák']], UI.lFul, 'lful');
    if (UI.lFul === 'jelzes') return h + jelzesKuldes(UI.lovaszId);
    if (UI.lFul === 'piheno') return h + pihenoNezet();
    if (UI.lFul === 'palyak') return h + palyakNezet();
    return h + etetesNezet();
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
    var h = '<section class="kartya"><h1>Pihenőnap jelölése</h1><p class="halvany kicsi">Pihenőnapos lóra a naptár és a pályanapló nem enged órát.</p>' +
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
    if (!nevek.length) return '<p class="ures" style="margin-top:16px">Nincs bértartott ló felvéve.</p>';
    if (nevek.indexOf(UI.berto) < 0) UI.berto = nevek[0];
    var h = kivalaszto('Melyik bértartó vagy?', 'brt', 'berto', nevek, UI.berto);
    h += fulek([['palyak', 'Pályák'], ['lovaim', 'Lovaim']], UI.bFul, 'bful');
    if (UI.bFul === 'lovaim') {
      var sajat = S.lovak.filter(function (l) { return l.gazdaNev === UI.berto; });
      return h + sajat.map(function (l) {
        var tak = (S.takarmany[l.id] || []).map(function (s) { return esc(s.fajta) + ': ' + [s.reggel, s.delben, s.este].join(' / ') + ' ' + esc(s.egyseg); }).join('<br>');
        return '<section class="kartya"><div class="sor">' + avatar(l, true) + '<div><h2 style="margin:0">' + esc(l.nev) + '</h2><span class="halvany kicsi">box ' + esc(l.box || '–') + ' · ' + esc(l.fajta) +
          '</span></div></div><p class="kicsi" style="margin-top:8px"><strong>Etetés (reggel / délben / este):</strong><br>' + (tak || '–') + '</p><p class="kicsi"><strong>Állatorvos:</strong> ' + esc(l.allatorvos) +
          '<br><strong>Kovács:</strong> ' + esc(l.kovacs) + '</p></section>' +
          rekordSzekcio(l, 'oltasok', l.nev + ' – oltások', [], 0, false, true) + rekordSzekcio(l, 'egeszseg', l.nev + ' – féregtelenítés, állatorvos', [], 0, false, true);
      }).join('');
    }
    return h + '<p class="halvany kicsi">Az iskolai órákból csak azt látod, hány lovas lesz bent és ki az oktató; a tanulók adatai nem látszanak.</p>' + palyakNezet();
  }

  /* =================== IDŐPONTFOGLALÓ (előzetes, egyszerűsített) =================== */
  var foglalasHiba = [];
  function vendegNezet() {
    var h = '<div class="kartya" style="margin-top:16px;border-color:var(--figy)"><strong>Előzetes változat.</strong> <span class="halvany">Az online foglaló később az oktatói naptárra épül; most az oktatók beosztásából mutat szabad időpontot. Fizetés nincs.</span></div>';
    h += '<h1>Lovasiskola – időpontfoglalás</h1><div class="kartya"><div class="mezok" style="margin-bottom:0">' +
      '<div><label for="v-t">Óratípus</label><select id="v-t" data-chg="vtipus">' + opciok(Object.keys(L.ORATIPUSOK).map(function (k) {
        var t = L.ORATIPUSOK[k]; return { v: k, t: t.nev + ' (' + t.perc + ' perc' + (t.kapacitas > 1 ? ', max. ' + t.kapacitas + ' fő' : '') + ')' };
      }), UI.tipus) + '</select></div>' +
      '<div><label for="v-o">Oktató</label><select id="v-o" data-chg="voktato"><option value="">Bármelyik</option>' + opciok(oktatok().map(function (o) { return { v: o.id, t: o.nev }; }), UI.oktatoSzuro) + '</select></div></div></div>';
    if (UI.valasztott) h += foglaloUrlap();
    h += hetNav('vhet', UI.het) + '<div class="napok">';
    var most = mostIdo();
    for (var i = 0; i < 7; i++) {
      var d = L.napHozzaad(UI.het, i);
      var idok = d < MA ? [] : L.szabadIdopontok(S, d, UI.tipus, UI.oktatoSzuro).filter(function (x) { return x.szabad && (d > MA || x.kezdes > most); });
      h += '<div class="nap' + (d === MA ? ' ma' : '') + '"><h3>' + esc(L.datumSzoveg(d, true)) + '</h3>';
      if (d < MA) h += '<p class="ures kicsi">Elmúlt nap</p>';
      else if (!idok.length) h += '<p class="ures kicsi">Nincs szabad időpont</p>';
      else h += '<div class="idopontok">' + idok.map(function (x) {
        var v = UI.valasztott, sel = v && v.datum === d && v.kezdes === x.kezdes && v.oktatoId === x.oktatoId;
        return '<button type="button" class="idopont" data-act="valaszt" data-d="' + d + '" data-k="' + x.kezdes + '" data-o="' + x.oktatoId + '" aria-pressed="' + !!sel + '">' +
          esc(x.kezdes) + '<small>' + esc(x.oktatoNev.split(' ').slice(-1)[0]) + (x.resztvevo ? ' · ' + x.resztvevo + ' fő' : '') + '</small></button>';
      }).join('') + '</div>';
      h += '</div>';
    }
    h += '</div><section class="kartya" style="margin-top:16px"><h2>Foglalásom lemondása</h2><form data-form="keres" class="sor"><div style="flex:1;min-width:180px"><label for="k-t">Telefonszám, amivel foglaltál</label>' +
      '<input id="k-t" name="tel" type="tel" inputmode="tel" value="' + esc(UI.keresTel) + '" placeholder="+36 30 000 0000"></div><button class="gomb gomb-masod" type="submit" style="align-self:flex-end">Keresés</button></form>';
    if (UI.keresTel) {
      var n = L.telefonNormal(UI.keresTel);
      var sajat = S.foglalasok.filter(function (f) { return L.telefonNormal(f.telefon) === n && f.datum >= MA && f.allapot !== 'lemondva'; })
        .sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
      h += sajat.length ? '<ul class="lista" style="margin-top:12px">' + sajat.map(function (f) {
        return '<li class="sor-szet"><span>' + esc(L.datumSzoveg(f.datum, true)) + ' ' + esc(f.kezdes) + ' · ' + esc(tipusNev(f.tipus)) + ' · ' + esc(f.nev) + ' · ló: ' + esc(lo(f.loId).nev) + '</span>' +
          '<button type="button" class="gomb gomb-veszely gomb-kicsi" data-act="lemond" data-id="' + esc(f.id) + '">Lemondás</button></li>';
      }).join('') + '</ul>' : '<p class="ures">Ezzel a számmal nincs közelgő foglalás.</p>';
    }
    return h + '</section>';
  }
  function foglaloUrlap() {
    var v = UI.valasztott, t = L.ORATIPUSOK[UI.tipus];
    return '<section class="kartya kiemelt-keret" id="foglalo"><div class="sor-szet"><h2>Foglalás: ' + esc(L.datumSzoveg(v.datum, true)) + ', ' + esc(v.kezdes) + '–' + esc(oraVege(v.kezdes, t.perc)) + '</h2>' +
      '<button type="button" class="gomb gomb-szellem gomb-kicsi" data-act="megse">Mégse</button></div><p class="halvany">' + esc(t.nev) + ' óra · oktató: ' + esc(szemely(v.oktatoId).nev) + ' · a lovat az oktató osztja be</p>' +
      hibaDoboz(foglalasHiba) + '<form data-form="foglal"><div class="mezok">' +
      '<div><label for="f-n">Név</label><input id="f-n" name="nev" required maxlength="60" autocomplete="name"></div>' +
      '<div><label for="f-t">Telefon</label><input id="f-t" name="telefon" type="tel" inputmode="tel" required placeholder="+36 30 000 0000" autocomplete="tel"></div>' +
      '<div><label for="f-sz">Szint</label><select id="f-sz" name="szint">' + opciok(L.SZINTEK) + '</select></div>' +
      '<div class="mezo-teljes"><label for="f-m">Megjegyzés (nem kötelező)</label><input id="f-m" name="megjegyzes" maxlength="200"></div>' +
      '</div><button class="gomb" type="submit">Foglalás rögzítése</button></form></section>';
  }

  /* =================== RENDER =================== */
  function render() {
    document.querySelectorAll('.szerepek button').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-szerep') === UI.szerep)); });
    var h;
    try {
      h = { vezeto: vezeto, oktato: oktatoNezet, lovasz: lovaszNezet, berto: bertoNezet, foglalo: vendegNezet }[UI.szerep]();
    } catch (e) {
      h = '<div class="kartya hiba">Hiba a megjelenítésben: ' + esc(e.message) + '. A „Minta adatok visszaállítása” gomb helyreállítja.</div>';
      if (window.console) console.error(e);
    }
    if (!TAROLO) h = '<p class="kartya kicsi halvany" style="margin-top:16px">A böngésző nem enged helyi tárolást: a módosítások csak az oldal bezárásáig élnek.</p>' + h;
    app.innerHTML = h;
    uiMent();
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
      case 'szerep': UI.szerep = el.getAttribute('data-szerep'); UI.valasztott = null; UI.ujOra = null; UI.tanuloId = null; break;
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
        S = L.mintaAdat(MA); ment(); UI.loId = null; UI.tanuloId = null; UI.valasztott = null; UI.ujOra = null; UI.keresTel = '';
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
        UI.ujOra = { datum: el.getAttribute('data-d'), kezdes: '16:00', tipus: 'egyeni', oktatoId: okt, palyaId: 'p1', tanuloId: '', loId: '', ujNev: '', ujTel: '', ujSzint: L.SZINTEK[0] };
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
        var fg = L.keres(S.foglalasok, id);
        if (!window.confirm('Lemondod: ' + fg.nev + ', ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + '?')) return;
        fg.allapot = 'lemondva'; fg.lemondva = new Date().toISOString(); ment(); toast('Óra lemondva.'); break;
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
      case 'lobox': L.keres(S.lovak, id).box = el.value; ment(); break;
      case 'lokaram': L.keres(S.lovak, id).karamId = el.value; ment(); break;
      case 'etet': {
        var k = el.getAttribute('data-k');
        S.etetesNaplo[MA] = S.etetesNaplo[MA] || {};
        if (el.checked) S.etetesNaplo[MA][k] = mostIdo(); else delete S.etetesNaplo[MA][k];
        ment(); break;
      }
      case 'oktato': UI.oktatoId = el.value; UI.ujOra = null; UI.tanuloId = null; break;
      case 'lovasz': UI.lovaszId = el.value; break;
      case 'berto': UI.berto = el.value; UI.naploHiba = []; break;
      case 'naptaroktato': UI.naptarOktato = el.value; UI.ujOra = null; break;
      case 'palyanap': UI.palyaNap = el.value || MA; UI.naploHiba = []; break;
      case 'pihenodatum': UI.pihenoDatum = el.value || MA; break;
      case 'tankeres': UI.tanKeres = el.value.trim(); break;
      case 'ujora': {
        var mz = el.getAttribute('data-mezo');
        UI.ujOra[mz] = el.value;
        if (['ujNev', 'ujTel', 'ujSzint', 'loId'].indexOf(mz) >= 0) return; // nem kell újrarajzolni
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
                  nev: v('nev'), szerep: UI.szerep, lovasDb: Math.max(1, +v('lovasDb') || 1), megjegyzes: v('megjegyzes') };
        UI.naploHiba = L.naploEllenorzes(S, e);
        if (e.datum < MA) UI.naploHiba.push('Múltbeli napra nem lehet beírni.');
        if (UI.naploHiba.length) break;
        e.id = ujId('pn'); S.palyaNaplo.push(e); ment(); UI.palyaNap = e.datum;
        toast('Beírva: ' + palya(e.palyaId).nev + ', ' + L.datumSzoveg(e.datum) + ' ' + e.kezdes + '.'); break;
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
        if (!v('loId')) { jelzesHiba.push('Válaszd ki a lovat.'); break; }
        S.jelzesek.push({ id: ujId('j'), loId: v('loId'), kuldoId: form.getAttribute('data-kuldo'), tipus: v('tipus'), surgosseg: v('surgosseg') || 'közepes',
                          szoveg: v('szoveg'), ido: L.ma() + 'T' + mostIdo(), allapot: 'nyitott' });
        ment(); toast('Jelzés elküldve a vezetőnek.'); break;
      }
      case 'foglal': {
        var sel = UI.valasztott;
        foglalasHiba = [];
        if (!v('nev')) foglalasHiba.push('Add meg a neved.');
        if (!L.telefonErvenyes(v('telefon'))) foglalasHiba.push('Adj meg érvényes telefonszámot (pl. +36 30 000 0000).');
        var fg = { datum: sel.datum, kezdes: sel.kezdes, tipus: UI.tipus, oktatoId: sel.oktatoId, palyaId: L.ORATIPUSOK[UI.tipus].alapPalya };
        var jl = L.javasoltLo(S, fg);
        if (!jl) foglalasHiba.push('Erre az időpontra már nincs szabad ló.');
        else fg.loId = jl.id;
        if (!foglalasHiba.length) foglalasHiba = L.foglalasEllenorzes(S, fg);
        if (foglalasHiba.length) break;
        var nt = L.telefonNormal(v('telefon'));
        var tan = S.tanulok.filter(function (x) { return L.telefonNormal(x.telefon) === nt; })[0];
        if (!tan) { tan = { id: ujId('t'), nev: v('nev'), telefon: v('telefon'), szint: v('szint'), oktatoId: fg.oktatoId, celok: '', fejlesztendo: '', tudas: '' }; S.tanulok.push(tan); }
        fg.id = ujId('f'); fg.tanuloId = tan.id; fg.nev = v('nev'); fg.telefon = v('telefon'); fg.szint = v('szint'); fg.megjegyzes = v('megjegyzes');
        fg.allapot = 'aktiv'; fg.letrehozva = new Date().toISOString();
        S.foglalasok.push(fg); ment(); UI.valasztott = null; UI.keresTel = fg.telefon;
        toast('Foglalás rögzítve: ' + L.datumSzoveg(fg.datum) + ' ' + fg.kezdes + '.'); break;
      }
      case 'keres': UI.keresTel = v('tel'); break;
      default: return;
    }
    render();
  });

  betolt();
  uiBetolt();
  temaAlkalmaz();
  render();
})();
