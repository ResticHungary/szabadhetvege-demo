/* Lovarda app minta – tiszta logika (DOM nélkül), böngészőben és node-ban is fut.
   Böngészőben: window.Lovarda ; node-ban: require('./logika.js') */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lovarda = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FIGYELMEZTETES_NAP = 30;
  var ADAT_VERZIO = 4;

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
      return f.datum === datum && f.allapot !== 'lemondva' && f.id !== kiveveId;
    });
  }
  function naploPerc(e) { return +e.perc || 60; }
  function naploBejegyzesek(allapot, datum, kiveveId) {
    return (allapot.palyaNaplo || []).filter(function (e) { return e.datum === datum && e.id !== kiveveId; });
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
    var lz = palyaLezarasa(allapot, palyaId, datum);
    if (lz) return p.nev + ' le van zárva (' + lz.ok + ', ' + lz.tol + ' – ' + lz.ig + '): erre a napra nem foglalható.';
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
    if (!lo) hibak.push('Válassz lovat.');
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
    // Terhelés (pihenőnap, napi óra-keret, heti nap-keret): a vezető tudatosan felülírhatja (javaslat), az oktató nem.
    if (!opciok.felulir) hibak = hibak.concat(terhelesHibak(allapot, f.loId, f.datum, tipus.perc, kiveveId));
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
        var hk = hetiNapKeretHiba(allapot, lo, e.datum, kiveveId);
        if (hk) hibak.push(hk);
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
    var n = boxOsszesDb(sor), ki = [];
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
      if (f.oktatoId !== oktatoId || f.allapot === 'lemondva' || f.datum < tol || f.datum > ig) return;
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
    var lz = palyaLezarasa(allapot, palyaId, datum);
    if (lz) return { tipus: 'lezaras', kezdes: NYITVA.tol, perc: percbe(NYITVA.ig) - percbe(NYITVA.tol), ok: lz.ok, lezaras: lz };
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
      var n = balOldalDb(s);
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

  /* =================== több lovarda, admin, meghívó (megrendelő) =================== */
  /* Tároló: { verzio, aktiv, kovId, lovardak: [{ id, nev, adat }], szemelyek: [{ id, nev, email, telefon,
     tagsagok: [{ lovardaId, szerep, ref }] }], meghivok: [...] }. Egy lovarda adata = egy mintaAdat-alakú objektum,
     ezért a lovardák adatai fizikailag külön élnek. */
  var MEGHIVO_SZEREPEK = ['berto', 'lovasz', 'oktato', 'tanulo', 'szulo', 'gyerek'];
  var MEGHIVO_SZEREP_NEV = { berto: 'Bértartó', lovasz: 'Dolgozó / lovász', oktato: 'Oktató', tanulo: 'Tanítvány (felnőtt)',
                             szulo: 'Szülő (kiskorú tanítványé)', gyerek: 'Gyerek (kiskorú tanítvány)' };
  var MEGHIVO_APP_SZEREP = { berto: 'berto', lovasz: 'lovasz', oktato: 'oktato', tanulo: 'tanulo', szulo: 'szulo', gyerek: 'gyerek' };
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
    if (!tanitvanyMeghivoJog(a.kuldo, a.szerep)) return { ok: false, hiba: 'Az oktató csak tanítványt (felnőttet, szülőt vagy gyereket) hívhat meg.' };
    var lvA = keres(T.lovardak, a.lovardaId).adat;
    if (a.szerep === 'szulo' && !String(a.gyerekNev || '').trim()) return { ok: false, hiba: 'Add meg a gyerek nevét is.' };
    if (a.szerep === 'gyerek' && !(lvA.tanulok || []).some(function (x) { return x.id === a.tanuloId && x.kiskoru; })) return { ok: false, hiba: 'Válaszd ki, melyik kiskorú tanítvány fiókja ez (előbb a szülő meghívója kell).' };
    var email = String(a.email || '').trim(), tel = String(a.telefon || '').trim();
    if (!email && !tel) return { ok: false, hiba: 'Adj meg e-mail címet vagy telefonszámot: ide menne a meghívó.' };
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, hiba: 'Az e-mail cím formája hibás.' };
    if (tel && !telefonErvenyes(tel)) return { ok: false, hiba: 'A telefonszám formája hibás.' };
    T.meghivok = T.meghivok || [];
    var m = { kod: meghivoKod(T, rnd), lovardaId: a.lovardaId, nev: nev, email: email, telefon: tel, szerep: a.szerep,
              loId: a.szerep === 'berto' ? (a.loId || '') : '', letrehozva: most, felhasznalva: null, szemelyId: null,
              kuldo: a.kuldo || 'vezeto', gyerekNev: a.szerep === 'szulo' ? szovegOk(a.gyerekNev, 60) : '', tanuloId: a.szerep === 'gyerek' ? a.tanuloId : '' };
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
    } else if (szerep === 'gyerek') {
      ref = m.tanuloId;
    } else {
      ref = 't' + A.kovId;
      var kOkt = String(m.kuldo || '').split(':');
      var okt = kOkt[0] === 'oktato' ? keres(A.szemelyzet, kOkt[1]) : (A.szemelyzet || []).filter(function (s) { return s.szerep === 'oktato'; })[0];
      var ujT = { id: ref, nev: szerep === 'szulo' ? m.gyerekNev : m.nev, telefon: m.telefon || '', szint: SZINTEK[0], oktatoId: okt ? okt.id : '',
                  celok: '', fejlesztendo: '', tudas: '', kiskoru: szerep === 'szulo' };
      if (szerep === 'szulo') { ujT.szuloNev = m.nev; ujT.szuloTel = m.telefon || ''; }
      A.tanulok.push(ujT);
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
    B.beallitasok.fizetesKinel = 'tulaj';
    tartasmodValt(B, 'felrideg', 'uj'); B.lovaszLista.elozoSablon = null;
    B.berletTipusok = [{ id: 'bt1', nev: 'Havi bérlet (felnőtt)', alkalom: 4, ervenyesNap: 30, oratipusok: [] },
                       { id: 'bt2', nev: 'Póni bérlet (gyerek)', alkalom: 6, ervenyesNap: 60, oratipusok: ['futoszaras'] }];
    B.ismerteto = { varos: 'Tata (kitalált)', cim: 'Példa dűlő 7. (kitalált)', telefon: '+36 30 000 0310', email: 'info@szelrozsa.example',
                    nyitvatartas: 'K–V 8:00–20:00', leiras: 'Tanya hangulatú lovarda nagy füves pályával, terepre is.', nyilvanos: true,
                    oktatas: ['egyeni', 'futoszaras'], szintek: ['kezdo'], lat: 47.65, lng: 18.32,
                    berTartas: [{ nev: 'Félrideg bértartás', ar: 95000 }] };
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
        { id: 'u5', nev: 'Rácz Viktória', email: 'viki@example.invalid', telefon: '+36 30 000 0101', tagsagok: [{ lovardaId: 'lv1', szerep: 'berto', ref: 'Rácz Viktória' }] },
        { id: 'u6', nev: 'Kiss Réka', email: 'reka@example.invalid', telefon: '+36 30 000 1000', tagsagok: [{ lovardaId: 'lv1', szerep: 'tanulo', ref: 't1' }] },
        { id: 'u7', nev: 'Tamás Gábor', email: 'gabor@example.invalid', telefon: '+36 30 000 1501', tagsagok: [{ lovardaId: 'lv1', szerep: 'szulo', ref: 't3' }] },
        { id: 'u8', nev: 'Tamás Lili', email: '', telefon: '+36 30 000 1014', tagsagok: [{ lovardaId: 'lv1', szerep: 'gyerek', ref: 't3' }] }
      ]
    };
  }

  /* =================== v4: bérlet, kettős visszaigazolás, fizetés, terhelés, lovász-sablon, szabadság,
     pálya-lezárás, istálló-elemek, nyilvános réteg. Minden lovardánként külön (az S = egy lovarda adata).
     A „javaslat” megjegyzésű szabályok a szakértői javaslatot követik, nem végleges döntést. =================== */
  var TARTASMODOK = { boxos: 'Boxos', felrideg: 'Félrideg', rideg: 'Rideg' };
  var FIZETES_KINEL = { oktato: 'Az oktatónál (az oktató igazolja: „megkaptam”)', tulaj: 'A tulajdonosnál (a vezető igazolja: „megkaptam”)' };
  var ERTESITES_ELSO_PERC = 120;     // javaslat: az óra vége után 2 órával az első értesítés
  var ERTESITES_ISMETLES_PERC = 1440; // javaslat: utána naponta egyszer, amíg nincs rendezve
  var LO_SZINTEK = { kezdo: 'Kezdő lovasnak', halado: 'Haladó lovasnak' };
  var OKTATAS_FAJTAK = { egyeni: 'Egyéni oktatás', csoportos: 'Csoportos oktatás', futoszaras: 'Futószáras oktatás' };
  var ISKOLA_SZINTEK = { kezdo: 'Kezdő', halado: 'Haladó' };
  var ISTALLO_ELEMEK = { egysoros: 'Egysoros boxsor', ketsoros: 'Kétsoros (dupla) boxsor', csoportos: 'Csoportos karám', egyeni: 'Egyéni karám', egyeb: 'Egyéb' };
  var PALYA_LEZARAS_OKOK = ['Boronálás', 'Locsolás', 'Időjárás', 'Rendezvény', 'Egyéb'];
  var TERHELES_SZOVEG = { zold: 'bőven van keret', sarga: 'félig terhelt', narancs: 'már csak 1 óra fér', piros: 'nem tehető rá óra' };

  function szovegOk(x, max) { x = String(x == null ? '' : x).trim(); return x.length <= max ? x : x.slice(0, max); }
  function egeszE(x, min, max) { var n = Number(x); return isFinite(n) && Math.floor(n) === n && n >= min && n <= max; }
  function datumE(x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) && msDatum(datumMs(x)) === x; }
  function idoE(x) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || '')); }
  function masolat(x) { return JSON.parse(JSON.stringify(x)); }
  function kovetkezoId(S, elotag) { S.kovId = (S.kovId || 1000) + 1; return elotag + S.kovId; }

  /* ---------- idő: 'YYYY-MM-DDTHH:MM' helyi alak, percben számolva (nincs zóna-átváltás) ---------- */
  function idopontPerc(datum, hhmm) { return Math.round(datumMs(datum) / 60000) + percbe(hhmm || '00:00'); }
  function mostPerc(most) { var p = String(most || '').split('T'); return idopontPerc(p[0], (p[1] || '00:00').slice(0, 5)); }
  function percIdopont(perc) { return msDatum(Math.floor(perc / 1440) * 86400000) + ' ' + orara(((perc % 1440) + 1440) % 1440); }
  function oraVegePerc(f) { return idopontPerc(f.datum, f.kezdes) + idotartam(f); }
  function oraKezdetPerc(f) { return idopontPerc(f.datum, f.kezdes); }

  /* ---------- szereplők: 'vezeto' · 'oktato:<id>' · 'tanulo:<tanulóId>' · 'szulo:<tanulóId>' · 'gyerek:<tanulóId>' ---------- */
  function tanuloKiskoru(S, tid) { var t = keres(S.tanulok, tid); return !!(t && t.kiskoru); }
  function fizetoKulcs(S, f) { return (tanuloKiskoru(S, f.tanuloId) ? 'szulo:' : 'tanulo:') + f.tanuloId; }
  function atvevoKulcs(S, f) { return ((S.beallitasok || {}).fizetesKinel === 'tulaj') ? 'vezeto' : 'oktato:' + f.oktatoId; }

  /* Egy óra rendezettsége. Megtartott = lezajlott + oktató ÉS tanítvány (kiskorúnál a szülő) igazolta
     + alkalmi óránál a fizetés kettős igazolása is megvan. Csak a megtartott óra húz bérlet-alkalmat. */
  function oraRendezes(S, f, most) {
    var ig = f.igazolas || {}, fz = f.fizetesIgazolas || {};
    var lezajlott = f.allapot !== 'lemondva' && mostPerc(most) >= oraVegePerc(f);
    var fizetesKell = f.fizetesMod === 'alkalmi';
    var r = { lezajlott: lezajlott, oktatoIgazolta: !!ig.oktato, tanuloIgazolta: !!ig.tanulo, fizetesKell: fizetesKell,
              fizetve: !!fz.fizetve, megkapta: !!fz.megkapta, hianyzik: [] };
    var kisk = tanuloKiskoru(S, f.tanuloId);
    if (!r.oktatoIgazolta) r.hianyzik.push('az oktató visszaigazolása');
    if (!r.tanuloIgazolta) r.hianyzik.push(kisk ? 'a szülő visszaigazolása' : 'a tanítvány visszaigazolása');
    if (fizetesKell && !r.fizetve) r.hianyzik.push(kisk ? 'a szülő „fizetve” jelzése' : 'a tanítvány „fizetve” jelzése');
    if (fizetesKell && !r.megkapta) r.hianyzik.push(atvevoKulcs(S, f) === 'vezeto' ? 'a tulajdonos „megkaptam” jelzése' : 'az oktató „megkaptam” jelzése');
    r.megtartott = lezajlott && !r.hianyzik.length;
    r.rendezetlen = lezajlott && !r.megtartott;
    return r;
  }
  function szerepOraHoz(S, f, kulcs) {
    var p = String(kulcs || '').split(':'), sz = p[0], ref = p.slice(1).join(':');
    if (sz === 'oktato') return ref === f.oktatoId ? 'oktato' : null;
    if (sz === 'tanulo') return ref === f.tanuloId && !tanuloKiskoru(S, f.tanuloId) ? 'tanulo' : null;
    if (sz === 'szulo') return ref === f.tanuloId && tanuloKiskoru(S, f.tanuloId) ? 'tanulo' : null;
    return null;
  }
  /* Kettős visszaigazolás: mindenki CSAK a saját gombját nyomhatja (javaslat: két külön fiók, két külön gomb).
     A vezető NEM zárhatja le helyettük (döntés), a gyerek nem igazol (javaslat: a szülő igazol). */
  function oraIgazol(S, fid, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen óra ebben a lovardában.' };
    var sz = String(kulcs || '').split(':')[0];
    if (sz === 'vezeto' || sz === 'admin') return { ok: false, hiba: 'A vezető nem igazolhat a felek helyett: az óra csak az oktató ÉS a tanítvány saját igazolásával zárul.' };
    if (sz === 'gyerek') return { ok: false, hiba: 'A gyerek felületén nincs visszaigazolás: a szülő igazol.' };
    if (sz === 'tanulo' && tanuloKiskoru(S, f.tanuloId) && String(kulcs).split(':')[1] === f.tanuloId) return { ok: false, hiba: 'Kiskorú tanítványnál a szülő igazol.' };
    var mezo = szerepOraHoz(S, f, kulcs);
    if (!mezo) return { ok: false, hiba: 'Ezt az órát csak a saját oktatója és a saját tanítványa (kiskorúnál a szülő) igazolhatja.' };
    if (mostPerc(most) < oraVegePerc(f)) return { ok: false, hiba: 'Az óra még nem ért véget: utána igazolható, hogy megvolt.' };
    f.igazolas = f.igazolas || {};
    if (f.igazolas[mezo]) return { ok: true, mar: true, rendezes: oraRendezes(S, f, most) };
    f.igazolas[mezo] = most;
    return { ok: true, rendezes: oraRendezes(S, f, most) };
  }
  /* Alkalmi (nem bérletes) óra fizetése: a tanítvány (kiskorúnál a szülő) „fizetve”, az átvevő „megkaptam”.
     Az átvevő a lovarda beállítása szerint az óra oktatója, vagy a tulajdonos (a vezető felület). */
  function oraFizetve(S, fid, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen óra ebben a lovardában.' };
    if (f.fizetesMod !== 'alkalmi') return { ok: false, hiba: 'Bérletes óra: külön fizetés nincs, az alkalom a bérletből megy.' };
    if (String(kulcs).split(':')[0] === 'gyerek') return { ok: false, hiba: 'A gyerek felületén nincs fizetés: a szülő jelzi.' };
    if (kulcs !== fizetoKulcs(S, f)) return { ok: false, hiba: tanuloKiskoru(S, f.tanuloId) ? 'A fizetést kiskorúnál a szülő jelzi.' : 'A fizetést csak a tanítvány jelezheti.' };
    f.fizetesIgazolas = f.fizetesIgazolas || {};
    if (!f.fizetesIgazolas.fizetve) f.fizetesIgazolas.fizetve = most;
    return { ok: true, rendezes: oraRendezes(S, f, most) };
  }
  function oraMegkaptam(S, fid, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen óra ebben a lovardában.' };
    if (f.fizetesMod !== 'alkalmi') return { ok: false, hiba: 'Bérletes óra: külön fizetés nincs.' };
    var kell = atvevoKulcs(S, f);
    if (kulcs !== kell) return { ok: false, hiba: kell === 'vezeto' ? 'Ebben a lovardában a tulajdonosnál fizetnek: ő igazolja, hogy megkapta.' : 'Ebben a lovardában az óra oktatójánál fizetnek: ő igazolja, hogy megkapta.' };
    f.fizetesIgazolas = f.fizetesIgazolas || {};
    if (!f.fizetesIgazolas.megkapta) f.fizetesIgazolas.megkapta = most;
    return { ok: true, rendezes: oraRendezes(S, f, most) };
  }
  /* Lemondás: CSAK az óra kezdete előtt. Elkezdett vagy lezajlott órát nem lehet lemondani, csak rendezni
     (igazolás, fizetés) — különben a lemondás eltüntetné a függő állapotot. */
  function lemondhatoE(f, most) {
    return !!f && f.allapot !== 'lemondva' && mostPerc(most) < oraKezdetPerc(f);
  }
  function foglalasLemond(S, fid, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen (aktív) óra ebben a lovardában.' };
    if (!lemondhatoE(f, most)) return { ok: false, hiba: 'Az óra már elkezdődött vagy lezajlott: nem mondható le, csak rendezhető (igazolás, fizetés).' };
    f.allapot = 'lemondva'; f.lemondva = most;
    return { ok: true };
  }
  function tanuloRendezetlenOrai(S, tid, most) {
    return (S.foglalasok || []).filter(function (f) { return f.tanuloId === tid && f.allapot !== 'lemondva' && oraRendezes(S, f, most).rendezetlen; })
      .sort(function (a, b) { return oraKezdetPerc(a) - oraKezdetPerc(b); });
  }
  /* Függő időpont: a tanítvány még le nem zajlott órája, ha van rendezetlen (lezajlott, de nem igazolt / nem fizetett) órája.
     A függő óra a naptárban marad, és foglalja a lovat, az oktatót és a pályát (döntés). */
  function foglalasFuggo(S, f, most) {
    if (!f || f.allapot === 'lemondva' || mostPerc(most) >= oraVegePerc(f)) return null;
    var r = tanuloRendezetlenOrai(S, f.tanuloId, most);
    return r.length ? { oka: r } : null;
  }
  function kovetkezoOra(S, tid, most) {
    var m = mostPerc(most);
    return (S.foglalasok || []).filter(function (f) { return f.tanuloId === tid && f.allapot !== 'lemondva' && oraVegePerc(f) > m; })
      .sort(function (a, b) { return oraKezdetPerc(a) - oraKezdetPerc(b); })[0] || null;
  }
  /* Értesítések (a demóban csak lista, valódi küldés nincs). Javaslat: az óra vége után 2 órával, utána naponta. */
  function ertesitesek(S, most) {
    var m = mostPerc(most), ki = [];
    (S.foglalasok || []).forEach(function (f) {
      var r = oraRendezes(S, f, most);
      if (!r.rendezetlen) return;
      var elso = oraVegePerc(f) + ERTESITES_ELSO_PERC;
      var db = m < elso ? 0 : Math.floor((m - elso) / ERTESITES_ISMETLES_PERC) + 1;
      var cimzettek = ['oktato:' + f.oktatoId, fizetoKulcs(S, f)];
      if (r.fizetesKell && atvevoKulcs(S, f) === 'vezeto') cimzettek.push('vezeto');
      ki.push({ foglalasId: f.id, tanuloId: f.tanuloId, cimzettek: cimzettek, hianyzik: r.hianyzik, db: db,
                elso: percIdopont(elso), kovetkezo: percIdopont(db ? elso + db * ERTESITES_ISMETLES_PERC : elso) });
    });
    return ki;
  }
  function ertesitesekNekem(S, kulcs, most) {
    return ertesitesek(S, most).filter(function (e) { return e.cimzettek.indexOf(kulcs) >= 0; });
  }

  /* ---------- bérletek (lovardánként teljesen személyre szabható fajták) ---------- */
  function berletTipusEllenorzes(bt) {
    var h = [];
    if (!String(bt.nev || '').trim()) h.push('Add meg a bérlet nevét.');
    if (String(bt.nev || '').trim().length > 60) h.push('A név legfeljebb 60 karakter.');
    if (!egeszE(bt.alkalom, 1, 100)) h.push('Az alkalmak száma 1 és 100 közötti egész szám legyen.');
    if (!egeszE(bt.ervenyesNap, 1, 730)) h.push('Az érvényesség 1 és 730 nap közötti egész szám legyen.');
    (bt.oratipusok || []).forEach(function (t) { if (!ORATIPUSOK[t]) h.push('Ismeretlen óratípus: ' + t); });
    return h;
  }
  function berletTipusMent(S, adat) {
    var bt = { nev: szovegOk(adat.nev, 60), alkalom: Number(adat.alkalom), ervenyesNap: Number(adat.ervenyesNap),
               oratipusok: (adat.oratipusok || []).filter(function (x, i, a) { return a.indexOf(x) === i; }) };
    var h = berletTipusEllenorzes(bt);
    if (h.length) return { ok: false, hibak: h };
    S.berletTipusok = S.berletTipusok || [];
    var meglevo = adat.id ? keres(S.berletTipusok, adat.id) : null;
    if (meglevo) Object.assign(meglevo, bt); else { bt.id = kovetkezoId(S, 'bt'); S.berletTipusok.push(bt); meglevo = bt; }
    return { ok: true, tipus: meglevo };
  }
  function berletTipusTorol(S, id) {
    S.berletTipusok = (S.berletTipusok || []).filter(function (x) { return x.id !== id; });
    return { ok: true };
  }
  /* Bérlet kiadása egy tanítványnak: a fajta adatai a kiadáskor rögzülnek (egy későbbi átírás a már eladott bérletet nem változtatja). */
  function berletKiad(S, tanuloId, tipusId, kezdet) {
    var t = keres(S.tanulok, tanuloId), bt = keres(S.berletTipusok, tipusId);
    if (!t) return { ok: false, hiba: 'Válassz tanítványt.' };
    if (!bt) return { ok: false, hiba: 'Válassz bérletfajtát.' };
    if (!datumE(kezdet)) return { ok: false, hiba: 'Hibás kezdő dátum.' };
    var b = { id: kovetkezoId(S, 'b'), tanuloId: tanuloId, tipusId: bt.id, nev: bt.nev, alkalom: bt.alkalom, kezdet: kezdet,
              lejarat: napHozzaad(kezdet, bt.ervenyesNap - 1), oratipusok: (bt.oratipusok || []).slice() };
    S.berletek = S.berletek || [];
    S.berletek.push(b);
    return { ok: true, berlet: b };
  }
  function berletOrai(S, berletId) {
    return (S.foglalasok || []).filter(function (f) { return f.berletId === berletId && f.allapot !== 'lemondva'; })
      .sort(function (a, b) { return oraKezdetPerc(a) - oraKezdetPerc(b); });
  }
  function berletAllas(S, berletId, most) {
    var b = keres(S.berletek, berletId);
    if (!b) return null;
    var orak = berletOrai(S, berletId), felh = 0, folyamatban = 0, lefoglalt = 0;
    orak.forEach(function (f) {
      var r = oraRendezes(S, f, most);
      if (r.megtartott) felh++; else if (r.rendezetlen) folyamatban++; else lefoglalt++;
    });
    var maNap = String(most).slice(0, 10);
    return { berlet: b, osszes: b.alkalom, felhasznalt: felh, folyamatban: folyamatban, lefoglalt: lefoglalt,
             hatravan: b.alkalom - felh, szabad: b.alkalom - felh - folyamatban - lefoglalt,
             kovetkezoSorszam: Math.min(b.alkalom, felh + 1), lejart: maNap > b.lejarat };
  }
  /* Hányadik alkalom ez az óra a bérletben (csak a megtartott órák kapnak sorszámot). */
  function berletSorszam(S, f, most) {
    if (!f.berletId) return null;
    var n = 0, ki = null;
    berletOrai(S, f.berletId).forEach(function (x) { if (oraRendezes(S, x, most).megtartott) { n++; if (x.id === f.id) ki = n; } });
    return ki;
  }
  /* Melyik bérlet fedezi ezt az órát (érvényes a napra, az óratípusra, és van rá szabad alkalom). Javaslat: óratípus-hatókör. */
  function alkalmasBerlet(S, tanuloId, datum, tipus, most) {
    var lista = (S.berletek || []).filter(function (b) {
      return b.tanuloId === tanuloId && b.kezdet <= datum && datum <= b.lejarat && (!(b.oratipusok || []).length || b.oratipusok.indexOf(tipus) >= 0);
    }).sort(function (a, b) { return a.lejarat < b.lejarat ? -1 : 1; });
    for (var i = 0; i < lista.length; i++) { var a = berletAllas(S, lista[i].id, most); if (a.szabad > 0) return lista[i]; }
    return null;
  }
  function tanuloBerletei(S, tanuloId) { return (S.berletek || []).filter(function (b) { return b.tanuloId === tanuloId; }); }
  /* Az oktató leadott (megtartott) órái és a rá váró igazolások. */
  function oktatoOrai(S, oktatoId, most) {
    var leadott = [], igazolasra = [], rendezetlen = [];
    (S.foglalasok || []).forEach(function (f) {
      if (f.oktatoId !== oktatoId || f.allapot === 'lemondva') return;
      var r = oraRendezes(S, f, most);
      if (r.megtartott) leadott.push(f);
      else if (r.rendezetlen) { rendezetlen.push(f); if (!r.oktatoIgazolta || (r.fizetesKell && !r.megkapta && atvevoKulcs(S, f) === 'oktato:' + oktatoId)) igazolasra.push(f); }
    });
    var rend = function (a, b) { return oraKezdetPerc(b) - oraKezdetPerc(a); };
    return { leadott: leadott.sort(rend), igazolasra: igazolasra.sort(rend), rendezetlen: rendezetlen.sort(rend),
             leadottOra: leadott.reduce(function (s, f) { return s + idotartam(f); }, 0) / 60 };
  }

  /* ---------- iskolaló-terhelés: heti max nap, napi max óra, pihenőnap — CSAK a vezető állítja ---------- */
  function loHetiMunkanapjai(S, loId, datum, kiveveId) {
    var h = hetfo(datum), ki = [];
    for (var i = 0; i < 7; i++) { var d = napHozzaad(h, i); if (loNapiPerc(S, loId, d, kiveveId) > 0) ki.push(d); }
    return ki;
  }
  /* A heti nap-keret: 0 = a ló nem dolgozik (minden napon piros). Csak a hiányzó érték (régi adat) számít korlátlannak (7). */
  function hetiMaxNapja(lo) {
    var x = lo ? lo.hetiMaxNap : null, n = Number(x);
    return (x == null || x === '' || !isFinite(n)) ? 7 : Math.max(0, Math.min(7, Math.floor(n)));
  }
  function hetiNapKeretHiba(S, lo, datum, kiveveId) {
    var max = hetiMaxNapja(lo);
    if (max <= 0) return lo.nev + ' heti nap-kerete 0 nap: ezen a héten nem dolgozik.';
    var napok = loHetiMunkanapjai(S, lo.id, datum, kiveveId);
    if (napok.indexOf(datum) < 0 && napok.length >= max) return lo.nev + ' heti nap-keretét túllépné: ezen a héten már ' + napok.length + ' napon dolgozik, a maximum ' + max + ' nap.';
    return null;
  }
  function terhelesHibak(S, loId, datum, perc, kiveveId) {
    var lo = keres(S.lovak, loId), h = [];
    if (!lo) return h;
    if ((lo.pihenonapok || []).indexOf(datum) >= 0) h.push(lo.nev + ' ezen a napon pihenőnapos.');
    var max = (+lo.maxNapiOra || 0) * 60, eddig = loNapiPerc(S, loId, datum, kiveveId);
    if (max <= 0) h.push(lo.nev + ': nincs napi keret beállítva (0 óra), így nem mehet órára.');
    else if (eddig + perc > max) h.push(lo.nev + ' napi keretét túllépné: ' + (eddig / 60) + ' óra már foglalt, a maximum ' + (+lo.maxNapiOra || 0) + ' óra.');
    var hk = hetiNapKeretHiba(S, lo, datum, kiveveId);
    if (hk) h.push(hk);
    return h;
  }
  /* A ló aznapi terhelésének színe (automatikus, a vezető keretéből). Javasolt küszöbök:
     zöld < 50% · sárga 50–75% · narancs: már csak 1 óra fér · piros: betelt / pihenőnap / elfogyott a heti nap-keret
     (vagy a kért óra már nem fér bele). */
  function terhelesSzin(S, loId, datum, perc, kiveveId) {
    var lo = keres(S.lovak, loId);
    if (!lo) return null;
    perc = +perc || 60;
    var max = (+lo.maxNapiOra || 0) * 60, eddig = loNapiPerc(S, loId, datum, kiveveId);
    var napok = loHetiMunkanapjai(S, loId, datum, kiveveId), hetiMax = hetiMaxNapja(lo);
    var ki = { eddigPerc: eddig, maxPerc: max, hetiNap: napok.length + (napok.indexOf(datum) < 0 && eddig > 0 ? 1 : 0), hetiMax: hetiMax, ok: '' };
    function v(kod, ok) { ki.kod = kod; ki.ok = ok || TERHELES_SZOVEG[kod]; ki.szoveg = TERHELES_SZOVEG[kod]; return ki; }
    if ((lo.pihenonapok || []).indexOf(datum) >= 0) return v('piros', 'pihenőnap');
    if (hetiMax <= 0) return v('piros', 'heti 0 nap: a ló nem dolgozik');
    if (napok.indexOf(datum) < 0 && napok.length >= hetiMax) return v('piros', 'a heti nap-keret elfogyott (' + napok.length + ' / ' + hetiMax + ' nap)');
    if (max <= 0) return v('piros', 'nincs napi keret beállítva');
    if (eddig >= max) return v('piros', 'a napi keret betelt');
    if (eddig + perc > max) return v('piros', 'ez az óra már nem fér bele');
    if (max - eddig <= 60) return v('narancs');
    var a = eddig / max;
    return v(a < 0.5 ? 'zold' : a <= 0.75 ? 'sarga' : 'narancs');
  }
  /* Javaslat: piros lóra az oktató nem tehet órát; a vezető tudatosan felülírhatja; narancsnál figyelmeztetés. */
  function loValaszthato(S, f, kulcs, kiveveId) {
    var sz = terhelesSzin(S, f.loId, f.datum, idotartam(f), kiveveId);
    var vezeto = String(kulcs || '').split(':')[0] === 'vezeto';
    var hibak = foglalasEllenorzes(S, f, kiveveId, { beosztas: false, felulir: vezeto });
    return { szin: sz, hibak: hibak, mehet: !hibak.length, felulirasKell: vezeto && !!sz && sz.kod === 'piros',
             figyelmeztetes: sz && sz.kod === 'narancs' ? 'Figyelem: ' + (keres(S.lovak, f.loId) || {}).nev + ' ma már csak 1 órát mehet.' : '' };
  }
  function loTerhelesBeallit(S, loId, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A terhelési keretet csak a vezető állíthatja.' };
    var lo = keres(S.lovak, loId);
    if (!lo) return { ok: false, hiba: 'Ismeretlen ló.' };
    if (!egeszE(adat.hetiMaxNap, 0, 7)) return { ok: false, hiba: 'A heti napok száma 0 és 7 közötti egész szám.' };
    var o = Number(adat.maxNapiOra);
    if (!isFinite(o) || o < 0 || o > 8 || Math.round(o * 2) !== o * 2) return { ok: false, hiba: 'A napi óraszám 0 és 8 között, félórás lépésben.' };
    if (adat.lovasSzint && !LO_SZINTEK[adat.lovasSzint]) return { ok: false, hiba: 'A szint kezdő vagy haladó lehet.' };
    lo.hetiMaxNap = Number(adat.hetiMaxNap); lo.maxNapiOra = o;
    if (adat.lovasSzint) lo.lovasSzint = adat.lovasSzint;
    return { ok: true };
  }
  function pihenonapAllit(S, loId, datum, be, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Pihenőnapot csak a vezető tehet be.' };
    var lo = keres(S.lovak, loId);
    if (!lo || !datumE(datum)) return { ok: false, hiba: 'Ismeretlen ló vagy hibás dátum.' };
    lo.pihenonapok = lo.pihenonapok || [];
    var i = lo.pihenonapok.indexOf(datum);
    if (be && i < 0) lo.pihenonapok.push(datum);
    if (!be && i >= 0) lo.pihenonapok.splice(i, 1);
    return { ok: true, erintettOrak: aktivFoglalasok(S, datum).filter(function (f) { return f.loId === loId; }).length };
  }
  function hetiTerhelesAttekinto(S, datum) {
    var h = hetfo(datum);
    return (S.lovak || []).filter(function (l) { return l.iskolalo; }).map(function (l) {
      var napok = [], ossz = 0;
      for (var i = 0; i < 7; i++) {
        var d = napHozzaad(h, i), p = loNapiPerc(S, l.id, d);
        ossz += p;
        napok.push({ datum: d, perc: p, pihenonap: (l.pihenonapok || []).indexOf(d) >= 0, szin: terhelesSzin(S, l.id, d, 60) });
      }
      return { lo: l, napok: napok, hetiOra: ossz / 60, munkanap: napok.filter(function (x) { return x.perc > 0; }).length,
               hetiMaxNap: hetiMaxNapja(l), maxNapiOra: +l.maxNapiOra || 0 };
    });
  }

  /* ---------- pályák: hozzáad, szerkeszt, töröl, lezár (javaslat: ok + időtartam) — a vezető ---------- */
  function palyaLezarasa(S, palyaId, datum) {
    var p = keres(S.palyak, palyaId);
    return ((p && p.lezarasok) || []).filter(function (z) { return z.tol <= datum && datum <= z.ig; })[0] || null;
  }
  function palyaMent(S, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Pályát csak a vezető kezelhet.' };
    var nev = szovegOk(adat.nev, 40);
    if (!nev) return { ok: false, hiba: 'Add meg a pálya nevét.' };
    if (!egeszE(adat.kapacitas, 1, 50)) return { ok: false, hiba: 'A férőhely 1 és 50 közötti egész szám.' };
    var p = adat.id ? keres(S.palyak, adat.id) : null;
    if (adat.id && !p) return { ok: false, hiba: 'Nincs ilyen pálya.' };
    if (!p) { p = { id: kovetkezoId(S, 'p'), lezarasok: [] }; S.palyak.push(p); }
    p.nev = nev; p.kapacitas = Number(adat.kapacitas);
    return { ok: true, palya: p };
  }
  function palyaJovobeliHasznalat(S, palyaId, tolDatum, igDatum) {
    var ki = [];
    (S.foglalasok || []).forEach(function (f) { if (f.palyaId === palyaId && f.allapot !== 'lemondva' && f.datum >= tolDatum && (!igDatum || f.datum <= igDatum)) ki.push(f); });
    (S.palyaNaplo || []).forEach(function (e) { if (e.palyaId === palyaId && e.datum >= tolDatum && (!igDatum || e.datum <= igDatum)) ki.push(e); });
    return ki;
  }
  function palyaTorol(S, palyaId, kulcs, maNap) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Pályát csak a vezető szüntethet meg.' };
    var j = palyaJovobeliHasznalat(S, palyaId, maNap);
    if (j.length) return { ok: false, hiba: 'Erre a pályára még ' + j.length + ' jövőbeli óra vagy bejegyzés van: előbb tedd át őket, vagy zárd le a pályát.' };
    S.palyak = S.palyak.filter(function (p) { return p.id !== palyaId; });
    S.palyaKarbantartas = (S.palyaKarbantartas || []).filter(function (k) { return k.palyaId !== palyaId; });
    return { ok: true };
  }
  function palyaLezar(S, palyaId, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Pályát csak a vezető zárhat le.' };
    var p = keres(S.palyak, palyaId);
    if (!p) return { ok: false, hiba: 'Nincs ilyen pálya.' };
    var ok = szovegOk(adat.ok, 60);
    if (!ok) return { ok: false, hiba: 'Add meg a lezárás okát.' };
    if (!datumE(adat.tol) || !datumE(adat.ig)) return { ok: false, hiba: 'Add meg, mettől meddig van lezárva.' };
    if (adat.ig < adat.tol) return { ok: false, hiba: 'A lezárás vége nem lehet a kezdete előtt.' };
    var z = { id: kovetkezoId(S, 'z'), ok: ok, tol: adat.tol, ig: adat.ig };
    p.lezarasok = p.lezarasok || [];
    p.lezarasok.push(z);
    // javaslat: a már ott álló órák figyelmeztetést kapnak
    return { ok: true, lezaras: z, erintett: palyaJovobeliHasznalat(S, palyaId, adat.tol, adat.ig) };
  }
  function palyaFelold(S, palyaId, lezarasId, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Csak a vezető oldhatja fel.' };
    var p = keres(S.palyak, palyaId);
    if (!p) return { ok: false, hiba: 'Nincs ilyen pálya.' };
    p.lezarasok = (p.lezarasok || []).filter(function (z) { return z.id !== lezarasId; });
    return { ok: true };
  }
  function lezartPalyanAllo(S, maNap) {
    var ki = [];
    (S.palyak || []).forEach(function (p) {
      (p.lezarasok || []).forEach(function (z) {
        if (z.ig < maNap) return;
        palyaJovobeliHasznalat(S, p.id, z.tol > maNap ? z.tol : maNap, z.ig).forEach(function (x) { ki.push({ palya: p, lezaras: z, tetel: x }); });
      });
    });
    return ki;
  }

  /* ---------- istálló-térkép elemei: a tulaj hozzáad, töröl, átnevez ---------- */
  function boxOsszesDb(sor) {
    if (sor.tipus === 'dupla') return +sor.boxOsszes > 0 ? +sor.boxOsszes : (+sor.boxDb || 0) * 2;
    return +sor.boxDb || 0;
  }
  function balOldalDb(sor) { return sor.tipus === 'dupla' ? Math.ceil(boxOsszesDb(sor) / 2) : boxOsszesDb(sor); }
  function istalloElemHozzaad(S, fajta, adat) {
    var ist = S.istallo = S.istallo || { sorok: [], karamok: [], egyeb: [] };
    ist.egyeb = ist.egyeb || [];
    var nev = szovegOk(adat.nev, 40);
    if (!ISTALLO_ELEMEK[fajta]) return { ok: false, hiba: 'Ismeretlen elem.' };
    if (!nev) return { ok: false, hiba: 'Add meg a nevét.' };
    if (fajta === 'egysoros' || fajta === 'ketsoros') {
      var kod = szovegOk(adat.kod, 3).toUpperCase();
      if (!/^[A-Z0-9ÁÉÍÓÖŐÚÜŰ]{1,3}$/.test(kod)) return { ok: false, hiba: 'A sor jele 1-3 betű vagy szám.' };
      if (ist.sorok.some(function (s) { return s.kod === kod; })) return { ok: false, hiba: 'Ez a jel már foglalt: ' + kod };
      if (!egeszE(adat.boxDb, 1, 60)) return { ok: false, hiba: 'A boxok száma 1 és 60 közötti egész szám.' };
      var s = { id: kovetkezoId(S, 's'), kod: kod, nev: nev, tipus: fajta === 'ketsoros' ? 'dupla' : 'egyes' };
      if (s.tipus === 'dupla') { s.boxOsszes = Number(adat.boxDb); s.boxDb = Math.ceil(s.boxOsszes / 2); } else s.boxDb = Number(adat.boxDb);
      ist.sorok.push(s);
      return { ok: true, elem: s };
    }
    if (fajta === 'csoportos' || fajta === 'egyeni') {
      var kap = fajta === 'egyeni' ? 1 : Number(adat.kapacitas || 4);
      if (!egeszE(kap, 1, 50)) return { ok: false, hiba: 'A férőhely 1 és 50 közötti egész szám.' };
      var k = { id: kovetkezoId(S, 'k'), nev: nev, kapacitas: kap, tipus: fajta };
      ist.karamok.push(k);
      return { ok: true, elem: k };
    }
    var e = { id: kovetkezoId(S, 'e'), nev: nev };
    ist.egyeb.push(e);
    return { ok: true, elem: e };
  }
  function istalloElemAtnevez(S, id, nev) {
    nev = szovegOk(nev, 40);
    if (!nev) return { ok: false, hiba: 'Add meg az új nevet.' };
    var ist = S.istallo, x = keres(ist.sorok, id) || keres(ist.karamok, id) || keres(ist.egyeb || [], id);
    if (!x) return { ok: false, hiba: 'Nincs ilyen elem.' };
    x.nev = nev;
    return { ok: true };
  }
  function istalloElemTorol(S, id) {
    var ist = S.istallo;
    var n0 = ist.sorok.length + ist.karamok.length + (ist.egyeb || []).length;
    ist.sorok = ist.sorok.filter(function (s) { return s.id !== id; });
    ist.karamok = ist.karamok.filter(function (k) { return k.id !== id; });
    ist.egyeb = (ist.egyeb || []).filter(function (e) { return e.id !== id; });
    (S.lovak || []).forEach(function (l) { if (l.karamId === id) l.karamId = ''; });
    return { ok: ist.sorok.length + ist.karamok.length + ist.egyeb.length < n0 };
  }

  /* ---------- lovász napi lista: alaplista a tartásmód szerint, SABLON (nap / hét), egyszeri eltérés ---------- */
  var ALAPLISTA = {
    // javaslat a tartalomra; a sorrend-szabály döntés: előbb kiengedés a karámba, utána almolás
    // a reggeli etetés után, a kiengedés előtt: egészségügyi átnézés
    boxos: [['06:30', 'Reggeli etetés (boxban)'], ['06:45', 'Lovak átnézése (étvágy, ivás, trágya, sérülés, sántaság)'], ['07:00', 'Itatók ellenőrzése'], ['07:30', 'Lovak ki a karámba'], ['08:00', 'Kitrágyázás, almozás'],
            ['12:00', 'Déli etetés'], ['16:30', 'Lovak be a boxba'], ['18:00', 'Esti etetés'], ['19:30', 'Istálló zárás, körbenézés']],
    felrideg: [['06:30', 'Reggeli etetés'], ['06:45', 'Lovak átnézése (étvágy, ivás, trágya, sérülés, sántaság)'], ['07:00', 'Itatók ellenőrzése (télen jégtörés)'], ['07:30', 'Lovak ki a karámba'], ['08:00', 'Kitrágyázás, almozás'],
               ['10:00', 'Karám-ellenőrzés (kerítés, sár)'], ['12:00', 'Déli etetés a karámban'], ['17:00', 'Lovak be éjszakára'], ['18:00', 'Esti etetés'], ['19:30', 'Zárás, körbenézés']],
    rideg: [['07:00', 'Etetés a karámban'], ['07:15', 'Lovak átnézése (étvágy, ivás, trágya, sérülés, sántaság)'], ['07:30', 'Itatók ellenőrzése, télen jégtörés'], ['09:00', 'Karám-ellenőrzés (kerítés, sár)'],
            ['10:00', 'Menedék almozása'], ['13:00', 'Széna utántöltése'], ['17:30', 'Esti etetés a karámban'], ['19:00', 'Körbenézés, létszám']]
  };
  function alaplista(S, tartasmod) {
    return (ALAPLISTA[tartasmod] || ALAPLISTA.boxos).map(function (x) { return { id: kovetkezoId(S, 'r'), ido: x[0], cim: x[1], lovaszId: '' }; });
  }
  function lovaszListaInit(S, tartasmod) {
    S.lovaszLista = { tartasmod: TARTASMODOK[tartasmod] ? tartasmod : 'boxos', napSablon: [], hetSablon: {}, kivetelek: {}, atirt: false, elozoSablon: null };
    S.lovaszLista.napSablon = alaplista(S, S.lovaszLista.tartasmod);
    return S.lovaszLista;
  }
  /* Az adott nap listája: egyszeri eltérés > a hét napjára állított sablon > a napi sablon. A tömb sorrendje a teendők sorrendje. */
  function napiRutin(S, datum) {
    var ll = S.lovaszLista || lovaszListaInit(S, 'boxos'), wd = hetNapja(datum), forras = 'nap', lista = ll.napSablon;
    if (ll.kivetelek && ll.kivetelek[datum]) { lista = ll.kivetelek[datum]; forras = 'egyszeri'; }
    else if (ll.hetSablon && ll.hetSablon[wd]) { lista = ll.hetSablon[wd]; forras = 'het'; }
    var kesz = S.rutinKesz || {};
    return { forras: forras, sorok: lista.map(function (s) {
      var k = kesz[datum + '|' + s.id];
      return { id: s.id, ido: s.ido, cim: s.cim, lovaszId: s.lovaszId || '', kesz: k ? k.ido : null, keszNev: k ? k.nev : '',
               szabadsagon: !!(s.lovaszId && lovaszSzabadnapos(S, s.lovaszId, datum)) };
    }) };
  }
  function rutinCelLista(S, hatokor, datum) {
    var ll = S.lovaszLista || lovaszListaInit(S, 'boxos'), wd = hetNapja(datum);
    if (hatokor === 'egyszeri') {
      if (!datumE(datum)) return null;
      if (!ll.kivetelek[datum]) ll.kivetelek[datum] = masolat(ll.hetSablon[wd] || ll.napSablon);
      return ll.kivetelek[datum];
    }
    if (hatokor === 'het') {
      if (!ll.hetSablon[wd]) ll.hetSablon[wd] = masolat(ll.napSablon);
      return ll.hetSablon[wd];
    }
    return ll.napSablon;
  }
  /* Szerkesztés. hatokor: 'nap' (minden napra érvényes sablon) · 'het' (a hét ezen napjára, minden héten) · 'egyszeri' (csak erre a dátumra).
     muvelet: { tipus: 'mozgat', id, irany: -1|1 } · { tipus: 'sorrend', idk } (húzás) · { tipus: 'mod', id, ido, cim, lovaszId } ·
              { tipus: 'uj', ido, cim, lovaszId } · { tipus: 'torol', id } */
  function rutinSzerkeszt(S, hatokor, datum, m) {
    if (['nap', 'het', 'egyszeri'].indexOf(hatokor) < 0) return { ok: false, hiba: 'Ismeretlen hatókör.' };
    if (hatokor !== 'nap' && !datumE(datum)) return { ok: false, hiba: 'Hibás dátum.' };
    if ((m.tipus === 'mod' || m.tipus === 'uj')) {
      if (m.ido && !idoE(m.ido)) return { ok: false, hiba: 'Az időpont ÓÓ:PP alakú legyen (pl. 07:30).' };
      if (!String(m.cim || '').trim()) return { ok: false, hiba: 'Írd be, mi a feladat.' };
      if (m.lovaszId && !(S.szemelyzet || []).some(function (s) { return s.id === m.lovaszId && s.szerep === 'lovasz'; })) return { ok: false, hiba: 'Ismeretlen lovász.' };
    }
    var lista = rutinCelLista(S, hatokor, datum || hetfo('2026-01-05'));
    if (!lista) return { ok: false, hiba: 'Hibás dátum.' };
    var idx = -1;
    if (m.id) lista.forEach(function (s, i) { if (s.id === m.id) idx = i; });
    if (m.tipus === 'mozgat') {
      var j = idx + (m.irany < 0 ? -1 : 1);
      if (idx < 0 || j < 0 || j >= lista.length) return { ok: false, hiba: 'Nem mozgatható tovább.' };
      var x = lista[idx]; lista[idx] = lista[j]; lista[j] = x;
    } else if (m.tipus === 'sorrend') {
      var uj = [];
      (m.idk || []).forEach(function (id) { lista.forEach(function (s) { if (s.id === id && uj.indexOf(s) < 0) uj.push(s); }); });
      if (uj.length !== lista.length) return { ok: false, hiba: 'A sorrend hiányos.' };
      lista.length = 0; uj.forEach(function (s) { lista.push(s); });
    } else if (m.tipus === 'mod') {
      if (idx < 0) return { ok: false, hiba: 'Nincs ilyen sor.' };
      lista[idx].ido = m.ido || ''; lista[idx].cim = szovegOk(m.cim, 80); lista[idx].lovaszId = m.lovaszId || '';
    } else if (m.tipus === 'uj') {
      lista.push({ id: kovetkezoId(S, 'r'), ido: m.ido || '', cim: szovegOk(m.cim, 80), lovaszId: m.lovaszId || '' });
    } else if (m.tipus === 'torol') {
      if (idx < 0) return { ok: false, hiba: 'Nincs ilyen sor.' };
      lista.splice(idx, 1);
    } else return { ok: false, hiba: 'Ismeretlen művelet.' };
    if (hatokor !== 'egyszeri') S.lovaszLista.atirt = true;
    return { ok: true };
  }
  function rutinVisszaallit(S, hatokor, datum) {
    var ll = S.lovaszLista;
    if (hatokor === 'egyszeri') delete ll.kivetelek[datum];
    else if (hatokor === 'het') delete ll.hetSablon[hetNapja(datum)];
    return { ok: true };
  }
  /* Tartásmód-váltás: az alaplista újragenerálódik, DE ha a sablont átírták, előbb rákérdez (döntés).
     dontes: undefined = kérdezzen · 'megtart' = marad az átírt sablon · 'uj' = új alaplista (a régi elmentve, visszahozható). */
  function tartasmodValt(S, uj, dontes) {
    if (!TARTASMODOK[uj]) return { ok: false, hiba: 'Ismeretlen tartásmód.' };
    var ll = S.lovaszLista || lovaszListaInit(S, uj);
    if (ll.atirt && !dontes) return { ok: false, kerdes: true, szoveg: 'A lovász-listát már átírtátok. Megtartjátok az átírt sablont, vagy új alaplista készüljön a(z) ' + TARTASMODOK[uj].toLowerCase() + ' tartáshoz? (Az átírt sablon nem vész el: visszahozható.)' };
    if (ll.atirt && dontes === 'megtart') { ll.tartasmod = uj; return { ok: true, megtartva: true }; }
    ll.elozoSablon = { tartasmod: ll.tartasmod, napSablon: ll.napSablon, hetSablon: ll.hetSablon, atirt: ll.atirt };
    ll.tartasmod = uj; ll.napSablon = alaplista(S, uj); ll.hetSablon = {}; ll.atirt = false;
    return { ok: true, ujralista: true };
  }
  function elozoSablonVissza(S) {
    var ll = S.lovaszLista;
    if (!ll || !ll.elozoSablon) return { ok: false, hiba: 'Nincs elmentett korábbi sablon.' };
    var most = { tartasmod: ll.tartasmod, napSablon: ll.napSablon, hetSablon: ll.hetSablon, atirt: ll.atirt };
    ll.napSablon = ll.elozoSablon.napSablon; ll.hetSablon = ll.elozoSablon.hetSablon; ll.atirt = ll.elozoSablon.atirt;
    ll.elozoSablon = most;
    return { ok: true };
  }
  function rutinPipal(S, datum, sorId, kesz, ido, nev) {
    S.rutinKesz = S.rutinKesz || {};
    if (kesz) S.rutinKesz[datum + '|' + sorId] = { ido: ido, nev: nev || '' }; else delete S.rutinKesz[datum + '|' + sorId];
    return true;
  }

  /* ---------- lovász szabadsága: kérelem VAGY előre beírt szabadnap; a vezető fogadja el ---------- */
  function lovaszSzabadnapos(S, lovaszId, datum) {
    return (S.szabadsagok || []).some(function (x) { return x.lovaszId === lovaszId && x.datum === datum && x.allapot === 'elfogadva'; });
  }
  function szabadsagKer(S, adat) {
    var lsz = keres(S.szemelyzet, adat.lovaszId);
    if (!lsz || lsz.szerep !== 'lovasz') return { ok: false, hiba: 'Ismeretlen lovász.' };
    if (!datumE(adat.datum)) return { ok: false, hiba: 'Hibás dátum.' };
    if (adat.tipus !== 'kerelem' && adat.tipus !== 'elore') return { ok: false, hiba: 'Kérelem vagy előre beírt szabadnap lehet.' };
    S.szabadsagok = S.szabadsagok || [];
    if (S.szabadsagok.some(function (x) { return x.lovaszId === adat.lovaszId && x.datum === adat.datum && x.allapot !== 'elutasitva'; })) return { ok: false, hiba: 'Erre a napra már van kérésed.' };
    var sz = { id: kovetkezoId(S, 'sz'), lovaszId: adat.lovaszId, datum: adat.datum, tipus: adat.tipus, megjegyzes: szovegOk(adat.megjegyzes, 120), allapot: 'fuggo' };
    S.szabadsagok.push(sz);
    return { ok: true, szabadsag: sz };
  }
  function szabadsagDont(S, id, dontes, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Szabadságot csak a vezető fogadhat el.' };
    var sz = keres(S.szabadsagok, id);
    if (!sz) return { ok: false, hiba: 'Nincs ilyen kérés.' };
    if (dontes !== 'elfogadva' && dontes !== 'elutasitva') return { ok: false, hiba: 'Ismeretlen döntés.' };
    sz.allapot = dontes;
    return { ok: true };
  }

  /* ---------- tanítványi meghívó (a vezető VAGY az oktató küldi), kiskorúnál szülő + gyerek ---------- */
  function tanitvanyMeghivoJog(kuldo, szerep) {
    var k = String(kuldo || '').split(':')[0];
    if (k === 'vezeto' || k === 'admin' || !kuldo) return true;
    if (k === 'oktato') return ['tanulo', 'szulo', 'gyerek'].indexOf(szerep) >= 0;
    return false;
  }

  /* ---------- nyilvános réteg: kereső, térkép, ismertető (javaslat: a mezőket a vezető tölti ki) ---------- */
  function ismertetoMent(S, adat) {
    var h = [];
    var ism = {
      varos: szovegOk(adat.varos, 40), cim: szovegOk(adat.cim, 80), telefon: szovegOk(adat.telefon, 30), email: szovegOk(adat.email, 60),
      nyitvatartas: szovegOk(adat.nyitvatartas, 80), leiras: szovegOk(adat.leiras, 400), nyilvanos: adat.nyilvanos !== false,
      oktatas: (adat.oktatas || []).filter(function (x) { return OKTATAS_FAJTAK[x]; }),
      szintek: (adat.szintek || []).filter(function (x) { return ISKOLA_SZINTEK[x]; }),
      lat: Number(adat.lat), lng: Number(adat.lng), berTartas: []
    };
    if (!ism.varos) h.push('Add meg a települést.');
    if (ism.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ism.email)) h.push('Az e-mail cím formája hibás.');
    if (!(ism.lat >= 45.7 && ism.lat <= 48.6) || !(ism.lng >= 16.1 && ism.lng <= 22.9)) h.push('A térkép-pont Magyarország területén legyen (szélesség 45,7–48,6, hosszúság 16,1–22,9).');
    (adat.berTartas || []).forEach(function (b) {
      var nev = szovegOk(b.nev, 60);
      if (!nev && (b.ar === '' || b.ar == null)) return;
      if (!nev) { h.push('A bértartási csomagnak adj nevet.'); return; }
      if (!egeszE(b.ar, 0, 10000000)) { h.push(nev + ': az ár 0 és 10 000 000 Ft közötti egész szám.'); return; }
      ism.berTartas.push({ nev: nev, ar: Number(b.ar) });
    });
    if (h.length) return { ok: false, hibak: h };
    S.ismerteto = ism;
    return { ok: true };
  }
  function nyilvanosLovardak(T, szuro) {
    szuro = szuro || {};
    var q = String(szuro.szoveg || '').trim().toLowerCase();
    return (T.lovardak || []).map(function (lv) {
      var S = lv.adat, ism = S.ismerteto || {};
      return { id: lv.id, nev: lv.nev, varos: ism.varos || '', cim: ism.cim || '', telefon: ism.telefon || '', email: ism.email || '',
               nyitvatartas: ism.nyitvatartas || '', leiras: ism.leiras || '', lat: ism.lat, lng: ism.lng, nyilvanos: ism.nyilvanos !== false,
               tartasmod: (S.lovaszLista || {}).tartasmod || '', berTartas: ism.berTartas || [], oktatas: ism.oktatas || [], szintek: ism.szintek || [],
               oktatok: (S.szemelyzet || []).filter(function (s) { return s.szerep === 'oktato'; }).map(function (s) { return s.nev; }) };
    }).filter(function (x) {
      if (!x.nyilvanos) return false;
      if (q && (x.nev + ' ' + x.varos).toLowerCase().indexOf(q) < 0) return false;
      if (szuro.oktatas && x.oktatas.indexOf(szuro.oktatas) < 0) return false;
      if (szuro.szint && x.szintek.indexOf(szuro.szint) < 0) return false;
      return true;
    });
  }

  /* ---------- v4 alapértékek és minta-adat (egy lovardára) ---------- */
  function v4Kiegeszit(S, t) {
    t = t || S.letrehozva || ma();
    S.beallitasok = S.beallitasok || { fizetesKinel: 'oktato' };
    S.berletTipusok = S.berletTipusok || [];
    S.berletek = S.berletek || [];
    S.szabadsagok = S.szabadsagok || [];
    S.rutinKesz = S.rutinKesz || {};
    if (!S.lovaszLista) lovaszListaInit(S, 'boxos');
    (S.palyak || []).forEach(function (p) { p.lezarasok = p.lezarasok || []; });
    S.istallo = S.istallo || { sorok: [], karamok: [] };
    S.istallo.egyeb = S.istallo.egyeb || [];
    (S.istallo.karamok || []).forEach(function (k) { if (!k.tipus) k.tipus = +k.kapacitas === 1 ? 'egyeni' : 'csoportos'; });
    (S.lovak || []).forEach(function (l) {
      if (l.hetiMaxNap == null) l.hetiMaxNap = 5;
      if (!l.lovasSzint) l.lovasSzint = 'kezdo';
    });
    (S.tanulok || []).forEach(function (x) { if (x.kiskoru == null) x.kiskoru = false; });
    (S.foglalasok || []).forEach(function (f) {
      if (!f.fizetesMod) f.fizetesMod = f.berletId ? 'berlet' : 'alkalmi';
      f.igazolas = f.igazolas || {}; f.fizetesIgazolas = f.fizetesIgazolas || {};
    });
    S.ismerteto = S.ismerteto || { varos: '', cim: '', telefon: '', email: '', nyitvatartas: '', leiras: '', nyilvanos: true,
                                   oktatas: ['egyeni', 'csoportos', 'futoszaras'], szintek: ['kezdo', 'halado'], lat: 47.5, lng: 19.04, berTartas: [] };
    return S;
  }
  function v4Minta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    v4Kiegeszit(S, t);
    S.istallo.egyeb = [{ id: 'e1', nev: 'Nyerges szoba' }, { id: 'e2', nev: 'Szénatároló' }];
    S.istallo.karamok.forEach(function (k) { k.tipus = k.id === 'k3' ? 'egyeni' : 'csoportos'; });
    S.lovak.forEach(function (l, i) { l.lovasSzint = ['l1', 'l3', 'l5', 'l7'].indexOf(l.id) >= 0 ? 'kezdo' : 'halado'; l.hetiMaxNap = l.id === 'l6' ? 3 : 5; void i; });
    S.berletTipusok = [
      { id: 'bt1', nev: 'Felnőtt bérlet', alkalom: 10, ervenyesNap: 60, oratipusok: ['egyeni', 'csoportos'] },
      { id: 'bt2', nev: 'Gyerek bérlet', alkalom: 8, ervenyesNap: 45, oratipusok: ['futoszaras', 'egyeni', 'csoportos'] }
    ];
    var t3 = keres(S.tanulok, 't3'), t7 = keres(S.tanulok, 't7');
    if (t3) { t3.kiskoru = true; t3.szuloNev = 'Tamás Gábor'; t3.szuloTel = '+36 30 000 1501'; }
    if (t7) { t7.kiskoru = true; t7.szuloNev = 'Lengyel Ildikó'; t7.szuloTel = '+36 30 000 1502'; }
    S.berletek = [];
    var b1 = berletKiad(S, 't1', 'bt1', d(-20)).berlet, b3 = berletKiad(S, 't3', 'bt2', d(-12)).berlet;
    void b1; void b3;
    // Lezajlott órák az elmúlt napokból: két megtartott, egy csak az oktató igazolta (=> a tanítvány következő órája függő),
    // egy alkalmi, amit a tanítvány „fizetve”-re tett, de az átvevő még nem igazolta (=> függő), és egy kiskorú, a szülő igazolta.
    var mult = [
      ['t1', -9, '16:00', 's1', 'egyeni', 'l2', 'mind'], ['t1', -6, '16:00', 's1', 'egyeni', 'l4', 'mind'],
      ['t1', -2, '15:00', 's1', 'egyeni', 'l1', 'oktato'], ['t2', -3, '17:00', 's2', 'futoszaras', 'l5', 'fizetve'],
      ['t3', -4, '16:00', 's1', 'futoszaras', 'l7', 'mind']
    ];
    mult.forEach(function (x) {
      var tan = keres(S.tanulok, x[0]);
      var f = { id: 'f' + (S.kovId++), datum: d(x[1]), kezdes: x[2], oktatoId: x[3], tipus: x[4], loId: x[5], palyaId: ORATIPUSOK[x[4]].alapPalya,
                tanuloId: tan.id, nev: tan.nev, telefon: tan.telefon, szint: tan.szint, megjegyzes: '', allapot: 'aktiv', letrehozva: d(x[1] - 3), mintaLezajlott: true };
      if (foglalasEllenorzes(S, f, null, { beosztas: false }).length) { S.mintaKihagyott = (S.mintaKihagyott || 0) + 1; return; }
      var b = alkalmasBerlet(S, tan.id, f.datum, f.tipus, d(0) + 'T00:00');
      f.fizetesMod = b ? 'berlet' : 'alkalmi'; f.berletId = b ? b.id : null;
      var ig = d(x[1]) + 'T' + orara(percbe(x[2]) + idotartam(f) + 30);
      f.igazolas = x[6] === 'oktato' ? { oktato: ig } : { oktato: ig, tanulo: ig };
      f.fizetesIgazolas = x[6] === 'mind' && f.fizetesMod === 'alkalmi' ? { fizetve: ig, megkapta: ig } : x[6] === 'fizetve' ? { fizetve: ig } : {};
      S.foglalasok.push(f);
    });
    // A minta hét órái: bérletesnél a bérletből, a többinél alkalmi; a mai nap előtti órák már rendezettek.
    S.foglalasok.forEach(function (f) {
      if (f.fizetesMod) return;
      var b = alkalmasBerlet(S, f.tanuloId, f.datum, f.tipus, d(0) + 'T00:00');
      f.fizetesMod = b ? 'berlet' : 'alkalmi'; f.berletId = b ? b.id : null;
      f.igazolas = {}; f.fizetesIgazolas = {};
      if (f.datum < t) {
        var ig2 = f.datum + 'T' + orara(Math.min(1439, percbe(f.kezdes) + idotartam(f) + 30));
        f.igazolas = { oktato: ig2, tanulo: ig2 };
        if (f.fizetesMod === 'alkalmi') f.fizetesIgazolas = { fizetve: ig2, megkapta: ig2 };
      }
    });
    S.szabadsagok = [{ id: 'sz1', lovaszId: 's3', datum: d(5), tipus: 'kerelem', megjegyzes: 'Családi program', allapot: 'fuggo' }];
    S.ismerteto = { varos: 'Gödöllő (kitalált)', cim: 'Minta utca 1. (kitalált)', telefon: '+36 30 000 0300', email: 'info@napfeny.example',
                    nyitvatartas: 'H–V 7:00–21:00', leiras: 'Családias lovarda fedett pályával, iskolalovakkal kezdőknek és haladóknak.',
                    nyilvanos: true, oktatas: ['egyeni', 'csoportos', 'futoszaras'], szintek: ['kezdo', 'halado'], lat: 47.6, lng: 19.35,
                    berTartas: [{ nev: 'Boxos bértartás (széna, abrak, almozás)', ar: 140000 }, { nev: 'Karámos bértartás', ar: 85000 }] };
    return S;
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
    v4Minta(allapot, t);
    return allapot;
  }

  return {
    TARTASMODOK: TARTASMODOK, FIZETES_KINEL: FIZETES_KINEL, LO_SZINTEK: LO_SZINTEK, OKTATAS_FAJTAK: OKTATAS_FAJTAK, ISKOLA_SZINTEK: ISKOLA_SZINTEK,
    ISTALLO_ELEMEK: ISTALLO_ELEMEK, PALYA_LEZARAS_OKOK: PALYA_LEZARAS_OKOK, TERHELES_SZOVEG: TERHELES_SZOVEG, ALAPLISTA: ALAPLISTA,
    ERTESITES_ELSO_PERC: ERTESITES_ELSO_PERC, ERTESITES_ISMETLES_PERC: ERTESITES_ISMETLES_PERC,
    datumE: datumE, idoE: idoE, egeszE: egeszE, mostPerc: mostPerc, percIdopont: percIdopont, oraVegePerc: oraVegePerc,
    tanuloKiskoru: tanuloKiskoru, fizetoKulcs: fizetoKulcs, atvevoKulcs: atvevoKulcs, oraRendezes: oraRendezes, oraIgazol: oraIgazol,
    lemondhatoE: lemondhatoE, foglalasLemond: foglalasLemond, hetiMaxNapja: hetiMaxNapja,
    oraFizetve: oraFizetve, oraMegkaptam: oraMegkaptam, tanuloRendezetlenOrai: tanuloRendezetlenOrai, foglalasFuggo: foglalasFuggo,
    kovetkezoOra: kovetkezoOra, ertesitesek: ertesitesek, ertesitesekNekem: ertesitesekNekem,
    berletTipusEllenorzes: berletTipusEllenorzes, berletTipusMent: berletTipusMent, berletTipusTorol: berletTipusTorol, berletKiad: berletKiad,
    berletAllas: berletAllas, berletSorszam: berletSorszam, alkalmasBerlet: alkalmasBerlet, tanuloBerletei: tanuloBerletei, oktatoOrai: oktatoOrai,
    loHetiMunkanapjai: loHetiMunkanapjai, terhelesHibak: terhelesHibak, terhelesSzin: terhelesSzin, loValaszthato: loValaszthato,
    loTerhelesBeallit: loTerhelesBeallit, pihenonapAllit: pihenonapAllit, hetiTerhelesAttekinto: hetiTerhelesAttekinto,
    palyaLezarasa: palyaLezarasa, palyaMent: palyaMent, palyaTorol: palyaTorol, palyaLezar: palyaLezar, palyaFelold: palyaFelold,
    lezartPalyanAllo: lezartPalyanAllo, boxOsszesDb: boxOsszesDb, balOldalDb: balOldalDb, istalloElemHozzaad: istalloElemHozzaad,
    istalloElemAtnevez: istalloElemAtnevez, istalloElemTorol: istalloElemTorol, alaplista: alaplista, lovaszListaInit: lovaszListaInit,
    napiRutin: napiRutin, rutinSzerkeszt: rutinSzerkeszt, rutinVisszaallit: rutinVisszaallit, tartasmodValt: tartasmodValt,
    elozoSablonVissza: elozoSablonVissza, rutinPipal: rutinPipal, lovaszSzabadnapos: lovaszSzabadnapos, szabadsagKer: szabadsagKer,
    szabadsagDont: szabadsagDont, tanitvanyMeghivoJog: tanitvanyMeghivoJog, ismertetoMent: ismertetoMent, nyilvanosLovardak: nyilvanosLovardak,
    v4Kiegeszit: v4Kiegeszit,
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
