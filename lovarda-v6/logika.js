/* Lovarda app minta – tiszta logika (DOM nélkül), böngészőben és node-ban is fut.
   Böngészőben: window.Lovarda ; node-ban: require('./logika.js') */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lovarda = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FIGYELMEZTETES_NAP = 30;
  /* v6 / A4: az adat-verzió és a kiadás-bélyeg MINDEN kiadásnál emelkedik (a KIADAS biztosan): a tárolt mintaadat csak egyező
     verzió ÉS bélyeg mellett marad, különben a demó szó nélkül újratölti a mintát. Az index.html a szkripteket ?v=<KIADAS>-szal hívja. */
  var ADAT_VERZIO = 11;
  var KIADAS = '2026-12-16-3b2';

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
  /* Két fokozat. A sürgős hangjelzést ad, és a tulajdonos (vezető) is értesítést kap. */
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
    kovacs: 'Kovácsnak segíteni (ló fogása)', boronalas: 'Boronálás', locsolas: 'Locsolás', egyeb: 'Egyéb',
    // v6 / B1-B2: egyedi feladatok az ápolónak és a munkalovasnak
    sebkezeles: 'Sebkezelés', elokeszites: 'Ló előkészítése (ápolás, nyergelés)', lomozgatas: 'Lómozgatás (futószár, bemozgatás)'
  };
  var KARBANTARTAS_TIPUSOK = { boronalas: 'Boronálás', locsolas: 'Locsolás' };
  var KARAM_SAVOK = { delelott: { nev: 'délelőtt', ido: '09:00' }, delutan: { nev: 'délután', ido: '14:00' }, mindegy: { nev: 'mindegy', ido: '10:00' } };
  /* Telítettség-szintek (zöld, sárga, narancs, piros). */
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
    // 3. ütem / C: az esedékes kezelési kontroll ugyanabba a „lejárt / 30 napon belül” számlálóba kerül (kategória: Kontroll)
    (allapot.kezelesNaplo || []).forEach(function (k) {
      if (!k || !k.kontroll || k.kontrollMegvolt || (allapot.lovak && !keres(allapot.lovak, k.loId))) return;
      var e = esedekesseg(k.kontroll, maNap);
      if (e.szint === 'lejart' || e.szint === 'hamarosan') {
        ki.push({ forras: 'kezelesNaplo', kategoria: 'Kontroll', rekord: k, loId: k.loId, tipus: 'Kontroll', kovetkezo: k.kontroll, esedekesseg: e });
      }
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
    var mozg = (allapot.lomozgatas || []).filter(function (m) { return m.datum === datum && m.loId === loId && m.id !== kiveveId; })
      .reduce(function (s, m) { return s + (+m.perc || 0); }, 0);
    return orak + naplo + mozg;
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
    var lz = palyaLezarasa(allapot, palyaId, datum, kezdes, perc);
    if (lz && lz.tolIdo) return p.nev + ' le van zárva ' + lz.tolIdo + '–' + lz.igIdo + ' között (' + lz.ok + '): erre az időre nem foglalható.';
    if (lz) return p.nev + ' le van zárva (' + lz.ok + ', ' + lz.tol + ' – ' + lz.ig + '): erre a napra nem foglalható.';
    var ah = ablakHiba(allapot, kezdes, perc);
    if (ah) return p.nev + ': ' + ah;
    var zar = palyaZarva(allapot, palyaId, datum, kezdes, perc);
    if (zar) return p.nev + ' ekkor ' + KARBANTARTAS_TIPUSOK[zar.tipus].toLowerCase() + ' miatt le van zárva (' + zar.kezdes + '–' + orara(percbe(zar.kezdes) + (+zar.perc || 30)) + ').';
    var bent =egyidejuLovasok(palyaHasznalatok(allapot, palyaId, datum, kiveveId), kezdes, perc);
    if (bent + ujLovas > p.kapacitas) {
      return p.nev + ' ebben a sávban tele: már ' + bent + ' lovas lesz bent, a maximum ' + p.kapacitas + '.';
    }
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
    if (oktato.tiltva || oktato.torolve) hibak.push(oktato.nev + ' nem tarthat órát ebben a lovardában (tiltva vagy törölve).');
    // v6 / B4: az elfogadott szabadság blokkolja az óra-foglalást az illetőre
    if (szabadsagonVan(allapot, oktato.id, f.datum)) hibak.push(oktato.nev + ' ezen a napon szabadságon van.');
    var tanT = f.tanuloId ? keres(allapot.tanulok, f.tanuloId) : null;
    if (tanT && (tanT.tiltva || tanT.torolve)) hibak.push(tanT.nev + ' ki van tiltva ebből a lovardából: nem foglalhat.');
    if (f.tipus === 'terep') { var ta = ablakHiba(allapot, f.kezdes, tipus.perc); if (ta) hibak.push(ta); }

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
    // Terhelés (pihenőnap, napi óra-keret, heti nap-keret) és v6 / A2: állatorvosi tiltás, nyitott sántaság- / sérülés-jelzés.
    // Felülbírálni okkal, naplózva lehet (az oktató a saját óráján és a vezető; a tanuló nem): opciok.felulir.
    if (!opciok.felulir) hibak = hibak.concat(terhelesHibak(allapot, f.loId, f.datum, tipus.perc, kiveveId), loEgeszsegHibak(allapot, f.loId, f.datum));
    if (f.kezdes && vege > '23:59') hibak.push('Az óra éjfélen túl érne véget.');
    return hibak;
  }

  /* 3. ütem / G: kezdő lovas (Kezdő vagy Haladó kezdő) haladó lóra: FIGYELMEZTETÉS, nem tiltás; a foglalasEllenorzes (hibák) érintetlen.
     A szint a tanítványé (új, még fel nem vett tanítványnál az f.szint). Csoportos óránál minden résztvevő külön foglalás, külön hívás. */
  function kezdoHaladoLora(allapot, f) {
    var lo = f && keres(allapot.lovak, f.loId);
    if (!lo || lo.lovasSzint !== 'halado') return false;
    var tan = f.tanuloId ? keres(allapot.tanulok, f.tanuloId) : null;
    return SZINTEK.slice(0, 2).indexOf(tan ? tan.szint : f.szint) >= 0;
  }
  function foglalasFigyelmeztetesek(allapot, f) {
    return kezdoHaladoLora(allapot, f) ? ['Kezdő lovas haladó lóra (' + keres(allapot.lovak, f.loId).nev + '): biztos?'] : [];
  }

  /* Az első ló, amellyel a foglalás hibátlan (a legkevésbé terhelt előre; az etetés utáni
     pihenőbe eső ló a sor végére kerül; kezdő lovasnak a haladó ló hátrébb sorolódik, de nem esik ki). */
  function javasoltLo(allapot, f, kiveveId, opciok) {
    var perc = (ORATIPUSOK[f.tipus] || { perc: 60 }).perc;
    var jelolt = (allapot.lovak || []).filter(function (l) { return l.iskolalo; })
      .map(function (l) { return { lo: l, perc: loNapiPerc(allapot, l.id, f.datum, kiveveId), szint: kezdoHaladoLora(allapot, Object.assign({}, f, { loId: l.id })) ? 1 : 0,
                                   etet: f.kezdes && etetesUtkozes(allapot, l.id, f.datum, f.kezdes, perc) ? 1 : 0 }; })
      .sort(function (a, b) { return a.szint - b.szint || a.etet - b.etet || a.perc - b.perc || (a.lo.nev < b.lo.nev ? -1 : 1); });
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
    if (e.szerep === 'berto' && (allapot.tiltottBertok || []).indexOf(e.nev) >= 0) hibak.push(e.nev + ' ki van tiltva ebből a lovardából: nem foglalhat.');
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
        if (eddig + perc > loNapiMaxOra(lo, e.datum) * 60) hibak.push(lo.nev + ' napi keretét túllépné (max. ' + loNapiMaxOra(lo, e.datum) + ' óra).');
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
      if (lo.iskolalo && p > loNapiMaxOra(lo, d) * 60) tulNap++;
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
      .map(function (s) { return { fajta: s.fajta, mennyiseg: +s[etkezes], egyseg: s.egyseg, kategoria: s.kategoria || '', kiegFajta: s.kiegFajta || '' }; });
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

  /* =================== 3. kör =================== */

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
    var lz = palyaLezarasa(allapot, palyaId, datum, kezdes, perc);
    if (lz && lz.tolIdo) return { tipus: 'lezaras', kezdes: lz.tolIdo, perc: percbe(lz.igIdo) - percbe(lz.tolIdo), ok: lz.ok, lezaras: lz };
    if (lz) return { tipus: 'lezaras', kezdes: NYITVA.tol, perc: percbe(NYITVA.ig) - percbe(NYITVA.tol), ok: lz.ok, lezaras: lz };
    if (kezdes && ablakHiba(allapot, kezdes, +perc || 60)) { var ab = foglalasiAblak(allapot); return { tipus: 'ablak', kezdes: kezdes, perc: +perc || 60, ok: 'foglalási időn kívül (' + ab.tol + '–' + ab.ig + ')' }; }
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
  /* kinek (v5, nem kötelező): 'apolo:<id>' => csak a neki kiosztott feladatok; 'lovasz:<id>' => a más (ápoló) személyre
     kiosztottak nélkül. Üresen: minden (vezető). */
  function napiFeladatok(allapot, datum, kinek) {
    var ki = [], idok = etetesIdok(allapot), etn = (allapot.etetesNaplo || {})[datum] || {};
    var kSz = String(kinek || '').split(':')[0];
    if (kSz === 'apolo' || kSz === 'munkalovas') {
      (allapot.feladatok || []).forEach(function (f) {
        if (f.datum !== datum || (f.felelos || '') !== kinek) return;
        ki.push({ kulcs: 'feladat:' + f.id, tipus: f.tipus, ido: f.ido || '', cim: (FELADAT_TIPUSOK[f.tipus] || f.tipus) + ((f.loIdk || []).length ? ': ' + f.loIdk.length + ' ló' : ''),
                  reszlet: f.megjegyzes || '', loIdk: f.loIdk || [], kesz: f.kesz || null, felelos: f.felelos });
      });
      return ki.sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : 1; });
    }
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
      if (kSz === 'lovasz' && f.felelos && f.felelos.indexOf('lovasz:') !== 0) return;
      ki.push({ kulcs: 'feladat:' + f.id, tipus: f.tipus, ido: f.ido || '', cim: (FELADAT_TIPUSOK[f.tipus] || f.tipus) +
                ((f.loIdk || []).length ? ': ' + f.loIdk.length + ' ló' : ''), reszlet: f.megjegyzes || '', loIdk: f.loIdk || [], kesz: f.kesz || null, felelos: f.felelos || '' });
    });
    // v5 / 1.3: a bértartó beállította kiegészítők (táp, vitamin, ízületvédő, gyógyszer) etetésenként, pipálhatóan
    ETKEZESEK.forEach(function (e) {
      (allapot.lovak || []).forEach(function (l) {
        var kieg = etetesiAdag(allapot, l.id, e.kulcs).filter(function (a) { return a.kategoria === 'kiegeszito'; });
        if (!kieg.length) return;
        var k = 'kieg:' + l.id + ':' + e.kulcs;
        ki.push({ kulcs: k, tipus: 'kiegeszito', ido: idok[e.kulcs], cim: 'Kiegészítő (' + e.nev.toLowerCase() + '): ' + l.nev,
                  reszlet: kieg.map(function (a) { return (KIEG_FAJTAK[a.kiegFajta] || 'Kiegészítő') + ': ' + a.fajta + ' ' + a.mennyiseg + ' ' + a.egyseg; }).join(', ') + ' (gazda beállítása)',
                  loIdk: [l.id], kesz: fk[datum + '|' + k] || null });
      });
    });
    // v5 / 1.3: a bértartók kérései (egyszeri vagy rendszeres), pipálhatóan
    napiBertoKeresek(allapot, datum).forEach(function (r) {
      var l = keres(allapot.lovak, r.loId) || { nev: '?' };
      ki.push({ kulcs: 'keres:' + r.id, tipus: 'keres', ido: r.ido || '', cim: 'Kérés: ' + l.nev + ' – ' + r.szoveg,
                reszlet: (r.rendszeres ? 'rendszeres kérés' : 'egyszeri kérés') + ' · ' + r.gazda, loIdk: [r.loId], kesz: (fk[datum + '|keres:' + r.id] || {}).ido || null });
    });
    ki.sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : (a.ido || '99') > (b.ido || '99') ? 1 : 0; });
    return ki;
  }
  /* Pipálás egységesen: igaz = kész (ido), hamis = visszavonva. */
  /* ki: a pipáló azonosítója ('vezeto' · 'lovasz:<id>' · 'apolo:<id>'); ha meg van adva, a jogot is ellenőrzi:
     a vezető és a lovász bármit pipálhat, az ápoló csak a neki kiosztott feladatot, kitiltott személyzet semmit. */
  function feladatPipal(allapot, datum, kulcs, kesz, ido, kiNev, ki) {
    var p = String(kulcs).split(':'), tipus = p[0], id = p.slice(1).join(':');
    if (ki != null) {
      var kSz = kulcsSzerep(ki), fJ = keres(allapot.feladatok, id);
      var jog = kSz === 'vezeto' || szerepJoga(kSz, 'istallo-feladat') ||
        (tipus === 'feladat' && szerepJoga(kSz, 'kiosztott-feladat') && !!fJ && fJ.felelos === ki);
      if (!jog || !szemelyzetAktiv(allapot, ki)) return false;
    }
    if (tipus === 'alom') {
      // a nap végi összegző box-sora: 'alom:<tragya|csere>:<box,box,...>'
      var q = id.split(':'), at = q[0], boxok = String(q[1] || '').split(',').filter(Boolean);
      if (!ALOM_TIPUSOK[at] || !boxok.length || !datumE(datum)) return false;
      if (kesz) boxok.forEach(function (b) { if (osszesBox(allapot).indexOf(b) >= 0) alomBejegyez(allapot, b, at, datum, ido, kiNev); });
      else allapot.alomNaplo = (allapot.alomNaplo || []).filter(function (a) { return !(a.tipus === at && a.datum === datum && boxok.indexOf(a.box) >= 0); });
      return true;
    }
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
    if (tipus === 'karamozas' || tipus === 'kieg') {
      allapot.feladatKesz = allapot.feladatKesz || {};
      if (kesz) allapot.feladatKesz[datum + '|' + kulcs] = ido; else delete allapot.feladatKesz[datum + '|' + kulcs];
      return true;
    }
    if (tipus === 'keres') {
      if (!keres(allapot.bertoKeresek, id)) return false;
      allapot.feladatKesz = allapot.feladatKesz || {};
      if (kesz) allapot.feladatKesz[datum + '|' + kulcs] = { ido: ido, nev: kiNev || '' }; else delete allapot.feladatKesz[datum + '|' + kulcs];
      return true;
    }
    return false;
  }

  /* ---------- jelzések és vészjelzés: ki kinek ---------- */
  /* Azonosítók: 'vezeto' · 'oktato:<id>' · 'lovasz:<id>' · 'berto:<név>'. Címzett lehet szerepkör ('lovasz')
     vagy konkrét azonosító ('berto:Bértartó Viki'). */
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
    else if (szerep === 'lovasz') {
      // a lovász jelzése mindig a vezetőnek megy (minden lóért ő felel); bértartott lónál a gazdának is
      add('vezeto');
      if (lo && lo.tulajdon === 'berto' && lo.gazdaNev) add('berto:' + lo.gazdaNev);
    }
    else if (szerep === 'oktato') add('vezeto');
    else if (szerep === 'vezeto') add('lovasz');
    else if (szerep === 'apolo' || szerep === 'munkalovas') {
      // v5 (javaslat): az ápoló és a munkalovas jelzése a vezetőnek megy; bértartott lónál a gazdának is
      add('vezeto');
      if (lo && lo.tulajdon === 'berto' && lo.gazdaNev) add('berto:' + lo.gazdaNev);
    }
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

  /* =================== több lovarda, admin, meghívó =================== */
  /* Tároló: { verzio, aktiv, kovId, lovardak: [{ id, nev, adat }], szemelyek: [{ id, nev, email, telefon,
     tagsagok: [{ lovardaId, szerep, ref }] }], meghivok: [...] }. Egy lovarda adata = egy mintaAdat-alakú objektum,
     ezért a lovardák adatai fizikailag külön élnek. */
  var MEGHIVO_SZEREPEK = ['berto', 'lovasz', 'apolo', 'munkalovas', 'oktato', 'tanulo', 'szulo', 'gyerek'];
  var MEGHIVO_SZEREP_NEV = { berto: 'Bértartó', lovasz: 'Dolgozó / lovász', apolo: 'Ápoló', munkalovas: 'Munkalovas', oktato: 'Oktató', tanulo: 'Tanítvány (felnőtt)',
                             szulo: 'Szülő (kiskorú tanítványé)', gyerek: 'Gyerek (kiskorú tanítvány)' };
  var MEGHIVO_APP_SZEREP = { berto: 'berto', lovasz: 'lovasz', apolo: 'apolo', munkalovas: 'munkalovas', oktato: 'oktato', tanulo: 'tanulo', szulo: 'szulo', gyerek: 'gyerek' };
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
    if (szerep === 'oktato' || szerep === 'lovasz' || szerep === 'apolo' || szerep === 'munkalovas') {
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
      // v6 / A1: a szülő gondviselőként kerül be; ha már szülő itt (második gyerek), ugyanaz a gondviselő kapja (1:N)
      if (szerep === 'szulo') {
        var mar = p.tagsagok.filter(function (t) { return t.lovardaId === m.lovardaId && t.szerep === 'szulo'; })[0];
        var gv = (mar && keres(A.gondviselok, szuloGondviseloId(A, mar.ref))) || gondviseloFelvesz(A, { nev: m.nev, telefon: m.telefon, email: m.email });
        ujT.gondviseloId = gv.id; ujT.szuloNev = gv.nev; ujT.szuloTel = gv.telefon;
        ref = gv.id;
      }
    }
    var meglevo = p.tagsagok.filter(function (t) { return t.lovardaId === m.lovardaId && t.szerep === szerep; })[0];
    // v5: a tagság a SAJÁT lovarda kapcsolati adatát hordozza (a vezető csak ezt látja, a személy közös adatát nem)
    if (meglevo) { meglevo.ref = ref; meglevo.nev = m.nev; meglevo.email = m.email; meglevo.telefon = m.telefon; }
    else p.tagsagok.push({ lovardaId: m.lovardaId, szerep: szerep, ref: ref, nev: m.nev, email: m.email, telefon: m.telefon });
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
    'Oktató Marika': 'Oktató Réka', 'Vezető edző Bence': 'Vezető edző Ádám', 'Lovász Sanyi': 'Lovász Zsolt',
    'Bértartó Viki': 'Bértartó Eszter', 'Bértartó Tamás': 'Bértartó Marika', 'Munkalovas Dóri': 'Munkalovas Bori', 'Ápoló Peti': 'Ápoló Noel',
    'Szülő Gábor': 'Szülő Gergely', 'Szülő Ildikó': 'Szülő Irén',
    'Fedett lovarda': 'Fedett körcsarnok', 'Kültéri homokos pálya': 'Nagy füves-homokos pálya', 'Futószárazó kör': 'Kis futószáras kör',
    'A sor (főépület)': 'Régi istálló', 'B sor (fészer)': 'Új istálló', 'Nagy karám': 'Domboldali karám', 'Póni karám': 'Kis karám',
    'Gyógykarám': 'Lábadozó karám', 'Dr. Minta Orsolya': 'Dr. Példa Kornél', 'Dr. Teszt Gábor': 'Dr. Próba Lili',
    'Tanuló Gizi': 'Tanuló Hanna', 'Tanuló Feri': 'Tanuló Olivér', 'Tanuló Lili': 'Tanuló Kinga', 'Tanuló Zsófi': 'Tanuló Vilma',
    'Tanuló Ádám': 'Tanuló Noel', 'Tanuló Nóra': 'Tanuló Luca', 'Tanuló Kata': 'Tanuló Anna', 'Tanuló Dani': 'Tanuló Ákos',
    'Tanuló Emma': 'Tanuló Zoé', 'Tanuló Bálint': 'Tanuló Milán', 'Tanuló Panna': 'Tanuló Réka'
  };
  function mintaLovardak(maNap) {
    var A = mintaAdat(maNap);
    var kulcsok = Object.keys(B_CSERE).sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp(kulcsok.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
    var B = JSON.parse(JSON.stringify(mintaAdat(maNap)).replace(re, function (x) { return B_CSERE[x]; }));
    B.palyak[1].kapacitas = 10;
    B.beallitasok.fizetesKinel = 'tulaj';
    tartasmodValt(B, 'felrideg', 'uj'); B.lovaszLista.elozoSablon = null;
    // v6 / A4: a vezető betöltéskori értesítései mindkét minta-lovardán (B-n a tartásmód-váltás UTÁN, mert új rutin-sorok lettek)
    a4MintaErtesitesek(A, maNap || ma()); a4MintaErtesitesek(B, maNap || ma());
    B.berletTipusok = [{ id: 'bt1', nev: 'Havi bérlet (felnőtt)', alkalom: 4, ervenyesNap: 30, oratipusok: [] },
                       { id: 'bt2', nev: 'Póni bérlet (gyerek)', alkalom: 6, ervenyesNap: 60, oratipusok: ['futoszaras'] }];
    B.ismerteto = { varos: 'Tata (kitalált)', cim: 'Példa dűlő 7. (kitalált)', telefon: '+36 30 000 0310', email: 'info@szelrozsa.example',
                    nyitvatartas: 'K–V 8:00–20:00', leiras: 'Tanya hangulatú lovarda nagy füves pályával, terepre is.', nyilvanos: true,
                    oktatas: ['egyeni', 'futoszaras'], szintek: ['kezdo'], lat: 47.65, lng: 18.32,
                    berTartas: [{ nev: 'Félrideg bértartás', ar: 95000 }] };
    return {
      verzio: ADAT_VERZIO, kiadas: KIADAS, aktiv: 'lv1', kovId: 120, meghivok: [],
      lovardak: [{ id: 'lv1', nev: 'Napfény Lovarda (kitalált)', adat: A }, { id: 'lv2', nev: 'Szélrózsa Lovastanya (kitalált)', adat: B }],
      szemelyek: [
        { id: 'u1', nev: 'Vezető Judit', email: 'judit@napfeny.example', telefon: '+36 30 000 0301',
          tagsagok: [{ lovardaId: 'lv1', szerep: 'admin', ref: '' }, { lovardaId: 'lv1', szerep: 'vezeto', ref: '' }] },
        { id: 'u2', nev: 'Vezető Péter', email: 'peter@szelrozsa.example', telefon: '+36 30 000 0302',
          tagsagok: [{ lovardaId: 'lv2', szerep: 'admin', ref: '' }, { lovardaId: 'lv2', szerep: 'vezeto', ref: '' }] },
        { id: 'u3', nev: 'Oktató Marika', email: 'marika@example.invalid', telefon: '+36 30 000 0001',
          tagsagok: [{ lovardaId: 'lv1', szerep: 'oktato', ref: 's1' }, { lovardaId: 'lv2', szerep: 'berto', ref: 'Bértartó Marika' }] },
        { id: 'u4', nev: 'Lovász Sanyi', email: '', telefon: '+36 30 000 0003', tagsagok: [{ lovardaId: 'lv1', szerep: 'lovasz', ref: 's3' }] },
        { id: 'u5', nev: 'Bértartó Viki', email: 'viki@example.invalid', telefon: '+36 30 000 0101', tagsagok: [{ lovardaId: 'lv1', szerep: 'berto', ref: 'Bértartó Viki' }] },
        { id: 'u6', nev: 'Tanuló Gizi', email: 'gizi@example.invalid', telefon: '+36 30 000 1000', tagsagok: [{ lovardaId: 'lv1', szerep: 'tanulo', ref: 't1' }] },
        { id: 'u7', nev: 'Szülő Gábor', email: 'gabor@example.invalid', telefon: '+36 30 000 1501', tagsagok: [{ lovardaId: 'lv1', szerep: 'szulo', ref: 't3' }] },
        { id: 'u8', nev: 'Tanuló Lili', email: '', telefon: '+36 30 000 1014', tagsagok: [{ lovardaId: 'lv1', szerep: 'gyerek', ref: 't3' }] },
        { id: 'u9', nev: 'Munkalovas Dóri', email: '', telefon: '+36 30 000 0004', tagsagok: [{ lovardaId: 'lv1', szerep: 'munkalovas', ref: 's4' }] },
        { id: 'u10', nev: 'Ápoló Peti', email: '', telefon: '+36 30 000 0005', tagsagok: [{ lovardaId: 'lv1', szerep: 'apolo', ref: 's5' }] },
        { id: 'u11', nev: 'Tanuló Feri', email: 'feri@example.invalid', telefon: '+36 30 000 1007', tagsagok: [{ lovardaId: 'lv1', szerep: 'tanulo', ref: 't2' }] }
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
  function oraIgazol(S, fid, kulcs, most, rovidVisszajelzes) {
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
    // v6 / A1: az oktató a lezáráskor rövid szöveges visszajelzést küldhet (nem kötelező); kiskorúnál a szülő kapja
    var zv = mezo === 'oktato' ? zarasiVisszajelzes(S, f, rovidVisszajelzes, kulcs, most) : null;
    if (f.igazolas[mezo]) return { ok: true, mar: true, rendezes: oraRendezes(S, f, most), visszajelzes: zv };
    f.igazolas[mezo] = most;
    return { ok: true, rendezes: oraRendezes(S, f, most), visszajelzes: zv };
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
    elokeszitesElmarad(S, f, most);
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
    // v6 / A-utánpótlás: a határidőn belül (a tanítvány / szülő által) lemondott óra is húz bérlet-alkalmat
    (S.foglalasok || []).forEach(function (f) { if (f.berletId === berletId && f.allapot === 'lemondva' && f.kesoiLemondas) felh++; });
    orak.forEach(function (f) {
      var r = oraRendezes(S, f, most);
      if (r.megtartott) felh++; else if (r.rendezetlen) folyamatban++; else lefoglalt++;
    });
    var maNap = String(most).slice(0, 10);
    return { berlet: b, osszes: b.alkalom, felhasznalt: felh, folyamatban: folyamatban, lefoglalt: lefoglalt,
             hatravan: b.alkalom - felh, szabad: b.alkalom - felh - folyamatban - lefoglalt,
             kovetkezoSorszam: Math.min(b.alkalom, felh + 1), lejart: maNap > b.lejarat };
  }
  /* v6 / 3. ütem A: a vezetői „Kiadott bérletek” szűrése. Mind TISZTA függvény (böngésző nélkül próbálható); az app.js csak megjelenít.
     „Ma”: a hívó adja a most paramétert (az app.js a saját most()-át, vagyis a böngésző órája szerinti ma + idő); itt nincs rejtett óra. */
  var BERLET_ALLAPOTOK = ['aktiv', 'inaktiv', 'mind'];
  /* Kis-nagybetű és ékezet nélküli alak a névkereséshez (ő/ű is: NFD után a kombináló jel lekerül). */
  function nevKulcs(s) {
    var t = String(s == null ? '' : s).toLowerCase();
    if (t.normalize) t = t.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return t.replace(/\s+/g, ' ').trim();
  }
  /* Névkeresés: az üres keresés mindent talál; több szó esetén mindegyiknek szerepelnie kell a névben (sorrendtől függetlenül). */
  function nevEgyezik(nev, keres) {
    var k = nevKulcs(keres);
    if (!k) return true;
    var n = nevKulcs(nev);
    return k.split(' ').every(function (szo) { return n.indexOf(szo) >= 0; });
  }
  /* Állapot: inaktív = lejárt (ma > lejárat) VAGY elhasznált (felhasznált >= összes); minden más aktív (a még el nem kezdődött is).
     Ok: „lejárt” (ha mindkettő is, akkor is), különben „elhasznált”. */
  function berletBesorolas(S, b, most) {
    var a = berletAllas(S, b.id, most);
    var lejart = String(most).slice(0, 10) > b.lejarat, elhasznalt = a.felhasznalt >= a.osszes;
    var inaktiv = lejart || elhasznalt;
    return { allapot: inaktiv ? 'inaktiv' : 'aktiv', ok: lejart ? 'lejárt' : (elhasznalt ? 'elhasznált' : ''), lejart: lejart, elhasznalt: elhasznalt, allas: a };
  }
  /* Dátum-tartomány: üres / hibás vég = nincs korlát. Ha tól > ig, a két vég FELCSEREL (a szűrés a két nap KÖZÖTT keres, nem ad üres listát);
     a csere a visszaadott felcserelve jelzőben látszik, a beírt értékek nem módosulnak. */
  function tartomany(tol, ig) {
    var t = datumE(tol) ? tol : '', i = datumE(ig) ? ig : '', f = false;
    if (t && i && t > i) { var x = t; t = i; i = x; f = true; }
    return { tol: t, ig: i, felcserelve: f };
  }
  function tartomanyban(d, r) { return (!r.tol || d >= r.tol) && (!r.ig || d <= r.ig); }
  /* A szűrő alapértéke és „van-e aktív szűrő” (a „Szűrők törlése” gombhoz). */
  function berletSzuroAlap() { return { allapot: 'aktiv', nev: '', kiadTol: '', kiadIg: '', lejTol: '', lejIg: '', ervenyes: '' }; }
  function berletSzuroAlapE(sz) {
    var a = berletSzuroAlap(), z = sz || {};
    return Object.keys(a).every(function (k) { return (z[k] == null ? a[k] : z[k]) === a[k]; });
  }
  /* Szűrés + rendezés. szuro: { allapot: aktiv|inaktiv|mind, nev, kiadTol, kiadIg, lejTol, lejIg, ervenyes }.
     Visszaad: { sorok: [{ berlet, nev, allapot, ok, allas }], darab: { aktiv, inaktiv, mind }, felcserelve: { kiad, lej } }.
     A darabszám az ÁLLAPOT-szűrőn kívüli többi szűrőt (név, dátumok) figyelembe veszi, így a gombok száma = amit a gomb megnyomása után látsz.
     Rendezés: lejárat növekvő (a legközelebb lejáró felül); azonos lejáratnál név (hu), végül kezdet és azonosító. */
  function berletSzures(S, szuro, most) {
    var z = Object.assign(berletSzuroAlap(), szuro || {});
    if (BERLET_ALLAPOTOK.indexOf(z.allapot) < 0) z.allapot = 'aktiv';
    var kiad = tartomany(z.kiadTol, z.kiadIg), lej = tartomany(z.lejTol, z.lejIg), nap = datumE(z.ervenyes) ? z.ervenyes : '';
    var mind = [], darab = { aktiv: 0, inaktiv: 0, mind: 0 };
    (S.berletek || []).forEach(function (b) {
      var t = keres(S.tanulok, b.tanuloId), nev = t ? t.nev : '?';
      if (!nevEgyezik(nev, z.nev)) return;
      if (!tartomanyban(b.kezdet, kiad) || !tartomanyban(b.lejarat, lej)) return;
      if (nap && !(b.kezdet <= nap && nap <= b.lejarat)) return;
      var be = berletBesorolas(S, b, most);
      darab.mind++; darab[be.allapot]++;
      mind.push({ berlet: b, nev: nev, allapot: be.allapot, ok: be.ok, allas: be.allas });
    });
    var sorok = mind.filter(function (x) { return z.allapot === 'mind' || x.allapot === z.allapot; });
    sorok.sort(function (a, b) {
      if (a.berlet.lejarat !== b.berlet.lejarat) return a.berlet.lejarat < b.berlet.lejarat ? -1 : 1;
      var n = a.nev.localeCompare(b.nev, 'hu');
      if (n) return n;
      if (a.berlet.kezdet !== b.berlet.kezdet) return a.berlet.kezdet < b.berlet.kezdet ? -1 : 1;
      return String(a.berlet.id) < String(b.berlet.id) ? -1 : (String(a.berlet.id) > String(b.berlet.id) ? 1 : 0);
    });
    return { sorok: sorok, darab: darab, felcserelve: { kiad: kiad.felcserelve, lej: lej.felcserelve } };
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
    var max = loNapiMaxOra(lo, datum) * 60, eddig = loNapiPerc(S, loId, datum, kiveveId), kiv = loNapiKivetel(lo, datum);
    if (max <= 0) h.push(lo.nev + ': ' + (kiv != null ? 'erre a napra 0 órás kivétel van beállítva' : 'nincs napi keret beállítva (0 óra)') + ', így nem mehet órára.');
    else if (eddig + perc > max) h.push(lo.nev + ' napi keretét túllépné: ' + (eddig / 60) + ' óra már foglalt, a maximum ' + (max / 60) + ' óra' + (kiv != null ? ' (erre a napra szóló kivétel)' : '') + '.');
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
    var max = loNapiMaxOra(lo, datum) * 60, eddig = loNapiPerc(S, loId, datum, kiveveId);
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
    if (!terhelesJog(S, kulcs)) return { ok: false, hiba: 'A terhelési keretet csak a vezető és a vezető edző állíthatja.' };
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
    if (!terhelesJog(S, kulcs)) return { ok: false, hiba: 'Pihenőnapot csak a vezető és a vezető edző tehet be.' };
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
        napok.push({ datum: d, perc: p, pihenonap: (l.pihenonapok || []).indexOf(d) >= 0, szin: terhelesSzin(S, l.id, d, 60), maxOra: loNapiMaxOra(l, d), kivetel: loNapiKivetel(l, d) });
      }
      return { lo: l, napok: napok, hetiOra: ossz / 60, munkanap: napok.filter(function (x) { return x.perc > 0; }).length,
               hetiMaxNap: hetiMaxNapja(l), maxNapiOra: +l.maxNapiOra || 0 };
    });
  }

  /* ---------- pályák: hozzáad, szerkeszt, töröl, lezár (javaslat: ok + időtartam) — a vezető ---------- */
  /* v5: a lezárás lehet RÉSZ-napos is (tolIdo–igIdo minden érintett napon). Idő nélkül hívva csak az egész napos
     lezárást adja vissza (a régi viselkedés); idővel hívva az átfedő rész-lezárást is. */
  function palyaLezarasa(S, palyaId, datum, kezdes, perc) {
    var p = keres(S.palyak, palyaId);
    var napi = ((p && p.lezarasok) || []).filter(function (z) { return z.tol <= datum && datum <= z.ig; });
    var egesz = napi.filter(function (z) { return !z.tolIdo; })[0];
    if (egesz) return egesz;
    if (!kezdes) return null;
    var a0 = percbe(kezdes), a1 = a0 + (+perc || 60);
    return napi.filter(function (z) { return a0 < percbe(z.igIdo) && percbe(z.tolIdo) < a1; })[0] || null;
  }
  function lezarasErintiE(z, t) {
    if (!z.tolIdo) return true;
    var perc = t.perc != null ? naploPerc(t) : idotartam(t), a0 = percbe(t.kezdes), a1 = a0 + perc;
    return a0 < percbe(z.igIdo) && percbe(z.tolIdo) < a1;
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
    if (adat.fedett != null) p.fedett = !!adat.fedett; // v5: a „rossz idő” átfoglalás-javaslatához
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
    var resz = !!(adat.tolIdo || adat.igIdo);
    if (resz) {
      if (!idoE(adat.tolIdo) || !idoE(adat.igIdo)) return { ok: false, hiba: 'A rész-lezárásnál add meg, hány órától hány óráig (ÓÓ:PP).' };
      if (adat.igIdo <= adat.tolIdo) return { ok: false, hiba: 'A lezárás vége (óra) a kezdete után legyen.' };
    }
    var z = { id: kovetkezoId(S, 'z'), ok: ok, tol: adat.tol, ig: adat.ig };
    if (resz) { z.tolIdo = adat.tolIdo; z.igIdo = adat.igIdo; }
    p.lezarasok = p.lezarasok || [];
    p.lezarasok.push(z);
    // javaslat: a már ott álló órák figyelmeztetést kapnak; v5: az ismétlődő foglalások gazdái értesítést kapnak
    var erintett = palyaJovobeliHasznalat(S, palyaId, adat.tol, adat.ig).filter(function (t) { return lezarasErintiE(z, t); });
    var uj = adat.csendes ? [] : utkozesFigyelo(S, adat.most || (adat.tol + 'T00:00'));
    return { ok: true, lezaras: z, erintett: erintett, ertesitesek: uj };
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
        palyaJovobeliHasznalat(S, p.id, z.tol > maNap ? z.tol : maNap, z.ig).forEach(function (x) { if (lezarasErintiE(z, x)) ki.push({ palya: p, lezaras: z, tetel: x }); });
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
      // v6 / B2: az ápoló nem lát rutin-listát (neki a vezető időponttal ad feladatot), ezért rutin-sor csak lovászra osztható
      if (m.lovaszId && !(S.szemelyzet || []).some(function (s) { return s.id === m.lovaszId && s.szerep === 'lovasz'; })) return { ok: false, hiba: 'Rutin-sort lovászra lehet osztani (az ápolónak feladatot adj, időponttal).' };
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
  /* v6 / B4: minden dolgozónak (oktató, lovász, ápoló, munkalovas) ugyanez a kérelem - elfogadás folyamat. A kérelem egy napra
     vagy egy időszakra szól (datum .. ig). A régi mezőnév (lovaszId) a személy azonosítója marad, a régi nézetek miatt. */
  var SZABADSAG_SZEREPEK = ['oktato', 'lovasz', 'apolo', 'munkalovas'];
  function szabadsagSzemely(x) { return x.szemelyId || x.lovaszId; }
  function szabadsagIg(x) { return x.ig && x.ig >= x.datum ? x.ig : x.datum; }
  function szabadsagonVan(S, szemelyId, datum) {
    return (S.szabadsagok || []).some(function (x) { return szabadsagSzemely(x) === szemelyId && x.allapot === 'elfogadva' && x.datum <= datum && datum <= szabadsagIg(x); });
  }
  function lovaszSzabadnapos(S, lovaszId, datum) { return szabadsagonVan(S, lovaszId, datum); }
  function szabadsagKer(S, adat) {
    var szid = adat.szemelyId || adat.lovaszId, lsz = keres(S.szemelyzet, szid);
    if (!lsz || SZABADSAG_SZEREPEK.indexOf(lsz.szerep) < 0 || lsz.torolve) return { ok: false, hiba: 'Ismeretlen dolgozó.' };
    if (!datumE(adat.datum)) return { ok: false, hiba: 'Hibás dátum.' };
    var ig = adat.ig ? adat.ig : adat.datum;
    if (!datumE(ig) || ig < adat.datum) return { ok: false, hiba: 'Az utolsó nap nem lehet az első előtt.' };
    if (napKulonbseg(adat.datum, ig) > 30) return { ok: false, hiba: 'Egy kérelem legfeljebb 31 napra szólhat.' };
    if (adat.tipus !== 'kerelem' && adat.tipus !== 'elore') return { ok: false, hiba: 'Kérelem vagy előre beírt szabadnap lehet.' };
    S.szabadsagok = S.szabadsagok || [];
    if (S.szabadsagok.some(function (x) { return szabadsagSzemely(x) === szid && x.allapot !== 'elutasitva' && x.datum <= ig && adat.datum <= szabadsagIg(x); })) return { ok: false, hiba: 'Erre a napra már van kérésed.' };
    var sz = { id: kovetkezoId(S, 'sz'), lovaszId: szid, szemelyId: szid, szerep: lsz.szerep, datum: adat.datum, tipus: adat.tipus, megjegyzes: szovegOk(adat.megjegyzes, 120), allapot: 'fuggo' };
    if (ig !== adat.datum) sz.ig = ig;
    if (adat.most) sz.letrehozva = adat.most;
    S.szabadsagok.push(sz);
    // v6 / A4: egy sor a vezetőnek a beküldéskor; ismételt emlékeztető nincs (az elbíráláskor „rendezve”)
    szabadsagErtesites(S, sz, adat.most || '');
    return { ok: true, szabadsag: sz };
  }
  /* A szabadság alatt érintett tételek: az oktató órái és a dolgozó kiosztott feladatai (a vezető a döntésnél látja).
     BC-utánpótlás (5.): elfogadáskor az órák automatikusan átadásra kerülnek; a vezető a döntés ELŐTT látja, hány órát érint. */
  function szabadsagErintett(S, x) {
    var id = szabadsagSzemely(x), ig = szabadsagIg(x);
    return {
      orak: (S.foglalasok || []).filter(function (f) { return f.oktatoId === id && f.allapot !== 'lemondva' && f.datum >= x.datum && f.datum <= ig; }),
      feladatok: (S.feladatok || []).filter(function (f) { return f.felelos && kulcsRef(f.felelos) === id && f.datum >= x.datum && f.datum <= ig && !f.kesz; })
    };
  }
  function szabadsagErintettOrak(S, id, most) {
    var x = keres(S.szabadsagok, id);
    if (!x) return [];
    return szabadsagErintett(S, x).orak.filter(function (f) { return !most || lemondhatoE(f, most); });
  }
  function szabadsagDont(S, id, dontes, kulcs, most) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Szabadságot csak a vezető fogadhat el.' };
    var sz = keres(S.szabadsagok, id);
    if (!sz) return { ok: false, hiba: 'Nincs ilyen kérés.' };
    if (dontes !== 'elfogadva' && dontes !== 'elutasitva') return { ok: false, hiba: 'Ismeretlen döntés.' };
    sz.allapot = dontes; sz.dontes = most || '';
    var s = keres(S.szemelyzet, szabadsagSzemely(sz));
    var idoszak = datumSzoveg(sz.datum) + (sz.ig ? ' – ' + datumSzoveg(sz.ig) : '');
    if (s) uzenetKuld(S, s.szerep + ':' + s.id, 'szabadsag', 'Szabadság (' + idoszak + '): ' + (dontes === 'elfogadva' ? 'elfogadva.' : 'elutasítva.'), most || '');
    var er = dontes === 'elfogadva' ? szabadsagErintett(S, sz) : { orak: [], feladatok: [] };
    // BC-utánpótlás (5.): az elfogadás pillanatában az érintett órák automatikusan átadásra kerülnek (ez pont az óra-átadás esete)
    var atadasok = [];
    if (dontes === 'elfogadva' && most) er.orak.forEach(function (f) {
      if (!lemondhatoE(f, most) || nyitottAtadas(S, f.id)) return;
      atadasok.push(atadasIndit(S, f, most, 'szabadság', 'szabadsag'));
    });
    return { ok: true, erintett: er, atadasok: atadasok };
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

  /* =================== v5 – 1. ütem (a megrendelő 2. igényköre): szerepkörök és jogok, vezetői beállítások,
     bértartó, oktató, lovász. A „javaslat” jelölésű szabályok a specben elfogadott vagy alapértelmezésként
     javasolt megoldást követik ([J] / [?]); a megrendelő döntése után igazítható. =================== */
  var SZEREP_MENU = {
    vezeto: [['attekintes', 'Áttekintés'], ['lovak', 'Lovak'], ['istallo', 'Istálló'], ['palyak', 'Pályák'], ['naptar', 'Naptár'],
             ['tanulok', 'Tanítványok'], ['rendezes', 'Órák rendezése'], ['berletek', 'Bérletek'], ['feladatok', 'Feladatok, szabadság'],
             ['piheno', 'Terhelés, pihenőnap'], ['jelzesek', 'Jelzések'], ['stat', 'Statisztika'], ['tagok', 'Tagok'],
             ['beallitasok', 'Beállítások'], ['nyilvanos', 'Nyilvános adatlap']],
    oktato: [['naptar', 'Naptár'], ['orak', 'Óráim, igazolás'], ['tanulok', 'Tanítványok'], ['palyak', 'Pályák'], ['piheno', 'Lovak terhelése'], ['szabadsag', 'Szabadság'], ['jelzes', 'Jelzések']],
    lovasz: [['feladatok', 'Napi feladatok'], ['etetes', 'Etetés'], ['istallo', 'Istálló'], ['lovak', 'Lovak, napló'], ['szabadsag', 'Szabadság'], ['jelzes', 'Jelzések']],
    // v6 / B4: a szabadság-kérelem minden dolgozónak (oktató, lovász, ápoló, munkalovas)
    apolo: [['apolas', 'Ápolás, feladataim'], ['szabadsag', 'Szabadság'], ['jelzes', 'Jelzések']],
    munkalovas: [['lomozgatas', 'Lómozgatás, feladataim'], ['szabadsag', 'Szabadság'], ['jelzes', 'Jelzések']],
    berto: [['lovaim', 'Lovaim'], ['palyak', 'Pályák'], ['jelzes', 'Jelzés a lovásznak']]
  };
  /* Jogok szerepkörönként (javaslat, [?] a megrendelőnél): a lovász a teljes istálló-napirendet látja és pipálja;
     az ápoló csak az ápolást és a neki kiosztott feladatot; a munkalovas csak a lómozgatást rögzíti. Jelezni mindhárom tud. */
  var SZEREP_JOGOK = {
    vezeto: ['minden'],
    oktato: ['ora', 'jelzes', 'tanitvany'],
    lovasz: ['istallo-feladat', 'etetes', 'almolas', 'apolas', 'sajat-feladat', 'lo-naplo', 'jelzes'],
    apolo: ['apolas', 'kiosztott-feladat', 'jelzes'],
    munkalovas: ['lomozgatas', 'kiosztott-feladat', 'lo-visszajelzes', 'jelzes'],
    berto: ['sajat-lo', 'palya-foglalas', 'jelzes']
  };
  var KIEG_FAJTAK = { tap: 'Táp', vitamin: 'Vitamin', izuletvedo: 'Ízületvédő', gyogyszer: 'Gyógyszer', egyeb: 'Egyéb kiegészítő' };
  var TAKARMANY_KATEGORIAK = { szalas: 'Szálas', abrak: 'Abrak', kiegeszito: 'Kiegészítő' };
  var LOMOZGATAS_FAJTAK = { futoszar: 'Futószár', sik: 'Síkmunka', ugro: 'Ugróedzés', terep: 'Terep', jartatas: 'Jártatás (kézben vagy gépben)' };
  var APOLAS_TETELEK = ['Patatisztítás', 'Lecsutakolás, kefélés', 'Sörény, farok', 'Lábvédő, takaró', 'Seb, sérülés ellátása (előírás szerint)'];
  var ALOM_TIPUSOK = { tragya: 'Trágyaszedés', csere: 'Teljes almolás-csere' };
  var ALOM_SZINT_SZOVEG = { zold: 'rendben', sarga: 'esedékes', piros: 'lejárt' };
  var TANULO_OKTATO = { barki: 'A tanítvány bármelyik oktatóhoz foglalhat', sajat: 'A tanítvány csak a saját oktatójához foglalhat' };
  var LO_BEOSZTAS = { oktato: 'Az oktató választ lovat a saját óráira', vezeto: 'A lovakat a vezető osztja be' };
  var ALAP_BEALLITASOK = { foglalasiAblak: { tol: NYITVA.tol, ig: NYITVA.ig }, tanuloOktato: 'barki', loBeosztas: 'oktato',
                           alomCiklus: { tragya: 1, csere: 7 }, napVegeIdo: '20:00', lemondasiHatarOra: 24,
                           // v6 / A4: türelmi idők a vezetői egy soros értesítésekhez (elmaradt rutin: perc; rendezetlen óra: óra)
                           routine_grace_minutes: 60, settlement_grace_hours: 24,
                           atadasHatarOra: 24, atadasRovidAblakOra: 2, atadasAblakZarasPerc: 30, elokeszitesOpcio: true, elokeszitesElottePerc: 30,
                           visszajelzesSablon: 'Kedves {megszolitas}! A(z) {datum}-i órán ezt gyakoroltuk: {gyakorolt}. Legközelebb erre figyeljünk: {figyeljen}. Üdv: {oktato}' };

  function szerepMenu(szerep) { return (SZEREP_MENU[szerep] || []).map(function (x) { return x.slice(); }); }
  /* 3. ütem / B1: menücsoportok. A SZEREP_MENU minden kulcsa pontosan egy csoportban van; a csoporton belüli sorrend is itt van.
     Az admin, a tanítvány, a szülő, a gyerek és a látogató fülei nem a SZEREP_MENU-ben vannak (a „csak a sajátját látja” próbák miatt az változatlan). */
  var SZEREP_MENU_TOBBI = {
    admin: [['meghivo', 'Meghívók'], ['tagok', 'Tagok']],
    tanulo: [['orak', 'Óráim, bérletem'], ['foglalas', 'Időpontfoglalás']],
    szulo: [['orak', 'Órái, bérlete'], ['foglalas', 'Időpontfoglalás'], ['adatok', 'Adatai']],
    gyerek: [['orak', 'Óráim']],
    foglalo: [['kereso', 'Lovarda-kereső']]
  };
  var MENU_CSOPORTOK = [
    { cim: 'Áttekintés', kulcsok: ['attekintes'] },
    { cim: 'Napi munka', kulcsok: ['naptar', 'rendezes', 'orak', 'feladatok', 'etetes', 'apolas', 'lomozgatas', 'szabadsag', 'jelzesek', 'jelzes'] },
    { cim: 'Az istálló', kulcsok: ['istallo', 'lovaim', 'lovak', 'palyak', 'piheno'] },
    { cim: 'Adminisztráció', kulcsok: ['meghivo', 'tanulok', 'berletek', 'stat', 'tagok', 'beallitasok', 'nyilvanos'] }
  ];
  var MENU_CSOPORTOK_VENDEG = [{ cim: 'Lovaglás', kulcsok: ['orak', 'foglalas', 'kereso'] }, { cim: 'Adatok', kulcsok: ['adatok'] }];
  function menuCsoportok(szerep) {
    var menu = SZEREP_MENU[szerep] ? szerepMenu(szerep) : (SZEREP_MENU_TOBBI[szerep] || []).map(function (x) { return x.slice(); });
    var terkep = ['tanulo', 'szulo', 'gyerek', 'foglalo'].indexOf(szerep) >= 0 ? MENU_CSOPORTOK_VENDEG : MENU_CSOPORTOK;
    var ki = terkep.map(function (c) {
      return { cim: c.cim, tetelek: c.kulcsok.map(function (k) { return menu.filter(function (x) { return x[0] === k; })[0]; }).filter(Boolean) };
    });
    // biztosíték: csoport nélküli kulcs (a próba szerint nincs ilyen) sem tűnhet el a menüből
    ki.push({ cim: 'Egyéb', tetelek: menu.filter(function (x) { return !terkep.some(function (c) { return c.kulcsok.indexOf(x[0]) >= 0; }); }) });
    return ki.filter(function (c) { return c.tetelek.length; });
  }
  function szerepJoga(szerep, jog) { var j = SZEREP_JOGOK[szerep] || []; return j.indexOf('minden') >= 0 || j.indexOf(jog) >= 0; }
  function kulcsSzerep(kulcs) { return String(kulcs || '').split(':')[0]; }
  function kulcsRef(kulcs) { return String(kulcs || '').split(':').slice(1).join(':'); }
  /* Személyzeti azonosítónál ('lovasz:<id>' stb.): a kitiltott vagy törölt munkatárs nem rögzíthet semmit. */
  function szemelyzetAktiv(S, kulcs) {
    if (['oktato', 'lovasz', 'apolo', 'munkalovas'].indexOf(kulcsSzerep(kulcs)) < 0) return true;
    var r = keres(S.szemelyzet, kulcsRef(kulcs));
    return !(r && (r.tiltva || r.torolve));
  }
  /* A pálya-bejegyzés gazdája ki van-e tiltva (vagy törölve): neki nem megy értesítés. */
  function gazdaTiltott(S, gk) {
    if (!gk) return false;
    if (kulcsSzerep(gk) === 'berto') return (S.tiltottBertok || []).indexOf(kulcsRef(gk)) >= 0;
    return !szemelyzetAktiv(S, gk);
  }
  function beallitas(S, k) {
    var b = S.beallitasok || {};
    return b[k] != null ? b[k] : ALAP_BEALLITASOK[k];
  }

  /* ---------- 1.2 foglalási időablak (a tulaj állítja), a kívül eső idő nem foglalható ---------- */
  function foglalasiAblak(S) {
    var a = beallitas(S, 'foglalasiAblak') || {};
    return { tol: idoE(a.tol) ? a.tol : NYITVA.tol, ig: idoE(a.ig) ? a.ig : NYITVA.ig };
  }
  function ablakHiba(S, kezdes, perc) {
    if (!kezdes) return null;
    var a = foglalasiAblak(S), vege = percbe(kezdes) + (+perc || 60);
    if (kezdes < a.tol || vege > percbe(a.ig)) return 'a foglalási időablakon kívül esik: csak ' + a.tol + ' és ' + a.ig + ' között használható.';
    return null;
  }
  function beallitasMent(S, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hibak: ['A beállításokat csak a vezető (tulajdonos) módosíthatja.'] };
    var h = [], b = S.beallitasok = S.beallitasok || {}, uj = {};
    if (adat.ablakTol != null || adat.ablakIg != null) {
      if (!idoE(adat.ablakTol) || !idoE(adat.ablakIg)) h.push('A foglalási időablak ÓÓ:PP alakú legyen (pl. 07:00 és 20:00).');
      else if (adat.ablakIg <= adat.ablakTol) h.push('A foglalási időablak vége a kezdete után legyen.');
      else uj.foglalasiAblak = { tol: adat.ablakTol, ig: adat.ablakIg };
    }
    if (adat.tanuloOktato != null) { if (TANULO_OKTATO[adat.tanuloOktato]) uj.tanuloOktato = adat.tanuloOktato; else h.push('Ismeretlen foglalási szabály.'); }
    if (adat.loBeosztas != null) { if (LO_BEOSZTAS[adat.loBeosztas]) uj.loBeosztas = adat.loBeosztas; else h.push('Ismeretlen lóbeosztási mód.'); }
    if (adat.alomTragya != null || adat.alomCsere != null) {
      if (!egeszE(adat.alomTragya, 1, 60) || !egeszE(adat.alomCsere, 1, 60)) h.push('Az almolási időköz 1 és 60 nap közötti egész szám.');
      else uj.alomCiklus = { tragya: Number(adat.alomTragya), csere: Number(adat.alomCsere) };
    }
    // v6 / A4: a napVegeIdo már csak a dolgozói „Ma kimaradt” emlékeztető ideje (a vezetői felületen nincs mezője)
    if (adat.napVegeIdo != null) { if (idoE(adat.napVegeIdo)) uj.napVegeIdo = adat.napVegeIdo; else h.push('A dolgozói emlékeztető ideje ÓÓ:PP alakú legyen.'); }
    if (adat.routine_grace_minutes != null && adat.routine_grace_minutes !== '') { if (egeszE(adat.routine_grace_minutes, 0, 720)) uj.routine_grace_minutes = Number(adat.routine_grace_minutes); else h.push('A rutin türelmi ideje 0 és 720 perc közötti egész szám.'); }
    if (adat.settlement_grace_hours != null && adat.settlement_grace_hours !== '') { if (egeszE(adat.settlement_grace_hours, 0, 168)) uj.settlement_grace_hours = Number(adat.settlement_grace_hours); else h.push('Az óra-rendezés türelmi ideje 0 és 168 óra közötti egész szám.'); }
    if (adat.lemondasiHatarOra != null && adat.lemondasiHatarOra !== '') { if (egeszE(adat.lemondasiHatarOra, 0, 168)) uj.lemondasiHatarOra = Number(adat.lemondasiHatarOra); else h.push('A lemondási határidő 0 és 168 óra közötti egész szám.'); }
    // v6 / B2: óra-átadás határideje (óra az óra kezdete előtt) és a „más készíti elő a lovat” opció
    if (adat.atadasHatarOra != null && adat.atadasHatarOra !== '') { if (egeszE(adat.atadasHatarOra, 0, 168)) uj.atadasHatarOra = Number(adat.atadasHatarOra); else h.push('Az óra-átadás határideje 0 és 168 óra közötti egész szám.'); }
    if (adat.elokeszitesOpcio != null) uj.elokeszitesOpcio = adat.elokeszitesOpcio === true || adat.elokeszitesOpcio === 'igen';
    // BC-utánpótlás: rövid átvételi ablak a határidő utáni átadásnál (alap 2 óra), és az előkészítés ideje az óra előtt (alap 30 perc)
    if (adat.atadasRovidAblakOra != null && adat.atadasRovidAblakOra !== '') { if (egeszE(adat.atadasRovidAblakOra, 0, 24)) uj.atadasRovidAblakOra = Number(adat.atadasRovidAblakOra); else h.push('A határidő utáni átvételi ablak 0 és 24 óra közötti egész szám.'); }
    // BC3-utánpótlás (1.): az átvételi ablak legkésőbb ennyi perccel az óra előtt zárul (alap 30)
    if (adat.atadasAblakZarasPerc != null && adat.atadasAblakZarasPerc !== '') { if (egeszE(adat.atadasAblakZarasPerc, 0, 180)) uj.atadasAblakZarasPerc = Number(adat.atadasAblakZarasPerc); else h.push('Az átvételi ablak zárása 0 és 180 perc közötti egész szám (ennyivel az óra előtt).'); }
    if (adat.elokeszitesElottePerc != null && adat.elokeszitesElottePerc !== '') { if (egeszE(adat.elokeszitesElottePerc, 0, 180)) uj.elokeszitesElottePerc = Number(adat.elokeszitesElottePerc); else h.push('Az előkészítés ideje 0 és 180 perc közötti egész szám (ennyivel az óra előtt).'); }
    if (adat.visszajelzesSablon != null) {
      var vs = szovegOk(adat.visszajelzesSablon, 400);
      if (!vs) h.push('A visszajelzés-sablon nem lehet üres.'); else uj.visszajelzesSablon = vs;
    }
    if (h.length) return { ok: false, hibak: h };
    Object.keys(uj).forEach(function (k) { b[k] = uj[k]; });
    return { ok: true };
  }

  /* ---------- 1.1 vezető edző: csak ő és a vezető módosíthatja az iskolaló terhelését ---------- */
  function terhelesJog(S, kulcs) {
    if (kulcs === 'vezeto') return true;
    if (kulcsSzerep(kulcs) !== 'oktato') return false;
    var o = keres(S.szemelyzet, kulcsRef(kulcs));
    return !!(o && o.szerep === 'oktato' && o.vezetoEdzo && !o.tiltva && !o.torolve);
  }
  /* ---------- 1.2 iskolaló: napra szabható kivétel (felülírja az alap napi keretet aznapra) ---------- */
  function loNapiKivetel(lo, datum) {
    var k = (lo && lo.napiKivetelek) || {};
    return Object.prototype.hasOwnProperty.call(k, datum) ? Number(k[datum]) : null;
  }
  function loNapiMaxOra(lo, datum) {
    var k = loNapiKivetel(lo, datum);
    return k != null ? k : (+(lo || {}).maxNapiOra || 0);
  }
  function loNapiKivetelAllit(S, loId, datum, maxOra, kulcs) {
    if (!terhelesJog(S, kulcs)) return { ok: false, hiba: 'A napi kivételt csak a vezető és a vezető edző állíthatja.' };
    var lo = keres(S.lovak, loId);
    if (!lo || !lo.iskolalo) return { ok: false, hiba: 'Válassz iskola lovat.' };
    if (!datumE(datum)) return { ok: false, hiba: 'Hibás dátum.' };
    lo.napiKivetelek = lo.napiKivetelek || {};
    if (maxOra === null || maxOra === '' || maxOra === undefined) { delete lo.napiKivetelek[datum]; return { ok: true, torolve: true }; }
    var o = Number(maxOra);
    if (!isFinite(o) || o < 0 || o > 8 || Math.round(o * 2) !== o * 2) return { ok: false, hiba: 'A napi kivétel 0 és 8 óra között, félórás lépésben.' };
    lo.napiKivetelek[datum] = o;
    return { ok: true, erintettPerc: loNapiPerc(S, loId, datum), tullepi: loNapiPerc(S, loId, datum) > o * 60 };
  }

  /* ---------- értesítések (a demóban lista; élesben push / SMS) ---------- */
  function uzenetKuld(S, cimzett, tipus, szoveg, ido, dedup) {
    if (!cimzett) return null;
    S.uzenetek = S.uzenetek || []; S.uzenetDedup = S.uzenetDedup || {};
    if (dedup && S.uzenetDedup[dedup]) return null;
    var u = { id: kovetkezoId(S, 'u'), cimzett: cimzett, tipus: tipus, szoveg: szoveg, ido: ido || '', olvasva: false };
    S.uzenetek.push(u);
    if (dedup) S.uzenetDedup[dedup] = u.id;
    return u;
  }
  function uzenetekNekem(S, kulcs, csakOlvasatlan) {
    if (!kulcs) return [];
    return (S.uzenetek || []).filter(function (u) { return cimzettE(kulcs, u.cimzett) && (!csakOlvasatlan || !u.olvasva); })
      .sort(function (a, b) { return a.ido < b.ido ? 1 : a.ido > b.ido ? -1 : (a.id < b.id ? 1 : -1); });
  }
  function naploGazdaKulcs(S, e) {
    if (!e) return null;
    if (e.szerep === 'berto') return 'berto:' + e.nev;
    if (e.szerep === 'vezeto') return 'vezeto';
    if (e.szerep === 'oktato') { var o = (S.szemelyzet || []).filter(function (s) { return s.szerep === 'oktato' && s.nev === e.nev; })[0]; return o ? 'oktato:' + o.id : null; }
    return null;
  }

  /* ---------- 1.2 „rossz idő” egy gombbal: rész-lezárás + értesítés + átfoglalás-javaslat fedett pályára ---------- */
  /* v6 / C1: a „Rossz idő” doboz általános „Pálya lezárása” lett, az ok választható; az értesítő és az átfoglalás-javasló változatlan.
     adat.okKod: 'rosszido' (alap) · 'karbantartas' · 'rendezveny' · 'verseny' · 'egyeb' (ekkor adat.okSzoveg kötelező). */
  var LEZARAS_OKOK = { rosszido: 'Rossz idő', karbantartas: 'Boronálás vagy karbantartás', rendezveny: 'Rendezvény', verseny: 'Verseny', egyeb: 'Egyéb' };
  function rosszIdo(S, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Pályát csak a vezető zárhat le.' };
    var p = keres(S.palyak, adat.palyaId);
    if (!p) return { ok: false, hiba: 'Nincs ilyen pálya.' };
    var okKod = adat.okKod || 'rosszido';
    if (!LEZARAS_OKOK[okKod]) return { ok: false, hiba: 'Válaszd ki a lezárás okát.' };
    var okSz = szovegOk(adat.okSzoveg, 60);
    if (okKod === 'egyeb' && !okSz) return { ok: false, hiba: 'Írd be a lezárás okát.' };
    var okNev = okKod === 'egyeb' ? okSz : LEZARAS_OKOK[okKod] + (okSz ? ': ' + okSz : '');
    var r = palyaLezar(S, adat.palyaId, { ok: okNev, tol: adat.datum, ig: adat.datum, tolIdo: adat.tolIdo, igIdo: adat.igIdo, most: adat.most, csendes: true }, kulcs);
    if (!r.ok) return r;
    var ido = adat.most || (adat.datum + 'T00:00');
    var erintett = r.erintett.map(function (t) {
      var naplo = t.edzestipus != null || t.perc != null;
      var perc = naplo ? naploPerc(t) : idotartam(t), db = naplo ? (+t.lovasDb || 1) : 1;
      var alt = (S.palyak || []).filter(function (q) {
        return q.id !== p.id && q.fedett && !palyaKapacitasHiba(S, q.id, t.datum, t.kezdes, perc, db, null);
      })[0] || null;
      var cimzettek = naplo ? [naploGazdaKulcs(S, t)] : [fizetoKulcs(S, t), 'oktato:' + t.oktatoId];
      var szoveg = p.nev + ' ' + datumSzoveg(t.datum) + ' ' + adat.tolIdo + '–' + adat.igIdo + ' között ' + (okKod === 'rosszido' ? 'rossz idő' : okNev.charAt(0).toLowerCase() + okNev.slice(1)) + ' miatt lezárva: a(z) ' + t.kezdes +
        '-kor kezdődő ' + (naplo ? 'pálya-foglalásod' : 'órád') + ' érintett. ' +
        (alt ? 'Javaslat: átfoglalás ide: ' + alt.nev + ' (ott van hely).' : 'Fedett pályán ekkor nincs szabad hely: egyeztess a vezetővel.');
      cimzettek.filter(Boolean).forEach(function (c) { uzenetKuld(S, c, okKod === 'rosszido' ? 'rosszido' : 'palyalezaras', szoveg, ido, 'rossz:' + r.lezaras.id + ':' + t.id + ':' + c); });
      // az ismétlődő foglalás ütközés-értesítése ugyanerre ne menjen ki még egyszer
      if (naplo && t.sorozatId) {
        var h = naploEllenorzes(S, t, t.id);
        if (h.length) { S.uzenetDedup = S.uzenetDedup || {}; S.uzenetDedup['utk:' + t.id + ':' + h[0]] = 'rosszido'; t.utkozes = h; }
      }
      return { tetel: t, naplo: naplo, cimzettek: cimzettek.filter(Boolean), javaslat: alt ? alt.id : null, javaslatNev: alt ? alt.nev : '' };
    });
    utkozesFigyelo(S, ido);
    return { ok: true, lezaras: r.lezaras, erintett: erintett };
  }
  /* Átfoglalás másik pályára (a vezető; pálya-bejegyzésnél a gazdája is). */
  function atfoglal(S, tetelId, ujPalyaId, kulcs, most) {
    var f = keres(S.foglalasok, tetelId), e = f ? null : keres(S.palyaNaplo, tetelId);
    if (!f && !e) return { ok: false, hiba: 'Nincs ilyen óra vagy bejegyzés.' };
    if (kulcs !== 'vezeto' && !(e && naploGazdaKulcs(S, e) === kulcs)) return { ok: false, hiba: 'Ezt csak a vezető vagy a foglalás gazdája teheti át.' };
    if (!keres(S.palyak, ujPalyaId)) return { ok: false, hiba: 'Nincs ilyen pálya.' };
    var h;
    if (f) h = foglalasEllenorzes(S, Object.assign({}, f, { palyaId: ujPalyaId }), f.id, { beosztas: false, felulir: true });
    else h = naploEllenorzes(S, Object.assign({}, e, { palyaId: ujPalyaId }), e.id);
    if (h.length) return { ok: false, hibak: h, hiba: h[0] };
    (f || e).palyaId = ujPalyaId;
    var x = f || e, sz = 'Átfoglalva: ' + datumSzoveg(x.datum) + ' ' + x.kezdes + ' → ' + keres(S.palyak, ujPalyaId).nev + '.';
    if (f) { uzenetKuld(S, fizetoKulcs(S, f), 'atfoglalas', sz, most); uzenetKuld(S, 'oktato:' + f.oktatoId, 'atfoglalas', sz, most); }
    else if (naploGazdaKulcs(S, e) !== kulcs) uzenetKuld(S, naploGazdaKulcs(S, e), 'atfoglalas', sz, most);
    if (e) delete e.utkozes;
    return { ok: true };
  }

  /* ---------- 1.3 ismétlődő pályafoglalás (heti minta, meddig) + jövőbeli ütközés értesítése ---------- */
  function bertoJog(S, kulcs, loId) {
    if (kulcs === 'vezeto') return true;
    if (kulcsSzerep(kulcs) !== 'berto') return false;
    var lo = keres(S.lovak, loId);
    return !!(lo && lo.tulajdon === 'berto' && lo.gazdaNev && lo.gazdaNev === kulcsRef(kulcs) && (S.tiltottBertok || []).indexOf(lo.gazdaNev) < 0);
  }
  function ismetlodoFoglalas(S, adat, kulcs) {
    var sz = kulcsSzerep(kulcs);
    if (sz !== 'berto' && kulcs !== 'vezeto') return { ok: false, hiba: 'Ismétlődő pályafoglalást a bértartó (vagy a vezető) vehet fel.' };
    if (sz === 'berto' && !bertoJog(S, kulcs, adat.loId)) return { ok: false, hiba: 'Csak a saját lovadra foglalhatsz.' };
    var napLista = (adat.napok || []).map(Number).filter(function (n, i, a) { return n >= 0 && n <= 6 && a.indexOf(n) === i; });
    if (!napLista.length) return { ok: false, hiba: 'Pipáld be, a hét melyik napjain ismétlődjön.' };
    if (!datumE(adat.tol) || !datumE(adat.ig)) return { ok: false, hiba: 'Add meg, mettől meddig ismétlődjön.' };
    if (adat.ig < adat.tol) return { ok: false, hiba: 'Az ismétlődés vége nem lehet a kezdete előtt.' };
    if (napKulonbseg(adat.tol, adat.ig) > 182) return { ok: false, hiba: 'Legfeljebb fél évre (26 hétre) előre ismételhető.' };
    if (adat.maNap && adat.tol < adat.maNap) return { ok: false, hiba: 'Múltbeli napra nem lehet foglalni.' };
    var minta = { kezdes: adat.kezdes, perc: +adat.perc || 60, palyaId: adat.palyaId, edzestipus: adat.edzestipus, loId: adat.loId || '',
                  nev: sz === 'berto' ? kulcsRef(kulcs) : szovegOk(adat.nev, 60), szerep: sz === 'berto' ? 'berto' : 'vezeto',
                  lovasDb: Math.max(1, +adat.lovasDb || 1), megjegyzes: szovegOk(adat.megjegyzes, 120) };
    var sor = { id: kovetkezoId(S, 'sor'), napok: napLista, tol: adat.tol, ig: adat.ig, gazda: kulcs, minta: minta, lemondva: false };
    var letre = [], kihagyva = [];
    napok(adat.tol, adat.ig).forEach(function (d) {
      if (napLista.indexOf(hetNapja(d)) < 0) return;
      var e = Object.assign({ datum: d }, minta);
      var h = naploEllenorzes(S, e);
      if (h.length) { kihagyva.push({ datum: d, hiba: h[0] }); return; }
      e.id = kovetkezoId(S, 'pn'); e.sorozatId = sor.id;
      S.palyaNaplo.push(e); letre.push(e);
    });
    if (!letre.length) return { ok: false, hiba: 'Egyik napra sem foglalható: ' + (kihagyva[0] ? kihagyva[0].hiba : 'nincs ilyen nap a megadott időszakban.'), kihagyva: kihagyva };
    S.sorozatok = S.sorozatok || [];
    S.sorozatok.push(sor);
    return { ok: true, sorozat: sor, letrehozva: letre.length, kihagyva: kihagyva };
  }
  function sorozatTorol(S, sorozatId, kulcs, maNap) {
    var sor = keres(S.sorozatok, sorozatId);
    if (!sor) return { ok: false, hiba: 'Nincs ilyen ismétlődő foglalás.' };
    if (kulcs !== 'vezeto' && sor.gazda !== kulcs) return { ok: false, hiba: 'Csak a saját ismétlődő foglalásodat mondhatod le.' };
    var db = 0;
    S.palyaNaplo = (S.palyaNaplo || []).filter(function (e) { var t = e.sorozatId === sorozatId && e.datum >= maNap; if (t) db++; return !t; });
    sor.lemondva = true;
    return { ok: true, torolve: db };
  }
  function sorozatAlkalmai(S, sorozatId, maNap) {
    return (S.palyaNaplo || []).filter(function (e) { return e.sorozatId === sorozatId && (!maNap || e.datum >= maNap); })
      .sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
  }
  /* Az ismétlődő foglalások jövőbeli alkalmai közül azok, amelyek MOST ütköznek (lezárás, karbantartás, betelt pálya,
     pihenőnap); mindegyikről EGY értesítés megy a gazdának (ugyanarról az okról nem ismétlődik). */
  function utkozesFigyelo(S, most) {
    var maNap = String(most || '').slice(0, 10), uj = [];
    (S.palyaNaplo || []).forEach(function (e) {
      if (!e.sorozatId || (maNap && e.datum < maNap)) return;
      if (gazdaTiltott(S, naploGazdaKulcs(S, e))) return; // kitiltott / törölt gazdának nincs értesítés
      var h = naploEllenorzes(S, e, e.id);
      if (!h.length) { delete e.utkozes; return; }
      e.utkozes = h;
      var p = keres(S.palyak, e.palyaId) || { nev: '?' };
      // v6 / A4b (termékgazda 5. pont): egy sor, legfeljebb VEZETO_SOR_MAX karakter; az ok (h) a foglaláson látszik (e.utkozes)
      var u = uzenetKuld(S, naploGazdaKulcs(S, e), 'utkozes', utkozesSzoveg(p.nev, e), most, 'utk:' + e.id + ':' + h[0]);
      if (u) uj.push(u);
    });
    return uj;
  }

  function utkozesSzoveg(palyaNev, e) {
    return egySor('Ütközés: ' + datumSzoveg(e.datum) + ' ' + e.kezdes + ' ', palyaNev, ' – ' + (e.nev || '?') + ' sorozata');
  }

  /* ---------- 1.2 kapcsoló: a tanítvány bármelyik oktatóhoz foglalhat, vagy csak a sajátjához ---------- */
  function aktivOktatok(S) { return (S.szemelyzet || []).filter(function (s) { return s.szerep === 'oktato' && !s.tiltva && !s.torolve; }); }
  function tanuloOktatoi(S, tanuloId) {
    var lista = aktivOktatok(S);
    if (beallitas(S, 'tanuloOktato') !== 'sajat') return lista;
    var t = keres(S.tanulok, tanuloId);
    return lista.filter(function (o) { return t && o.id === t.oktatoId; });
  }
  function tanuloOktatoJog(S, tanuloId, oktatoId) { return tanuloOktatoi(S, tanuloId).some(function (o) { return o.id === oktatoId; }); }
  /* ---------- 1.2 kapcsoló: lóbeosztás (vezető végzi, vagy az oktató a saját óráira) ---------- */
  function oraLoJog(S, kulcs, f) {
    if (kulcs === 'vezeto') return true;
    if (kulcsSzerep(kulcs) !== 'oktato' || beallitas(S, 'loBeosztas') !== 'oktato') return false;
    return !f || f.oktatoId === kulcsRef(kulcs);
  }
  /* Új óra lova: ha a kérőnek nincs joga lovat választani (pl. „vezető osztja be” módban az oktató), a kért ló
     helyett a javasolt ló kerül rá; így egy a kapcsoló átállítása előtt megnyitott űrlap sem kerüli meg a beosztást. */
  function oraLoValaszt(S, kulcs, f, kertLoId) {
    if (kertLoId && oraLoJog(S, kulcs, f)) return kertLoId;
    var j = javasoltLo(S, f, null, { beosztas: false });
    return j ? j.id : '';
  }
  function oraLoCsere(S, fid, loId, kulcs, most, indok) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen óra.' };
    if (!oraLoJog(S, kulcs, f)) return { ok: false, hiba: beallitas(S, 'loBeosztas') === 'vezeto' ? 'Ebben a lovardában a lovakat a vezető osztja be.' : 'Csak a saját órádra választhatsz lovat.' };
    if (most && mostPerc(most) >= oraKezdetPerc(f)) return { ok: false, hiba: 'Az óra már elkezdődött: a ló nem cserélhető.' };
    var uj = Object.assign({}, f, { loId: loId });
    // v6 / A2: a tiltott (pihenő, állatorvos, jelzés, plafon) lóra csak felülbírálással, okkal, naplózva; ütközésre soha
    var fb = indok ? loFelulbiralas(S, uj, kulcs, indok, most) : null;
    if (fb && !fb.ok) return fb;
    var h = foglalasEllenorzes(S, uj, f.id, { beosztas: false, felulir: !!(fb && fb.ok) });
    if (h.length) return { ok: false, hiba: h[0], hibak: h };
    if (fb && fb.naplo) { fb.naplo.foglalasId = f.id; f.loFelulbiralva = fb.naplo.id; }
    f.loId = loId;
    // v6 / B2: a kért előkészítés feladata az új lóra szól, és az érintett dolgozó értesül
    var ef = f.elokeszitesFeladatId ? keres(S.feladatok, f.elokeszitesFeladatId) : null;
    if (ef) { ef.loIdk = [loId]; feladatErtesit(S, ef, 'Lócsere, módosult a feladatod: ' + feladatLeiras(S, ef) + '.', most); }
    return { ok: true, felulbiralas: fb ? fb.naplo || null : null };
  }

  /* ---------- 1.1 tagok: módosítás, törlés, tiltás, tiltás visszavonása (a vezető / admin) ----------
     ADATVÉDELEM (a megrendelő döntése): a tag-lista egyetlen mezője sem utal arra, hogy valaki MÁSIK lovardában is tag.
     Ezért a kapcsolati adat is CSAK a saját lovarda nyilvántartásából jön (a személy közös adatából soha). */
  function lovardaAdat(T, lovardaId) { var lv = keres(T.lovardak, lovardaId); return lv ? lv.adat : null; }
  function tagHelyiRekord(A, tg) {
    if (!A) return null;
    if (['oktato', 'lovasz', 'apolo', 'munkalovas'].indexOf(tg.szerep) >= 0) return keres(A.szemelyzet, tg.ref);
    if (['tanulo', 'szulo', 'gyerek'].indexOf(tg.szerep) >= 0) return keres(A.tanulok, tg.ref);
    return null;
  }
  function tagokLista(T, lovardaId) {
    var A = lovardaAdat(T, lovardaId), ki = [];
    (T.szemelyek || []).forEach(function (p) {
      (p.tagsagok || []).forEach(function (tg) {
        if (tg.lovardaId !== lovardaId) return;
        var r = tagHelyiRekord(A, tg), tel = tg.telefon || '';
        if (!tel && r) tel = tg.szerep === 'szulo' ? (r.szuloTel || '') : (r.telefon || '');
        if (!tel && tg.szerep === 'berto') (A.lovak || []).forEach(function (l) { if (!tel && l.gazdaNev === tg.ref) tel = l.gazdaTel || ''; });
        ki.push({ szemelyId: p.id, nev: tg.nev || p.nev, szerep: tg.szerep, telefon: tel, email: tg.email || '', tiltva: !!tg.tiltva,
                  vezetoEdzo: !!(tg.szerep === 'oktato' && r && r.vezetoEdzo) });
      });
    });
    return ki;
  }
  function tagJog(kulcs) { return kulcs === 'vezeto' || kulcs === 'admin'; }
  function sajatTagsagok(T, lovardaId, szemelyId) {
    var p = keres(T.szemelyek, szemelyId);
    return { p: p, tg: p ? p.tagsagok.filter(function (t) { return t.lovardaId === lovardaId; }) : [] };
  }
  function bertoAtnevez(A, regi, uj) {
    if (!regi || regi === uj) return;
    (A.lovak || []).forEach(function (l) { if (l.gazdaNev === regi) l.gazdaNev = uj; });
    A.bertartok = (A.bertartok || []).map(function (n) { return n === regi ? uj : n; });
    A.tiltottBertok = (A.tiltottBertok || []).map(function (n) { return n === regi ? uj : n; });
    (A.palyaNaplo || []).forEach(function (e) { if (e.szerep === 'berto' && e.nev === regi) e.nev = uj; });
    (A.bertoKeresek || []).forEach(function (k) { if (k.gazda === regi) k.gazda = uj; });
    (A.sorozatok || []).forEach(function (s) { if (s.gazda === 'berto:' + regi) { s.gazda = 'berto:' + uj; s.minta.nev = uj; } });
    (A.uzenetek || []).forEach(function (u) { if (u.cimzett === 'berto:' + regi) u.cimzett = 'berto:' + uj; });
  }
  function tagModosit(T, lovardaId, szemelyId, adat, kulcs) {
    if (!tagJog(kulcs)) return { ok: false, hiba: 'Tagot csak a vezető módosíthat.' };
    var x = sajatTagsagok(T, lovardaId, szemelyId), A = lovardaAdat(T, lovardaId);
    if (!x.tg.length) return { ok: false, hiba: 'Nincs ilyen tag ebben a lovardában.' };
    var nev = adat.nev != null ? szovegOk(adat.nev, 60) : null, tel = adat.telefon != null ? szovegOk(adat.telefon, 30) : null;
    if (nev === '') return { ok: false, hiba: 'A név nem lehet üres.' };
    if (tel && !telefonErvenyes(tel)) return { ok: false, hiba: 'A telefonszám formája hibás.' };
    x.tg.forEach(function (tg) {
      var r = tagHelyiRekord(A, tg);
      if (nev) {
        if (tg.szerep === 'berto') { bertoAtnevez(A, tg.ref, nev); tg.ref = nev; }
        else if (r && tg.szerep !== 'szulo' && tg.szerep !== 'gyerek') { r.nev = nev; if (tg.szerep === 'tanulo') (A.foglalasok || []).forEach(function (f) { if (f.tanuloId === r.id) f.nev = nev; }); }
        else if (r && tg.szerep === 'szulo') r.szuloNev = nev;
        tg.nev = nev;
      }
      if (tel != null) {
        tg.telefon = tel;
        if (r && tg.szerep === 'szulo') r.szuloTel = tel; else if (r && tg.szerep !== 'gyerek') r.telefon = tel;
      }
      if (adat.vezetoEdzo != null && tg.szerep === 'oktato' && r) r.vezetoEdzo = !!adat.vezetoEdzo;
    });
    return { ok: true };
  }
  function helyiTiltas(A, tg, be) {
    // a gyerek-fiók tiltása csak a belépést zárja (a tanítvány-rekordot a szülő és a gyerek közösen használja)
    var r = tg.szerep === 'gyerek' ? null : tagHelyiRekord(A, tg);
    if (r) { if (be) r.tiltva = true; else delete r.tiltva; }
    if (tg.szerep === 'berto') {
      A.tiltottBertok = (A.tiltottBertok || []).filter(function (n) { return n !== tg.ref; });
      if (be) A.tiltottBertok.push(tg.ref);
    }
  }
  function mostAlap(most) { if (most) return most; var d = new Date(); return ma(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  /* Kitiltott / törölt tag: a még el nem kezdődött foglalásai és ismétlődő foglalásai lemondva (a pályát ne foglalják).
     Az oktató tanítványokkal tartott óráit NEM mondjuk le (a tanítványokat érinti): ezek a vezetőnek döntésre listázva.
     csakSzamol: semmit nem változtat, csak megszámolja (a tiltás előtti megerősítéshez). */
  function tiltottJovoLemond(A, tg, most, csakSzamol) {
    var ki = { lemondva: 0, dontesre: [] };
    if (!A) return ki;
    var mp = mostPerc(most), r = tg.szerep === 'gyerek' ? null : tagHelyiRekord(A, tg);
    if ((tg.szerep === 'tanulo' || tg.szerep === 'szulo') && r) {
      (A.foglalasok || []).forEach(function (f) {
        if (f.tanuloId !== r.id || f.allapot === 'lemondva' || oraKezdetPerc(f) <= mp) return;
        ki.lemondva++;
        if (!csakSzamol) { f.allapot = 'lemondva'; f.lemondva = most; f.lemondasOka = 'tiltas'; }
      });
    }
    var gk = tg.szerep === 'berto' ? 'berto:' + tg.ref : tg.szerep === 'oktato' && r ? 'oktato:' + r.id : null;
    if (!gk) return ki;
    var marad = (A.palyaNaplo || []).filter(function (e) {
      var t = naploGazdaKulcs(A, e) === gk && idopontPerc(e.datum, e.kezdes) > mp;
      if (t) ki.lemondva++;
      return !t;
    });
    ki.dontesre = oktatoJovoOrai(A, tg, r, mp);
    if (csakSzamol) return ki;
    A.palyaNaplo = marad;
    (A.sorozatok || []).forEach(function (s) { if (s.gazda === gk && !s.lemondva) s.lemondva = true; });
    return ki;
  }
  function oktatoJovoOrai(A, tg, r, mp) {
    if (tg.szerep !== 'oktato' || !r) return [];
    return (A.foglalasok || []).filter(function (f) { return f.oktatoId === r.id && f.allapot !== 'lemondva' && oraKezdetPerc(f) > mp; }).map(function (f) { return f.id; });
  }
  /* A tiltás (vagy törlés) hatása ELŐRE: hány jövőbeli foglalás mondódik le, és mely órák várnak a vezető döntésére.
     A válasz csak ennek a lovardának az adataiból áll (a tag más lovardai tagságáról semmit nem árul el). */
  function tiltasHatasa(T, lovardaId, szemelyId, kulcs, most) {
    if (!tagJog(kulcs)) return { ok: false, hiba: 'Tagot csak a vezető tilthat ki.' };
    var x = sajatTagsagok(T, lovardaId, szemelyId), A = lovardaAdat(T, lovardaId), m = mostAlap(most), ki = { ok: true, lemondva: 0, dontesre: [] };
    x.tg.forEach(function (tg) { var j = tiltottJovoLemond(A, tg, m, true); ki.lemondva += j.lemondva; ki.dontesre = ki.dontesre.concat(j.dontesre); });
    return ki;
  }
  function tagTilt(T, lovardaId, szemelyId, be, kulcs, most) {
    if (!tagJog(kulcs)) return { ok: false, hiba: 'Tagot csak a vezető tilthat ki.' };
    var x = sajatTagsagok(T, lovardaId, szemelyId), A = lovardaAdat(T, lovardaId);
    if (!x.tg.length) return { ok: false, hiba: 'Nincs ilyen tag ebben a lovardában.' };
    if (be && x.tg.some(function (t) { return t.szerep === 'admin'; })) return { ok: false, hiba: 'Az előfizető (admin) nem tiltható ki a saját lovardájából.' };
    var m = mostAlap(most);
    x.tg.forEach(function (tg) {
      if (be) tg.tiltva = true; else delete tg.tiltva;
      helyiTiltas(A, tg, be);
      if (be) tiltottJovoLemond(A, tg, m);
    });
    // a válasz szándékosan mindig ugyanaz (adatvédelem); a hatást a tiltasHatasa adja meg előre
    return { ok: true };
  }
  function tagTorol(T, lovardaId, szemelyId, kulcs, most) {
    if (!tagJog(kulcs)) return { ok: false, hiba: 'Tagot csak a vezető törölhet.' };
    var x = sajatTagsagok(T, lovardaId, szemelyId), A = lovardaAdat(T, lovardaId);
    if (!x.tg.length) return { ok: false, hiba: 'Nincs ilyen tag ebben a lovardában.' };
    if (x.tg.some(function (t) { return t.szerep === 'admin'; })) return { ok: false, hiba: 'Az előfizető (admin) nem törölhető.' };
    x.tg.forEach(function (tg) {
      // szülő / gyerek fiók törlése: csak a hozzáférés szűnik meg, a tanítvány (a gyerek) adatai maradnak
      if (tg.szerep === 'szulo' || tg.szerep === 'gyerek') return;
      var r = tagHelyiRekord(A, tg);
      if (r) r.torolve = true;
      helyiTiltas(A, tg, true);
      tiltottJovoLemond(A, tg, mostAlap(most));
      if (tg.szerep === 'berto') A.bertartok = (A.bertartok || []).filter(function (n) { return n !== tg.ref; });
    });
    x.p.tagsagok = x.p.tagsagok.filter(function (t) { return t.lovardaId !== lovardaId; });
    if (!x.p.tagsagok.length) T.szemelyek = T.szemelyek.filter(function (p) { return p.id !== szemelyId; });
    // a válasz szándékosan ugyanaz, akár van máshol tagsága, akár nincs (adatvédelem)
    return { ok: true };
  }
  function belepesEngedett(T, szemelyId, lovardaId) {
    var x = sajatTagsagok(T, lovardaId, szemelyId);
    return x.tg.length > 0 && !x.tg.some(function (t) { return t.tiltva; });
  }
  function szemelyAktivLovardai(T, id) { return szemelyLovardai(T, id).filter(function (lv) { return belepesEngedett(T, id, lv); }); }
  function szemelyAktivSzerepei(T, id, lovardaId) { return belepesEngedett(T, id, lovardaId) ? szemelySzerepei(T, id, lovardaId) : []; }

  /* ---------- 1.3 bértartó: takarmány a saját lóhoz (szálas, abrak, kiegészítők adaggal és időponttal) ---------- */
  function bertoTakarmanyMent(S, loId, sorok, kulcs) {
    if (!bertoJog(S, kulcs, loId)) return { ok: false, hibak: ['Csak a saját lovad takarmányát állíthatod.'] };
    var h = [], ki = [];
    (sorok || []).forEach(function (r, i) {
      var fajta = szovegOk(r.fajta, 40);
      if (!fajta && !(+r.reggel || +r.delben || +r.este)) return; // üres sor
      var n = (i + 1) + '. sor';
      if (!fajta) { h.push(n + ': add meg, mi a takarmány (pl. széna, zab, ízületvédő).'); return; }
      if (!TAKARMANY_KATEGORIAK[r.kategoria]) { h.push(fajta + ': válaszd ki, szálas, abrak vagy kiegészítő.'); return; }
      var sor = { kategoria: r.kategoria, fajta: fajta, egyseg: szovegOk(r.egyseg, 12) || 'kg' };
      var jo = true;
      ETKEZESEK.forEach(function (e) {
        var v = Number(String(r[e.kulcs] == null || r[e.kulcs] === '' ? 0 : r[e.kulcs]).replace(',', '.'));
        if (!isFinite(v) || v < 0 || v > 50) jo = false; else sor[e.kulcs] = v;
      });
      if (!jo) { h.push(fajta + ': az adag 0 és 50 közötti szám legyen.'); return; }
      if (!(sor.reggel || sor.delben || sor.este)) { h.push(fajta + ': legalább egy etetésnél adj meg adagot (mikor kapja).'); return; }
      if (r.kategoria === 'kiegeszito') {
        if (!KIEG_FAJTAK[r.kiegFajta]) { h.push(fajta + ': válaszd ki a kiegészítő fajtáját (táp, vitamin, ízületvédő, gyógyszer).'); return; }
        sor.kiegFajta = r.kiegFajta;
      }
      ki.push(sor);
    });
    if (h.length) return { ok: false, hibak: h };
    S.takarmany[loId] = ki;
    return { ok: true, sorok: ki };
  }
  /* ---------- 1.3 bértartó kérései: egyszeri (napra) vagy rendszeres; a lovász listáján pipálható ---------- */
  function bertoKeresFelvesz(S, adat, kulcs) {
    if (!bertoJog(S, kulcs, adat.loId)) return { ok: false, hiba: 'Csak a saját lovadhoz adhatsz kérést.' };
    var szoveg = szovegOk(adat.szoveg, 120);
    if (!szoveg) return { ok: false, hiba: 'Írd le a kérést (pl. takaró le, lábvédő fel a karámhoz).' };
    if (adat.ido && !idoE(adat.ido)) return { ok: false, hiba: 'Az időpont ÓÓ:PP alakú legyen.' };
    var rendszeres = !!adat.rendszeres;
    if (!datumE(adat.datum)) return { ok: false, hiba: rendszeres ? 'Add meg, mettől érvényes.' : 'Add meg, melyik napra szól.' };
    var lo = keres(S.lovak, adat.loId);
    var k = { id: kovetkezoId(S, 'bk'), loId: adat.loId, gazda: lo.gazdaNev, szoveg: szoveg, ido: adat.ido || '', rendszeres: rendszeres };
    if (rendszeres) k.tol = adat.datum; else k.datum = adat.datum;
    S.bertoKeresek = S.bertoKeresek || [];
    S.bertoKeresek.push(k);
    return { ok: true, keres: k };
  }
  function bertoKeresTorol(S, id, kulcs) {
    var k = keres(S.bertoKeresek, id);
    if (!k) return { ok: false, hiba: 'Nincs ilyen kérés.' };
    if (!bertoJog(S, kulcs, k.loId)) return { ok: false, hiba: 'Csak a saját kérésedet törölheted.' };
    S.bertoKeresek = S.bertoKeresek.filter(function (x) { return x.id !== id; });
    return { ok: true };
  }
  function napiBertoKeresek(S, datum) {
    var tiltott = S.tiltottBertok || [];
    return (S.bertoKeresek || []).filter(function (k) { return tiltott.indexOf(k.gazda) < 0 && (k.rendszeres ? (!k.tol || k.tol <= datum) : k.datum === datum); })
      .sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : 1; });
  }
  function bertoKeresAllapot(S, id, datum) { return ((S.feladatKesz || {})[datum + '|keres:' + id]) || null; }
  /* ---------- 1.3 kép a saját lóról (1 kép: az új felülírja a régit) ---------- */
  function loFotoAllit(S, loId, url, kulcs) {
    var lo = keres(S.lovak, loId);
    if (!lo) return { ok: false, hiba: 'Ismeretlen ló.' };
    if (kulcs !== 'vezeto' && !bertoJog(S, kulcs, loId)) return { ok: false, hiba: 'Csak a saját lovadról tölthetsz fel képet.' };
    if (url !== null && !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(url || ''))) return { ok: false, hiba: 'Ez nem kép.' };
    lo.foto = url;
    return { ok: true };
  }

  /* ---------- 1.4 oktató: tanítvány-adatlap, bérlet-sorszám (volt / lesz), óra utáni visszajelzés ---------- */
  function egeszsegLathato(S, tanuloId, kulcs) {
    if (kulcs === 'vezeto') return true;
    var t = keres(S.tanulok, tanuloId);
    return !!(t && kulcsSzerep(kulcs) === 'oktato' && t.oktatoId && kulcsRef(kulcs) === t.oktatoId);
  }
  function tanuloEgeszsegMent(S, tanuloId, szoveg, kulcs) {
    if (!egeszsegLathato(S, tanuloId, kulcs)) return { ok: false, hiba: 'Az egészségügyi megjegyzést csak a tanítvány saját oktatója és a vezető látja és írja.' };
    if (tanuloKiskoru(S, tanuloId) && kulcs !== 'vezeto') return { ok: false, hiba: 'Kiskorú tanítvány adatait a szülője (és a vezető) módosíthatja.' };
    keres(S.tanulok, tanuloId).egeszseg = szovegOk(szoveg, 300);
    return { ok: true };
  }
  /* A felelős oktatót csak a vezető állítja át: ettől függ, ki látja az egészségügyi megjegyzést. */
  function tanuloOktatoAllit(S, tanuloId, oktatoId, kulcs) {
    var t = keres(S.tanulok, tanuloId);
    if (!t) return { ok: false, hiba: 'Ismeretlen tanítvány.' };
    if ((t.oktatoId || '') === (oktatoId || '')) return { ok: true, valtozott: false };
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A felelős oktatót csak a vezető állíthatja át.' };
    var o = keres(S.szemelyzet, oktatoId);
    if (!o || o.szerep !== 'oktato' || o.tiltva || o.torolve) return { ok: false, hiba: 'Válassz oktatót.' };
    t.oktatoId = oktatoId;
    return { ok: true, valtozott: true };
  }
  function tanuloAdatlapAdat(S, tanuloId, kulcs, most) {
    var t = keres(S.tanulok, tanuloId);
    if (!t) return null;
    var orak = (S.foglalasok || []).filter(function (f) { return f.tanuloId === tanuloId && f.allapot !== 'lemondva'; })
      .sort(function (a, b) { return oraKezdetPerc(a) - oraKezdetPerc(b); });
    var megtartott = orak.filter(function (f) { return oraRendezes(S, f, most).megtartott; }).length;
    var maNap = String(most).slice(0, 10);
    var berlet = tanuloBerletei(S, tanuloId).filter(function (b) { return b.kezdet <= maNap && maNap <= b.lejarat; })[0] || null;
    var naplo = (S.edzesnaplo || []).filter(function (n) { return n.tanuloId === tanuloId; })
      .sort(function (a, b) { return a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : (a.id < b.id ? 1 : -1); }).slice(0, 5);
    var lat = egeszsegLathato(S, tanuloId, kulcs);
    return { tanulo: t, mioJar: t.kezdet || (orak[0] ? orak[0].datum : null), alkalom: megtartott,
             szulo: t.kiskoru ? gondviseloKontakt(S, t) : null,
             egeszsegLathato: lat, egeszseg: lat ? (t.egeszseg || '') : null,
             utolso5: naplo.map(function (n) { return { datum: n.datum, focel: n.focel, megjegyzes: n.megjegyzes, oktatoId: n.oktatoId }; }),
             fizetes: berlet ? 'berletes' : 'alkalmi', berlet: berlet ? berletAllas(S, berlet.id, most) : null };
  }
  /* Hányadik alkalom ez az óra a bérletből: a megtartott órák a tényleges sorszámot kapják („volt”), a még nem
     megtartottak (jövőbeli vagy rendezetlen) a tervezettet („lesz”), időrendben a megtartottak után. */
  function berletSorszamTerv(S, f, most) {
    if (!f || !f.berletId) return null;
    var b = keres(S.berletek, f.berletId), n = 0, tobbi = [], ki = null;
    berletOrai(S, f.berletId).forEach(function (x) {
      var r = oraRendezes(S, x, most);
      if (r.megtartott) { n++; if (x.id === f.id) ki = { sorszam: n, volt: true }; } else tobbi.push(x);
    });
    if (!ki) {
      var i = tobbi.map(function (x) { return x.id; }).indexOf(f.id);
      if (i < 0) return null;
      ki = { sorszam: n + i + 1, volt: false, rendezetlen: oraRendezes(S, f, most).rendezetlen };
    }
    ki.osszes = b ? b.alkalom : null; ki.tullep = !!(b && ki.sorszam > b.alkalom);
    return ki;
  }
  function visszajelzesAlap(S, f) {
    var t = keres(S.tanulok, f.tanuloId) || {};
    var n = (S.edzesnaplo || []).filter(function (x) { return x.tanuloId === f.tanuloId; }).sort(function (a, b) { return a.datum < b.datum ? 1 : -1; })[0];
    return { gyakorolt: n && n.datum === f.datum ? n.focel : (t.celok || ''), figyeljen: t.fejlesztendo || '' };
  }
  function visszajelzesSzoveg(S, f, gyakorolt, figyeljen) {
    var t = keres(S.tanulok, f.tanuloId) || {}, o = keres(S.szemelyzet, f.oktatoId) || {};
    var csere = { megszolitas: t.kiskoru ? (t.szuloNev || 'Szülő') : (t.nev || ''), nev: t.nev || '', datum: datumSzoveg(f.datum),
                  gyakorolt: gyakorolt || '–', figyeljen: figyeljen || '–', oktato: o.nev || '' };
    return String(beallitas(S, 'visszajelzesSablon')).replace(/\{(megszolitas|nev|datum|gyakorolt|figyeljen|oktato)\}/g, function (m, k) { return csere[k]; });
  }
  function visszajelzesKuld(S, fid, adat, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen óra.' };
    if (kulcs !== 'oktato:' + f.oktatoId) return { ok: false, hiba: 'Visszajelzést az óra oktatója küldhet.' };
    if (mostPerc(most) < oraVegePerc(f)) return { ok: false, hiba: 'Az óra még nem ért véget: utána küldhetsz visszajelzést.' };
    if (f.visszajelzes) return { ok: false, hiba: 'Erre az órára már ment visszajelzés.' };
    var gy = szovegOk(adat.gyakorolt, 120), fi = szovegOk(adat.figyeljen, 200);
    if (!gy) return { ok: false, hiba: 'Írd be, mit gyakoroltatok.' };
    var szoveg = szovegOk(adat.szoveg, 600) || visszajelzesSzoveg(S, f, gy, fi);
    var cimzett = fizetoKulcs(S, f);
    f.visszajelzes = { szoveg: szoveg, gyakorolt: gy, figyeljen: fi, ido: most, cimzett: cimzett };
    S.edzesnaplo = S.edzesnaplo || [];
    S.edzesnaplo.push({ id: kovetkezoId(S, 'n'), tanuloId: f.tanuloId, datum: f.datum, oktatoId: f.oktatoId, focel: gy, megjegyzes: fi, foglalasId: f.id });
    uzenetKuld(S, cimzett, 'visszajelzes', szoveg, most, 'vj:' + f.id);
    return { ok: true, cimzett: cimzett, szoveg: szoveg };
  }

  /* ---------- 1.1 munkalovas: lómozgatás rögzítése (ló a listából, mikor, mit, tapasztalat) ---------- */
  function lomozgatasRogzit(S, adat, kulcs) {
    if (!szerepJoga(kulcsSzerep(kulcs), 'lomozgatas') || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Lómozgatást a munkalovas (vagy a vezető) rögzít.' };
    var lo = keres(S.lovak, adat.loId), h = [];
    if (!lo) h.push('Válaszd ki a lovat.');
    if (!datumE(adat.datum)) h.push('Hibás dátum.');
    if (!idoE(adat.kezdes)) h.push('Add meg, mikor kezdted (ÓÓ:PP).');
    var perc = +adat.perc;
    if (!egeszE(perc, 10, 240)) h.push('Az időtartam 10 és 240 perc között legyen.');
    if (!LOMOZGATAS_FAJTAK[adat.mit]) h.push('Válaszd ki, mit csináltatok vele.');
    if (h.length) return { ok: false, hiba: h[0], hibak: h };
    if ((lo.pihenonapok || []).indexOf(adat.datum) >= 0) return { ok: false, hiba: lo.nev + ' ezen a napon pihenőnapos.' };
    var a0 = percbe(adat.kezdes), a1 = a0 + perc, utk = null;
    aktivFoglalasok(S, adat.datum).forEach(function (f) { if (!utk && f.loId === lo.id && a0 < percbe(f.kezdes) + idotartam(f) && percbe(f.kezdes) < a1) utk = lo.nev + ' ekkor órán van (' + f.kezdes + ').'; });
    var nh = loNaploUtkozes(S, lo.id, adat.datum, adat.kezdes, perc, null);
    if (!utk && nh) utk = lo.nev + ' ekkor a pályanapló szerint foglalt (' + nh.kezdes + ').';
    (S.lomozgatas || []).forEach(function (m) { if (!utk && m.loId === lo.id && m.datum === adat.datum && a0 < percbe(m.kezdes) + (+m.perc) && percbe(m.kezdes) < a1) utk = lo.nev + ' ekkor már mozgatva van (' + m.kezdes + ').'; });
    if (utk) return { ok: false, hiba: utk };
    if (lo.iskolalo) { var th = terhelesHibak(S, lo.id, adat.datum, perc); if (th.length) return { ok: false, hiba: th[0] }; }
    var m = { id: kovetkezoId(S, 'lm'), loId: lo.id, datum: adat.datum, kezdes: adat.kezdes, perc: perc, mit: adat.mit,
              megjegyzes: szovegOk(adat.megjegyzes, 300), ki: kulcs, kiNev: szovegOk(adat.kiNev, 60) };
    S.lomozgatas = S.lomozgatas || [];
    S.lomozgatas.push(m);
    return { ok: true, mozgatas: m };
  }
  /* ---------- 1.1 ápoló: melyik lóval mi volt (pipa), a neki kiosztott feladatok, a neki szánt napirend ---------- */
  function apolasPipal(S, datum, loId, tetel, kesz, ido, nev, kulcs) {
    if (!szerepJoga(kulcsSzerep(kulcs), 'apolas') || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Ápolást az ápoló vagy a lovász pipál.' };
    if (!keres(S.lovak, loId) || !(+tetel >= 0 && +tetel < APOLAS_TETELEK.length) || !datumE(datum)) return { ok: false, hiba: 'Hibás tétel.' };
    S.apolasNaplo = S.apolasNaplo || {};
    var k = datum + '|' + loId + '|' + (+tetel);
    if (kesz) S.apolasNaplo[k] = { ido: ido, nev: nev || '' }; else delete S.apolasNaplo[k];
    return { ok: true };
  }
  function apolasNap(S, datum) {
    var n = S.apolasNaplo || {};
    return (S.lovak || []).map(function (l) {
      return { lo: l, tetelek: APOLAS_TETELEK.map(function (t, i) { return { i: i, nev: t, kesz: n[datum + '|' + l.id + '|' + i] || null }; }) };
    });
  }
  /* v6 / B2: az ápoló nem lát rutin-listát; csak a neki (időponttal) kiosztott feladatokat. */
  function apoloNapiLista(S, apoloId, datum) {
    return { rutin: [], feladatok: napiFeladatok(S, datum, 'apolo:' + apoloId) };
  }
  /* Feladatot (más személynek) csak a vezető oszt ki; a lovász a saját listájára vehet fel teendőt. */
  function feladatFelvesz(S, adat, kulcs) {
    var sz = kulcsSzerep(kulcs), h = [];
    var felelos = String(adat.felelos || '');
    if (sz !== 'vezeto' && !(sz === 'lovasz' && (!felelos || felelos === kulcs))) return { ok: false, hibak: ['Feladatot csak a vezető oszt ki.'] };
    if (felelos) {
      var fs = keres(S.szemelyzet, kulcsRef(felelos));
      if (!fs || fs.szerep !== kulcsSzerep(felelos) || FELADAT_SZEREPEK.indexOf(fs.szerep) < 0 || fs.torolve) h.push('Ismeretlen címzett.');
      else if (datumE(adat.datum) && szabadsagonVan(S, fs.id, adat.datum)) h.push(fs.nev + ' ezen a napon szabadságon van.');
      else if (fs.szerep === 'apolo' && !idoE(adat.ido)) h.push('Az ápolónak időponttal adj feladatot.');
    }
    if (!FELADAT_TIPUSOK[adat.tipus]) h.push('Válassz feladatot.');
    if (!datumE(adat.datum)) h.push('Hibás dátum.');
    else if (adat.maNap && adat.datum < adat.maNap) h.push('Múltbeli napra nem vehető fel.');
    if (['karamba', 'allatorvos', 'kovacs'].indexOf(adat.tipus) >= 0 && !(adat.loIdk || []).length) h.push('Pipáld be, melyik lovakról van szó.');
    if (h.length) return { ok: false, hibak: h };
    var f = { id: kovetkezoId(S, 'fd'), datum: adat.datum, tipus: adat.tipus, ido: adat.ido || '', loIdk: (adat.loIdk || []).slice(),
              megjegyzes: szovegOk(adat.megjegyzes, 160), kesz: null, felvette: adat.felvette || '', felelos: felelos };
    if (adat.foglalasId) f.foglalasId = adat.foglalasId;
    S.feladatok.push(f);
    // v6 / B1: a vezető által kiosztott új tételről az érintett dolgozó értesítést kap
    if (sz === 'vezeto' || adat.ertesit) feladatErtesit(S, f, 'Új feladat: ' + feladatLeiras(S, f) + '.', adat.most);
    return { ok: true, feladat: f };
  }

  /* ---------- 1.5 almolás és trágyaszedés boxonként: zöld rendben, sárga esedékes, piros lejárt ---------- */
  function alomCiklus(S) { var c = beallitas(S, 'alomCiklus') || {}; return { tragya: +c.tragya || 1, csere: +c.csere || 7 }; }
  function alomUtolso(S, box, tipus) {
    var best = null;
    function jelolt(d, ido, ki) { if (!best || (d + ido) > (best.datum + best.ido)) best = { datum: d, ido: ido || '', ki: ki || '' }; }
    // csak a boxonkénti napló számít: a lovankénti „Kialmolva” trágyaszedésként kerül ide, a csere-ciklust nem nullázza
    (S.alomNaplo || []).forEach(function (a) { if (a.box === box && a.tipus === tipus) jelolt(a.datum, a.ido, a.ki); });
    return best;
  }
  function alomAllapot(S, box, tipus, maNap) {
    var c = alomCiklus(S)[tipus], u = alomUtolso(S, box, tipus);
    if (!u) return { szint: 'piros', szoveg: 'még nem volt', utolso: null, ciklus: c, nap: null };
    var n = napKulonbseg(u.datum, maNap);
    var szint = n < c ? 'zold' : n === c ? 'sarga' : 'piros';
    var sz = szint === 'zold' ? (n === 0 ? 'ma kész' : n + ' napja') : szint === 'sarga' ? 'ma esedékes' : 'lejárt ' + (n - c) + ' napja';
    return { szint: szint, szoveg: sz, utolso: u, ciklus: c, nap: n };
  }
  function alomBejegyez(S, box, tipus, datum, ido, ki) {
    S.alomNaplo = S.alomNaplo || [];
    S.alomNaplo.push({ id: kovetkezoId(S, 'an'), box: box, tipus: tipus, datum: datum, ido: ido || '', ki: ki || '' });
    if (tipus === 'csere') boxLakoja(S, box).forEach(function (l) {
      S.almolasNaplo = S.almolasNaplo || [];
      S.almolasNaplo.push({ id: kovetkezoId(S, 'al'), loId: l.id, datum: datum, ido: ido || '', alom: l.alom || (S.alomTipusok || ['Szalma'])[0], ki: ki || '' });
    });
  }
  function alomRogzit(S, box, tipus, datum, ido, ki, kulcs) {
    if (!szerepJoga(kulcsSzerep(kulcs), 'almolas') || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Almolást a lovász rögzít.' };
    if (!ALOM_TIPUSOK[tipus]) return { ok: false, hiba: 'Ismeretlen művelet.' };
    if (osszesBox(S).indexOf(box) < 0) return { ok: false, hiba: 'Nincs ilyen box.' };
    if (!datumE(datum)) return { ok: false, hiba: 'Hibás dátum.' };
    alomBejegyez(S, box, tipus, datum, ido, ki);
    return { ok: true };
  }
  /* A lovankénti „Kialmolva” gomb a napi almolás: a box TRÁGYASZEDÉSÉNEK számít, a teljes csere ciklusát nem nullázza. */
  function almolasRogzit(S, loId, datum, ido, ki, kulcs) {
    if (!szerepJoga(kulcsSzerep(kulcs), 'almolas') || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Almolást a lovász rögzít.' };
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Ismeretlen ló.' };
    if (!datumE(datum)) return { ok: false, hiba: 'Hibás dátum.' };
    var alom = l.alom || (S.alomTipusok || ['Szalma'])[0];
    S.almolasNaplo = S.almolasNaplo || [];
    S.almolasNaplo.push({ id: kovetkezoId(S, 'al'), loId: l.id, datum: datum, ido: ido || '', alom: alom, ki: ki || '' });
    if (l.box && osszesBox(S).indexOf(l.box) >= 0) alomBejegyez(S, l.box, 'tragya', datum, ido, ki);
    return { ok: true, alom: alom };
  }
  function istalloAlomAttekinto(S, maNap) {
    return (((S.istallo || {}).sorok) || []).map(function (sor) {
      return { sor: sor, boxok: boxKodok(sor).map(function (kod) {
        var lakok = boxLakoja(S, kod);
        if (!lakok.length) return { kod: kod, lakok: [], ures: true };
        return { kod: kod, lakok: lakok, tragya: alomAllapot(S, kod, 'tragya', maNap), csere: alomAllapot(S, kod, 'csere', maNap) };
      }) };
    });
  }

  /* ---------- 1.5 nap végi összegző (javaslat: 20:00): ami nincs kipipálva, arról értesítés a lovásznak ÉS a vezetőnek ---------- */
  function felelosKulcs(S, id) { var s = keres(S.szemelyzet, id); return s ? s.szerep + ':' + s.id : 'lovasz'; }

  /* ---------- v6 / A3-javítás (Szilvi 2026-12-12: „ugyanolyan szar”): az értesítés egy pillantással olvasható ----------
     A vezető összegzője legfeljebb kb. 300, a dolgozó „Ma kimaradt” üzenete legfeljebb kb. 200 karakter. A lejárt rutin és a
     kimaradt feladat csoportonként DARABSZÁMMAL (1-2 tételnél név szerint), név szerint csak az egészségügyi jelzés és a kérelem;
     a tételes lista a „Teljes napi lista” lenyitóban (vezető) és a dolgozó saját feladatlistájában marad. */
  var VEZETO_ERTESITES_MAX = 300, DOLGOZO_ERTESITES_MAX = 200, NEVVEL_MAX = 2, DOLGOZO_NEVVEL_MAX = 4, NEV_HOSSZ_MAX = 45, SURGOS_NEV_MAX = 3;
  var RUTIN_CSOPORTOK = [['etetes', 'etetés'], ['karam', 'karám'], ['egyeb', 'egyéb'], ['csere', 'almolás-csere'], ['tragya', 'trágyaszedés']];
  var DOLGOZO_CSOPORTOK = [['etetes', 'etetés'], ['karam', 'karám'], ['feladat', 'egyedi feladat'], ['keres', 'kérés'], ['egyeb', 'egyéb rutin'], ['almolas', 'almolás']];
  /* v6 / A3b: az „ebből” összegzés, ezért a box egyenként egy tétel (a lovász boxonként dolgozik); a korábbi napok rendezetlen
     órái (egy összevont kivétel-sor) is óránként számítanak. Ez adja a fej, a „Lejárt rutin: N” és a „Ma kimaradt: N” számát. */
  function tetelEgyseg(x) {
    if (x.forras === 'alom') return x.db || 1;
    if ((x.fajta === 'rutin' && (x.csoport === 'csere' || x.csoport === 'tragya')) || (x.fajta === 'ora' && x.alfajta === 'korabbi')) return x.db || 1;
    return 1;
  }
  function egysegOsszeg(l) { return l.reduce(function (s, x) { return s + tetelEgyseg(x); }, 0); }
  /* „11-i”: a dátum-szöveg záró pontja helyett „-i” (dec. 11. → dec. 11-i) */
  function datumMelleknev(datum) { return datumSzoveg(datum).replace(/\.\s*$/, '') + '-i'; }
  function alomRovid(tipus, kodok) { return ALOM_TIPUSOK[tipus] + ' ' + (kodok.length <= 3 ? kodok.join(', ') : kodok.length + ' box'); }
  /* Rutin-csoport: etetés (a takarmány-kiegészítő is), karám (ki és be), egyéb; az almolás-csere és a trágyaszedés a box-sorból jön. */
  function rutinCsoport(cim, tipus) {
    if (tipus === 'etetes' || tipus === 'kiegeszito' || /etet/i.test(cim || '')) return 'etetes';
    if (tipus === 'karamba' || /karám|boxba/i.test(cim || '')) return 'karam';
    return 'egyeb';
  }
  function rovidNev(x) { return x.length <= NEV_HOSSZ_MAX ? x : x.slice(0, NEV_HOSSZ_MAX - 1).replace(/[\s,;:–-]+$/, '') + '…'; }
  /* „etetés 6, karám 4, almolás-csere 3 box” — a box-csoportok boxban, a többi tételben számolva; üres csoport nincs a szövegben. */
  function csoportBontas(l, csoportok, boxos) {
    var db = {};
    l.forEach(function (x) { db[x.csoport] = (db[x.csoport] || 0) + (boxos.indexOf(x.csoport) >= 0 ? (x.db || 1) : 1); });
    return csoportok.filter(function (c) { return db[c[0]]; }).map(function (c) { return c[1] + ' ' + db[c[0]] + (boxos.indexOf(c[0]) >= 0 ? ' box' : ''); }).join(', ');
  }
  function dolgozoCsoport(x) {
    if (x.forras === 'alom') return 'almolas';
    if (x.forras === 'feladat') {
      if (x.tipus === 'keres') return 'keres';
      var r = rutinCsoport(x.cim, x.tipus);
      return r === 'egyeb' ? 'feladat' : r;
    }
    return rutinCsoport(x.cim);
  }
  function lovaszNapVegeSzoveg(datum, l) {
    var fej = 'Ma kimaradt (' + datumSzoveg(datum) + '): ', veg = ' Ha megvolt, pipáld ki utólag.';
    // v6 / A3c: a dolgozónál a névszerinti határ 4 tétel (a box egyenként), 5-től darabszám; ha a névsor nem fér 200 karakterbe,
    // akkor is darabszám
    var n = egysegOsszeg(l);
    if (n <= DOLGOZO_NEVVEL_MAX) {
      var nevvel = fej + n + ' tétel: ' + l.map(function (x) { return (x.ido ? x.ido + ' ' : '') + rovidNev(x.rovid || x.cim); }).join('; ') + '.' + veg;
      if (nevvel.length <= DOLGOZO_ERTESITES_MAX) return nevvel;
    }
    var cs = l.map(function (x) { return { csoport: dolgozoCsoport(x), db: x.db }; });
    return fej + n + ' tétel, ebből ' + csoportBontas(cs, DOLGOZO_CSOPORTOK, ['almolas']) + '. A tételek a ' + datumMelleknev(datum) + ' feladatlistádban.' + veg;
  }
  function napVegiOsszegzo(S, datum) {
    // v6 / A4b (termékgazda 2. pont): az átfedő etetés/karámozás (azonos csoport + időpont + felelős) egyszer számít, a rutin-sor
    // nevével; ha bármelyik példánya kész, egyik sem kimaradt
    var jel = [];
    napiRutin(S, datum).sorok.forEach(function (r) {
      jel.push({ kesz: !!r.kesz, mk: atfedoKulcs(S, atfedoCsoport(r.cim, ''), r.ido, r.lovaszId ? 'lovasz:' + r.lovaszId : ''),
                 x: { forras: 'rutin', ido: r.ido, cim: r.cim, felelos: r.lovaszId ? felelosKulcs(S, r.lovaszId) : 'lovasz' } });
    });
    napiFeladatok(S, datum).forEach(function (x) {
      if (x.csakLista) return;
      jel.push({ kesz: !!x.kesz, mk: atfedoKulcs(S, atfedoCsoport(x.cim, x.tipus || ''), x.ido, x.felelos || ''),
                 x: { forras: 'feladat', ido: x.ido, cim: x.cim, felelos: x.felelos || 'lovasz', kulcs: x.kulcs, tipus: x.tipus || '' } });
    });
    var ki = atfedoOsszevon(jel).filter(function (j) { return !j.kesz; }).map(function (j) { return j.x; });
    // a box-almolás: ami aznap estére nem zöld (esedékes vagy lejárt), az egy-egy sorként kerül be, boxonként felsorolva
    var att = istalloAlomAttekinto(S, datum);
    ['csere', 'tragya'].forEach(function (tipus) {
      var b = [];
      att.forEach(function (s) { s.boxok.forEach(function (x) { if (!x.ures && x[tipus].szint !== 'zold') b.push(x); }); });
      if (!b.length) return;
      ki.push({ forras: 'alom', ido: '', felelos: 'lovasz', kulcs: 'alom:' + tipus + ':' + b.map(function (x) { return x.kod; }).join(','),
                tipus: tipus, db: b.length, rovid: alomRovid(tipus, b.map(function (x) { return x.kod; })),
                cim: ALOM_TIPUSOK[tipus] + ': ' + b.map(function (x) { return x.kod + ' ' + x[tipus].szoveg; }).join(', ') });
    });
    return ki;
  }
  function napVegiErtesites(S, datum, most) {
    S.napVegeKuldve = S.napVegeKuldve || {};
    if (S.napVegeKuldve[datum] || !datumE(datum)) return [];
    if (mostPerc(most) < idopontPerc(datum, beallitas(S, 'napVegeIdo'))) return [];
    var lista = napVegiOsszegzo(S, datum), uj = [];
    S.napVegeKuldve[datum] = most;
    // v6 / A4 (Szilvi TG 263): a vezető NEM kap nap végi összegzőt; neki a vezetoErtesitesFigyelo küld egy-egy sort, amikor a baj
    // történik. Ez a függvény már csak a dolgozói „Ma kimaradt” saját emlékeztetőt küldi.
    var cs = {};
    lista.forEach(function (x) { (cs[x.felelos] = cs[x.felelos] || []).push(x); });
    Object.keys(cs).forEach(function (c) {
      // v6 / A3-javítás: csoportonkénti darabszám (1-2 tételnél név szerint); a tételek a dolgozó saját feladatlistájában
      var v = uzenetKuld(S, c, 'napvege', lovaszNapVegeSzoveg(datum, cs[c]), most, 'napvege:' + datum + ':' + c);
      if (v) uj.push(v);
    });
    return uj;
  }

  /* =================== v6 / A4: vezetői egy soros értesítések (Szilvi TG 263, 2026-12-12: „nem kell összegző, csak arról
     legyen értesítés ami baj vagy nem történt meg, röviden, tömören”). A nap végi vezetői összegző megszűnt. Minden sor:
     mi + ki/mi + mikor, legfeljebb VEZETO_SOR_MAX karakter, egyszer küldve (dedup kulcs), és ha a baj később rendeződik,
     az értesítés „rendezve” jelölést kap (u.rendezve = időpont), nem tűnik el.
     Időzített rész (vezetoErtesitesFigyelo, a demóban minden megjelenítéskor): elmaradt rutin és határidős feladat (határidő +
     routine_grace_minutes), box-almolás (naponta egy sor az ÚJ lejárókról), rendezetlen óra (óra vége + settlement_grace_hours).
     Azonnali rész: egészségügyi / sürgős jelzés (jelzesErtesites), szabadság-kérelem (szabadsagKer), óra-átadás (atadasIndit,
     atadasLejar). A figyelő ELSŐ futása alapállapotot vesz fel (ami addigra már lejárt, azt ismertnek veszi, nem küldi): a demó
     betöltésekor így csak a minta saját értesítései látszanak, utána minden új baj egy sort ad. =================== */
  var VEZETO_SOR_MAX = 100;
  function rovidit(x, max) { x = String(x || ''); return x.length <= max ? x : x.slice(0, Math.max(1, max - 1)).replace(/[\s,;:–-]+$/, '') + '…'; }
  // a sor elejét és végét (név) megtartja, a középső részt (tétel neve) rövidíti, hogy az egész ≤ VEZETO_SOR_MAX legyen
  function egySor(eleje, kozep, vege) {
    var hely = VEZETO_SOR_MAX - eleje.length - vege.length;
    return eleje + rovidit(kozep, hely) + vege;
  }
  function vezetoErtesit(S, tipus, szoveg, ido, dedup, ref, surgos) {
    var u = uzenetKuld(S, 'vezeto', tipus, rovidit(String(szoveg).replace(/\s*\n\s*/g, ' '), VEZETO_SOR_MAX), ido, dedup);
    if (u) { if (ref) u.ref = ref; if (surgos) u.surgos = true; }
    return u;
  }
  function percIdo(perc) { return percIdopont(perc).replace(' ', 'T'); }
  // a felelős neve: a sorhoz rendelt dolgozó, különben a lovarda lovásza (ha egy van), különben „lovász”
  function felelosNev(S, kulcs) {
    if (kulcs) { var s = keres(S.szemelyzet, kulcsRef(kulcs) || kulcs); if (s) return s.nev; }
    var l = (S.szemelyzet || []).filter(function (x) { return x.szerep === 'lovasz' && !x.torolve; });
    return l.length ? l[0].nev : 'lovász';
  }
  /* v6 / A4b (termékgazda 2. pont): átfedő tételek. Ugyanaz az esemény kétszer szerepelhet (rutin-sor „18:00 Esti etetés” és
     napi feladat „18:00 Etetés – este”). Azonos csoport + azonos időpont + azonos felelős = EGY tétel, a rutin-sor (az első) nevével;
     kész, ha bármelyik példánya kész. Csak az etetés és a karámozás von össze: a kiegészítő (gyógyszer, ízületvédő) és az egyedi
     feladat soha, mert azok külön teendők akkor is, ha egy időpontra esnek. */
  function atfedoCsoport(cim, tipus) {
    if (tipus === 'etetes' || (!tipus && /etet/i.test(cim || ''))) return 'etetes';
    if (tipus === 'karamba' || (!tipus && /karám|boxba/i.test(cim || ''))) return 'karam';
    return '';
  }
  function atfedoKulcs(S, csoport, ido, felelos) { return csoport && ido ? csoport + '|' + ido + '|' + felelosNev(S, felelos) : ''; }
  function atfedoOsszevon(l) {
    var ki = [], elso = {};
    l.forEach(function (t) {
      if (t.mk && elso[t.mk]) { var e = elso[t.mk]; e.kesz = e.kesz || t.kesz; (e.tarsak = e.tarsak || []).push(t.kulcs || (t.x && t.x.kulcs) || ''); return; }
      if (t.mk) elso[t.mk] = t;
      ki.push(t);
    });
    return ki;
  }
  /* Egy nap határidős tételei: a lovász napi rutin-listája és a napi feladatok (etetés, kiegészítő, karámozás, karbantartás,
     bértartói kérés, kiosztott egyedi feladat), időponttal. A box-almolás külön (box-szintű) figyelést kap. */
  function hataridosTetelek(S, datum) {
    var ki = [];
    napiRutin(S, datum).sorok.forEach(function (r) {
      if (!r.ido) return;
      var fk = r.lovaszId ? 'lovasz:' + r.lovaszId : '';
      ki.push({ kulcs: 'r:' + r.id, ido: r.ido, cim: r.cim, kesz: !!r.kesz, nev: felelosNev(S, fk), mk: atfedoKulcs(S, atfedoCsoport(r.cim, ''), r.ido, fk) });
    });
    napiFeladatok(S, datum).forEach(function (x) {
      if (!x.ido || x.csakLista) return;
      ki.push({ kulcs: 'f:' + x.kulcs, ido: x.ido, cim: x.cim, kesz: !!x.kesz, nev: felelosNev(S, x.felelos || ''),
                mk: atfedoKulcs(S, atfedoCsoport(x.cim, x.tipus || ''), x.ido, x.felelos || '') });
    });
    return atfedoOsszevon(ki);
  }
  function elmaradtSzoveg(t) { return egySor('Nem történt meg: ' + t.ido + ' ', t.cim, ' (' + t.nev + ')'); }
  /* v6 / A4b (termékgazda 1. pont, zaj-korlát): felelősönként naponta az első ELMARADT_KULON_MAX elmaradt tétel külön sor, a
     továbbiak EGY futó sorban („Lovász Sanyi: még 5 tétel nem történt meg ma”): a szám nő, a sor frissül (szöveg, időpont,
     olvasatlan), nem új kártya. A szám a futó sor még nyitott tételei; ha mind kész, a sor „rendezve”. A tételek a Feladatok nézetben. */
  var ELMARADT_KULON_MAX = 3;
  function elmaradtRef(d, t) { return { fajta: 'tetel', datum: d, kulcs: t.kulcs, nev: t.nev }; }
  function tobbNyitott(S, r) {
    var tl = hataridosTetelek(S, r.datum);
    return r.kulcsok.filter(function (k) { return !tl.some(function (t) { return t.kulcs === k && t.kesz; }); }).length;
  }
  function tobbSzoveg(S, r, maNap) {
    var n = tobbNyitott(S, r) || r.kulcsok.length;
    return egySor('', r.nev, ': még ' + n + ' tétel nem történt meg ' + (r.datum === maNap ? 'ma' : '(' + datumSzoveg(r.datum) + ')'));
  }
  function elmaradtErtesit(S, d, t, hat, maNap) {
    var kulon = (S.uzenetek || []).filter(function (u) { return u.cimzett === 'vezeto' && u.ref && u.ref.fajta === 'tetel' && u.ref.datum === d && u.ref.nev === t.nev; }).length;
    var k = 'elm:' + d + ':' + t.kulcs;
    if (kulon < ELMARADT_KULON_MAX) return vezetoErtesit(S, 'elmaradt', elmaradtSzoveg(t), percIdo(hat), k, elmaradtRef(d, t));
    var tk = 'elmtobb:' + d + ':' + t.nev, uid = S.uzenetDedup[tk], u = uid ? keres(S.uzenetek, uid) : null;
    if (!u) {
      var ref = { fajta: 'tobb', datum: d, nev: t.nev, kulcsok: [t.kulcs] };
      u = vezetoErtesit(S, 'elmaradt', tobbSzoveg(S, ref, maNap), percIdo(hat), tk, ref);
      if (!u) return null;
    } else {
      if (u.ref.kulcsok.indexOf(t.kulcs) < 0) u.ref.kulcsok.push(t.kulcs);
      u.szoveg = tobbSzoveg(S, u.ref, maNap); u.ido = percIdo(hat); u.olvasva = false; delete u.rendezve;
    }
    S.uzenetDedup[k] = u.id;
    return u;
  }
  function alomPirosak(S, nap) {
    var k = [];
    istalloAlomAttekinto(S, nap).forEach(function (s) { s.boxok.forEach(function (x) {
      if (x.ures) return;
      ['csere', 'tragya'].forEach(function (t) { if (x[t].szint === 'piros') k.push(x.kod + '|' + t); });
    }); });
    return k;
  }
  function alomSorSzoveg(l) {
    var eleje = 'Almolás lejárt: ', db = l.length, sz;
    function resz(n) { return l.slice(0, n).map(function (k) { var p = k.split('|'); return p[0] + ' ' + (p[1] === 'csere' ? 'csere' : 'trágya'); }).join(', ') + (n < db ? ', +' + (db - n) + ' box' : ''); }
    for (var n = db; n >= 1; n--) { sz = eleje + resz(n); if (sz.length <= VEZETO_SOR_MAX) return sz; }
    return eleje + db + ' box';
  }
  function oraSorResz(S, f) { return datumSzoveg(f.datum) + ' ' + f.kezdes + ' ' + (f.nev || ''); }
  function oktatoNev(S, id) { return (keres(S.szemelyzet, id) || {}).nev || 'oktató'; }
  function rendezetlenSzoveg(S, f) { return egySor('Rendezetlen óra: ', oraSorResz(S, f), ' (' + oktatoNev(S, f.oktatoId) + ')'); }
  /* A már kiküldött értesítés rendeződött-e (utólagos pipálás, rendbe tett box, lezárt jelzés, elbírált kérelem, rendezett óra). */
  function ertesitesRendezett(S, u, most) {
    var r = u.ref || {};
    if (r.fajta === 'tetel') return hataridosTetelek(S, r.datum).some(function (t) { return t.kulcs === r.kulcs && t.kesz; });
    if (r.fajta === 'tobb') return tobbNyitott(S, r) === 0;
    if (r.fajta === 'kontroll') { var kk = keres(S.kezelesNaplo, r.id); return !kk || !!kk.kontrollMegvolt; }
    if (r.fajta === 'kontrolltobb') return kontrollTobbNyitott(S, r) === 0;
    if (r.fajta === 'alom') { var p = alomPirosak(S, String(most).slice(0, 10)); return r.boxok.every(function (k) { return p.indexOf(k) < 0; }); }
    if (r.fajta === 'jelzes') { var j = keres(S.jelzesek, r.id); return !j || j.allapot !== 'nyitott'; }
    if (r.fajta === 'szabadsag') { var x = keres(S.szabadsagok, r.id); return !x || x.allapot !== 'fuggo'; }
    if (r.fajta === 'atadas') { var a = keres(S.atadasok, r.id); return !a || a.allapot !== 'nyitott'; }
    if (r.fajta === 'ora') { var f = keres(S.foglalasok, r.id); return !f || f.allapot === 'lemondva' || !oraRendezes(S, f, most).rendezetlen; }
    return false;
  }
  function vezetoErtesitesFigyelo(S, most) {
    if (!most || !datumE(String(most).slice(0, 10))) return [];
    var mp = mostPerc(most), ma2 = String(most).slice(0, 10), uj = [];
    var F = S.vezetoFigyelo, elso = !F;
    if (elso) F = S.vezetoFigyelo = { kezdet: most, utolso: most, ismert: {}, alom: {} };
    S.uzenetDedup = S.uzenetDedup || {};
    function ismertE(k) { return !!(F.ismert[k] || S.uzenetDedup[k]); }
    // 1. elmaradt rutin / határidős feladat: a legutóbbi futás előtti naptól máig (legfeljebb 14 nap visszamenőleg)
    var grace = +beallitas(S, 'routine_grace_minutes') || 0;
    var tol = String(F.utolso).slice(0, 10) < ma2 ? napHozzaad(String(F.utolso).slice(0, 10), -1) : napHozzaad(ma2, -1);
    if (napKulonbseg(tol, ma2) > 14) tol = napHozzaad(ma2, -14);
    for (var d = tol; d <= ma2; d = napHozzaad(d, 1)) {
      hataridosTetelek(S, d).map(function (t) { return { t: t, hat: idopontPerc(d, t.ido) + grace }; })
        .sort(function (a, b) { return a.hat - b.hat; }).forEach(function (o) {
        var t = o.t, hat = o.hat, k = 'elm:' + d + ':' + t.kulcs;
        if (t.kesz || hat > mp || ismertE(k)) return;
        if (elso) { F.ismert[k] = most; return; }
        var u = elmaradtErtesit(S, d, t, hat, ma2);
        if (u && uj.indexOf(u) < 0) uj.push(u);
      });
    }
    // 2. box-almolás: naponta egy sor az új (eddig nem jelzett) lejárókról; a rendbe tett box kikerül az ismertek közül
    var pir = alomPirosak(S, ma2);
    Object.keys(F.alom).forEach(function (k) { if (pir.indexOf(k) < 0) delete F.alom[k]; });
    var ujBox = pir.filter(function (k) { return !F.alom[k]; });
    if (elso) ujBox.forEach(function (k) { F.alom[k] = most; });
    else if (ujBox.length && !S.uzenetDedup['alom:' + ma2]) {
      var ua = vezetoErtesit(S, 'almolas', alomSorSzoveg(ujBox), most, 'alom:' + ma2, { fajta: 'alom', boxok: ujBox });
      if (ua) { uj.push(ua); ujBox.forEach(function (k) { F.alom[k] = most; }); }
    }
    // 3. rendezetlen óra: az óra vége + türelmi idő után egyszer
    var og = (+beallitas(S, 'settlement_grace_hours') || 0) * 60;
    (S.foglalasok || []).forEach(function (f) {
      if (f.allapot === 'lemondva' || f.datum > ma2) return;
      var hat = oraVegePerc(f) + og, k = 'rend:' + f.id;
      if (hat > mp || ismertE(k) || !oraRendezes(S, f, most).rendezetlen) return;
      if (elso) { F.ismert[k] = most; return; }
      var u = vezetoErtesit(S, 'rendezetlen', rendezetlenSzoveg(S, f), percIdo(hat), k, { fajta: 'ora', id: f.id });
      if (u) uj.push(u);
    });
    // 3b. 3. ütem / C: esedékes kezelési kontroll (az esedékesség napján vagy később, egyszer; felelősönként a zaj-korlát)
    (S.kezelesNaplo || []).slice().sort(function (a, b) { return a.kontroll < b.kontroll ? -1 : a.kontroll > b.kontroll ? 1 : (a.id < b.id ? -1 : 1); }).forEach(function (k) {
      var kk = 'kont:' + k.id;
      if (!kontrollNyitott(S, ma2, k) || ismertE(kk)) return;
      if (elso) { F.ismert[kk] = most; return; }
      var u = kontrollErtesit(S, k, ma2, most);
      if (u && uj.indexOf(u) < 0) uj.push(u);
    });
    // 4. a már kiküldött, még nyitott értesítések: rendeződtek-e közben (a futó „még N tétel” sor száma és napja is frissül)
    (S.uzenetek || []).forEach(function (u) {
      if (u.cimzett !== 'vezeto' || !u.ref || u.rendezve) return;
      if (u.ref.fajta === 'tobb') u.szoveg = tobbSzoveg(S, u.ref, ma2);
      if (u.ref.fajta === 'kontrolltobb') u.szoveg = kontrollTobbSzoveg(S, u.ref, ma2);
      if (ertesitesRendezett(S, u, most)) u.rendezve = most;
    });
    F.utolso = most;
    return uj;
  }
  /* Egészségügyi jelzés (Sántít, Nem evett, Sérülés, Kólika gyanú) vagy bármilyen sürgős jelzés: azonnal egy sor a vezetőnek.
     A vezető saját jelzéséről nincs értesítés. */
  function jelzesErtesites(S, j, most) {
    if (!j || kulcsSzerep(j.kuldo) === 'vezeto' || j.allapot !== 'nyitott') return null;
    var surgos = j.surgosseg === 'sürgős';
    if (!surgos && EGESZSEGUGYI_JELZESEK.indexOf(j.tipus) < 0) return null;
    var l = keres(S.lovak, j.loId);
    return vezetoErtesit(S, 'jelzes', egySor((l ? l.nev + ': ' : ''), j.tipus + (surgos ? ' (sürgős)' : ''), ' – jelezte ' + (j.kuldoNev || '?')),
                         most || j.ido || '', 'jel:' + j.id, { fajta: 'jelzes', id: j.id }, surgos);
  }
  function szabadsagErtesites(S, sz, most) {
    var s = keres(S.szemelyzet, szabadsagSzemely(sz)) || {};
    return vezetoErtesit(S, 'kerelem', 'Szabadság-kérelem: ' + (s.nev || '?') + ', ' + datumSzoveg(sz.datum) + (sz.ig ? '–' + datumSzoveg(sz.ig) : ''),
                         most || '', 'ker:' + sz.id, { fajta: 'szabadsag', id: sz.id });
  }

  /* =================== v6 (2. ütem, A blokk): A1 szülői (gondviselői) fiók, A2 csak a szabad lovak a ló-választóban,
     A3 nap végi összegző csak kivételről. Minden lovardánként külön (S = egy lovarda adata). =================== */

  /* ---------- A1 gondviselő: egy szülő alatt több gyerek (tanulo.gondviseloId, 1:N) ----------
     A szülő a gyerek nevében a 'szulo:<gyerek id>' kulccsal jár el (ugyanaz, mint eddig: igazolás, fizetés, értesítés);
     a szülő fiókja a gondviselőhöz kötődik, és onnan gyerekenként választ. A gyerek saját fiókja csak olvasó. */
  function gondviselo(S, gid) { return keres(S.gondviselok, gid); }
  function tanuloGondviseloje(S, tid) { var t = keres(S.tanulok, tid); return t && t.gondviseloId ? keres(S.gondviselok, t.gondviseloId) : null; }
  function gondviseloGyerekei(S, gid) {
    if (!gid) return [];
    return (S.tanulok || []).filter(function (t) { return t.gondviseloId === gid && t.kiskoru && !t.torolve; });
  }
  /* A szülő tagságának hivatkozása: a gondviselő azonosítója, vagy (régi adatnál) az egyik gyereke. */
  function szuloGondviseloId(S, ref) {
    if (keres(S.gondviselok, ref)) return ref;
    var t = keres(S.tanulok, ref);
    return t && t.gondviseloId ? t.gondviseloId : '';
  }
  /* Ugyanazzal a telefonszámmal (ennek híján névvel) már ismert gondviselő újra felhasználva: így lesz egy szülőnek több gyereke. */
  function gondviseloFelvesz(S, adat) {
    S.gondviselok = S.gondviselok || [];
    var nev = szovegOk(adat.nev, 60), tel = telefonNormal(adat.telefon);
    var g = S.gondviselok.filter(function (x) { return tel ? telefonNormal(x.telefon) === tel : (!!nev && x.nev === nev); })[0];
    if (g) return g;
    g = { id: kovetkezoId(S, 'g'), nev: nev || 'Szülő', telefon: String(adat.telefon || '').trim(), email: String(adat.email || '').trim() };
    S.gondviselok.push(g);
    return g;
  }
  /* A vezető (és a saját oktató) a tanítvány adatlapján a gondviselő elérhetőségét látja: vészhelyzeti kontakt. */
  function gondviseloKontakt(S, t) {
    var g = t && t.gondviseloId ? keres(S.gondviselok, t.gondviseloId) : null;
    if (g) return { id: g.id, nev: g.nev || '', telefon: g.telefon || '', email: g.email || '' };
    return { id: '', nev: (t && t.szuloNev) || '', telefon: (t && t.szuloTel) || '', email: '' };
  }
  /* 18 év alatt kötelező a gondviselő: ezek a kiskorúak hiányosak. */
  function gondviseloNelkuliKiskoruak(S) {
    return (S.tanulok || []).filter(function (t) { return t.kiskoru && !t.torolve && !keres(S.gondviselok, t.gondviseloId); });
  }
  /* Kiskorúnak jelölés (a vezető): gondviselő nélkül NEM menthető. adat: { gondviseloId } vagy { nev, telefon, email }. */
  function tanuloKiskoruJelol(S, tid, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Kiskorúnak a vezető jelölheti a tanítványt.' };
    var t = keres(S.tanulok, tid);
    if (!t || t.torolve) return { ok: false, hiba: 'Ismeretlen tanítvány.' };
    var g = adat && adat.gondviseloId ? keres(S.gondviselok, adat.gondviseloId) : null;
    if (!g) {
      if (!adat || !String(adat.nev || '').trim()) return { ok: false, hiba: '18 év alatt kötelező a gondviselő: add meg a nevét.' };
      if (!telefonErvenyes(adat.telefon)) return { ok: false, hiba: '18 év alatt kötelező a gondviselő: add meg a telefonszámát (vészhelyzeti kontakt).' };
      g = gondviseloFelvesz(S, adat);
    }
    t.kiskoru = true; t.gondviseloId = g.id; t.szuloNev = g.nev; t.szuloTel = g.telefon;
    return { ok: true, gondviselo: g };
  }
  /* Ki intézheti a tanítvány óráit (foglalás, lemondás): felnőttnél a tanítvány, kiskorúnál CSAK a szülője.
     A gyerek fiókja csak olvasó. */
  function tanuloNevebenJog(S, kulcs, tid) {
    var t = keres(S.tanulok, tid);
    if (!t || t.tiltva || t.torolve) return false;
    var sz = kulcsSzerep(kulcs), ref = kulcsRef(kulcs);
    if (sz === 'tanulo') return ref === tid && !t.kiskoru;
    if (sz === 'szulo') return !!t.kiskoru && (ref === tid || (!!t.gondviseloId && szuloGondviseloId(S, ref) === t.gondviseloId));
    return false;
  }
  function nevebenHiba(S, kulcs, tid, mit) {
    if (kulcsSzerep(kulcs) === 'gyerek') return 'A gyerek fiókja csak olvasó: ' + mit + ' a szülő intézi.';
    return tanuloKiskoru(S, tid) ? 'Kiskorú tanítványnál ' + mit + ' a szülő intézi.' : 'Csak a saját órádat intézheted.';
  }
  /* Foglalás a tanítvány (kiskorúnál a szülő) felületéről: az oktató beosztásához kötött; a lovat a rendszer osztja be
     (csak szabad, nem tiltott ló, felülbírálás nélkül). */
  function tanuloFoglal(S, adat, kulcs, most) {
    if (!tanuloNevebenJog(S, kulcs, adat.tanuloId)) return { ok: false, hibak: [nevebenHiba(S, kulcs, adat.tanuloId, 'a foglalást')] };
    var tan = keres(S.tanulok, adat.tanuloId), tip = ORATIPUSOK[adat.tipus];
    if (!tip) return { ok: false, hibak: ['Ismeretlen óratípus.'] };
    var f = { datum: adat.datum, kezdes: adat.kezdes, tipus: adat.tipus, oktatoId: adat.oktatoId, palyaId: tip.alapPalya, tanuloId: tan.id };
    if (!tanuloOktatoJog(S, tan.id, f.oktatoId)) return { ok: false, hibak: ['Ebben a lovardában csak a saját oktatódhoz foglalhatsz.'] };
    var jl = javasoltLo(S, f);
    if (!jl) return { ok: false, hibak: ['Erre az időpontra már nincs szabad ló.'] };
    f.loId = jl.id;
    var h = foglalasEllenorzes(S, f);
    if (h.length) return { ok: false, hibak: h };
    f.id = kovetkezoId(S, 'f'); f.nev = tan.nev; f.telefon = tan.telefon; f.szint = adat.szint || tan.szint; f.megjegyzes = szovegOk(adat.megjegyzes, 200);
    f.allapot = 'aktiv'; f.letrehozva = most; f.foglalta = kulcs;
    f.kiegeszitok = kiegeszitokNormal(adat.kiegeszitok || []); f.ar = null; f.fizetes = null;
    var b = alkalmasBerlet(S, tan.id, f.datum, f.tipus, most);
    f.fizetesMod = b ? 'berlet' : 'alkalmi'; f.berletId = b ? b.id : null; f.igazolas = {}; f.fizetesIgazolas = {};
    // v6 / B2: ha a tanítvány kérheti, és a lovarda kínálja: maga szerel, vagy előkészítik (feladat az ápolónak / lovásznak)
    if (adat.elokeszites === 'kerem' && !elokeszitesValaszthato(S, tan.id)) return { ok: false, hibak: ['Ebben a lovardában (vagy ennek a tanítványnak) a ló előkészítése nem kérhető.'] };
    S.foglalasok.push(f);
    if (elokeszitesValaszthato(S, tan.id)) { f.elokeszites = adat.elokeszites === 'kerem' ? 'kerem' : 'sajat'; if (f.elokeszites === 'kerem') elokeszitesFeladat(S, f, most); }
    return { ok: true, foglalas: f };
  }
  /* v6 / A-utánpótlás: lemondási határidő (lovardánként, alap 24 óra az óra kezdete előtt). A határidőn belül is lemondható
     (az óra kezdetéig), de a bérlet-alkalom fogy (alkalmi óránál az óradíj jár); ezt a tanítvány / szülő a lemondás ELŐTT látja.
     Az óra kezdete után nem mondható le, csak rendezhető (változatlan). */
  function lemondasiHatarido(S, f) {
    var ora = beallitas(S, 'lemondasiHatarOra');
    var hp = oraKezdetPerc(f) - ora * 60, d = new Date(hp * 60000);
    return { ora: ora, perc: hp, datum: d.toISOString().slice(0, 10), ido: d.toISOString().slice(11, 16) };
  }
  function lemondasFeltetel(S, f, most) {
    if (!lemondhatoE(f, most)) return { lemondhato: false, kesoi: false, szoveg: 'Az óra már elkezdődött vagy lezajlott: nem mondható le, csak rendezhető.' };
    var h = lemondasiHatarido(S, f), berlet = f.fizetesMod === 'berlet' && !!f.berletId;
    var kesoi = mostPerc(most) > h.perc;
    var hatSz = 'az óra előtt ' + h.ora + ' óra';
    if (!kesoi) return { lemondhato: true, kesoi: false, hatarOra: h.ora,
      szoveg: 'Díjmentesen lemondható ' + datumSzoveg(h.datum) + ' ' + h.ido + '-ig (' + hatSz + ').' };
    return { lemondhato: true, kesoi: true, hatarOra: h.ora, berlet: berlet,
      szoveg: 'A lemondási határidő (' + hatSz + ') lejárt: lemondhatod, de ' + (berlet ? 'a bérletből levonjuk ezt az alkalmat.' : 'az óra díját ki kell fizetni.') };
  }
  /* Lemondás a tanítvány (kiskorúnál a szülő) felületéről: az óra kezdetéig; a határidőn belül a következmény rögzül. */
  function tanuloLemond(S, fid, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen (aktív) óra ebben a lovardában.' };
    if (!tanuloNevebenJog(S, kulcs, f.tanuloId)) return { ok: false, hiba: nevebenHiba(S, kulcs, f.tanuloId, 'a lemondást') };
    var lf = lemondasFeltetel(S, f, most);
    var r = foglalasLemond(S, fid, most);
    if (r.ok) {
      f.lemondta = kulcs;
      if (lf.kesoi) { f.kesoiLemondas = true; r.kesoi = true; r.kovetkezmeny = lf.szoveg; }
      // v6 / A-tétel: alkalmi órán a késői lemondás díja rendezendő tétel („lemondási díj”), a vezető elengedheti (naplózva)
      if (lf.kesoi && !lf.berlet) r.dij = lemondasiDijFelvesz(S, f, most);
    }
    return r;
  }
  /* GDPR: a kiskorú adatait (név, telefon, egészségügyi megjegyzés) a szülő adja meg és módosítja; a vezető (az adatkezelő)
     is javíthatja, naplózva (ki, mikor, mely mezőt). Az oktató nem. */
  function gyerekAdatSzerkeszthet(S, tid, kulcs) {
    var t = keres(S.tanulok, tid);
    if (!t || !t.kiskoru || t.torolve) return false;
    if (kulcs === 'vezeto') return true;
    return kulcsSzerep(kulcs) === 'szulo' && tanuloNevebenJog(S, kulcs, tid);
  }
  var GYEREK_ADAT_MEZOK = { nev: 'név', telefon: 'telefon', egeszseg: 'egészségügyi megjegyzés' };
  function gyerekAdatMent(S, tid, adat, kulcs, most) {
    var t = keres(S.tanulok, tid);
    if (!t || !t.kiskoru || t.torolve) return { ok: false, hiba: 'Ismeretlen kiskorú tanítvány.' };
    if (!gyerekAdatSzerkeszthet(S, tid, kulcs)) return { ok: false, hiba: 'A gyerek adatait a szülője (és a vezető) módosíthatja.' };
    var nev = szovegOk(adat.nev, 60), tel = String(adat.telefon || '').trim();
    if (!nev) return { ok: false, hiba: 'A gyerek neve nem lehet üres.' };
    if (tel && !telefonErvenyes(tel)) return { ok: false, hiba: 'A telefonszám formája hibás.' };
    var uj = { nev: nev, telefon: tel };
    if (adat.egeszseg != null) uj.egeszseg = szovegOk(adat.egeszseg, 300);
    var valtozott = Object.keys(uj).filter(function (k) { return (t[k] || '') !== uj[k]; });
    Object.keys(uj).forEach(function (k) { t[k] = uj[k]; });
    (S.foglalasok || []).forEach(function (f) { if (f.tanuloId === tid) { f.nev = t.nev; f.telefon = t.telefon; } });
    var n = null;
    if (kulcs === 'vezeto' && valtozott.length) {
      S.adatModositasok = S.adatModositasok || [];
      n = { id: kovetkezoId(S, 'am'), ido: most || '', ki: kulcs, tanuloId: tid, mezok: valtozott.map(function (k) { return GYEREK_ADAT_MEZOK[k]; }) };
      S.adatModositasok.push(n);
    }
    return { ok: true, valtozott: valtozott, naplo: n };
  }
  function gyerekAdatNaplo(S, tid) { return (S.adatModositasok || []).filter(function (x) { return x.tanuloId === tid; }); }
  /* A gondviselő saját elérhetősége: a szülő (és a vezető) tartja karban; a telefon kötelező (vészhelyzeti kontakt). */
  function gondviseloMent(S, gid, adat, kulcs) {
    var g = keres(S.gondviselok, gid);
    if (!g) return { ok: false, hiba: 'Ismeretlen gondviselő.' };
    var jog = kulcs === 'vezeto' || (kulcsSzerep(kulcs) === 'szulo' && szuloGondviseloId(S, kulcsRef(kulcs)) === gid);
    if (!jog) return { ok: false, hiba: 'A gondviselő adatait a szülő maga (vagy a vezető) módosíthatja.' };
    var nev = szovegOk(adat.nev, 60), email = String(adat.email || '').trim();
    if (!nev) return { ok: false, hiba: 'A név nem lehet üres.' };
    if (!telefonErvenyes(adat.telefon)) return { ok: false, hiba: 'A vészhelyzeti elérhetőséghez érvényes telefonszám kell.' };
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, hiba: 'Az e-mail cím formája hibás.' };
    g.nev = nev; g.telefon = String(adat.telefon).trim(); g.email = email;
    gondviseloGyerekei(S, gid).forEach(function (t) { t.szuloNev = g.nev; t.szuloTel = g.telefon; });
    return { ok: true };
  }
  /* Nagykorúvá válás: a vezető egy kapcsolóval átadja a fiókot a tanulónak. A gyerek-fiók tanulói fiók lesz
     (ő foglal, lemond, igazol), a szülő ennek a gyereknek az óráit többé nem kezeli (a többi gyerekéét igen). */
  function fiokAtadas(T, lovardaId, tid, kulcs, most) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A fiókot a vezető adhatja át.' };
    var S = lovardaAdat(T, lovardaId), t = S ? keres(S.tanulok, tid) : null;
    if (!t || !t.kiskoru) return { ok: false, hiba: 'Csak kiskorú tanítvány fiókja adható át.' };
    var gid = t.gondviseloId || '';
    t.kiskoru = false; t.elozoGondviseloId = gid; t.gondviseloId = ''; t.atadva = most || '';
    var maradGyerek = gondviseloGyerekei(S, gid);
    (T.szemelyek || []).forEach(function (p) {
      p.tagsagok = (p.tagsagok || []).filter(function (tg) {
        if (tg.lovardaId !== lovardaId) return true;
        if (tg.szerep === 'gyerek' && tg.ref === tid) { tg.szerep = 'tanulo'; return true; }
        if (tg.szerep === 'szulo' && (tg.ref === tid || tg.ref === gid)) {
          if (!maradGyerek.length) return false;
          tg.ref = gid;
        }
        return true;
      });
    });
    return { ok: true, szuloMaradGyerek: maradGyerek.length };
  }
  /* Az oktató rövid visszajelzése az óra lezárásakor (nem kötelező): kiskorúnál a szülő, felnőttnél a tanítvány kapja. */
  function zarasiVisszajelzes(S, f, szoveg, kulcs, most) {
    var sz = szovegOk(szoveg, 300);
    if (!sz || kulcs !== 'oktato:' + f.oktatoId || f.zarasiVisszajelzes) return null;
    var o = keres(S.szemelyzet, f.oktatoId) || {}, cimzett = fizetoKulcs(S, f);
    f.zarasiVisszajelzes = { szoveg: sz, ido: most, cimzett: cimzett };
    uzenetKuld(S, cimzett, 'visszajelzes', (o.nev || 'Az oktató') + ' a(z) ' + datumSzoveg(f.datum) + ' ' + f.kezdes + '-i óráról: ' + sz, most, 'zvj:' + f.id);
    return f.zarasiVisszajelzes;
  }

  /* ---------- A2 ló-választó: csak a szabad ló választható; a nem választható szürkítve, okkal ----------
     Lóhoz kötött akadály: másik órára vagy saját edzésre foglalt (soha nem bírálható felül), pihenőnap, állatorvosi
     tiltás, nyitott sántaság- / sérülés- / kólika-jelzés, napi óra-plafon vagy heti nap-keret (ezeket oktató és vezető
     okkal, naplózva felülbírálhatja; a tanuló nem). */
  var LOTILTO_JELZESEK = ['Sántít', 'Sérülés', 'Kólika gyanú'];
  /* A-utánpótlás: a „Nem evett” jelzés NEM tilt, csak sárga figyelmeztetés a ló-választóban (a döntés az oktatóé). */
  var LOFIGYELMEZTETO_JELZESEK = ['Nem evett'];
  function loFigyelmeztetes(S, loId, datum) {
    var j = (S.jelzesek || []).filter(function (x) {
      return x.loId === loId && x.allapot === 'nyitott' && LOFIGYELMEZTETO_JELZESEK.indexOf(x.tipus) >= 0 && String(x.ido || '').slice(0, 10) <= datum;
    }).sort(function (a, b) { return a.ido < b.ido ? 1 : -1; })[0];
    return j ? 'étvágytalanság jelezve (' + datumSzoveg(String(j.ido).slice(0, 10)) + '), nézd meg a lovat' : '';
  }
  function loTiltoJelzese(S, loId, datum) {
    return (S.jelzesek || []).filter(function (j) {
      return j.loId === loId && j.allapot === 'nyitott' && LOTILTO_JELZESEK.indexOf(j.tipus) >= 0 && String(j.ido || '').slice(0, 10) <= datum;
    }).sort(function (a, b) { return a.ido < b.ido ? -1 : 1; })[0] || null;
  }
  function loAllatorvosiTiltasa(S, loId, datum) {
    var lo = keres(S.lovak, loId);
    return ((lo && lo.allatorvosiTiltasok) || []).filter(function (x) { return x.tol <= datum && datum <= x.ig; })[0] || null;
  }
  function loEgeszsegHibak(S, loId, datum) {
    var lo = keres(S.lovak, loId), h = [];
    if (!lo) return h;
    var at = loAllatorvosiTiltasa(S, loId, datum), j = loTiltoJelzese(S, loId, datum);
    if (at) h.push(lo.nev + ' állatorvosi tiltás alatt áll (' + (at.ok || 'állatorvosi előírás') + ', ' + datumSzoveg(at.ig) + '-ig).');
    if (j) h.push(lo.nev + ' jelzés alatt áll: ' + j.tipus.toLowerCase() + ' (' + datumSzoveg(String(j.ido).slice(0, 10)) + '), amíg a jelzést le nem zárják.');
    return h;
  }
  function allatorvosiTiltasAllit(S, loId, adat, kulcs) {
    if (!terhelesJog(S, kulcs)) return { ok: false, hiba: 'Állatorvosi tiltást a vezető és a vezető edző rögzíthet.' };
    var lo = keres(S.lovak, loId);
    if (!lo) return { ok: false, hiba: 'Ismeretlen ló.' };
    if (!datumE(adat.tol) || !datumE(adat.ig) || adat.ig < adat.tol) return { ok: false, hiba: 'Add meg, mettől meddig tart a tiltás.' };
    lo.allatorvosiTiltasok = lo.allatorvosiTiltasok || [];
    var x = { id: kovetkezoId(S, 'at'), tol: adat.tol, ig: adat.ig, ok: szovegOk(adat.ok, 120) || 'állatorvosi előírás', ki: kulcs };
    lo.allatorvosiTiltasok.push(x);
    var erintett = (S.foglalasok || []).filter(function (f) { return f.loId === loId && f.allapot !== 'lemondva' && f.datum >= x.tol && f.datum <= x.ig; }).length;
    return { ok: true, tiltas: x, erintettOrak: erintett };
  }
  function allatorvosiTiltasTorol(S, loId, id, kulcs) {
    if (!terhelesJog(S, kulcs)) return { ok: false, hiba: 'Állatorvosi tiltást a vezető és a vezető edző oldhat fel.' };
    var lo = keres(S.lovak, loId);
    if (!lo) return { ok: false, hiba: 'Ismeretlen ló.' };
    lo.allatorvosiTiltasok = (lo.allatorvosiTiltasok || []).filter(function (x) { return x.id !== id; });
    return { ok: true };
  }
  /* Egy ló akadályai az adott idősávra: [{ kod, szoveg, felulirhato }]. */
  function loAkadalyok(S, f, kiveveId) {
    var lo = keres(S.lovak, f.loId), ki = [];
    if (!lo) return ki;
    var perc = idotartam(f);
    if (!lo.iskolalo) ki.push({ kod: 'nemiskola', szoveg: 'nem iskola ló', felulirhato: false });
    aktivFoglalasok(S, f.datum, kiveveId).forEach(function (o) {
      if (o.loId === lo.id && atfed(o, f)) {
        ki.push({ kod: 'foglalt', felulirhato: false, szoveg: 'foglalt ' + o.kezdes + '–' + orara(percbe(o.kezdes) + idotartam(o)) + ': ' + (o.nev || '') + ' ' + ((ORATIPUSOK[o.tipus] || {}).nev || '').toLowerCase() });
      }
    });
    var nh = f.kezdes ? loNaploUtkozes(S, lo.id, f.datum, f.kezdes, perc, null) : null;
    if (nh) ki.push({ kod: 'foglalt', felulirhato: false, szoveg: 'foglalt ' + nh.kezdes + '–' + orara(percbe(nh.kezdes) + naploPerc(nh)) + ': ' + (nh.nev || '') + ' (saját edzés)' });
    if ((lo.pihenonapok || []).indexOf(f.datum) >= 0) ki.push({ kod: 'piheno', felulirhato: true, szoveg: 'pihenőnap' });
    var at = loAllatorvosiTiltasa(S, lo.id, f.datum);
    if (at) ki.push({ kod: 'allatorvos', felulirhato: true, szoveg: 'állatorvosi tiltás' + (at.ok ? ': ' + at.ok : '') });
    var j = loTiltoJelzese(S, lo.id, f.datum);
    if (j) ki.push({ kod: 'jelzes', felulirhato: true, szoveg: 'jelzés: ' + j.tipus.toLowerCase() + ' (' + datumSzoveg(String(j.ido).slice(0, 10)) + ')' });
    if (lo.iskolalo) {
      var max = loNapiMaxOra(lo, f.datum) * 60, eddig = loNapiPerc(S, lo.id, f.datum, kiveveId);
      if (max <= 0) ki.push({ kod: 'plafon', felulirhato: true, szoveg: 'erre a napra 0 óra a keret' });
      else if (eddig + perc > max) ki.push({ kod: 'plafon', felulirhato: true, szoveg: 'elérte a napi óra-plafont (' + (eddig / 60) + ' / ' + (max / 60) + ' óra)' });
      if (hetiNapKeretHiba(S, lo, f.datum, kiveveId)) ki.push({ kod: 'plafon', felulirhato: true, szoveg: 'elfogyott a heti nap-kerete (' + hetiMaxNapja(lo) + ' nap)' });
    }
    return ki;
  }
  /* Felülbírálni az óra oktatója (a saját óráján) és a vezető tud; a tanuló és a szülő soha. */
  function loFelulbiralhat(S, kulcs, f) {
    if (kulcs === 'vezeto') return true;
    if (kulcsSzerep(kulcs) !== 'oktato' || !szemelyzetAktiv(S, kulcs)) return false;
    return !f || !f.oktatoId || f.oktatoId === kulcsRef(kulcs);
  }
  /* A ló-választó tartalma egy idősávra: minden iskolaló, választható-e, és ha nem, miért.
     kozos: a nem lóhoz kötött hibák (oktató foglalt, pálya tele, időablak), amelyek miatt egy ló sem választható. */
  function loValasztoLista(S, f, kulcs, kiveveId) {
    var felul = loFelulbiralhat(S, kulcs, f);
    var lovak = (S.lovak || []).filter(function (l) { return l.iskolalo; }).map(function (l) {
      var g = Object.assign({}, f, { loId: l.id });
      var ak = loAkadalyok(S, g, kiveveId);
      var kemeny = foglalasEllenorzes(S, g, kiveveId, { beosztas: false, felulir: true });
      var tilto = ak.filter(function (a) { return a.felulirhato; });
      return { lo: l, akadalyok: ak, ok: ak.map(function (a) { return a.szoveg; }).join(', '), hibak: kemeny, figyelmeztetes: loFigyelmeztetes(S, l.id, f.datum), szintFigyelmeztetes: foglalasFigyelmeztetesek(S, g),
               valaszthato: !kemeny.length && !tilto.length, felulirhato: !kemeny.length && tilto.length > 0 && felul,
               szin: terhelesSzin(S, l.id, f.datum, idotartam(g), kiveveId) };
    });
    var kozos = !lovak.length ? [] : lovak[0].hibak.filter(function (h) { return lovak.every(function (x) { return x.hibak.indexOf(h) >= 0; }); });
    return { lovak: lovak, kozos: kozos, felulbiralhat: felul, valaszthatoDb: lovak.filter(function (x) { return x.valaszthato; }).length };
  }
  /* Felülbírálás: KÖTELEZŐ indokkal, naplózva (ki, mikor, melyik ló, milyen akadály, miért). Ütközést nem old fel. */
  function loFelulbiralas(S, f, kulcs, indok, most) {
    if (!loFelulbiralhat(S, kulcs, f)) return { ok: false, hiba: 'A ló tiltását csak az óra oktatója vagy a vezető bírálhatja felül.' };
    var ind = szovegOk(indok, 200);
    if (!ind) return { ok: false, hiba: 'Írd be a felülbírálás okát (naplózzuk).' };
    var kiv = f.id && keres(S.foglalasok, f.id) ? f.id : null;
    var kemeny = foglalasEllenorzes(S, f, kiv, { beosztas: false, felulir: true });
    if (kemeny.length) return { ok: false, hiba: kemeny[0], hibak: kemeny };
    var ak = loAkadalyok(S, f, kiv).filter(function (a) { return a.felulirhato; });
    if (!ak.length) return { ok: true, nemKellett: true };
    S.loFelulbiralasok = S.loFelulbiralasok || [];
    var n = { id: kovetkezoId(S, 'lf'), ido: most || '', ki: kulcs, loId: f.loId, foglalasId: f.id || '', datum: f.datum, kezdes: f.kezdes,
              akadalyok: ak.map(function (a) { return a.szoveg; }), indok: ind };
    S.loFelulbiralasok.push(n);
    return { ok: true, naplo: n };
  }

  /* ---------- A3 nap végi összegző a vezetőnek: KIZÁRÓLAG kivétel ----------
     lejárt rutin (a lovász napi listája, etetés, karámozás, almolás-csere és trágyaszedés boxonként, ha az összegző
     idejéig nincs kipipálva) · egészségügyi vagy sántaság-jelzés (nyitott) · el nem fogadott kérelem (szabadság) ·
     rendezetlen óra. Kivétel nélkül: egy sor („Minden rendben, x/y feladat kész”) vagy semmi, a vezető beállítása szerint. */
  var EGESZSEGUGYI_JELZESEK = ['Sántít', 'Nem evett', 'Sérülés', 'Kólika gyanú'];
  // v6 / A3c: a takarmány-kiegészítő (gyógyszer, ízületvédő, ásványi) kimaradása etetési kivétel, a vezetőnek látnia kell
  var RUTIN_FELADAT_TIPUSOK = ['etetes', 'karamba', 'kiegeszito'];
  function napVegiKivetelek(S, datum, most) {
    var hatar = beallitas(S, 'napVegeIdo'), m = most || (datum + 'T' + hatar), ki = [], osszes = 0, kesz = 0;
    function rutin(ido, cim, k, tipus) {
      if (ido && ido > hatar) return; // ami az összegző ideje után esedékes, az még nem lejárt
      osszes++;
      if (k) kesz++; else ki.push({ fajta: 'rutin', ido: ido || '', cim: cim, csoport: rutinCsoport(cim, tipus), db: 1, rovid: cim });
    }
    napiRutin(S, datum).sorok.forEach(function (r) { rutin(r.ido, r.cim, r.kesz, ''); });
    napiFeladatok(S, datum).forEach(function (x) { if (RUTIN_FELADAT_TIPUSOK.indexOf(x.tipus) >= 0) rutin(x.ido, x.cim, x.kesz, x.tipus); });
    var att = istalloAlomAttekinto(S, datum);
    ['csere', 'tragya'].forEach(function (tipus) {
      var b = [], van = false;
      att.forEach(function (s) { s.boxok.forEach(function (x) { if (x.ures) return; van = true; if (x[tipus].szint !== 'zold') b.push(x); }); });
      if (!van) return;
      osszes++;
      if (!b.length) { kesz++; return; }
      ki.push({ fajta: 'rutin', ido: '', csoport: tipus, db: b.length, rovid: alomRovid(tipus, b.map(function (x) { return x.kod; })),
                cim: ALOM_TIPUSOK[tipus] + ': ' + b.map(function (x) { return x.kod + ' ' + x[tipus].szoveg; }).join(', ') });
    });
    (S.jelzesek || []).forEach(function (j) {
      if (j.allapot !== 'nyitott' || EGESZSEGUGYI_JELZESEK.indexOf(j.tipus) < 0 || String(j.ido || '').slice(0, 10) > datum) return;
      var l = keres(S.lovak, j.loId);
      var surgos = j.surgosseg === 'sürgős';
      ki.push({ fajta: 'jelzes', surgos: surgos, rovid: (l ? l.nev + ': ' : '') + j.tipus + (surgos ? ' (sürgős)' : ''), ido: String(j.ido || '').slice(11, 16), cim: (l ? l.nev + ': ' : '') + j.tipus + (j.surgosseg === 'sürgős' ? ' (sürgős)' : '') + (j.szoveg ? ' – ' + j.szoveg : '') });
    });
    (S.szabadsagok || []).forEach(function (x) {
      if (x.allapot !== 'fuggo') return;
      var s = keres(S.szemelyzet, szabadsagSzemely(x)) || {};
      ki.push({ fajta: 'kerelem', alfajta: 'szabadsag', rovid: (s.nev || '?') + ' (' + datumSzoveg(x.datum) + (x.ig ? '–' + datumSzoveg(x.ig) : '') + ')', ido: '', cim: 'Szabadság-kérelem: ' + (s.nev || '?') + ', ' + datumSzoveg(x.datum) + (x.ig ? ' – ' + datumSzoveg(x.ig) : '') });
    });
    // v6 / B2: még el nem fogadott óra-átadás (tájékoztatás: a döntés nem a vezetőé, a határidő után a rendszer rendezi)
    (S.atadasok || []).forEach(function (a) {
      if (a.allapot !== 'nyitott' || String(a.letrehozva || '').slice(0, 10) > datum) return;
      var f = keres(S.foglalasok, a.foglalasId) || {};
      ki.push({ fajta: 'kerelem', alfajta: 'atadas', rovid: datumSzoveg(f.datum || '') + ' ' + (f.kezdes || '') + ' ' + (f.nev || ''), ido: '', cim: 'Óra-átadás, még senki nem vette át: ' + datumSzoveg(f.datum || '') + ' ' + (f.kezdes || '') + ' ' + (f.nev || '') });
    });
    var korabbi = 0;
    (S.foglalasok || []).forEach(function (f) {
      if (f.datum > datum) return;
      var r = oraRendezes(S, f, m);
      if (!r.rendezetlen) return;
      if (f.datum === datum) ki.push({ fajta: 'ora', alfajta: 'ma', ido: f.kezdes, cim: f.kezdes + ' ' + (f.nev || '') + ' (' + ((keres(S.szemelyzet, f.oktatoId) || {}).nev || '') + ')' });
      else korabbi++;
    });
    if (korabbi) ki.push({ fajta: 'ora', alfajta: 'korabbi', db: korabbi, ido: '', cim: 'korábbi napokról még ' + korabbi + ' óra' });
    (S.rendezendoTetelek || []).forEach(function (t) {
      if (t.allapot !== 'nyitott' || String(t.letrehozva || '').slice(0, 10) > datum) return;
      var tn = keres(S.tanulok, t.tanuloId) || {};
      ki.push({ fajta: 'ora', alfajta: 'dij', ido: '', cim: 'Lemondási díj: ' + (tn.nev || '') + ' (' + datumSzoveg(t.datum) + ' ' + t.kezdes + ')' });
    });
    return { tetelek: ki, osszes: osszes, kesz: kesz };
  }
  /* v6 / A4: a vezetői nap végi összegző (vezetoOsszegzoSzoveg, vezetoOsszegzoKuld) és a „ha nincs kivétel” beállítás megszűnt
     (Szilvi TG 263). A napVegiKivetelek a napi kivétel-lista lekérdezése maradt (mérésre), értesítést nem küld. */

  /* =================== v6 (2. ütem, B blokk): B1 feladatos rész (rutin és egyedi blokk, dolgozónkénti vezetői nézet,
     értesítés a módosításról), B2 munkalovas, ápoló, óra-átadás, ló-előkészítés, B3 szűrők és szerkesztés,
     B4 szabadság minden dolgozónak; plusz az A-tétel: lemondási díj mint rendezendő tétel. =================== */

  /* ---------- A-tétel: alkalmi óra határidőn belüli lemondásának díja = rendezendő tétel („lemondási díj”) ----------
     A tanítvány (kiskorúnál a szülő) „fizetve”, az átvevő (oktató vagy tulajdonos, a lovarda beállítása szerint) „megkaptam”;
     a kettővel rendezett. A vezető elengedheti: kötelező indokkal, naplózva (ki, mikor, miért). */
  function lemondasiDijFelvesz(S, f, most) {
    S.rendezendoTetelek = S.rendezendoTetelek || [];
    var t = { id: kovetkezoId(S, 'rt'), fajta: 'lemondasiDij', nev: 'Lemondási díj', foglalasId: f.id, tanuloId: f.tanuloId, oktatoId: f.oktatoId,
              tipus: f.tipus, datum: f.datum, kezdes: f.kezdes, fizeto: fizetoKulcs(S, f), letrehozva: most || '', allapot: 'nyitott',
              fizetve: '', megkapta: '', elengedve: null };
    S.rendezendoTetelek.push(t);
    f.lemondasiDijId = t.id;
    uzenetKuld(S, t.fizeto, 'lemondasidij', 'Lemondási díj: a(z) ' + datumSzoveg(f.datum) + ' ' + f.kezdes + '-s órát a határidőn belül mondtad le, ezért az óra díja rendezendő. Ha kifizetted, jelezd a „Fizetve” gombbal.', most);
    return t;
  }
  function dijAtvevo(S, t) { return atvevoKulcs(S, { oktatoId: t.oktatoId }); }
  function rendezendoTetelek(S, kulcs, csakNyitott) {
    return (S.rendezendoTetelek || []).filter(function (t) {
      if (csakNyitott && t.allapot !== 'nyitott') return false;
      return !kulcs || kulcs === 'vezeto' || kulcs === t.fizeto || kulcs === dijAtvevo(S, t);
    });
  }
  /* BC-utánpótlás (9.): a nyitott lemondási díj nem tiltja a foglalást, de a tanítvány kártyáján jelzés látszik (vezető, oktató). */
  function tanuloNyitottDijai(S, tid) {
    return (S.rendezendoTetelek || []).filter(function (t) { return t.tanuloId === tid && t.fajta === 'lemondasiDij' && t.allapot === 'nyitott'; });
  }
  function dijRendezes(t) { if (t.fizetve && t.megkapta && t.allapot === 'nyitott') t.allapot = 'rendezve'; }
  function dijFizetve(S, id, kulcs, most) {
    var t = keres(S.rendezendoTetelek, id);
    if (!t || t.allapot !== 'nyitott') return { ok: false, hiba: 'Nincs ilyen nyitott tétel.' };
    if (kulcs !== t.fizeto) return { ok: false, hiba: kulcsSzerep(t.fizeto) === 'szulo' ? 'A díj fizetését a szülő jelzi.' : 'A díj fizetését a tanítvány jelzi.' };
    if (!t.fizetve) t.fizetve = most || '';
    dijRendezes(t);
    return { ok: true, tetel: t };
  }
  function dijMegkaptam(S, id, kulcs, most) {
    var t = keres(S.rendezendoTetelek, id);
    if (!t || t.allapot !== 'nyitott') return { ok: false, hiba: 'Nincs ilyen nyitott tétel.' };
    if (kulcs !== dijAtvevo(S, t)) return { ok: false, hiba: 'A díj átvételét az igazolja, akinél ebben a lovardában fizetnek.' };
    if (!t.megkapta) t.megkapta = most || '';
    dijRendezes(t);
    return { ok: true, tetel: t };
  }
  function dijElenged(S, id, kulcs, indok, most) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A lemondási díjat csak a vezető engedheti el.' };
    var t = keres(S.rendezendoTetelek, id);
    if (!t || t.allapot !== 'nyitott') return { ok: false, hiba: 'Nincs ilyen nyitott tétel.' };
    var ind = szovegOk(indok, 200);
    if (!ind) return { ok: false, hiba: 'Írd be, miért engeded el a díjat (naplózzuk).' };
    t.allapot = 'elengedve'; t.elengedve = { ki: kulcs, ido: most || '', indok: ind };
    S.dijNaplo = S.dijNaplo || [];
    S.dijNaplo.push({ id: kovetkezoId(S, 'dn'), tetelId: t.id, muvelet: 'elengedve', ki: kulcs, ido: most || '', indok: ind });
    uzenetKuld(S, t.fizeto, 'lemondasidij', 'A(z) ' + datumSzoveg(t.datum) + ' ' + t.kezdes + '-s óra lemondási díját a lovarda elengedte. Nincs teendőd.', most);
    return { ok: true, tetel: t };
  }

  /* ---------- B1 feladatok két blokkban: rutin (tömör, csoportosan pipálható) és egyedi ---------- */
  var FELADAT_SZEREPEK = ['lovasz', 'apolo', 'munkalovas'];
  var RUTIN_TIPUSOK = { karamba: 'karamozas', boronalas: 'karbantartas', locsolas: 'karbantartas', etetes: 'etetes', almolas: 'almolas' };
  function feladatLeiras(S, f) {
    var lovak = (f.loIdk || []).map(function (id) { return (keres(S.lovak, id) || {}).nev; }).filter(Boolean);
    return (FELADAT_TIPUSOK[f.tipus] || f.tipus) + (lovak.length ? ' (' + lovak.join(', ') + ')' : '') + ', ' + datumSzoveg(f.datum) + (f.ido ? ' ' + f.ido : '') +
      (f.megjegyzes ? ': ' + f.megjegyzes : '');
  }
  /* Az érintett dolgozó (vagy, ha a feladat nincs személyre osztva, minden lovász) értesítést kap. */
  function feladatErtesit(S, f, szoveg, most, cimzett) {
    return uzenetKuld(S, cimzett || f.felelos || 'lovasz', 'feladat', szoveg, most || '');
  }
  /* Egy nap feladatai két blokkban. kinek: mint a napiFeladatok-nál ('lovasz:<id>' · 'apolo:<id>' · 'munkalovas:<id>' · üres = vezető).
     rutin: csoportok { kulcs, cim, kesz, osszes, tetelek }; egyedi: tételek (gazda-kérés, állatorvos, kovács, sebkezelés, egyéb ...). */
  function feladatBlokkok(S, datum, kinek) {
    var lista = napiFeladatok(S, datum, kinek), csop = {}, sorrend = [], egyedi = [];
    var kSz = String(kinek || '').split(':')[0], etn = (S.etetesNaplo || {})[datum] || {};
    function tesz(k, cim, x) { if (!csop[k]) { csop[k] = { kulcs: k, cim: cim, tetelek: [] }; sorrend.push(k); } if (x) csop[k].tetelek.push(x); return csop[k]; }
    lista.forEach(function (x) {
      var p = x.kulcs.split(':')[0];
      if (p === 'etetes') { var e = x.kulcs.split(':')[1], g = tesz(x.kulcs, x.cim.replace(' – ', ' '), x); g.osszes = x.loIdk.length; g.kesz = x.loIdk.filter(function (id) { return etn[id + '|' + e]; }).length; }
      else if (p === 'kieg') tesz('kiegeszito', 'Kiegészítők (táp, vitamin)', x);
      else if (p === 'almolas') {
        var boxok = osszesBox(S).filter(function (b) { return boxLakoja(S, b).length; });
        var ga = tesz('tragya', 'Almolás, trágyaszedés', x);
        ga.osszes = boxok.length; ga.kesz = boxok.filter(function (b) { var u = alomUtolso(S, b, 'tragya'); return u && u.datum === datum; }).length;
        ga.boxok = boxok;
      }
      else if (p === 'karamozas') tesz('karamozas', 'Karámozás', x);
      else if (p === 'karb') tesz('karbantartas', 'Pálya-karbantartás', x);
      else if (p === 'feladat' && RUTIN_TIPUSOK[x.tipus]) {
        var rk = RUTIN_TIPUSOK[x.tipus];
        tesz(rk === 'karamozas' ? 'karamozas' : rk === 'karbantartas' ? 'karbantartas' : 'egyeb-rutin', rk === 'karamozas' ? 'Karámozás' : rk === 'karbantartas' ? 'Pálya-karbantartás' : 'Egyéb rutin', x);
      }
      else egyedi.push(x);
    });
    // a vezető által összeállított napi rutin (lovász-lista); az ápoló és a munkalovas nem lát rutin-listát
    if (kSz !== 'apolo' && kSz !== 'munkalovas') {
      var ref = kSz === 'lovasz' ? kulcsRef(kinek) : '';
      var sorok = napiRutin(S, datum).sorok.filter(function (r) { return !ref || !r.lovaszId || r.lovaszId === ref; });
      if (sorok.length) {
        var gn = tesz('napirend', 'Napirend (napi rutin-lista)', null);
        gn.tetelek = sorok.map(function (r) { return { kulcs: 'rutin:' + r.id, tipus: 'napirend', ido: r.ido, cim: r.cim, kesz: r.kesz, reszlet: r.lovaszId ? (keres(S.szemelyzet, r.lovaszId) || {}).nev || '' : '' }; });
      }
    }
    var rutin = sorrend.map(function (k) {
      var g = csop[k];
      if (g.osszes == null) { g.osszes = g.tetelek.length; g.kesz = g.tetelek.filter(function (x) { return x.kesz; }).length; }
      g.ido = (g.tetelek[0] || {}).ido || '';
      g.mindKesz = g.osszes > 0 && g.kesz >= g.osszes;
      return g;
    });
    var osszes = 0, kesz = 0;
    rutin.forEach(function (g) { osszes += g.osszes; kesz += g.kesz; });
    egyedi.forEach(function (x) { osszes++; if (x.kesz) kesz++; });
    return { rutin: rutin, egyedi: egyedi, osszes: osszes, kesz: kesz };
  }
  /* Egy rutin-csoport egy mozdulattal: minden tétele kész (vagy visszavonva). ki: a pipáló azonosítója (jogot is ellenőriz). */
  function rutinCsoportPipal(S, datum, csoportKulcs, kesz, ido, nev, ki) {
    var kSz = kulcsSzerep(ki);
    if (!(ki === 'vezeto' || (szerepJoga(kSz, 'istallo-feladat') && szemelyzetAktiv(S, ki)))) return { ok: false, hiba: 'A rutin-listát a lovász (vagy a vezető) pipálja.' };
    var b = feladatBlokkok(S, datum, ki === 'vezeto' ? '' : ki), g = b.rutin.filter(function (x) { return x.kulcs === csoportKulcs; })[0];
    if (!g) return { ok: false, hiba: 'Nincs ilyen rutin-csoport ezen a napon.' };
    var db = 0;
    if (g.kulcs === 'tragya') {
      var hatra = (g.boxok || []).filter(function (bx) { var u = alomUtolso(S, bx, 'tragya'); return !(u && u.datum === datum); });
      if (kesz && hatra.length && feladatPipal(S, datum, 'alom:tragya:' + hatra.join(','), true, ido, nev, ki)) db = hatra.length;
      if (!kesz && feladatPipal(S, datum, 'alom:tragya:' + g.boxok.join(','), false, ido, nev, ki)) db = g.boxok.length;
      return { ok: true, db: db };
    }
    g.tetelek.forEach(function (x) {
      if (!!x.kesz === !!kesz) return;
      if (x.kulcs.indexOf('rutin:') === 0) { rutinPipal(S, datum, x.kulcs.slice(6), kesz, ido, nev); db++; }
      else if (feladatPipal(S, datum, x.kulcs, kesz, ido, nev, ki)) db++;
    });
    return { ok: true, db: db };
  }
  /* Vezetői nézet dolgozónként: ki mit csinál ezen a napon (kiosztott feladatok + a rá osztott rutin-sorok). */
  function dolgozoiFeladatok(S, datum) {
    var ki = [], rutin = napiRutin(S, datum).sorok;
    (S.szemelyzet || []).forEach(function (s) {
      if (FELADAT_SZEREPEK.indexOf(s.szerep) < 0 || s.torolve) return;
      var k = s.szerep + ':' + s.id;
      ki.push({ kulcs: k, szemely: s, szabadsagon: szabadsagonVan(S, s.id, datum),
                feladatok: (S.feladatok || []).filter(function (f) { return f.datum === datum && f.felelos === k; }).sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : 1; }),
                rutin: s.szerep === 'lovasz' ? rutin.filter(function (r) { return r.lovaszId === s.id; }) : [] });
    });
    ki.push({ kulcs: '', szemely: { id: '', nev: 'Bármelyik lovász (nincs személyre osztva)', szerep: 'lovasz' }, szabadsagon: false,
              feladatok: (S.feladatok || []).filter(function (f) { return f.datum === datum && !f.felelos; }).sort(function (a, b) { return (a.ido || '99') < (b.ido || '99') ? -1 : 1; }),
              rutin: rutin.filter(function (r) { return !r.lovaszId; }) });
    return ki;
  }
  /* Szerkesztés a dolgozónkénti nézetből (csak a vezető): átadás másnak, idő, megjegyzés. Az érintett(ek) értesítést kapnak. */
  function feladatModosit(S, id, adat, kulcs, most) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A feladatokat a vezető szerkeszti.' };
    var f = keres(S.feladatok, id);
    if (!f) return { ok: false, hiba: 'Nincs ilyen feladat.' };
    var uj = { felelos: adat.felelos != null ? String(adat.felelos) : f.felelos || '', ido: adat.ido != null ? String(adat.ido) : f.ido || '',
               megjegyzes: adat.megjegyzes != null ? szovegOk(adat.megjegyzes, 160) : f.megjegyzes || '' };
    if (uj.ido && !idoE(uj.ido)) return { ok: false, hiba: 'Az időpont ÓÓ:PP alakú legyen.' };
    if (uj.felelos) {
      var fs = keres(S.szemelyzet, kulcsRef(uj.felelos));
      if (!fs || fs.szerep !== kulcsSzerep(uj.felelos) || FELADAT_SZEREPEK.indexOf(fs.szerep) < 0 || fs.torolve) return { ok: false, hiba: 'Ismeretlen dolgozó.' };
      if (szabadsagonVan(S, fs.id, f.datum)) return { ok: false, hiba: fs.nev + ' ezen a napon szabadságon van.' };
      if (fs.szerep === 'apolo' && !uj.ido) return { ok: false, hiba: 'Az ápolónak időponttal adj feladatot.' };
    }
    var regi = f.felelos || '', valtozott = uj.felelos !== regi || uj.ido !== (f.ido || '') || uj.megjegyzes !== (f.megjegyzes || '');
    if (!valtozott) return { ok: true, valtozatlan: true };
    f.felelos = uj.felelos; f.ido = uj.ido; f.megjegyzes = uj.megjegyzes; f.modositva = { ki: kulcs, ido: most || '' };
    if (uj.felelos !== regi) {
      feladatErtesit(S, f, 'Ezt a feladatot a vezető másnak adta át: ' + feladatLeiras(S, f) + '.', most, regi || 'lovasz');
      feladatErtesit(S, f, 'Új feladatot kaptál: ' + feladatLeiras(S, f) + '.', most);
    } else feladatErtesit(S, f, 'Módosult a feladatod: ' + feladatLeiras(S, f) + '.', most);
    return { ok: true, feladat: f };
  }
  function feladatTorol(S, id, kulcs, most) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Feladatot a vezető töröl.' };
    var f = keres(S.feladatok, id);
    if (!f) return { ok: false, hiba: 'Nincs ilyen feladat.' };
    S.feladatok = S.feladatok.filter(function (x) { return x.id !== id; });
    feladatErtesit(S, f, 'Törölve, nem kell megcsinálni: ' + feladatLeiras(S, f) + '.', most);
    return { ok: true };
  }

  /* ---------- B2 munkalovas: rövid szöveges visszajelzés a lóról (csak ő; a többi dolgozó csak pipál) ---------- */
  function loVisszajelzesIr(S, adat, kulcs, most) {
    if (!szerepJoga(kulcsSzerep(kulcs), 'lo-visszajelzes') || kulcs === 'vezeto' || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Szöveges visszajelzést a lóról a munkalovas ír; a többi dolgozó a feladatot pipálja.' };
    var lo = keres(S.lovak, adat.loId), sz = szovegOk(adat.szoveg, 300);
    if (!lo) return { ok: false, hiba: 'Válaszd ki a lovat.' };
    if (!sz) return { ok: false, hiba: 'Írd be a visszajelzést.' };
    var s = keres(S.szemelyzet, kulcsRef(kulcs)) || {};
    var v = { id: kovetkezoId(S, 'lv'), loId: lo.id, szoveg: sz, ki: kulcs, kiNev: s.nev || '', ido: most || '', feladatId: adat.feladatId || '' };
    S.loVisszajelzesek = S.loVisszajelzesek || [];
    S.loVisszajelzesek.push(v);
    return { ok: true, visszajelzes: v };
  }
  /* A ló lapján: a munkalovas visszajelzései (a lómozgatás megjegyzéseivel együtt), a legfrissebb elöl. */
  function loVisszajelzesei(S, loId) {
    var l = (S.loVisszajelzesek || []).filter(function (v) { return v.loId === loId; }).map(function (v) { return { ido: v.ido, szoveg: v.szoveg, kiNev: v.kiNev }; });
    (S.lomozgatas || []).forEach(function (m) { if (m.loId === loId && m.megjegyzes) l.push({ ido: m.datum + 'T' + m.kezdes, szoveg: m.megjegyzes, kiNev: m.kiNev || '', mozgatas: LOMOZGATAS_FAJTAK[m.mit] || m.mit }); });
    return l.sort(function (a, b) { return a.ido < b.ido ? 1 : -1; });
  }

  /* ---------- B2 óra-átadás: az oktató lemondja, minden szabad oktató értesül, az első elfogadó kapja ----------
     A tanítvány (kiskorúnál a szülő) CSAK az átvételkor értesül (az új oktató nevével), addig nem lát lemondást.
     Ha a határidőig (lovardánként, alap 24 óra az óra kezdete előtt) senki nem veszi át: a rendszer lemondja az órát,
     a tanítványnak / szülőnek bocsánatkérő üzenetet és új időpont-ajánlatot (módosítási kérelem) küld; a vezetőhöz NEM megy
     döntésre; a bérlet-alkalom nem fogy. A csak-saját-edző szabály (F6) itt nem él: ez a lovarda döntése, nem a tanuló foglalása. */
  function atadasHatarido(S, f) {
    var ora = beallitas(S, 'atadasHatarOra'), p = oraKezdetPerc(f) - ora * 60;
    return { ora: ora, perc: p, szoveg: percIdopont(p) };
  }
  /* BC-utánpótlás (1.): ha az átadás a határidő UTÁN indul, rövid átvételi ablak jár (lovardánként, alap 2 óra); ha az óráig
     ennél kevesebb van hátra, az ablak a hátralévő idő fele. 0 órás beállításnál nincs ablak (azonnal rendezi a rendszer).
     BC3-utánpótlás (1.): az ablak legkésőbb X perccel az óra előtt zárul (lovardánként, alap 30 perc); a korábbi zárás nyer.
     Ha ez a zárás már elmúlt, nincs ablak. */
  function atadasTenylegesHatarido(S, f, most) {
    var h = atadasHatarido(S, f), mp = mostPerc(most);
    if (mp < h.perc) return { perc: h.perc, szoveg: h.szoveg, rovid: false };
    var ablak = beallitas(S, 'atadasRovidAblakOra') * 60, hatra = oraKezdetPerc(f) - mp;
    if (!(ablak > 0) || hatra <= 0) return { perc: mp, szoveg: percIdopont(mp), rovid: false };
    var p = mp + (hatra < ablak ? Math.floor(hatra / 2) : ablak), zar = oraKezdetPerc(f) - beallitas(S, 'atadasAblakZarasPerc');
    if (zar < p) p = zar;
    if (p <= mp) return { perc: mp, szoveg: percIdopont(mp), rovid: false, zarasMiatt: true };
    return { perc: p, szoveg: percIdopont(p), rovid: true, perc0: mp };
  }
  /* Szabad-e az oktató az óra idősávjában: aktív, nincs szabadságon, nincs vele átfedő órája. Üres = szabad, különben az ok. */
  function oktatoFoglaltOka(S, oktatoId, f) {
    var o = keres(S.szemelyzet, oktatoId);
    if (!o || o.szerep !== 'oktato' || o.tiltva || o.torolve) return 'nem tarthat órát';
    if (szabadsagonVan(S, oktatoId, f.datum)) return 'szabadságon van';
    var u = aktivFoglalasok(S, f.datum, f.id).filter(function (x) { return x.oktatoId === oktatoId && atfed(x, f); })[0];
    if (u) return 'ekkor órát tart (' + u.kezdes + ')';
    var nh = (S.palyaNaplo || []).filter(function (e) { return e.datum === f.datum && e.szerep === 'oktato' && e.nev === o.nev && percbe(e.kezdes) < percbe(f.kezdes) + idotartam(f) && percbe(f.kezdes) < percbe(e.kezdes) + naploPerc(e); })[0];
    if (nh) return 'ekkor saját edzése van (' + nh.kezdes + ')';
    return '';
  }
  function atadasJeloltek(S, f, kiveve) {
    return aktivOktatok(S).filter(function (o) { return o.id !== kiveve && !oktatoFoglaltOka(S, o.id, f); });
  }
  function oraSzoveg(S, f) {
    return datumSzoveg(f.datum, true) + ' ' + f.kezdes + '–' + orara(percbe(f.kezdes) + idotartam(f)) + ', ' + ((ORATIPUSOK[f.tipus] || {}).nev || '').toLowerCase() + ' óra';
  }
  function nyitottAtadas(S, fid) { return (S.atadasok || []).filter(function (a) { return a.foglalasId === fid && a.allapot === 'nyitott'; })[0] || null; }
  function oraAtadasKezd(S, fid, kulcs, most, ok) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen (aktív) óra.' };
    if (kulcs !== 'oktato:' + f.oktatoId || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Átadásra az óra oktatója teheti az órát (a vezető közvetlenül áttehet másik oktatóhoz).' };
    if (!lemondhatoE(f, most)) return { ok: false, hiba: 'Az óra már elkezdődött vagy lezajlott.' };
    if (nyitottAtadas(S, fid)) return { ok: false, hiba: 'Ez az óra már átadásra vár.' };
    return atadasIndit(S, f, most, ok, 'oktato');
  }
  /* Az átadás indítása (az oktató kérésére, vagy a szabadság elfogadásakor a rendszer). BC-utánpótlás (3.): ha egyetlen szabad
     oktató sincs, nem vár a határidőig: azonnal lemondja, bocsánatot kér és ajánlatot küld; a vezető TÁJÉKOZTATÓ értesítést kap. */
  function atadasIndit(S, f, most, ok, forras) {
    var h = atadasTenylegesHatarido(S, f, most), jel = atadasJeloltek(S, f, f.oktatoId), eredeti = keres(S.szemelyzet, f.oktatoId) || {};
    var a = { id: kovetkezoId(S, 'at'), foglalasId: f.id, eredetiOktatoId: f.oktatoId, ok: szovegOk(ok, 120), letrehozva: most || '',
              hataridoPerc: h.perc, hatarido: h.szoveg, allapot: 'nyitott', ertesitett: jel.map(function (o) { return o.id; }), forras: forras || 'oktato' };
    if (h.rovid) a.rovidAblak = true;
    S.atadasok = S.atadasok || [];
    S.atadasok.push(a);
    if (!jel.length) {
      var kn = atadasLejar(S, a, most, 'nincsJelolt');
      // v6 / A4: egy sor a vezetőnek (a tanítvány bocsánatkérést és ajánlatot kapott, a vezetőnek nincs teendője)
      if (kn) vezetoErtesit(S, 'atadas', egySor('Óra elmaradt, nincs szabad oktató: ', oraSorResz(S, f), ' (' + (eredeti.nev || 'oktató') + ')'), most, 'atel:' + a.id);
      return { ok: true, atadas: a, jeloltek: jel, lejart: kn, nincsJelolt: true };
    }
    // v6-BC4: ha az átadás már a határidő/ablak zárása után indul, azonnal rendeződik (lemondás + bocsánatkérés + ajánlat): a kollégák nem kapnak „Átvehető óra” értesítést.
    var azonnal = mostPerc(most) >= h.perc;
    if (!azonnal) jel.forEach(function (o) {
      uzenetKuld(S, 'oktato:' + o.id, 'atadas', 'Átvehető óra: ' + oraSzoveg(S, f) + ' (' + (eredeti.nev || '') + ' nem tudja megtartani' + (a.ok ? ': ' + a.ok : '') + '). Az első elfogadó kapja; határidő: ' + h.szoveg + (h.rovid ? ' (rövid átvételi ablak)' : '') + '.', most);
    });
    // v6 / A4: az oktató kérése egy sor a vezetőnek a beküldéskor (ismétlés nincs; a határidő-szabály a B2 szerint marad)
    if (!azonnal && (forras || 'oktato') === 'oktato')
      vezetoErtesit(S, 'kerelem', egySor('Óra-átadás: ' + (eredeti.nev || 'oktató') + ', ', oraSorResz(S, f), ''), most, 'ker:' + a.id, { fajta: 'atadas', id: a.id });
    var lejart = azonnal ? atadasLejar(S, a, most) : null;
    return { ok: true, atadas: a, jeloltek: jel, lejart: lejart, rovidAblak: !!h.rovid };
  }
  function oraAtadasElfogad(S, aid, kulcs, most) {
    var a = keres(S.atadasok, aid);
    if (!a) return { ok: false, hiba: 'Nincs ilyen átadás.' };
    if (a.allapot === 'atveve') return { ok: false, hiba: 'Ezt az órát már átvette: ' + ((keres(S.szemelyzet, a.atvevoId) || {}).nev || 'egy kolléga') + '.' };
    if (a.allapot !== 'nyitott') return { ok: false, hiba: 'Ez az átadás már nem aktuális.' };
    if (mostPerc(most) >= a.hataridoPerc) { atadasLejar(S, a, most); return { ok: false, hiba: 'Az átvétel határideje lejárt: az órát lemondtuk, a tanítvány új időpontot kapott.' }; }
    var id = kulcsRef(kulcs), f = keres(S.foglalasok, a.foglalasId);
    if (kulcsSzerep(kulcs) !== 'oktato' || id === a.eredetiOktatoId || !szemelyzetAktiv(S, kulcs)) return { ok: false, hiba: 'Az órát egy másik oktató veheti át.' };
    var ok = oktatoFoglaltOka(S, id, f);
    if (ok) return { ok: false, hiba: 'Nem veheted át: ' + ok + '.' };
    var uj = keres(S.szemelyzet, id), regi = keres(S.szemelyzet, a.eredetiOktatoId) || {};
    f.oktatoId = id; f.atadva = { eredeti: a.eredetiOktatoId, uj: id, ido: most || '', atadasId: a.id };
    a.allapot = 'atveve'; a.atvevoId = id; a.atveve = most || '';
    uzenetKuld(S, fizetoKulcs(S, f), 'atadas', 'Oktatóváltás: a(z) ' + oraSzoveg(S, f) + ' oktatója ' + uj.nev + ' lesz (' + (regi.nev || '') + ' helyett). Minden más változatlan.', most);
    uzenetKuld(S, 'oktato:' + a.eredetiOktatoId, 'atadas', uj.nev + ' átvette az órádat: ' + oraSzoveg(S, f) + '.', most);
    a.ertesitett.forEach(function (o) { if (o !== id) uzenetKuld(S, 'oktato:' + o, 'atadas', 'Már nem aktuális: ' + uj.nev + ' átvette ezt az órát: ' + oraSzoveg(S, f) + '.', most); });
    return { ok: true, foglalas: f, atadas: a };
  }
  /* Közvetlen áttevés másik oktatóhoz (a vezető, vagy az óra oktatója, pl. megbeszélt csere): az F6 itt nem korlátoz. */
  function oraAttesz(S, fid, ujOktatoId, kulcs, most) {
    var f = keres(S.foglalasok, fid);
    if (!f || f.allapot === 'lemondva') return { ok: false, hiba: 'Nincs ilyen (aktív) óra.' };
    if (!(kulcs === 'vezeto' || (kulcs === 'oktato:' + f.oktatoId && szemelyzetAktiv(S, kulcs)))) return { ok: false, hiba: 'Másik oktatóhoz a vezető vagy az óra oktatója teheti át.' };
    if (!lemondhatoE(f, most)) return { ok: false, hiba: 'Az óra már elkezdődött vagy lezajlott.' };
    if (ujOktatoId === f.oktatoId) return { ok: false, hiba: 'Ugyanaz az oktató.' };
    var ok = oktatoFoglaltOka(S, ujOktatoId, f);
    if (ok) return { ok: false, hiba: ((keres(S.szemelyzet, ujOktatoId) || {}).nev || 'Az oktató') + ' ' + ok + '.' };
    var regi = keres(S.szemelyzet, f.oktatoId) || {}, uj = keres(S.szemelyzet, ujOktatoId);
    var a = nyitottAtadas(S, fid);
    if (a) { a.allapot = 'atteve'; a.atvevoId = ujOktatoId; a.atveve = most || ''; }
    f.atadva = { eredeti: f.oktatoId, uj: ujOktatoId, ido: most || '', ki: kulcs };
    f.oktatoId = ujOktatoId;
    uzenetKuld(S, fizetoKulcs(S, f), 'atadas', 'Oktatóváltás: a(z) ' + oraSzoveg(S, f) + ' oktatója ' + uj.nev + ' lesz (' + (regi.nev || '') + ' helyett). Minden más változatlan.', most);
    uzenetKuld(S, 'oktato:' + ujOktatoId, 'atadas', 'Órát kaptál: ' + oraSzoveg(S, f) + ', ' + (f.nev || '') + '.', most);
    if (kulcs !== 'oktato:' + regi.id) uzenetKuld(S, 'oktato:' + regi.id, 'atadas', 'Az órádat ' + uj.nev + ' tartja: ' + oraSzoveg(S, f) + '.', most);
    return { ok: true, foglalas: f };
  }
  /* Új időpont-ajánlat: a következő 14 nap szabad sávjai ugyanarra az óratípusra, a tanítvány számára foglalható oktatóknál. */
  function ujIdopontAjanlat(S, f, most, db) {
    var ki = [], mp = mostPerc(most), tid = f.tanuloId, okt = tanuloOktatoi(S, tid).map(function (o) { return o.id; });
    for (var n = 1; n <= 14 && ki.length < (db || 3); n++) {
      var d = napHozzaad(f.datum, n);
      szabadIdopontok(S, d, f.tipus).forEach(function (x) {
        if (ki.length >= (db || 3) || !x.szabad || okt.indexOf(x.oktatoId) < 0 || idopontPerc(d, x.kezdes) <= mp) return;
        if (ki.some(function (y) { return y.datum === d && y.kezdes === x.kezdes; })) return;
        ki.push({ datum: d, kezdes: x.kezdes, oktatoId: x.oktatoId, oktatoNev: x.oktatoNev });
      });
    }
    return ki;
  }
  function atadasLejar(S, a, most, ok) {
    if (a.allapot !== 'nyitott') return null;
    var f = keres(S.foglalasok, a.foglalasId);
    a.allapot = 'lejart'; a.lejart = most || '';
    if (!f || f.allapot === 'lemondva') return null;
    f.allapot = 'lemondva'; f.lemondva = most || ''; f.lemondta = 'lovarda'; f.atadasMiattLemondva = true; // nem késői: a bérlet-alkalom nem fogy
    elokeszitesElmarad(S, f, most);
    var aj = ujIdopontAjanlat(S, f, most, 3);
    var k = { id: kovetkezoId(S, 'mk'), foglalasId: f.id, tanuloId: f.tanuloId, tipus: f.tipus, cimzett: fizetoKulcs(S, f),
              eredeti: { datum: f.datum, kezdes: f.kezdes, oktatoId: a.eredetiOktatoId }, ajanlatok: aj, allapot: 'nyitott', letrehozva: most || '' };
    S.modositasiKerelmek = S.modositasiKerelmek || [];
    S.modositasiKerelmek.push(k);
    uzenetKuld(S, k.cimzett, 'atadas', 'Elnézést kérünk! A(z) ' + oraSzoveg(S, f) + ' elmarad: az oktató nem tudja megtartani, és nem találtunk helyettest. ' +
      (f.berletId ? 'A bérlet-alkalom nem vonódik le. ' : 'Díjat nem számolunk fel. ') +
      (aj.length ? 'Új időpontot ajánlunk: ' + aj.map(function (x) { return datumSzoveg(x.datum, true) + ' ' + x.kezdes + ' (' + x.oktatoNev + ')'; }).join('; ') + '. Válassz egyet az Óráim oldalon.' : 'Hamarosan új időponttal keresünk.'), most);
    if (ok === 'nincsJelolt') a.nincsJelolt = true;
    // BC3-utánpótlás (2.): ha a határidő / az átvételi ablak végéig senki nem vette át, a vezető TÁJÉKOZTATÓ értesítést kap (nem döntésre).
    // Ha eleve nem volt szabad oktató, a tájékoztatást az átadás indítása küldi (ott más a szöveg), itt nem ismételjük.
    // v6 / A4: egy sor (a tanítvány bocsánatkérést és ajánlatot kapott; a vezetőnek nincs teendője)
    else vezetoErtesit(S, 'atadas', egySor('Óra elmaradt, senki nem vette át: ', oraSorResz(S, f), ' (' + oktatoNev(S, a.eredetiOktatoId) + ')'), most, 'atel:' + a.id);
    uzenetKuld(S, 'oktato:' + a.eredetiOktatoId, 'atadas', (ok === 'nincsJelolt' ? 'Egyetlen oktató sem szabad ekkor' : 'Senki nem vette át az órádat') + ' (' + oraSzoveg(S, f) + '): lemondtuk, a tanítvány új időpont-ajánlatot kapott.', most);
    return k;
  }
  /* Időzített ellenőrzés (a demóban minden megjelenítéskor): a lejárt határidejű, át nem vett átadások rendezése. */
  function atadasFigyelo(S, most) {
    var mp = mostPerc(most), ki = [];
    (S.atadasok || []).forEach(function (a) { if (a.allapot === 'nyitott' && mp >= a.hataridoPerc) { var k = atadasLejar(S, a, most); if (k) ki.push(k); } });
    return ki;
  }
  function nyitottKerelmek(S, tanuloId) { return (S.modositasiKerelmek || []).filter(function (k) { return k.tanuloId === tanuloId && k.allapot === 'nyitott'; }); }
  /* A tanítvány / szülő válasza a módosítási kérelemre: egy ajánlat elfogadása (foglalás), vagy egyik sem (elutasítás). */
  function modositasValasz(S, kid, index, kulcs, most) {
    var k = keres(S.modositasiKerelmek, kid);
    if (!k || k.allapot !== 'nyitott') return { ok: false, hiba: 'Ez az ajánlat már nem aktuális.' };
    if (!tanuloNevebenJog(S, kulcs, k.tanuloId)) return { ok: false, hiba: nevebenHiba(S, kulcs, k.tanuloId, 'az új időpont választását') };
    if (+index < 0) { k.allapot = 'elutasitva'; k.valasz = most || ''; return { ok: true, elutasitva: true }; }
    var x = k.ajanlatok[+index];
    if (!x) return { ok: false, hiba: 'Ismeretlen időpont.' };
    var r = tanuloFoglal(S, { datum: x.datum, kezdes: x.kezdes, tipus: k.tipus, oktatoId: x.oktatoId, tanuloId: k.tanuloId }, kulcs, most);
    if (!r.ok) return { ok: false, hiba: 'Ez az időpont közben betelt vagy már nem foglalható: válassz másikat.', hibak: r.hibak };
    k.allapot = 'elfogadva'; k.valasz = most || ''; k.ujFoglalasId = r.foglalas.id;
    return { ok: true, foglalas: r.foglalas };
  }

  /* ---------- B2 ló-előkészítés: a tanítvány-jelölő és a lovarda-beállítás együtt dönti, megjelenik-e a választó ---------- */
  function elokeszitesValaszthato(S, tid) {
    var t = keres(S.tanulok, tid);
    return !!(beallitas(S, 'elokeszitesOpcio') && t && t.elokeszitesKerheto);
  }
  function tanuloElokeszitesJelol(S, tid, be, kulcs) {
    var t = keres(S.tanulok, tid);
    if (!t || t.torolve) return { ok: false, hiba: 'Ismeretlen tanítvány.' };
    if (!(kulcs === 'vezeto' || (kulcsSzerep(kulcs) === 'oktato' && kulcsRef(kulcs) === t.oktatoId))) return { ok: false, hiba: 'Ezt a vezető vagy a tanítvány felelős oktatója állítja.' };
    t.elokeszitesKerheto = !!be;
    return { ok: true };
  }
  /* A kért előkészítés feladat az ápolónak (ha van szabad), különben a lovász listájára; kész legyen az óra kezdetére.
     BC-utánpótlás (7.): a feladat ideje az óra ELŐTT van (lovardánként, alap 30 perc: ápolás, nyergelés). */
  function elokeszitesIdo(S, f) { return orara(Math.max(0, percbe(f.kezdes) - beallitas(S, 'elokeszitesElottePerc'))); }
  function elokeszitesFeladat(S, f, most) {
    var apolo = (S.szemelyzet || []).filter(function (s) { return s.szerep === 'apolo' && !s.tiltva && !s.torolve && !szabadsagonVan(S, s.id, f.datum); })[0];
    var r = feladatFelvesz(S, { datum: f.datum, tipus: 'elokeszites', ido: elokeszitesIdo(S, f), loIdk: [f.loId], foglalasId: f.id, ertesit: true, most: most,
                                felelos: apolo ? 'apolo:' + apolo.id : '', felvette: 'foglalás',
                                megjegyzes: 'Kész legyen ' + f.kezdes + '-ra: ' + (f.nev || '') + ' órájához (ápolás, nyergelés).' }, 'vezeto');
    if (r.ok) f.elokeszitesFeladatId = r.feladat.id;
    return r;
  }
  function elokeszitesElmarad(S, f, most) {
    if (!f.elokeszitesFeladatId) return;
    var t = keres(S.feladatok, f.elokeszitesFeladatId);
    if (!t) return;
    S.feladatok = S.feladatok.filter(function (x) { return x.id !== t.id; });
    feladatErtesit(S, t, 'Elmarad (az órát lemondták): ' + feladatLeiras(S, t) + '.', most);
  }

  /* ---------- B3 lovak: saját / iskola / bértartott, és a lovarda szabadon felvehető csoportjai ---------- */
  var LO_KATEGORIAK = { sajat: 'Saját ló', iskola: 'Iskola ló', berto: 'Bértartott ló' };
  function loKategoria(l) { return l.tulajdon === 'berto' ? 'berto' : l.iskolalo ? 'iskola' : 'sajat'; }
  function lovakSzurve(S, szuro) {
    var sz = String(szuro || '');
    return (S.lovak || []).filter(function (l) {
      if (!sz || sz === 'mind') return true;
      if (sz.indexOf('csoport:') === 0) return (l.csoportIdk || []).indexOf(sz.slice(8)) >= 0;
      if (sz.indexOf('iskola:') === 0) return iskolaAlcsoportban(l, sz.slice(7));
      return loKategoria(l) === sz;
    });
  }
  /* 3. ütem / D: az iskolalovak alcsoportjai. A kezdő / haladó a meglévő lovasSzint mezőből jön, a póni külön jelölő (l.poni; régi adaton
     hiányozhat = nem póni). Alcsoportba csak iskolaló kerül, a póni jelölő viszont bármelyik lovon állhat. */
  var ISKOLA_ALCSOPORTOK = { poni: 'Pónik', kezdo: 'Kezdőknek való', halado: 'Haladóknak való' };
  function loPoni(l) { return !!l && l.poni === true; }
  function iskolaAlcsoportban(l, alcs) {
    if (loKategoria(l) !== 'iskola') return false;
    return alcs === 'poni' ? loPoni(l) : !!ISKOLA_ALCSOPORTOK[alcs] && l.lovasSzint === alcs;
  }
  /* A ló besorolása szövegként: „póni”, „kezdőknek való” / „haladóknak való” (az utóbbi kettő csak iskolalónál). */
  function loBesorolas(l) {
    var ki = loPoni(l) ? ['póni'] : [];
    ['kezdo', 'halado'].forEach(function (k) { if (iskolaAlcsoportban(l, k)) ki.push(ISKOLA_ALCSOPORTOK[k].toLowerCase()); });
    return ki;
  }
  function loPoniAllit(S, loId, be, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A póni jelölőt csak a vezető állítja.' };
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Ismeretlen ló.' };
    l.poni = !!be;
    return { ok: true };
  }
  /* 3. ütem / E: a lovas legnagyobb súlya iskolalónál (kg), csak TÁJÉKOZTATÓ megjelenítés: a foglalást nem ellenőrzi és nem tiltja. */
  var SULYHATAR_MIN = 20, SULYHATAR_MAX = 150;
  function sulyhatarErtek(x) {
    var t = String(x == null ? '' : x).trim();
    if (!t) return { ok: true, ertek: null };
    if (!/^\d+$/.test(t) || +t < SULYHATAR_MIN || +t > SULYHATAR_MAX) return { ok: false, hiba: 'A súlyhatár ' + SULYHATAR_MIN + ' és ' + SULYHATAR_MAX + ' kg közötti egész szám, vagy maradjon üres (nincs határ).' };
    return { ok: true, ertek: +t };
  }
  function loSulyhatarAllit(S, loId, ertek, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A súlyhatárt csak a vezető állítja.' };
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Ismeretlen ló.' };
    if (loKategoria(l) !== 'iskola') return { ok: false, hiba: 'Súlyhatárt csak iskolalónál lehet megadni.' };
    var e = sulyhatarErtek(ertek);
    if (!e.ok) return e;
    l.maxLovasSulyKg = e.ertek;
    return { ok: true };
  }
  function sulyhatarSzoveg(l) {
    if (!l || loKategoria(l) !== 'iskola') return '';
    var e = sulyhatarErtek(l.maxLovasSulyKg);
    return e.ok && e.ertek ? 'lovas legfeljebb ' + e.ertek + ' kg' : '';
  }
  function loCsoportMent(S, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Csoportot a vezető vehet fel.' };
    var nev = szovegOk(adat.nev, 30);
    if (!nev) return { ok: false, hiba: 'Add meg a csoport nevét (pl. csikók).' };
    S.loCsoportok = S.loCsoportok || [];
    if (S.loCsoportok.some(function (c) { return c.id !== adat.id && c.nev.toLowerCase() === nev.toLowerCase(); })) return { ok: false, hiba: 'Már van ilyen nevű csoport.' };
    var c = adat.id ? keres(S.loCsoportok, adat.id) : null;
    if (adat.id && !c) return { ok: false, hiba: 'Nincs ilyen csoport.' };
    if (!c) { c = { id: kovetkezoId(S, 'lc') }; S.loCsoportok.push(c); }
    c.nev = nev;
    return { ok: true, csoport: c };
  }
  function loCsoportTorol(S, id, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'Csoportot a vezető törölhet.' };
    if (!keres(S.loCsoportok, id)) return { ok: false, hiba: 'Nincs ilyen csoport.' };
    S.loCsoportok = S.loCsoportok.filter(function (c) { return c.id !== id; });
    (S.lovak || []).forEach(function (l) { l.csoportIdk = (l.csoportIdk || []).filter(function (x) { return x !== id; }); });
    return { ok: true };
  }
  function loCsoportokAllit(S, loId, idk, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A csoportokat a vezető állítja.' };
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Ismeretlen ló.' };
    var jo = (idk || []).filter(function (id, i, a) { return keres(S.loCsoportok, id) && a.indexOf(id) === i; });
    if (jo.length !== (idk || []).length) return { ok: false, hiba: 'Ismeretlen csoport.' };
    l.csoportIdk = jo;
    return { ok: true };
  }
  /* Istálló: box ÉS karám külön mező, egyszerre is lehet. Foglalt boxba tétel figyelmeztet; csere: a két ló helyet cserél. */
  function loElhelyez(S, loId, adat, kulcs) {
    if (kulcs !== 'vezeto') return { ok: false, hiba: 'A lovak elhelyezését a vezető állítja.' };
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Ismeretlen ló.' };
    var figy = [];
    if (adat.box != null) {
      var box = String(adat.box);
      if (box && osszesBox(S).indexOf(box) < 0) return { ok: false, hiba: 'Nincs ilyen box.' };
      var lak = box ? boxLakoja(S, box).filter(function (x) { return x.id !== l.id; }) : [];
      if (lak.length && adat.csere) lak.forEach(function (x) { x.box = l.box || ''; });
      else if (lak.length) figy.push('A(z) ' + box + ' boxban már ' + lak.map(function (x) { return x.nev; }).join(', ') + ' áll.');
      l.box = box;
    }
    if (adat.karamId != null) {
      var k = adat.karamId ? keres((S.istallo || {}).karamok, adat.karamId) : null;
      if (adat.karamId && !k) return { ok: false, hiba: 'Nincs ilyen karám.' };
      l.karamId = k ? k.id : '';
      if (k && (S.lovak || []).filter(function (x) { return x.karamId === k.id; }).length > (+k.kapacitas || 0)) figy.push(k.nev + ' férőhelye (' + k.kapacitas + ') betelt.');
    }
    return { ok: true, figyelmeztetes: figy };
  }

  /* ---------- B3 naptár: szűrő minden pályahasználóra ----------
     Kulcsok: 'oktato:<id>' (órái és saját edzése) · 'berto:<név>' (bértartó saját edzése) · 'tanulo:<id>' (órái) ·
     'kulso:<név>' (külső bérlő) · 'rendezveny' (rendezvény, verseny: pálya-bejegyzés vagy ilyen okú pálya-lezárás). */
  var NAPTAR_FAJTAK = { oktato: 'Oktatók', berto: 'Bértartók (saját edzés)', tanulo: 'Tanítványok', kulso: 'Külső bérlők', rendezveny: 'Rendezvények' };
  var RENDEZVENY_MINTA = /rendezv|verseny/i;
  function naploSzereploKulcs(S, e) {
    if (e.szerep === 'kulso') return 'kulso:' + e.nev;
    if (e.szerep === 'rendezveny') return 'rendezveny';
    return naploGazdaKulcs(S, e) || 'vezeto';
  }
  function naptarSzereplok(S) {
    var ki = [], volt = {};
    function tesz(fajta, kulcs, nev) { if (volt[kulcs]) return; volt[kulcs] = 1; ki.push({ fajta: fajta, kulcs: kulcs, nev: nev }); }
    aktivOktatok(S).forEach(function (o) { tesz('oktato', 'oktato:' + o.id, o.nev); });
    (S.lovak || []).forEach(function (l) { if (l.tulajdon === 'berto' && l.gazdaNev) tesz('berto', 'berto:' + l.gazdaNev, l.gazdaNev); });
    (S.palyaNaplo || []).forEach(function (e) { if (e.szerep === 'berto') tesz('berto', 'berto:' + e.nev, e.nev); });
    (S.tanulok || []).filter(function (t) { return !t.torolve; }).slice().sort(function (a, b) { return a.nev.localeCompare(b.nev, 'hu'); }).forEach(function (t) { tesz('tanulo', 'tanulo:' + t.id, t.nev); });
    (S.palyaNaplo || []).forEach(function (e) { if (e.szerep === 'kulso') tesz('kulso', 'kulso:' + e.nev, e.nev); });
    tesz('rendezveny', 'rendezveny', 'Rendezvények, versenyek');
    return ki;
  }
  function naptarTetelek(S, datum, szuro) {
    var sz = String(szuro || ''), szSz = sz.split(':')[0], ref = sz.split(':').slice(1).join(':');
    var orak = (S.foglalasok || []).filter(function (f) {
      if (f.datum !== datum || f.allapot === 'lemondva') return false;
      if (!sz) return true;
      return (szSz === 'oktato' && f.oktatoId === ref) || (szSz === 'tanulo' && f.tanuloId === ref);
    });
    var egyeb = [];
    (S.palyaNaplo || []).forEach(function (e) {
      if (e.datum !== datum) return;
      var k = naploSzereploKulcs(S, e);
      if (sz && k !== sz) return;
      egyeb.push({ fajta: e.szerep === 'kulso' ? 'kulso' : e.szerep === 'rendezveny' ? 'rendezveny' : 'edzes', kulcs: k, kezdes: e.kezdes, veg: orara(percbe(e.kezdes) + naploPerc(e)),
                   cim: e.szerep === 'kulso' ? 'Külső bérlő: ' + e.nev : e.szerep === 'rendezveny' ? 'Rendezvény: ' + (e.megjegyzes || e.nev) : 'Saját edzés: ' + e.nev + (e.loId ? ' (' + ((keres(S.lovak, e.loId) || {}).nev || '') + ')' : ''),
                   palyaId: e.palyaId });
    });
    if (!sz || sz === 'rendezveny') {
      (S.palyak || []).forEach(function (p) {
        (p.lezarasok || []).forEach(function (z) {
          if (z.tol <= datum && datum <= z.ig && RENDEZVENY_MINTA.test(z.ok || '')) egyeb.push({ fajta: 'rendezveny', kulcs: 'rendezveny', kezdes: z.tolIdo || NYITVA.tol, veg: z.igIdo || NYITVA.ig, cim: 'Rendezvény: ' + z.ok, palyaId: p.id });
        });
      });
    }
    egyeb.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
    return { orak: orak, egyeb: egyeb };
  }

  /* ---------- B3 tanítványok: szűrés felelős oktatóra ÉS tudásszintre (kombinálható); kártya-adatok ---------- */
  function tanulokSzurve(S, sz) {
    sz = sz || {};
    var k = String(sz.keres || '').toLowerCase();
    return (S.tanulok || []).filter(function (t) {
      return !t.torolve && (!sz.oktatoId || t.oktatoId === sz.oktatoId) && (!sz.szint || t.szint === sz.szint) && (!k || t.nev.toLowerCase().indexOf(k) >= 0);
    }).sort(function (a, b) { return a.nev.localeCompare(b.nev, 'hu'); });
  }
  /* A kártyán: a bérlet állása (x/y alkalom, az éppen érvényes, különben a legutóbbi), hanyadik bérlete, mióta jár (első óra dátuma;
     ha a rendszer előtti kezdés rögzítve van a tanítvány adatai közt, az a korábbi). */
  function tanuloKartyaAdat(S, tid, most) {
    var maNap = String(most || ma()).slice(0, 10);
    var bl = tanuloBerletei(S, tid).slice().sort(function (a, b) { return a.kezdet < b.kezdet ? -1 : a.kezdet > b.kezdet ? 1 : 0; });
    var akt = bl.filter(function (b) { return b.kezdet <= maNap && maNap <= b.lejarat; }).pop() || bl[bl.length - 1] || null;
    var all = akt ? berletAllas(S, akt.id, most || maNap + 'T00:00') : null;
    var orak = (S.foglalasok || []).filter(function (f) { return f.tanuloId === tid && f.allapot !== 'lemondva'; }).map(function (f) { return f.datum; }).sort();
    var t = keres(S.tanulok, tid) || {}, elso = orak[0] || '';
    if (t.kezdet && (!elso || t.kezdet < elso)) elso = t.kezdet;
    return { berlet: akt ? { nev: akt.nev, felhasznalt: all.felhasznalt, osszes: all.osszes, lejart: all.lejart, lejarat: akt.lejarat } : null,
             hanyadik: akt ? bl.indexOf(akt) + 1 : 0, berletDb: bl.length, elsoOra: elso };
  }

  /* =================== 3. ütem, C blokk: ló-nyilvántartás bővítése (érkezés, nem, ellés-, ciklus- és kezelésnapló) ===================
     Tiszta függvények: a jogosultságot ITT is érvényesítjük (nem csak a felületen). Olvas: vezető, lovász, és a bértartó a SAJÁT lováét;
     ír: vezető és lovász. Tanuló, szülő, gyerek, látogató, oktató, ápoló, munkalovas semmit nem lát. A ciklus-előrejelzés tájékoztató,
     semmit nem blokkol; az app orvosi vagy kezelési tanácsot nem ad, csak nyilvántartást vezet. A régi, tárolt lovakon az új mezők
     hiányozhatnak: minden olvasás tűri. */
  var CIKLUS_NAP = 21;
  var KEZELO_KIK = ['állatorvos', 'kovács', 'lovász', 'tulaj'];
  var LO_NEMEK = { kanca: 'Kanca', herélt: 'Herélt', mén: 'Mén' };
  var NAPLO_GYUJTEMENYEK = { elles: 'ellesNaplo', ciklus: 'ciklusNaplo', kezeles: 'kezelesNaplo' };
  var NAPLO_JOG_HIBA = 'Ehhez a naplóhoz nincs jogosultságod.';
  function loKanca(lo) { return !!lo && lo.nem === 'kanca'; }
  /* 3. ütem / F: ciklus-követés kancánál (l.ciklusKovetes). Kapcsolja: vezető, lovász, és a bértartó a SAJÁT kancáján. Kikapcsolva nincs
     előrejelzés, a rögzített napló megmarad. Bekapcsolva a bértartó is írhatja a saját kancája ciklus-naplóját (az ellés- és a
     kezelésnapló nála olvasható marad). */
  function ciklusKoveti(l) { return loKanca(l) && l.ciklusKovetes === true; }
  function ciklusKapcsolJog(S, kulcs, loId) {
    if (!loKanca(keres(S.lovak, loId))) return false;
    var j = loNaploJog(S, kulcs, loId);
    return j.ir || (kulcsSzerep(kulcs) === 'berto' && j.olvas);
  }
  function ciklusKovetesAllit(S, loId, be, kulcs) {
    var l = keres(S.lovak, loId);
    if (!l) return { ok: false, hiba: 'Nincs ilyen ló.' };
    if (!loKanca(l)) return { ok: false, hiba: 'Ciklus-követés csak kancánál kapcsolható.' };
    if (!ciklusKapcsolJog(S, kulcs, loId)) return { ok: false, hiba: 'A ciklus-követést a vezető, a lovász és a saját lován a bértartó kapcsolja.' };
    l.ciklusKovetes = !!be;
    return { ok: true };
  }
  /* A 4. paraméter nem kötelező: 'elles' | 'ciklus' | 'kezeles'. Nélküle az általános jog (a 3C szerint), vele a gyűjteményé. */
  function loNaploJog(S, kulcs, loId, gyujtemeny) {
    var j = loNaploAlapJog(S, kulcs, loId);
    if (gyujtemeny === 'ciklus' && !j.ir && j.olvas && kulcsSzerep(kulcs) === 'berto' && ciklusKoveti(keres(S.lovak, loId))) return { olvas: true, ir: true };
    return j;
  }
  function loNaploAlapJog(S, kulcs, loId) {
    var nincs = { olvas: false, ir: false };
    if (!kulcs || !keres(S.lovak, loId)) return nincs;
    if (kulcs === 'vezeto') return { olvas: true, ir: true };
    var sz = kulcsSzerep(kulcs);
    if (sz === 'lovasz') {
      var s = keres(S.szemelyzet, kulcsRef(kulcs));
      return s && s.szerep === 'lovasz' && !s.torolve ? { olvas: true, ir: true } : nincs;
    }
    if (sz === 'berto') return { olvas: bertoJog(S, kulcs, loId), ir: false };
    return nincs;
  }
  /* „nálunk 2024. márc. óta” + az eltelt idő (naptári hónapokban) */
  function erkezesOta(lo, maNap) {
    if (!lo || !datumE(lo.erkezesDatum)) return null;
    var p = lo.erkezesDatum.split('-'), y = +p[0], m = +p[1], dd = +p[2];
    var q = String(maNap || ma()).split('-'), ho = (+q[0] - y) * 12 + (+q[1] - m) - (+q[2] < dd ? 1 : 0);
    var napok = napKulonbseg(lo.erkezesDatum, maNap || ma()), eltelt;
    if (napok < 0) eltelt = '';
    else if (ho >= 12) eltelt = Math.floor(ho / 12) + ' év' + (ho % 12 ? ' ' + (ho % 12) + ' hónap' : '');
    else if (ho >= 1) eltelt = ho + ' hónap';
    else eltelt = napok + ' nap';
    return { datum: lo.erkezesDatum, napok: napok, honnan: lo.honnan || '', eltelt: eltelt,
             szoveg: 'nálunk ' + y + '. ' + HONAPOK[m - 1] + ' óta' };
  }
  function naploRendez(l, kulcsMezo) {
    return l.slice().sort(function (a, b) { return a[kulcsMezo] < b[kulcsMezo] ? 1 : a[kulcsMezo] > b[kulcsMezo] ? -1 : (a.id < b.id ? 1 : -1); });
  }
  /* A legutóbbi ciklus-kezdethez a következő várható kezdet (átlag CIKLUS_NAP nap): tájékoztató, csak kancánál. */
  /* 3. ütem / B2: az áttekintő számai. Egy óra = azonos nap, kezdés, oktató és típus (ahogy a naptár is csoportosítja); a férőhely az óratípusé.
     A csempék és a „Ma” kártya ugyanebből az egy eredményből jönnek, ezért nem térhetnek el. */
  function napOsszegzo(S, datum) {
    var csop = {}, orak = [];
    (S.foglalasok || []).filter(function (f) { return f.datum === datum && f.allapot !== 'lemondva'; }).forEach(function (f) {
      var k = [f.kezdes, f.oktatoId, f.tipus].join('|');
      if (!csop[k]) { csop[k] = { kezdes: f.kezdes, tipus: f.tipus, oktatoId: f.oktatoId, palyaId: f.palyaId, lovas: 0, kapacitas: (ORATIPUSOK[f.tipus] || { kapacitas: 1 }).kapacitas }; orak.push(csop[k]); }
      csop[k].lovas++;
    });
    orak.sort(function (a, b) { return a.kezdes < b.kezdes ? -1 : a.kezdes > b.kezdes ? 1 : 0; });
    var ki = { datum: datum, orak: orak, oraDb: orak.length, lovasDb: 0, szabad: 0, arany: 0, kod: 'zold' }, kap = 0;
    orak.forEach(function (o) {
      o.szabad = Math.max(0, o.kapacitas - o.lovas); o.kod = telitettsegSzint(o.lovas, o.kapacitas, false).kod;
      ki.lovasDb += o.lovas; ki.szabad += o.szabad; kap += Math.max(o.kapacitas, o.lovas);
    });
    if (kap) { ki.arany = ki.lovasDb / kap; ki.kod = telitettsegSzint(ki.lovasDb, kap, false).kod; }
    return ki;
  }
  function napokOsszegzo(S, tol, db) {
    var l = [];
    for (var i = 0; i < db; i++) l.push(napOsszegzo(S, napHozzaad(tol, i)));
    return l;
  }
  /* Egy ló következő (még véget nem ért) órája, vagy null. */
  function loKovetkezoOra(S, loId, most) {
    var m = mostPerc(most);
    return (S.foglalasok || []).filter(function (f) { return f.loId === loId && f.allapot !== 'lemondva' && oraVegePerc(f) > m; })
      .sort(function (a, b) { return oraKezdetPerc(a) - oraKezdetPerc(b); })[0] || null;
  }
  function kovetkezoCiklus(S, loId, maNap) {
    var lo = keres(S.lovak, loId);
    if (!ciklusKoveti(lo)) return null;
    var l = naploRendez((S.ciklusNaplo || []).filter(function (c) { return c.loId === loId && datumE(c.kezdet); }), 'kezdet');
    if (!l.length) return null;
    var kov = napHozzaad(l[0].kezdet, CIKLUS_NAP), most = maNap || ma();
    return { utolso: l[0].kezdet, kovetkezo: kov, napokMulva: napKulonbseg(most, kov), elmult: kov < most,
             szoveg: 'következő várhatóan kb. ' + datumSzoveg(kov) + ' (tájékoztató)' };
  }
  function kontrollEsedekesseg(k, maNap) {
    if (!k || !k.kontroll || k.kontrollMegvolt) return null;
    return esedekesseg(k.kontroll, maNap);
  }
  /* Az olvasható nézet egy lóra, jog szerint: a jogosulatlan hívó semmit nem kap. */
  function loNaploNezet(S, kulcs, loId, maNap) {
    var jog = loNaploJog(S, kulcs, loId);
    if (!jog.olvas) return { ok: false, hiba: NAPLO_JOG_HIBA };
    var lo = keres(S.lovak, loId), most = maNap || ma(), kanca = loKanca(lo);
    return {
      ok: true, jog: jog, jogok: { elles: loNaploJog(S, kulcs, loId, 'elles'), ciklus: loNaploJog(S, kulcs, loId, 'ciklus'), kezeles: loNaploJog(S, kulcs, loId, 'kezeles') },
      ciklusKovetes: ciklusKoveti(lo), ciklusKapcsol: ciklusKapcsolJog(S, kulcs, loId), lo: { id: lo.id, nev: lo.nev, nem: lo.nem || '' }, kanca: kanca,
      erkezes: erkezesOta(lo, most),
      ellesek: kanca ? naploRendez((S.ellesNaplo || []).filter(function (e) { return e.loId === loId; }), 'datum') : [],
      ciklusok: kanca ? naploRendez((S.ciklusNaplo || []).filter(function (c) { return c.loId === loId; }), 'kezdet') : [],
      kovetkezoCiklus: kanca ? kovetkezoCiklus(S, loId, most) : null,
      kezelesek: naploRendez((S.kezelesNaplo || []).filter(function (k) { return k.loId === loId; }), 'datum').map(function (k) {
        return Object.assign({}, k, { esedekesseg: kontrollEsedekesseg(k, most) });
      })
    };
  }
  function naploDatumHiba(datum, maNap, uresSzoveg, jovoSzoveg) {
    if (!String(datum || '').trim()) return uresSzoveg;
    if (!datumE(datum)) return 'A dátum nem érvényes (év-hónap-nap).';
    if (datum > (maNap || ma())) return jovoSzoveg;
    return '';
  }
  function naploIrJog(S, kulcs, loId, gyujtemeny) {
    if (!keres(S.lovak, loId)) return 'Nincs ilyen ló.';
    return loNaploJog(S, kulcs, loId, gyujtemeny).ir ? '' : 'Ezt a naplót a vezető és a lovász írja.';
  }
  /* Az érkezés napja kötelező új lónál; a régi lovat (még nincs érkezése) üresen is menthetjük: nemKotelezo = true. */
  function loErkezesEllenorzes(adat, maNap, nemKotelezo) {
    var h = nemKotelezo && !String((adat && adat.erkezesDatum) || '').trim() ? '' : naploDatumHiba(adat && adat.erkezesDatum, maNap, 'Add meg az érkezés napját.', 'Az érkezés napja nem lehet a jövőben.');
    if (h) return h;
    if (adat.nem && !LO_NEMEK[adat.nem]) return 'A nem kanca, herélt vagy mén lehet.';
    return '';
  }
  function ellesRogzit(S, loId, adat, kulcs, maNap) {
    var j = naploIrJog(S, kulcs, loId); if (j) return { ok: false, hiba: j };
    if (!loKanca(keres(S.lovak, loId))) return { ok: false, hiba: 'Ellést csak kancánál lehet rögzíteni.' };
    var h = naploDatumHiba(adat && adat.datum, maNap, 'Add meg az ellés napját.', 'Az ellés napja nem lehet a jövőben.'); if (h) return { ok: false, hiba: h };
    S.ellesNaplo = S.ellesNaplo || [];
    var e = { id: kovetkezoId(S, 'el'), loId: loId, datum: adat.datum, csiko: szovegOk(adat.csiko, 60), megjegyzes: szovegOk(adat.megjegyzes, 300), ki: kulcs };
    S.ellesNaplo.push(e);
    return { ok: true, bejegyzes: e };
  }
  function ciklusRogzit(S, loId, adat, kulcs, maNap) {
    var j = naploIrJog(S, kulcs, loId, 'ciklus'); if (j) return { ok: false, hiba: j };
    if (!loKanca(keres(S.lovak, loId))) return { ok: false, hiba: 'Ciklust csak kancánál lehet rögzíteni.' };
    var h = naploDatumHiba(adat && adat.kezdet, maNap, 'Add meg a ciklus kezdetét.', 'A ciklus kezdete nem lehet a jövőben.'); if (h) return { ok: false, hiba: h };
    S.ciklusNaplo = S.ciklusNaplo || [];
    var c = { id: kovetkezoId(S, 'ci'), loId: loId, kezdet: adat.kezdet, megjegyzes: szovegOk(adat.megjegyzes, 300), ki: kulcs };
    S.ciklusNaplo.push(c);
    return { ok: true, bejegyzes: c };
  }
  function kezelesRogzit(S, loId, adat, kulcs, maNap) {
    var j = naploIrJog(S, kulcs, loId); if (j) return { ok: false, hiba: j };
    adat = adat || {};
    var h = naploDatumHiba(adat.datum, maNap, 'Add meg a kezelés napját.', 'A kezelés napja nem lehet a jövőben.'); if (h) return { ok: false, hiba: h };
    var panasz = szovegOk(adat.panasz, 160);
    if (!panasz) return { ok: false, hiba: 'Írd be, mi volt a panasz.' };
    if (KEZELO_KIK.indexOf(adat.ki) < 0) return { ok: false, hiba: 'Válaszd ki, ki végezte: állatorvos, kovács, lovász vagy tulaj.' };
    var kontroll = String(adat.kontroll || '').trim();
    if (kontroll) {
      if (!datumE(kontroll)) return { ok: false, hiba: 'A kontroll dátuma nem érvényes (év-hónap-nap).' };
      if (kontroll < adat.datum) return { ok: false, hiba: 'A kontroll nem lehet a kezelés előtt.' };
    }
    var jel = null;
    if (adat.jelzesId) {
      jel = keres(S.jelzesek, adat.jelzesId);
      if (!jel || jel.loId !== loId) return { ok: false, hiba: 'A jelzés nem ehhez a lóhoz tartozik.' };
    }
    S.kezelesNaplo = S.kezelesNaplo || [];
    var k = { id: kovetkezoId(S, 'kz'), loId: loId, datum: adat.datum, panasz: panasz, mivel: szovegOk(adat.mivel, 160), ki: adat.ki,
              kontroll: kontroll || null, kontrollMegvolt: null, jelzesId: jel ? jel.id : '', megjegyzes: szovegOk(adat.megjegyzes, 300), rogzitette: kulcs };
    S.kezelesNaplo.push(k);
    return { ok: true, bejegyzes: k };
  }
  function kontrollMegvoltRogzit(S, id, datum, kulcs, maNap) {
    var k = keres(S.kezelesNaplo, id);
    if (!k) return { ok: false, hiba: 'Nincs ilyen kezelés.' };
    var j = naploIrJog(S, kulcs, k.loId); if (j) return { ok: false, hiba: j };
    if (!k.kontroll) return { ok: false, hiba: 'Ehhez a kezeléshez nincs kontroll megadva.' };
    var h = naploDatumHiba(datum, maNap, 'Add meg, mikor volt a kontroll.', 'A kontroll megtörténte nem lehet a jövőben.'); if (h) return { ok: false, hiba: h };
    if (datum < k.datum) return { ok: false, hiba: 'A kontroll nem lehet a kezelés előtt.' };
    k.kontrollMegvolt = datum;
    return { ok: true, bejegyzes: k };
  }
  function loNaploTorol(S, gyujtemeny, id, kulcs) {
    if (Object.keys(NAPLO_GYUJTEMENYEK).map(function (k) { return NAPLO_GYUJTEMENYEK[k]; }).indexOf(gyujtemeny) < 0) return { ok: false, hiba: 'Ismeretlen napló.' };
    var b = keres(S[gyujtemeny], id);
    if (!b) return { ok: false, hiba: 'Nincs ilyen bejegyzés.' };
    var gyk = Object.keys(NAPLO_GYUJTEMENYEK).filter(function (k) { return NAPLO_GYUJTEMENYEK[k] === gyujtemeny; })[0];
    var j = naploIrJog(S, kulcs, b.loId, gyk); if (j) return { ok: false, hiba: j };
    // a bértartó csak azt a ciklus-bejegyzést törölheti, amit ő maga írt
    if (kulcsSzerep(kulcs) === 'berto' && b.ki !== kulcs) return { ok: false, hiba: 'Csak a saját bejegyzésedet törölheted.' };
    S[gyujtemeny] = S[gyujtemeny].filter(function (x) { return x.id !== id; });
    return { ok: true };
  }
  /* A jelzés lezárásakor felkínált „kezelés rögzítése” előtöltése: a lezárás napja és a jelzés szövege. */
  function kezelesElotolt(S, jelzesId, maNap) {
    var j = keres(S.jelzesek, jelzesId);
    if (!j || !j.loId || !keres(S.lovak, j.loId)) return null;
    var most = maNap || ma(), nap = datumE(j.lezarva) ? j.lezarva : most;
    return { loId: j.loId, jelzesId: j.id, datum: nap > most ? most : nap,
             panasz: szovegOk(j.tipus + (j.szoveg ? ': ' + j.szoveg : ''), 160) };
  }
  /* Esedékes kezelési kontroll: a vezetői „lejárt / 30 napon belül” számlálóba kerül (lejaroTetelek), az egy soros értesítésbe
     pedig az esedékesség napján, felelősönként (ki) és naponta ELMARADT_KULON_MAX külön sorral, a többi EGY futó sorban. */
  function kontrollNyitott(S, ma2, k) {
    return k.kontroll && !k.kontrollMegvolt && k.kontroll <= ma2 && !!keres(S.lovak, k.loId);
  }
  function kontrollSzoveg(S, k) {
    var l = keres(S.lovak, k.loId) || {};
    return egySor('Kontroll esedékes: ', (l.nev || '?') + ', ' + k.panasz, ' (' + (k.ki || '?') + ')');
  }
  function kontrollTobbNyitott(S, r) {
    return r.idk.filter(function (id) { var k = keres(S.kezelesNaplo, id); return k && !k.kontrollMegvolt; }).length;
  }
  function kontrollTobbSzoveg(S, r, maNap) {
    return egySor('', r.ki.charAt(0).toUpperCase() + r.ki.slice(1), ': még ' + (kontrollTobbNyitott(S, r) || r.idk.length) + ' kontroll esedékes ' + (r.datum === maNap ? 'ma' : '(' + datumSzoveg(r.datum) + ')'));
  }
  function kontrollErtesit(S, k, ma2, most) {
    var ki = k.ki || 'ismeretlen';
    var kulon = (S.uzenetek || []).filter(function (u) { return u.cimzett === 'vezeto' && u.ref && u.ref.fajta === 'kontroll' && u.ref.datum === ma2 && u.ref.ki === ki; }).length;
    var dk = 'kont:' + k.id;
    if (kulon < ELMARADT_KULON_MAX) return vezetoErtesit(S, 'kontroll', kontrollSzoveg(S, k), most, dk, { fajta: 'kontroll', id: k.id, datum: ma2, ki: ki });
    var tk = 'konttobb:' + ma2 + ':' + ki, uid = S.uzenetDedup[tk], u = uid ? keres(S.uzenetek, uid) : null;
    if (!u) {
      var ref = { fajta: 'kontrolltobb', datum: ma2, ki: ki, idk: [k.id] };
      u = vezetoErtesit(S, 'kontroll', kontrollTobbSzoveg(S, ref, ma2), most, tk, ref);
      if (!u) return null;
    } else {
      if (u.ref.idk.indexOf(k.id) < 0) u.ref.idk.push(k.id);
      u.szoveg = kontrollTobbSzoveg(S, u.ref, ma2); u.ido = most; u.olvasva = false; delete u.rendezve;
    }
    S.uzenetDedup[dk] = u.id;
    return u;
  }

  /* ---------- v6 alapértékek (régi adatnál is) és minta-adat ---------- */
  function v6Kiegeszit(S) {
    S.gondviselok = S.gondviselok || [];
    S.loFelulbiralasok = S.loFelulbiralasok || [];
    (S.lovak || []).forEach(function (l) { l.allatorvosiTiltasok = l.allatorvosiTiltasok || []; l.csoportIdk = l.csoportIdk || []; });
    // v6 / B blokk és az A-tétel (lemondási díj)
    ['rendezendoTetelek', 'dijNaplo', 'atadasok', 'modositasiKerelmek', 'loCsoportok', 'loVisszajelzesek', 'ellesNaplo', 'ciklusNaplo', 'kezelesNaplo'].forEach(function (k) { S[k] = S[k] || []; });
    (S.szabadsagok || []).forEach(function (x) { if (!x.szemelyId) x.szemelyId = x.lovaszId; });
    // a régi (v4/v5) kiskorúak szülője gondviselőként; azonos telefonszámú szülő egy gondviselő
    (S.tanulok || []).forEach(function (t) {
      if (!t.kiskoru || keres(S.gondviselok, t.gondviseloId)) return;
      if (!t.szuloNev && !t.szuloTel) return;
      t.gondviseloId = gondviseloFelvesz(S, { nev: t.szuloNev, telefon: t.szuloTel }).id;
    });
    return S;
  }
  function v6Minta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    v6Kiegeszit(S);
    // Hajnal ízületi kontrollja után 3 nap kímélet (állatorvosi tiltás): a ló-választóban szürkítve, okkal
    var l6 = keres(S.lovak, 'l6');
    if (l6) l6.allatorvosiTiltasok = [{ id: 'at' + (S.kovId++), tol: d(0), ig: d(2), ok: 'ízületi kontroll után kímélet', ki: 'vezeto' }];
    // a tiltott lovak (állatorvos, nyitott sántaság-jelzés) mai és későbbi óráit a vezető már átosztotta szabad lóra
    S.foglalasok.forEach(function (f) {
      if (f.datum < t || f.allapot === 'lemondva' || !loEgeszsegHibak(S, f.loId, f.datum).length) return;
      var jl = javasoltLo(S, f, f.id, { beosztas: false });
      if (jl) f.loId = jl.id;
    });
    var g = tanuloGondviseloje(S, 't3');
    if (g) {
      g.email = 'gabor@example.invalid';
      // Szülő Gábornak két gyereke jár ide: Tanuló Lili (t3) és Tanuló Panna (t11)
      var p = { id: 't11', nev: 'Tanuló Panna', telefon: '+36 30 000 1085', szint: SZINTEK[0], oktatoId: 's1', celok: 'Egyensúly lépésben, kantárfogás.',
                fejlesztendo: 'Sarok lent.', tudas: 'Futószáron lépés, ügetés kapaszkodva.', kiskoru: true, gondviseloId: g.id,
                szuloNev: g.nev, szuloTel: g.telefon, kezdet: d(-30) };
      S.tanulok.push(p);
      berletKiad(S, 't11', 'bt2', d(-5));
      // két közelgő futószáras óra az oktató beosztásának első szabad sávjaiban (a minta-nap hét napjától függetlenül)
      var db = 0;
      for (var n = 1; n <= 7 && db < 2; n++) {
        var sav = (S.beosztas.s1 || {})[hetNapja(d(n))] || [];
        for (var i = sav.length - 1; i >= 0 && db < 2; i--) {
          var f = { datum: d(n), kezdes: sav[i], oktatoId: 's1', tipus: 'futoszaras', palyaId: 'p3', tanuloId: 't11', nev: p.nev,
                    telefon: p.telefon, szint: p.szint, megjegyzes: '', allapot: 'aktiv', letrehozva: d(-2), igazolas: {}, fizetesIgazolas: {} };
          var jl = javasoltLo(S, f);
          if (!jl) continue;
          f.loId = jl.id; f.id = 'f' + (S.kovId++);
          var b = alkalmasBerlet(S, 't11', f.datum, f.tipus, d(0) + 'T00:00');
          f.fizetesMod = b ? 'berlet' : 'alkalmi'; f.berletId = b ? b.id : null;
          S.foglalasok.push(f); db++;
          break;
        }
      }
    }
    v6bMinta(S, t);
    return S;
  }
  /* v6 / B minta: ló-csoportok, munkalovas és ápoló feladatai (időponttal),
     előkészítést kérhető tanítvány, oktatói szabadság-kérelem. */
  function v6bMinta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    // 3. ütem / D, E: a póni jelölő a lovon van, a kezdő / haladó a lovasSzint-ből jön; a szabad csoportok (csikók, 3 évesek) üresen indulnak
    S.loCsoportok = [];
    (S.lovak || []).forEach(function (l) {
      l.csoportIdk = [];
      l.poni = ['l5', 'l7'].indexOf(l.id) >= 0;
      l.maxLovasSulyKg = { l1: 70, l5: 45, l7: 40 }[l.id] || null;
    });
    S.feladatok.push({ id: 'fd' + (S.kovId++), datum: t, tipus: 'lomozgatas', ido: '10:00', loIdk: ['l8'], megjegyzes: 'Mogyoró futószáron 20 perc, a gazda kérésére.', kesz: null, felelos: 'munkalovas:s4' });
    S.feladatok.push({ id: 'fd' + (S.kovId++), datum: t, tipus: 'elokeszites', ido: '14:30', loIdk: ['l1', 'l2'], megjegyzes: 'Ápolni, nyergelni: kész legyen 14:30-ra.', kesz: null, felelos: 'apolo:s5' });
    S.feladatok.push({ id: 'fd' + (S.kovId++), datum: t, tipus: 'sebkezeles', ido: '15:00', loIdk: ['l8'], megjegyzes: 'Sebkezelés a bal hátsón (előírás szerint).', kesz: null, felelos: 'apolo:s5' });
    // külső bérlő és rendezvény a mintában nincs (a régi próbák a minta pályanaplóját és lezárásait számolják): a vezető veszi fel
    var t2 = keres(S.tanulok, 't2'); if (t2) t2.elokeszitesKerheto = true;
    var t11 = keres(S.tanulok, 't11'); if (t11) t11.elokeszitesKerheto = true;
    S.szabadsagok.push({ id: 'sz' + (S.kovId++), lovaszId: 's1', szemelyId: 's1', szerep: 'oktato', datum: d(20), ig: d(22), tipus: 'kerelem', megjegyzes: 'Családi út', allapot: 'fuggo' });
  }

  /* ---------- v5 alapértékek (régi adatnál is) és minta-adat ---------- */
  function v5Kiegeszit(S) {
    S.beallitasok = S.beallitasok || {};
    Object.keys(ALAP_BEALLITASOK).forEach(function (k) { if (S.beallitasok[k] == null) S.beallitasok[k] = masolat(ALAP_BEALLITASOK[k]); });
    ['uzenetek', 'sorozatok', 'bertoKeresek', 'lomozgatas', 'alomNaplo', 'tiltottBertok'].forEach(function (k) { S[k] = S[k] || []; });
    ['uzenetDedup', 'apolasNaplo', 'napVegeKuldve', 'feladatKesz'].forEach(function (k) { S[k] = S[k] || {}; });
    (S.lovak || []).forEach(function (l) { l.napiKivetelek = l.napiKivetelek || {}; });
    (S.palyak || []).forEach(function (p) { if (p.fedett == null) p.fedett = /fedett/i.test(p.nev || ''); });
    return S;
  }
  function v5Minta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    v5Kiegeszit(S);
    var s2 = keres(S.szemelyzet, 's2'); if (s2) s2.vezetoEdzo = true;
    S.szemelyzet.push({ id: 's4', nev: 'Munkalovas Dóri', szerep: 'munkalovas', telefon: '+36 30 000 0004' });
    S.szemelyzet.push({ id: 's5', nev: 'Ápoló Peti', szerep: 'apolo', telefon: '+36 30 000 0005' });
    var eu = { t1: 'Laktózérzékeny (ételallergia).', t2: 'Pollenallergia: tavasszal antihisztamint szed.', t3: 'Cukorbeteg: óra előtt mérje a vércukrát, szőlőcukor a nyeregtáskában.' };
    (S.tanulok || []).forEach(function (x, i) { x.kezdet = d(-400 + i * 30); if (eu[x.id]) x.egeszseg = eu[x.id]; });
    // a bértartó lovainak takarmánya kategóriákkal; Mogyoró ízületvédőt kap (a gazda beállítása)
    ['l8', 'l9'].forEach(function (id) {
      (S.takarmany[id] || []).forEach(function (r) { r.kategoria = r.fajta === 'Széna' ? 'szalas' : 'abrak'; });
    });
    S.takarmany.l8.push({ kategoria: 'kiegeszito', kiegFajta: 'izuletvedo', fajta: 'Glükózamin por', egyseg: 'adag', reggel: 1, delben: 0, este: 0 });
    S.bertoKeresek = [
      { id: 'bk1', loId: 'l8', gazda: 'Bértartó Viki', szoveg: 'Takaró le reggel, a karám előtt', ido: '07:15', rendszeres: true, tol: d(-10) },
      { id: 'bk2', loId: 'l9', gazda: 'Bértartó Tamás', szoveg: 'Lábvédő fel a karámhoz, utána le', ido: '09:00', rendszeres: true, tol: d(-3) },
      { id: 'bk3', loId: 'l8', gazda: 'Bértartó Viki', szoveg: 'Patakenőcs a bal elsőre', ido: '', rendszeres: false, datum: d(0) }
    ];
    // trágyaszedés boxonként: van, ami ma kész, ami ma esedékes, és ami lejárt
    var tragya = { l1: 0, l2: -1, l3: -1, l4: -3, l5: 0, l6: -1, l7: -2, l8: 0, l9: -1 };
    (S.lovak || []).forEach(function (l, i) {
      if (!l.box || tragya[l.id] == null) return;
      S.alomNaplo.push({ id: 'an' + (S.kovId++), box: l.box, tipus: 'tragya', datum: d(tragya[l.id]), ido: '07:' + pad(40 + i), ki: 'Lovász Sanyi' });
    });
    // a teljes almolás-csere mintanapjai boxonként (a régi lovankénti napló napjaiból, hogy a box-soron mind a három szín látsszon)
    (S.almolasNaplo || []).forEach(function (a) {
      var l = keres(S.lovak, a.loId);
      if (l && l.box) S.alomNaplo.push({ id: 'an' + (S.kovId++), box: l.box, tipus: 'csere', datum: a.datum, ido: a.ido, ki: a.ki });
    });
    S.lomozgatas = [{ id: 'lm1', loId: 'l8', datum: d(-1), kezdes: '10:00', perc: 45, mit: 'sik', megjegyzes: 'Jól ment, kicsit merev volt az elején.', ki: 'munkalovas:s4', kiNev: 'Munkalovas Dóri' }];
    S.feladatok.push({ id: 'fd' + (S.kovId++), datum: t, tipus: 'egyeb', ido: '11:00', loIdk: ['l7'], megjegyzes: 'Pajkos: a bal első pata kitisztítása, kötés ellenőrzése.', kesz: null, felelos: 'apolo:s5' });
    return S;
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
    v5Kiegeszit(S);
    v6Kiegeszit(S);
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
    if (t3) { t3.kiskoru = true; t3.szuloNev = 'Szülő Gábor'; t3.szuloTel = '+36 30 000 1501'; }
    if (t7) { t7.kiskoru = true; t7.szuloNev = 'Szülő Ildikó'; t7.szuloTel = '+36 30 000 1502'; }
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
      // a hét napjától függően a kiszemelt ló vagy az oktató ekkor foglalt lehet: ilyenkor az első szabad iskolaló, majd az első szabad
      // időpont (így a minta-óra a hét minden napján létrejön); a nap, a tanítvány és az igazolás nem változik
      [x[2], '14:00', '13:00', '12:00', '11:00', '10:00', '18:00', '19:00'].some(function (kezd) {
        if (!foglalasEllenorzes(S, f, null, { beosztas: false }).length) return true;
        f.kezdes = kezd;
        var szabad = alkalmasLovak(S, f, null, { beosztas: false })[0];
        if (szabad) f.loId = szabad.id;
        return !!szabad;
      });
      if (foglalasEllenorzes(S, f, null, { beosztas: false }).length) { S.mintaKihagyott = (S.mintaKihagyott || 0) + 1; return; }
      var b = alkalmasBerlet(S, tan.id, f.datum, f.tipus, d(0) + 'T00:00');
      f.fizetesMod = b ? 'berlet' : 'alkalmi'; f.berletId = b ? b.id : null;
      var ig = d(x[1]) + 'T' + orara(percbe(f.kezdes) + idotartam(f) + 30);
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
      // 3. ütem / C: érkezés (a minta-naphoz igazítva) és honnan; a nem (kanca / herélt / mén) a lista elején van
      l.erkezesDatum = d(-(830 + i * 83));
      l.honnan = ['Mezőhegyesi ménes (kitalált)', '', 'Kisbéri tenyészet (kitalált)', '', 'Szolnoki lovarda (kitalált)', '', 'Hortobágyi tenyészet (kitalált)', '', 'Saját tenyésztés (kitalált)'][i] || '';
    });
    lovak[5].pihenonapok = [t];
    lovak[5].vitamin = { kell: true, mi: 'Ízületvédő (glükózamin)', adagolas: '1 adag reggel a müzlibe' };
    lovak[6].gyogyszer = { kell: true, mi: 'Fájdalomcsillapító paszta (állatorvosi előírás)', adagolas: 'reggel 1x, még 3 napig' };
    lovak[0].vitamin = { kell: true, mi: 'Szelén + E-vitamin', adagolas: 'este 30 g' };
    lovak[7].gazdaNev = 'Bértartó Viki'; lovak[7].gazdaTel = '+36 30 000 0101';
    lovak[7].megjegyzes = 'Bértartott ló, nem iskola ló.';
    lovak[8].gazdaNev = 'Bértartó Tamás'; lovak[8].gazdaTel = '+36 30 000 0102';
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
      { id: 's1', nev: 'Oktató Marika', szerep: 'oktato', telefon: '+36 30 000 0001' },
      { id: 's2', nev: 'Vezető edző Bence', szerep: 'oktato', telefon: '+36 30 000 0002' },
      { id: 's3', nev: 'Lovász Sanyi', szerep: 'lovasz', telefon: '+36 30 000 0003' }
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
    lovak[7].karamozas = { oraNap: 2, sav: 'delelott', megjegyzes: 'pokróccal, ha esik', kerte: 'Bértartó Viki', ido: d(-2) };
    for (var kn = -6; kn <= 13; kn++) {
      var kd = d(kn), kesz = kn < 0;
      allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p1', tipus: 'locsolas', datum: kd, kezdes: '12:00', perc: 30, kesz: kesz ? '12:20' : null, keszNev: kesz ? 'Lovász Sanyi' : '' });
      allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p1', tipus: 'boronalas', datum: kd, kezdes: '12:30', perc: 30, kesz: kesz ? '12:55' : null, keszNev: kesz ? 'Lovász Sanyi' : '' });
      if ((kn + 20) % 2 === 0) allapot.palyaKarbantartas.push({ id: 'kb' + (allapot.kovId++), palyaId: 'p2', tipus: 'boronalas', datum: kd, kezdes: '12:00', perc: 30, kesz: kesz ? '12:25' : null, keszNev: kesz ? 'Lovász Sanyi' : '' });
    }
    [['karamba', '08:30', ['l1', 'l2', 'l3', 'l4'], 'Nagy karámba, délben vissza.'],
     ['allatorvos', '10:00', ['l6'], 'Ízületi kontroll: Dr. Minta Orsolya (kitalált). Fogni kell a lovat.'],
     ['kovacs', '14:00', ['l7'], 'Körmölés, a bal első pata repedezik. Fogni kell.']].forEach(function (x) {
      allapot.feladatok.push({ id: 'fd' + (allapot.kovId++), datum: t, tipus: x[0], ido: x[1], loIdk: x[2], megjegyzes: x[3], kesz: null });
    });
    // v5: az almolás-csere napja lovanként eltér, hogy a box-soron mind a három szín látsszon (7 napos ciklus)
    var almNap = { l1: -9, l2: -7, l3: -2, l4: -1, l5: -3, l6: -8, l7: -1, l8: -4, l9: -1 };
    lovak.forEach(function (l, i) {
      if (!l.box) return;
      allapot.almolasNaplo.push({ id: 'al' + (allapot.kovId++), loId: l.id, datum: d(almNap[l.id] == null ? -1 : almNap[l.id]), ido: '08:' + pad(10 + i * 3), alom: l.alom, ki: 'Lovász Sanyi' });
    });

    // Egy hétnyi foglalás az aktuális héten; csak az kerül be, ami átmegy az ütközés-ellenőrzésen.
    var h = hetfo(t);
    // a megrendelő kérése: a demó-név utaljon a szerepkörre (Tanuló Gizi, Tanuló Feri, ...)
    var vendegek = ['Tanuló Gizi', 'Tanuló Feri', 'Tanuló Lili', 'Tanuló Zsófi', 'Tanuló Ádám', 'Tanuló Nóra',
                    'Tanuló Kata', 'Tanuló Dani', 'Tanuló Emma', 'Tanuló Bálint', 'Tanuló Panna', 'Tanuló Marci',
                    'Tanuló Dóra', 'Tanuló Levente', 'Tanuló Flóra', 'Tanuló Petra'];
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
    [[0, '18:00', 60, 'p1', 'sik', 'l8', 'Bértartó Viki', 'berto'],
     [0, '18:30', 45, 'p1', 'ugro', 'l9', 'Bértartó Tamás', 'berto'],
     [1, '17:00', 60, 'p2', 'ugro', 'l9', 'Bértartó Tamás', 'berto'],
     [2, '12:00', 30, 'p3', 'futoszar', 'l4', 'Oktató Marika', 'oktato'],
     [2, '19:00', 60, 'p1', 'sik', 'l8', 'Bértartó Viki', 'berto'],
     [3, '18:00', 30, 'p3', 'futoszar', 'l8', 'Bértartó Viki', 'berto'],
     [4, '16:00', 60, 'p1', 'sik', 'l9', 'Bértartó Tamás', 'berto']].forEach(function (e) {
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
      jel('j1', 'l7', 'lovasz:s3', 'Lovász Sanyi', 'Sántít', 'sürgős', 'Bal elsőre enyhén sántít ügetésben, a pata meleg.', d(-1) + 'T21:40', 'nyitott'),
      jel('j2', 'l2', 'oktato:s1', 'Oktató Marika', 'Nem evett', 'nem sürgős', 'Az esti zab fele maradt a vályúban.', d(-1) + 'T19:15', 'nyitott'),
      jel('j3', 'l9', 'berto:Bértartó Tamás', 'Bértartó Tamás', 'Itató / víz', 'nem sürgős', 'Fecske boxában lassan folyik az önitató.', d(-2) + 'T16:30', 'nyitott'),
      jel('j4', 'l1', 'lovasz:s3', 'Lovász Sanyi', 'Sérülés', 'nem sürgős', 'Kis horzsolás a jobb hátsón, lefertőtlenítve.', d(-5) + 'T08:05', 'lezart')
    ];
    // v6 / A4b (termékgazda 4. pont): a sürgős minta-jelzés tegnap 21:40 (esti állatorvos), így bármikor betöltve múltbeli
    allapot.jelzesek[0].nyugtazva = { vezeto: d(-1) + 'T21:45' };
    v4Minta(allapot, t);
    v5Minta(allapot, t);
    v6Minta(allapot, t);
    a3MintaNap(allapot, t);
    v6BerletInaktivMinta(allapot, t);
    v3cMinta(allapot, t);
    return allapot;
  }
  /* v6 / A3-javítás, minta-adat: a demó összegzője valós képet adjon. A demó betöltéskor a minta-nap ELŐTTI nap összegzőjét
     küldi ki (app.js render), ezért az a nap kipipálva: a napi rutin és a napi feladatok mind. A box-almolás NEM pipálódik (az
     istálló-nézet szándékosan mindhárom színt mutatja), így a lejárt almolás-csere és trágyaszedés marad: ez a két lejárt rutin-tétel. A minta-nap előtti napok érintetlen (semmilyen igazolás nélküli) órái rendezve, egy kivételével:
     a hét eleje így nem hagy 16-20 rendezetlen órát; a régi, részben igazolt minta-órák (bérlet, kettős igazolás) változatlanok. */
  /* v6 / A4, minta-adat: a vezető betöltéskor 3-5 egysoros értesítést lát (a termékgazda 10. feltétele): 1 sürgős jelzés (Pajkos,
     ma reggel), 1 „Nem evett” (tegnap este), 1 elmaradt rutin a tegnapi napról (18:00 Esti etetés: ez az egy tegnapi rutin-sor
     maradt kipipálatlan) és 1 szabadság-kérelem. Az értesítéseket ugyanazok a függvények állítják elő, mint élesben, a
     határidő + türelmi idő szerinti időponttal. A vezetői figyelő (vezetoErtesitesFigyelo) itt NEM indul: az első futása a
     demó betöltésekor alapállapotot vesz fel, így a minta egyéb, már korábban lejárt tételei nem zúdulnak rá a vezetőre. */
  function a4MintaErtesitesek(S, t) {
    var tegnap = napHozzaad(t, -1);
    napiRutin(S, tegnap).sorok.forEach(function (r) { if (!r.kesz) rutinPipal(S, tegnap, r.id, true, r.ido ? orara(Math.min(percbe(r.ido) + 10, 23 * 60 + 59)) : '17:00', felelosNev(S, '')); });
    var esti = napiRutin(S, tegnap).sorok.filter(function (r) { return r.ido === '18:00'; })[0];
    if (esti) {
      rutinPipal(S, tegnap, esti.id, false);
      // A4b: az esti etetés a napi feladatok közt is ott van („18:00 Etetés – este”); ugyanaz az esemény, ezért az is kimaradt
      napiFeladatok(S, tegnap).forEach(function (x) { if (x.ido === '18:00' && x.tipus === 'etetes' && x.kesz) feladatPipal(S, tegnap, x.kulcs, false); });
      var tt = hataridosTetelek(S, tegnap).filter(function (x) { return x.kulcs === 'r:' + esti.id; })[0];
      var hat = idopontPerc(tegnap, tt.ido) + (+beallitas(S, 'routine_grace_minutes') || 0);
      vezetoErtesit(S, 'elmaradt', elmaradtSzoveg(tt), percIdo(hat), 'elm:' + tegnap + ':' + tt.kulcs, elmaradtRef(tegnap, tt));
    }
    (S.jelzesek || []).forEach(function (j) { jelzesErtesites(S, j, j.ido); });
    var sz = (S.szabadsagok || []).filter(function (x) { return x.allapot === 'fuggo'; })[0];
    if (sz) { sz.letrehozva = tegnap + 'T08:15'; szabadsagErtesites(S, sz, sz.letrehozva); }
  }
  /* 3. ütem C, minta-adat: két kancának ellés- és ciklus-bejegyzés, két lónak kezelés (az egyik jelzésből, kontrollal 9 nap múlva;
     a másik régebbi, a kontrollja megvolt). Rögzített azonosítók (el9001.., ci9001.., kz9001..): a kovId nem csúszik el. */
  function v3cMinta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    // B2: a kanca tavasszal ellik, és tavasztól őszig ciklusos. Az ellések tavaszi napra esnek (a legutóbbi elmúlt tavasz, és az azelőtti);
    // a ciklusok április és szeptember között a mai naphoz, azon kívül a legutóbbi szezon végéhez (szeptember 30.) igazodnak.
    var tavasz = function (honap) { var e = +t.slice(0, 4); return (e + '-' + honap < t ? e : e - 1) + '-' + honap; };
    var szezonban = t.slice(5) >= '04-01' && t.slice(5) <= '09-30', szv = szezonban ? t : (t.slice(5) > '09-30' ? +t.slice(0, 4) : +t.slice(0, 4) - 1) + '-09-30';
    var c = function (n) { return napHozzaad(szv, n); };
    S.ellesNaplo = [
      { id: 'el9001', loId: 'l1', datum: tavasz('04-12'), csiko: 'Csillagfény, kanca csikó', megjegyzes: 'Reggel ellett, gond nélkül.', ki: 'vezeto' },
      { id: 'el9002', loId: 'l1', datum: (+tavasz('04-12').slice(0, 4) - 1) + '-03-28', csiko: 'Villám Jr., mén csikó', megjegyzes: '', ki: 'vezeto' },
      { id: 'el9003', loId: 'l9', datum: tavasz('05-03'), csiko: '', megjegyzes: 'A csikó a gazdánál maradt.', ki: 'vezeto' }
    ];
    S.ciklusNaplo = [
      { id: 'ci9001', loId: 'l1', kezdet: c(-51), megjegyzes: '', ki: 'lovasz:s3' },
      { id: 'ci9002', loId: 'l1', kezdet: c(-30), megjegyzes: 'Enyhe jelek.', ki: 'lovasz:s3' },
      { id: 'ci9003', loId: 'l1', kezdet: c(-9), megjegyzes: '', ki: 'lovasz:s3' },
      { id: 'ci9004', loId: 'l4', kezdet: c(-17), megjegyzes: '', ki: 'lovasz:s3' },
      { id: 'ci9005', loId: 'l9', kezdet: c(-12), megjegyzes: 'A gazda jelezte.', ki: 'vezeto' }
    ];
    // 3. ütem / F: ahol ma van ciklus-bejegyzés, ott a követés be van kapcsolva
    (S.lovak || []).forEach(function (l) { l.ciklusKovetes = loKanca(l) && S.ciklusNaplo.some(function (c) { return c.loId === l.id; }); });
    S.kezelesNaplo = [
      { id: 'kz9001', loId: 'l1', datum: d(-5), panasz: 'Horzsolás a jobb hátsó lábon', mivel: 'Lefertőtlenítés, sebkenőcs', ki: 'lovász', kontroll: d(9), kontrollMegvolt: null, jelzesId: 'j4', megjegyzes: '', rogzitette: 'lovasz:s3' },
      { id: 'kz9002', loId: 'l3', datum: d(-40), panasz: 'Köhögés a reggeli munka után', mivel: 'Állatorvosi vizsgálat', ki: 'állatorvos', kontroll: d(-26), kontrollMegvolt: d(-26), jelzesId: '', megjegyzes: '', rogzitette: 'vezeto' }
    ];
    var j4 = keres(S.jelzesek, 'j4');
    if (j4) j4.lezarva = d(-5);
  }
  /* 3. ütem A, utánpótlás (3A2): a bérlet-szűrők a mintán is látsszanak. Egy LEJÁRT bérlet (Tanuló Feri korábbi bérlete, 3 megtartott óra
     a 10-ből) és egy ELHASZNÁLT bérlet (Tanuló Zsófi 2 alkalmas próbabérlete, mindkét alkalom mögött megtartott óra, a lejárat a jövőben).
     A dátumok a minta-naphoz (t) igazodnak. Az azonosítók rögzítettek (b9001, b9002, f9001...), a kovId-hez nem nyúlnak, így a minta
     többi azonosítója nem csúszik el. Az órák a rendezettség minden kellékével (oktatói és tanítványi igazolás) múltbeliek, így
     a berletAllas megtartottnak számolja őket; az ütközés-ellenőrzés beosztás nélkül fut, az első szabad sávot veszi. */
  function v6BerletInaktivMinta(S, t) {
    var d = function (n) { return napHozzaad(t, n); };
    var tervek = [
      { id: 'b9001', tanulo: 't2', tipus: 'bt1', kezdet: d(-75), alkalom: 10, nev: null, orak: [-70, -55, -40], oktato: 's2' },
      { id: 'b9002', tanulo: 't4', tipus: 'bt1', kezdet: d(-45), alkalom: 2, nev: 'Próbabérlet (2 alkalom)', orak: [-40, -33], oktato: 's1' }
    ];
    var n = 0;
    tervek.forEach(function (tv) {
      var tan = keres(S.tanulok, tv.tanulo), bt = keres(S.berletTipusok, tv.tipus);
      if (!tan || !bt) return;
      var erv = tv.alkalom === bt.alkalom ? bt.ervenyesNap : 60;
      S.berletek.push({ id: tv.id, tanuloId: tan.id, tipusId: bt.id, nev: tv.nev || bt.nev, alkalom: tv.alkalom, kezdet: tv.kezdet,
                        lejarat: napHozzaad(tv.kezdet, erv - 1), oratipusok: (bt.oratipusok || []).slice() });
      tv.orak.forEach(function (nap) {
        var kesz = false;
        ['10:00', '11:30', '13:00', '14:30', '16:00'].forEach(function (kezd) {
          (S.lovak || []).filter(function (l) { return l.iskolalo; }).forEach(function (l) {
            if (kesz) return;
            var f = { id: 'f' + (9001 + n), datum: d(nap), kezdes: kezd, oktatoId: tv.oktato, tipus: 'egyeni', loId: l.id, palyaId: ORATIPUSOK.egyeni.alapPalya,
                      tanuloId: tan.id, nev: tan.nev, telefon: tan.telefon, szint: tan.szint, megjegyzes: '', allapot: 'aktiv', letrehozva: d(nap - 3), mintaLezajlott: true };
            if (foglalasEllenorzes(S, f, null, { beosztas: false }).length) return;
            var ig = d(nap) + 'T' + orara(Math.min(1439, percbe(kezd) + idotartam(f) + 30));
            f.fizetesMod = 'berlet'; f.berletId = tv.id; f.igazolas = { oktato: ig, tanulo: ig }; f.fizetesIgazolas = {};
            S.foglalasok.push(f); kesz = true; n++;
          });
        });
        if (!kesz) S.mintaKihagyott = (S.mintaKihagyott || 0) + 1;
      });
    });
  }
  function a3MintaNap(S, t) {
    var tegnap = napHozzaad(t, -1);
    function ido(x, p) { return x ? orara(Math.min(percbe(x) + p, 23 * 60 + 59)) : '17:00'; }
    napiRutin(S, tegnap).sorok.forEach(function (r) { if (!r.kesz) rutinPipal(S, tegnap, r.id, true, ido(r.ido, 10), 'Lovász Sanyi'); });
    napiFeladatok(S, tegnap).forEach(function (x) { if (!x.kesz && !x.csakLista) feladatPipal(S, tegnap, x.kulcs, true, ido(x.ido, 10), 'Lovász Sanyi'); });
    var erintetlen = (S.foglalasok || []).filter(function (f) {
      return f.datum < t && f.allapot !== 'lemondva' && !Object.keys(f.igazolas || {}).length && !Object.keys(f.fizetesIgazolas || {}).length;
    }).sort(function (a, b) { return oraKezdetPerc(b) - oraKezdetPerc(a); });
    erintetlen.slice(1).forEach(function (f) {
      var v = f.datum + 'T' + orara(Math.min(percbe(f.kezdes) + idotartam(f) + 15, 23 * 60 + 59));
      f.igazolas = { oktato: v, tanulo: v };
      if (f.fizetesMod === 'alkalmi') f.fizetesIgazolas = { fizetve: v, megkapta: v };
    });
  }

  return {
    SZEREP_MENU: SZEREP_MENU, SZEREP_JOGOK: SZEREP_JOGOK, KIEG_FAJTAK: KIEG_FAJTAK, TAKARMANY_KATEGORIAK: TAKARMANY_KATEGORIAK, LOMOZGATAS_FAJTAK: LOMOZGATAS_FAJTAK, APOLAS_TETELEK: APOLAS_TETELEK, ALOM_TIPUSOK: ALOM_TIPUSOK, ALOM_SZINT_SZOVEG: ALOM_SZINT_SZOVEG, TANULO_OKTATO: TANULO_OKTATO, LO_BEOSZTAS: LO_BEOSZTAS, ALAP_BEALLITASOK: ALAP_BEALLITASOK, szerepMenu: szerepMenu, menuCsoportok: menuCsoportok, szerepJoga: szerepJoga, beallitas: beallitas, foglalasiAblak: foglalasiAblak, ablakHiba: ablakHiba, beallitasMent: beallitasMent, terhelesJog: terhelesJog, loNapiKivetel: loNapiKivetel, loNapiMaxOra: loNapiMaxOra, loNapiKivetelAllit: loNapiKivetelAllit, uzenetKuld: uzenetKuld, uzenetekNekem: uzenetekNekem, naploGazdaKulcs: naploGazdaKulcs, rosszIdo: rosszIdo, atfoglal: atfoglal, bertoJog: bertoJog, ismetlodoFoglalas: ismetlodoFoglalas, sorozatTorol: sorozatTorol, sorozatAlkalmai: sorozatAlkalmai, utkozesFigyelo: utkozesFigyelo, utkozesSzoveg: utkozesSzoveg, ELMARADT_KULON_MAX: ELMARADT_KULON_MAX, aktivOktatok: aktivOktatok, tanuloOktatoi: tanuloOktatoi, tanuloOktatoJog: tanuloOktatoJog, oraLoJog: oraLoJog, oraLoCsere: oraLoCsere, tagokLista: tagokLista, tagModosit: tagModosit, tagTilt: tagTilt, tagTorol: tagTorol, tiltasHatasa: tiltasHatasa, belepesEngedett: belepesEngedett, szemelyAktivLovardai: szemelyAktivLovardai, szemelyAktivSzerepei: szemelyAktivSzerepei, bertoTakarmanyMent: bertoTakarmanyMent, bertoKeresFelvesz: bertoKeresFelvesz, bertoKeresTorol: bertoKeresTorol, napiBertoKeresek: napiBertoKeresek, bertoKeresAllapot: bertoKeresAllapot, loFotoAllit: loFotoAllit, egeszsegLathato: egeszsegLathato, tanuloEgeszsegMent: tanuloEgeszsegMent, tanuloOktatoAllit: tanuloOktatoAllit, szemelyzetAktiv: szemelyzetAktiv, almolasRogzit: almolasRogzit, oraLoValaszt: oraLoValaszt, tanuloAdatlapAdat: tanuloAdatlapAdat, berletSorszamTerv: berletSorszamTerv, visszajelzesAlap: visszajelzesAlap, visszajelzesSzoveg: visszajelzesSzoveg, visszajelzesKuld: visszajelzesKuld, lomozgatasRogzit: lomozgatasRogzit, apolasPipal: apolasPipal, apolasNap: apolasNap, apoloNapiLista: apoloNapiLista, feladatFelvesz: feladatFelvesz, alomCiklus: alomCiklus, alomUtolso: alomUtolso, alomAllapot: alomAllapot, alomRogzit: alomRogzit, istalloAlomAttekinto: istalloAlomAttekinto, napVegiOsszegzo: napVegiOsszegzo, napVegiErtesites: napVegiErtesites, vezetoErtesitesFigyelo: vezetoErtesitesFigyelo, jelzesErtesites: jelzesErtesites, VEZETO_SOR_MAX: VEZETO_SOR_MAX, lovaszNapVegeSzoveg: lovaszNapVegeSzoveg, rutinCsoport: rutinCsoport, VEZETO_ERTESITES_MAX: VEZETO_ERTESITES_MAX, DOLGOZO_ERTESITES_MAX: DOLGOZO_ERTESITES_MAX, v5Kiegeszit: v5Kiegeszit, lezarasErintiE: lezarasErintiE, idopontPerc: idopontPerc,
    TARTASMODOK: TARTASMODOK, FIZETES_KINEL: FIZETES_KINEL, LO_SZINTEK: LO_SZINTEK, OKTATAS_FAJTAK: OKTATAS_FAJTAK, ISKOLA_SZINTEK: ISKOLA_SZINTEK,
    ISTALLO_ELEMEK: ISTALLO_ELEMEK, PALYA_LEZARAS_OKOK: PALYA_LEZARAS_OKOK, TERHELES_SZOVEG: TERHELES_SZOVEG, ALAPLISTA: ALAPLISTA,
    ERTESITES_ELSO_PERC: ERTESITES_ELSO_PERC, ERTESITES_ISMETLES_PERC: ERTESITES_ISMETLES_PERC,
    datumE: datumE, idoE: idoE, egeszE: egeszE, mostPerc: mostPerc, percIdopont: percIdopont, oraVegePerc: oraVegePerc,
    tanuloKiskoru: tanuloKiskoru, fizetoKulcs: fizetoKulcs, atvevoKulcs: atvevoKulcs, oraRendezes: oraRendezes, oraIgazol: oraIgazol,
    lemondhatoE: lemondhatoE, foglalasLemond: foglalasLemond, hetiMaxNapja: hetiMaxNapja,
    oraFizetve: oraFizetve, oraMegkaptam: oraMegkaptam, tanuloRendezetlenOrai: tanuloRendezetlenOrai, foglalasFuggo: foglalasFuggo,
    kovetkezoOra: kovetkezoOra, ertesitesek: ertesitesek, ertesitesekNekem: ertesitesekNekem,
    berletTipusEllenorzes: berletTipusEllenorzes, berletTipusMent: berletTipusMent, berletTipusTorol: berletTipusTorol, berletKiad: berletKiad,
    berletAllas: berletAllas, berletSzures: berletSzures, berletBesorolas: berletBesorolas, berletSzuroAlap: berletSzuroAlap, berletSzuroAlapE: berletSzuroAlapE, nevKulcs: nevKulcs, nevEgyezik: nevEgyezik, BERLET_ALLAPOTOK: BERLET_ALLAPOTOK, berletSorszam: berletSorszam, alkalmasBerlet: alkalmasBerlet, tanuloBerletei: tanuloBerletei, oktatoOrai: oktatoOrai,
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
    hontalanLovak: hontalanLovak, napok: napok, loStat: loStat, palyaStat: palyaStat, oktatoStat: oktatoStat, ADAT_VERZIO: ADAT_VERZIO, KIADAS: KIADAS, ORATIPUSOK: ORATIPUSOK, SZINTEK: SZINTEK,
    ETKEZESEK: ETKEZESEK, JELZES_TIPUSOK: JELZES_TIPUSOK, SURGOSSEGEK: SURGOSSEGEK, NAPNEVEK: NAPNEVEK,
    pad: pad, napHozzaad: napHozzaad, napKulonbseg: napKulonbseg, ma: ma, hetNapja: hetNapja, hetfo: hetfo,
    percbe: percbe, orara: orara, datumSzoveg: datumSzoveg,
    esedekesseg: esedekesseg, aktualisRekordok: aktualisRekordok, lejaroTetelek: lejaroTetelek,
    keres: keres, idotartam: idotartam, atfed: atfed, aktivFoglalasok: aktivFoglalasok, loNapiPerc: loNapiPerc,
    foglalasEllenorzes: foglalasEllenorzes, javasoltLo: javasoltLo, alkalmasLovak: alkalmasLovak,
    szabadIdopontok: szabadIdopontok, telefonNormal: telefonNormal, telefonErvenyes: telefonErvenyes,
    etetesiAdag: etetesiAdag, etetesAllapot: etetesAllapot, mintaAdat: mintaAdat,
    // v6 (2. ütem, A blokk)
    gondviselo: gondviselo, tanuloGondviseloje: tanuloGondviseloje, gondviseloGyerekei: gondviseloGyerekei, szuloGondviseloId: szuloGondviseloId,
    gondviseloFelvesz: gondviseloFelvesz, gondviseloKontakt: gondviseloKontakt, gondviseloNelkuliKiskoruak: gondviseloNelkuliKiskoruak,
    tanuloKiskoruJelol: tanuloKiskoruJelol, tanuloNevebenJog: tanuloNevebenJog, tanuloFoglal: tanuloFoglal, tanuloLemond: tanuloLemond,
    lemondasiHatarido: lemondasiHatarido, lemondasFeltetel: lemondasFeltetel, gyerekAdatSzerkeszthet: gyerekAdatSzerkeszthet, gyerekAdatNaplo: gyerekAdatNaplo,
    loFigyelmeztetes: loFigyelmeztetes,
    gyerekAdatMent: gyerekAdatMent, gondviseloMent: gondviseloMent, fiokAtadas: fiokAtadas, LOTILTO_JELZESEK: LOTILTO_JELZESEK,
    loTiltoJelzese: loTiltoJelzese, loAllatorvosiTiltasa: loAllatorvosiTiltasa, loEgeszsegHibak: loEgeszsegHibak,
    allatorvosiTiltasAllit: allatorvosiTiltasAllit, allatorvosiTiltasTorol: allatorvosiTiltasTorol, loAkadalyok: loAkadalyok,
    loFelulbiralhat: loFelulbiralhat, loValasztoLista: loValasztoLista, loFelulbiralas: loFelulbiralas,
    EGESZSEGUGYI_JELZESEK: EGESZSEGUGYI_JELZESEK, napVegiKivetelek: napVegiKivetelek,
    napOsszegzo: napOsszegzo, napokOsszegzo: napokOsszegzo, loKovetkezoOra: loKovetkezoOra, v6Kiegeszit: v6Kiegeszit, CIKLUS_NAP: CIKLUS_NAP, KEZELO_KIK: KEZELO_KIK, LO_NEMEK: LO_NEMEK, NAPLO_JOG_HIBA: NAPLO_JOG_HIBA, loKanca: loKanca, loNaploJog: loNaploJog,
    erkezesOta: erkezesOta, kovetkezoCiklus: kovetkezoCiklus, kontrollEsedekesseg: kontrollEsedekesseg, loNaploNezet: loNaploNezet, loErkezesEllenorzes: loErkezesEllenorzes,
    ellesRogzit: ellesRogzit, ciklusRogzit: ciklusRogzit, kezelesRogzit: kezelesRogzit, kontrollMegvoltRogzit: kontrollMegvoltRogzit, loNaploTorol: loNaploTorol, kezelesElotolt: kezelesElotolt, LEZARAS_OKOK: LEZARAS_OKOK, palyaLezarasOkkal: rosszIdo,
    // v6 (2. ütem, B blokk) és az A-tétel
    lemondasiDijFelvesz: lemondasiDijFelvesz, rendezendoTetelek: rendezendoTetelek, dijAtvevo: dijAtvevo, dijFizetve: dijFizetve, dijMegkaptam: dijMegkaptam, dijElenged: dijElenged,
    FELADAT_SZEREPEK: FELADAT_SZEREPEK, feladatLeiras: feladatLeiras, feladatBlokkok: feladatBlokkok, rutinCsoportPipal: rutinCsoportPipal,
    dolgozoiFeladatok: dolgozoiFeladatok, feladatModosit: feladatModosit, feladatTorol: feladatTorol, loVisszajelzesIr: loVisszajelzesIr, loVisszajelzesei: loVisszajelzesei,
    atadasHatarido: atadasHatarido, oktatoFoglaltOka: oktatoFoglaltOka, atadasJeloltek: atadasJeloltek, nyitottAtadas: nyitottAtadas, oraAtadasKezd: oraAtadasKezd,
    oraAtadasElfogad: oraAtadasElfogad, atadasIndit: atadasIndit, atadasTenylegesHatarido: atadasTenylegesHatarido, szabadsagErintettOrak: szabadsagErintettOrak,
    elokeszitesIdo: elokeszitesIdo, tanuloNyitottDijai: tanuloNyitottDijai, oraAttesz: oraAttesz, ujIdopontAjanlat: ujIdopontAjanlat, atadasFigyelo: atadasFigyelo, nyitottKerelmek: nyitottKerelmek,
    modositasValasz: modositasValasz, elokeszitesValaszthato: elokeszitesValaszthato, tanuloElokeszitesJelol: tanuloElokeszitesJelol,
    ISKOLA_ALCSOPORTOK: ISKOLA_ALCSOPORTOK, loPoni: loPoni, iskolaAlcsoportban: iskolaAlcsoportban, loBesorolas: loBesorolas, loPoniAllit: loPoniAllit,
    SULYHATAR_MIN: SULYHATAR_MIN, SULYHATAR_MAX: SULYHATAR_MAX, sulyhatarErtek: sulyhatarErtek, loSulyhatarAllit: loSulyhatarAllit, sulyhatarSzoveg: sulyhatarSzoveg,
    ciklusKoveti: ciklusKoveti, ciklusKapcsolJog: ciklusKapcsolJog, ciklusKovetesAllit: ciklusKovetesAllit, foglalasFigyelmeztetesek: foglalasFigyelmeztetesek,
    LO_KATEGORIAK: LO_KATEGORIAK, loKategoria: loKategoria, lovakSzurve: lovakSzurve, loCsoportMent: loCsoportMent, loCsoportTorol: loCsoportTorol,
    loCsoportokAllit: loCsoportokAllit, loElhelyez: loElhelyez, NAPTAR_FAJTAK: NAPTAR_FAJTAK, naptarSzereplok: naptarSzereplok, naptarTetelek: naptarTetelek,
    tanulokSzurve: tanulokSzurve, tanuloKartyaAdat: tanuloKartyaAdat, SZABADSAG_SZEREPEK: SZABADSAG_SZEREPEK, szabadsagonVan: szabadsagonVan,
    szabadsagSzemely: szabadsagSzemely, szabadsagIg: szabadsagIg, szabadsagErintett: szabadsagErintett
  };
});
