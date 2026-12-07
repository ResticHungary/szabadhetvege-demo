/* Lovarda app minta – tiszta logika (DOM nélkül), böngészőben és node-ban is fut.
   Böngészőben: window.Lovarda ; node-ban: require('./logika.js') */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lovarda = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FIGYELMEZTETES_NAP = 30;
  var ADAT_VERZIO = 3;

  var ORATIPUSOK = {
    futoszaras: { nev: 'Futószáras', perc: 30, kapacitas: 1, alapPalya: 'p3' },
    egyeni: { nev: 'Egyéni', perc: 60, kapacitas: 1, alapPalya: 'p1' },
    csoportos: { nev: 'Csoportos', perc: 60, kapacitas: 4, alapPalya: 'p1' },
    terep: { nev: 'Terep', perc: 120, kapacitas: 3, alapPalya: null }
  };
  var EDZESTIPUSOK = { futoszar: 'Futószár', sik: 'Síkmunka', ugro: 'Ugróedzés' };
  var NYITVA = { tol: '07:00', ig: '21:00' };
  var SZINTEK = ['Kezdő', 'Haladó kezdő', 'Középhaladó', 'Haladó'];
  var ETKEZESEK = [
    { kulcs: 'reggel', nev: 'Reggel' },
    { kulcs: 'delben', nev: 'Délben' },
    { kulcs: 'este', nev: 'Este' }
  ];
  var JELZES_TIPUSOK = ['Sántít', 'Nem evett', 'Sérülés', 'Kólika gyanú', 'Viselkedés', 'Felszerelés',
                        'Itató / víz', 'Box / alom', 'Karám / kerítés', 'Egyéb megjegyzés'];
  /* A megrendelő kérése: két fokozat. A sürgős hangjelzést ad, és a tulajdonos (vezető) is értesítést kap. */
  var SURGOSSEGEK = ['nem sürgős', 'sürgős'];
  /* Foglaláshoz tehető extrák: egyik sem kötelező, több is választható. */
  var KIEGESZITOK = [
    { kulcs: 'kobak', nev: 'Kobak kölcsönzés' },
    { kulcs: 'mellény', nev: 'Védőmellény kölcsönzés' },
    { kulcs: 'video', nev: 'Videós elemzés az óráról' },
    { kulcs: 'foto', nev: 'Fotózás az óra végén' },
    { kulcs: 'apolas', nev: 'Ló-ápolási bemutató (15 perc)' },
    { kulcs: 'akadaly', nev: 'Akadályok felállítása' },
    { kulcs: 'oktato', nev: 'Oktató kérése az edzéshez' },
    { kulcs: 'loberles', nev: 'Iskola ló bérlése' }
  ];
  var FELADAT_TIPUSOK = {
    almolas: 'Almolás', etetes: 'Etetés', karamba: 'Karámba kivinni', allatorvos: 'Állatorvosnak segíteni (lovak fogása)',
    kovacs: 'Kovácsnak segíteni (ló fogása)', boronalas: 'Boronálás', locsolas: 'Locsolás', egyeb: 'Egyéb'
  };
  var KARBANTARTAS_TIPUSOK = { boronalas: 'Boronálás', locsolas: 'Locsolás' };
  var KARAM_SAVOK = { delelott: { nev: 'délelőtt', ido: '09:00' }, delutan: { nev: 'délután', ido: '14:00' }, mindegy: { nev: 'mindegy', ido: '10:00' } };
  /* Telítettség-szintek (megrendelő: zöld, sárga, narancs, piros). */
  var SZINTEK_TELITETTSEG = {
    zold: 'szabad', sarga: 'többen vannak', narancs: 'sokan vannak', piros: 'telített'
  };
  var NAPNEVEK = ['hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap'];
  var HONAPOK = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];

  /* ---------- dátum (napi pontosság, UTC-alapon számolva: nincs óraátállítási csúszás) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function datumMs(s) {
    var p = String(s).split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  function msDatum(ms) {
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function napHozzaad(s, n) { return msDatum(datumMs(s) + n * 86400000); }
  /* b - a napokban */
  function napKulonbseg(a, b) { return Math.round((datumMs(b) - datumMs(a)) / 86400000); }
  function ma(most) {
    var d = most || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function hetNapja(s) { return (new Date(datumMs(s)).getUTCDay() + 6) % 7; } // 0 = hétfő
  function hetfo(s) { return napHozzaad(s, -hetNapja(s)); }
  function percbe(hhmm) { var p = String(hhmm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function orara(perc) { return pad(Math.floor(perc / 60)) + ':' + pad(perc % 60); }
  function datumSzoveg(s, napnevvel) {
    var d = new Date(datumMs(s));
    var t = HONAPOK[d.getUTCMonth()] + ' ' + d.getUTCDate() + '.';
    return napnevvel ? t + ', ' + NAPNEVEK[hetNapja(s)] : t;
  }

  /* ---------- esedékesség ---------- */
  function esedekesseg(kovetkezo, maNap, figyNap) {
    var hatar = figyNap == null ? FIGYELMEZTETES_NAP : figyNap;
    if (!kovetkezo) return { szint: 'nincs', nap: null, szoveg: 'Nincs megadva' };
    var n = napKulonbseg(maNap, kovetkezo);
    if (n < 0) return { szint: 'lejart', nap: n, szoveg: 'Lejárt ' + (-n) + ' napja' };
    if (n === 0) return { szint: 'hamarosan', nap: 0, szoveg: 'Ma esedékes' };
    if (n <= hatar) return { szint: 'hamarosan', nap: n, szoveg: n + ' nap múlva' };
    return { szint: 'rendben', nap: n, szoveg: n + ' nap múlva' };
  }

  /* Egy lóhoz és típushoz tartozó rekordok közül a legutolsó számít (a régebbi lezárt). */
  function aktualisRekordok(lista) {
    var legutobbi = {};
    (lista || []).forEach(function (r) {
      var k = r.loId + '|' + r.tipus;
      if (!legutobbi[k] || r.datum > legutobbi[k].datum ||
          (r.datum === legutobbi[k].datum && r.id > legutobbi[k].id)) legutobbi[k] = r;
    });
    return Object.keys(legutobbi).map(function (k) { return legutobbi[k]; });
  }

  function lejaroTetelek(allapot, maNap) {
    var ki = [];
    [['oltasok', 'Oltás'], ['patak', 'Pata'], ['egeszseg', 'Állatorvos']].forEach(function (par) {
      aktualisRekordok(allapot[par[0]]).forEach(function (r) {
        var e = esedekesseg(r.kovetkezo, maNap);
        if (e.szint === 'lejart' || e.szint === 'hamarosan') {
          ki.push({ forras: par[0], kategoria: par[1], rekord: r, loId: r.loId, tipus: r.tipus,
                    kovetkezo: r.kovetkezo, esedekesseg: e });
        }
      });
    });
    ki.sort(function (a, b) { return a.kovetkezo < b.kovetkezo ? -1 : a.kovetkezo > b.kovetkezo ? 1 : 0; });
    return ki;
  }

  /* ---------- foglalás, ütközés ---------- */
  function keres(lista, id) {
    for (var i = 0; i < (lista || []).length; i++) if (lista[i].id === id) return lista[i];
    return null;
  }
  function idotartam(f) { return (ORATIPUSOK[f.tipus] || { perc: 60 }).perc; }
  function atfed(a, b) {
    var a0 = percbe(a.kezdes), a1 = a0 + idotartam(a);
    var b0 = percbe(b.kezdes), b1 = b0 + idotartam(b);
    return a0 < b1 && b0 < a1;
  }
  function aktivFoglalasok(allapot, datum, kiveveId) {
    return (allapot.foglalasok || []).filter(function (f) {
      return f.datum === datum && elo(f) && f.id !== kiveveId;
    });
  }
  function naploPerc(e) { return +e.perc || 60; }
  function naploBejegyzesek(allapot, datum, kiveveId) {
    return (allapot.palyaNaplo || []).filter(function (e) { return e.datum === datum && elo(e) && e.id !== kiveveId; });
  }
  /* A ló napi munkája percben: iskolai órák + pályanaplóba beírt edzések. */
  function loNapiPerc(allapot, loId, datum, kiveveId) {
    var orak = aktivFoglalasok(allapot, datum, kiveveId)
      .filter(function (f) { return f.loId === loId; })
      .reduce(function (s, f) { return s + idotartam(f); }, 0);
    var naplo = naploBejegyzesek(allapot, datum, kiveveId)
      .filter(function (e) { return e.loId === loId; })
      .reduce(function (s, e) { return s + naploPerc(e); }, 0);
    return orak + naplo;
  }

  /* Egy pálya egy napi használata egységes alakban (iskolai óra = 1 lovas foglalásonként). */
  function palyaHasznalatok(allapot, palyaId, datum, kiveveId) {
    var ki = [];
    aktivFoglalasok(allapot, datum, kiveveId).forEach(function (f) {
      if (f.palyaId !== palyaId) return;
      ki.push({ forras: 'ora', id: f.id, kezdes: f.kezdes, perc: idotartam(f), lovasDb: 1, tipus: f.tipus, rekord: f });
    });
    naploBejegyzesek(allapot, datum, kiveveId).forEach(function (e) {
      if (e.palyaId !== palyaId) return;
      ki.push({ forras: 'naplo', id: e.id, kezdes: e.kezdes, perc: naploPerc(e), lovasDb: +e.lovasDb || 1, tipus: e.edzestipus, rekord: e });
    });
    return ki.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
  }
  /* A legtöbb egyszerre bent lévő lovas a [kezdes, kezdes+perc) sávban. */
  function egyidejuLovasok(hasznalatok, kezdes, perc) {
    var a0 = percbe(kezdes), a1 = a0 + perc;
    var pontok = [a0];
    hasznalatok.forEach(function (h) { var s = percbe(h.kezdes); if (s > a0 && s < a1) pontok.push(s); });
    var max = 0;
    pontok.forEach(function (t) {
      var n = 0;
      hasznalatok.forEach(function (h) { var s = percbe(h.kezdes); if (s <= t && t < s + h.perc) n += h.lovasDb; });
      if (n > max) max = n;
    });
    return max;
  }
  function palyaKapacitasHiba(allapot, palyaId, datum, kezdes, perc, ujLovas, kiveveId) {
    var p = keres(allapot.palyak, palyaId);
    if (!p) return 'Válassz pályát.';
    var zar = palyaZarva(allapot, palyaId, datum, kezdes, perc);
    if (zar) return p.nev + ' ekkor ' + KARBANTARTAS_TIPUSOK[zar.tipus].toLowerCase() + ' miatt le van zárva (' + zar.kezdes + '–' + orara(percbe(zar.kezdes) + (+zar.perc || 30)) + ').';
    var bent =egyidejuLovasok(palyaHasznalatok(allapot, palyaId, datum, kiveveId), kezdes, perc);
    if (bent + ujLovas > p.kapacitas) {
      return p.nev + ' ebben a sávban tele: már ' + bent + ' lovas lesz bent, a maximum ' + p.kapacitas + '.';
    }
    if (kezdes < NYITVA.tol || orara(percbe(kezdes) + perc) > NYITVA.ig) return p.nev + ' ' + NYITVA.tol + ' és ' + NYITVA.ig + ' között használható.';
    return null;
  }
  /* A ló foglaltsága a pályanaplóban (pl. bértartó edzés, oktatói futószár). */
  function loNaploUtkozes(allapot, loId, datum, kezdes, perc, kiveveId) {
    var a0 = percbe(kezdes), a1 = a0 + perc;
    var hit = null;
    naploBejegyzesek(allapot, datum, kiveveId).forEach(function (e) {
      if (hit || e.loId !== loId) return;
      var b0 = percbe(e.kezdes), b1 = b0 + naploPerc(e);
      if (a0 < b1 && b0 < a1) hit = e;
    });
    return hit;
  }

  /* Visszaadja a hibák listáját; üres lista = a foglalás felvehető. */
  function foglalasEllenorzes(allapot, f, kiveveId, opciok) {
    opciok = opciok || {};
    var hibak = [];
    var tipus = ORATIPUSOK[f.tipus];
    if (!tipus) hibak.push('Ismeretlen óratípus.');
    if (!f.datum || !/^\d{4}-\d{2}-\d{2}$/.test(f.datum)) hibak.push('Hiányzó vagy hibás dátum.');
    if (!f.kezdes || !/^\d{2}:\d{2}$/.test(f.kezdes)) hibak.push('Hiányzó vagy hibás kezdési idő.');
    var oktato = keres(allapot.szemelyzet, f.oktatoId);
    if (!oktato || oktato.szerep !== 'oktato') hibak.push('Válassz oktatót.');
    var lo = keres(allapot.lovak, f.loId);
    var sajatLo = !!f.sajatLo; // fizetős változat: a tanuló a saját lovával jön, iskola ló nem kell
    if (!lo && !sajatLo) hibak.push('Válassz lovat.');
    if (hibak.length) return hibak;

    // A vendég-foglaló az oktató beosztásához kötött; az oktató/vezető bármikor felvehet órát.
    if (opciok.beosztas !== false) {
      var nap = hetNapja(f.datum);
      var beosztas = (allapot.beosztas[f.oktatoId] || {})[nap] || [];
      if (beosztas.indexOf(f.kezdes) < 0) hibak.push(oktato.nev + ' ebben az időpontban nem tart órát.');
    }

    var tobbi = aktivFoglalasok(allapot, f.datum, kiveveId);
    var vege = orara(percbe(f.kezdes) + tipus.perc);

    // Oktató: egy időben egy helyen. Kivétel: ugyanaz a csoportos / terep óra, amíg van hely.
    var csoporttarsak = 0, oktatoUtkozes = null;
    tobbi.forEach(function (o) {
      if (o.oktatoId !== f.oktatoId || !atfed(o, f)) return;
      if (o.tipus === f.tipus && o.kezdes === f.kezdes && tipus.kapacitas > 1) csoporttarsak++;
      else if (!oktatoUtkozes) oktatoUtkozes = o;
    });
    if (oktatoUtkozes) {
      hibak.push(oktato.nev + ' ekkor már másik órát tart (' + oktatoUtkozes.kezdes + '–' +
                 orara(percbe(oktatoUtkozes.kezdes) + idotartam(oktatoUtkozes)) + ', ' +
                 ORATIPUSOK[oktatoUtkozes.tipus].nev.toLowerCase() + ').');
    } else if (csoporttarsak >= tipus.kapacitas) {
      hibak.push('Ez a ' + tipus.nev.toLowerCase() + ' óra betelt (' + tipus.kapacitas + ' fő).');
    }

    if (sajatLo) {
      if (f.kezdes && vege > '23:59') hibak.push('Az óra éjfélen túl érne véget.');
      if (f.tipus !== 'terep') {
        var phs = f.palyaId ? palyaKapacitasHiba(allapot, f.palyaId, f.datum, f.kezdes, tipus.perc, 1, kiveveId) : 'Válassz pályát.';
        if (phs) hibak.push(phs);
      }
      return hibak;
    }
    // Ló: egy időben csak egy órán.
    tobbi.forEach(function (o) {
      if (o.loId === f.loId && atfed(o, f)) {
        hibak.push(lo.nev + ' ekkor már másik órán van (' + o.kezdes + '–' +
                   orara(percbe(o.kezdes) + idotartam(o)) + ').');
      }
    });

    var naploHit = loNaploUtkozes(allapot, f.loId, f.datum, f.kezdes, tipus.perc, null);
    if (naploHit) hibak.push(lo.nev + ' ekkor a pályanapló szerint foglalt (' + naploHit.kezdes + ', ' + (naploHit.nev || '') + ').');

    if (f.tipus !== 'terep') {
      var ph = f.palyaId ? palyaKapacitasHiba(allapot, f.palyaId, f.datum, f.kezdes, tipus.perc, 1, kiveveId) : 'Válassz pályát.';
      if (ph) hibak.push(ph);
    }

    if (!lo.iskolalo) hibak.push(lo.nev + ' nem iskola ló, órára nem osztható be.');
    if ((lo.pihenonapok || []).indexOf(f.datum) >= 0) hibak.push(lo.nev + ' ezen a napon pihenőnapos.');

    var max = (+lo.maxNapiOra || 0) * 60;
    var eddig = loNapiPerc(allapot, f.loId, f.datum, kiveveId);
    if (eddig + tipus.perc > max) {
      hibak.push(lo.nev + ' napi keretét túllépné: ' + (eddig / 60) + ' óra már foglalt, a maximum ' +
                 (+lo.maxNapiOra || 0) + ' óra.');
    }
    if (f.kezdes && vege > '23:59') hibak.push('Az óra éjfélen túl érne véget.');
    return hibak;
  }

  /* Az első ló, amellyel a foglalás hibátlan (a legkevésbé terhelt előre; az etetés utáni
     pihenőbe eső ló a sor végére kerül). */
  function javasoltLo(allapot, f, kiveveId, opciok) {
    var perc = (ORATIPUSOK[f.tipus] || { perc: 60 }).perc;
    var jelolt = (allapot.lovak || []).filter(function (l) { return l.iskolalo; })
      .map(function (l) { return { lo: l, perc: loNapiPerc(allapot, l.id, f.datum, kiveveId),
                                   etet: f.kezdes && etetesUtkozes(allapot, l.id, f.datum, f.kezdes, perc) ? 1 : 0 }; })
      .sort(function (a, b) { return a.etet - b.etet || a.perc - b.perc || (a.lo.nev < b.lo.nev ? -1 : 1); });
    for (var i = 0; i < jelolt.length; i++) {
      var probe = Object.assign({}, f, { loId: jelolt[i].lo.id });
      if (!foglalasEllenorzes(allapot, probe, kiveveId, opciok).length) return jelolt[i].lo;
    }
    return null;
  }

  function alkalmasLovak(allapot, f, kiveveId, opciok) {
    return (allapot.lovak || []).filter(function (l) {
      return l.iskolalo && !foglalasEllenorzes(allapot, Object.assign({}, f, { loId: l.id }), kiveveId, opciok).length;
    });
  }
  /* Pályanapló-bejegyzés (bértartó / oktató saját edzése) ellenőrzése. */
  function naploEllenorzes(allapot, e, kiveveId) {
    var hibak = [];
    if (!e.nev) hibak.push('Add meg, ki lovagol / ki írja be.');
    if (!EDZESTIPUSOK[e.edzestipus]) hibak.push('Válassz edzéstípust (futószár, sík, ugró).');
    if (!e.datum || !/^\d{4}-\d{2}-\d{2}$/.test(e.datum)) hibak.push('Hiányzó dátum.');
    if (!e.kezdes || !/^\d{2}:\d{2}$/.test(e.kezdes)) hibak.push('Hiányzó kezdési idő.');
    var perc = naploPerc(e);
    if (perc < 15 || perc > 240) hibak.push('Az időtartam 15 és 240 perc között legyen.');
    if (hibak.length) return hibak;
    var ph = palyaKapacitasHiba(allapot, e.palyaId, e.datum, e.kezdes, perc, +e.lovasDb || 1, kiveveId);
    if (ph) hibak.push(ph);
    if (e.loId) {
      var lo = keres(allapot.lovak, e.loId);
      if (!lo) { hibak.push('Ismeretlen ló.'); return hibak; }
      var a0 = percbe(e.kezdes), a1 = a0 + perc;
      aktivFoglalasok(allapot, e.datum).forEach(function (f) {
        var b0 = percbe(f.kezdes), b1 = b0 + idotartam(f);
        if (f.loId === e.loId && a0 < b1 && b0 < a1) hibak.push(lo.nev + ' ekkor iskolai órán van (' + f.kezdes + ').');
      });
      var hit = loNaploUtkozes(allapot, e.loId, e.datum, e.kezdes, perc, kiveveId);
      if (hit) hibak.push(lo.nev + ' ekkor már be van írva (' + hit.kezdes + ', ' + (hit.nev || '') + ').');
      if ((lo.pihenonapok || []).indexOf(e.datum) >= 0) hibak.push(lo.nev + ' ezen a napon pihenőnapos.');
      if (lo.iskolalo) {
        var eddig = loNapiPerc(allapot, e.loId, e.datum, kiveveId);
        if (eddig + perc > (+lo.maxNapiOra || 0) * 60) hibak.push(lo.nev + ' napi keretét túllépné (max. ' + lo.maxNapiOra + ' óra).');
      }
    }
    return hibak;
  }

  /* Egy nap foglalható időpontjai adott óratípusra (oktatónként). */
  function szabadIdopontok(allapot, datum, tipus, oktatoSzuro) {
    var nap = hetNapja(datum);
    var ki = [];
    (allapot.szemelyzet || []).forEach(function (sz) {
      if (sz.szerep !== 'oktato') return;
      if (oktatoSzuro && oktatoSzuro !== sz.id) return;
      ((allapot.beosztas[sz.id] || {})[nap] || []).forEach(function (kezdes) {
        var f = { datum: datum, kezdes: kezdes, tipus: tipus, oktatoId: sz.id, palyaId: (ORATIPUSOK[tipus] || {}).alapPalya || null };
        var lo = javasoltLo(allapot, f);
        var resztvevo = aktivFoglalasok(allapot, datum).filter(function (o) {
          return o.oktatoId === sz.id && o.kezdes === kezdes && o.tipus === tipus;
        }).length;
        ki.push({ datum: datum, kezdes: kezdes, oktatoId: sz.id, oktatoNev: sz.nev,
                  szabad: !!lo, javasoltLoId: lo ? lo.id : null, resztvevo: resztvevo });
      });
    });
    ki.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : (a.oktatoNev < b.oktatoNev ? -1 : 1); });
    return ki;
  }

  /* ---------- istálló ---------- */
  function boxKodok(sor) {
    var n = (+sor.boxDb || 0) * (sor.tipus === 'dupla' ? 2 : 1), ki = [];
    for (var i = 1; i <= n; i++) ki.push(sor.kod + i);
    return ki;
  }
  function osszesBox(allapot) {
    var ki = [];
    ((allapot.istallo || {}).sorok || []).forEach(function (s) { ki = ki.concat(boxKodok(s)); });
    return ki;
  }
  function boxLakoja(allapot, kod) {
    return (allapot.lovak || []).filter(function (l) { return l.box === kod; });
  }
  function hontalanLovak(allapot) {
    var boxok = osszesBox(allapot);
    return (allapot.lovak || []).filter(function (l) { return !l.box || boxok.indexOf(l.box) < 0; });
  }

  /* ---------- statisztika ---------- */
  function napok(tol, ig) { var ki = []; for (var d = tol; d <= ig; d = napHozzaad(d, 1)) ki.push(d); return ki; }
  function loStat(allapot, loId, tol, ig) {
    var lo = keres(allapot.lovak, loId) || {};
    var osszes = 0, csucs = 0, tulNap = 0, dolgozott = 0;
    napok(tol, ig).forEach(function (d) {
      var p = loNapiPerc(allapot, loId, d);
      osszes += p; if (p > csucs) csucs = p; if (p) dolgozott++;
      if (lo.iskolalo && p > (+lo.maxNapiOra || 0) * 60) tulNap++;
    });
    var nap = napok(tol, ig).length;
    return { ora: osszes / 60, csucsOra: csucs / 60, dolgozottNap: dolgozott, tulNap: tulNap,
             keretOra: (+lo.maxNapiOra || 0) * nap, kihasznaltsag: lo.maxNapiOra ? osszes / 60 / ((+lo.maxNapiOra) * nap) : 0 };
  }
  function palyaStat(allapot, palyaId, tol, ig) {
    var nyitva = percbe(NYITVA.ig) - percbe(NYITVA.tol);
    var foglalt = 0, lovasPerc = 0, csucs = 0, alkalom = 0;
    napok(tol, ig).forEach(function (d) {
      var h = palyaHasznalatok(allapot, palyaId, d);
      alkalom += h.length;
      var lefedett = {};
      h.forEach(function (x) {
        lovasPerc += x.perc * x.lovasDb;
        for (var t = percbe(x.kezdes); t < percbe(x.kezdes) + x.perc; t += 15) lefedett[t] = 1;
        var c = egyidejuLovasok(h, x.kezdes, x.perc); if (c > csucs) csucs = c;
      });
      foglalt += Object.keys(lefedett).length * 15;
    });
    var nap = napok(tol, ig).length;
    return { foglaltOra: foglalt / 60, lovasOra: lovasPerc / 60, csucsLovas: csucs, alkalom: alkalom,
             kihasznaltsag: foglalt / (nyitva * nap) };
  }
  /* Oktatói óraszám: a csoportos óra egyszer számít, akárhány lovas van rajta. */
  function oktatoStat(allapot, oktatoId, tol, ig) {
    var orak = {}, lovas = 0;
    (allapot.foglalasok || []).forEach(function (f) {
      if (f.oktatoId !== oktatoId || !elo(f) || f.datum < tol || f.datum > ig) return;
      orak[f.datum + f.kezdes + f.tipus] = idotartam(f); lovas++;
    });
    var perc = Object.keys(orak).reduce(function (s, k) { return s + orak[k]; }, 0);
    return { alkalom: Object.keys(orak).length, ora: perc / 60, lovas: lovas };
  }

  function telefonNormal(t) {
    var d = String(t || '').replace(/\D/g, '');
    if (d.indexOf('06') === 0) d = '36' + d.slice(2);
    return d;
  }
  function telefonErvenyes(t) { var d = telefonNormal(t); return d.length >= 9 && d.length <= 12; }

  /* ---------- etetés ---------- */
  function etetesiAdag(allapot, loId, etkezes) {
    return (allapot.takarmany[loId] || []).filter(function (s) { return +s[etkezes] > 0; })
      .map(function (s) { return { fajta: s.fajta, mennyiseg: +s[etkezes], egyseg: s.egyseg }; });
  }
  function etetesAllapot(allapot, datum) {
    var naplo = (allapot.etetesNaplo || {})[datum] || {};
    var osszes = 0, kesz = 0;
    (allapot.lovak || []).forEach(function (l) {
      ETKEZESEK.forEach(function (e) {
        if (!etetesiAdag(allapot, l.id, e.kulcs).length) return;
        osszes++;
        if (naplo[l.id + '|' + e.kulcs]) kesz++;
      });
    });
    return { osszes: osszes, kesz: kesz };
  }

  /* =================== 3. kör (a megrendelő visszajelzése) =================== */

  /* ---------- kiegészítők: nem kötelező, több is választható ---------- */
  function kiegeszitokNormal(lista) {
    var ismert = KIEGESZITOK.map(function (k) { return k.kulcs; }), ki = [];
    (lista || []).forEach(function (k) { if (ismert.indexOf(k) >= 0 && ki.indexOf(k) < 0) ki.push(k); });
    return ki;
  }
  function kiegeszitoNev(k) { for (var i = 0; i < KIEGESZITOK.length; i++) if (KIEGESZITOK[i].kulcs === k) return KIEGESZITOK[i].nev; return k; }

  /* ---------- pálya-karbantartás (boronálás, locsolás): foglalást tiltó időpont ---------- */
  function karbantartasok(allapot, palyaId, datum) {
    return (allapot.palyaKarbantartas || []).filter(function (k) {
      return (!palyaId || k.palyaId === palyaId) && (!datum || k.datum === datum);
    }).sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
  }
  function palyaZarva(allapot, palyaId, datum, kezdes, perc) {
    var a0 = percbe(kezdes), a1 = a0 + (+perc || 60), hit = null;
    karbantartasok(allapot, palyaId, datum).forEach(function (k) {
      var b0 = percbe(k.kezdes), b1 = b0 + (+k.perc || 30);
      if (!hit && a0 < b1 && b0 < a1) hit = k;
    });
    return hit;
  }
  /* Karbantartás csak oda tehető, ahol akkor senki nincs beírva. */
  function karbantartasEllenorzes(allapot, k, kiveveId) {
    var hibak = [];
    var p = keres(allapot.palyak, k.palyaId);
    if (!p) hibak.push('Válassz pályát.');
    if (!KARBANTARTAS_TIPUSOK[k.tipus]) hibak.push('Válassz típust (boronálás / locsolás).');
    if (!k.datum || !/^\d{4}-\d{2}-\d{2}$/.test(k.datum)) hibak.push('Hiányzó dátum.');
    if (!k.kezdes || !/^\d{2}:\d{2}$/.test(k.kezdes)) hibak.push('Hiányzó kezdési idő.');
    if (hibak.length) return hibak;
    var perc = +k.perc || 30;
    var bent = egyidejuLovasok(palyaHasznalatok(allapot, k.palyaId, k.datum), k.kezdes, perc);
    if (bent) hibak.push(p.nev + ': ebben a sávban már ' + bent + ' lovas van beírva, előbb velük egyeztess.');
    var masik = (allapot.palyaKarbantartas || []).filter(function (x) {
      return x.id !== kiveveId && x.palyaId === k.palyaId && x.datum === k.datum &&
        percbe(x.kezdes) < percbe(k.kezdes) + perc && percbe(k.kezdes) < percbe(x.kezdes) + (+x.perc || 30);
    });
    if (masik.length) hibak.push('Erre a sávra már van karbantartás (' + masik[0].kezdes + ').');
    return hibak;
  }
  /* Az utolsó ELVÉGZETT boronálás / locsolás (a lovász pipája szerint). */
  function utolsoKarbantartas(allapot, palyaId, tipus) {
    var best = null;
    (allapot.palyaKarbantartas || []).forEach(function (k) {
      if (k.palyaId !== palyaId || k.tipus !== tipus || !k.kesz) return;
      var kulcs = k.datum + 'T' + k.kesz;
      if (!best || kulcs > best.kulcs) best = { kulcs: kulcs, datum: k.datum, ido: k.kesz, ki: k.keszNev || '', rekord: k };
    });
    return best;
  }
  function kovetkezoKarbantartas(allapot, palyaId, tipus, maNap) {
    var lista = (allapot.palyaKarbantartas || []).filter(function (k) {
      return k.palyaId === palyaId && k.tipus === tipus && !k.kesz && k.datum >= maNap;
    }).sort(function (a, b) { return (a.datum + a.kezdes) < (b.datum + b.kezdes) ? -1 : 1; });
    return lista[0] || null;
  }

  /* ---------- telítettség: zöld / sárga / narancs / piros ---------- */
  function telitettsegSzint(bent, kap, zarva) {
    if (zarva) return { kod: 'piros', szoveg: 'lezárva' };
    var a = kap > 0 ? bent / kap : 1;
    var kod = a >= 1 ? 'piros' : a >= 0.75 ? 'narancs' : a >= 0.5 ? 'sarga' : 'zold';
    return { kod: kod, szoveg: bent === 0 ? 'üres' : SZINTEK_TELITETTSEG[kod] };
  }
  function palyaSavTelitettseg(allapot, palyaId, datum, kezdes, perc) {
    var p = keres(allapot.palyak, palyaId) || { kapacitas: 0 };
    var zar = palyaZarva(allapot, palyaId, datum, kezdes, perc);
    var bent = egyidejuLovasok(palyaHasznalatok(allapot, palyaId, datum), kezdes, perc);
    var sz = telitettsegSzint(bent, p.kapacitas, zar);
    return { bent: bent, kap: p.kapacitas, zarva: zar, kod: sz.kod, szoveg: sz.szoveg };
  }
  /* Egy pálya egy napja óránként + napi összesítő (átlagos arány, teljesen szabad órák). */
  function palyaNapOsszesito(allapot, palyaId, datum) {
    var orak = [], ossz = 0, szabadOra = 0, telitett = 0;
    for (var m = percbe(NYITVA.tol); m < percbe(NYITVA.ig); m += 60) {
      var t = palyaSavTelitettseg(allapot, palyaId, datum, orara(m), 60);
      t.kezdes = orara(m);
      orak.push(t);
      ossz += t.zarva ? 1 : Math.min(1, t.kap ? t.bent / t.kap : 1);
      if (!t.zarva && t.bent === 0) szabadOra++;
      if (t.kod === 'piros') telitett++;
    }
    var atlag = ossz / orak.length;
    var kod = atlag >= 0.75 ? 'piros' : atlag >= 0.5 ? 'narancs' : atlag >= 0.25 ? 'sarga' : 'zold';
    return { orak: orak, atlag: atlag, kod: kod, szabadOra: szabadOra, telitettOra: telitett };
  }
  /* Az összes pálya együtt egy idősávban (a naptár napi csíkjához). */
  function osszesPalyaSav(allapot, datum, kezdes, perc) {
    var bent = 0, kap = 0;
    (allapot.palyak || []).forEach(function (p) {
      var t = palyaSavTelitettseg(allapot, p.id, datum, kezdes, perc);
      bent += t.zarva ? p.kapacitas : t.bent; kap += p.kapacitas;
    });
    var sz = telitettsegSzint(bent, kap, false);
    return { bent: bent, kap: kap, kod: sz.kod, szoveg: sz.szoveg };
  }
  /* Szabad hely keresése: mód 'szabad' = van még hely; 'ures' = teljesen üres pálya.
     opts: { palyaIdk, mod, tol (óra), ig (óra), perc, napok: [0..6], kezdoNap, napDb, most: 'HH:MM' } */
  function szabadHelyKereses(allapot, opts) {
    var ki = [];
    var palyaIdk = opts.palyaIdk && opts.palyaIdk.length ? opts.palyaIdk : (allapot.palyak || []).map(function (p) { return p.id; });
    var perc = +opts.perc || 60;
    var tol = Math.max(percbe(NYITVA.tol), (+opts.tol || 0) * 60), ig = Math.min(percbe(NYITVA.ig), (+opts.ig || 24) * 60);
    for (var n = 0; n < (+opts.napDb || 14); n++) {
      var d = napHozzaad(opts.kezdoNap, n);
      if ((opts.napok || [0, 1, 2, 3, 4, 5, 6]).indexOf(hetNapja(d)) < 0) continue;
      for (var m = tol; m + perc <= ig; m += 30) {
        if (n === 0 && opts.most && orara(m) <= opts.most) continue;
        palyaIdk.forEach(function (pid) {
          var t = palyaSavTelitettseg(allapot, pid, d, orara(m), perc);
          if (t.zarva) return;
          if (opts.mod === 'ures' ? t.bent === 0 : t.bent < t.kap) {
            ki.push({ datum: d, kezdes: orara(m), vege: orara(m + perc), palyaId: pid, bent: t.bent, kap: t.kap, kod: t.kod, szoveg: t.szoveg });
          }
        });
      }
    }
    return ki;
  }

  /* ---------- etetés utáni pihenő: edzés-figyelmeztetés ---------- */
  function etetesIdok(allapot) { return allapot.etetesIdok || { reggel: '07:00', delben: '12:00', este: '18:00' }; }
  function etetesUtkozes(allapot, loId, datum, kezdes, perc) {
    var pihen = allapot.etetesUtaniPerc == null ? 60 : +allapot.etetesUtaniPerc;
    if (!pihen || !kezdes) return null;
    var idok = etetesIdok(allapot), a0 = percbe(kezdes), a1 = a0 + (+perc || 60), hit = null;
    ETKEZESEK.forEach(function (e) {
      if (hit || !idok[e.kulcs] || !etetesiAdag(allapot, loId, e.kulcs).length) return;
      var b0 = percbe(idok[e.kulcs]), b1 = b0 + pihen;
      if (a0 < b1 && b0 < a1) hit = { etkezes: e.kulcs, nev: e.nev, etetes: idok[e.kulcs], vege: orara(b1), perc: pihen };
    });
    return hit;
  }
  function etetesFigyelmeztetes(allapot, loId, datum, kezdes, perc) {
    var u = etetesUtkozes(allapot, loId, datum, kezdes, perc);
    if (!u) return null;
    var lo = keres(allapot.lovak, loId) || { nev: 'A ló' };
    return lo.nev + ' ' + u.etetes + '-kor eszik (' + u.nev.toLowerCase() + '): ' + u.vege + '-ig ne legyen komoly edzés.';
  }
  /* A ló egy napja idősávokban: etetés + utána pihenő, órák, saját edzések, pihenőnap. */
  function loNapiIdovonal(allapot, loId, datum) {
    var ki = [], idok = etetesIdok(allapot), pihen = allapot.etetesUtaniPerc == null ? 60 : +allapot.etetesUtaniPerc;
    var lo = keres(allapot.lovak, loId) || {};
    ETKEZESEK.forEach(function (e) {
      if (!etetesiAdag(allapot, loId, e.kulcs).length) return;
      ki.push({ tol: idok[e.kulcs], ig: orara(percbe(idok[e.kulcs]) + pihen), tipus: 'etetes', nev: e.nev + ' etetés + pihenő' });
    });
    aktivFoglalasok(allapot, datum).forEach(function (f) {
      if (f.loId === loId) ki.push({ tol: f.kezdes, ig: orara(percbe(f.kezdes) + idotartam(f)), tipus: 'ora', nev: (ORATIPUSOK[f.tipus] || {}).nev + ' óra' });
    });
    naploBejegyzesek(allapot, datum).forEach(function (e) {
      if (e.loId === loId) ki.push({ tol: e.kezdes, ig: orara(percbe(e.kezdes) + naploPerc(e)), tipus: 'edzes', nev: EDZESTIPUSOK[e.edzestipus] || 'Edzés' });
    });
    if (lo.karamozas && +lo.karamozas.oraNap > 0) {
      var t = (KARAM_SAVOK[lo.karamozas.sav] || KARAM_SAVOK.mindegy).ido;
      ki.push({ tol: t, ig: orara(Math.min(percbe(NYITVA.ig), percbe(t) + lo.karamozas.oraNap * 60)), tipus: 'karam', nev: 'Karám (' + lo.karamozas.oraNap + ' óra)' });
    }
    ki.sort(function (a, b) { return a.tol < b.tol ? -1 : a.tol > b.tol ? 1 : 0; });
    return { pihenonap: (lo.pihenonapok || []).indexOf(datum) >= 0, savok: ki };
  }

  /* ---------- istálló-térkép: oldal + sorszám ---------- */
  function boxHelye(allapot, kod) {
    var sorok = (allapot.istallo || {}).sorok || [];
    for (var i = 0; i < sorok.length; i++) {
      var s = sorok[i], kodok = boxKodok(s), j = kodok.indexOf(kod);
      if (j < 0) continue;
      var n = +s.boxDb || 0;
      if (s.tipus === 'dupla') return { sor: s, oldal: j < n ? 'bal' : 'jobb', sorszam: j < n ? j + 1 : j - n + 1 };
      return { sor: s, oldal: null, sorszam: j + 1 };
    }
    return null;
  }
  function helySzoveg(allapot, kod) {
    var h = boxHelye(allapot, kod);
    if (!h) return 'nincs boxa';
    return h.sor.nev + (h.oldal ? ', ' + h.oldal + ' oldal' : '') + ', ' + h.sorszam + '. box (' + kod + ')';
  }

  /* ---------- almolás, etetés: utolsó időpont ---------- */
  function utolsoAlmolas(allapot, loId) {
    var best = null;
    (allapot.almolasNaplo || []).forEach(function (a) {
      if (a.loId !== loId) return;
      if (!best || (a.datum + a.ido) > (best.datum + best.ido)) best = a;
    });
    return best;
  }
  function utolsoEtetes(allapot, loId) {
    var best = null;
    Object.keys(allapot.etetesNaplo || {}).forEach(function (d) {
      var nap = allapot.etetesNaplo[d];
      ETKEZESEK.forEach(function (e) {
        var v = nap[loId + '|' + e.kulcs];
        if (!v) return;
        var ido = typeof v === 'string' ? v : etetesIdok(allapot)[e.kulcs];
        if (!best || (d + ido) > (best.datum + best.ido)) best = { datum: d, ido: ido, etkezes: e.kulcs, nev: e.nev };
      });
    });
    return best;
  }

  /* ---------- lovász napi feladatai (egy listában, pipálhatóan) ---------- */
  function napiFeladatok(allapot, datum) {
    var ki = [], idok = etetesIdok(allapot), etn = (allapot.etetesNaplo || {})[datum] || {};
    var fk = (allapot.feladatKesz || {});
    ETKEZESEK.forEach(function (e) {
      var lovak = (allapot.lovak || []).filter(function (l) { return etetesiAdag(allapot, l.id, e.kulcs).length; });
      if (!lovak.length) return;
      var kesz = lovak.filter(function (l) { return etn[l.id + '|' + e.kulcs]; }).length;
      ki.push({ kulcs: 'etetes:' + e.kulcs, tipus: 'etetes', ido: idok[e.kulcs], cim: 'Etetés – ' + e.nev.toLowerCase(),
                reszlet: kesz + ' / ' + lovak.length + ' ló', loIdk: lovak.map(function (l) { return l.id; }),
                kesz: kesz === lovak.length ? (typeof etn[lovak[0].id + '|' + e.kulcs] === 'string' ? etn[lovak[0].id + '|' + e.kulcs] : 'kész') : null });
    });
    var boxos = (allapot.lovak || []).filter(function (l) { return l.box; });
    var almolt = boxos.filter(function (l) { return (allapot.almolasNaplo || []).some(function (a) { return a.loId === l.id && a.datum === datum; }); });
    if (boxos.length) {
      ki.push({ kulcs: 'almolas', tipus: 'almolas', ido: '08:00', cim: 'Almolás (boxonként, lent jelöld)', reszlet: almolt.length + ' / ' + boxos.length + ' box',
                loIdk: boxos.map(function (l) { return l.id; }), kesz: almolt.length === boxos.length ? 'kész' : null, csakLista: true });
    }
    karbantartasok(allapot, null, datum).forEach(function (k) {
      var p = keres(allapot.palyak, k.palyaId) || { nev: '?' };
      ki.push({ kulcs: 'karb:' + k.id, tipus: k.tipus, ido: k.kezdes, cim: KARBANTARTAS_TIPUSOK[k.tipus] + ' – ' + p.nev,
                reszlet: k.kezdes + '–' + orara(percbe(k.kezdes) + (+k.perc || 30)) + ', a pálya ekkor le van zárva', loIdk: [], kesz: k.kesz || null });
    });
    (allapot.lovak || []).forEach(function (l) {
      if (!l.karamozas || !(+l.karamozas.oraNap > 0)) return;
      var sav = KARAM_SAVOK[l.karamozas.sav] || KARAM_SAVOK.mindegy;
      var kar = keres((allapot.istallo || {}).karamok, l.karamId);
      ki.push({ kulcs: 'karamozas:' + l.id, tipus: 'karamba', ido: sav.ido, cim: 'Karámozás: ' + l.nev + ' (gazda kérése)',
                reszlet: 'napi ' + l.karamozas.oraNap + ' óra, ' + sav.nev + (kar ? ', ' + kar.nev : '') + (l.karamozas.megjegyzes ? ' – ' + l.karamozas.megjegyzes : ''),
                loIdk: [l.id], kesz: fk[datum + '|karamozas:' + l.id] || null });
    });
    (allapot.feladatok || []).forEach(function (f) {
      if (f.datum !== datum) return;
      ki.push({ kulcs: 'feladat:' + f.id, tipus: f.tipus, ido: f.ido || '', cim: (FELADAT_TIPUSOK[f.tipus] || f.tipus) +
                ((f.loIdk || []).length ? ': ' + f.loIdk.length + ' ló' : ''), reszlet: f.megjegyzes || '', loIdk: f.loIdk || [], kesz: f.kesz || null });
    });
    ki.sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : (a.ido || '99') > (b.ido || '99') ? 1 : 0; });
    return ki;
  }
  /* Pipálás egységesen: igaz = kész (ido), hamis = visszavonva. */
  function feladatPipal(allapot, datum, kulcs, kesz, ido, kiNev) {
    var p = String(kulcs).split(':'), tipus = p[0], id = p.slice(1).join(':');
    if (tipus === 'etetes') {
      allapot.etetesNaplo = allapot.etetesNaplo || {};
      var nap = allapot.etetesNaplo[datum] = allapot.etetesNaplo[datum] || {};
      (allapot.lovak || []).forEach(function (l) {
        if (!etetesiAdag(allapot, l.id, id).length) return;
        if (kesz) { if (!nap[l.id + '|' + id]) nap[l.id + '|' + id] = ido; } else delete nap[l.id + '|' + id];
      });
      return true;
    }
    if (tipus === 'karb') {
      var k = keres(allapot.palyaKarbantartas, id); if (!k) return false;
      k.kesz = kesz ? ido : null; k.keszNev = kesz ? (kiNev || '') : ''; return true;
    }
    if (tipus === 'feladat') {
      var f = keres(allapot.feladatok, id); if (!f) return false;
      f.kesz = kesz ? ido : null; f.keszNev = kesz ? (kiNev || '') : ''; return true;
    }
    if (tipus === 'karamozas') {
      allapot.feladatKesz = allapot.feladatKesz || {};
      if (kesz) allapot.feladatKesz[datum + '|' + kulcs] = ido; else delete allapot.feladatKesz[datum + '|' + kulcs];
      return true;
    }
    return false;
  }

  /* ---------- jelzések és vészjelzés: ki kinek ---------- */
  /* Azonosítók: 'vezeto' · 'oktato:<id>' · 'lovasz:<id>' · 'berto:<név>'. Címzett lehet szerepkör ('lovasz')
     vagy konkrét azonosító ('berto:Rácz Viktória'). */
  function identitasok(allapot) {
    var ki = [{ kulcs: 'vezeto', nev: 'Vezető (tulajdonos)', szerep: 'vezeto' }];
    (allapot.szemelyzet || []).forEach(function (s) { ki.push({ kulcs: s.szerep + ':' + s.id, nev: s.nev, szerep: s.szerep }); });
    var nevek = [];
    (allapot.lovak || []).forEach(function (l) { if (l.tulajdon === 'berto' && l.gazdaNev && nevek.indexOf(l.gazdaNev) < 0) nevek.push(l.gazdaNev); });
    (allapot.bertartok || []).forEach(function (n) { if (nevek.indexOf(n) < 0) nevek.push(n); });
    nevek.forEach(function (n) { ki.push({ kulcs: 'berto:' + n, nev: n, szerep: 'berto' }); });
    return ki;
  }
  function cimzettE(kulcs, cimzett) { return cimzett === kulcs || cimzett === String(kulcs).split(':')[0]; }
  function jelzesCimzettek(allapot, kuldo, loId, surgos) {
    var szerep = String(kuldo).split(':')[0], lo = keres(allapot.lovak, loId), ki = [];
    function add(c) { if (c && ki.indexOf(c) < 0 && !cimzettE(kuldo, c)) ki.push(c); }
    if (szerep === 'berto') add('lovasz');
    else if (szerep === 'lovasz') { if (lo && lo.tulajdon === 'berto' && lo.gazdaNev) add('berto:' + lo.gazdaNev); else add('vezeto'); }
    else if (szerep === 'oktato') add('vezeto');
    else if (szerep === 'vezeto') add('lovasz');
    if (surgos) {
      add('vezeto'); // a tulajdonos minden sürgős jelzésről értesül
      if (szerep !== 'lovasz') add('lovasz');
      if (lo && lo.tulajdon === 'berto' && lo.gazdaNev) add('berto:' + lo.gazdaNev);
    }
    return ki;
  }
  function jelzesNekem(j, kulcs) { return (j.cimzettek || []).some(function (c) { return cimzettE(kulcs, c); }); }
  function nyugtazatlanJelzesek(allapot, kulcs, csakSurgos) {
    return (allapot.jelzesek || []).filter(function (j) {
      return j.allapot === 'nyitott' && jelzesNekem(j, kulcs) && !(j.nyugtazva || {})[kulcs] && (!csakSurgos || j.surgosseg === 'sürgős');
    });
  }
  function veszjelzesUj(allapot, kuldo, szoveg, ido, loId) {
    var cimzettek = identitasok(allapot).map(function (x) { return x.kulcs; }).filter(function (k) { return k !== kuldo; });
    return { kuldo: kuldo, szoveg: szoveg || 'Azonnal gyere, baj van!', ido: ido, loId: loId || '', cimzettek: cimzettek, nyugtazva: {} };
  }
  function aktivVeszjelzes(allapot, kulcs) {
    var l = (allapot.veszjelzesek || []).filter(function (v) { return v.cimzettek.indexOf(kulcs) >= 0 && !(v.nyugtazva || {})[kulcs]; });
    return l[0] || null;
  }

  /* =================== több lovarda, admin, meghívó (megrendelő =================== */
  /* Tároló: { verzio, aktiv, kovId, lovardak: [{ id, nev, adat }], szemelyek: [{ id, nev, email, telefon,
     tagsagok: [{ lovardaId, szerep, ref }] }], meghivok: [...] }. Egy lovarda adata = egy mintaAdat-alakú objektum,
     ezért a lovardák adatai fizikailag külön élnek. */
  var MEGHIVO_SZEREPEK = ['berto', 'lovasz', 'oktato', 'tanulo'];
  var MEGHIVO_SZEREP_NEV = { berto: 'Bértartó', lovasz: 'Dolgozó / lovász', oktato: 'Oktató', tanulo: 'Tanuló' };
  var MEGHIVO_APP_SZEREP = { berto: 'berto', lovasz: 'lovasz', oktato: 'oktato', tanulo: 'foglalo' };
  function meghivoKod(T, rnd) {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = rnd || Math.random;
    for (var tries = 0; tries < 1000; tries++) {
      var k = '';
      for (var i = 0; i < 8; i++) k += abc.charAt(Math.floor(r() * abc.length));
      if (!(T.meghivok || []).some(function (m) { return m.kod === k; })) return k;
    }
    throw new Error('Nem sikerült egyedi kódot adni.');
  }
  function meghivoLetrehoz(T, a, most, rnd) {
    if (!keres(T.lovardak, a.lovardaId)) return { ok: false, hiba: 'Ismeretlen lovarda.' };
    var nev = String(a.nev || '').trim();
    if (!nev) return { ok: false, hiba: 'Add meg a meghívott nevét.' };
    if (MEGHIVO_SZEREPEK.indexOf(a.szerep) < 0) return { ok: false, hiba: 'Válassz szerepkört.' };
    var email = String(a.email || '').trim(), tel = String(a.telefon || '').trim();
    if (!email && !tel) return { ok: false, hiba: 'Adj meg e-mail címet vagy telefonszámot: ide menne a meghívó.' };
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, hiba: 'Az e-mail cím formája hibás.' };
    if (tel && !telefonErvenyes(tel)) return { ok: false, hiba: 'A telefonszám formája hibás.' };
    T.meghivok = T.meghivok || [];
    var m = { kod: meghivoKod(T, rnd), lovardaId: a.lovardaId, nev: nev, email: email, telefon: tel, szerep: a.szerep,
              loId: a.szerep === 'berto' ? (a.loId || '') : '', letrehozva: most, felhasznalva: null, szemelyId: null };
    T.meghivok.push(m);
    return { ok: true, meghivo: m };
  }
  /* Elfogadás: a kód EGYSZER használható. Ha az e-mail vagy a telefon alapján már ismert az ember,
     ugyanaz a személy kap még egy tagságot (több lovarda, eltérő szerepkör). */
  function meghivoElfogad(T, kod, most) {
    var k = String(kod || '').trim().toUpperCase(), m = null;
    (T.meghivok || []).forEach(function (x) { if (x.kod === k) m = x; });
    if (!m) return { ok: false, hiba: 'Nincs ilyen meghívó-kód.' };
    if (m.felhasznalva) return { ok: false, hiba: 'Ezt a meghívót már felhasználták: egy kód egyszer érvényes.' };
    var lv = keres(T.lovardak, m.lovardaId);
    if (!lv) return { ok: false, hiba: 'A lovarda már nem elérhető.' };
    var A = lv.adat, szerep = MEGHIVO_APP_SZEREP[m.szerep], p = null;
    (T.szemelyek || []).forEach(function (x) {
      if (p) return;
      if (m.email && x.email && x.email.toLowerCase() === m.email.toLowerCase()) p = x;
      else if (m.telefon && x.telefon && telefonNormal(x.telefon) === telefonNormal(m.telefon)) p = x;
    });
    if (!p) {
      T.kovId = (T.kovId || 100) + 1;
      p = { id: 'u' + T.kovId, nev: m.nev, email: m.email, telefon: m.telefon, tagsagok: [] };
      T.szemelyek.push(p);
    }
    A.kovId = (A.kovId || 1000) + 1;
    var ref = '';
    if (szerep === 'oktato' || szerep === 'lovasz') {
      ref = 's' + A.kovId;
      A.szemelyzet.push({ id: ref, nev: m.nev, szerep: szerep, telefon: m.telefon || '' });
      if (szerep === 'oktato') A.beosztas[ref] = {};
    } else if (szerep === 'berto') {
      ref = m.nev;
      A.bertartok = A.bertartok || [];
      if (A.bertartok.indexOf(m.nev) < 0) A.bertartok.push(m.nev);
      var lo = keres(A.lovak, m.loId);
      if (lo) { lo.gazdaNev = m.nev; lo.gazdaTel = m.telefon || ''; lo.tulajdon = 'berto'; lo.iskolalo = false; }
    } else {
      ref = 't' + A.kovId;
      var okt = (A.szemelyzet || []).filter(function (s) { return s.szerep === 'oktato'; })[0];
      A.tanulok.push({ id: ref, nev: m.nev, telefon: m.telefon || '', szint: SZINTEK[0], oktatoId: okt ? okt.id : '', celok: '', fejlesztendo: '', tudas: '' });
    }
    var meglevo = p.tagsagok.filter(function (t) { return t.lovardaId === m.lovardaId && t.szerep === szerep; })[0];
    if (meglevo) meglevo.ref = ref; else p.tagsagok.push({ lovardaId: m.lovardaId, szerep: szerep, ref: ref });
    m.felhasznalva = most; m.szemelyId = p.id;
    return { ok: true, szemely: p, lovardaId: m.lovardaId, szerep: szerep };
  }
  function szemelyLovardai(T, id) {
    var p = keres(T.szemelyek, id), ki = [];
    (p ? p.tagsagok : []).forEach(function (t) { if (ki.indexOf(t.lovardaId) < 0) ki.push(t.lovardaId); });
    return ki;
  }
  function szemelySzerepei(T, id, lovardaId) {
    var p = keres(T.szemelyek, id);
    return (p ? p.tagsagok : []).filter(function (t) { return t.lovardaId === lovardaId; }).map(function (t) { return t.szerep; });
  }
  function szemelyTagsag(T, id, lovardaId, szerep) {
    var p = keres(T.szemelyek, id);
    return (p ? p.tagsagok : []).filter(function (t) { return t.lovardaId === lovardaId && t.szerep === szerep; })[0] || null;
  }
  /* Két kitalált lovarda: a második a minta átnevezett másolata (más lovak, pályák, emberek), külön objektumként. */
  var B_CSERE = {
    'Csillag': 'Bella', 'Villám': 'Cézár', 'Bogár': 'Dorka', 'Szellő': 'Gyöngy', 'Tündér': 'Manó', 'Hajnal': 'Rozmaring',
    'Pajkos': 'Totó', 'Mogyoró': 'Zafír', 'Fecske': 'Bükköny',
    'Erdős Anna': 'Kardos Réka', 'Mezei Bence': 'Molnár Ádám', 'Pataki Gergő': 'Fodor Zsolt',
    'Rácz Viktória': 'Lakatos Eszter', 'Simon Tamás': 'Erdős Anna',
    'Fedett lovarda': 'Fedett körcsarnok', 'Kültéri homokos pálya': 'Nagy füves-homokos pálya', 'Futószárazó kör': 'Kis futószáras kör',
    'A sor (főépület)': 'Régi istálló', 'B sor (fészer)': 'Új istálló', 'Nagy karám': 'Domboldali karám', 'Póni karám': 'Kis karám',
    'Gyógykarám': 'Lábadozó karám', 'Dr. Minta Orsolya': 'Dr. Példa Kornél', 'Dr. Teszt Gábor': 'Dr. Próba Lili',
    'Kiss Réka': 'Nagy Bori', 'Varga Máté': 'Szabó Olivér', 'Tamás Lili': 'Kun Hanna', 'Bodnár Zsófi': 'Orbán Vilma',
    'Fekete Ádám': 'Papp Noel', 'Halász Nóra': 'Vida Luca', 'Lengyel Kata': 'Rigó Anna', 'Pintér Dani': 'Hegedűs Ákos',
    'Szűcs Emma': 'Kelemen Zoé', 'Vörös Bálint': 'Barta Milán'
  };
  function mintaLovardak(maNap) {
    var A = mintaAdat(maNap);
    var kulcsok = Object.keys(B_CSERE).sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp(kulcsok.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
    var B = JSON.parse(JSON.stringify(mintaAdat(maNap)).replace(re, function (x) { return B_CSERE[x]; }));
    B.palyak[1].kapacitas = 10;
    return {
      verzio: ADAT_VERZIO, aktiv: 'lv1', kovId: 100, meghivok: [],
      lovardak: [{ id: 'lv1', nev: 'Napfény Lovarda (kitalált)', adat: A }, { id: 'lv2', nev: 'Szélrózsa Lovastanya (kitalált)', adat: B }],
      szemelyek: [
        { id: 'u1', nev: 'Horváth Judit', email: 'judit@napfeny.example', telefon: '+36 30 000 0301',
          tagsagok: [{ lovardaId: 'lv1', szerep: 'admin', ref: '' }, { lovardaId: 'lv1', szerep: 'vezeto', ref: '' }] },
        { id: 'u2', nev: 'Lakatos Péter', email: 'peter@szelrozsa.example', telefon: '+36 30 000 0302',
          tagsagok: [{ lovardaId: 'lv2', szerep: 'admin', ref: '' }, { lovardaId: 'lv2', szerep: 'vezeto', ref: '' }] },
        { id: 'u3', nev: 'Erdős Anna', email: 'anna@example.invalid', telefon: '+36 30 000 0001',
          tagsagok: [{ lovardaId: 'lv1', szerep: 'oktato', ref: 's1' }, { lovardaId: 'lv2', szerep: 'berto', ref: 'Erdős Anna' }] },
        { id: 'u4', nev: 'Pataki Gergő', email: '', telefon: '+36 30 000 0003', tagsagok: [{ lovardaId: 'lv1', szerep: 'lovasz', ref: 's3' }] },
        { id: 'u5', nev: 'Rácz Viktória', email: 'viki@example.invalid', telefon: '+36 30 000 0101', tagsagok: [{ lovardaId: 'lv1', szerep: 'berto', ref: 'Rácz Viktória' }] }
      ]
    };
  }

  /* ---------- minta-adat (a mai naphoz igazítva, hogy mindig legyen lejáró tétel) ---------- */
  function mintaAdat(maNap) {
    var t = maNap || ma();
    var d = function (n) { return napHozzaad(t, n); };
    var lovak = [
      { id: 'l1', nev: 'Csillag', fajta: 'Magyar félvér', kor: 12, box: 'A1', nem: 'kanca', maxNapiOra: 3, iskolalo: true, szin: '#b5651d', karamId: 'k1' },
      { id: 'l2', nev: 'Villám', fajta: 'Furioso-North Star', kor: 9, box: 'A2', nem: 'herélt', maxNapiOra: 3, iskolalo: true, szin: '#5b3a29', karamId: 'k1' },
      { id: 'l3', nev: 'Bogár', fajta: 'Haflingi', kor: 14, box: 'A3', nem: 'herélt', maxNapiOra: 4, karamId: 'k1', iskolalo: true, szin: '#c9a227' },
      { id: 'l4', nev: 'Szellő', fajta: 'Lipicai', kor: 11, box: 'A4', nem: 'kanca', maxNapiOra: 3, karamId: 'k1', iskolalo: true, szin: '#8d99ae' },
      { id: 'l5', nev: 'Tündér', fajta: 'Welsh póni', kor: 8, box: 'A5', nem: 'kanca', maxNapiOra: 2, karamId: 'k2', iskolalo: true, szin: '#a26769' },
      { id: 'l6', nev: 'Hajnal', fajta: 'Nóniusz', kor: 16, box: 'A6', nem: 'kanca', maxNapiOra: 2, karamId: 'k3', iskolalo: true, szin: '#3d405b' },
      { id: 'l7', nev: 'Pajkos', fajta: 'Shetlandi póni', kor: 10, box: 'B1', nem: 'mén', maxNapiOra: 2, karamId: 'k2', iskolalo: true, szin: '#6b4f3a' },
      { id: 'l8', nev: 'Mogyoró', fajta: 'Arab telivér', kor: 6, box: 'B2', nem: 'herélt', maxNapiOra: 2, iskolalo: false, szin: '#7f5539', karamId: 'k1' },
      { id: 'l9', nev: 'Fecske', fajta: 'Hannoveri', kor: 9, box: 'B3', nem: 'kanca', maxNapiOra: 2, iskolalo: false, szin: '#4a5759', karamId: 'k1' }
    ];
    var orvos = 'Dr. Minta Orsolya (kitalált), +36 30 000 0201';
    var kovacs = ['Kovács Lajos (kitalált)', 'Patkó Bt. (kitalált)'];
    lovak.forEach(function (l, i) {
      l.pihenonapok = []; l.megjegyzes = ''; l.foto = null;
      l.tulajdon = l.iskolalo ? 'iskola' : 'berto';
      l.gazdaNev = l.iskolalo ? 'Lovarda (iskola ló)' : ''; l.gazdaTel = l.iskolalo ? '+36 30 000 0100' : '';
      l.allatorvos = orvos; l.kovacs = kovacs[i % 2];
      l.vitamin = { kell: false, mi: '', adagolas: '' };
      l.gyogyszer = { kell: false, mi: '', adagolas: '' };
      l.alom = l.id === 'l9' || l.id === 'l4' ? 'Forgács' : 'Szalma';
      l.karamozas = null;
    });
    lovak[5].pihenonapok = [t];
    lovak[5].vitamin = { kell: true, mi: 'Ízületvédő (glükózamin)', adagolas: '1 adag reggel a müzlibe' };
    lovak[6].gyogyszer = { kell: true, mi: 'Fájdalomcsillapító paszta (állatorvosi előírás)', adagolas: 'reggel 1x, még 3 napig' };
    lovak[0].vitamin = { kell: true, mi: 'Szelén + E-vitamin', adagolas: 'este 30 g' };
    lovak[7].gazdaNev = 'Rácz Viktória'; lovak[7].gazdaTel = '+36 30 000 0101';
    lovak[7].megjegyzes = 'Bértartott ló, nem iskola ló.';
    lovak[8].gazdaNev = 'Simon Tamás'; lovak[8].gazdaTel = '+36 30 000 0102';
    lovak[8].allatorvos = 'Saját állatorvos: Dr. Teszt Gábor (kitalált), +36 30 000 0202';

    var takarmany = {};
    lovak.forEach(function (l, i) {
      var nagy = ['l5', 'l7'].indexOf(l.id) < 0;
      takarmany[l.id] = [
        { fajta: 'Széna', egyseg: 'kg', reggel: nagy ? 3 : 1.5, delben: nagy ? 2 : 1, este: nagy ? 4 : 2 },
        { fajta: 'Zab', egyseg: 'kg', reggel: nagy ? (i % 2 ? 1 : 1.5) : 0, delben: 0, este: nagy ? 1 : 0 },
        { fajta: 'Müzli', egyseg: 'kg', reggel: 0, delben: nagy ? 0.5 : 0.3, este: 0 }
      ];
    });
    takarmany.l6.push({ fajta: 'Ízületvédő kiegészítő', egyseg: 'adag', reggel: 1, delben: 0, este: 0 });
    takarmany.l2.push({ fajta: 'Répa', egyseg: 'kg', reggel: 0, delben: 0, este: 0.5 });

    var oltasok = [], patak = [], egeszseg = [], nid = 1;
    function oltas(loId, tipus, datum, kov) { oltasok.push({ id: 'o' + (nid++), loId: loId, tipus: tipus, datum: datum, kovetkezo: kov, megjegyzes: '' }); }
    lovak.forEach(function (l, i) {
      if (l.id === 'l2') oltas(l.id, 'Lóinfluenza', d(-176), d(-6));        // lejárt
      else if (l.id === 'l4') oltas(l.id, 'Lóinfluenza', d(-168), d(12)); // 12 nap múlva
      else oltas(l.id, 'Lóinfluenza', d(-120 - i * 7), d(60 + i * 9));
      oltas(l.id, 'Tetanusz', d(-300 + i * 3), d(400 + i * 5));
    });
    // lejáró / lejárt tételek
    oltas('l7', 'Veszettség', d(-340), d(25));        // 25 nap múlva

    lovak.forEach(function (l, i) {
      var utolso = -7 - i * 2;
      if (l.id === 'l7') utolso = -46;      // körmölés: 42 naponta ⇒ lejárt 4 napja
      if (l.id === 'l3') utolso = -38;      // patkolás: 56 naponta ⇒ 18 nap múlva
      var korm = l.id === 'l5' || l.id === 'l7';
      patak.push({ id: 'p' + (nid++), loId: l.id, tipus: korm ? 'Körmölés' : 'Patkolás',
                   datum: d(utolso), kovetkezo: d(utolso + (korm ? 42 : 56)), kovacs: kovacs[i % 2],
                   megjegyzes: l.id === 'l7' ? 'Bal első pata repedezik.' : '' });
    });

    lovak.forEach(function (l, i) {
      egeszseg.push({ id: 'e' + (nid++), loId: l.id, tipus: 'Féregtelenítés', datum: d(-80 - i * 4), kovetkezo: d(i === 0 ? 10 : 45 + i * 10), megjegyzes: '' });
    });
    egeszseg.push({ id: 'e' + (nid++), loId: 'l6', tipus: 'Állatorvosi vizsgálat', datum: d(-14), kovetkezo: d(3), megjegyzes: 'Ízületi kontroll.' });
    egeszseg.push({ id: 'e' + (nid++), loId: 'l1', tipus: 'Fogászat', datum: d(-200), kovetkezo: d(165), megjegyzes: '' });

    var szemelyzet = [
      { id: 's1', nev: 'Erdős Anna', szerep: 'oktato', telefon: '+36 30 000 0001' },
      { id: 's2', nev: 'Mezei Bence', szerep: 'oktato', telefon: '+36 30 000 0002' },
      { id: 's3', nev: 'Pataki Gergő', szerep: 'lovasz', telefon: '+36 30 000 0003' }
    ];
    var beosztas = {
      // 0 = hétfő ... 6 = vasárnap
      s1: { 1: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'], 2: ['15:00', '16:00', '17:00'],
            3: ['15:00', '16:00', '17:00'], 4: ['15:00', '16:00', '17:00'], 5: ['09:00', '10:00', '11:00', '13:00'],
            6: ['09:00', '10:00', '11:00'] },
      s2: { 0: ['15:00', '16:00', '17:00', '18:00'], 2: ['09:00', '10:00', '15:00', '16:00', '17:00'],
            4: ['15:00', '16:00', '17:00', '18:00'], 5: ['09:00', '10:00', '11:00', '14:00'],
            6: ['10:00', '13:00'] }
    };

    var allapot = {
      verzio: ADAT_VERZIO, letrehozva: t, lovak: lovak, takarmany: takarmany, oltasok: oltasok,
      patak: patak, egeszseg: egeszseg, szemelyzet: szemelyzet, beosztas: beosztas,
      foglalasok: [], jelzesek: [], etetesNaplo: {}, kovId: 1000,
      etetesIdok: { reggel: '07:00', delben: '12:00', este: '18:00' }, etetesUtaniPerc: 60,
      alomTipusok: ['Szalma', 'Forgács'], almolasNaplo: [], palyaKarbantartas: [], feladatok: [], feladatKesz: {},
      veszjelzesek: [],
      istallo: {
        sorok: [{ id: 'sA', kod: 'A', nev: 'A sor (főépület)', tipus: 'dupla', boxDb: 3 },
                { id: 'sB', kod: 'B', nev: 'B sor (fészer)', tipus: 'egyes', boxDb: 4 }],
        karamok: [{ id: 'k1', nev: 'Nagy karám', kapacitas: 6 }, { id: 'k2', nev: 'Póni karám', kapacitas: 3 },
                  { id: 'k3', nev: 'Gyógykarám', kapacitas: 1 }]
      },
      palyak: [{ id: 'p1', nev: 'Fedett lovarda', kapacitas: 6 }, { id: 'p2', nev: 'Kültéri homokos pálya', kapacitas: 8 },
               { id: 'p3', nev: 'Futószárazó kör', kapacitas: 1 }],
      palyaNaplo: [], tanulok: [], edzesnaplo: []
    };

    // Pálya-karbantartás: a fedett lovarda naponta locsolva + boronálva, a kültéri másnaponta boronálva.
    // A múltbeli napokon a lovász már kipipálta (ebből jön az „utoljára boronálva”).
    lovak[7].karamozas = { oraNap: 2, sav: 'delelott', megjegyzes: 'pokróccal, ha esik', kerte: 'Rácz Viktória', ido: d(-2) };
    for (var kn = -6; kn <= 13; kn++) {
      var kd = d(kn), kesz = kn < 0;
      allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p1', tipus: 'locsolas', datum: kd, kezdes: '12:00', perc: 30, kesz: kesz ? '12:20' : null, keszNev: kesz ? 'Pataki Gergő' : '' });
      allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p1', tipus: 'boronalas', datum: kd, kezdes: '12:30', perc: 30, kesz: kesz ? '12:55' : null, keszNev: kesz ? 'Pataki Gergő' : '' });
      if ((kn + 20) % 2 === 0) allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p2', tipus: 'boronalas', datum: kd, kezdes: '12:00', perc: 30, kesz: kesz ? '12:25' : null, keszNev: kesz ? 'Pataki Gergő' : '' });
    }
    [['karamba', '08:30', ['l1', 'l2', 'l3', 'l4'], 'Nagy karámba, délben vissza.'],
     ['allatorvos', '10:00', ['l6'], 'Ízületi kontroll: Dr. Minta Orsolya (kitalált). Fogni kell a lovat.'],
     ['kovacs', '14:00', ['l7'], 'Körmölés, a bal első pata repedezik. Fogni kell.']].forEach(function (x) {
      allapot.feladatok.push({ id: 'fd' + (allapot.kovId++), datum: t, tipus: x[0], ido: x[1], loIdk: x[2], megjegyzes: x[3], kesz: null });
    });
    lovak.forEach(function (l, i) {
      if (!l.box) return;
      allapot.almolasNaplo.push({ id: 'al' + (allapot.kovId++), loId: l.id, datum: d(-1), ido: '08:' + pad(10 + i * 3), alom: l.alom, ki: 'Pataki Gergő' });
    });

    // Egy hétnyi foglalás az aktuális héten; csak az kerül be, ami átmegy az ütközés-ellenőrzésen.
    var h = hetfo(t);
    var vendegek = ['Kiss Réka', 'Varga Máté', 'Tamás Lili', 'Bodnár Zsófi', 'Fekete Ádám', 'Halász Nóra',
                    'Lengyel Kata', 'Pintér Dani', 'Szűcs Emma', 'Vörös Bálint', 'Sárközi Panna', 'Gál Marci',
                    'Antal Dóra', 'Bíró Levente', 'Csonka Flóra', 'Deák Petra'];
    var terv = [
      [0, '15:00', 's2', 'egyeni', 'l1'], [0, '16:00', 's2', 'futoszaras', 'l5'], [0, '17:00', 's2', 'csoportos', 'l2'],
      [0, '17:00', 's2', 'csoportos', 'l3'], [0, '17:00', 's2', 'csoportos', 'l4'],
      [1, '09:00', 's1', 'terep', 'l1'], [1, '09:00', 's1', 'terep', 'l3'], [1, '15:00', 's1', 'egyeni', 'l4'],
      [1, '16:00', 's1', 'futoszaras', 'l7'],
      [2, '09:00', 's2', 'egyeni', 'l2'], [2, '15:00', 's1', 'egyeni', 'l5'], [2, '16:00', 's2', 'csoportos', 'l1'],
      [2, '16:00', 's2', 'csoportos', 'l3'],
      [3, '15:00', 's1', 'futoszaras', 'l7'], [3, '16:00', 's1', 'egyeni', 'l2'],
      [4, '15:00', 's2', 'egyeni', 'l4'], [4, '16:00', 's1', 'csoportos', 'l1'], [4, '16:00', 's1', 'csoportos', 'l3'],
      [4, '17:00', 's2', 'futoszaras', 'l5'],
      [5, '09:00', 's2', 'terep', 'l2'], [5, '09:00', 's2', 'terep', 'l4'], [5, '10:00', 's1', 'egyeni', 'l1'],
      [5, '13:00', 's1', 'futoszaras', 'l7'],
      [6, '10:00', 's1', 'csoportos', 'l3'], [6, '10:00', 's1', 'csoportos', 'l5'], [6, '10:00', 's2', 'egyeni', 'l6']
    ];
    var celok = [
      ['Nyeregben az egyensúly, ügetés könnyítve.', 'Kéztartás, sarok lent.', 'Lépés-ügetés átmenetek biztosan mennek.'],
      ['Vágta-felvétel a helyes lábon.', 'Ülés vágtában, a ló előre küldése.', 'Könnyített ügetés, nagy körök, kerítés mentén biztos.'],
      ['Első kis ugrások (40-50 cm), ugróülés.', 'Ritmus az ugrás előtt.', 'Vágta mindkét kézre, egyszerű lovaglóalakzatok.'],
      ['Önálló felnyergelés, terepre felkészülés.', 'Bátorság nyílt terepen.', 'Ügetés, rövid vágta, ló felkészítése.']
    ];
    for (var ti = 0; ti < 10; ti++) {
      var c = celok[ti % celok.length];
      allapot.tanulok.push({ id: 't' + (ti + 1), nev: vendegek[ti], telefon: '+36 30 000 ' + (1000 + ti * 7),
        szint: SZINTEK[ti % SZINTEK.length], oktatoId: ti % 2 ? 's2' : 's1', celok: c[0], fejlesztendo: c[1], tudas: c[2] });
    }
    var kihagyott = 0;
    terv.forEach(function (sor, i) {
      var tan = allapot.tanulok[i % allapot.tanulok.length];
      var f = { id: 'f' + (allapot.kovId++), datum: napHozzaad(h, sor[0]), kezdes: sor[1], oktatoId: sor[2],
                tipus: sor[3], loId: sor[4], palyaId: ORATIPUSOK[sor[3]].alapPalya, tanuloId: tan.id, nev: tan.nev,
                telefon: tan.telefon, szint: tan.szint, megjegyzes: '', allapot: 'aktiv', letrehozva: d(-3) };
      if (foglalasEllenorzes(allapot, f).length) { kihagyott++; return; }
      allapot.foglalasok.push(f);
    });
    [['t1', -7, 's1', 'Könnyített ügetés ritmusa', 'Jól ment, a sarok még felcsúszik.'],
     ['t1', -3, 's2', 'Átmenetek lépés-ügetés', 'Helyettesítő óra: az előző napló alapján folytattuk, szépen haladt.'],
     ['t2', -5, 's2', 'Vágta-felvétel', 'Bal kézre biztos, jobbra még keresi.'],
     ['t3', -4, 's1', 'Ugróülés cavalettin', 'Három cavaletti sorban, egyensúly jó.'],
     ['t4', -2, 's2', 'Terep-előkészítés', 'Önállóan nyergelt, a ló vezetése magabiztos.'],
     ['t5', -6, 's1', 'Egyensúly futószáron', 'Kezek nélkül 2 kör lépésben.']].forEach(function (e) {
      allapot.edzesnaplo.push({ id: 'n' + (allapot.kovId++), tanuloId: e[0], datum: d(e[1]), oktatoId: e[2], focel: e[3], megjegyzes: e[4] });
    });
    // Pályanapló: bértartók és oktatók saját edzései (az iskolai órák a foglalásokból jönnek).
    [[0, '18:00', 60, 'p1', 'sik', 'l8', 'Rácz Viktória', 'berto'],
     [0, '18:30', 45, 'p1', 'ugro', 'l9', 'Simon Tamás', 'berto'],
     [1, '17:00', 60, 'p2', 'ugro', 'l9', 'Simon Tamás', 'berto'],
     [2, '12:00', 30, 'p3', 'futoszar', 'l4', 'Erdős Anna', 'oktato'],
     [2, '19:00', 60, 'p1', 'sik', 'l8', 'Rácz Viktória', 'berto'],
     [3, '18:00', 30, 'p3', 'futoszar', 'l8', 'Rácz Viktória', 'berto'],
     [4, '16:00', 60, 'p1', 'sik', 'l9', 'Simon Tamás', 'berto']].forEach(function (e) {
      var b = { id: 'pn' + (allapot.kovId++), datum: d(e[0]), kezdes: e[1], perc: e[2], palyaId: e[3], edzestipus: e[4],
                loId: e[5], nev: e[6], szerep: e[7], lovasDb: 1, megjegyzes: '' };
      if (naploEllenorzes(allapot, b).length) { kihagyott++; return; }
      allapot.palyaNaplo.push(b);
    });
    allapot.mintaKihagyott = kihagyott;

    function jel(id, loId, kuldo, nev, tipus, surg, szoveg, ido, all) {
      return { id: id, loId: loId, kuldo: kuldo, kuldoNev: nev, tipus: tipus, surgosseg: surg, szoveg: szoveg, ido: ido, allapot: all,
               cimzettek: jelzesCimzettek(allapot, kuldo, loId, surg === 'sürgős'), nyugtazva: {} };
    }
    allapot.jelzesek = [
      jel('j1', 'l7', 'lovasz:s3', 'Pataki Gergő', 'Sántít', 'sürgős', 'Bal elsőre enyhén sántít ügetésben, a pata meleg.', d(0) + 'T07:40', 'nyitott'),
      jel('j2', 'l2', 'oktato:s1', 'Erdős Anna', 'Nem evett', 'nem sürgős', 'Az esti zab fele maradt a vályúban.', d(-1) + 'T19:15', 'nyitott'),
      jel('j3', 'l9', 'berto:Simon Tamás', 'Simon Tamás', 'Itató / víz', 'nem sürgős', 'Fecske boxában lassan folyik az önitató.', d(-2) + 'T16:30', 'nyitott'),
      jel('j4', 'l1', 'lovasz:s3', 'Pataki Gergő', 'Sérülés', 'nem sürgős', 'Kis horzsolás a jobb hátsón, lefertőtlenítve.', d(-5) + 'T08:05', 'lezart')
    ];
    allapot.jelzesek[0].nyugtazva = { vezeto: d(0) + 'T07:45' };
    fizetosMinta(allapot, t);
    return allapot;
  }

  /* =================== FIZETŐS VÁLTOZAT (BEMUTATÓ) =================== */
  /* megrendelő: „egy külön amibe már fizetni is tudnak”. Valódi pénz és fizetési szolgáltató NINCS:
     a fizetés eredményét a demó-ablak két gombja dönti el; kártyaadatot a demó semmilyen formában nem kér
     és nem tárol. Élesben Barion + számlázó-integráció. Minden összeg egész forint. */
  var FENNTARTAS_PERC = 15;
  var FIZETES_ALLAPOTOK = {
    var: 'fizetésre vár', fizetve: 'fizetve', sikertelen: 'sikertelen', helyszinen: 'helyszínen fizet',
    havi: 'havi számlára', visszaterites: 'visszatérítve', lejart: 'lejárt, hely felszabadult',
    megszakitva: 'lemondva fizetés előtt', nincs: 'díjmentes'
  };
  /* Előfizetés (a platform díja a lovardának), a megrendelő példája: „20 tag alatt 2000ft, 50 tagig 3000ft stb.”
     Az első két sáv az ő példája; a többi kitalált folytatás. A végleges árat és a ciklust a tulajdonos dönti el. */
  var ELOFIZETES_SAVOK = [
    { max: 19, ar: 2000, nev: '20 tag alatt', forras: 'a megrendelő példája' },
    { max: 50, ar: 3000, nev: '20–50 tag', forras: 'a megrendelő példája' },
    { max: 100, ar: 5000, nev: '51–100 tag', forras: 'kitalált folytatás' },
    { max: null, ar: 8000, nev: '100 tag fölött', forras: 'kitalált folytatás' }
  ];
  var ARLISTA_MEZOK = [
    ['oraLovardaLo', 'Oktatós óra, lovarda lóval (Ft / 60 perc)'],
    ['oraSajatLo', 'Oktatós óra, saját lóval (Ft / 60 perc)'],
    ['palyaOra', 'Pályahasználat (Ft / óra / lovas)'],
    ['bertartasHo', 'Bértartás havidíja (Ft / ló / hó)'],
    ['karamFelarHo', 'Karámozás felára (Ft / ló / hó)']
  ];
  function elo(f) { return !!f && f.allapot !== 'lemondva' && f.allapot !== 'felszabadult'; }
  /* Összeg: csak nemnegatív egész forint fogadható el (szóköz a tagolásban megengedett). Minden más: null. */
  function arSzam(x) {
    if (typeof x === 'number') return isFinite(x) && x >= 0 && Math.floor(x) === x && x <= 9999999 ? x : null;
    if (typeof x !== 'string') return null;
    var s = x.replace(/[\s ]/g, '');
    if (!/^\d{1,7}$/.test(s)) return null;
    return parseInt(s, 10);
  }
  function ft(n) {
    var s = String(Math.round(+n || 0)), neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    return (neg ? '−' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft';
  }
  function alapArlista() {
    return { oraLovardaLo: 9000, oraSajatLo: 6000, palyaOra: 2500, bertartasHo: 85000, karamFelarHo: 12000,
             kieg: { kobak: 0, 'mellény': 0, video: 3000, foto: 2000, apolas: 0, akadaly: 1000, oktato: 4000, loberles: 5000 },
             lemondasOra: 24, helyszini: true };
  }
  function arlista(allapot) { return allapot.arlista || (allapot.arlista = alapArlista()); }
  /* A vezető állítja. Mindent ellenőriz, és CSAK hibátlan bemenetet ír be (részleges mentés nincs). */
  function arlistaBeallit(allapot, b) {
    var hibak = [], uj = JSON.parse(JSON.stringify(arlista(allapot)));
    ARLISTA_MEZOK.forEach(function (m) {
      var v = arSzam(b[m[0]]);
      if (v === null) hibak.push(m[1] + ': csak nemnegatív egész szám lehet.'); else uj[m[0]] = v;
    });
    KIEGESZITOK.forEach(function (k) {
      var v = arSzam((b.kieg || {})[k.kulcs]);
      if (v === null) hibak.push(k.nev + ': csak nemnegatív egész szám lehet (0 = ingyenes).'); else uj.kieg[k.kulcs] = v;
    });
    var lh = arSzam(b.lemondasOra);
    if (lh === null || lh > 168) hibak.push('Lemondási határidő: 0 és 168 óra közötti egész szám.'); else uj.lemondasOra = lh;
    uj.helyszini = !!b.helyszini;
    if (hibak.length) return { ok: false, hibak: hibak };
    allapot.arlista = uj;
    return { ok: true, hibak: [] };
  }
  function idoarany(ar, perc) { return Math.round((+ar || 0) * (+perc || 0) / 60); }
  function kiegTetelek(allapot, lista) {
    var a = arlista(allapot);
    return kiegeszitokNormal(lista).map(function (k) { return { nev: kiegeszitoNev(k), osszeg: +a.kieg[k] || 0 }; });
  }
  function osszegez(tetelek) { return { tetelek: tetelek, osszeg: tetelek.reduce(function (s, t) { return s + t.osszeg; }, 0) }; }
  /* Iskolai óra tételesen. */
  function foglalasTetelek(allapot, f) {
    var a = arlista(allapot), t = ORATIPUSOK[f.tipus] || { nev: f.tipus, perc: 60 };
    var tet = [{ nev: 'Oktatós óra · ' + t.nev + ', ' + t.perc + ' perc, ' + (f.sajatLo ? 'saját lóval' : 'lovarda lóval'),
                 osszeg: idoarany(f.sajatLo ? a.oraSajatLo : a.oraLovardaLo, t.perc) }];
    return osszegez(tet.concat(kiegTetelek(allapot, f.kiegeszitok)));
  }
  /* Pálya-beírás (bértartó saját edzése) tételesen: óradíj × időtartam × lovasok + kiegészítők. */
  function naploTetelek(allapot, e) {
    var a = arlista(allapot), p = keres(allapot.palyak, e.palyaId) || { nev: 'pálya' }, db = Math.max(1, +e.lovasDb || 1), perc = naploPerc(e);
    var tet = [{ nev: 'Pályahasználat · ' + p.nev + ', ' + perc + ' perc' + (db > 1 ? ', ' + db + ' lovas' : ''), osszeg: idoarany(a.palyaOra, perc) * db }];
    return osszegez(tet.concat(kiegTetelek(allapot, e.kiegeszitok)));
  }
  function helyiIdo(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function kezdesMs(datum, kezdes) {
    var p = String(datum).split('-'), q = String(kezdes || '00:00').split(':');
    return new Date(+p[0], +p[1] - 1, +p[2], +q[0], +q[1] || 0).getTime();
  }
  function szamlaSzamUj(allapot, mostMs) {
    allapot.szamlaSorszam = (+allapot.szamlaSorszam || 0) + 1;
    var s = String(allapot.szamlaSorszam); while (s.length < 4) s = '0' + s;
    return 'DEMO-' + new Date(mostMs).getFullYear() + '-' + s;
  }
  function tranzUj(allapot) { allapot.tranzSorszam = (+allapot.tranzSorszam || 0) + 1; return 'BEMUTATO-' + (100000 + allapot.tranzSorszam); }
  function naploSor(allapot, x) {
    allapot.befizetesek = allapot.befizetesek || [];
    x.id = 'bf' + (allapot.befizetesek.length + 1) + '-' + (+allapot.tranzSorszam || 0);
    allapot.befizetesek.push(x);
    return x;
  }
  /* Fizetés indítása foglaláskor. mod: 'kartya' (bemutató-ablak) · 'helyszin' (ha a vezető engedi) · 'havi' (bértartó). */
  function fizetesIndit(allapot, rec, fajta, mod, mostMs) {
    var o = fajta === 'palya' ? naploTetelek(allapot, rec) : foglalasTetelek(allapot, rec);
    var a = arlista(allapot);
    if (['kartya', 'helyszin', 'havi', 'nincs'].indexOf(mod) < 0) return { ok: false, hiba: 'Ismeretlen fizetési mód.' };
    if (mod === 'helyszin' && !a.helyszini) return { ok: false, hiba: 'Ebben a lovardában a helyszíni fizetés nincs engedélyezve.' };
    if (mod === 'havi' && !(fajta === 'palya' && rec.szerep === 'berto')) return { ok: false, hiba: 'Havi számlára csak a bértartó írhat.' };
    var all = o.osszeg === 0 || mod === 'nincs' ? 'nincs' : mod === 'kartya' ? 'var' : mod === 'helyszin' ? 'helyszinen' : 'havi';
    rec.ar = o.osszeg;
    rec.fizetes = { fajta: fajta, mod: mod, allapot: all, osszeg: o.osszeg, tetelek: o.tetelek, letrehozva: helyiIdo(mostMs),
                    fenntartvaIg: all === 'var' ? mostMs + FENNTARTAS_PERC * 60000 : null, kiserlet: 0 };
    return { ok: true, fizetes: rec.fizetes };
  }
  function fenntartasLejart(rec, mostMs) {
    var f = rec && rec.fizetes;
    return !!f && (f.allapot === 'var' || f.allapot === 'sikertelen') && f.fenntartvaIg != null && mostMs >= f.fenntartvaIg;
  }
  /* A lejárt fenntartású (ki nem fizetett) foglalás felszabadul: a hely újra foglalható. */
  function fenntartasokFelszabadit(allapot, mostMs) {
    var db = 0;
    (allapot.foglalasok || []).concat(allapot.palyaNaplo || []).forEach(function (r) {
      if (elo(r) && fenntartasLejart(r, mostMs)) { r.allapot = 'felszabadult'; r.fizetes.allapot = 'lejart'; r.fizetes.lejart = helyiIdo(mostMs); db++; }
    });
    return db;
  }
  function recNev(rec) { return rec.nev || ''; }
  function recLeiras(allapot, rec) {
    var hol = rec.fizetes && rec.fizetes.fajta === 'palya' ? (keres(allapot.palyak, rec.palyaId) || { nev: 'pálya' }).nev : ((ORATIPUSOK[rec.tipus] || { nev: '' }).nev + ' óra');
    return hol + ', ' + rec.datum + ' ' + rec.kezdes;
  }
  /* A bemutató-fizetőablak eredménye. siker = true/false (a demó gombja dönti el, valódi hívás nincs). */
  function fizetesEredmeny(allapot, rec, siker, mostMs) {
    var f = rec && rec.fizetes;
    if (!f || !elo(rec)) return { ok: false, hiba: 'Ez a foglalás már nem aktív.' };
    if (f.allapot !== 'var' && f.allapot !== 'sikertelen') return { ok: false, hiba: 'Ennél a foglalásnál nincs függő fizetés.' };
    if (fenntartasLejart(rec, mostMs)) { fenntartasokFelszabadit(allapot, mostMs); return { ok: false, hiba: 'A ' + FENNTARTAS_PERC + ' perces fenntartás lejárt, a hely felszabadult.' }; }
    f.kiserlet = (+f.kiserlet || 0) + 1;
    var tr = tranzUj(allapot);
    if (siker) {
      f.allapot = 'fizetve'; f.fizetve = helyiIdo(mostMs); f.tranzakcio = tr; f.fenntartvaIg = null; f.szamlaSzam = szamlaSzamUj(allapot, mostMs);
      naploSor(allapot, { ido: f.fizetve, tipus: f.fajta, ref: rec.id, nev: recNev(rec), leiras: recLeiras(allapot, rec), osszeg: f.osszeg,
                          allapot: 'fizetve', tranzakcio: tr, szamlaSzam: f.szamlaSzam, tetelek: f.tetelek });
    } else {
      f.allapot = 'sikertelen'; f.fenntartvaIg = mostMs + FENNTARTAS_PERC * 60000;
      naploSor(allapot, { ido: helyiIdo(mostMs), tipus: f.fajta, ref: rec.id, nev: recNev(rec), leiras: recLeiras(allapot, rec), osszeg: f.osszeg,
                          allapot: 'sikertelen', tranzakcio: tr });
    }
    return { ok: true, allapot: f.allapot };
  }
  /* Lemondás: a vezető által állított határidőn (óra) túl ingyenes és a befizetett díj visszajár (bemutató). */
  function lemondasInfo(allapot, rec, mostMs) {
    var h = +arlista(allapot).lemondasOra || 0, oraMulva = (kezdesMs(rec.datum, rec.kezdes) - mostMs) / 3600000;
    var ingyenes = oraMulva >= h, fizetve = !!rec.fizetes && rec.fizetes.allapot === 'fizetve';
    return { hatarOra: h, oraMulva: oraMulva, ingyenes: ingyenes, visszaterites: ingyenes && fizetve, osszeg: fizetve ? rec.fizetes.osszeg : 0 };
  }
  function lemondasSzabaly(allapot) {
    var h = +arlista(allapot).lemondasOra || 0;
    return h ? 'Lemondás az óra kezdete előtt legalább ' + h + ' órával: a befizetett díj visszajár. ' + h + ' órán belül a díj nem jár vissza.'
             : 'Lemondás bármikor, a befizetett díj visszajár.';
  }
  function lemondas(allapot, rec, mostMs) {
    if (!elo(rec)) return { ok: false, hiba: 'Ez a foglalás már nem aktív.' };
    var i = lemondasInfo(allapot, rec, mostMs);
    rec.allapot = 'lemondva'; rec.lemondva = helyiIdo(mostMs);
    var f = rec.fizetes;
    if (f) {
      if (i.visszaterites) {
        f.allapot = 'visszaterites'; f.visszaterites = helyiIdo(mostMs);
        naploSor(allapot, { ido: f.visszaterites, tipus: f.fajta, ref: rec.id, nev: recNev(rec), leiras: 'Visszatérítés: ' + recLeiras(allapot, rec),
                            osszeg: -f.osszeg, allapot: 'visszaterites', tranzakcio: tranzUj(allapot), szamlaSzam: f.szamlaSzam });
      } else if (f.allapot === 'fizetve') f.nemTeritett = true;
      else if (f.allapot === 'var' || f.allapot === 'sikertelen') { f.allapot = 'megszakitva'; f.fenntartvaIg = null; }
    }
    return { ok: true, visszaterites: i.visszaterites, osszeg: i.visszaterites ? i.osszeg : 0, ingyenes: i.ingyenes };
  }
  /* ---------- bértartó: havi számla ---------- */
  function bertoNevek(allapot) {
    return identitasok(allapot).filter(function (x) { return x.szerep === 'berto'; }).map(function (x) { return x.nev; });
  }
  function honapEltol(honap, n) {
    var p = honap.split('-'), m = (+p[0]) * 12 + (+p[1] - 1) + n;
    return Math.floor(m / 12) + '-' + pad(m % 12 + 1);
  }
  function bertoHaviSzamla(allapot, nev, honap) {
    var a = arlista(allapot), tet = [];
    (allapot.lovak || []).filter(function (l) { return l.gazdaNev === nev && l.tulajdon === 'berto'; }).forEach(function (l) {
      tet.push({ nev: 'Bértartás · ' + l.nev, osszeg: +a.bertartasHo || 0 });
      if (l.karamozas && +l.karamozas.oraNap > 0) tet.push({ nev: 'Karámozás felár · ' + l.nev + ' (' + l.karamozas.oraNap + ' óra/nap)', osszeg: +a.karamFelarHo || 0 });
    });
    (allapot.palyaNaplo || []).filter(function (e) {
      return elo(e) && e.szerep === 'berto' && e.nev === nev && String(e.datum).slice(0, 7) === honap && e.fizetes && e.fizetes.allapot === 'havi';
    }).sort(function (x, y) { return (x.datum + x.kezdes) < (y.datum + y.kezdes) ? -1 : 1; }).forEach(function (e) {
      tet.push({ nev: 'Extra óra · ' + e.datum.slice(5).replace('-', '.') + '. ' + e.kezdes + ', ' + (keres(allapot.palyak, e.palyaId) || { nev: '' }).nev + ' (' + naploPerc(e) + ' perc)',
                 osszeg: +e.fizetes.osszeg || 0 });
    });
    var o = osszegez(tet);
    var befizetve = (allapot.befizetesek || []).filter(function (b) { return b.tipus === 'havi' && b.berto === nev && b.honap === honap && b.allapot === 'fizetve'; })
      .reduce(function (s, b) { return s + b.osszeg; }, 0);
    var hatralek = Math.max(0, o.osszeg - befizetve);
    return { berto: nev, honap: honap, tetelek: o.tetelek, osszeg: o.osszeg, befizetve: befizetve, hatralek: hatralek, allapot: hatralek ? 'nyitott' : 'fizetve' };
  }
  function haviBefizetes(allapot, nev, honap, siker, mostMs) {
    var sz = bertoHaviSzamla(allapot, nev, honap);
    if (!sz.hatralek) return { ok: false, hiba: 'Erre a hónapra nincs fizetendő összeg.' };
    var tr = tranzUj(allapot), x = { ido: helyiIdo(mostMs), tipus: 'havi', berto: nev, honap: honap, nev: nev, leiras: 'Havi számla ' + honap,
                                     osszeg: sz.hatralek, allapot: siker ? 'fizetve' : 'sikertelen', tranzakcio: tr, tetelek: sz.tetelek };
    if (siker) x.szamlaSzam = szamlaSzamUj(allapot, mostMs);
    naploSor(allapot, x);
    return { ok: true, allapot: x.allapot, osszeg: sz.hatralek, sor: x };
  }
  /* Tartozások az elmúlt 3 hónapból és a folyó hónapból: a lezárt hónap hátraléka = lejárt tartozás. */
  function tartozasok(allapot, maNap) {
    var ho = String(maNap).slice(0, 7), ki = [];
    bertoNevek(allapot).forEach(function (n) {
      for (var i = -3; i <= 0; i++) {
        var h = honapEltol(ho, i), sz = bertoHaviSzamla(allapot, n, h);
        if (sz.hatralek > 0 && sz.osszeg > 0) ki.push({ berto: n, honap: h, hatralek: sz.hatralek, lejart: h < ho });
      }
    });
    return ki;
  }
  /* ---------- vezető: bevétel ---------- */
  function idoszak(maNap, mod) {
    if (mod === 'nap') return [maNap, maNap];
    if (mod === 'het') { var h = hetfo(maNap); return [h, napHozzaad(h, 6)]; }
    var e = maNap.slice(0, 7) + '-01';
    return [e, napHozzaad(honapEltol(maNap.slice(0, 7), 1) + '-01', -1)];
  }
  function bevetel(allapot, tol, ig) {
    var ki = { brutto: 0, visszaterites: 0, netto: 0, db: 0, sikertelen: 0, tipusonkent: { ora: 0, palya: 0, havi: 0 }, naponta: {} };
    (allapot.befizetesek || []).forEach(function (b) {
      var d = String(b.ido).slice(0, 10);
      if (d < tol || d > ig) return;
      if (b.allapot === 'sikertelen') { ki.sikertelen++; return; }
      if (b.allapot === 'fizetve') { ki.brutto += b.osszeg; ki.db++; }
      else if (b.allapot === 'visszaterites') ki.visszaterites += -b.osszeg;
      else return;
      ki.tipusonkent[b.tipus] = (ki.tipusonkent[b.tipus] || 0) + b.osszeg;
      ki.naponta[d] = (ki.naponta[d] || 0) + b.osszeg;
    });
    ki.netto = ki.brutto - ki.visszaterites;
    return ki;
  }
  /* Foglalások és pálya-beírások fizetési állapot szerint ('' = mind). */
  function fizetesiLista(allapot, szuro) {
    var ki = [];
    (allapot.foglalasok || []).forEach(function (f) { if (f.fizetes) ki.push({ fajta: 'ora', rec: f }); });
    (allapot.palyaNaplo || []).forEach(function (e) { if (e.fizetes) ki.push({ fajta: 'palya', rec: e }); });
    return ki.filter(function (x) { return !szuro || x.rec.fizetes.allapot === szuro; })
      .sort(function (a, b) { return (a.rec.datum + a.rec.kezdes) < (b.rec.datum + b.rec.kezdes) ? 1 : -1; });
  }
  /* ---------- előfizetés ---------- */
  function tagszam(T, lovardaId) {
    return (T.szemelyek || []).filter(function (p) { return (p.tagsagok || []).some(function (t) { return t.lovardaId === lovardaId; }); }).length;
  }
  function elofizetesSav(db, savok) {
    savok = savok || ELOFIZETES_SAVOK;
    var n = Math.max(0, Math.floor(+db || 0));
    for (var i = 0; i < savok.length; i++) if (savok[i].max == null || n <= savok[i].max) return { index: i, sav: savok[i], ar: savok[i].ar, tagszam: n };
    return null;
  }
  /* ---------- minta: árlista + kitalált befizetések (a mai naphoz igazítva) ---------- */
  function fizetosMinta(allapot, t) {
    allapot.arlista = alapArlista(); allapot.befizetesek = []; allapot.szamlaSorszam = 0; allapot.tranzSorszam = 0;
    var alapMs = kezdesMs(t, '08:00');
    var rnd = (function () { var x = 7; return function () { x = (x * 48271) % 2147483647; return x / 2147483647; }; })();
    // 1) a múltbeli 45 nap kitalált óra- és pályabefizetései (bevételi áttekintéshez)
    var tipusok = Object.keys(ORATIPUSOK), nevek = (allapot.tanulok || []).map(function (x) { return x.nev; });
    for (var n = -45; n <= -1; n++) {
      var d = napHozzaad(t, n), db = 2 + Math.floor(rnd() * 4);
      for (var i = 0; i < db; i++) {
        var tp = tipusok[Math.floor(rnd() * tipusok.length)], kezd = pad(9 + Math.floor(rnd() * 9)) + ':00';
        var f = { tipus: tp, kiegeszitok: rnd() < 0.3 ? ['video'] : [], sajatLo: rnd() < 0.15 };
        var o = foglalasTetelek(allapot, f), nev = nevek[Math.floor(rnd() * nevek.length)] || 'Vendég';
        naploSor(allapot, { ido: d + 'T' + kezd, tipus: 'ora', ref: '', nev: nev, leiras: ORATIPUSOK[tp].nev + ' óra, ' + d + ' ' + kezd, osszeg: o.osszeg,
                            allapot: 'fizetve', tranzakcio: tranzUj(allapot), szamlaSzam: szamlaSzamUj(allapot, alapMs), tetelek: o.tetelek });
      }
      if (rnd() < 0.15) naploSor(allapot, { ido: d + 'T19:00', tipus: 'ora', ref: '', nev: nevek[0] || 'Vendég', leiras: 'Sikertelen kártyás próbálkozás', osszeg: 9000,
                                            allapot: 'sikertelen', tranzakcio: tranzUj(allapot) });
    }
    // 2) a meglévő (minta) órák: a múltbeliek fizetve, a jövőbeliek vegyesen
    (allapot.foglalasok || []).forEach(function (f, i) {
      var mod = i % 3 === 1 ? 'helyszin' : 'kartya';
      var fizNap = napHozzaad(f.datum < t ? f.datum : t, -(i % 3)), ms = kezdesMs(fizNap, '07:' + pad(10 + i));
      fizetesIndit(allapot, f, 'ora', mod, ms);
      if (mod === 'kartya' && f.fizetes.allapot === 'var') fizetesEredmeny(allapot, f, true, ms + 60000);
    });
    // 3) bértartók pálya-beírásai a havi számlára, az oktatóé díjmentes
    (allapot.palyaNaplo || []).forEach(function (e) { fizetesIndit(allapot, e, 'palya', e.szerep === 'berto' ? 'havi' : 'nincs', alapMs); });
    // 4) a korábbi hónapok havi számlái befizetve; KIVÉTEL: a második bértartó az előző hónapét nem fizette (tartozás a vezetőnél)
    bertoNevek(allapot).forEach(function (nev, i) {
      for (var k = -3; k <= -1; k++) {
        if (i === 1 && k === -1) continue;
        var ho = honapEltol(t.slice(0, 7), k), sz = bertoHaviSzamla(allapot, nev, ho), fiz = honapEltol(ho, 1) + '-0' + (3 + i);
        if (sz.hatralek && fiz <= t) naploSor(allapot, { ido: fiz + 'T10:1' + i, tipus: 'havi', berto: nev, honap: ho, nev: nev, leiras: 'Havi számla ' + ho,
                                             osszeg: sz.hatralek, allapot: 'fizetve', tranzakcio: tranzUj(allapot), szamlaSzam: szamlaSzamUj(allapot, alapMs), tetelek: sz.tetelek });
      }
    });
    return allapot;
  }

  return {
    FENNTARTAS_PERC: FENNTARTAS_PERC, FIZETES_ALLAPOTOK: FIZETES_ALLAPOTOK, ELOFIZETES_SAVOK: ELOFIZETES_SAVOK, ARLISTA_MEZOK: ARLISTA_MEZOK,
    elo: elo, arSzam: arSzam, ft: ft, alapArlista: alapArlista, arlista: arlista, arlistaBeallit: arlistaBeallit,
    foglalasTetelek: foglalasTetelek, naploTetelek: naploTetelek, kezdesMs: kezdesMs, helyiIdo: helyiIdo,
    fizetesIndit: fizetesIndit, fenntartasLejart: fenntartasLejart, fenntartasokFelszabadit: fenntartasokFelszabadit,
    fizetesEredmeny: fizetesEredmeny, lemondasInfo: lemondasInfo, lemondasSzabaly: lemondasSzabaly, lemondas: lemondas,
    bertoNevek: bertoNevek, honapEltol: honapEltol, bertoHaviSzamla: bertoHaviSzamla, haviBefizetes: haviBefizetes, tartozasok: tartozasok,
    idoszak: idoszak, bevetel: bevetel, fizetesiLista: fizetesiLista, tagszam: tagszam, elofizetesSav: elofizetesSav, fizetosMinta: fizetosMinta,
    MEGHIVO_SZEREPEK: MEGHIVO_SZEREPEK, MEGHIVO_SZEREP_NEV: MEGHIVO_SZEREP_NEV, MEGHIVO_APP_SZEREP: MEGHIVO_APP_SZEREP,
    meghivoLetrehoz: meghivoLetrehoz, meghivoElfogad: meghivoElfogad, szemelyLovardai: szemelyLovardai,
    szemelySzerepei: szemelySzerepei, szemelyTagsag: szemelyTagsag, mintaLovardak: mintaLovardak,
    FIGYELMEZTETES_NAP: FIGYELMEZTETES_NAP, KIEGESZITOK: KIEGESZITOK, FELADAT_TIPUSOK: FELADAT_TIPUSOK,
    KARBANTARTAS_TIPUSOK: KARBANTARTAS_TIPUSOK, KARAM_SAVOK: KARAM_SAVOK, SZINTEK_TELITETTSEG: SZINTEK_TELITETTSEG,
    kiegeszitokNormal: kiegeszitokNormal, kiegeszitoNev: kiegeszitoNev, karbantartasok: karbantartasok, palyaZarva: palyaZarva,
    karbantartasEllenorzes: karbantartasEllenorzes, utolsoKarbantartas: utolsoKarbantartas, kovetkezoKarbantartas: kovetkezoKarbantartas,
    telitettsegSzint: telitettsegSzint, palyaSavTelitettseg: palyaSavTelitettseg, palyaNapOsszesito: palyaNapOsszesito,
    osszesPalyaSav: osszesPalyaSav, szabadHelyKereses: szabadHelyKereses, etetesIdok: etetesIdok, etetesUtkozes: etetesUtkozes,
    etetesFigyelmeztetes: etetesFigyelmeztetes, loNapiIdovonal: loNapiIdovonal, boxHelye: boxHelye, helySzoveg: helySzoveg,
    utolsoAlmolas: utolsoAlmolas, utolsoEtetes: utolsoEtetes, napiFeladatok: napiFeladatok, feladatPipal: feladatPipal,
    identitasok: identitasok, cimzettE: cimzettE, jelzesCimzettek: jelzesCimzettek, jelzesNekem: jelzesNekem,
    nyugtazatlanJelzesek: nyugtazatlanJelzesek, veszjelzesUj: veszjelzesUj, aktivVeszjelzes: aktivVeszjelzes, EDZESTIPUSOK: EDZESTIPUSOK, NYITVA: NYITVA,
    palyaHasznalatok: palyaHasznalatok, egyidejuLovasok: egyidejuLovasok, palyaKapacitasHiba: palyaKapacitasHiba,
    naploEllenorzes: naploEllenorzes, boxKodok: boxKodok, osszesBox: osszesBox, boxLakoja: boxLakoja,
    hontalanLovak: hontalanLovak, napok: napok, loStat: loStat, palyaStat: palyaStat, oktatoStat: oktatoStat, ADAT_VERZIO: ADAT_VERZIO, ORATIPUSOK: ORATIPUSOK, SZINTEK: SZINTEK,
    ETKEZESEK: ETKEZESEK, JELZES_TIPUSOK: JELZES_TIPUSOK, SURGOSSEGEK: SURGOSSEGEK, NAPNEVEK: NAPNEVEK,
    pad: pad, napHozzaad: napHozzaad, napKulonbseg: napKulonbseg, ma: ma, hetNapja: hetNapja, hetfo: hetfo,
    percbe: percbe, orara: orara, datumSzoveg: datumSzoveg,
    esedekesseg: esedekesseg, aktualisRekordok: aktualisRekordok, lejaroTetelek: lejaroTetelek,
    keres: keres, idotartam: idotartam, atfed: atfed, aktivFoglalasok: aktivFoglalasok, loNapiPerc: loNapiPerc,
    foglalasEllenorzes: foglalasEllenorzes, javasoltLo: javasoltLo, alkalmasLovak: alkalmasLovak,
    szabadIdopontok: szabadIdopontok, telefonNormal: telefonNormal, telefonErvenyes: telefonErvenyes,
    etetesiAdag: etetesiAdag, etetesAllapot: etetesAllapot, mintaAdat: mintaAdat
  };
});
