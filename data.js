/* Szabad Hétvége, teszt-weboldal: közös adat és logika (kereső + szálláslap).
   Minden szállás, név, cím, számlaszám KITALÁLT. A fizetés szimulált, pénz nem mozdul.
   Böngészőben: window.SH. Node-ban: module.exports (a logikai próbához). */
(function (root) {
  "use strict";

  /* ---------- dátum ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function parse(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); }
  function localToday() { var n = new Date(); return n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate()); }
  var TODAY = localToday();
  function addDays(s, n) { var d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function dow(s) { return parse(s).getUTCDay(); } /* 0 = vasárnap */
  function isDate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s; }
  function isWeekendNight(d) { var w = dow(d); return w === 5 || w === 6; } /* péntek és szombat éjszaka */

  var MON = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];
  var MONFULL = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
  var DOW = ["v", "h", "k", "sze", "cs", "p", "szo"];
  /* v19: a nyelvváltó (i18n.js) a data.js előtt beállítja a SH_LANG-ot; angolul és németül a dátum is a nyelv szerint íródik */
  var LANG = (function () { try { var l = root.SH_LANG; return l === "en" || l === "de" ? l : "hu"; } catch (e) { return "hu"; } })();
  if (LANG === "en") {
    MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    MONFULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  } else if (LANG === "de") {
    MON = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
    MONFULL = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    DOW = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  }
  function hd(s, noDow) {
    var d = parse(s), w = noDow ? "" : " (" + DOW[d.getUTCDay()] + ")";
    if (LANG === "en") return MON[d.getUTCMonth()] + " " + d.getUTCDate() + w;
    if (LANG === "de") return d.getUTCDate() + ". " + MON[d.getUTCMonth()] + w;
    return MON[d.getUTCMonth()] + " " + d.getUTCDate() + "." + w;
  }
  function hrange(a, b) { return hd(a) + " – " + hd(b); }
  function monthAdd(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + "-" + pad(m + 1); }
  function monthLabel(ym) { return LANG === "hu" ? ym.slice(0, 4) + ". " + MONFULL[+ym.slice(5, 7) - 1] : MONFULL[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4); }
  function nextFriday(from) { var d = from || TODAY; var k = (5 - dow(d) + 7) % 7; return addDays(d, k === 0 ? 0 : k); }

  /* ---------- pénz ---------- */
  var NB = " ";
  function ft(n) { n = Math.round(n || 0); var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB); return (n < 0 ? "-" : "") + s + NB + "Ft"; }
  function round100(n) { return Math.round(n / 100) * 100; }

  /* ---------- seedelt véletlen ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- felszereltség ---------- */
  /* a "kutya" kulcs belső név maradt (a régi mentések miatt), a felületen mindenhol "kisállat" */
  var AMEN = {
    kutya: "Kisállatbarát", medence: "Medence", merulomedence: "Merülőmedence", jakuzzi: "Jakuzzi", dezsa: "Dézsa",
    finnszauna: "Finn szauna", infraszauna: "Infraszauna",
    kandallo: "Kandalló", legkondi: "Légkondicionáló", gyerek: "Gyerekbarát", wifi: "Wifi", parkolas: "Parkolás", evtolto: "Elektromosautó-töltő",
    kert: "Kert, grill", akadaly: "Kerekesszékkel akadálymentes",
    /* egység-szintű felszereltség */
    kulonallo: "Különálló ház", konyha: "Felszerelt konyha", teakonyha: "Teakonyha", mosogep: "Mosógép", mosogatogep: "Mosogatógép", nappali: "Külön nappali",
    furdo: "Saját fürdőszoba", kozosfurdo: "Közös fürdőszoba", egyagy: "Egyszemélyes ágy", franciaagy: "Kétszemélyes ágy",
    potagy: "Pótágy", gyerekagy: "Babaágy", gyermekagy: "Gyerekágy", tornac: "Saját tornác",
    /* v9: babás felszereltség (egységenként pipálható, a keresőben szűrhető, az adatlapon külön blokk) */
    pelenkazo: "Pelenkázó", pelenkaskuka: "Külön pelenkás kuka", csuszasgatlo: "Csúszásgátló a kádhoz", etetoszek: "Etetőszék",
    konnektorvedo: "Konnektorvédő", lepcsoracs: "Lépcsőrács", bili: "Bili", gyerekevoeszkoz: "Gyerek evőeszköz"
  };
  var BABY_AMEN = ["pelenkazo", "pelenkaskuka", "csuszasgatlo", "etetoszek", "konnektorvedo", "lepcsoracs", "bili", "gyerekevoeszkoz"];
  /* a pótágy nem kézzel jelölt felszereltség: az egység pótágy-számából (extraBeds > 0) adódik */
  /* v9: a babaágy sem: az egység babaágy-számából (cribs > 0) adódik */
  /* v10: a gyerekágy is (kidBeds > 0). A kulcs "gyermekagy", mert a régi "gyerekagy" kulcs a BABAÁGYÉ (v9 előtti adat) */
  var DERIVED_AMEN = ["potagy", "gyerekagy", "gyermekagy"];
  /* v10: gyerekágy a babakor (cfg.babyAge) és e kor KÖZÖTT jelölhető, a határt is beleértve (alapból 3-10 évesek) */
  var KID_BED_MAX_AGE = 10;
  var AMEN_GROUPS = [
    ["Wellness", ["jakuzzi", "dezsa", "finnszauna", "infraszauna", "medence", "merulomedence"]],
    ["Kényelem", ["kandallo", "legkondi", "wifi", "parkolas", "evtolto", "akadaly", "kert", "tornac", "kulonallo", "nappali", "gyerek"]],
    ["Konyha", ["konyha", "teakonyha", "mosogatogep", "mosogep"]],
    ["Fürdő és alvás", ["furdo", "kozosfurdo", "egyagy", "franciaagy", "potagy"]],
    ["Babás felszereltség", ["gyerekagy", "gyermekagy"].concat(BABY_AMEN)],
    ["Kisállat", ["kutya"]]
  ];
  var FILTER_AMEN = ["kutya", "jakuzzi", "dezsa", "finnszauna", "infraszauna", "medence", "merulomedence", "kandallo", "legkondi", "wifi", "parkolas", "evtolto", "akadaly",
    "mosogep", "mosogatogep", "egyagy", "franciaagy", "potagy", "gyerekagy", "gyermekagy"].concat(BABY_AMEN);
  /* ellátás: árát fő / éj alapon a szállásadó adja meg; a "reggeli az árban" és az önellátó felár nélküli */
  var MEALS = { onellato: "Önellátó", reggeli: "Reggeli felár ellenében", reggeliar: "Reggeli az árban", felpanzio: "Félpanzió felár ellenében", felpanzioar: "Félpanzió az árban",
    allinclusive: "Teljes ellátás felár ellenében (all inclusive)", allinclusivear: "Teljes ellátás az árban (all inclusive)" };
  var MEAL_KEYS = ["onellato", "reggeli", "reggeliar", "felpanzio", "felpanzioar", "allinclusive", "allinclusivear"];
  var MEAL_PRICED = { reggeli: 1, felpanzio: 1, allinclusive: 1 };
  /* v12: az „árban” (felár nélküli) változat párja a felárasnak; egy szálláson egyszerre csak az egyik lehet bekapcsolva.
     A régi mentésben a felpanzio / allinclusive kulcs a felárast jelenti (változatlanul). */
  var MEAL_INCL = { reggeli: "reggeliar", felpanzio: "felpanzioar", allinclusive: "allinclusivear" };
  var MEAL_INCL_KEYS = { reggeliar: "reggeli", felpanzioar: "felpanzio", allinclusivear: "allinclusive" };
  /* a kereső ellátás-szűrője: a félpanzió és a teljes ellátás mindkét változatot megtalálja, az „árban” csak a felár nélkülit
     (a reggeli két változata külön szűrő maradt, ahogy eddig) */
  var MEAL_FILTERS = [["onellato", "Önellátó"], ["reggeli", "Reggeli felár ellenében"], ["reggeliar", "Reggeli az árban"],
    ["felpanzio", "Félpanzió (az árban vagy felár ellenében)"], ["felpanzioar", "Félpanzió az árban"],
    ["allinclusive", "Teljes ellátás, all inclusive (az árban vagy felár ellenében)"], ["allinclusivear", "Teljes ellátás az árban (all inclusive)"]];
  var MEAL_GROUP = { felpanzio: ["felpanzio", "felpanzioar"], allinclusive: ["allinclusive", "allinclusivear"] };
  var AREA = { erdei: "Erdei környezet", vizparti: "Vízparti, tóparti", kilatas: "Kilátás", csaladbarat: "Családbarát" };
  var LANGS = { hu: "magyar", en: "angol", de: "német", sk: "szlovák", ro: "román", hr: "horvát", pl: "lengyel", fr: "francia", it: "olasz" };
  /* a szálláson elfogadott fizetési módok (tájékoztató); az online kártya és az átutalás a Fizetés beállításból jön */
  var PAYM = { keszpenz: "Készpénz", kartya: "Bankkártya a helyszínen", szep: "SZÉP-kártya", atutalas: "Banki átutalás", online: "Online bankkártya" };
  var PAYM_MANUAL = ["keszpenz", "kartya", "szep"];
  var REGIONS = ["Bükk", "Balaton-felvidék", "Őrség", "Zemplén", "Mátra"];

  /* ---------- szezonok (évről évre ugyanazok, a mai évtől számolva) ---------- */
  /* alapértelmezett szezonok, évente ismétlődő HH-NN határokkal; a szállásadói beállítás szállásonként felülírja */
  var DEF_SEASONS = [
    { name: "Ünnepi időszak", from: "12-22", to: "01-02", pct: 30, min: 3 },
    { name: "Téli csend", from: "01-07", to: "02-28", pct: -10, min: 0 },
    { name: "Nyári főszezon", from: "06-20", to: "08-31", pct: 20, min: 3 }
  ];
  function mmddOk(s) { return typeof s === "string" && /^\d{2}-\d{2}$/.test(s) && isDate("2024-" + s); } /* 2024: szökőév, a 02-29 is létezik */
  function expandSeasons(list) {
    /* a tavalyitól három évre előre: az előfoglalási ablak legfeljebb 36 hónap, és a szezonnak azon belül mindenhol élnie kell */
    var y0 = +TODAY.slice(0, 4), out = [];
    [y0 - 1, y0, y0 + 1, y0 + 2, y0 + 3].forEach(function (y) {
      list.forEach(function (x) {
        if (!mmddOk(x.from) || !mmddOk(x.to)) return;
        out.push({ name: x.name, from: y + "-" + x.from, to: (x.to < x.from ? y + 1 : y) + "-" + x.to, pct: +x.pct || 0, min: +x.min || 0 });
      });
    });
    return out;
  }
  var SEASONS = expandSeasons(DEF_SEASONS);
  function seasonFor(d, p) { var L = p && p.seasonList ? p.seasonList : SEASONS; for (var i = 0; i < L.length; i++) { var x = L[i]; if (x.from <= d && d <= x.to) return x; } return null; }
  function addMonths(s, n) { var d = parse(s); var day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); var last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return iso(d); }

  /* ---------- extrák ---------- */
  var EXTRAS = {
    dezsa: { id: "dezsa", name: "Fűtött dézsa egy estére", price: 12000, unit: "alkalom" },
    tuzifa: { id: "tuzifa", name: "Bekészített tűzifa a kandallóhoz", price: 4000, unit: "alkalom" },
    kesoi: { id: "kesoi", name: "Késői távozás 14 óráig", price: 6000, unit: "alkalom" },
    bicikli: { id: "bicikli", name: "Kerékpár bérlés", price: 3000, unit: "fo-nap" },
    agynemu: { id: "agynemu", name: "Babaágy és etetőszék", price: 0, unit: "alkalom", note: "ingyenes, de jelezd előre" }
  };
  var UNIT_TXT = { "fo-ej": "fő / éj", "alkalom": "alkalom", "fo-nap": "fő / nap", "ej": "éj" };
  function extraMult(e, persons, nights) { if (e.unit === "fo-ej" || e.unit === "fo-nap") return persons * nights; if (e.unit === "ej") return nights; return 1; }

  /* ---------- kitalált szállások ---------- */
  /* Az új mezők (v5): meals (ellátás, fő/éj ár), area (környék), langs (beszélt nyelvek), paym (helyszíni fizetési módok),
     cancel (díjmentes lemondás: napok, utána díj), geo (térkép, kitalált pont a falu mellett), pics (képek az ellátáshoz
     és a szolgáltatásokhoz), pay (előleg-ütemterv). A koordináták a település környékére mutatnak, a cím kitalált. */
  /* sajatFoglalo: a szállás a Szabad Hétvége foglalóját használja-e (alapból igen). Ha igen, a keresőben is foglalható,
     a szállás saját foglaló-felületével; ha nem, a "Foglalás" gomb a kulsoUrl címre visz, új lapon. A demóban két szállás ilyen. */
  var PROPS = [
    {
      id: "bukki-kucko", name: "Bükki Kuckó Vendégház", village: "Szilvásvárad környéke", region: "Bükk", hue: [152, 30],
      rating: 4.9, reviews: 48, maxGuests: 6, rooms: 3, baths: 2, basePrice: 38000, weekendPct: 20, minNights: 2, minWeekend: 2,
      inclGuests: 4, extraGuestFee: 4000, cleaning: 12000, ifa: 450, dogFee: 3000, depositPct: 30,
      amen: ["kutya", "dezsa", "jakuzzi", "kandallo", "gyerek", "wifi", "parkolas", "kert", "evtolto"],
      extras: ["dezsa", "tuzifa", "kesoi", "agynemu"],
      short: "Erdőszéli porta három lakóegységgel: kis ház dézsával, jakuzzis apartman és tornácos szoba, a Szalajka-völgy közelében.",
      host: "Kertész Ilona és Bence", ownSite: true, plan: "pro",
      address: "3348 Szilvásvárad, Erdőalja utca 7. (kitalált cím)", geo: [48.0975, 20.3905],
      meals: { onellato: { on: true }, reggeli: { on: true, price: 3500, note: "falusi tojás, helyi sajt, lekvár" } },
      area: ["erdei", "kilatas", "csaladbarat"], langs: ["hu", "en", "de"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 14, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 0, second: { mode: "teljes", pct: 30, days: 7 } },
      pics: { meals: { reggeli: "img/kucko-konyha.jpg" }, amen: { dezsa: "img/kucko-dezsa.jpg", kandallo: "img/kucko-nappali.jpg", kert: "img/kucko-kilatas.jpg" } },
      /* v13: a minta-szállás: képvetítéses fejléc a kuckó-képekből; a videó helye előre kitöltve (a fájl még nincs feltöltve) */
      look: { header: "video", video: "bukki-kucko.mp4", videoAt: 0 },  /* v17: a videó a képsor első tétele is (a kártyákon főkép) */
      /* három külön lakóegység, különböző felszereltséggel; mindegyiknek saját ára, minimuma és naptára van */
      units: [
        {
          id: "erdei-haz", name: "Erdei ház", kind: "Különálló kis ház a kert végében",
          short: "Különálló kis ház két hálószobával, kandallóval és saját fűtött dézsával a kert végében. Kisállattal is jöhettek.",
          sleep: "franciaágy + 2 különálló ágy, pótágy a nappaliban",
          beds: 4, extraBeds: 1, rooms: 2, baths: 1, basePrice: 34000, weekendPct: 20, minNights: 2, minWeekend: 2,
          extraGuestFee: 4000, cleaning: 10000, dogFee: 3000,
          amen: ["kulonallo", "kutya", "dezsa", "kandallo", "konyha", "mosogep", "mosogatogep", "gyerek", "wifi", "parkolas", "kert", "evtolto", "furdo", "franciaagy", "egyagy",
            "pelenkazo", "pelenkaskuka", "csuszasgatlo", "etetoszek", "konnektorvedo"],
          cribs: 2,
          extras: ["dezsa", "tuzifa", "kesoi", "agynemu"],
          img: "img/kucko-hero.jpg", img2: "img/kucko-dezsa.jpg", illus: "kert"
        },
        {
          id: "patak-apartman", name: "Patak-apartman", kind: "Apartman a főépület patak felőli oldalán",
          short: "Hálószoba és külön nappali kanapéággyal, felszerelt konyha és jakuzzi a fürdőben. Kisállatot ide nem fogadunk.",
          sleep: "franciaágy + kanapéágy a nappaliban",
          beds: 2, extraBeds: 1, rooms: 1, baths: 1, basePrice: 27000, weekendPct: 20, minNights: 2, minWeekend: 2,
          extraGuestFee: 3500, cleaning: 7000, dogFee: 0,
          amen: ["jakuzzi", "nappali", "konyha", "mosogatogep", "legkondi", "wifi", "parkolas", "kert", "evtolto", "furdo", "franciaagy"],
          extras: ["kesoi"],
          img: "img/kucko-nappali.jpg", illus: "belso"
        },
        {
          id: "tornacos-szoba", name: "Tornácos szoba", kind: "Stúdió a tornác felől",
          short: "Kétszemélyes stúdió saját fürdővel és teakonyhával, ajtaja küszöb nélkül a tornácra nyílik. A legolcsóbb egységünk, babaágy kérhető.",
          sleep: "franciaágy, babaágy kérésre",
          beds: 2, extraBeds: 0, rooms: 0, baths: 1, basePrice: 19000, weekendPct: 15, minNights: 1, minWeekend: 2,
          extraGuestFee: 0, cleaning: 4000, dogFee: 0,
          amen: ["furdo", "teakonyha", "tornac", "gyerekagy", "gyerek", "wifi", "parkolas", "kert", "akadaly", "franciaagy"],
          extras: ["kesoi", "agynemu"],
          img: "img/kucko-haloszoba.jpg", illus: "halo"
        }
      ]
    },
    {
      id: "somfa-lak", name: "Somfa Lak", village: "Bükkszentkereszt", region: "Bükk", hue: [128, 26],
      rating: 4.7, reviews: 31, maxGuests: 3, rooms: 1, baths: 1, basePrice: 27000, weekendPct: 15, minNights: 1, minWeekend: 2,
      inclGuests: 2, extraGuestFee: 3000, cleaning: 6000, ifa: 400, dogFee: 0, depositPct: 30,
      amen: ["dezsa", "finnszauna", "merulomedence", "kandallo", "wifi", "konyha", "furdo", "franciaagy"], extras: ["dezsa", "tuzifa", "kesoi"],
      adultsOnly: true,
      short: "Kis faház közvetlenül az erdő mellett, finn szaunával, merülőmedencével és fatüzelésű dézsával. Pároknak ideális, csak felnőtteket fogadunk. Saját parkoló nincs, az autó a falu parkolójában marad.", host: "Somogyi Kata", plan: "alap",
      address: "3557 Bükkszentkereszt, Somfa köz 2. (kitalált cím)", geo: [48.0689, 20.6312],
      meals: { reggeliar: { on: true } },
      area: ["erdei"], langs: ["hu", "en"], paym: ["keszpenz", "szep"],
      cancel: { free: true, days: 7, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 3, second: { mode: "nincs", pct: 0, days: 2 } },
      pics: { meals: { reggeliar: "img/somfa-lak-4-terasz.jpg" }, amen: { dezsa: "img/somfa-lak.jpg" } }
    },
    {
      id: "patakparti-pajta", name: "Patakparti Pajta", village: "Mónosbél", region: "Bükk", hue: [168, 30],
      rating: 4.8, reviews: 62, maxGuests: 10, rooms: 4, baths: 3, basePrice: 62000, weekendPct: 20, minNights: 2, minWeekend: 2,
      inclGuests: 6, extraGuestFee: 4500, cleaning: 18000, ifa: 400, dogFee: 3000, depositPct: 30,
      amen: ["kutya", "medence", "gyerek", "wifi", "parkolas", "kert", "akadaly", "legkondi", "konyha", "mosogep", "mosogatogep", "furdo", "franciaagy", "egyagy", "gyerekagy",
        "pelenkazo", "etetoszek", "lepcsoracs", "bili"], kidBeds: 1,
      extras: ["bicikli", "agynemu", "kesoi"],
      short: "Átalakított pajta a patak partján, négy hálószobával, kültéri medencével és hosszú közös asztallal. Nagy társaságnak.", host: "Gál Márton", plan: "premium",
      address: "3345 Mónosbél, Patak sor 11. (kitalált cím)", geo: [48.0372, 20.3418],
      meals: { onellato: { on: true }, reggeli: { on: true, price: 3000 }, felpanzio: { on: true, price: 7500, note: "reggeli és háromfogásos vacsora" } },
      area: ["vizparti", "erdei", "csaladbarat"], langs: ["hu", "en", "sk"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 30, fee: "pct", feePct: 50 },
      pay: { depositDays: 5, second: { mode: "pct", pct: 40, days: 14 } },
      pics: { meals: { felpanzio: "img/patakparti-pajta-2-belso.jpg" }, amen: { medence: "img/patakparti-pajta.jpg" } }
    },
    {
      id: "preshaz-a-hegyen", name: "Présház a Hegyen", village: "Köveskál", region: "Balaton-felvidék", hue: [340, 26],
      sajatFoglalo: false, kulsoUrl: "https://www.preshazahegyen.example/foglalas", plan: "premium",
      /* v22: hirdetési mód (foglaló nélkül): a szabad napok a szállás saját naptárából, iCal-ból átvéve (demó: statikus adat, napok a mai naptól) */
      ical: { url: "https://example.com/preshaz-a-hegyen/naptar.ics", synced: "ma 06:00 (helyi idő)", busy: [[1, 4], [6, 8], [12, 15], [19, 23], [27, 29], [33, 37], [41, 44], [48, 51], [55, 58], [62, 66], [70, 72], [76, 80], [84, 87], [91, 94], [98, 101], [105, 108], [112, 116], [119, 122]] },
      rating: 4.9, reviews: 27, maxGuests: 2, rooms: 1, baths: 1, basePrice: 36000, weekendPct: 25, minNights: 2, minWeekend: 2,
      inclGuests: 2, extraGuestFee: 0, cleaning: 7000, ifa: 600, dogFee: 0, depositPct: 50,
      amen: ["jakuzzi", "kandallo", "parkolas", "legkondi", "evtolto", "teakonyha", "furdo", "franciaagy"], extras: ["dezsa", "kesoi"],
      short: "Régi présház a szőlő közepén, kilátással a Káli-medencére. Kétszemélyes, csendes pihenésre: szándékosan nincs wifi.", host: "Vincze Dóra",
      address: "8274 Köveskál, Hegyi út 3. (kitalált cím)", geo: [46.8826, 17.6085],
      meals: { allinclusivear: { on: true, note: "reggeli, vacsora a présház teraszán, házi bor" } },
      area: ["kilatas"], langs: ["hu", "de"], paym: ["keszpenz", "kartya"],
      cancel: { free: false, days: 0, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 0, second: { mode: "teljes", pct: 0, days: 2 } },
      pics: { meals: { allinclusivear: "img/preshaz-a-hegyen-2-borospince.jpg" }, amen: { jakuzzi: "img/preshaz-a-hegyen-3-nappali.jpg" } }
    },
    {
      id: "bazaltkert", name: "Bazaltkert Vendégház", village: "Kapolcs", region: "Balaton-felvidék", hue: [95, 26],
      rating: 4.6, reviews: 40, maxGuests: 7, rooms: 3, baths: 2, basePrice: 46000, weekendPct: 20, minNights: 2, minWeekend: 2,
      inclGuests: 4, extraGuestFee: 3500, cleaning: 12000, ifa: 500, dogFee: 2500, depositPct: 30,
      amen: ["kutya", "finnszauna", "medence", "gyerek", "wifi", "parkolas", "kert", "konyha", "mosogep", "mosogatogep", "furdo", "franciaagy", "egyagy",
        "pelenkazo", "pelenkaskuka", "csuszasgatlo", "etetoszek", "gyerekevoeszkoz", "bili"], cribs: 2, kidBeds: 2, extras: ["bicikli", "agynemu"],
      short: "Bazaltkőből rakott ház finn szaunával, sós vizes medencével és homokozóval a diófa alatt.", host: "Fodor Áron", plan: "premium",
      address: "8294 Kapolcs, Diófa utca 5. (kitalált cím)", geo: [46.9581, 17.6052],
      meals: { onellato: { on: true }, reggeli: { on: true, price: 3200 } },
      area: ["csaladbarat"], langs: ["hu", "en", "de"], paym: ["keszpenz", "szep"],
      cancel: { free: true, days: 14, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 0, second: { mode: "nincs", pct: 0, days: 2 } },
      pics: { amen: { medence: "img/bazaltkert-2-medence.jpg" } }
    },
    {
      id: "orsegi-porta", name: "Őrségi Porta", village: "Szalafő", region: "Őrség", hue: [36, 34],
      sajatFoglalo: false, kulsoUrl: "https://www.orsegiporta.example/szabad-idopontok", plan: "pro",
      ical: { url: "https://example.com/orsegi-porta/naptar.ics", synced: "ma 06:00 (helyi idő)", busy: [[2, 5], [8, 10], [14, 17], [21, 24], [28, 31], [35, 38], [42, 45], [49, 52], [56, 59], [63, 66], [70, 73], [77, 80], [84, 87], [91, 94], [98, 101], [105, 108], [112, 115], [119, 122]] },
      rating: 4.8, reviews: 23, maxGuests: 5, rooms: 2, baths: 1, basePrice: 33000, weekendPct: 15, minNights: 2, minWeekend: 2,
      inclGuests: 4, extraGuestFee: 3000, cleaning: 9000, ifa: 300, dogFee: 2000, depositPct: 30,
      weekendMode: "ft", weekendFt: 6000,
      amen: ["kutya", "kandallo", "gyerek", "wifi", "parkolas", "kert", "konyha", "mosogep", "kozosfurdo", "franciaagy", "egyagy", "gyerekagy"], extras: ["tuzifa", "bicikli"],
      short: "Kerített porta zsúpfedeles csűrrel, kemencével és tágas réttel, a falu szélső szerén.", host: "Pintér Zsófia",
      address: "9942 Szalafő, Felsőszer 14. (kitalált cím)", geo: [46.8668, 16.3601],
      meals: { onellato: { on: true }, reggeli: { on: true, price: 3000 }, felpanzio: { on: true, price: 7000, note: "kemencés vacsora" } },
      area: ["erdei", "csaladbarat"], langs: ["hu", "de", "hr"], paym: ["keszpenz", "szep"],
      cancel: { free: true, days: 14, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 3, second: { mode: "teljes", pct: 0, days: 7 } },
      pics: { meals: { felpanzio: "img/orsegi-porta-3-tornac.jpg" }, amen: { kandallo: "img/orsegi-porta-2-szoba.jpg" } }
    },
    {
      id: "tokaji-kuria", name: "Szőlőhegyi Kúria", village: "Erdőbénye", region: "Zemplén", hue: [12, 30],
      rating: 4.7, reviews: 35, maxGuests: 8, rooms: 4, baths: 3, basePrice: 54000, weekendPct: 20, minNights: 2, minWeekend: 3,
      inclGuests: 6, extraGuestFee: 4000, cleaning: 15000, ifa: 500, dogFee: 0, depositPct: 30,
      amen: ["medence", "jakuzzi", "finnszauna", "infraszauna", "gyerek", "wifi", "parkolas", "kert", "legkondi", "evtolto", "akadaly", "konyha", "mosogatogep", "furdo", "franciaagy", "egyagy", "gyerekagy",
        "etetoszek", "lepcsoracs"],
      extras: ["dezsa", "kesoi", "agynemu"],
      short: "Felújított kúria pincével, wellness-szárnnyal és teraszos kerttel, a dűlők alatt, kilátással a hegyekre.", host: "Balla Gergely", plan: "premium",
      address: "3932 Erdőbénye, Kúria utca 1. (kitalált cím)", geo: [48.2668, 21.3563],
      meals: { felpanzioar: { on: true, note: "reggeli és vacsora a kúria konyhájáról" }, allinclusive: { on: true, price: 9000, note: "minden étkezés, házi szörp és helyi bor" } },
      area: ["kilatas", "csaladbarat"], langs: ["hu", "en", "de", "pl"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 21, fee: "pct", feePct: 70 },
      pay: { depositDays: 3, second: { mode: "teljes", pct: 0, days: 14 } },
      pics: { meals: { allinclusive: "img/tokaji-kuria-2-etterem.jpg", felpanzioar: "img/tokaji-kuria-2-etterem.jpg" }, amen: { medence: "img/tokaji-kuria.jpg", jakuzzi: "img/tokaji-kuria-3-lakosztaly.jpg" } }
    },
    {
      id: "matrai-menedek", name: "Mátrai Menedék", village: "Mátraszentimre", region: "Mátra", hue: [205, 26],
      rating: 4.4, reviews: 19, maxGuests: 4, rooms: 2, baths: 1, basePrice: 29000, weekendPct: 20, minNights: 2, minWeekend: 2,
      inclGuests: 4, extraGuestFee: 0, cleaning: 8000, ifa: 400, dogFee: 2500, depositPct: 0,
      amen: ["kutya", "kandallo", "infraszauna", "merulomedence", "wifi", "parkolas", "konyha", "furdo", "egyagy"], extras: ["tuzifa", "kesoi", "bicikli"],
      short: "Hegyi faház 900 méteren, infraszaunával, merülőmedencével és kilátással a gerincre. Télen sípálya 10 perc. Előleg nincs, mindent a helyszínen fizettek.", host: "Csonka Lili", plan: "premium",
      address: "3235 Mátraszentimre, Fenyves út 22. (kitalált cím)", geo: [47.9165, 19.8737],
      meals: { onellato: { on: true } },
      area: ["erdei", "kilatas"], langs: ["hu", "en"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 3, fee: "pct", feePct: 100 },
      pay: { depositDays: 0, second: { mode: "nincs", pct: 0, days: 2 } },
      pics: { amen: { kandallo: "img/matrai-menedek-2-nappali.jpg" } }
    },
    /* v23: HOTEL / PANZIÓ: a lakóegységek itt SZOBATÍPUSOK, mindegyiknek darabszáma (count) van: egy foglalás egy szobát
       foglal le a típusból, és a típus egy éjszakára akkor telt, ha mind a count darab szoba foglalt. mealPrices: a reggeli
       és a félpanzió felára fő / éj, szobatípusonként (ha nincs megadva, a szállás Ellátás fülön megadott ára él).
       Mindkét hotel KITALÁLT, egyértelműen demó név; a képek rajzolt illusztrációk, nem fotók. */
    {
      id: "minta-hotel-bukk", name: "Bükki Mintahotel (demó)", village: "Felsőtárkány környéke", region: "Bükk", hue: [24, 30], kind: "hotel",
      rating: 4.6, reviews: 57, maxGuests: 2, rooms: 1, baths: 1, basePrice: 32000, weekendPct: 15, minNights: 1, minWeekend: 2,
      inclGuests: 2, extraGuestFee: 6000, cleaning: 0, ifa: 500, dogFee: 0, depositPct: 30,
      amen: ["wifi", "parkolas", "kert", "akadaly", "legkondi", "furdo", "franciaagy"], extras: ["kesoi"],
      short: "Kitalált bemutató hotel 10 szobával, három szobatípussal: kétágyas szoba, családi szoba és egy erdőre néző lakosztály, étteremmel. A demóban minden adata kitalált.",
      host: "a Bükki Mintahotel recepciója (demó)", plan: "premium",
      address: "3324 Felsőtárkány, Minta utca 1. (kitalált cím)", geo: [47.9745, 20.4192],
      meals: { onellato: { on: true }, reggeli: { on: true, price: 4500, note: "svédasztalos reggeli az étteremben" }, felpanzio: { on: true, price: 9500, note: "reggeli és háromfogásos vacsora" } },
      area: ["erdei", "csaladbarat"], langs: ["hu", "en", "de"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 7, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 3, second: { mode: "nincs", pct: 0, days: 2 } },
      pics: { meals: { reggeli: "img/minta-hotel-bukk-2-etterem.jpg", felpanzio: "img/minta-hotel-bukk-2-etterem.jpg" } },
      units: [
        {
          id: "ketagyas", name: "Kétágyas szoba", kind: "Szobatípus, 6 szoba", count: 6,
          short: "Világos szoba saját fürdővel és íróasztallal, a kertre vagy az udvarra néz.",
          sleep: "franciaágy vagy két különálló ágy",
          beds: 2, extraBeds: 0, rooms: 1, baths: 1, basePrice: 32000, weekendPct: 15, minNights: 1, minWeekend: 2,
          extraGuestFee: 0, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 4500, felpanzio: 9500 },
          amen: ["wifi", "parkolas", "legkondi", "furdo", "franciaagy", "egyagy", "akadaly"], extras: ["kesoi"],
          img: "img/minta-hotel-bukk-ketagyas.jpg", img2: "img/minta-hotel-bukk-3-szoba.jpg", illus: "halo"
        },
        {
          id: "csaladi", name: "Családi szoba", kind: "Szobatípus, 3 szoba", count: 3,
          short: "Nagyobb szoba franciaággyal és emeletes ággyal, pótággyal négy főig. Babaágy kérhető.",
          sleep: "franciaágy + emeletes ágy, pótágy kérésre",
          beds: 3, extraBeds: 1, rooms: 1, baths: 1, basePrice: 41000, weekendPct: 15, minNights: 1, minWeekend: 2,
          extraGuestFee: 6000, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 4000, felpanzio: 8500 }, cribs: 1,
          amen: ["wifi", "parkolas", "legkondi", "furdo", "franciaagy", "egyagy", "gyerek", "etetoszek"], extras: ["kesoi", "agynemu"],
          img: "img/minta-hotel-bukk-csaladi.jpg", illus: "halo"
        },
        {
          id: "lakosztaly", name: "Erdőre néző lakosztály", kind: "Szobatípus, 1 lakosztály", count: 1,
          short: "Hálószoba és külön nappali, jakuzzi a fürdőben, erkély az erdőre.",
          sleep: "franciaágy + kanapéágy a nappaliban",
          beds: 2, extraBeds: 1, rooms: 1, baths: 1, basePrice: 58000, weekendPct: 20, minNights: 2, minWeekend: 2,
          extraGuestFee: 8000, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 5500, felpanzio: 11000 },
          amen: ["wifi", "parkolas", "legkondi", "jakuzzi", "nappali", "furdo", "franciaagy"], extras: ["kesoi"],
          img: "img/minta-hotel-bukk-lakosztaly.jpg", illus: "belso"
        }
      ]
    },
    {
      id: "minta-panzio-matra", name: "Mátrai Mintapanzió (demó)", village: "Mátrafüred környéke", region: "Mátra", hue: [200, 26], kind: "hotel",
      sajatFoglalo: false, kulsoUrl: "https://www.mintapanzio-matra.example/foglalas", plan: "premium",
      /* v23: hirdetési mód (foglaló nélküli Prémium: hotelnél ez a várható választás): a szabad szobák a panzió saját
         rendszeréből, szobatípusonként iCal-ból átvéve (demó: statikus adat, a napok a mai naptól; a megadott napokon az a típus telt) */
      ical: { url: "https://example.com/mintapanzio-matra/naptar.ics", synced: "ma 06:00 (helyi idő)",
        busyByUnit: { "egyagyas": [[3, 5], [17, 19], [31, 33]], "ketagyas": [[1, 3], [8, 10], [15, 17], [22, 24], [29, 31]], "csaladi": [[2, 6], [9, 12], [16, 19], [23, 26], [30, 33], [37, 40]] } },
      rating: 4.5, reviews: 33, maxGuests: 2, rooms: 1, baths: 1, basePrice: 22000, weekendPct: 15, minNights: 1, minWeekend: 2,
      inclGuests: 2, extraGuestFee: 0, cleaning: 0, ifa: 400, dogFee: 0, depositPct: 30,
      amen: ["wifi", "parkolas", "kert", "furdo", "franciaagy"], extras: ["kesoi"],
      short: "Kitalált bemutató panzió 9 szobával, a foglalás a panzió saját oldalán történik. A demóban minden adata kitalált.",
      host: "a Mátrai Mintapanzió (demó)",
      address: "3232 Mátrafüred, Minta köz 5. (kitalált cím)", geo: [47.8302, 19.9681],
      meals: { reggeli: { on: true, price: 3500, note: "házias reggeli" }, felpanzio: { on: true, price: 7500, note: "reggeli és vacsora" } },
      area: ["erdei", "kilatas"], langs: ["hu", "en"], paym: ["keszpenz", "kartya", "szep"],
      cancel: { free: true, days: 3, fee: "eloleg", feePct: 50 },
      pay: { depositDays: 0, second: { mode: "nincs", pct: 0, days: 2 } },
      pics: { meals: { reggeli: "img/minta-panzio-matra-2-reggelizo.jpg" } },
      units: [
        {
          id: "egyagyas", name: "Egyágyas szoba", kind: "Szobatípus, 2 szoba", count: 2,
          short: "Kis szoba egy főnek, saját fürdővel.", sleep: "egy különálló ágy",
          beds: 1, extraBeds: 0, rooms: 1, baths: 1, basePrice: 16000, weekendPct: 10, minNights: 1, minWeekend: 1,
          extraGuestFee: 0, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 3500, felpanzio: 7500 },
          amen: ["wifi", "parkolas", "furdo", "egyagy"], extras: ["kesoi"],
          img: "img/minta-panzio-matra-egyagyas.jpg", illus: "halo"
        },
        {
          id: "ketagyas", name: "Kétágyas szoba", kind: "Szobatípus, 5 szoba", count: 5,
          short: "Kétágyas szoba saját fürdővel, a völgyre néző ablakkal.", sleep: "franciaágy",
          beds: 2, extraBeds: 0, rooms: 1, baths: 1, basePrice: 22000, weekendPct: 15, minNights: 1, minWeekend: 2,
          extraGuestFee: 0, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 3500, felpanzio: 7500 },
          amen: ["wifi", "parkolas", "furdo", "franciaagy"], extras: ["kesoi"],
          img: "img/minta-panzio-matra-ketagyas.jpg", img2: "img/minta-panzio-matra-3-szoba.jpg", illus: "halo"
        },
        {
          id: "csaladi", name: "Négyágyas családi szoba", kind: "Szobatípus, 2 szoba", count: 2,
          short: "Két légterű családi szoba franciaággyal és két különálló ággyal.", sleep: "franciaágy + 2 különálló ágy",
          beds: 4, extraBeds: 0, rooms: 2, baths: 1, basePrice: 34000, weekendPct: 15, minNights: 2, minWeekend: 2,
          extraGuestFee: 0, cleaning: 0, dogFee: 0, mealPrices: { reggeli: 3000, felpanzio: 6500 },
          amen: ["wifi", "parkolas", "furdo", "franciaagy", "egyagy", "gyerek"], extras: ["kesoi"],
          img: "img/minta-panzio-matra-csaladi.jpg", illus: "halo"
        }
      ]
    }
  ];
  var DEMO_PROPS = [], DEMO_PHOTOS = {};  /* v17: a lenti demó-blokk tölti fel */
  /* v17: a demó-kiemelt szállások (DEMO_PROPS) is elérhetők id alapján, hogy a kártyájuk adatlapja megnyíljon */
  function getProp(id) { for (var i = 0; i < PROPS.length; i++) if (PROPS[i].id === id) return PROPS[i]; for (var j = 0; j < DEMO_PROPS.length; j++) if (DEMO_PROPS[j].id === id) return DEMO_PROPS[j]; return null; }

  /* ---------- lakóegységek ----------
     Minden szállás egységekből áll. Az egy-egységes szállás egyetlen alapértelmezett egységet kap a saját adataiból,
     így az ár, a minimum éj, a foglaltság és a kereső kódja mindenhol ugyanaz. A szállás-szintű mezők (maxGuests,
     basePrice, amen ...) ezután az egységekből számolt összesítések: férőhely = összeg, ár = legolcsóbb, felszereltség = unió. */
  function uniq(a) { var o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function sum(a, f) { var s = 0; a.forEach(function (x) { s += f(x); }); return s; }
  function minOf(a, f) { return Math.min.apply(null, a.map(f)); }
  function maxOf(a, f) { return Math.max.apply(null, a.map(f)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* v9: a babaágyak száma egységenként; régi adatban (cribs nélkül) a "gyerekagy" jelölés 1 babaágyat jelent */
  function cribsOf(u) {
    var v = u && u.cribs;
    if (typeof v === "string" && v.trim() !== "") v = +v;
    if (typeof v === "number" && isFinite(v)) return Math.max(0, Math.min(10, Math.round(v)));
    return u && Array.isArray(u.amen) && u.amen.indexOf("gyerekagy") >= 0 ? 1 : 0;
  }
  /* v10: a gyerekágyak száma egységenként (0-10); régi adatban nincs ilyen mező, az 0 (nincs gyerekágy) */
  function kidBedsOf(u) {
    var v = u && u.kidBeds;
    if (typeof v === "string" && v.trim() !== "") v = +v;
    if (typeof v === "number" && isFinite(v)) return Math.max(0, Math.min(10, Math.round(v)));
    return u && Array.isArray(u.amen) && u.amen.indexOf("gyermekagy") >= 0 ? 1 : 0;
  }
  function defaultUnit(p) {
    return {
      id: "egesz-haz", name: "A teljes ház", kind: "A házat egyben adjuk ki", isDefault: true, short: p.short, sleep: "",
      beds: p.inclGuests, extraBeds: Math.max(0, p.maxGuests - p.inclGuests), rooms: p.rooms, baths: p.baths,
      basePrice: p.basePrice, weekendPct: p.weekendPct, weekendMode: p.weekendMode === "ft" ? "ft" : "pct", weekendFt: p.weekendFt || 0,
      minNights: p.minNights, minWeekend: p.minWeekend, extraGuestFee: p.extraGuestFee, cleaning: p.cleaning, dogFee: p.dogFee, amen: p.amen.slice(), extras: p.extras.slice(), cribs: cribsOf(p), kidBeds: kidBedsOf(p),
      img: p.cover || "img/" + p.id + ".jpg", illus: null
    };
  }

  /* ---------- szállásadói beállítások ----------
     A data.js-ben álló adat az ALAPÉRTÉK. A beallitasok.html egy közös localStorage-kulcsba (CFG_KEY) szállásonként egy
     beállítás-objektumot ment; ha van, abból épül a szállás. Ami hiányzik vagy rossz típusú, az az alapérték marad,
     így sérült vagy régi mentés nem töri el az oldalt. Előnézetben (elonezet=1 paraméter) a mentetlen vázlat él. */
  var ALLDAYS = [0, 1, 2, 3, 4, 5, 6];
  var TIERS = ["alap", "premium", "pro"];
  var DEF_CANCEL = "Érkezés előtt 14 nappal díjmentesen lemondható, az előleget visszautaljuk. Utána az előleg nálunk marad.";
  /* lemondási feltétel szövegként, a szerkezett beállításból (a kereső szűrője a szerkezetet nézi, a vendég ezt olvassa) */
  function cancelSummary(c) {
    if (!c || !c.free) return "Díjmentes lemondásra nincs lehetőség: lemondáskor " + (c && c.fee === "pct" ? "a végösszeg " + c.feePct + "%-át" : "az előleget") + " nem tudjuk visszaadni.";
    var fee = c.fee === "pct" ? "a végösszeg " + c.feePct + "%-a a lemondási díj" : "az előleg nálunk marad";
    return "Érkezés előtt " + c.days + " nappal díjmentesen lemondható, a befizetett összeget visszautaljuk. Utána " + fee + ".";
  }
  function defMeals(d) {
    var m = {}; MEAL_KEYS.forEach(function (k) { var x = d.meals && d.meals[k]; m[k] = { on: !!(x && x.on), price: x && x.price ? x.price : 0, note: x && x.note ? x.note : "" }; });
    if (!MEAL_KEYS.some(function (k) { return m[k].on; })) m.onellato.on = true;
    return m;
  }
  function defaultCfg(d) {
    var units = (d.units && d.units.length ? d.units : [defaultUnit(d)]).map(function (u) { var c = clone(u); c.active = true; c.count = Math.max(1, u.count | 0 || 1); c.mealPrices = cleanMealPrices(u.mealPrices); if (!c.weekendMode) { c.weekendMode = "pct"; c.weekendFt = 0; } c.cribs = cribsOf(u); c.kidBeds = kidBedsOf(u); c.amen = c.amen.filter(function (k) { return DERIVED_AMEN.indexOf(k) < 0; }); return c; });
    var cancel = clone(d.cancel || { free: true, days: 14, fee: "eloleg", feePct: 50 }), pay = d.pay || {};
    return {
      meals: defMeals(d), area: (d.area || []).slice(), langs: (d.langs || ["hu"]).slice(), paym: (d.paym || ["keszpenz"]).slice(), cancel: cancel,
      pics: { meals: clone((d.pics && d.pics.meals) || {}), amen: clone((d.pics && d.pics.amen) || {}) }, babyAge: 3, adultsOnly: !!d.adultsOnly, cribFee: "foglalas", kidBedPrice: 0, kidBedFee: "foglalas",
      v: 1, units: units, weekendDays: [5, 6], longStay: { nights: 5, pct: 10 }, seasons: clone(DEF_SEASONS), ifa: d.ifa, ifaMinorExempt: true,
      maxNights: 21, arrivalDays: ALLDAYS.slice(), departureDays: ALLDAYS.slice(), checkIn: "15:00", checkOut: "10:00", leadMin: 0, leadMaxMonths: 12, closed: {},
      extras: Object.keys(EXTRAS).map(function (k) { return clone(EXTRAS[k]); }),
      payment: { depositMode: "pct", depositPct: d.depositPct, depositFix: 20000, allowFull: true,
        depositDays: pay.depositDays || 0, second: clone(pay.second || { mode: "nincs", pct: 0, days: 2 }),
        card: { on: true, provider: "Barion", account: "" },
        transfer: { on: true, holder: d.host, account: "00000000-00000000-00000000", days: 3 }, cancelText: d.cancel ? cancelSummary(cancel) : DEF_CANCEL },
      look: { accent: "", welcome: "", billingRequired: true, phoneRequired: true, showNote: true,
        header: d.look && HEADER_TYPES[d.look.header] ? d.look.header : "kep", slides: defGallery(d), video: d.look && videoOk(d.look.video) ? d.look.video : "", layout: "klasszikus",
        /* v17: a videó mint tétel a képsorban: hányadik helyen áll (-1 = nincs a képsorban); független a fejléc-típustól */
        videoAt: d.look && typeof d.look.videoAt === "number" ? d.look.videoAt : -1 },
      portal: { own: d.sajatFoglalo !== false, url: urlOk(d.kulsoUrl) ? d.kulsoUrl : "" },
      /* v22: előfizetési szint (alap / premium / pro); a foglaló nélküli (hirdetési) mód a portal.own=false */
      plan: { tier: TIERS.indexOf(d.plan) >= 0 ? d.plan : "alap" },
      /* v23: szálláslap-típus: egész ház / apartman (haz) vagy hotel / panzió (hotel, szobatípusokkal) */
      kind: d.kind === "hotel" ? "hotel" : "haz"
    };
  }
  function num(v, def, lo, hi) {
    if (typeof v === "string" && v.trim() !== "") v = +v.replace(",", ".");
    if (typeof v !== "number" || !isFinite(v)) return def;
    if (lo != null && v < lo) v = lo; if (hi != null && v > hi) v = hi; return v;
  }
  function int(v, def, lo, hi) { return Math.round(num(v, def, lo, hi)); }
  function str(v, def, max) { return typeof v === "string" ? v.slice(0, max || 400) : def; }
  function bool(v, def) { return typeof v === "boolean" ? v : def; }
  function dayList(v, def) { if (!Array.isArray(v)) return def; var a = uniq(v.filter(function (x) { return x === (x | 0) && x >= 0 && x <= 6; })).sort(); return a.length ? a : def; }
  function hhmm(v, def) { return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : def; }
  /* külső foglalóoldal címe: csak http(s), szóköz nélkül */
  function urlOk(v) { return typeof v === "string" && v.length <= 300 && /^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(v); }
  var ID_RE = /^[a-z0-9-]{1,40}$/, IMG_RE = /^img\/[a-z0-9-]+\.jpg$/;
  /* feltöltött kép: a böngészőben lekicsinyített JPEG, data-URL-ként a beállításban (teszt: nincs szerver) */
  var DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/, MAX_DATA = 700000;
  function imgOk(v) { return typeof v === "string" && (IMG_RE.test(v) || (v.length <= MAX_DATA && DATA_RE.test(v))); }
  /* v13: a szállásadói megjelenés: fejléc-típus, elrendezés-sablon, előre adott kiemelő színek, videó-fájlnév (demóban csak név, img/videok/ alatt) */
  var HEADER_TYPES = { kep: "Egy kép", vetites: "Képvetítés", video: "Videó" };
  /* v14: hat sablon; a régi három kulcs változatlan, így a régi mentés érvényes marad */
  var LAYOUTS = { klasszikus: "Klasszikus", nagy: "Nagy fejléc", galeria: "Galéria először", tortenet: "Történet", minimal: "Minimál", kartyas: "Kártyás" };
  var ACCENTS = [["#B5711A", "Méz"], ["#2E6B4F", "Fenyő"], ["#8E2F45", "Bordó"], ["#1F5F99", "Tókék"], ["#6A4C93", "Levendula"]];
  var VIDEO_RE = /^[a-z0-9][a-z0-9._-]{0,80}\.(mp4|webm)$/i;
  function videoOk(v) { return typeof v === "string" && VIDEO_RE.test(v); }
  function videoSrc(name) { return videoOk(name) ? "img/videok/" + name : ""; }
  /* v14: a szállások saját képei (fő kép + 3 belső/környék kép), képaláírással és magyar alt-szöveggel; a kuckónak saját, 7 képes sorozata van.
     Minden kép: [útvonal, fajta (a betöltés előtti rajz), rövid felirat, alt-szöveg] */
  var PHOTO_SETS = {
    "bukki-kucko": [["kucko-hero", "kulso", "A porta", "A Bükki Kuckó portája az erdő szélén"], ["kucko-dezsa", "kert", "Esti dézsa az erdei háznál", "Fatüzelésű dézsa az erdei kis háznál, esti fényben"],
      ["kucko-nappali", "belso", "Patak-apartman, nappali", "A patak-apartman nappalija"], ["kucko-haloszoba", "halo", "Tornácos szoba", "A tornácos szoba ágya"],
      ["kucko-kilatas", "kulso", "Kilátás", "Kilátás a portáról a bükki erdőkre"], ["kucko-konyha", "belso", "Konyha", "A porta konyhája"], ["bukki-kucko", "kulso", "A ház", "A Bükki Kuckó háza és kertje"]],
    "somfa-lak": [["somfa-lak", "kulso", "A faház és a dézsa", "A sötét faház esti fényben, előtte a fatüzelésű dézsa, havas erdőszélen"], ["somfa-lak-2-nappali", "belso", "Nappali", "Nappali kandallóval és nagy üvegfallal az erdőre"],
      ["somfa-lak-3-haloszoba", "halo", "Hálószoba", "Hálószoba franciaággyal a gerendás tetőtérben"], ["somfa-lak-4-terasz", "kert", "Terasz", "Fedett terasz pihenőszékkel, kilátással a téli erdőre"]],
    "patakparti-pajta": [["patakparti-pajta", "kulso", "A pajta és a medence", "Az átalakított pajta a patak partján, kerti asztallal és kültéri medencével"], ["patakparti-pajta-2-belso", "belso", "Közös tér", "A pajta közös tere gerendás tetővel és hosszú étkezőasztallal"],
      ["patakparti-pajta-3-haloszoba", "halo", "Hálószoba", "Hálószoba franciaággyal, kertre néző ablakkal"], ["patakparti-pajta-4-patak", "kert", "A patak", "A patak a pajta mellett, háttérben a ház"]],
    "preshaz-a-hegyen": [["preshaz-a-hegyen", "kulso", "A présház", "A fehérre meszelt présház a szőlőhegyen, kilátással a dombokra"], ["preshaz-a-hegyen-2-borospince", "belso", "Borospince", "Boltíves borospince hordókkal"],
      ["preshaz-a-hegyen-3-nappali", "belso", "Nappali", "Nappali kanapéval a présház boltívei alatt"], ["preshaz-a-hegyen-4-kilatas", "kulso", "Kilátás", "Kilátás a szőlősorokra és a Káli-medencére"]],
    "bazaltkert": [["bazaltkert", "kulso", "A ház és a kert", "A bazaltkőből rakott ház a kertben, napozóágyakkal és medencével"], ["bazaltkert-2-medence", "kert", "Medence", "Sós vizes medence napozóágyakkal és levendulával"],
      ["bazaltkert-3-konyha", "belso", "Konyha", "Konyha kőfallal, a kertre néző ablakkal"], ["bazaltkert-4-haloszoba", "halo", "Hálószoba", "Tetőtéri hálószoba kőfallal és gerendákkal"]],
    "orsegi-porta": [["orsegi-porta", "kulso", "A porta", "Az őrségi porta zsúpfedeles háza a réten, öreg fák alatt"], ["orsegi-porta-2-szoba", "halo", "Szoba", "Szoba faragott ággyal és fehérre meszelt falakkal"],
      ["orsegi-porta-3-tornac", "kulso", "Tornác", "Virágos tornác faoszlopokkal és asztallal"], ["orsegi-porta-4-kert", "kert", "Kert", "A porta kertje gyümölcsfákkal és fakerítéssel"]],
    "tokaji-kuria": [["tokaji-kuria", "kulso", "A kúria", "A sárga kúria medencével, a szőlőhegy alatt"], ["tokaji-kuria-2-etterem", "belso", "Étterem", "A kúria étterme megterített asztallal"],
      ["tokaji-kuria-3-lakosztaly", "halo", "Lakosztály", "Lakosztály franciaággyal és csillárral"], ["tokaji-kuria-4-szolo", "kert", "A szőlő", "A dűlők szőlősorai naplementében, háttérben a kúria"]],
    "minta-hotel-bukk": [["minta-hotel-bukk", "kulso", "Az épület (illusztráció)", "A Bükki Mintahotel épülete, rajzolt illusztráció (demó)"], ["minta-hotel-bukk-2-etterem", "belso", "Étterem (illusztráció)", "A hotel étterme, rajzolt illusztráció (demó)"],
      ["minta-hotel-bukk-3-szoba", "halo", "Kétágyas szoba (illusztráció)", "Kétágyas szoba, rajzolt illusztráció (demó)"], ["minta-hotel-bukk-4-kert", "kert", "Kert (illusztráció)", "A hotel kertje és a kilátás, rajzolt illusztráció (demó)"],
      ["minta-hotel-bukk-ketagyas", "halo", "Kétágyas szoba", "Kétágyas szoba, rajzolt illusztráció (demó)"], ["minta-hotel-bukk-csaladi", "halo", "Családi szoba", "Családi szoba emeletes ággyal, rajzolt illusztráció (demó)"], ["minta-hotel-bukk-lakosztaly", "halo", "Lakosztály", "Erdőre néző lakosztály, rajzolt illusztráció (demó)"]],
    "minta-panzio-matra": [["minta-panzio-matra", "kulso", "Az épület (illusztráció)", "A Mátrai Mintapanzió épülete, rajzolt illusztráció (demó)"], ["minta-panzio-matra-2-reggelizo", "belso", "Reggeliző (illusztráció)", "A panzió reggelizője, rajzolt illusztráció (demó)"],
      ["minta-panzio-matra-3-szoba", "halo", "Kétágyas szoba (illusztráció)", "Kétágyas szoba, rajzolt illusztráció (demó)"], ["minta-panzio-matra-4-kilatas", "kert", "Kilátás (illusztráció)", "Kilátás a Mátra gerincére, rajzolt illusztráció (demó)"],
      ["minta-panzio-matra-egyagyas", "halo", "Egyágyas szoba", "Egyágyas szoba, rajzolt illusztráció (demó)"], ["minta-panzio-matra-ketagyas", "halo", "Kétágyas szoba", "Kétágyas szoba, rajzolt illusztráció (demó)"], ["minta-panzio-matra-csaladi", "halo", "Családi szoba", "Négyágyas családi szoba, rajzolt illusztráció (demó)"]],
    "matrai-menedek": [["matrai-menedek", "kulso", "A faház", "A hegyi faház a havas fenyvesben, esti fényekkel"], ["matrai-menedek-2-nappali", "belso", "Nappali", "Nappali kőkandallóval"],
      ["matrai-menedek-3-szauna", "belso", "Szauna", "Faburkolatos szauna, ablakkal a havas erdőre"], ["matrai-menedek-4-kilatas", "kert", "Kilátás", "Fedett terasz kilátással a Mátra gerincére"]]
  };
  var IMG_INFO = { "img/hero-portal.jpg": { kind: "kulso", cap: "Vidéki vendégházak", alt: "Vidéki vendégházak a dombok és erdők között", prop: "" } };
  Object.keys(PHOTO_SETS).forEach(function (id) { PHOTO_SETS[id].forEach(function (x) { IMG_INFO["img/" + x[0] + ".jpg"] = { kind: x[1], cap: x[2], alt: x[3], prop: id }; }); });
  /* egy kép magyar alt-szövege (ismeretlen vagy feltöltött képnél a megadott tartalék) */
  function imgAlt(src, fallback) { var i = IMG_INFO[src]; return i ? i.alt : (fallback || "A szállás képe"); }
  function photoSet(id) { if (DEMO_PHOTOS[id]) return DEMO_PHOTOS[id].map(function (src) { var i = IMG_INFO[src] || {}; return { src: src, kind: i.kind || "kulso", cap: i.cap || "A ház", alt: i.alt || "A szállás képe" }; });
    return (PHOTO_SETS[id] || [[id, "kulso", "A ház", "A szállás borítóképe"]]).map(function (x) { return { src: "img/" + x[0] + ".jpg", kind: x[1], cap: x[2], alt: x[3] }; }); }
  var KUCKO_GALLERY = photoSet("bukki-kucko").map(function (x) { return x.src; });
  /* a vetítés alapsora: a szállás saját képei (fő kép + 3 új); más szállás képe nem kerül bele */
  function defGallery(d) {
    if (d.id === "bukki-kucko") return KUCKO_GALLERY.slice();
    if (DEMO_PHOTOS[d.id]) return DEMO_PHOTOS[d.id].slice();
    return uniq(photoSet(d.id).map(function (x) { return x.src; }).filter(function (x) { return IMG_RE.test(x); })).slice(0, d.kind === "hotel" ? 4 : 99);
  }
  function picMap(v, keys) { var o = {}; if (v && typeof v === "object" && !Array.isArray(v)) Object.keys(v).forEach(function (k) { if (keys.hasOwnProperty(k) && imgOk(v[k])) o[k] = v[k]; }); return o; }
  /* régi kulcsok: a "szauna" a finn szauna lett */
  var AMEN_OLD = { szauna: "finnszauna" };
  function cleanUnit(u, i) {
    if (!u || typeof u !== "object") return null;
    var nm = str(u.name, "", 60).trim() || "Egység " + (i + 1);
    return {
      id: typeof u.id === "string" && ID_RE.test(u.id) ? u.id : "egyseg-" + (i + 1), name: nm, kind: str(u.kind, "", 80), short: str(u.short, "", 400), sleep: str(u.sleep, "", 120),
      isDefault: u.isDefault === true, active: u.active !== false,
      beds: int(u.beds, 2, 1, 30), extraBeds: int(u.extraBeds, 0, 0, 10), cribs: cribsOf(u), kidBeds: kidBedsOf(u), rooms: int(u.rooms, 1, 0, 20), baths: int(u.baths, 1, 0, 20),
      basePrice: num(u.basePrice, 20000, 0, 1e7), weekendPct: num(u.weekendPct, 0, -90, 500),
      weekendMode: u.weekendMode === "ft" ? "ft" : "pct", weekendFt: num(u.weekendFt, 0, -1e6, 1e6), minNights: int(u.minNights, 1, 1, 60), minWeekend: int(u.minWeekend, 1, 1, 60),
      extraGuestFee: num(u.extraGuestFee, 0, 0, 1e6), cleaning: num(u.cleaning, 0, 0, 1e6), dogFee: num(u.dogFee, 0, 0, 1e6),
      amen: Array.isArray(u.amen) ? uniq(u.amen.map(function (k) { return AMEN_OLD[k] || k; }).filter(function (k) { return AMEN.hasOwnProperty(k) && DERIVED_AMEN.indexOf(k) < 0; })) : [],
      extras: Array.isArray(u.extras) ? uniq(u.extras.filter(function (x) { return typeof x === "string"; })) : [],
      img: imgOk(u.img) ? u.img : "", img2: imgOk(u.img2) ? u.img2 : "",
      illus: { kulso: 1, belso: 1, halo: 1, kert: 1 }[u.illus] ? u.illus : null,
      /* v23: hotel-szobatípus: darabszám és szobatípusonkénti ellátás-felár (régi mentésben nincs: 1 db, a szállás ára él) */
      count: int(u.count, 1, 1, 200), mealPrices: cleanMealPrices(u.mealPrices)
    };
  }
  var BOARD_KEYS = ["reggeli", "felpanzio"];
  function cleanMealPrices(v) {
    var o = {}; if (!v || typeof v !== "object" || Array.isArray(v)) return o;
    BOARD_KEYS.forEach(function (k) { var x = v[k]; if (typeof x === "string" && x.trim() !== "") x = +x; if (typeof x === "number" && isFinite(x) && x >= 0) o[k] = Math.min(1e6, Math.round(x)); });
    return o;
  }
  function mergeCfg(d, sv) {
    var c = defaultCfg(d);
    if (!sv || typeof sv !== "object" || Array.isArray(sv)) return c;
    if (Array.isArray(sv.units)) {
      var seen = {}, us = sv.units.map(cleanUnit).filter(function (u) { if (!u) return false; while (seen[u.id]) u.id += "-2"; seen[u.id] = 1; return true; });
      if (us.length) c.units = us;
    }
    c.weekendDays = Array.isArray(sv.weekendDays) ? uniq(sv.weekendDays.filter(function (x) { return x === (x | 0) && x >= 0 && x <= 6; })).sort() : c.weekendDays;
    if (sv.longStay && typeof sv.longStay === "object") c.longStay = { nights: int(sv.longStay.nights, 5, 1, 60), pct: num(sv.longStay.pct, 10, 0, 90) };
    if (Array.isArray(sv.seasons)) c.seasons = sv.seasons.filter(function (x) { return x && mmddOk(x.from) && mmddOk(x.to); })
      .map(function (x) { return { name: str(x.name, "", 60).trim() || "Szezon", from: x.from, to: x.to, pct: num(x.pct, 0, -90, 500), min: int(x.min, 0, 0, 60) }; });
    c.ifa = num(sv.ifa, c.ifa, 0, 1e5); c.ifaMinorExempt = bool(sv.ifaMinorExempt, true);
    c.maxNights = int(sv.maxNights, 21, 1, 365);
    c.arrivalDays = dayList(sv.arrivalDays, c.arrivalDays); c.departureDays = dayList(sv.departureDays, c.departureDays);
    c.checkIn = hhmm(sv.checkIn, c.checkIn); c.checkOut = hhmm(sv.checkOut, c.checkOut);
    c.leadMin = int(sv.leadMin, 0, 0, 365); c.leadMaxMonths = int(sv.leadMaxMonths, 12, 1, 36);
    if (sv.closed && typeof sv.closed === "object" && !Array.isArray(sv.closed)) {
      c.closed = {};
      Object.keys(sv.closed).forEach(function (k) { if (ID_RE.test(k) && Array.isArray(sv.closed[k])) c.closed[k] = uniq(sv.closed[k].filter(isDate)).sort(); });
    }
    if (Array.isArray(sv.extras)) {
      var se = {};
      c.extras = sv.extras.filter(function (e) { if (!e || typeof e.id !== "string" || !ID_RE.test(e.id) || se[e.id]) return false; se[e.id] = 1; return true; })
        .map(function (e) { return { id: e.id, name: str(e.name, "", 80).trim() || "Extra", price: num(e.price, 0, 0, 1e6), unit: { "alkalom": 1, "fo-ej": 1, "fo-nap": 1 }[e.unit] ? e.unit : "alkalom", note: str(e.note, "", 120) }; });
    }
    if (sv.meals && typeof sv.meals === "object") {
      MEAL_KEYS.forEach(function (k) { var x = sv.meals[k]; if (x && typeof x === "object") c.meals[k] = { on: bool(x.on, false), price: num(x.price, 0, 0, 1e6), note: str(x.note, "", 120) }; });
      /* v12: a v12 előtti mentésben nincs felpanzioar / allinclusivear: ott a mentés a mérvadó, az új „árban” változat kikapcsolva */
      ["felpanzioar", "allinclusivear"].forEach(function (k) { if (!sv.meals.hasOwnProperty(k)) c.meals[k] = { on: false, price: 0, note: "" }; });
      if (!MEAL_KEYS.some(function (k) { return c.meals[k].on; })) c.meals.onellato.on = true;
    }
    function keyList(v, dict, def) { return Array.isArray(v) ? uniq(v.filter(function (k) { return dict.hasOwnProperty(k); })) : def; }
    c.area = keyList(sv.area, AREA, c.area); c.langs = keyList(sv.langs, LANGS, c.langs); c.paym = keyList(sv.paym, PAYM, c.paym).filter(function (k) { return PAYM_MANUAL.indexOf(k) >= 0; });
    if (!c.langs.length) c.langs = ["hu"];
    if (sv.cancel && typeof sv.cancel === "object") c.cancel = { free: bool(sv.cancel.free, true), days: int(sv.cancel.days, 14, 0, 365), fee: sv.cancel.fee === "pct" ? "pct" : "eloleg", feePct: num(sv.cancel.feePct, 50, 0, 100) };
    if (sv.pics && typeof sv.pics === "object") c.pics = { meals: picMap(sv.pics.meals, MEALS), amen: picMap(sv.pics.amen, AMEN) };
    c.babyAge = int(sv.babyAge, 3, 0, 17); c.adultsOnly = bool(sv.adultsOnly, c.adultsOnly);
    /* v9b: a babaágy díjának elszámolása; a régi mentésben nincs ilyen mező, az foglalásonként egyszeri (a v9 viselkedése) */
    c.cribFee = sv.cribFee === "ej" ? "ej" : "foglalas";
    /* v10: a gyerekágy díja darabonként (0 = a szoba árában, ez az alapértelmezés) és elszámolása; régi mentésben nincs, ott 0 Ft */
    c.kidBedPrice = num(sv.kidBedPrice, 0, 0, 1e5); c.kidBedFee = sv.kidBedFee === "ej" ? "ej" : "foglalas";
    var sp = sv.payment, pp = c.payment;
    if (sp && typeof sp === "object") {
      pp.depositMode = sp.depositMode === "fix" ? "fix" : "pct"; pp.depositPct = num(sp.depositPct, pp.depositPct, 0, 100); pp.depositFix = num(sp.depositFix, pp.depositFix, 0, 1e7);
      pp.allowFull = bool(sp.allowFull, true);
      pp.depositDays = int(sp.depositDays, 0, 0, 60);
      var s2 = sp.second && typeof sp.second === "object" ? sp.second : {};
      pp.second = { mode: { pct: 1, teljes: 1 }[s2.mode] ? s2.mode : "nincs", pct: num(s2.pct, 0, 0, 100), days: int(s2.days, 2, 0, 120) };
      if (sp.card && typeof sp.card === "object") pp.card = { on: bool(sp.card.on, true), provider: sp.card.provider === "SimplePay" ? "SimplePay" : "Barion", account: str(sp.card.account, "", 80) };
      if (sp.transfer && typeof sp.transfer === "object") pp.transfer = { on: bool(sp.transfer.on, true), holder: str(sp.transfer.holder, pp.transfer.holder, 80), account: str(sp.transfer.account, pp.transfer.account, 40), days: int(sp.transfer.days, 3, 1, 30) };
      if (!pp.card.on && !pp.transfer.on) pp.transfer.on = true;
      pp.cancelText = str(sp.cancelText, "", 1000).trim() || pp.cancelText;
    }
    var sl = sv.look, dl = c.look;
    if (sl && typeof sl === "object") {
      var sls = Array.isArray(sl.slides) ? uniq(sl.slides.filter(imgOk)).slice(0, 20) : null;
      c.look = {
        accent: typeof sl.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(sl.accent) ? sl.accent : "", welcome: str(sl.welcome, "", 400),
        billingRequired: bool(sl.billingRequired, true), phoneRequired: bool(sl.phoneRequired, true), showNote: bool(sl.showNote, true),
        /* v13: fejléc (egy kép / vetítés / videó), a vetítés képsorrendje, a videó fájlneve, az elrendezés-sablon; a régi mentésből az alapérték */
        header: HEADER_TYPES[sl.header] ? sl.header : dl.header, slides: sls && sls.length ? sls : dl.slides,
        video: videoOk(sl.video) ? sl.video : (sl.video === "" ? "" : dl.video), layout: LAYOUTS[sl.layout] ? sl.layout : dl.layout,
        /* v17: a régi (v17 előtti) mentésben nincs videoAt: ott az alapérték (a Kuckónál az első hely) */
        videoAt: typeof sl.videoAt === "number" && isFinite(sl.videoAt) ? Math.max(-1, Math.min(20, Math.round(sl.videoAt))) : dl.videoAt
      };
    }
    var so = sv.portal;
    if (so && typeof so === "object") c.portal = { own: bool(so.own, c.portal.own), url: urlOk(so.url) ? so.url : (so.url === "" ? "" : c.portal.url) };
    /* külső cím nélkül a keresőnek nincs hova vinnie: ilyenkor a saját foglaló marad */
    if (!c.portal.own && !c.portal.url) c.portal.own = true;
    if (sv.plan && typeof sv.plan === "object" && TIERS.indexOf(sv.plan.tier) >= 0) c.plan = { tier: sv.plan.tier };
    if (sv.kind === "hotel" || sv.kind === "haz") c.kind = sv.kind;
    return c;
  }
  /* a futó szállás-objektum: az alapadat + a beállítás; a szállás-szintű mezők az AKTÍV egységekből összesítve */
  function buildProp(d, cfg) {
    var p = {}; for (var k in d) if (k !== "units") p[k] = d[k];
    p.cfg = cfg;
    p.allUnits = cfg.units.map(function (u) {
      var c = clone(u); c.extraBeds = c.extraBeds || 0; c.inclGuests = c.beds; c.maxGuests = c.beds + c.extraBeds; c.count = Math.max(1, c.count | 0 || 1); c.mealPrices = c.mealPrices || {};
      c.cribs = cribsOf(u); c.amen = c.amen.filter(function (k) { return DERIVED_AMEN.indexOf(k) < 0; }); if (c.extraBeds > 0) c.amen.push("potagy"); if (c.cribs > 0) c.amen.push("gyerekagy");
      c.kidBeds = kidBedsOf(u); if (c.kidBeds > 0) c.amen.push("gyermekagy");
      if (c.amen.indexOf("kutya") < 0) c.dogFee = 0; return c;
    });
    var act = p.allUnits.filter(function (u) { return u.active !== false; });
    p.units = act.length ? act : p.allUnits;
    p.EX = {}; cfg.extras.forEach(function (e) { p.EX[e.id] = e; });
    p.units.forEach(function (u) { u.extras = u.extras.filter(function (id) { return p.EX[id]; }); });
    var us = p.units;
    p.multi = us.length > 1;
    p.maxGuests = sum(us, function (u) { return u.maxGuests; });
    p.maxSingle = maxOf(us, function (u) { return u.maxGuests; });
    p.inclGuests = sum(us, function (u) { return u.inclGuests; });
    p.rooms = sum(us, function (u) { return u.rooms; });
    p.baths = sum(us, function (u) { return u.baths; });
    p.basePrice = minOf(us, function (u) { return u.basePrice; });
    p.minNights = minOf(us, function (u) { return u.minNights; });
    p.minWeekend = minOf(us, function (u) { return u.minWeekend; });
    p.weekendPct = minOf(us, function (u) { return u.weekendPct; });
    p.amen = uniq([].concat.apply([], us.map(function (u) { return u.amen; })));
    p.extras = uniq([].concat.apply([], us.map(function (u) { return u.extras; })));
    var dogs = us.filter(function (u) { return u.amen.indexOf("kutya") >= 0; });
    p.dogFee = dogs.length ? minOf(dogs, function (u) { return u.dogFee; }) : 0;
    /* v9: babaágy összesen és egy egységben legfeljebb; csak felnőtteket fogadó szállás */
    p.cribs = sum(us, function (u) { return u.cribs; }); p.cribMax = maxOf(us, function (u) { return u.cribs; });
    p.kidBeds = sum(us, function (u) { return u.kidBeds; }); p.kidBedMax = maxOf(us, function (u) { return u.kidBeds; });
    p.adultsOnly = !!cfg.adultsOnly;
    p.ifa = cfg.ifa; p.depositPct = cfg.payment.depositPct;
    p.meals = MEAL_KEYS.filter(function (k) { return cfg.meals[k].on; });
    p.area = cfg.area; p.langs = cfg.langs; p.cancel = cfg.cancel;
    p.onsiteOnly = onsiteOnly(cfg);
    /* előre fizetés nélkül az online kártya és az átutalás nem szerepel: a vendég mindent a helyszínen fizet */
    p.paym = cfg.paym.concat(!p.onsiteOnly && cfg.payment.transfer.on ? ["atutalas"] : [], !p.onsiteOnly && cfg.payment.card.on ? ["online"] : []);
    p.reviewData = reviewsFor(p);
    p.seasonList = expandSeasons(cfg.seasons);
    p.sajatFoglalo = cfg.portal.own; p.kulsoUrl = cfg.portal.own ? "" : cfg.portal.url;
    /* v22: szint és hirdetési mód; a foglaló nélküli szállás szabad napjai az iCal-ból jönnek */
    p.tier = cfg.plan.tier; p.hirdetes = !p.sajatFoglalo; p.icalSrc = p.hirdetes && d.ical ? d.ical : null;
    /* v23: hotel / panzió: a lakóegységek szobatípusok, darabszámmal */
    p.hotel = cfg.kind === "hotel"; p.roomTotal = sum(us, function (u) { return u.count; });
    /* v7: az átlag és a darabszám az ellenőrzött értékelésekből (alap + új értékelések − eltávolítottak); nem saját foglalós szállásnál nincs ellenőrzött értékelés */
    p.baseRating = p.rating; p.baseReviews = p.reviews;
    var rs = reviewStats(p); p.rating = Math.round(rs.avg * 100) / 100; p.reviews = rs.count; p.ratingOk = !!p.sajatFoglalo;
    return p;
  }
  function wkNight(p, d) { return (p && p.cfg ? p.cfg.weekendDays : [5, 6]).indexOf(dow(d)) >= 0; }
  function wkNames(p) { return p.cfg.weekendDays.map(function (x) { return DOW[x]; }).join(", ") || "nincs"; }
  function firstBookable(p) { return addDays(TODAY, p.cfg.leadMin); }
  function lastBookable(p) { return addMonths(TODAY, p.cfg.leadMaxMonths); }
  function arrivalOk(p, d) { return p.cfg.arrivalDays.indexOf(dow(d)) >= 0; }
  function departureOk(p, d) { return p.cfg.departureDays.indexOf(dow(d)) >= 0; }
  function getUnit(p, id) { for (var i = 0; i < p.units.length; i++) if (p.units[i].id === id) return p.units[i]; return null; }
  /* kijelölés normalizálása: tömb vagy vesszős szöveg -> érvényes egység-id-k a szállás sorrendjében; üres bemenet -> null */
  function normUnits(p, sel) {
    if (sel == null || sel === "") return null;
    var a = Array.isArray(sel) ? sel : String(sel).split(",");
    return p.units.filter(function (u) { return a.indexOf(u.id) >= 0; }).map(function (u) { return u.id; });
  }
  function unitsOf(p, sel) { var ids = normUnits(p, sel); return ids && ids.length ? ids.map(function (id) { return getUnit(p, id); }) : null; }
  function withArt(name, upper) { var a = /^[aáeéiíoóöőuúüű]/i.test(name) ? "az " : "a "; if (upper) a = a.charAt(0).toUpperCase() + a.slice(1); return a + name; }
  function unitNames(p, sel) { var us = unitsOf(p, sel) || []; return us.map(function (u) { return u.name; }).join(" + "); }
  function namesWithArt(us) { return us.map(function (u, i) { return withArt(u.name, i === 0); }).join(" és "); }

  /* ---------- foglaltság: seedelt + a böngészőben tett tesztfoglalások, egységenként ---------- */
  var KEY = "szabad-hetvege-weboldal-v1";   /* régi tár: egész szállásra szóló foglalások */
  var KEY2 = "szabad-hetvege-weboldal-v2";  /* új tár: egységszintű foglalások (units: [...]) */
  function store() { try { return root.localStorage || null; } catch (e) { return null; } }
  function readRaw(k) { try { var s = store(); return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function readJSON(k, def) { try { var v = readRaw(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function writeJSON(k, v) { try { var s = store(); if (!s) return false; s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function removeKey(k) { try { var s = store(); if (s) s.removeItem(k); } catch (e) { /* nincs tár */ } }

  var CFG_KEY = KEY2 + ":beallitasok", CFG_DRAFT = KEY2 + ":beallitasok-elonezet";
  function isPreview() { try { var l = root.location; return !!l && /(^|&)elonezet=1(&|$)/.test(String(l.search).replace(/^\?/, "") + "&" + String(l.hash).replace(/^#/, "")); } catch (e) { return false; } }
  function readCfgMap(k) { var o = readJSON(k, null); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  var DEFS = PROPS;
  function getDef(id) { for (var i = 0; i < DEFS.length; i++) if (DEFS[i].id === id) return DEFS[i]; return null; }
  function savedCfgRaw(id) { var sv = readCfgMap(CFG_KEY)[id]; if (isPreview()) { var dv = readCfgMap(CFG_DRAFT)[id]; if (dv) sv = dv; } return sv; }
  function effectiveCfg(id) { var d = getDef(id); return d ? mergeCfg(d, savedCfgRaw(id)) : null; }
  function storedCfg(id) { var d = getDef(id), sv = readCfgMap(CFG_KEY)[id]; return d ? mergeCfg(d, sv) : null; }
  function hasSavedCfg(id) { return !!readCfgMap(CFG_KEY)[id]; }
  function defaultCfgFor(id) { var d = getDef(id); return d ? defaultCfg(d) : null; }
  function saveCfg(id, cfg) { var m = readCfgMap(CFG_KEY); m[id] = cfg; return writeJSON(CFG_KEY, m); }
  function clearCfg(id) { var m = readCfgMap(CFG_KEY); delete m[id]; return writeJSON(CFG_KEY, m); }
  function saveDraft(id, cfg) { var m = {}; m[id] = cfg; return writeJSON(CFG_DRAFT, m); }
  function previewProp(id, cfg) { var d = getDef(id); return d ? buildProp(d, mergeCfg(d, cfg)) : null; }

  var SEEDED = {};
  function seededBookings(p, u) {
    var key = p.id + "/" + u.id + (p.sajatFoglalo === false ? "/kulso" : "") + "/" + (u.count || 1);
    if (SEEDED[key]) return SEEDED[key];
    /* v22: hirdetési mód: a foglaltság a szállás saját naptárából, iCal-ból átvéve (a demóban statikus napok a mai naptól)
       v23: hotelnél szobatípusonként (busyByUnit); az iCal-os nap az egész típust lefoglalja (all) */
    if (p.sajatFoglalo === false && p.ical && (p.ical.busy || p.ical.busyByUnit)) {
      var ib = p.ical.busyByUnit ? (p.ical.busyByUnit[u.id] || []) : p.ical.busy;
      SEEDED[key] = ib.map(function (b) { return { from: addDays(TODAY, b[0]), to: addDays(TODAY, b[1]), seeded: true, ical: true, all: true, pay: "foglalva" }; });
      return SEEDED[key];
    }
    /* v23: darabszámos szobatípus: szobánként külön seedelt sor; a 0. szoba a régi seedet kapja, így az egy-egységes
       (count = 1) szállások foglaltsága nem változott */
    var out = [];
    for (var k = 0; k < (u.count || 1); k++) out = out.concat(seedRoom(p, u, k));
    SEEDED[key] = out;
    return out;
  }
  function seedRoom(p, u, k) {
    var r = rng(hash((u.isDefault ? p.id : p.id + ":" + u.id) + (k ? ":" + k : "") + TODAY.slice(0, 7))), out = [];
    var d = addDays(TODAY, -10 + Math.floor(r() * 4)), end = addDays(TODAY, 125);
    while (d < end) {
      d = addDays(d, Math.floor(r() * 9));
      if (r() < 0.45) { var shift = (5 - dow(d) + 7) % 7; if (shift < 4) d = addDays(d, shift); }
      var n = Math.max(u.minWeekend, 2 + Math.floor(r() * 3));
      var to = addDays(d, n);
      if (to > end) break;
      out.push({ from: d, to: to, seeded: true });
      d = addDays(to, r() < 0.35 ? 0 : 1);
    }
    /* a bemutatott szálláson a következő hétvégén az ELSŐ egység biztosan foglalt, a többi biztosan szabad
       (így a "foglalt" állapot és a "másik egység szabad" ajánlat is mindig látszik) */
    if (p.ownSite) {
      var f = nextFriday(addDays(TODAY, 1));
      out = out.filter(function (b) { return !(b.from < addDays(f, 2) && b.to > f); });
      if (u === p.units[0] && !k) out.push({ from: f, to: addDays(f, 2), seeded: true });
    }
    /* v22: a bemutató last minute ajánlat ablaka a demóban szabadon marad (a vendégfoglalás ettől még elviheti) */
    PROMO_DEMO.forEach(function (x) {
      if (x.propId !== p.id || x.kind !== "lastminute" || x.keepFree !== true) return;
      var f = dspec(x.from), t = dspec(x.to);
      out = out.filter(function (b) { return !(b.from < t && b.to > f); });
    });
    out.forEach(function (b) { b.pay = "foglalva"; b.room = k; });
    /* v23: a v22 fizetés-bemutató foglalásai (SZH-1041..1046) a saját foglalós szállás ELSŐ egységének 0. szobáján valódi
       foglalásként állnak a naptárban; az állapotukat a Fizetések fül párosítása adja (payState). Ami ütközne a kötelezően
       foglalt/szabad bemutató-ablakkal, az a naptárba nem kerül be (a Fizetések listában ettől még ott van). */
    if (!k && u === p.units[0] && p.sajatFoglalo !== false) {
      var guard = [];
      if (p.ownSite) { var g = nextFriday(addDays(TODAY, 1)); guard.push([g, addDays(g, 2)]); }
      PROMO_DEMO.forEach(function (x) { if (x.propId === p.id && x.kind === "lastminute" && x.keepFree === true) guard.push([dspec(x.from), dspec(x.to)]); });
      PAY_DEMO.forEach(function (x) {
        var f2 = addDays(TODAY, x.from), t2 = addDays(TODAY, x.to);
        if (guard.some(function (gw) { return f2 < gw[1] && t2 > gw[0]; })) return;
        out = out.filter(function (b) { return !(b.from < t2 && b.to > f2); });
        out.push({ from: f2, to: t2, seeded: true, no: x.no, payDemo: true, room: 0 });
      });
      out.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    }
    return out;
  }
  /* tárolt foglalás ellenőrzése: ami nem ilyen alakú, azt figyelmen kívül hagyjuk (régi vagy sérült adat nem töri el az oldalt) */
  function validRec(b) {
    return !!b && typeof b === "object" && typeof b.propId === "string" && isDate(b.from) && isDate(b.to) && b.from < b.to &&
      (b.no == null || (typeof b.no === "string" && b.no.length <= 60)) && (b.status == null || typeof b.status === "string") &&
      (b.units == null || (Array.isArray(b.units) && b.units.length > 0 && b.units.every(function (x) { return typeof x === "string"; })));
  }
  function parseList(raw) { if (!raw) return []; try { var a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  var UB = { raw: undefined, list: [] };
  function userBookings() {
    var r2 = readRaw(KEY2 + ":foglalasok"), r1 = readRaw(KEY + ":foglalasok"), raw = String(r2) + "\u0000" + String(r1);
    if (UB.raw === raw) return UB.list;
    var v2 = parseList(r2).filter(function (b) { return validRec(b) && Array.isArray(b.units); });
    /* a régi (v1) foglalás egész szállásra szólt: minden egységét foglaltnak vesszük */
    var v1 = parseList(r1).filter(function (b) { return validRec(b) && b.units == null; })
      .map(function (b) { return { no: b.no, propId: b.propId, from: b.from, to: b.to, status: b.status, units: null, legacy: true }; });
    UB = { raw: raw, list: v2.concat(v1) };
    return UB.list;
  }
  function unitBookings(p, u) {
    return seededBookings(p, u).concat(userBookings().filter(function (b) {
      return b.propId === p.id && b.status !== "lemondva" && (b.units == null || b.units.indexOf(u.id) >= 0);
    })).filter(function (b) { return payState(p, b).st !== "felszabadult"; });
  }

  /* ---------- v23: foglalási állapot (Foglalva / Függőben / Szabad) ----------
     Foglalva: kifizetve, vagy legalább az előleg beérkezett (automatikus párosítás vagy kézi bejelölés), illetve előre
       fizetés nélküli (helyszíni) foglalás, és a bemutató seedelt foglalások.
     Függőben: lefoglalva, de még nincs fizetve; a fizetési határidő látszik. Prémium/Pro csomagban a határidő lejártakor
       felszabadul (a v22 utalásfigyelés szabálya); Alap csomagban függőben marad, amíg a szállásadó kézzel nem dönt.
     A VENDÉG ebből semmit nem lát: neki a függőben lévő nap is egyszerűen foglalt (nem választható). */
  var BSTATE = { foglalva: "Foglalva", fuggoben: "Függőben", szabad: "Szabad", lezarva: "Kézzel lezárva", felszabadult: "Lejárt, felszabadítva" };
  var PAYV = 0, PS_C = { key: "", map: {} };
  function payRowMap(p) {
    var key = p.id + "|" + p.tier + "|" + PAYV + "|" + readRaw(PAYMARK_KEY) + "|" + UB.raw;
    if (PS_C.key !== key) PS_C = { key: key, map: {} };
    if (!PS_C.map[p.id]) { var m = {}; paymentRows(p.id, p.tier).rows.forEach(function (r) { m[r.no] = r; }); PS_C.map[p.id] = m; }
    return PS_C.map[p.id];
  }
  function payState(p, b) {
    if (b.ical) return { st: "foglalva", ical: true };
    if (b.payDemo || (b.test && b.status === "fizetesre-var")) {
      userBookings(); var r = payRowMap(p)[b.no];
      if (!r) return { st: "foglalva" };
      if (r.st === "parositva" || r.st === "kezi") return { st: "foglalva", pay: r.st, due: r.due };
      if (r.st === "lejart") return { st: "felszabadult", pay: r.st, due: r.due };
      return { st: "fuggoben", pay: r.st, due: r.due, late: r.due < TODAY };
    }
    return { st: "foglalva" };
  }
  /* egységgel: annak a foglalásai; nélküle: minden egység foglalásai, egység-jelöléssel */
  function bookingsFor(p, unitId) {
    var us = unitId ? (unitsOf(p, unitId) || []) : p.units;
    return [].concat.apply([], us.map(function (u) { return unitBookings(p, u).map(function (b) { var c = { unit: u.id }; for (var k in b) c[k] = b[k]; return c; }); }));
  }
  function unitNightBooked(p, u, d) {
    var cl = p.cfg && p.cfg.closed[u.id]; if (cl && cl.indexOf(d) >= 0) return true;
    var c = u.count || 1, n = 0;
    var bs = unitBookings(p, u); for (var i = 0; i < bs.length; i++) if (bs[i].from <= d && d < bs[i].to) { n += bs[i].all ? c : 1; if (n >= c) return true; } return false; }
  /* v23: egy éjszaka állapota egy egységben / szobatípusban, a SZÁLLÁSADÓNAK: hány szoba foglalt, függőben, szabad */
  function nightStatus(p, u, d) {
    var c = u.count || 1, o = { total: c, paid: 0, pending: 0, free: c, closed: false, list: [] };
    var cl = p.cfg && p.cfg.closed[u.id]; if (cl && cl.indexOf(d) >= 0) { o.closed = true; o.free = 0; o.st = "lezarva"; return o; }
    unitBookings(p, u).forEach(function (b) {
      if (!(b.from <= d && d < b.to)) return;
      var s = payState(p, b), n = b.all ? c : 1;
      if (s.st === "fuggoben") o.pending += n; else o.paid += n;
      o.list.push({ b: b, s: s });
    });
    o.paid = Math.min(c, o.paid); o.pending = Math.min(c - o.paid, o.pending); o.free = c - o.paid - o.pending;
    o.st = o.free > 0 ? "szabad" : o.pending > 0 ? "fuggoben" : "foglalva";
    return o;
  }
  /* v23: a szállásadó foglalás-listája egy egységre / szobatípusra, from..to között (a felszabadult is látszik, jelölve) */
  function hostBookings(p, u, from, to) {
    var all = seededBookings(p, u).concat(userBookings().filter(function (b) { return b.propId === p.id && b.status !== "lemondva" && (b.units == null || b.units.indexOf(u.id) >= 0); }));
    return all.filter(function (b) { return b.to > from && b.from < to; }).map(function (b) { return { b: b, s: payState(p, b) }; })
      .sort(function (a, b) { return a.b.from < b.b.from ? -1 : a.b.from > b.b.from ? 1 : 0; });
  }
  /* v23: szabad szobák száma a teljes időszakra (a legszűkebb éjszaka szerint) */
  function unitFreeRooms(p, u, from, to) {
    if (!isDate(from) || !isDate(to) || to <= from) return null;
    var m = u.count || 1;
    for (var d = from; d < to; d = addDays(d, 1)) { var s = nightStatus(p, u, d); if (s.free < m) m = s.free; if (!m) break; }
    return m;
  }
  function unitRangeFree(p, u, from, to) { for (var d = from; d < to; d = addDays(d, 1)) if (unitNightBooked(p, u, d)) return false; return true; }
  /* units megadva: foglalt, ha BÁRMELYIK kijelölt egység foglalt; nélküle: foglalt, ha MINDEN egység foglalt */
  function nightBooked(p, d, units) {
    var us = unitsOf(p, units);
    if (us) return us.some(function (u) { return unitNightBooked(p, u, d); });
    return p.units.every(function (u) { return unitNightBooked(p, u, d); });
  }
  /* units megadva: mindegyik szabad a teljes időszakra; nélküle: legalább EGY egység szabad a teljes időszakra */
  function rangeFree(p, from, to, units) {
    var us = unitsOf(p, units);
    if (us) return us.every(function (u) { return unitRangeFree(p, u, from, to); });
    return p.units.some(function (u) { return unitRangeFree(p, u, from, to); });
  }
  function unitMin(p, u, from) { var s = seasonFor(from, p); var base = wkNight(p, from) ? u.minWeekend : u.minNights; return s && s.min ? Math.max(s.min, base) : base; }
  /* units megadva: a kijelöltek közül a legszigorúbb; nélküle: a legengedékenyebb egységé */
  function minNightsFor(p, from, units) {
    var us = unitsOf(p, units);
    return us ? maxOf(us, function (u) { return unitMin(p, u, from); }) : minOf(p.units, function (u) { return unitMin(p, u, from); });
  }
  function unitNightPrice(p, u, d) {
    var v = u.basePrice, s = seasonFor(d, p);
    if (s) v = v * (1 + s.pct / 100);
    if (wkNight(p, d)) v = u.weekendMode === "ft" ? v + (u.weekendFt || 0) : v * (1 + u.weekendPct / 100);
    return Math.max(0, round100(v));
  }
  /* hétvégi felár szövegként: "+20%" vagy "+6 000 Ft" */
  function wkLabel(u) { return u.weekendMode === "ft" ? (u.weekendFt >= 0 ? "+" : "-") + ft(Math.abs(u.weekendFt || 0)) : (u.weekendPct >= 0 ? "+" : "") + u.weekendPct + "%"; }
  /* units megadva: a kijelöltek éjszakai árának összege; nélküle: a legolcsóbb egységé ("-tól") */
  function nightPrice(p, d, units) {
    var us = unitsOf(p, units);
    return us ? sum(us, function (u) { return unitNightPrice(p, u, d); }) : minOf(p.units, function (u) { return unitNightPrice(p, u, d); });
  }

  function saveBooking(b) {
    var a = parseList(readRaw(KEY2 + ":foglalasok")).filter(validRec);
    a.push(b); var ok = writeJSON(KEY2 + ":foglalasok", a); UB.raw = undefined; return ok;
  }
  /* vendég személyes adata (név, e-mail) a böngészőben: legfeljebb PII_DAYS napig (a createdAt bélyeg szerint), utána
     automatikusan töröljük; a foglalás többi része (dátum, egység) a teszt-naptárhoz megmarad. forgetGuestData(true): azonnal,
     mindenhonnan ("adataim törlése ebből a böngészőből"). Visszaadja, hány foglalásból törölt. */
  var PII_DAYS = 30;
  function forgetGuestData(all) {
    var n = 0, now = Date.now(), lim = PII_DAYS * 86400000;
    [KEY, KEY2].forEach(function (k) {
      var raw = readRaw(k + ":foglalasok"); if (!raw) return;
      var a = parseList(raw), ch = false;
      a.forEach(function (b) {
        if (!b || typeof b !== "object" || (b.name == null && b.email == null && b.phone == null)) return;
        var at = Date.parse(b.createdAt);
        if (all || !isFinite(at) || now - at > lim || at - now > 86400000) { delete b.name; delete b.email; delete b.phone; b.piiDeletedAt = new Date(now).toISOString(); ch = true; n++; }
      });
      if (ch) writeJSON(k + ":foglalasok", a);
    });
    UB.raw = undefined;
    askPurge(all);
    return n;
  }

  /* ---------- kérdés a szállásnak (foglalás előtti érdeklődés) ----------
     A vendég kérdését élesben a rendszer e-mailben továbbítja a szállásadónak, aki a saját e-mail-fiókjából válaszol;
     a beszélgetést a rendszer nem tárolja tovább. A demóban levél nem megy ki: a kérdés csak ebben a böngészőben,
     a helyi tárolóban marad, és ebből számol a szállásadói érdeklődés-számláló. A személyes rész (név, e-mail, szöveg,
     dátumok, létszám) PII_DAYS nap után törlődik; a számlálóhoz a szállás és az időpont megmarad. */
  var ASK_KEY = KEY2 + ":erdeklodesek", ASK_MAX = 500;
  var ASK_LIM = { name: 80, email: 120, text: 1000, textMin: 10, guestsMax: 30 };
  var EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
  function askList() {
    return parseList(readRaw(ASK_KEY)).filter(function (x) { return x && typeof x === "object" && typeof x.propId === "string" && isFinite(Date.parse(x.createdAt)); });
  }
  function askPurge(all) {
    var raw = readRaw(ASK_KEY); if (!raw) return 0;
    var a = parseList(raw), now = Date.now(), lim = PII_DAYS * 86400000, n = 0;
    a.forEach(function (x) {
      if (!x || typeof x !== "object" || x.piiDeletedAt) return;
      var at = Date.parse(x.createdAt);
      if (all || !isFinite(at) || now - at > lim || at - now > 86400000) {
        ["name", "email", "text", "from", "to", "guests"].forEach(function (k) { delete x[k]; });
        x.piiDeletedAt = new Date(now).toISOString(); n++;
      }
    });
    if (n) writeJSON(ASK_KEY, a);
    return n;
  }
  /* f: {name, email, from, to, guests, text}; today: "ÉÉÉÉ-HH-NN" (helyi). Visszaad: {mezőnév: hibaüzenet} */
  function askValidate(f, today) {
    var e = {}, s = function (v) { return String(v == null ? "" : v).trim(); };
    var name = s(f.name), email = s(f.email), from = s(f.from), to = s(f.to), g = s(f.guests), text = s(f.text);
    today = today || TODAY;
    if (!name) e.name = "Add meg a neved.";
    else if (name.length > ASK_LIM.name) e.name = "A név legfeljebb " + ASK_LIM.name + " karakter lehet.";
    if (!email) e.email = "Add meg az e-mail-címed, erre érkezik a válasz.";
    else if (email.length > ASK_LIM.email) e.email = "Az e-mail-cím legfeljebb " + ASK_LIM.email + " karakter lehet.";
    else if (!EMAIL_RE.test(email)) e.email = "Ez nem tűnik e-mail-címnek. Példa: nev@pelda.hu";
    var dOk = isDate;
    if (from || to) {
      if (!from || !to) e.dates = "Add meg az érkezést és a távozást is, vagy hagyd üresen mindkettőt.";
      else if (!dOk(from) || !dOk(to)) e.dates = "Érvénytelen dátum.";
      else if (from < today) e.dates = "Az érkezés nem lehet múltbeli nap.";
      else if (to <= from) e.dates = "A távozás legyen az érkezés utáni napon vagy később.";
    }
    if (g && !(/^\d{1,2}$/.test(g) && +g >= 1 && +g <= ASK_LIM.guestsMax)) e.guests = "A létszám 1 és " + ASK_LIM.guestsMax + " fő között lehet.";
    if (!text) e.text = "Írd le a kérdésed.";
    else if (text.length < ASK_LIM.textMin) e.text = "A kérdés legalább " + ASK_LIM.textMin + " karakter legyen.";
    else if (text.length > ASK_LIM.text) e.text = "A kérdés legfeljebb " + ASK_LIM.text + " karakter lehet (most " + text.length + ").";
    return e;
  }
  /* elmenti a kérdést; {ok, saved, rec, errors} — érvénytelen bemenetnél semmit nem ír */
  function askSave(propId, f) {
    var er = askValidate(f);
    if (!getDef(propId)) er.prop = "Ismeretlen szállás.";
    if (Object.keys(er).length) return { ok: false, saved: false, errors: er };
    var s = function (v) { return String(v == null ? "" : v).trim(); };
    var rec = { id: "q" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), propId: propId, createdAt: new Date().toISOString(),
      name: s(f.name), email: s(f.email), from: s(f.from), to: s(f.to), guests: s(f.guests) ? +s(f.guests) : null, text: s(f.text) };
    var a = askList(); a.push(rec); if (a.length > ASK_MAX) a = a.slice(a.length - ASK_MAX);
    return { ok: true, saved: writeJSON(ASK_KEY, a), rec: rec, errors: {} };
  }
  /* a bélyeg HELYI (Europe/Budapest a böngészőben) hónapja: a hónap első napján 00:30 helyi még az új hónap, akkor is, ha UTC-ben az előző */
  function localYM(iso) { var d = new Date(iso); return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
  function askStats(list, today) {
    var ym = String(today || TODAY).slice(0, 7), r = { total: 0, month: 0, byProp: {} };
    (list || askList()).forEach(function (x) {
      var b = r.byProp[x.propId] = r.byProp[x.propId] || { total: 0, month: 0 };
      r.total++; b.total++;
      if (localYM(x.createdAt) === ym) { r.month++; b.month++; }
    });
    return r;
  }
  try { forgetGuestData(false); } catch (e) { /* nincs tár */ }
  function storageWorks() { var ok = writeJSON(KEY2 + ":proba", 1); removeKey(KEY2 + ":proba"); return ok; }
  function resetAll() { [KEY, KEY2].forEach(function (k) { removeKey(k + ":foglalasok"); removeKey(k + ":atadas"); }); removeKey(KEY2 + ":ertekelesek"); removeKey(ASK_KEY); SEEDED = {}; UB.raw = undefined; }
  function bookingNo(p) {
    var code = p.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").toUpperCase().replace(/[^A-ZÁÉÍÓÖŐÚÜŰ]/g, "").slice(0, 3);
    code = code.replace(/[ÁÉÍÓÖŐÚÜŰ]/g, function (c) { return "AEIOOOUUU".charAt("ÁÉÍÓÖŐÚÜŰ".indexOf(c)); });
    return code + "-" + TODAY.slice(2, 4) + TODAY.slice(5, 7) + "-" + String(1000 + Math.floor(Math.random() * 9000));
  }

  /* ---------- vendégek elosztása több egység között ----------
     előbb minden egységbe 1 fő, aztán az alapárban foglalt ágyak, végül a pótágyak; felnőttből minden egységbe jut egy, ha lehet */
  function allocate(us, adults, children) {
    var left = adults + children, cnt = us.map(function () { return 0; });
    us.forEach(function (u, i) { if (left > 0) { cnt[i]++; left--; } });
    us.forEach(function (u, i) { var k = Math.min(left, Math.max(0, u.inclGuests - cnt[i])); cnt[i] += k; left -= k; });
    us.forEach(function (u, i) { var k = Math.min(left, Math.max(0, u.maxGuests - cnt[i])); cnt[i] += k; left -= k; });
    var ad = cnt.map(function () { return 0; }), a = adults;
    cnt.forEach(function (c, i) { if (a > 0 && c > 0) { ad[i]++; a--; } });
    cnt.forEach(function (c, i) { var k = Math.min(a, c - ad[i]); ad[i] += k; a -= k; });
    return { overflow: left, parts: us.map(function (u, i) { return { adults: ad[i], children: cnt[i] - ad[i], persons: cnt[i] }; }) };
  }

  /* ---------- árkalkuláció, egységenként ----------
     o: {units:[id...] | unit:id, adults, children, dog, extras:{id:true}}
     Egy-egységes szállásnál az egység elhagyható. Több egységnél a vendégeket az allocate osztja szét, és minden egység
     saját tételeket kap (éjszakák, pótágy, kedvezmény, takarítás, extrák, IFA); a végösszeg a tételek összege.
     Az egyszeri extra (pl. dézsa) egyszer számít, az első olyan egységnél, ahol elérhető; a fejenkénti extra minden
     olyan egység vendégeire, ahol elérhető. A kutya a kutyabarát egységbe kerül, díja egyszer számít. */
  function quote(p, from, to, o) {
    o = o || {};
    var q = { ok: true, errors: [], codes: [], lines: [], parts: [], units: [], nights: 0, accom: 0, discount: 0, total: 0, deposit: 0,
      extrasTotal: 0, ifaTotal: 0, dogTotal: 0, cleaningTotal: 0, mealTotal: 0, capacity: 0 };
    function err(c, m) { q.ok = false; if (q.codes.indexOf(c) < 0) q.codes.push(c); q.errors.push(m); }
    var adults = Math.max(1, parseInt(o.adults, 10) || 1), children = Math.max(0, parseInt(o.children, 10) || 0), persons = adults + children;
    q.adults = adults; q.children = children; q.persons = persons;
    var ids = normUnits(p, o.units != null ? o.units : o.unit);
    if (!ids || !ids.length) ids = p.multi ? [] : [p.units[0].id];
    q.units = ids; q.unitNames = unitNames(p, ids);
    if (!isDate(from) || !isDate(to) || to <= from) { err("datum", "Válaszd ki az érkezés és a távozás napját."); return q; }
    var nights = diffDays(from, to); q.nights = nights;
    if (!ids.length) { err("egyseg", "Válaszd ki, melyik lakóegységben szállnátok meg."); return q; }
    var us = ids.map(function (id) { return getUnit(p, id); });
    var cap = sum(us, function (u) { return u.maxGuests; }); q.capacity = cap;
    var C = p.cfg, meal = mealFor(p, o.meal) || o.meal || defaultMeal(p); q.meal = meal; q.mealName = MEALS[meal] || "";
    if (!C.meals[meal] || !C.meals[meal].on) err("ellatas", "Ez az ellátás itt nem választható. Választható: " + p.meals.map(function (k) { return MEALS[k].toLowerCase(); }).join(", ") + ".");
    if (from < TODAY) err("mult", "Múltbeli napra nem lehet foglalni.");
    else if (from < firstBookable(p)) err("elore", "Legalább " + C.leadMin + " nappal előre lehet foglalni.");
    if (from > lastBookable(p)) err("elore", "Legfeljebb " + C.leadMaxMonths + " hónapra előre lehet foglalni.");
    if (!arrivalOk(p, from)) err("erkezes", "Erre a napra nem lehet érkezni. Érkezési napok: " + C.arrivalDays.map(function (x) { return DOW[x]; }).join(", ") + ".");
    if (!departureOk(p, to)) err("tavozas", "Erre a napra nem lehet távozni. Távozási napok: " + C.departureDays.map(function (x) { return DOW[x]; }).join(", ") + ".");
    var min = minNightsFor(p, from, ids); q.minNights = min;
    if (nights < min) err("min", "Erre az érkezési napra legalább " + min + " éjszakát lehet foglalni" + (us.length > 1 ? " a kiválasztott egységekben" : "") + ".");
    if (nights > C.maxNights) err("max", "Egyszerre legfeljebb " + C.maxNights + " éjszakát lehet foglalni.");
    if (persons > cap) err("fo", !p.multi ? "Itt legfeljebb " + cap + " fő fér el." : us.length > 1 ? "A kiválasztott egységekben összesen legfeljebb " + cap + " fő fér el." : withArt(us[0].name, true) + " legfeljebb " + cap + " főt fogad.");
    else if (us.length > 1 && adults < us.length) err("felnott", "Minden kiválasztott egységbe kell legalább egy felnőtt.");
    if (children > 0 && C.adultsOnly) err("csakfelnott", "Ez a szállás csak felnőtteket fogad, gyerekkel nem foglalható.");
    /* v9: babaágy darabszámra: a kiválasztott egységekben legyen legalább annyi, ahányat kértek */
    var cribs = Math.min(children, Math.max(0, parseInt(o.cribs, 10) || 0)), cribCap = sum(us, function (u) { return u.cribs; }); q.cribs = cribs; q.cribCap = cribCap;
    if (cribs > cribCap) err("babaagy", cribShortMsg(cribCap, cribs, us.length > 1 ? " a kiválasztott egységekben" : p.multi ? " " + withArt(us[0].name) + " egységben" : ""));
    /* v10: gyerekágy ugyanígy, darabszámra; a díjat lent egységenként számoljuk, ahol a gyerekágy van */
    var kidBeds = Math.min(children, Math.max(0, parseInt(o.kidBeds, 10) || 0)), kidCap = sum(us, function (u) { return u.kidBeds; }); q.kidBeds = kidBeds; q.kidBedCap = kidCap; q.kidBedTotal = 0;
    if (kidBeds > kidCap) err("gyerekagy", kidBedShortMsg(kidCap, kidBeds, us.length > 1 ? " a kiválasztott egységekben" : p.multi ? " " + withArt(us[0].name) + " egységben" : ""));
    var kidLeft = Math.min(kidBeds, kidCap);
    var dogU = us.filter(function (u) { return u.amen.indexOf("kutya") >= 0; })[0] || null;
    if (o.dog && !dogU) {
      var dogAny = p.units.filter(function (u) { return u.amen.indexOf("kutya") >= 0; });
      err("kutya", !p.multi ? "Ide sajnos nem jöhet kisállat." : "A kiválasztott egységbe nem jöhet kisállat" + (dogAny.length ? " (kisállattal " + namesWithArt(dogAny).replace(/^A/, "a") + " foglalható)" : "") + ".");
    }
    var busy = us.filter(function (u) { return !unitRangeFree(p, u, from, to); }); q.busyUnits = busy.map(function (u) { return u.id; });
    if (busy.length) err("foglalt", p.multi ? namesWithArt(busy) + " a kiválasztott éjszakák között már foglalt." : "A kiválasztott éjszakák között van már foglalt.");

    var al = allocate(us, adults, children), ex = o.extras || {}, seasonNames = {}, onceDone = {};
    us.forEach(function (u, i) {
      var pa = al.parts[i], P = { unit: u.id, name: u.name, adults: pa.adults, children: pa.children, persons: pa.persons, lines: [], subtotal: 0 };
      function line(label, amount, neg) { var l = { label: label, amount: amount, unit: u.id }; if (neg) l.neg = true; P.lines.push(l); P.subtotal += amount; }
      var wd = 0, wdSum = 0, wk = 0, wkSum = 0;
      for (var d = from; d < to; d = addDays(d, 1)) {
        var pr = unitNightPrice(p, u, d), s = seasonFor(d, p);
        if (s) seasonNames[s.name + " (" + (s.pct > 0 ? "+" : "") + s.pct + "%)"] = 1;
        if (wkNight(p, d)) { wk++; wkSum += pr; } else { wd++; wdSum += pr; }
      }
      if (wd) line("Hétköznapi éjszaka: " + wd + " × " + ft(wdSum / wd), wdSum);
      if (wk) line("Hétvégi éjszaka (" + wkNames(p) + ", " + wkLabel(u) + "): " + wk + " × " + ft(wkSum / wk), wkSum);
      var plus = Math.max(0, pa.persons - u.inclGuests), plusSum = plus * u.extraGuestFee * nights;
      if (plusSum) line("Pótágy, " + u.inclGuests + " fő felett: " + plus + " fő × " + nights + " éj × " + ft(u.extraGuestFee), plusSum);
      var accom = wdSum + wkSum + plusSum; q.accom += accom;
      if (C.longStay.pct > 0 && nights >= C.longStay.nights) { var disc = round100(accom * C.longStay.pct / 100); q.discount += disc; line("Hosszabb ottlét, " + C.longStay.nights + "+ éj (-" + C.longStay.pct + "%)", -disc, true); }
      /* v22: ellenőrzött akció / last minute: csak a rendszer által elfogadott ajánlat, csak az ajánlat éjszakáira */
      var pd = promoDiscount(p, u, from, to);
      if (pd.sum) { q.discount += pd.sum; q.promo = pd.v; line(pd.label, -pd.sum, true); }
      if (o.dog && u === dogU && u.dogFee) { q.dogTotal += u.dogFee * nights; line("Kisállat: " + nights + " éj × " + ft(u.dogFee), u.dogFee * nights); }
      var mc = C.meals[meal], mp = mc ? unitMealPrice(p, u, meal) : 0;
      if (mc && MEAL_PRICED[meal] && mp > 0 && pa.persons) { var ms = pa.persons * nights * mp; q.mealTotal += ms; line(MEALS[meal] + (p.multi && u.mealPrices && u.mealPrices.hasOwnProperty(meal) ? " (" + u.name + ")" : "") + ": " + pa.persons + " fő × " + nights + " éj × " + ft(mp), ms); }
      if (u.cleaning > 0) { q.cleaningTotal += u.cleaning; line("Takarítási díj", u.cleaning); }
      u.extras.forEach(function (id) {
        var e = p.EX[id]; if (!e || !ex[id]) return;
        var perPerson = e.unit === "fo-ej" || e.unit === "fo-nap";
        if (perPerson && !pa.persons) return;
        if (!perPerson) { if (onceDone[id]) return; onceDone[id] = 1; }
        /* v9b: éjszakánkénti babaágy-díj: az extra ára darabonként és éjszakánként (darab × éj × ár), a felirat kiírja az egységet */
        if (id === "agynemu" && C.cribFee === "ej") {
          var cn = Math.max(1, cribs), s3 = e.price * cn * nights; q.extrasTotal += s3;
          line(e.name + ": " + cn + " db × " + nights + " éj × " + ft(e.price), s3); return;
        }
        var m = extraMult(e, pa.persons, nights) * (id === "agynemu" && cribs > 1 ? cribs : 1), s2 = e.price * m; q.extrasTotal += s2;
        line(e.name + (m > 1 ? " (" + m + " × " + ft(e.price) + ")" : ""), s2);
      });
      /* v10: gyerekágy: az egység gyerekágyaiból annyi, amennyi a kérésből még hátravan; 0 Ft-nál a felirat kimondja, hogy a szoba árában van */
      var kb = Math.min(kidLeft, u.kidBeds);
      if (kb > 0) {
        kidLeft -= kb; var kp = C.kidBedPrice || 0;
        if (!kp) line("Gyerekágy: " + kb + " db, a szoba árában", 0);
        else if (C.kidBedFee === "ej") { var k2 = kp * kb * nights; q.kidBedTotal += k2; line("Gyerekágy: " + kb + " db × " + nights + " éj × " + ft(kp), k2); }
        else { var k1 = kp * kb; q.kidBedTotal += k1; line("Gyerekágy: " + kb + " db × " + ft(kp), k1); }
      }
      var ifaN = C.ifaMinorExempt ? pa.adults : pa.persons, ifa = ifaN * nights * p.ifa; q.ifaTotal += ifa;
      line("Idegenforgalmi adó: " + (C.ifaMinorExempt ? pa.adults + " felnőtt" : pa.persons + " fő") + " × " + nights + " éj × " + ft(p.ifa) + (C.ifaMinorExempt && pa.children ? " (18 év alatt mentes)" : ""), ifa);
      q.parts.push(P); q.lines = q.lines.concat(P.lines); q.total += P.subtotal;
    });
    var sn = Object.keys(seasonNames); if (sn.length) q.seasonNote = "Szezonár az árban: " + sn.join(", ");
    /* v24: kuponkód. Az akciós árból számol (a kedvezmény alapja a végösszeg az akció után, az idegenforgalmi adó nélkül), külön sorban,
       egységhez nem kötve. Érvénytelen kódnál a foglalás nem bukik: a kedvezmény elmarad, és q.couponErr mondja meg, miért. */
    q.couponTotal = 0;
    if (o.coupon) {
      var cc = checkCoupon(p, o.coupon, nights);
      if (!cc.ok) q.couponErr = { err: cc.err, msg: cc.msg, code: cc.code };
      else {
        var cbase = Math.max(0, q.total - q.ifaTotal), camt = couponAmount(cc.coupon, cbase);
        q.coupon = { id: cc.coupon.id, code: cc.coupon.code, type: cc.coupon.type, value: cc.coupon.value, amount: camt, base: cbase, capped: cc.coupon.type === "fix" && cc.coupon.value > cbase };
        q.couponLine = { label: "Kuponkedvezmény (" + cc.coupon.code + (cc.coupon.type === "pct" ? ", -" + cc.coupon.value + "%" : "") + ")", amount: -camt, neg: true, coupon: true };
        q.lines.push(q.couponLine); q.total -= camt; q.couponTotal = camt;
      }
    }
    q.perNight = (q.accom - q.discount) / nights;
    q.deposit = depositFor(p, q.total);
    q.schedule = paySchedule(p, q.total, from);
    return q;
  }
  function cribShortMsg(cap, need, where) { return (cap ? "Csak " + cap + " babaágy van" : "Nincs babaágy") + (where || "") + ", " + need + " kellene."; }
  function kidBedShortMsg(cap, need, where) { return (cap ? "Csak " + cap + " gyerekágy van" : "Nincs gyerekágy") + (where || "") + ", " + need + " kellene."; }
  /* v10: kinek kell gyerekágy: gyerekenkénti 0/1 jelölés (gyerekagyak=0,1,...), csak a babakor és KID_BED_MAX_AGE közötti gyerekeknél.
     Kor nélkül nem jelölhető (ahogy a babaágy sem): a kor dönti el, babaágy vagy gyerekágy kell-e, és a foglaló úgyis kéri a kort.
     A paraméter nélküli (régi) link senkinek nem kér gyerekágyat. */
  function isKidBedAge(a, babyAge) { return a !== "" && a != null && a >= babyAge && a <= KID_BED_MAX_AGE; }
  function parseKidBeds(q, ages, babyAge) {
    q = q || {}; ages = ages || [];
    if (typeof q.gyerekagyak === "string" && q.gyerekagyak !== "") { var f = q.gyerekagyak.split(","); return ages.map(function (a, i) { return isKidBedAge(a, babyAge) && f[i] === "1" ? 1 : 0; }); }
    return ages.map(function () { return 0; });
  }
  function kidBedParam(x) { return x.kidBedFor && x.kidBedFor.some(function (v) { return v; }) ? "&gyerekagyak=" + x.kidBedFor.map(function (v) { return v ? 1 : 0; }).join(",") : ""; }
  /* v9: kinek kell babaágy: gyerekenkénti 0/1 jelölés (babaagyak=1,0,...); a régi babaagy=1 minden babakorú gyereknek, a 0 senkinek */
  function parseCribs(q, ages, babyAge) {
    q = q || {}; ages = ages || [];
    var isBaby = function (a) { return a !== "" && a != null && a < babyAge; };
    if (typeof q.babaagyak === "string" && q.babaagyak !== "") { var f = q.babaagyak.split(","); return ages.map(function (a, i) { return isBaby(a) && f[i] === "1" ? 1 : 0; }); }
    if (q.babaagy === "1") return ages.map(function (a) { return isBaby(a) ? 1 : 0; });
    return ages.map(function () { return 0; });
  }
  function cribCount(flags) { return (flags || []).filter(function (x) { return x === 1 || x === true; }).length; }
  function cribParam(x) {
    if (x.cribFor && x.cribFor.length) return "&babaagyak=" + x.cribFor.map(function (v) { return v ? 1 : 0; }).join(",");
    return x.crib != null ? "&babaagy=" + (x.crib ? 1 : 0) : "";
  }
  /* v23: az ellátás felára fő / éj egy egységben: a szobatípus saját ára, ha megadta, különben a szállásé */
  function unitMealPrice(p, u, k) { var m = p.cfg.meals[k]; if (!m || !m.on) return 0; return u && u.mealPrices && u.mealPrices.hasOwnProperty(k) ? u.mealPrices[k] : (m.price || 0); }
  function defaultMeal(p) { var C = p.cfg; for (var i = 0; i < MEAL_KEYS.length; i++) if (C.meals[MEAL_KEYS[i]].on) return MEAL_KEYS[i]; return "onellato"; }
  function mealPriceTxt(p, k) { var m = p.cfg.meals[k]; return !m || !m.on ? "" : MEAL_PRICED[k] ? (m.price > 0 ? "+" + ft(m.price) + " / fő / éj" : "felár nélkül") : MEAL_INCL_KEYS[k] ? "az árban" : "felár nélkül"; }
  /* v12: a keresett (szűrő vagy URL) ellátás-kulcsból a szálláson bekapcsolt kulcs; a „felpanzio” / „allinclusive” csoport
     a felár nélküli változatot is megtalálja. Nincs ilyen: null. */
  function mealFor(p, k) {
    if (!k) return null;
    var ks = MEAL_GROUP[k] || [k], on = p.cfg ? function (x) { return p.cfg.meals[x] && p.cfg.meals[x].on; } : function (x) { return (p.meals || []).indexOf(x) >= 0; };
    for (var i = 0; i < ks.length; i++) if (on(ks[i])) return ks[i];
    return null;
  }
  /* v13: „benne van-e az árban az étkezés” mindig látszódjon, szűrés nélkül is.
     arban: van az árban lévő étkezés (a legmagasabb számít; a 0 Ft-os feláras is az árban van);
     felar: nincs az árban, de felárral kérhető; onellato: csak önellátó. */
  var MEAL_SHORT = { reggeli: "Reggeli", felpanzio: "Félpanzió", allinclusive: "Teljes ellátás" };
  var MEAL_LEVELS = ["reggeli", "felpanzio", "allinclusive"];
  var MEAL_INC_FILTERS = [["arban", "Van étkezés az árban"], ["felar", "Étkezés felárral választható"], ["onellato", "Nincs étkezés (önellátó)"]];
  function mealSummary(p) {
    var M = p.cfg.meals, on = function (k) { return !!(M[k] && M[k].on); }, incl = null, priced = [];
    MEAL_LEVELS.forEach(function (b) {
      if (on(MEAL_INCL[b]) || (on(b) && !(M[b].price > 0))) incl = b;
      else if (on(b)) priced.push({ k: b, price: M[b].price });
    });
    priced.sort(function (a, b) { return a.price - b.price || MEAL_LEVELS.indexOf(a.k) - MEAL_LEVELS.indexOf(b.k); });
    return { kind: incl ? "arban" : priced.length ? "felar" : "onellato", incl: incl, priced: priced };
  }
  function mealBadge(p, id) {
    var m = mealSummary(p), list = m.priced.map(function (x) { return MEAL_SHORT[x.k].toLowerCase() + " " + ft(x.price); }).join(", ");
    var open = '<div class="mealbadge ' + m.kind + '" data-meal-badge="' + m.kind + '"' + (m.incl ? ' data-meal-incl="' + m.incl + '"' : '') + (id ? ' id="' + id + '"' : '') + '>';
    if (m.kind === "arban") return open + '<b><span aria-hidden="true">✓ </span>' + MEAL_SHORT[m.incl] + ' az árban</b>' + (list ? '<small> · felárral: ' + list + ' / fő / éj</small>' : '') + '</div>';
    if (m.kind === "felar") return open + '<b>Étkezés nincs az árban</b><small> · felárral: ' + list + ' / fő / éj</small></div>';
    return open + '<b>Önellátó, étkezés nincs</b></div>';
  }

  /* ---------- fizetési ütemterv ----------
     1. részlet: az előleg (% vagy fix), foglaláskor (0 nap) vagy a foglalástól számított X napon belül;
     2. részlet: nincs / további % / a teljes hátralék, az érkezés előtt Z nappal; a maradék a helyszínen.
     A határidő mindig valós naptári nap; ha már elmúlt volna (vagy az érkezés közelebb van), azonnal esedékes.
     0% előleg és nincs második részlet = a vendég mindent a helyszínen fizet. */
  function onsiteOnly(cfg) { var P = cfg.payment; return (P.depositMode === "fix" ? P.depositFix <= 0 : P.depositPct <= 0) && P.second.mode === "nincs"; }
  function paySchedule(p, total, from, today) {
    today = today || TODAY; var P = p.cfg.payment, items = [], rest = total;
    var lim = isDate(from) ? addDays(from, -1) : null;
    function due(d) { if (lim && d > lim) d = lim; return d < today ? today : d; }
    var first = Math.min(total, depositFor(p, total));
    if (first > 0) {
      var d1 = due(addDays(today, P.depositDays || 0));
      items.push({ key: "eloleg", label: first >= total ? "Teljes összeg előre" : "Előleg" + (P.depositMode === "fix" ? "" : " (" + P.depositPct + "%)"), amount: first, due: d1, now: d1 <= today });
      rest -= first;
    }
    if (rest > 0 && P.second && P.second.mode !== "nincs" && isDate(from)) {
      var amt = P.second.mode === "teljes" ? rest : Math.min(rest, round100(total * P.second.pct / 100));
      if (amt > 0) {
        var d2 = addDays(from, -P.second.days); if (d2 < today) d2 = today; if (lim && d2 > lim) d2 = lim < today ? today : lim;
        /* az első részlet nem eshet a második után: ha a második már esedékes, az első is */
        if (items.length && items[0].due > d2) { items[0].due = d2; items[0].now = d2 <= today; }
        items.push({ key: "reszlet", label: amt >= rest ? "Hátralék (a teljes maradék)" : "Második részlet (" + P.second.pct + "%)", amount: amt, due: d2, now: d2 <= today });
        rest -= amt;
      }
    }
    var nowAmt = sum(items.filter(function (x) { return x.now; }), function (x) { return x.amount; });
    return { items: items, onsite: rest, prepaid: total - rest, nowAmount: nowAmt, onsiteOnly: total - rest <= 0 };
  }
  function dueTxt(it, today) { today = today || TODAY; return it.due <= today ? "most, foglaláskor (" + hd(it.due) + ")" : hd(it.due) + "-ig"; }

  /* ---------- vendégértékelések (kitalált demó-adat, szállásonként seedelve) ---------- */
  var REVIEW_CATS = [["tisztasag", "Tisztaság"], ["elhelyezkedes", "Elhelyezkedés"], ["arertek", "Ár-érték arány"], ["vendeglato", "Vendéglátó"], ["felszereltseg", "Felszereltség"], ["kenyelem", "Kényelem"]];
  var REVIEW_POOL = [
    { who: "Réka", type: "Pár", t: "Minden pont olyan volt, mint a képeken. Tiszta, illatos ágynemű, csend, és a házigazda tippjei alapján remek túrát tettünk." },
    { who: "Gábor", type: "Család", t: "A gyerekek imádták a kertet, mi a nyugalmat. A konyhában minden megvolt a főzéshez, legközelebb is ide jövünk." },
    { who: "Eszter", type: "Baráti társaság", t: "Hatan voltunk, kényelmesen elfértünk. Az érkezés gördülékeny volt, a kulcsátadásnál mindent megmutattak." },
    { who: "Tamás", type: "Pár", t: "Szép hely, kedves fogadtatás. Egy kicsit hűvös volt reggelente, de a fűtést gyorsan elmagyarázták." },
    { who: "Anna", type: "Család", t: "Babával érkeztünk, a babaágy előkészítve várt. Apró figyelmességek mindenhol, ezt nagyon köszönjük." },
    { who: "Péter", type: "Egyedül", t: "Dolgozni és pihenni jöttem: a wifi stabil volt, a környék gyönyörű. Az ár-érték arány kiváló." },
    { who: "Zsófi", type: "Pár", t: "Az esti wellness volt a hétvége csúcspontja. A szállásadó rugalmas volt a távozás idejével is." },
    { who: "Bence", type: "Baráti társaság", t: "Jó hangulatú, rendezett hely. A parkolás kicsit szűkös volt két autóval, de megoldottuk." },
    { who: "Katalin", type: "Család", t: "Tiszta, jól felszerelt, csendes. A közeli kirándulóhelyekről térképet is kaptunk, nagyon hasznos volt." },
    { who: "Márk", type: "Pár", t: "Kétszer voltunk már itt, és mindkétszer ugyanolyan jó volt. A reggeli bőséges, a kávé finom." }
  ];
  /* v7: minden demó-értékelés egy (kitalált) foglaláshoz kötött, ellenőrzött értékelés. Az alap-átlag (p.rating, p.reviews)
     a seedelt, FENT lévő értékeléseket már tartalmazza; a vendégek új értékelései és a moderációs döntések ehhez képest
     módosítják (reviewStats). A seedelt eltávolított értékelés az alap-átlagban sincs benne. */
  function seedBookingNo(p, from, r) {
    var code = p.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").toUpperCase().replace(/[^A-ZÁÉÍÓÖŐÚÜŰ]/g, "").slice(0, 3);
    code = code.replace(/[ÁÉÍÓÖŐÚÜŰ]/g, function (c) { return "AEIOOOUUU".charAt("ÁÉÍÓÖŐÚÜŰ".indexOf(c)); });
    return code + "-" + from.slice(2, 4) + from.slice(5, 7) + "-" + String(1000 + Math.floor(r() * 9000));
  }
  function catScores(stars, r) { var o = {}; REVIEW_CATS.forEach(function (c) { o[c[0]] = Math.max(1, r() < 0.3 ? stars - 1 : stars); }); return o; }
  function meanCats(o) { return Math.round(sum(REVIEW_CATS, function (c) { return o[c[0]]; }) / REVIEW_CATS.length * 10) / 10; }
  /* különleges demó-állapotok: egy bejelentett (elbírálásra váró) és egy már eltávolított értékelés a Bükki Kuckónál,
     egy második bejelentett a Somfa Laknál, és egy szállásadói válasz; így a moderációs lap rögtön mutat valamit */
  var REVIEW_SPECIAL = {
    "bukki-kucko": [
      { kind: "nyitott", who: "Ádám", type: "Pár", stars: 2, ago: 9, nights: 2,
        t: "Az odaút borzalmas volt: a 25-ös úton egy órát álltunk a dugóban, a benzinkúton pedig még kávé sem volt. Nem így képzeltük a hétvége elejét.",
        report: { reason: "nemszallas", note: "Az értékelés az odautazásról és egy benzinkútról szól, a szállásról egy szót sem ír, mégis két csillagot ad.", ago: 3 } },
      { kind: "eltavolitva", who: "Vendég", type: "Család", stars: 2, ago: 40, nights: 3,
        t: "A takarítást Erzsébet végezte, a telefonszáma +36 30 000 0000, hívják fel, és mondják meg neki, hogy a fürdőszoba nem volt alapos.",
        report: { reason: "szemelyes", note: "A szöveg a takarító munkatársunk nevét és telefonszámát tartalmazza.", ago: 30 },
        decision: { kind: "eltavolitva", reason: "szemelyes", note: "A telefonszám és a név személyes adat; az értékelést eltávolítottuk.", ago: 28 } }
    ],
    "somfa-lak": [
      { kind: "nyitott", who: "Krisztián", type: "Pár", stars: 2, ago: 6, nights: 1,
        t: "A szauna egész este hideg maradt, senki nem fűtötte be, hiába kértük. Ezért jöttünk, és pont ez nem működött.",
        report: { reason: "valotlan", note: "A szauna vezérlőjének naplója szerint 17:10-kor bekapcsolt, és a vendég 18:40-kor maga küldött fényképet a szaunából. A naplót és a képet csatolni tudjuk.", ago: 1 } }
    ]
  };
  function reviewsFor(p) {
    var r = rng(hash("rev:" + p.id)), cats = REVIEW_CATS.map(function (c) {
      var v = Math.min(5, Math.max(3, p.rating + (r() * 0.6 - 0.35))); return { key: c[0], name: c[1], score: Math.round(v * 10) / 10 };
    });
    var picks = [], pool = REVIEW_POOL.slice();
    for (var i = 0; i < 4 && pool.length; i++) picks.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    function mk(id, x, stars, from, nights, at) {
      var cs = catScores(stars, r);
      return { id: id, seed: true, propId: p.id, bookingNo: seedBookingNo(p, from, r), from: from, to: addDays(from, nights), nights: nights,
        who: x.who, type: x.type, text: x.t, cats: cs, score: meanCats(cs), at: at, verified: true, reply: null, report: null };
    }
    var list = picks.map(function (x, i) {
      var stars = r() < (p.rating - 4) ? 5 : 4; if (i === 0) stars = 5;
      var nights = 2 + Math.floor(r() * 2), to = addDays(TODAY, -(20 + i * 55 + Math.floor(r() * 20))), from = addDays(to, -nights);
      return mk("s-" + p.id + "-" + i, x, stars, from, nights, addDays(to, 2 + Math.floor(r() * 6)));
    });
    (REVIEW_SPECIAL[p.id] || []).forEach(function (x, j) {
      var to = addDays(TODAY, -x.ago), from = addDays(to, -x.nights), v = mk("s-" + p.id + "-x" + j, x, x.stars, from, x.nights, addDays(to, 1));
      v.cats = {}; REVIEW_CATS.forEach(function (c, k) { v.cats[c[0]] = Math.max(1, x.stars - (k === 1 ? 0 : k % 2)); }); v.score = meanCats(v.cats);
      v.report = { reason: x.report.reason, note: x.report.note, at: addDays(TODAY, -x.report.ago), status: "nyitott", decision: null };
      if (x.decision) { v.report.status = x.decision.kind; v.report.decision = { kind: x.decision.kind, reason: x.decision.reason, note: x.decision.note, at: addDays(TODAY, -x.decision.ago) }; }
      list.push(v);
    });
    if (REVIEW_SPECIAL[p.id] && list.length) list[0].reply = { text: "Köszönjük, hogy nálunk jártatok! Örülünk, hogy a túratipp bevált; legközelebb a Bükki-fennsík felé is mutatunk egy szép kört.", at: addDays(list[0].at, 1) };
    /* csillag-eloszlás az összes értékelésre: az átlagot közelítő, kitalált bontás */
    var n = p.reviews, five = Math.round(n * Math.max(0, Math.min(1, (p.rating - 4) * 0.95))), four = Math.round((n - five) * 0.8), three = n - five - four;
    return { cats: cats, list: list, dist: [five, four, three, 0, 0] };
  }

  /* ---------- ellenőrzött értékelés, szállásadói válasz, bejelentés, moderáció (v7, demó: localStorage) ----------
     Szabály (owner-döntés): csak a mi foglalónkon létrejött, visszaigazolt, LEZÁRT foglalás után lehet értékelni,
     foglalásonként egyszer, a távozás utáni 14 napon belül; beküldés után nem szerkeszthető. A szállásadó nem törölhet,
     értékelésenként egyszer válaszolhat és egyszer bejelenthet; a bejelentést a Szabad Hétvége bírálja el. */
  var REV_KEY = KEY2 + ":ertekelesek", REV_DAYS = 14;
  var REPORT_REASONS = [["serto", "Sértő vagy gyűlöletkeltő"], ["szemelyes", "Személyes adatot tartalmaz"], ["nemszallas", "Nem a szállásról szól"], ["valotlan", "Bizonyíthatóan valótlan"], ["egyeb", "Egyéb"]];
  var REPORT_NOTE_REQ = { valotlan: 1, egyeb: 1 };
  var REMOVE_REASONS = [["serto", "sértő vagy gyűlöletkeltő volt"], ["szemelyes", "személyes adatot tartalmazott"], ["nemszallas", "nem a szállásról szólt"], ["valotlan", "bizonyíthatóan nem volt igaz"]];
  function pairLabel(list, k) { for (var i = 0; i < list.length; i++) if (list[i][0] === k) return list[i][1]; return ""; }
  /* tárolt vendég-értékelés típus-szűrése: a számmezők számmá kényszerítve és tartományba szorítva, a szövegmezők szöveggé;
     a csillag nélküli (vagy nem szám csillagú) rekord nem javítható, azt eldobjuk. Élesben ugyanez a szerveren, sémával. */
  function revNum(v, lo, hi, whole) {
    v = typeof v === "number" ? v : (typeof v === "string" && /^\s*\d+(\.\d+)?\s*$/.test(v) ? +v : NaN);
    if (!isFinite(v)) return NaN; if (whole) v = Math.round(v); return Math.min(hi, Math.max(lo, v));
  }
  function cleanRev(x) {
    if (!x || typeof x !== "object" || typeof x.id !== "string" || typeof x.propId !== "string" || !isDate(x.from) || !isDate(x.to)) return null;
    var src = x.cats && typeof x.cats === "object" ? x.cats : {}, cats = {}, bad = false;
    REVIEW_CATS.forEach(function (c) { var v = revNum(src[c[0]], 1, 5, true); if (v !== v) bad = true; else cats[c[0]] = v; });
    if (bad) return null;
    var o = {}; for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k)) o[k] = x[k];
    var sc = revNum(x.score, 1, 5, false), n = revNum(x.nights, 1, 365, true);
    o.cats = cats; o.score = sc === sc ? sc : meanCats(cats);
    o.nights = n === n ? n : Math.min(365, Math.max(1, diffDays(x.from, x.to)));
    o.who = String(x.who == null ? "" : x.who); o.text = String(x.text == null ? "" : x.text);
    o.bookingNo = String(x.bookingNo == null ? "" : x.bookingNo); if (!isDate(o.at)) o.at = x.to;
    return o;
  }
  function revState() {
    var o = readJSON(REV_KEY, null); if (!o || typeof o !== "object" || Array.isArray(o)) o = {};
    return { user: Array.isArray(o.user) ? o.user.map(cleanRev).filter(Boolean) : [],
      replies: o.replies && typeof o.replies === "object" ? o.replies : {}, reports: o.reports && typeof o.reports === "object" ? o.reports : {},
      sim: o.sim && typeof o.sim === "object" ? o.sim : {} };
  }
  function revSave(s) { return writeJSON(REV_KEY, s); }
  function fullDate(s) { var d = parse(s); return LANG === "en" ? MON[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear() : LANG === "de" ? d.getUTCDate() + ". " + MONFULL[d.getUTCMonth()] + " " + d.getUTCFullYear() : d.getUTCFullYear() + ". " + MON[d.getUTCMonth()] + " " + d.getUTCDate() + "."; }
  function stayLabel(v) {
    var m = MONFULL[+v.from.slice(5, 7) - 1], y = v.from.slice(0, 4), n = v.nights;
    if (LANG === "en") return "Verified guest · " + m + " " + y + " · " + n + (n === 1 ? " night" : " nights");
    if (LANG === "de") return "Verifizierter Gast · " + m + " " + y + " · " + n + (n === 1 ? " Nacht" : " Nächte");
    return "Ellenőrzött vendég · " + y + ". " + m + " · " + n + " éj";
  }
  /* a megjelenő név: csak keresztnév vagy rövidítés. "Kovács Anna" -> "Anna K.", "Anna K." marad, üres -> "Vendég" */
  function displayName(raw) {
    var w = String(raw == null ? "" : raw).replace(/[^A-Za-zÀ-ÖØ-öø-ſ .\-]/g, " ").split(/\s+/).filter(function (x) { return x.replace(/[.\-]/g, "").length; });
    if (!w.length) return "Vendég";
    function cap(s) { s = s.slice(0, 20); return s.charAt(0).toUpperCase() + s.slice(1); }
    if (w.length === 1) return cap(w[0]);
    var abbr = w.filter(function (x) { return /\.$/.test(x) || x.length <= 2; });
    if (abbr.length) { var full = w.filter(function (x) { return abbr.indexOf(x) < 0; })[0] || w[0]; return cap(full) + " " + abbr[0].charAt(0).toUpperCase() + "."; }
    return cap(w[w.length - 1]) + " " + w[0].charAt(0).toUpperCase() + ".";
  }
  function reviewToken(no) { return ("0000000" + hash("ertekeles:" + no + ":szabad-hetvege-demo").toString(36)).slice(-7); }
  function reviewUrl(no) { return "ertekeles.html?foglalas=" + encodeURIComponent(no) + "&token=" + reviewToken(no); }
  /* egy értékelés aktuális állapota: a seedelt alapra a tárolt válasz/bejelentés/döntés rakódik rá */
  function withState(v, s) {
    var c = {}; for (var k in v) c[k] = v[k];
    if (s.replies[v.id]) c.reply = s.replies[v.id];
    if (s.reports[v.id]) c.report = s.reports[v.id];
    c.removed = !!(c.report && c.report.status === "eltavolitva");
    return c;
  }
  function reviewList(p) {
    var s = revState(), seed = (p.reviewData && p.reviewData.list) || [];
    return seed.map(function (v) { return withState(v, s); })
      .concat(s.user.filter(function (v) { return v.propId === p.id; }).map(function (v) { return withState(v, s); }))
      .sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  }
  function findReview(id) {
    for (var i = 0; i < PROPS.length; i++) { var L = reviewList(PROPS[i]); for (var j = 0; j < L.length; j++) if (L[j].id === id) return { review: L[j], prop: PROPS[i] }; }
    return null;
  }
  /* az átlag: az alap (seedelt, fent lévő értékelések) + a vendégek új, fent lévő értékelései − a seedeltekből utólag eltávolítottak */
  function reviewStats(p) {
    var base = p.baseReviews != null ? p.baseReviews : p.reviews, baseR = p.baseRating != null ? p.baseRating : p.rating, RV = p.reviewData;
    var n = base, tot = baseR * base, cs = {}, dist = RV.dist.slice();
    RV.cats.forEach(function (c) { cs[c.key] = c.score * base; });
    function add(v, k) { n += k; tot += k * v.score; REVIEW_CATS.forEach(function (c) { cs[c[0]] += k * v.cats[c[0]]; }); var b = 5 - Math.max(1, Math.min(5, Math.round(v.score))); dist[b] = Math.max(0, dist[b] + k); }
    reviewList(p).forEach(function (v) {
      var seedRemoved = v.seed && p.reviewData.list.some(function (x) { return x.id === v.id && x.report && x.report.status === "eltavolitva"; });
      if (v.seed) { if (v.removed && !seedRemoved) add(v, -1); }
      else if (!v.removed) add(v, 1);
    });
    return { avg: n > 0 ? tot / n : 0, count: n, dist: dist, verified: !!p.sajatFoglalo,
      cats: REVIEW_CATS.map(function (c) { return { key: c[0], name: c[1], score: n > 0 ? Math.round(cs[c[0]] / n * 10) / 10 : 0 }; }) };
  }
  function bookingByNo(no) { var L = userBookings(); for (var i = 0; i < L.length; i++) if (L[i].no === no) return L[i]; return null; }
  function simToday(no) { var d = revState().sim[no]; return isDate(d) ? d : TODAY; }
  function setSimToday(no, d) { var s = revState(); if (d && isDate(d)) s.sim[no] = d; else delete s.sim[no]; return revSave(s); }
  function reviewOf(no) { var s = revState(); for (var i = 0; i < s.user.length; i++) if (s.user[i].bookingNo === no) return withState(s.user[i], s); return null; }
  /* értékelhető-e az adott foglalás (az értékelő link ellenőrzése) */
  function reviewEligibility(no, token) {
    var b = bookingByNo(no);
    if (!b) return { ok: false, code: "nincs", msg: "Ehhez a foglalási számhoz nem találunk foglalást a Szabad Hétvége foglalóján. Értékelni csak nálunk létrejött foglalás után lehet." };
    if (token !== reviewToken(no)) return { ok: false, code: "token", booking: b, msg: "Ez az értékelő link nem érvényes. Használd a foglalás után kapott linket." };
    var p = getProp(b.propId);
    if (!p || !p.sajatFoglalo) return { ok: false, code: "kulso", booking: b, prop: p, msg: "Ennél a szállásnál nincs ellenőrzött értékelés, mert nem a mi foglalónkon foglalható." };
    var today = simToday(no), last = addDays(b.to, REV_DAYS), done = reviewOf(no), nights = diffDays(b.from, b.to);
    var o = { booking: b, prop: p, today: today, last: last, nights: nights, review: done };
    function res(ok, code, msg) { o.ok = ok; o.code = code; o.msg = msg; return o; }
    if (done) return res(false, "mar", "Ehhez a foglaláshoz már érkezett értékelés. Foglalásonként egyszer lehet értékelni, és beküldés után nem szerkeszthető.");
    if (b.status !== "visszaigazolt") return res(false, "nemvisszaigazolt", "Ez a foglalás nincs visszaigazolva, ezért nem értékelhető.");
    if (today <= b.to) return res(false, "korai", "Értékelni a távozás után lehet. A távozás napja " + hd(b.to) + "; az értékelő link " + hd(addDays(b.to, 1)) + " és " + hd(last) + " között használható.");
    if (today > last) return res(false, "lejart", "Az értékelés határideje lejárt: a távozás után " + REV_DAYS + " napig, " + hd(last) + "-ig lehetett értékelni.");
    return res(true, "ok", "");
  }
  function submitReview(no, token, f) {
    var e = reviewEligibility(no, token); if (!e.ok) return { ok: false, msg: e.msg, code: e.code };
    f = f || {}; var cats = {}, errs = {};
    REVIEW_CATS.forEach(function (c) { var v = f.cats ? +f.cats[c[0]] : NaN; if (v === (v | 0) && v >= 1 && v <= 5) cats[c[0]] = v; else errs[c[0]] = "Adj csillagot ennél a szempontnál: " + c[1].toLowerCase() + "."; });
    var text = String(f.text == null ? "" : f.text).replace(/\s+/g, " ").trim();
    if (text.length < 20) errs.text = "Írj legalább 20 karaktert arról, milyen volt a szállás."; else if (text.length > 1500) errs.text = "Legfeljebb 1500 karakter lehet.";
    if (Object.keys(errs).length) return { ok: false, errs: errs, msg: "Nézd át a jelölt mezőket." };
    var b = e.booking, s = revState();
    var v = { id: "u-" + no, propId: b.propId, bookingNo: no, from: b.from, to: b.to, nights: e.nights, units: b.units || null, who: displayName(f.name), type: "",
      text: text, cats: cats, score: meanCats(cats), at: e.today, createdAt: new Date().toISOString(), verified: true, reply: null, report: null, simulated: e.today !== TODAY };
    s.user.push(v);
    if (!revSave(s)) return { ok: false, msg: "A böngésző nem engedi a mentést (például privát ablakban), ezért az értékelés nem került be." };
    return { ok: true, review: withState(v, s) };
  }
  function replyToReview(id, text) {
    var f = findReview(id); if (!f) return { ok: false, msg: "Nincs ilyen értékelés." };
    if (f.review.reply) return { ok: false, msg: "Erre az értékelésre már válaszoltál. Értékelésenként egy válasz lehet." };
    if (f.review.removed) return { ok: false, msg: "Az értékelést eltávolítottuk, ezért nem lehet rá válaszolni." };
    text = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (text.length < 5) return { ok: false, msg: "Írd meg a választ (legalább 5 karakter)." };
    if (text.length > 1000) return { ok: false, msg: "A válasz legfeljebb 1000 karakter lehet." };
    var s = revState(); s.replies[id] = { text: text, at: TODAY };
    return revSave(s) ? { ok: true } : { ok: false, msg: "A böngésző nem engedi a mentést." };
  }
  function reportReview(id, reason, note) {
    var f = findReview(id); if (!f) return { ok: false, msg: "Nincs ilyen értékelés." };
    if (f.review.report) return { ok: false, msg: "Ezt az értékelést már bejelentetted. Értékelésenként egy bejelentés lehet." };
    if (!pairLabel(REPORT_REASONS, reason)) return { ok: false, field: "reason", msg: "Válaszd ki a bejelentés okát." };
    note = String(note == null ? "" : note).replace(/\s+/g, " ").trim();
    if (REPORT_NOTE_REQ[reason] && note.length < 10) return { ok: false, field: "note", msg: reason === "valotlan" ? "A „bizonyíthatóan valótlan” bejelentéshez írd le, mi nem igaz, és mivel tudod bizonyítani (legalább 10 karakter)." : "Írd le röviden, mi a gond (legalább 10 karakter)." };
    if (note.length > 1000) return { ok: false, field: "note", msg: "Az indoklás legfeljebb 1000 karakter lehet." };
    var s = revState(); s.reports[id] = { reason: reason, note: note, at: TODAY, status: "nyitott", decision: null };
    return revSave(s) ? { ok: true } : { ok: false, msg: "A böngésző nem engedi a mentést." };
  }
  function decideReport(id, kind, reason, note) {
    var f = findReview(id); if (!f || !f.review.report) return { ok: false, msg: "Ehhez az értékeléshez nincs bejelentés." };
    if (f.review.report.status !== "nyitott") return { ok: false, msg: "Ezt a bejelentést már elbíráltuk." };
    note = String(note == null ? "" : note).replace(/\s+/g, " ").trim();
    if (kind === "marad") { if (note.length < 5) return { ok: false, field: "note", msg: "A „Marad” döntéshez írj indoklást (legalább 5 karakter)." }; reason = ""; }
    else if (kind === "eltavolitva") { if (!pairLabel(REMOVE_REASONS, reason)) return { ok: false, field: "reason", msg: "Válaszd ki, melyik ok miatt távolítjuk el." }; }
    else return { ok: false, field: "kind", msg: "Válassz döntést: Marad vagy Eltávolítjuk." };
    var s = revState(), rp = {}; for (var k in f.review.report) rp[k] = f.review.report[k];
    rp.status = kind; rp.decision = { kind: kind, reason: reason, note: note, at: TODAY };
    s.reports[id] = rp;
    return revSave(s) ? { ok: true } : { ok: false, msg: "A böngésző nem engedi a mentést." };
  }
  /* a moderációs lap listája: minden bejelentés, a nyitottak elöl, azon belül a legrégebbi elöl */
  function allReports() {
    var out = [];
    PROPS.forEach(function (p) { reviewList(p).forEach(function (v) { if (v.report) out.push({ review: v, prop: p }); }); });
    return out.sort(function (a, b) { var x = a.review.report, y = b.review.report; return ((x.status === "nyitott") ? 0 : 1) - ((y.status === "nyitott") ? 0 : 1) || (x.status === "nyitott" ? (x.at < y.at ? -1 : x.at > y.at ? 1 : 0) : (x.decision.at < y.decision.at ? 1 : -1)); });
  }
  function removedLine(v) { return "1 értékelést eltávolítottunk: " + pairLabel(REMOVE_REASONS, v.report.decision.reason) + " (" + fullDate(v.report.decision.at) + ")"; }

  /* ---------- rugalmas dátum: ugyanannyi éj, az érkezés ±flex nappal eltolva ----------
     o: searchProp-paraméterek; o.units megadva: csak az a kijelölés számít. Eredmény eltolás szerint rendezve (0 elöl). */
  function flexDates(p, from, nights, flex, o) {
    o = o || {}; var out = [];
    for (var off = -flex; off <= flex; off++) {
      var s = addDays(from, off), t = addDays(s, nights);
      if (s < TODAY) continue;
      if (o.units && o.units.length) {
        var x = {}; for (var k in o) x[k] = o[k];
        var qq = quote(p, s, t, x); if (qq.ok) out.push({ from: s, to: t, offset: off, total: qq.total, perNight: qq.perNight, units: qq.units });
      } else {
        var sp = searchProp(p, s, t, o); if (sp.ok) out.push({ from: s, to: t, offset: off, total: sp.best.total, perNight: sp.best.perNight, units: sp.best.units, combo: sp.combo });
      }
    }
    return out.sort(function (a, b) { return Math.abs(a.offset) - Math.abs(b.offset) || a.offset - b.offset; });
  }

  function depositFor(p, total) { var P = p.cfg.payment; return P.depositMode === "fix" ? Math.min(total, P.depositFix) : round100(total * P.depositPct / 100); }
  function depositText(p) { var P = p.cfg.payment; return P.depositMode === "fix" ? "Előleg (" + ft(P.depositFix) + ")" : "Előleg (" + P.depositPct + "%)"; }

  /* ---------- egy szállás egy időszakra, egységszinten ----------
     o: {adults, children, need:[amen-kulcs], dog, extras}
     Egy egység akkor megfelelő, ha szabad, befogadja a létszámot, a minimumot teljesíti és minden kért felszereltsége megvan.
     Ha egyetlen egység sem megfelelő, a legkisebb darabszámú szabad egység-kombinációt keressük (a felszereltséget elég,
     ha a kombináció egyik egysége tudja). Az ajánlatok ár szerint rendezve, a legolcsóbb a best. */
  function subsets(arr) {
    var out = [];
    for (var m = 1; m < (1 << arr.length); m++) { var s = []; for (var i = 0; i < arr.length; i++) if (m & (1 << i)) s.push(arr[i]); out.push(s); }
    return out.sort(function (a, b) { return a.length - b.length; });
  }
  function covers(us, need) { return need.every(function (k) { return us.some(function (u) { return u.amen.indexOf(k) >= 0; }); }); }
  function searchProp(p, from, to, o) {
    o = o || {};
    var need = o.need || [], base = { adults: o.adults, children: o.children, dog: o.dog, extras: o.extras, meal: o.meal, cribs: o.cribs, kidBeds: o.kidBeds };
    function qo(ids) { var x = { units: ids }; for (var k in base) x[k] = base[k]; return x; }
    var persons = Math.max(1, parseInt(o.adults, 10) || 1) + Math.max(0, parseInt(o.children, 10) || 0);
    var datesOk = isDate(from) && isDate(to) && to > from;
    var info = p.units.map(function (u) {
      var q = quote(p, from, to, qo([u.id])), match = need.every(function (k) { return u.amen.indexOf(k) >= 0; });
      return { unit: u, id: u.id, match: match, free: datesOk && unitRangeFree(p, u, from, to), rooms: datesOk && p.hotel ? unitFreeRooms(p, u, from, to) : null, fits: persons <= u.maxGuests, q: q, ok: match && q.ok };
    });
    var options = info.filter(function (x) { return x.ok; }).map(function (x) { return { units: [x.id], q: x.q, total: x.q.total, perNight: x.q.perNight }; });
    var combo = false;
    if (!options.length && p.multi && datesOk) {
      var size = 0;
      subsets(info.filter(function (x) { return x.free; }).map(function (x) { return x.unit; })).forEach(function (s) {
        if (s.length < 2 || (size && s.length > size) || !covers(s, need)) return;
        var ids = s.map(function (u) { return u.id; }), q = quote(p, from, to, qo(ids));
        if (q.ok) { size = s.length; options.push({ units: ids, q: q, total: q.total, perNight: q.perNight }); }
      });
      combo = options.length > 0;
    }
    options.sort(function (a, b) { return a.total - b.total; });
    var r = { p: p, units: info, options: options, best: options[0] || null, ok: options.length > 0, combo: combo,
      unitCount: p.units.length, freeCount: info.filter(function (x) { return x.free; }).length,
      fitCount: info.filter(function (x) { return x.ok; }).length, matchCount: info.filter(function (x) { return x.match; }).length, codes: [] };
    if (!r.ok) {
      var m = info.filter(function (x) { return x.match; });
      var RULE = ["min", "erkezes", "tavozas", "elore", "max", "ellatas"];
      var onlyMin = m.filter(function (x) { return x.q.codes.length && x.q.codes.every(function (c) { return c === "min"; }); });
      var onlyRule = m.filter(function (x) { return x.q.codes.length && x.q.codes.every(function (c) { return RULE.indexOf(c) >= 0; }); });
      var kids = Math.max(0, parseInt(o.children, 10) || 0), cr = Math.min(kids, Math.max(0, parseInt(o.cribs, 10) || 0)), kb0 = Math.min(kids, Math.max(0, parseInt(o.kidBeds, 10) || 0));
      if (!covers(p.units, need)) r.codes.push("nincs");
      else if (kids > 0 && p.adultsOnly) r.codes.push("csakfelnott");
      else if (persons > p.maxGuests) r.codes.push("fo");
      /* v9: a szállás egészében sincs elég babaágy: nem időpont kérdése, ezért nem is keresünk közeli dátumot */
      else if (cr > p.cribs) { r.codes.push("babaagy"); r.cribCap = p.cribs; r.cribNeed = cr; r.cribMsg = cribShortMsg(p.cribs, cr, p.multi ? " összesen" : ""); }
      /* v10: ugyanez a gyerekágyra */
      else if (kb0 > p.kidBeds) { r.codes.push("gyerekagy"); r.kidBedCap = p.kidBeds; r.kidBedNeed = kb0; r.kidBedMsg = kidBedShortMsg(p.kidBeds, kb0, p.multi ? " összesen" : ""); }
      else if (onlyMin.length) { r.codes.push("min"); r.minNights = minOf(onlyMin, function (x) { return x.q.minNights; }); }
      else if (onlyRule.length) { r.codes.push("szabaly"); r.ruleMsg = onlyRule[0].q.errors[0]; }
      else r.codes.push("foglalt");
    }
    return r;
  }
  /* létszám alapján (dátum nélkül) javasolt kombináció: a legkevesebb egység, amibe mind befér, azon belül a legolcsóbb */
  function comboByCapacity(p, persons, need) {
    need = need || []; var best = null;
    subsets(p.units).forEach(function (s) {
      if (best && s.length > best.length) return;
      if (sum(s, function (u) { return u.maxGuests; }) < persons || !covers(s, need)) return;
      if (!best || sum(s, function (u) { return u.basePrice; }) < sum(best, function (u) { return u.basePrice; })) best = s;
    });
    return best ? best.map(function (u) { return u.id; }) : null;
  }

  /* ---------- közeli szabad időpontok (ha a kért nem jó) ----------
     test: egység-id-k (mind legyen szabad), függvény (s, t) -> bool, vagy semmi (legalább egy egység szabad) */
  function nearestFree(p, from, nights, maxCount, test) {
    maxCount = maxCount || 3; var res = [];
    var fn = typeof test === "function" ? test : null, ids = fn ? null : normUnits(p, test);
    for (var off = 0; off <= 45 && res.length < maxCount; off++) {
      [off, -off].forEach(function (o, idx) {
        if (idx === 1 && o === 0) return; if (res.length >= maxCount) return;
        var s = addDays(from, o); if (s < firstBookable(p) || s > lastBookable(p) || !arrivalOk(p, s)) return;
        var n = Math.max(nights || 2, minNightsFor(p, s, ids)), t = addDays(s, n), g = 0;
        while (!departureOk(p, t) && g++ < 7) { n++; t = addDays(s, n); }
        if (!departureOk(p, t) || n > p.cfg.maxNights) return;
        if (fn ? !fn(s, t) : !rangeFree(p, s, t, ids)) return;
        for (var i = 0; i < res.length; i++) if (res[i].from < t && s < res[i].to) return;
        res.push({ from: s, to: t, nights: n });
      });
    }
    return res.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
  }

  /* ---------- fordított kereső: mikor tudok menni? (egységszinten) ---------- */
  function patternOk(s, n, mode) {
    if (mode === "hetvege") { var w = dow(s); if (!(w === 5 || (w === 4 && n >= 3) || (w === 6 && n === 1))) return false; var hasSat = false; for (var i = 0; i < n; i++) if (dow(addDays(s, i)) === 6) hasSat = true; return hasSat; }
    if (mode === "hetkoznap") { for (var j = 0; j < n; j++) if (isWeekendNight(addDays(s, j))) return false; return true; }
    return true;
  }
  /* r: {nights, mode, weeks, adults, children, need, limit}; minden ablak a legolcsóbb megfelelő ajánlat egységeivel */
  function freeWindows(p, r) {
    var n = Math.max(1, +r.nights || 2), horizon = addDays(TODAY, (+r.weeks || 8) * 7), res = [], s = addDays(TODAY, 1), lim = r.limit || 8;
    var o = { adults: r.adults, children: r.children, need: r.need, cribs: r.cribs, kidBeds: r.kidBeds };
    while (addDays(s, n) <= horizon && res.length < lim) {
      if (patternOk(s, n, r.mode) && minNightsFor(p, s) <= n && rangeFree(p, s, addDays(s, n))) {
        var sp = searchProp(p, s, addDays(s, n), o);
        if (sp.ok) { res.push({ from: s, to: addDays(s, n), total: sp.best.total, perNight: sp.best.perNight, units: sp.best.units, combo: sp.combo }); s = addDays(s, n); continue; }
      }
      s = addDays(s, 1);
    }
    return res;
  }

  /* ---------- átadás a keresőből a szálláslapra ---------- */
  /* x (nem kötelező): {ages:[gyerekek kora], meal:ellátás-kulcs, cribFor:[gyerekenként 0/1, kinek kell babaágy] (régi: crib:true/false)} */
  function bookingUrl(p, from, to, adults, children, units, x) {
    var ids = normUnits(p, units); x = x || {};
    var q = "szallas=" + encodeURIComponent(p.id) + "&erkezes=" + from + "&tavozas=" + to + "&felnott=" + (adults || 2) + "&gyerek=" + (children || 0) +
      (p.multi && ids && ids.length ? "&egyseg=" + encodeURIComponent(ids.join(",")) : "") +
      (x.ages && x.ages.length ? "&kor=" + x.ages.join(",") : "") + (mealFor(p, x.meal) ? "&ellatas=" + mealFor(p, x.meal) : "") +
      cribParam(x) + kidBedParam(x) + "&forras=szabadhetvege";
    return "szallas.html?" + q + "#" + q;
  }
  /* ugyanaz a foglaló, beágyazva a kereső párbeszédablakába: a szallas.html csak a foglaló részt mutatja */
  function embedUrl(p, from, to, adults, children, units, x) {
    var u = bookingUrl(p, from, to, adults, children, units, x), i = u.indexOf("#");
    return u.slice(0, i) + "&beagyazott=1" + (x && x.theme ? "&tema=" + x.theme : "") + u.slice(i);
  }
  /* v8: a szállás ADATLAPJA (ugyanaz a szallas.html, adatlap-nézetben): a kereső kártyájáról, ugyanabban az ablakban.
     Dátum nélkül (pl. "Mikor tudok menni?" módban, választott időpont nélkül) csak a létszámot visszük át. */
  function detailUrl(p, from, to, adults, children, units, x) {
    var u;
    if (isDate(from) && isDate(to) && to > from) u = bookingUrl(p, from, to, adults, children, units, x);
    else {
      x = x || {};
      var q0 = "szallas=" + encodeURIComponent(p.id) + "&felnott=" + (adults || 2) + "&gyerek=" + (children || 0) +
        (x.ages && x.ages.length ? "&kor=" + x.ages.join(",") : "") + cribParam(x) + kidBedParam(x) + "&forras=szabadhetvege";
      u = "szallas.html?" + q0 + "#" + q0;
    }
    var i = u.indexOf("#");
    return u.slice(0, i) + "&nezet=adatlap" + u.slice(i) + "&nezet=adatlap";
  }
  function saveHandoff(o) { o.t = Date.now(); writeJSON(KEY2 + ":atadas", o); }
  function takeHandoff() {
    var o = readJSON(KEY2 + ":atadas", null); removeKey(KEY2 + ":atadas"); removeKey(KEY + ":atadas");
    return o && typeof o === "object" && typeof o.id === "string" && Date.now() - o.t < 15 * 60 * 1000 ? o : null;
  }

  /* ---------- naptár (mindkét oldal ugyanazt rajzolja, a stílus oldalanként más) ----------
     units: a kijelölt egység(ek); nélküle a nap akkor foglalt, ha minden egység foglalt, és az ár a legolcsóbb egységé */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function calendarHtml(p, ym, sel, units) {
    sel = sel || {};
    var ids = normUnits(p, units); if (ids && !ids.length) ids = null;
    var fromTxt = p.multi && !ids ? "-tól" : "";
    var first = ym + "-01", start = (dow(first) + 6) % 7, days = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
    var h = '<div class="cal-month"><div class="cal-title">' + monthLabel(ym) + '</div><div class="cal" role="group" aria-label="' + monthLabel(ym) + '">';
    ["H", "K", "Sze", "Cs", "P", "Szo", "V"].forEach(function (x) { h += '<div class="cal-dow" aria-hidden="true">' + x + "</div>"; });
    for (var i = 0; i < start; i++) h += '<div class="cal-day empty" aria-hidden="true"></div>';
    for (var dd = 1; dd <= days; dd++) {
      var d = ym + "-" + pad(dd), out = d >= TODAY && (d < firstBookable(p) || d > lastBookable(p)), past = d < TODAY || out, booked = !past && nightBooked(p, d, ids), cls = ["cal-day"];
      var choosingOut = sel.from && !sel.to && d > sel.from;
      var canCheckout = !!choosingOut && departureOk(p, d) && d <= addDays(lastBookable(p), 1) && rangeFree(p, sel.from, d, ids);
      var noArr = !choosingOut && !past && !booked && !arrivalOk(p, d);
      if (d === TODAY) cls.push("today");
      if (past) cls.push("past"); else if (booked) cls.push("booked"); else cls.push("free");
      if (wkNight(p, d)) cls.push("wk");
      if (noArr) cls.push("noarr");
      if (sel.from && (d === sel.from || d === sel.to)) cls.push("sel");
      else if (sel.from && sel.to && d > sel.from && d < sel.to) cls.push("range");
      if (canCheckout) cls.push("checkout");
      var dis = (past && !canCheckout) || (booked && !canCheckout) || noArr, np = past || booked ? 0 : nightPrice(p, d, ids);
      var label = hd(d) + (past && !canCheckout ? (out ? ", nem foglalható" : ", elmúlt nap") : noArr ? ", erre a napra nem lehet érkezni" : past ? ", távozási napnak választható" : booked ? (canCheckout ? ", távozási napnak választható" : ", foglalt") : ", szabad, " + ft(np) + fromTxt + " / éj");
      h += '<button type="button" class="' + cls.join(" ") + '" data-d="' + d + '" aria-label="' + esc(label) + '"' + (sel.from === d || sel.to === d ? ' aria-pressed="true"' : "") + (dis ? " disabled" : "") + '><span class="n">' + dd + "</span>" + (!past && !booked ? '<span class="p">' + Math.round(np / 1000) + "e</span>" : "") + "</button>";
    }
    return h + "</div></div>";
  }

  /* ---------- illusztrációk (külső kép helyett, nem valódi fotók) ---------- */
  var uidN = 0;
  function hsl(h, s, l) { return "hsl(" + h + "," + s + "%," + l + "%)"; }
  function illus(p, kind) {
    var hue = p.hue[0], sat = p.hue[1], u = "i" + (++uidN), c1 = hsl(hue, sat, 80), c2 = hsl(hue, sat, 58), c3 = hsl(hue, sat + 6, 38), c4 = hsl(hue, sat + 8, 22);
    var open = '<svg class="illus" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illusztráció: ' + esc(p.name) + ", " + ({ belso: "nappali", halo: "hálószoba", kert: "kert és dézsa" }[kind] || "a ház kívülről") + ' (nem valódi fotó)">';
    if (kind === "belso") {
      return open + '<rect width="400" height="240" fill="' + hsl(hue, 14, 86) + '"/><rect y="180" width="400" height="60" fill="' + hsl(30, 30, 46) + '"/>' +
        '<rect x="40" y="40" width="120" height="100" rx="4" fill="' + hsl(200, 40, 80) + '" stroke="' + c4 + '" stroke-width="6"/><path d="M40 120 Q 80 90 120 110 T 160 100 V140 H40Z" fill="' + c2 + '"/><line x1="100" y1="40" x2="100" y2="140" stroke="' + c4 + '" stroke-width="4"/>' +
        '<rect x="230" y="70" width="110" height="112" fill="' + hsl(18, 30, 50) + '"/><rect x="252" y="110" width="66" height="60" rx="30" fill="' + hsl(20, 25, 18) + '"/><path d="M270 168 q 15 -40 15 -30 q 8 -14 14 30z" fill="' + hsl(36, 90, 58) + '"/><rect x="222" y="62" width="126" height="10" fill="' + c4 + '"/>' +
        '<rect x="30" y="160" width="150" height="34" rx="10" fill="' + c3 + '"/><rect x="40" y="148" width="40" height="22" rx="8" fill="' + c1 + '"/></svg>';
    }
    if (kind === "halo") {
      return open + '<rect width="400" height="240" fill="' + hsl(hue, 18, 90) + '"/><rect y="190" width="400" height="50" fill="' + hsl(30, 25, 55) + '"/>' +
        '<rect x="90" y="70" width="220" height="70" rx="6" fill="' + c4 + '"/><rect x="80" y="130" width="240" height="56" rx="8" fill="' + hsl(0, 0, 97) + '"/><rect x="80" y="150" width="240" height="40" rx="6" fill="' + c2 + '"/>' +
        '<rect x="110" y="112" width="70" height="28" rx="12" fill="' + hsl(0, 0, 99) + '"/><rect x="220" y="112" width="70" height="28" rx="12" fill="' + hsl(0, 0, 99) + '"/>' +
        '<rect x="330" y="140" width="40" height="50" fill="' + hsl(30, 30, 40) + '"/><circle cx="350" cy="120" r="14" fill="' + hsl(45, 80, 72) + '"/><rect x="346" y="122" width="8" height="20" fill="' + c4 + '"/></svg>';
    }
    if (kind === "kert") {
      return open + '<defs><linearGradient id="g' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hsl(230, 40, 30) + '"/><stop offset="1" stop-color="' + hsl(hue, 30, 50) + '"/></linearGradient></defs><rect width="400" height="240" fill="url(#g' + u + ')"/>' +
        '<circle cx="320" cy="50" r="16" fill="' + hsl(50, 70, 86) + '"/><g fill="' + hsl(0, 0, 100) + '" opacity=".8"><circle cx="60" cy="30" r="1.6"/><circle cx="140" cy="60" r="1.2"/><circle cx="220" cy="24" r="1.4"/><circle cx="260" cy="80" r="1"/><circle cx="370" cy="110" r="1.3"/></g>' +
        '<path d="M0 150 Q 100 110 200 140 T 400 130 V240 H0Z" fill="' + c3 + '"/><path d="M0 190 Q 160 170 400 186 V240 H0Z" fill="' + c4 + '"/>' +
        '<ellipse cx="200" cy="186" rx="70" ry="18" fill="' + hsl(30, 40, 30) + '"/><rect x="130" y="150" width="140" height="36" fill="' + hsl(28, 40, 36) + '"/><ellipse cx="200" cy="150" rx="70" ry="16" fill="' + hsl(195, 55, 62) + '"/>' +
        '<path d="M170 132 q 6 -16 0 -30 M200 128 q 6 -18 0 -34 M230 132 q 6 -16 0 -30" stroke="' + hsl(0, 0, 100) + '" stroke-width="3" fill="none" opacity=".55"/></svg>';
    }
    var balaton = p.region === "Balaton-felvidék";
    return open + '<defs><linearGradient id="g' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hsl((hue + 60) % 360, 30, 88) + '"/><stop offset="1" stop-color="' + c1 + '"/></linearGradient></defs>' +
      '<rect width="400" height="240" fill="url(#g' + u + ')"/><circle cx="' + (balaton ? 320 : 70) + '" cy="50" r="20" fill="' + hsl(42, 80, 70) + '" opacity=".9"/>' +
      '<path d="M0 140 Q 80 70 170 120 T 400 100 V240 H0Z" fill="' + c2 + '"/>' + (balaton ? '<path d="M0 196 Q 100 188 200 194 T 400 190 V240 H0Z" fill="' + hsl(200, 45, 62) + '" opacity=".6"/>' : "") +
      '<path d="M0 176 Q 120 130 230 166 T 400 156 V240 H0Z" fill="' + c3 + '"/>' +
      '<g fill="' + c4 + '" opacity=".85"><path d="M250 166 l10 -30 l10 30z"/><path d="M272 162 l12 -36 l12 36z"/><path d="M298 160 l9 -26 l9 26z"/><path d="M330 158 l11 -32 l11 32z"/></g>' +
      '<g transform="translate(76 136)"><rect x="0" y="24" width="76" height="46" fill="' + hsl(40, 20, 90) + '" stroke="' + c4 + '" stroke-width="1.5"/><path d="M-10 26 L38 -8 L86 26Z" fill="' + hsl(12, 24, 34) + '"/>' +
      '<rect x="12" y="38" width="14" height="14" fill="' + hsl(44, 80, 66) + '"/><rect x="48" y="42" width="15" height="28" fill="' + c4 + '"/><rect x="54" y="-2" width="8" height="16" fill="' + hsl(12, 15, 40) + '"/></g>' +
      '<path d="M0 210 Q 140 190 260 206 T 400 200 V240 H0Z" fill="' + c4 + '"/></svg>';
  }

  /* valódi fotó az SVG-illusztráció fölött; ha a kép nem töltődik be, az onerror kiveszi, és az illusztráció marad */
  function photo(src, alt, p, kind, eager) {
    var svg = illus(p, kind).replace('role="img" aria-label="', 'aria-hidden="true" data-label="');
    return svg + '<img class="ph" src="' + esc(src) + '" alt="' + esc(alt) + '" ' + (eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" onerror="this.remove()">';
  }

  /* ---------- v13: kiemelt szállások (fizetett kiemelés: fogyasztóvédelmi okból mindenhol „Kiemelt” jelölést kap) ----------
     v17: (1) a főoldalon egyszerre FEAT_HOME (6) kiemelt, oldalbetöltésenként véletlen
     kiválasztással ÉS sorrenddel a teljes aktív kiemelt-készletből, hogy hosszú távon mindenki egyenlően kerüljön elő;
     (2) a keresésben a kiemelt csak akkor kerül előre, ha illeszkedik (szűrők + elérhetőség), legfeljebb FEAT_SEARCH_TOP (3),
     véletlen forgással, a többi kiemelt a szokásos helyén, de jelölve; (3) régiónként legfeljebb FEAT_REGION_CAP aktív
     kiemelt hely; a fölöttiek (a jelentkezés sorrendjében a későbbiek) várólistán vannak, és NEM jelennek meg kiemeltként.
     A véletlen seedelhető (?seed=<szám> a főoldalon), így determinisztikusan mérhető. */
  var FEAT_HOME = 6, FEAT_SEARCH_TOP = 3, FEAT_REGION_CAP = 10;
  /* a jelentkezés napja dönt a várólistáról: aki előbb kérte, az előbb kap helyet */
  var FEATURED_REAL = [["bukki-kucko", "2026-09-01"], ["tokaji-kuria", "2026-09-02"], ["preshaz-a-hegyen", "2026-09-03"]];
  var FEATURED_DEMO = [];  /* a lenti demó-blokk tölti fel */
  function demoMode() { try { var l = root.location; return !!l && /(^|[?&])demo-kiemeles=1(&|$)/.test(String(l.search)); } catch (e) { return false; } }
  /* a kiemelt-készlet a demó-kapcsolóval vagy nélküle: [{id, since, region, status: "aktiv" | "varolista", rank}] */
  function featPool(withDemo) {
    var all = FEATURED_REAL.concat(withDemo ? FEATURED_DEMO : []).map(function (x, i) { var p = getProp(x[0]); return p ? { id: x[0], since: x[1], region: p.region, n: i } : null; }).filter(Boolean);
    var byReg = {};
    all.slice().sort(function (a, b) { return a.since < b.since ? -1 : a.since > b.since ? 1 : a.n - b.n; }).forEach(function (x) {
      byReg[x.region] = (byReg[x.region] || 0) + 1; x.rank = byReg[x.region]; x.status = x.rank <= FEAT_REGION_CAP ? "aktiv" : "varolista";
    });
    return all;
  }
  function featActiveIds(withDemo) { return featPool(withDemo).filter(function (x) { return x.status === "aktiv"; }).map(function (x) { return x.id; }); }
  /* régiónkénti összesítés a magyarázó sorhoz: {régió: {aktiv, varolista}} */
  function featRegionStats(withDemo) { var o = {}; featPool(withDemo).forEach(function (x) { var r = o[x.region] || (o[x.region] = { aktiv: 0, varolista: 0, cap: FEAT_REGION_CAP }); r[x.status]++; }); return o; }
  function featStatus(id, withDemo) { var x = featPool(withDemo == null ? demoMode() : withDemo).filter(function (y) { return y.id === id; })[0]; return x ? x.status : null; }
  /* kiemeltként jelölendő: aktív kiemelt (a várólistás NEM); a demó-szállás csak demó-módban */
  function isFeatured(p) { return !!p && featStatus(p.id, demoMode() || !!p.demo) === "aktiv"; }
  var FEATURED = featActiveIds(false);  /* a régi felület kedvéért: a valódi aktív kiemeltek (a demó-blokk után frissül) */
  /* seedelt keverés (Fisher-Yates a mulberry32-vel); seed nélkül valódi véletlen */
  function newSeed() { return Math.floor(Math.random() * 4294967296) >>> 0; }
  function shuffleSeeded(a, seed) { var r = rng(seed >>> 0), o = a.slice(); for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; } return o; }
  /* a főoldali sáv: n darab a teljes aktív készletből, véletlen kiválasztással és sorrenddel */
  function featuredHome(seed, withDemo, n) { return shuffleSeeded(featActiveIds(withDemo), seed).slice(0, n || FEAT_HOME); }
  /* keresés: az illeszkedő (és elérhető) kiemeltek közül legfeljebb FEAT_SEARCH_TOP kerül felülre, véletlen forgással */
  function featuredTop(ids, seed, n) { return shuffleSeeded(ids.slice(), (seed ^ 0x5bd1e995) >>> 0).slice(0, n == null ? FEAT_SEARCH_TOP : n); }

  /* ---------- v13: képvetítés (adatlap-fejléc, kiemelt kártyák): áttűnés, nyilak, pöttyök, érintés, szünet hoverre,
     prefers-reduced-motion alatt nincs automatikus lapozás ---------- */
  var SW_CSS = ".sw-s{position:absolute;inset:0;margin:0;opacity:0;transition:opacity .9s ease;pointer-events:none}.sw-s.on{opacity:1;pointer-events:auto}" +
    ".sw-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}" +
    ".sw-btn{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:42px;height:42px;min-height:0;border-radius:50%;border:0;padding:0;background:rgba(15,20,16,.55);color:#fff;font-size:1.6rem;line-height:1;cursor:pointer;display:grid;place-items:center}" +
    ".sw-btn:hover{background:rgba(15,20,16,.8)}.sw-btn:focus-visible,.sw-dots button:focus-visible{outline:3px solid #fff;outline-offset:2px}.sw-prev{left:10px}.sw-next{right:10px}" +
    ".sw-dots{position:absolute;left:0;right:0;bottom:10px;z-index:3;display:flex;justify-content:center;gap:4px;pointer-events:none}" +
    ".sw-dots button{pointer-events:auto;width:24px;height:24px;min-height:0;padding:0;border:0;background:transparent;cursor:pointer;display:grid;place-items:center}" +
    ".sw-dots button::before{content:'';width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 1px rgba(0,0,0,.35)}" +
    ".sw-dots button[aria-current=true]::before{background:#fff;width:11px;height:11px}" +
    /* v17: videó-tétel a képsorban: állókép (poster) + lejátszás-jel; lejátszáskor a jel eltűnik */
    ".sw-v video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;background:#1a221c}" +
    ".vplay{position:absolute;left:50%;top:50%;z-index:2;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(15,20,16,.6);box-shadow:0 0 0 2px rgba(255,255,255,.85);pointer-events:none;transition:opacity .25s}" +
    ".vplay::before{content:'';position:absolute;left:23px;top:17px;border-style:solid;border-width:12px 0 12px 19px;border-color:transparent transparent transparent #fff}" +
    ".playing>.vplay,.playing .vplay{opacity:0}" +
    "@media (prefers-reduced-motion: reduce){.sw-s{transition:none}.vplay{transition:none}}";
  function swCss(doc) { if (!doc || doc.getElementById("sw-css")) return; var st = doc.createElement("style"); st.id = "sw-css"; st.textContent = SW_CSS; doc.head.appendChild(st); }
  /* v17: a szállás képsora a beállításból: képek (útvonal) és, ha a szállásadó betette, a videó-tétel ({video, poster}) a
     megadott helyen. A poster a sorban következő kép (ha a videó az utolsó, az első kép = a fejléc-kép). o.noVideo: csak képek. */
  function lookSeq(p, o) {
    o = o || {}; var L = (p && p.cfg && p.cfg.look) || {}, imgs = (L.slides && L.slides.length ? L.slides : [p.cover || (p.id === "bukki-kucko" ? "img/kucko-hero.jpg" : "img/" + p.id + ".jpg")]).slice();
    var vs = videoSrc(L.video);
    if (o.noVideo || !vs || !(L.videoAt >= 0)) return imgs;
    var at = Math.min(L.videoAt, imgs.length), out = imgs.slice();
    out.splice(at, 0, { video: vs, poster: imgs[at] || imgs[0] || "" });
    return out;
  }
  function slidesHtml(srcs, alt, eager) {
    var n = srcs.length;
    return srcs.map(function (s, i) {
      if (s && typeof s === "object" && s.video) return '<figure class="sw-s sw-v' + (i ? '' : ' on') + '" data-sw-i="' + i + '" data-sw-video="1"' + (i ? ' aria-hidden="true"' : '') + '>' +
        '<video class="swv" muted loop playsinline preload="none" poster="' + esc(s.poster) + '" data-src="' + esc(s.video) + '" aria-label="' + esc(alt + ": bemutató videó" + (n > 1 ? " (" + (i + 1) + ". tétel / " + n + ")" : "")) + '"></video>' +
        '<span class="vplay" aria-hidden="true"></span></figure>';
      var a = IMG_INFO[s] ? alt + ": " + IMG_INFO[s].alt.charAt(0).toLowerCase() + IMG_INFO[s].alt.slice(1) : alt;
      return '<figure class="sw-s' + (i ? '' : ' on') + '" data-sw-i="' + i + '"' + (i ? ' aria-hidden="true"' : '') + '><img src="' + esc(s) + '" alt="' + esc(a + (n > 1 ? " (" + (i + 1) + ". kép / " + n + ")" : "")) + '" ' +
        (i === 0 && eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></figure>';
    }).join("");
  }
  function slideCtrls(n) {
    if (n < 2) return "";
    var d = ""; for (var i = 0; i < n; i++) d += '<button type="button" data-sw-dot="' + i + '" aria-label="' + (i + 1) + '. kép" aria-current="' + (i ? "false" : "true") + '"></button>';
    return '<button type="button" class="sw-btn sw-prev" data-sw-prev aria-label="Előző kép"><span aria-hidden="true">‹</span></button>' +
      '<button type="button" class="sw-btn sw-next" data-sw-next aria-label="Következő kép"><span aria-hidden="true">›</span></button><div class="sw-dots">' + d + '</div>';
  }
  function initSlides(rootEl, o) {
    o = o || {};
    var doc = rootEl.ownerDocument, win = doc.defaultView; swCss(doc);
    var slides = rootEl.querySelectorAll(".sw-s"), dots = rootEl.querySelectorAll("[data-sw-dot]"), n = slides.length, at = 0, timer = null, hold = 0;
    var reduce = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), delay = o.delay || 5000;
    /* v17: videó-tétel. o.video = "auto" (szállásoldal: ha sorra kerül, lejátssza egyszer, utána lapoz) vagy "hover" (kártya:
       egér fölötte / koppintás => játszik, elhagyva megáll, ismételve). Csökkentett mozgásnál nincs automatikus lejátszás. */
    var vmode = o.video === "auto" ? "auto" : "hover", hovering = false;
    function vAt(j) { var f = slides[j]; return f && f.classList.contains("sw-v") ? f.querySelector("video") : null; }
    function vPlay(v, restart) {
      if (!v) return; if (!v.getAttribute("src")) v.src = v.getAttribute("data-src");
      v.muted = true; v.loop = vmode !== "auto" || n < 2; if (restart) { try { v.currentTime = 0; } catch (e) { } }
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () { });
      v.parentNode.classList.add("playing"); rootEl.setAttribute("data-sw-vplay", "1");
    }
    function vStop(v) { if (!v) return; try { v.pause(); } catch (e) { } v.parentNode.classList.remove("playing"); rootEl.setAttribute("data-sw-vplay", "0"); }
    function vidOn() { var v = vAt(at); return !!v && !v.paused; }
    Array.prototype.forEach.call(rootEl.querySelectorAll(".sw-v video"), function (v) {
      if (reduce && vmode === "auto") v.setAttribute("controls", "");
      v.addEventListener("ended", function () { if (vmode === "auto" && n > 1) { vStop(v); go(at + 1); arm(); } });
      v.addEventListener("error", function () { var f = v.parentNode; f.setAttribute("data-sw-bad", "1"); vStop(v); if (f.classList.contains("on") && n > 1) { go(at + 1); arm(); } }, true);
      /* koppintás / kattintás a videó-tételen: indít vagy megállít (kifejezett kérés, csökkentett mozgásnál is) */
      v.parentNode.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("button")) return; if (v.paused) { vPlay(v); hold |= 4; } else { vStop(v); hold &= ~4; } arm(); });
    });
    function go(k) {
      var vOld = vAt(at); if (vOld) { vStop(vOld); hold &= ~4; }
      at = ((k % n) + n) % n;
      for (var g = 0; g < n && slides[at].getAttribute("data-sw-bad") === "1"; g++) at = (at + 1) % n;
      Array.prototype.forEach.call(slides, function (s, j) { s.classList.toggle("on", j === at); if (j === at) s.removeAttribute("aria-hidden"); else s.setAttribute("aria-hidden", "true"); });
      Array.prototype.forEach.call(dots, function (d, j) { d.setAttribute("aria-current", j === at ? "true" : "false"); });
      rootEl.setAttribute("data-sw-at", at);
      var vNew = vAt(at); if (vNew && !reduce && ((vmode === "auto" && o.auto !== false) || (vmode === "hover" && hovering))) vPlay(vNew, vmode === "auto");
    }
    function arm() { if (timer) win.clearInterval(timer); timer = null; if (n > 1 && !reduce && o.auto !== false && !hold && !vidOn() && !doc.hidden && rootEl.isConnected) timer = win.setInterval(function () { if (!rootEl.isConnected) { win.clearInterval(timer); return; } go(at + 1); }, delay); rootEl.setAttribute("data-sw-auto", timer ? "1" : "0"); }
    var ctl = { go: function (k) { go(k); arm(); }, next: function () { go(at + 1); arm(); }, prev: function () { go(at - 1); arm(); }, at: function () { return at; }, n: n, reduce: reduce };
    rootEl.__sw = ctl; rootEl.setAttribute("data-sw-n", n); rootEl.setAttribute("data-sw-at", 0);
    /* hover-mód: az egér a kártyán => az aktív videó-tétel játszik; elhagyva megáll */
    if (vmode === "hover") {
      rootEl.addEventListener("mouseenter", function () { hovering = true; var v = vAt(at); if (v && !reduce) vPlay(v); arm(); });
      rootEl.addEventListener("mouseleave", function () { hovering = false; var v = vAt(at); if (v) vStop(v); hold &= ~4; arm(); });
    }
    if (n < 2) { rootEl.setAttribute("data-sw-auto", "0"); if (vmode === "auto" && !reduce && o.auto !== false && vAt(0)) vPlay(vAt(0), true); return ctl; }
    rootEl.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-sw-prev],[data-sw-next],[data-sw-dot]"); if (!b || !rootEl.contains(b)) return;
      e.preventDefault(); e.stopPropagation();
      if (b.hasAttribute("data-sw-prev")) ctl.prev(); else if (b.hasAttribute("data-sw-next")) ctl.next(); else ctl.go(+b.getAttribute("data-sw-dot"));
    });
    rootEl.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { if (e.target.closest && e.target.closest("input,select,textarea")) return; e.preventDefault(); if (e.key === "ArrowLeft") ctl.prev(); else ctl.next(); } });
    var tx = null, ty = null;
    rootEl.addEventListener("touchstart", function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
    rootEl.addEventListener("touchend", function (e) { if (tx === null) return; var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) ctl.next(); else ctl.prev(); } }, { passive: true });
    /* szünet, amíg az egér vagy a fókusz rajta van, és amíg a lap nem látszik */
    rootEl.addEventListener("mouseenter", function () { hold |= 1; arm(); });
    rootEl.addEventListener("mouseleave", function () { hold &= ~1; arm(); });
    /* csak billentyűzetes fókusz állítja meg (egérkattintás után a gomb fókusza ne fagyassza le a vetítést) */
    rootEl.addEventListener("focusin", function (e) { var fv = false; try { fv = e.target.matches(":focus-visible"); } catch (er) { fv = true; } if (fv) { hold |= 2; arm(); } });
    rootEl.addEventListener("focusout", function (e) { if (!rootEl.contains(e.relatedTarget)) { hold &= ~2; arm(); } });
    doc.addEventListener("visibilitychange", arm);
    /* szállásoldal: ha a videó-tétel az első, induláskor lejátszódik (csökkentett mozgásnál nem) */
    if (vmode === "auto" && !reduce && o.auto !== false && vAt(0)) vPlay(vAt(0), true);
    arm();
    return ctl;
  }
  /* v17: a keresési kártya videós főképe (a képsor első tétele a videó): állókép + lejátszás-jel; egér fölötte => játszik
     (némítva, ismételve), elhagyva megáll; érintésnél az első koppintás indítja (a második visz az adatlapra).
     Csökkentett mozgásnál az egér nem indítja; koppintásra (kifejezett kérés) igen. */
  function mountCardVideo(el) {
    var win = el.ownerDocument.defaultView, v = el.querySelector("video"); if (!v || el.__cv) return; el.__cv = 1;
    var reduce = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), touched = false;
    function play() { if (!v.getAttribute("src")) v.src = v.getAttribute("data-src"); v.muted = true; v.loop = true; var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); el.classList.add("playing"); el.setAttribute("data-vplay", "1"); }
    function stop() { try { v.pause(); } catch (e) { } el.classList.remove("playing"); el.setAttribute("data-vplay", "0"); }
    el.addEventListener("mouseenter", function () { if (!reduce && !touched) play(); });
    el.addEventListener("mouseleave", function () { if (!touched) stop(); });
    el.addEventListener("touchstart", function () { touched = true; }, { passive: true });
    el.addEventListener("click", function (e) { if (touched && v.paused) { e.preventDefault(); e.stopPropagation(); play(); } });
    v.addEventListener("error", function () { el.setAttribute("data-vbad", "1"); stop(); }, true);
    el.setAttribute("data-vplay", "0");
  }

  /* a meglévő képek (a szállásadó ezekből választhat, vagy feltölthet sajátot) */
  var IMAGES = ["img/hero-portal.jpg"].concat(Object.keys(IMG_INFO).filter(function (k) { return IMG_INFO[k].prop; })).sort();
  /* a díjmentes lemondás utolsó napja egy adott érkezéshez; null, ha nincs díjmentes lemondás */
  function cancelDeadline(p, from) { var c = p.cfg.cancel; if (!c.free || !isDate(from)) return null; return addDays(from, -c.days); }

  /* ---------- v17: 20 KITALÁLT demó-kiemelt szállás (demo: true), hogy a kiemelés forgása látszódjon ----------
     Csak a főoldali kiemelt sávban és a keresésben jelennek meg, és MINDKETTŐBEN csak demó-módban (?demo-kiemeles=1).
     A meglévő képeket használják újra (új kép nincs); kapacitásuk, áruk, naptáruk van, a foglaló kezeli őket.
     A meglévő 8 szállás adatait, listáját és viselkedését nem érintik (SH.PROPS, DEFS változatlan). */
  var DEMO_IMG = {
    "Bükk": [["somfa-lak", "somfa-lak-2-nappali", "somfa-lak-3-haloszoba", "somfa-lak-4-terasz"], ["patakparti-pajta", "patakparti-pajta-2-belso", "patakparti-pajta-3-haloszoba", "patakparti-pajta-4-patak"],
      ["matrai-menedek", "matrai-menedek-2-nappali", "matrai-menedek-3-szauna", "matrai-menedek-4-kilatas"]],
    "Balaton-felvidék": [["bazaltkert", "bazaltkert-2-medence", "bazaltkert-3-konyha", "bazaltkert-4-haloszoba"], ["preshaz-a-hegyen", "preshaz-a-hegyen-3-nappali", "preshaz-a-hegyen-4-kilatas", "preshaz-a-hegyen-2-borospince"]],
    "Zemplén": [["tokaji-kuria", "tokaji-kuria-2-etterem", "tokaji-kuria-3-lakosztaly", "tokaji-kuria-4-szolo"]],
    "Őrség": [["orsegi-porta", "orsegi-porta-2-szoba", "orsegi-porta-3-tornac", "orsegi-porta-4-kert"]],
    "Mátra": [["matrai-menedek", "matrai-menedek-2-nappali", "matrai-menedek-3-szauna", "matrai-menedek-4-kilatas"]]
  };
  var DEMO_GEO = { "Bükk": [48.06, 20.45], "Balaton-felvidék": [46.90, 17.60], "Zemplén": [48.30, 21.35], "Őrség": [46.85, 16.36], "Mátra": [47.88, 19.95] };
  /* [id, név, település, régió, ár/éj, férőhely, hálószoba, étkezés, jelentkezés napja] */
  var DEMO_ROWS = [
    ["demo-bukkalja-lak", "Bükkalja Lak", "Cserépfalu", "Bükk", 29000, 4, 2, "onellato", "2026-10-01"],
    ["demo-szarvaskoi-haziko", "Szarvaskői Házikó", "Szarvaskő", "Bükk", 24000, 2, 1, "reggeliar", "2026-10-02"],
    ["demo-ozlaki-tanya", "Őzlaki Tanya", "Répáshuta", "Bükk", 41000, 6, 3, "felpanzio", "2026-10-03"],
    ["demo-kaptarko-vendeghaz", "Kaptárkő Vendégház", "Cserépváralja", "Bükk", 33000, 5, 2, "reggeli", "2026-10-04"],
    ["demo-feketesas-kunyho", "Feketesas Kunyhó", "Bükkszentkereszt", "Bükk", 27000, 2, 1, "onellato", "2026-10-05"],
    ["demo-lillafuredi-villa", "Lillafüredi Villa", "Lillafüred", "Bükk", 58000, 8, 4, "felpanzioar", "2026-10-06"],
    ["demo-hamori-csonak", "Hámori Csónakház", "Miskolc-Hámor", "Bükk", 36000, 4, 2, "reggeliar", "2026-10-07"],
    ["demo-bukkszek-porta", "Bükkszéki Porta", "Bükkszék", "Bükk", 31000, 4, 2, "reggeli", "2026-10-08"],
    ["demo-saskoi-menedek", "Saskői Menedék", "Felsőtárkány", "Bükk", 38000, 5, 2, "onellato", "2026-10-09"],
    ["demo-tardonai-kuria", "Tardonai Kúria", "Tardona", "Bükk", 52000, 8, 4, "allinclusivear", "2026-10-10"],
    ["demo-bervai-hazak", "Bervai Házak", "Eger-Berva", "Bükk", 30000, 3, 1, "reggeliar", "2026-10-11"],
    ["demo-kali-kohaz", "Káli Kőház", "Szentbékkálla", "Balaton-felvidék", 44000, 4, 2, "reggeliar", "2026-10-12"],
    ["demo-badacsonyi-tanya", "Badacsonyi Szőlőtanya", "Badacsonytördemic", "Balaton-felvidék", 49000, 6, 3, "felpanzio", "2026-10-13"],
    ["demo-monoszlo-lak", "Monoszlói Lak", "Monoszló", "Balaton-felvidék", 35000, 2, 1, "onellato", "2026-10-14"],
    ["demo-madi-pincelak", "Mádi Pincelak", "Mád", "Zemplén", 39000, 4, 2, "reggeli", "2026-10-15"],
    ["demo-sarospataki-porta", "Sárospataki Porta", "Sárospatak", "Zemplén", 34000, 5, 2, "felpanzioar", "2026-10-16"],
    ["demo-pityerszeri-lak", "Pityerszeri Lak", "Szalafő-Pityerszer", "Őrség", 28000, 4, 2, "reggeliar", "2026-10-17"],
    ["demo-oriszentpeteri-szerhaz", "Őriszentpéteri Szerház", "Őriszentpéter", "Őrség", 32000, 6, 3, "onellato", "2026-10-18"],
    ["demo-galyateto-kunyho", "Galyatetői Kunyhó", "Galyatető", "Mátra", 37000, 4, 2, "reggeli", "2026-10-19"],
    ["demo-matrahazi-villa", "Mátraházi Villa", "Mátraháza", "Mátra", 46000, 7, 3, "felpanzio", "2026-10-20"]
  ];
  var DEMO_AMEN = [["wifi", "parkolas", "kert", "kandallo"], ["wifi", "dezsa", "kutya", "parkolas"], ["wifi", "finnszauna", "kert", "gyerek"], ["parkolas", "jakuzzi", "kandallo", "kert"], ["wifi", "medence", "parkolas", "legkondi"]];
  var DEMO_MEAL_PRICE = { reggeli: 3200, felpanzio: 7800, allinclusive: 12000 };
  var DEMO_DEFS = DEMO_ROWS.map(function (r, i) {
    var reg = r[3], sets = DEMO_IMG[reg], set = sets[i % sets.length], rot = i % 4, imgs = set.slice(rot).concat(set.slice(0, rot)).map(function (x) { return "img/" + x + ".jpg"; });
    var g = DEMO_GEO[reg], meals = {}; meals[r[7]] = { on: true, price: DEMO_MEAL_PRICE[r[7]] || 0 };
    DEMO_PHOTOS[r[0]] = imgs;
    return {
      id: r[0], name: r[1], village: r[2], region: reg, hue: [(i * 37) % 360, 26], demo: true, cover: imgs[0],
      rating: Math.round((4.3 + (i % 7) * 0.1) * 10) / 10, reviews: 8 + i * 3, maxGuests: r[5], rooms: r[6], baths: Math.max(1, r[6] - 1), basePrice: r[4], weekendPct: 15, minNights: 2, minWeekend: 2,
      inclGuests: Math.min(r[5], 2 + (r[5] > 3 ? 2 : 0)), extraGuestFee: 3500, cleaning: 8000, ifa: 450, dogFee: 0, depositPct: 30,
      amen: DEMO_AMEN[i % DEMO_AMEN.length].slice(), extras: ["tuzifa", "kesoi"],
      short: "Demó-szállás a kiemelés forgásának bemutatására (kitalált adat, a képek más demó-szállásokéi).", host: "Demó szállásadó",
      address: r[2] + " (kitalált demó-cím)", geo: [g[0] + (i % 5) * 0.03 - 0.06, g[1] + (i % 3) * 0.05 - 0.05],
      meals: meals, area: [["erdei"], ["kilatas"], ["vizparti"], ["csaladbarat"]][i % 4], langs: ["hu", "en"], paym: ["keszpenz", "kartya"],
      cancel: { free: true, days: 14, fee: "eloleg", feePct: 50 }, pay: { depositDays: 0, second: { mode: "nincs", pct: 0, days: 2 } }
    };
  });
  FEATURED_DEMO = DEMO_DEFS.map(function (d, i) { return [d.id, DEMO_ROWS[i][8]]; });

  /* ---------- v22: előfizetési szintek, akciók (ár-előzményből ellenőrizve), fizetések és utalásfigyelés ----------
     A szabályokat a RENDSZER kényszeríti ki, nem felirat: az akció-címke, a kedvezmény a foglalásban, a „legnagyobb kedvezmény”
     rendezés és a hírlevél-lista mind a verifyPromos() eredményéből dolgozik. ÁR (előfizetési díj) sehol nincs: „ár hamarosan”. */
  var TIER_NAMES = { alap: "Alap", premium: "Prémium", pro: "Pro" };
  /* az összehasonlító tábla: [kulcs, felirat, alap, prémium foglalóval, prémium foglaló nélkül, Pro foglalóval, Pro foglaló nélkül]
     1 = benne van; 0 = nincs benne; "x" = foglaló nélkül NEM jár (kifejezetten jelölve); szöveg = így jár */
  var PLAN_COLS = [["alap", "Alap", true], ["premium", "Prémium, foglalóval", true], ["premium-nf", "Prémium, foglaló nélkül", false], ["pro", "Pro, foglalóval", true], ["pro-nf", "Pro, foglaló nélkül", false]];
  var PLAN_ROWS = [
    ["kereso", "Megjelenés a keresőben", 1, 1, 1, 1, 1],
    ["naptar", "Foglalási naptár (az Alapban egy szálláshoz)", 1, 1, "x", 1, "x"],
    ["kezi", "Kézi foglaláskezelés", 1, 1, "x", 1, "x"],
    ["kerdes", "„Kérdés a szállásnak” űrlap", 1, 1, 1, 1, 1],
    ["kerdes-plus", "Bővebb kérdés-űrlap automatikus válasszal", 0, 0, 1, 0, 1],
    ["eloleg", "Előleg-bekérés a saját fiókodba (a vendég közvetlenül neked fizet)", 1, 1, "x", 1, "x"],
    ["kezi-fizetes", "A fizetés kézi bejelölése", 1, 1, "x", 1, "x"],
    ["uzenet", "Automatikus vendégüzenetek", 0, 1, "x", 1, "x"],
    ["akcio", "Akciós ár és last minute címke", 0, 1, "x", 1, "x"],
    ["ical", "Naptár-szinkron (iCal) a Booking és a Szallas.hu felé", 0, 1, 0, 1, 0],
    ["ical-be", "Szabad napok átvétele a saját naptáradból (iCal)", 0, 0, 1, 0, 1],
    ["stat", "Alap statisztika", 0, 1, 0, 1, 0],
    ["stat-hird", "Statisztika: megtekintés, kattintás a foglalás gombra, érdeklődések", 0, 0, 1, 0, 1],
    ["sablon", "Adatlap-sablonok és videós fejléc", 0, 1, 1, 1, 1],
    ["kartya", "Bankkártyás fizetés a foglalóban, a saját Barion vagy SimplePay fiókoddal", 0, 1, "x", 1, "x"],
    ["utalas", "Utalásfigyelés: beérkezett utalás automatikus párosítása, emlékeztető a határidő előtt, lejárt határidőnél a foglalás felszabadítása", 0, 1, "x", 1, "x"],
    ["ertekeles", "Ellenőrzött vendégértékelés", 1, 1, "x", 1, "x"],
    ["kiemeles", "Kiemelés a keresőben és a hírlevélben", 0, 0, 1, 1, 1],
    ["tobb", "Több szállás vagy egység egy fiókban és egy naptárban", 0, 0, 0, 1, 0],
    ["kimutatas", "Heti és havi kimutatás (a fizetések havi kimutatása is)", 0, 0, 0, 1, 0],
    ["beagyazas", "Beágyazható foglaló a saját weboldaladra", 0, 0, 0, 1, 0],
    ["api", "API / MCP hozzáférés", 0, 0, 0, 1, 0],
    ["sms", "SMS", "darabáron, kreditből", "darabáron, kreditből", "darabáron, kreditből", "darabáron, kreditből", "darabáron, kreditből"],
    ["ar", "Díj", "ingyenes", "ár hamarosan", "ár hamarosan", "ár hamarosan", "ár hamarosan"]
  ];
  function planCol(tier, own) { return tier === "alap" ? "alap" : tier + (own === false ? "-nf" : ""); }
  /* a szállás tud-e egy funkciót a szintje és a módja szerint (a tábla ugyanaz, amit a szállásadó lát) */
  function planHas(p, key) {
    var ci = -1, col = planCol(p.tier || (p.cfg && p.cfg.plan.tier) || "alap", p.sajatFoglalo);
    PLAN_COLS.forEach(function (c, i) { if (c[0] === col) ci = i; });
    for (var i = 0; i < PLAN_ROWS.length; i++) if (PLAN_ROWS[i][0] === key) return PLAN_ROWS[i][2 + ci] === 1;
    return false;
  }

  /* dátum a demó-adatban: szám = ennyi nap a mai naptól; "M+2-01" = a mai hónapnál 2-vel későbbi hónap 1-je */
  function dspec(x) {
    if (typeof x === "number") return addDays(TODAY, x);
    var m = /^M\+(\d+)-(\d{2})$/.exec(String(x)); if (m) return monthAdd(TODAY.slice(0, 7), +m[1]) + "-" + m[2];
    return isDate(x) ? x : TODAY;
  }
  /* ár-előzmény: a szállás (legolcsóbb egységének) hétköznapi éjszakai ára naponként, [kezdő nap, záró nap, ár] szakaszokban,
     a mai naptól visszafelé. Ahol nincs megadva, az alapadat ára állt végig. A 30 napos legalacsonyabb árat ebből a RENDSZER számolja. */
  var PRICE_HIST = {
    "bazaltkert": [[-45, -31, 31000], [-30, -11, 40000], [-10, -1, 46000]],   /* a szállásadó 10 napja emelt: az akció a régi árhoz mér */
    "tokaji-kuria": [[-30, -1, 54000]],
    "bukki-kucko": [[-30, -16, 19000], [-15, -1, 20000]]
  };
  function defBase(id) { var d = getDef(id) || getProp(id); if (!d) return 0; var c = defaultCfg(d); return minOf(c.units, function (u) { return u.basePrice; }); }
  function priceHistory(id) {
    var segs = PRICE_HIST[id] || [[-30, -1, defBase(id)]], out = [];
    segs.forEach(function (sg) { for (var k = sg[0]; k <= sg[1]; k++) out.push({ d: addDays(TODAY, k), price: sg[2] }); });
    return out;
  }
  /* a 30 napos legalacsonyabb ár: az elmúlt 30 nap (ma-30 .. tegnap) és a mai ár közül a legkisebb; a régebbi nem számít */
  function low30(p, hist) {
    hist = hist || priceHistory(p.id);
    var lo = TODAY > "" ? p.basePrice : 0, from = addDays(TODAY, -30);
    hist.forEach(function (h) { if (h.d >= from && h.d < TODAY && h.price > 0 && h.price < lo) lo = h.price; });
    return lo;
  }
  /* bemutató ajánlatok (statikus demó-adat). kind: akcio | lastminute; pct: a szállásadó által kért kedvezmény a mai árból */
  var PROMO_DEMO = [
    { id: "d-tokaji-1", propId: "tokaji-kuria", kind: "akcio", from: 15, to: 22, pct: 20, status: "aktiv" },
    { id: "d-matrai-lm", propId: "matrai-menedek", kind: "lastminute", from: 2, to: 4, pct: 25, status: "aktiv", keepFree: true },
    { id: "d-matrai-tavol", propId: "matrai-menedek", kind: "lastminute", from: 12, to: 14, pct: 25, status: "aktiv" },
    { id: "d-matrai-mult", propId: "matrai-menedek", kind: "lastminute", from: -1, to: 1, pct: 25, status: "aktiv" },
    { id: "d-bazalt-emelt", propId: "bazaltkert", kind: "akcio", from: 20, to: 25, pct: 15, status: "aktiv" },
    { id: "d-pajta-kicsi", propId: "patakparti-pajta", kind: "akcio", from: 30, to: 34, pct: 8, status: "aktiv" },
    { id: "d-somfa-alap", propId: "somfa-lak", kind: "akcio", from: 25, to: 28, pct: 20, status: "aktiv" },
    { id: "d-kucko-a", propId: "bukki-kucko", kind: "akcio", from: "M+2-01", to: "M+2-11", pct: 15, status: "aktiv" },
    { id: "d-kucko-b", propId: "bukki-kucko", kind: "akcio", from: "M+2-12", to: "M+2-19", pct: 20, status: "aktiv" },
    { id: "d-kucko-lemondva", propId: "bukki-kucko", kind: "akcio", from: "M+3-05", to: "M+3-09", pct: 30, status: "lemondva" },
    { id: "d-tokaji-lejart", propId: "tokaji-kuria", kind: "akcio", from: -10, to: -3, pct: 20, status: "aktiv" },
    { id: "d-preshaz", propId: "preshaz-a-hegyen", kind: "akcio", from: 10, to: 14, pct: 20, status: "aktiv" }
  ];
  var PROMO_KEY = KEY2 + ":akciok";
  var PROMO_MIN_PCT = 10, PROMO_MONTH_MAX = 14, LM_DAYS = 7;
  var PROMO_CODES = {
    lemondva: "Lemondva: azonnal lekerült.", lejart: "Lejárt: az ajánlat időszaka véget ért.",
    kulso: "Foglaló nélküli (hirdetési) szállás: akciós és last minute címke nem jár hozzá.",
    alap: "Az Alap csomagban akció nem jár (a prémium és a Pro csomag része).",
    szazalek: "Nem legalább 10%-kal olcsóbb a 30 napos legalacsonyabb árnál, ezért nem akciós.",
    honap: "Ebben a hónapban a szállás már 14 napig akciós: ez az ajánlat túllépné a havi keretet.",
    "lm-tavol": "Last minute csak a következő 7 napon belüli időpontra adható.",
    "lm-mult": "Az időpont már elkezdődött vagy elmúlt: a last minute csak a dátum előtti napokban látszik.",
    "lm-foglalt": "Az időpont már nem szabad, ezért nem last minute.",
    datum: "A dátum hibás: a vége legyen később, mint az eleje."
  };
  function storedPromos() { var a = readJSON(PROMO_KEY, []); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === "object" && typeof x.id === "string"; }) : []; }
  /* a szállás ajánlatai: a demó-adat + a szállásadó által felvett; a tárban álló {id, status:"lemondva"} a demó-ajánlatot is lemondja */
  function promoList(propId) {
    var st = storedPromos(), over = {};
    st.forEach(function (x) { if (x.status === "lemondva") over[x.id] = 1; });
    var demo = PROMO_DEMO.filter(function (x) { return x.propId === propId; }).map(function (x) { return { id: x.id, propId: x.propId, kind: x.kind, from: dspec(x.from), to: dspec(x.to), pct: x.pct, status: over[x.id] ? "lemondva" : x.status, demo: true }; });
    var own = st.filter(function (x) { return x.propId === propId && x.kind && isDate(x.from) && isDate(x.to); }).map(function (x) { return { id: x.id, propId: x.propId, kind: x.kind === "lastminute" ? "lastminute" : "akcio", from: x.from, to: x.to, pct: Number(x.pct) || 0, status: over[x.id] ? "lemondva" : (x.status === "lemondva" ? "lemondva" : "aktiv"), createdAt: x.createdAt || "" }; });
    return demo.concat(own);
  }
  function monthNights(from, to) { var m = {}; for (var d = from; d < to; d = addDays(d, 1)) { var k = d.slice(0, 7); m[k] = (m[k] || 0) + 1; } return m; }
  /* EGY ajánlat ellenőrzése; used: a szállás havi akciós napjai az eddig elfogadott ajánlatokból (ezt a függvény bővíti, ha elfogad) */
  function checkPromo(p, x, used, today) {
    today = today || TODAY;
    var lo = low30(p), price = Math.floor(p.basePrice * (1 - (Number(x.pct) || 0) / 100) / 100) * 100, eff = lo > 0 ? Math.floor((lo - price) / lo * 1000) / 10 : 0;
    var r = { promo: x, ok: false, code: "", low30: lo, price: price, pct: eff, kind: x.kind };
    function no(c) { r.code = c; r.msg = PROMO_CODES[c]; return r; }
    if (!isDate(x.from) || !isDate(x.to) || x.to <= x.from) return no("datum");
    if (x.status === "lemondva") return no("lemondva");
    if (x.to <= today) return no("lejart");
    if (!p.sajatFoglalo) return no("kulso");
    if ((p.tier || "alap") === "alap") return no("alap");
    if (eff < PROMO_MIN_PCT) return no("szazalek");
    if (x.kind === "lastminute") {
      if (x.from <= today) return no("lm-mult");
      if (diffDays(today, x.from) > LM_DAYS) return no("lm-tavol");
      if (!rangeFree(p, x.from, x.to)) return no("lm-foglalt");
    }
    var mn = monthNights(x.from, x.to), over = Object.keys(mn).some(function (k) { return (used[k] || 0) + mn[k] > PROMO_MONTH_MAX; });
    if (over) return no("honap");
    Object.keys(mn).forEach(function (k) { used[k] = (used[k] || 0) + mn[k]; });
    r.ok = true; r.msg = "Ellenőrizve: a 30 napos legalacsonyabb ár " + ft(lo) + ", az akciós ár " + ft(price) + " (-" + String(eff).replace(".", ",") + "%).";
    return r;
  }
  /* a szállás összes ajánlata, ellenőrizve (a havi keret a felvétel sorrendjében telik) */
  function verifyPromos(p, extra) {
    var used = {}, list = promoList(p.id).concat(extra ? [extra] : []);
    return list.map(function (x) { return checkPromo(p, x, used); });
  }
  var PROMO_C = { key: "", map: {} };
  function verifiedPromos(p) {
    var k = TODAY + "|" + String(readRaw(PROMO_KEY)) + "|" + String(UB.raw);
    if (PROMO_C.key !== k) PROMO_C = { key: k, map: {} };
    var ck = p.id + "|" + p.tier + "|" + p.sajatFoglalo + "|" + p.basePrice;
    if (!PROMO_C.map[ck]) PROMO_C.map[ck] = verifyPromos(p).filter(function (r) { return r.ok; });
    return PROMO_C.map[ck];
  }
  /* a kártyán / adatlapon mutatott ajánlat: a legnagyobb ellenőrzött kedvezmény (last minute és akció közül) */
  function bestPromo(p) { var v = verifiedPromos(p).slice().sort(function (a, b) { return b.pct - a.pct || (a.promo.from < b.promo.from ? -1 : 1); }); return v[0] || null; }
  function promoDiscount(p, u, from, to) {
    var out = { sum: 0, v: null, label: "" }; if (!p.sajatFoglalo) return out;
    var vs = verifiedPromos(p); if (!vs.length) return out;
    var n = 0;
    for (var d = from; d < to; d = addDays(d, 1)) {
      for (var i = 0; i < vs.length; i++) { var x = vs[i].promo; if (x.from <= d && d < x.to) { out.sum += round100(unitNightPrice(p, u, d) * x.pct / 100); n++; out.v = vs[i]; break; } }
    }
    if (out.v) out.label = (out.v.kind === "lastminute" ? "Last minute" : "Akció") + " (-" + out.v.promo.pct + "%): " + n + " éj";
    return out;
  }
  /* a szállásadói felület ellenőrzése: a hibás beállítás magyar hibaüzenettel megáll (nem ment) */
  function validatePromoInput(p, inp) {
    var E = [], x = { id: "uj", propId: p.id, kind: inp.kind === "lastminute" ? "lastminute" : "akcio", from: inp.from, to: inp.to, pct: Number(inp.pct), status: "aktiv" };
    if (!p.sajatFoglalo) E.push(["kulso", "Foglaló nélküli (hirdetési) szálláshoz nem adható akció vagy last minute: a címke csak a mi foglalónkkal foglalható szállásnak jár."]);
    if ((p.tier || "alap") === "alap") E.push(["alap", "Az akció és a last minute a prémium és a Pro csomag része; az Alap csomagban nem állítható be."]);
    if (!isDate(x.from) || !isDate(x.to) || x.to <= x.from) E.push(["datum", "Add meg az időszakot: az utolsó éjszaka utáni nap legyen később, mint az első nap."]);
    if (!isFinite(x.pct) || x.pct < PROMO_MIN_PCT || x.pct > 90) E.push(["pct", "A kedvezmény legalább 10% legyen (és legfeljebb 90%). 10% alatt nem jár akció-címke."]);
    if (!E.length) {
      if (x.from < TODAY) E.push(["datum", "Múltbeli napra nem adható akció."]);
      var lo = low30(p), price = Math.floor(p.basePrice * (1 - x.pct / 100) / 100) * 100;
      if (lo > 0 && (lo - price) / lo * 100 < PROMO_MIN_PCT) E.push(["szazalek", "Az akciós ár (" + ft(price) + ") nem legalább 10%-kal olcsóbb a szállás elmúlt 30 napjának legalacsonyabb áránál (" + ft(lo) + "). Az áthúzott árat a rendszer számolja az ár-előzményből, nem a mai árból."]);
      if (x.kind === "lastminute" && x.from > TODAY && diffDays(TODAY, x.from) > LM_DAYS) E.push(["lm-tavol", "Last minute csak a következő 7 napon belül kezdődő időpontra adható."]);
      if (x.kind === "lastminute" && x.from <= TODAY) E.push(["lm-mult", "Last minute csak a mai nap utáni, még el nem kezdődött időpontra adható."]);
      if (x.kind === "lastminute" && x.from > TODAY && !rangeFree(p, x.from, x.to)) E.push(["lm-foglalt", "Last minute csak valóban szabad időpontra adható: ebben az időszakban van foglalt éjszaka."]);
      var used = {};
      verifyPromos(p).filter(function (r) { return r.ok; }).forEach(function (r) { var m = monthNights(r.promo.from, r.promo.to); Object.keys(m).forEach(function (k) { used[k] = (used[k] || 0) + m[k]; }); });
      var mn = monthNights(x.from, x.to);
      Object.keys(mn).forEach(function (k) { if ((used[k] || 0) + mn[k] > PROMO_MONTH_MAX) E.push(["honap", "Egy szállás havonta legfeljebb 14 napig lehet akciós. " + monthLabel(k) + ": már " + (used[k] || 0) + " nap akciós, ezzel " + ((used[k] || 0) + mn[k]) + " lenne."]); });
    }
    return { ok: !E.length, errors: E, promo: x };
  }
  function savePromo(p, inp) {
    var v = validatePromoInput(p, inp); if (!v.ok) return v;
    var a = storedPromos(), x = v.promo; x.id = "u-" + p.id + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36); x.createdAt = new Date().toISOString();
    a.push(x); v.saved = writeJSON(PROMO_KEY, a); if (!v.saved) { v.ok = false; v.errors = [["tar", "Nem sikerült menteni: ebben a böngészőben nem érhető el a tár."]]; }
    return v;
  }
  /* lemondás: azonnal lekerül (a kártyáról, a kedvezmény-rendezésből, a foglalásból és a hírlevél-listából) */
  function cancelPromo(id) {
    var a = storedPromos(), hit = false;
    a.forEach(function (x) { if (x.id === id) { x.status = "lemondva"; hit = true; } });
    if (!hit) a.push({ id: id, status: "lemondva" });
    return writeJSON(PROMO_KEY, a);
  }
  /* hírlevél-előnézet: mi válogatjuk, csak az ellenőrzött akciókból és last minute ajánlatokból */
  function newsletterList() {
    var out = [];
    PROPS.forEach(function (p) { verifiedPromos(p).forEach(function (r) { out.push({ propId: p.id, name: p.name, village: p.village, kind: r.kind, from: r.promo.from, to: r.promo.to, price: r.price, low30: r.low30, pct: r.pct }); }); });
    return out.sort(function (a, b) { return (a.kind === b.kind ? 0 : a.kind === "lastminute" ? -1 : 1) || b.pct - a.pct; });
  }
  /* ---------- v24: KUPONKÓD. A kedvezményt a szállásadó adja, a vendég a foglalásnál váltja be. ----------
     Szállásonként tároljuk. A kód kis-nagybetű-független, a szóközt levágjuk (normCode), betű/szám/kötőjel, 3-20 karakter.
     Típus: pct (1-50%) vagy fix (Ft). Érvényesség: a BEVÁLTÁS napja (a foglalás napja, TODAY) essen a from..to közé, mindkét
     végét beleértve. maxUses: összesen hányszor váltható be (0 = korlátlan). usedCount: a tárolt kiinduló érték + a sikeres
     foglalásoknál számolt beváltások (COUPON_USE_KEY). minNights: legalább ennyi éjszakás foglalásra jár.
     ⭐ A DEMÓ SZABÁLYA, ha egy szálláson akció is fut és kupon is: a kupon az AKCIÓS árból számol. A kuponkedvezmény alapja
     a végösszeg az akció, a last minute és a hosszabb ottlét kedvezmény levonása UTÁN, az idegenforgalmi adó nélkül (az adó nem a
     szállásadó bevétele, abból kedvezmény nem adható). A fix összeg ezt az alapot nem lépheti át: ott a foglaláskor levágjuk.
     A kupon a PROMO_* akció-logikától független: nem ad akció-címkét, nem számít a havi 14 napos keretbe, nem kerül a hírlevélbe,
     és nem változtatja az egy éjre jutó (keresőben mutatott) árat. */
  var COUPON_DEMO = [
    { id: "k-kucko-nyar", propId: "bukki-kucko", code: "NYAR10", type: "pct", value: 10, from: -30, to: 90, maxUses: 50, usedCount: 12, minNights: 2, status: "aktiv" },
    { id: "k-kucko-hetvege", propId: "bukki-kucko", code: "HETVEGE5000", type: "fix", value: 5000, from: -7, to: 60, maxUses: 20, usedCount: 4, minNights: 1, status: "aktiv" },
    { id: "k-tokaj-borut", propId: "tokaji-kuria", code: "BORUT15", type: "pct", value: 15, from: -14, to: 120, maxUses: 30, usedCount: 2, minNights: 2, status: "aktiv" }
  ];
  var COUPON_KEY = KEY2 + ":kuponok", COUPON_USE_KEY = KEY2 + ":kupon-bevaltasok";
  var COUPON_MAX_PCT = 50, COUPON_MAX_FIX = 1000000, COUPON_CODE_RE = /^[A-Z0-9-]{3,20}$/;
  var COUPON_TYPES = { pct: "Százalék", fix: "Fix összeg" };
  function normCode(v) { return String(v == null ? "" : v).replace(/\s+/g, "").toUpperCase(); }
  function storedCoupons() { var a = readJSON(COUPON_KEY, []); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === "object" && typeof x.id === "string"; }) : []; }
  function couponUses() { var o = readJSON(COUPON_USE_KEY, {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function couponList(propId) {
    var st = storedCoupons(), uses = couponUses(), over = {};
    st.forEach(function (x) { if (x.status === "lemondva") over[x.id] = 1; });
    function fin(x) { x.usedCount = (x.usedCount | 0) + Math.max(0, uses[x.id] | 0); x.state = couponState(x); return x; }
    var demo = COUPON_DEMO.filter(function (x) { return x.propId === propId; }).map(function (x) {
      return fin({ id: x.id, propId: x.propId, code: x.code, type: x.type, value: x.value, from: dspec(x.from), to: dspec(x.to), maxUses: x.maxUses, usedCount: x.usedCount, minNights: x.minNights, status: over[x.id] ? "lemondva" : x.status, demo: true }); });
    var own = st.filter(function (x) { return x.propId === propId && typeof x.code === "string" && isDate(x.from) && isDate(x.to); }).map(function (x) {
      return fin({ id: x.id, propId: x.propId, code: normCode(x.code), type: x.type === "fix" ? "fix" : "pct", value: +x.value || 0, from: x.from, to: x.to, maxUses: Math.max(0, x.maxUses | 0), usedCount: x.usedCount | 0, minNights: Math.max(1, x.minNights | 0), status: x.status === "lemondva" ? "lemondva" : "aktiv", createdAt: x.createdAt }); });
    return demo.concat(own);
  }
  /* állapot a mai nap szerint: lemondva > lejárt > még nem érvényes > elfogyott > aktív */
  function couponState(c) {
    if (c.status === "lemondva") return "lemondva";
    if (TODAY > c.to) return "lejart";
    if (TODAY < c.from) return "kesobb";
    if (c.maxUses > 0 && c.usedCount >= c.maxUses) return "elfogyott";
    return "aktiv";
  }
  var COUPON_STATE = { aktiv: "Érvényes", lejart: "Lejárt", kesobb: "Még nem érvényes", elfogyott: "Elfogyott", lemondva: "Kikapcsolva" };
  function couponValueTxt(c) { return c.type === "pct" ? "-" + c.value + "%" : "-" + ft(c.value); }
  /* a vendég beváltása: { ok, err, msg, coupon }. nights: a kiválasztott éjszakák száma (0 = még nincs dátum, akkor az éjszaka-feltételt a quote ellenőrzi) */
  function checkCoupon(p, code, nights) {
    var k = normCode(code), r = { ok: false, err: "", msg: "", code: k, coupon: null };
    function no(e, m) { r.err = e; r.msg = m; return r; }
    if (!k) return no("ures", "Írd be a kuponkódot.");
    if (!p || !p.sajatFoglalo) return no("ismeretlen", "Ennél a szállásnál nem lehet kuponkódot beváltani.");
    var hit = couponList(p.id).filter(function (c) { return c.code === k; });
    if (!hit.length) return no("ismeretlen", "Ismeretlen kuponkód. Ellenőrizd, hogy pontosan így kaptad-e a szállásadótól.");
    var live = hit.filter(function (c) { return c.state === "aktiv"; }), c = live[0] || hit[hit.length - 1];
    r.coupon = c;
    if (c.state === "lemondva") return no("lemondva", "Ezt a kuponkódot a szállásadó kikapcsolta, már nem váltható be.");
    if (c.state === "lejart") return no("lejart", "Ez a kuponkód lejárt (utolsó nap: " + hd(c.to) + ").");
    if (c.state === "kesobb") return no("kesobb", "Ez a kuponkód még nem érvényes (első nap: " + hd(c.from) + ").");
    if (c.state === "elfogyott") return no("elfogyott", c.maxUses === 1 ? "Ez a kuponkód elfogyott: az egyetlen beváltása már megtörtént." : "Ez a kuponkód elfogyott: mind a " + c.maxUses + " beváltás felhasználva.");
    if (nights > 0 && nights < c.minNights) return no("ejszaka", "Ez a kuponkód legalább " + c.minNights + " éjszakás foglalásra érvényes, most " + nights + " éjszakát választottál.");
    r.ok = true; r.msg = "Beváltva: " + k + " (" + couponValueTxt(c) + ")."; return r;
  }
  /* a kedvezmény összege: alap = végösszeg az akció után, adó nélkül; pct: kerekítve 100 Ft-ra; fix: legfeljebb az alap */
  function couponAmount(c, base) {
    base = Math.max(0, base || 0);
    var a = c.type === "pct" ? round100(base * c.value / 100) : c.value;
    return Math.max(0, Math.min(base, a));
  }
  /* szállásadói létrehozás: { ok, errors: [[kód, üzenet]], coupon } */
  function validateCouponInput(p, inp) {
    var E = [], x = { propId: p.id, code: normCode(inp.code), type: inp.type === "fix" ? "fix" : "pct", value: +inp.value, from: inp.from, to: inp.to,
      maxUses: inp.maxUses === "" || inp.maxUses == null ? 0 : +inp.maxUses, minNights: inp.minNights === "" || inp.minNights == null ? 1 : +inp.minNights, status: "aktiv", usedCount: 0 };
    if (!p.sajatFoglalo) E.push(["foglalo", "Foglaló nélküli (hirdetési) módban kuponkód nem adható: a foglalás a saját oldaladon történik."]);
    if (!x.code) E.push(["kod", "Add meg a kódot (például NYAR10)."]);
    else if (!COUPON_CODE_RE.test(x.code)) E.push(["kod", "A kód 3-20 karakter legyen, csak betű (ékezet nélkül), szám és kötőjel."]);
    else if (couponList(p.id).some(function (c) { return c.code === x.code && c.status !== "lemondva"; })) E.push(["kod", "Ez a kód már létezik ennél a szállásnál. Válassz másikat, vagy előbb kapcsold ki a régit."]);
    if (!isFinite(x.value) || x.value <= 0) E.push(["ertek", "A kedvezmény értéke legyen nagyobb nullánál."]);
    else if (x.type === "pct" && (x.value > COUPON_MAX_PCT || x.value !== Math.round(x.value))) E.push(["ertek", "Százalékos kedvezmény egész szám legyen, legfeljebb " + COUPON_MAX_PCT + "%."]);
    else if (x.type === "fix" && (x.value > COUPON_MAX_FIX || x.value !== Math.round(x.value))) E.push(["ertek", "A fix kedvezmény egész forint legyen, legfeljebb " + ft(COUPON_MAX_FIX) + ". Ha a foglalás ennél kevesebb, a foglaláskor a végösszegig levágjuk."]);
    if (!isDate(x.from) || !isDate(x.to)) E.push(["datum", "Add meg az érvényesség első és utolsó napját."]);
    else if (x.to < x.from) E.push(["datum", "Az utolsó nap nem lehet korábbi az első napnál."]);
    else if (x.to < TODAY) E.push(["datum", "Az utolsó nap már elmúlt: így a kód rögtön lejárt lenne."]);
    if (!isFinite(x.maxUses) || x.maxUses < 0 || x.maxUses !== Math.round(x.maxUses) || x.maxUses > 100000) E.push(["db", "A beváltások száma 0 (korlátlan) vagy pozitív egész szám legyen."]);
    if (!isFinite(x.minNights) || x.minNights < 1 || x.minNights > 60 || x.minNights !== Math.round(x.minNights)) E.push(["ej", "A legkevesebb éjszaka 1 és 60 közötti egész szám legyen."]);
    return { ok: !E.length, errors: E, coupon: x };
  }
  function saveCoupon(p, inp) {
    var v = validateCouponInput(p, inp); if (!v.ok) return v;
    var a = storedCoupons(), x = v.coupon; x.id = "ku-" + p.id + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36); x.createdAt = new Date().toISOString();
    a.push(x); v.saved = writeJSON(COUPON_KEY, a); if (!v.saved) { v.ok = false; v.errors = [["tar", "Nem sikerült menteni: ebben a böngészőben nem érhető el a tár."]]; }
    return v;
  }
  /* kikapcsolás: azonnal, a már megkötött foglalások kedvezménye megmarad */
  function cancelCoupon(id) {
    var a = storedCoupons(), hit = false;
    a.forEach(function (x) { if (x.id === id) { x.status = "lemondva"; hit = true; } });
    if (!hit) a.push({ id: id, status: "lemondva" });
    return writeJSON(COUPON_KEY, a);
  }
  /* sikeres foglaláskor: a beváltás számlálója eggyel nő */
  function useCoupon(id) { var o = couponUses(); o[id] = (o[id] | 0) + 1; return writeJSON(COUPON_USE_KEY, o); }
  /* rendezés a keresőben; azonos feltételek mellett a saját foglalós szállás előrébb kerül. x: {p, ok, perNight} */
  function promoPct(p) { var b = bestPromo(p); return b ? b.pct : -1; }
  function resultCmp(sort) {
    function rt(p) { return p.ratingOk ? p.rating : -1; }
    function own(a, b) { return (b.p.sajatFoglalo ? 1 : 0) - (a.p.sajatFoglalo ? 1 : 0); }
    return function (a, b) {
      var r;
      if (sort === "ar-nov") r = a.perNight - b.perNight;
      else if (sort === "ar-csokk") r = b.perNight - a.perNight;
      else if (sort === "ertekeles") r = rt(b.p) - rt(a.p);
      else if (sort === "kedvezmeny") r = promoPct(b.p) - promoPct(a.p) || (b.ok - a.ok);
      else r = (b.ok - a.ok) || (rt(b.p) - rt(a.p));
      return r || own(a, b);
    };
  }

  /* ---------- v22: fizetések és utalásfigyelés (bemutató adat; valódi banki bekötés NINCS) ----------
     Párosítás: az összeg pontosan egyezik ÉS a közleményben benne van a foglalási kód (szóköz, kötőjel, kis/nagybetű nem számít).
     Alap: csak a kézi bejelölés; prémium/Pro: automatikus párosítás, emlékeztető a határidő előtt, lejártkor felszabadítás. */
  var PAY_DEMO = [
    { no: "SZH-1041", guest: "Kiss Petra", amount: 30000, due: 3, from: 20, to: 22 },
    { no: "SZH-1042", guest: "Nagy Dávid", amount: 24000, due: -2, from: 9, to: 11 },
    { no: "SZH-1043", guest: "Tóth Eszter", amount: 52000, due: 5, from: 30, to: 33 },
    { no: "SZH-1044", guest: "Szabó Gergő", amount: 18000, due: 1, from: 12, to: 14 },
    { no: "SZH-1045", guest: "Fekete Lilla", amount: 36000, due: -1, from: 6, to: 8 },
    { no: "SZH-1046", guest: "Varga Bence", amount: 27000, due: 10, from: 40, to: 42 }
  ];
  var BANK_DEMO = [
    { id: "T1", day: -1, amount: 30000, ref: "SZH-1041 eloleg", payer: "Kiss Petra" },
    { id: "T2", day: -1, amount: 50000, ref: "SZH1043", payer: "Tóth Eszter" },
    { id: "T3", day: 0, amount: 18000, ref: "foglalás előleg", payer: "Szabó G." },
    { id: "T4", day: 0, amount: 27000, ref: "sz h 1046", payer: "Varga Bence" }
  ];
  var PAY_MANUAL_DEMO = ["SZH-1045"];
  var PAYMARK_KEY = KEY2 + ":fizetes-kezi", PAY_REMIND_DAYS = 2;
  function normRef(s) { return String(s || "").toUpperCase().replace(/[\s\-_.\/]/g, ""); }
  function payMarks(propId) { var m = readJSON(PAYMARK_KEY, null); if (!m || typeof m !== "object" || !m[propId]) return PAY_MANUAL_DEMO.slice(); return Array.isArray(m[propId]) ? m[propId].filter(function (x) { return typeof x === "string"; }) : []; }
  function setPayMark(propId, no, on) {
    PAYV++;
    var m = readJSON(PAYMARK_KEY, {}); if (!m || typeof m !== "object" || Array.isArray(m)) m = {};
    var a = payMarks(propId).filter(function (x) { return x !== no; }); if (on) a.push(no); m[propId] = a; return writeJSON(PAYMARK_KEY, m);
  }
  function matchTx(b, txs) { var code = normRef(b.no); for (var i = 0; i < txs.length; i++) { var t = txs[i]; if (t.amount === b.amount && normRef(t.ref).indexOf(code) >= 0) return t; } return null; }
  var PAY_ST = { var: "várja", parositva: "beérkezett, automatikusan párosítva", lejart: "lejárt, felszabadítva", kezi: "kézzel bejelölve" };
  function paymentRows(propId, tier, bookings, txs, marks) {
    bookings = bookings || PAY_DEMO.map(function (b) { return { no: b.no, guest: b.guest, amount: b.amount, due: addDays(TODAY, b.due), from: addDays(TODAY, b.from), to: addDays(TODAY, b.to) }; })
      /* v23: a vendég ebben a böngészőben tett, fizetésre váró tesztfoglalásai (előleg + határidő a foglaláskor mentve) */
      .concat(userBookings().filter(function (b) { return b.propId === propId && b.test && b.status === "fizetesre-var" && isDate(b.payBy) && typeof b.due === "number"; })
        .map(function (b) { return { no: b.no, guest: "Tesztfoglalás (ebben a böngészőben)", amount: b.due, due: b.payBy, from: b.from, to: b.to, test: true }; }));
    txs = txs || BANK_DEMO.map(function (t) { return { id: t.id, date: addDays(TODAY, t.day), amount: t.amount, ref: t.ref, payer: t.payer }; });
    marks = marks || payMarks(propId);
    var auto = tier === "premium" || tier === "pro", used = {};
    var rows = bookings.map(function (b) {
      var r = { no: b.no, guest: b.guest, amount: b.amount, due: b.due, from: b.from, to: b.to, st: "var", note: "", tx: null };
      if (marks.indexOf(b.no) >= 0) { r.st = "kezi"; return r; }
      if (auto) {
        var t = matchTx(b, txs.filter(function (x) { return !used[x.id]; }));
        if (t) { used[t.id] = 1; r.st = "parositva"; r.tx = t; return r; }
        if (b.due < TODAY) { r.st = "lejart"; r.note = "A határidő lejárt, beérkezett utalás nincs: a foglalást felszabadítottuk, a napok újra foglalhatók."; return r; }
        var left = diffDays(TODAY, b.due);
        if (left <= PAY_REMIND_DAYS) r.note = "Emlékeztető a vendégnek: " + (left === 0 ? "ma" : left + " nappal a határidő előtt") + " (demó: nem megy ki).";
        return r;
      }
      if (b.due < TODAY) r.note = "A határidő lejárt. Az Alap csomagban nincs automatikus párosítás és felszabadítás: ha megjött a pénz, jelöld be kézzel.";
      return r;
    });
    var unmatched = txs.filter(function (t) { return !used[t.id]; }).map(function (t) {
      var why, byCode = bookings.filter(function (b) { return normRef(t.ref).indexOf(normRef(b.no)) >= 0; })[0];
      if (!auto) why = "Az automatikus párosítás a prémium és a Pro csomag része.";
      else if (byCode) why = "A közleményben a " + byCode.no + " kód áll, de az összeg eltér (" + ft(t.amount) + " a várt " + ft(byCode.amount) + " helyett): kézi ellenőrzés kell.";
      else why = "A közleményben nincs foglalási kód: kézi ellenőrzés kell.";
      return { id: t.id, date: t.date, amount: t.amount, ref: t.ref, payer: t.payer, why: why };
    });
    return { rows: rows, unmatched: unmatched, auto: auto };
  }

  /* a futó szállások: minden definíció után épülnek (a seedelt értékelésekhez a fenti táblák kellenek) */
  PROPS = DEFS.map(function (d) { try { return buildProp(d, mergeCfg(d, savedCfgRaw(d.id))); } catch (e) { return buildProp(d, defaultCfg(d)); } });
  /* v17: a demó-szállásoknak nincs szállásadói beállítása: mindig az alapértékből épülnek */
  DEMO_DEFS.forEach(function (d) { DEMO_PROPS.push(buildProp(d, defaultCfg(d))); });
  FEATURED = featActiveIds(false);

  var SH = {
    TODAY: TODAY, pad: pad, iso: iso, parse: parse, addDays: addDays, diffDays: diffDays, dow: dow, isDate: isDate, isWeekendNight: isWeekendNight,
    LANG: LANG, hd: hd, hrange: hrange, monthAdd: monthAdd, monthLabel: monthLabel, nextFriday: nextFriday, ft: ft, esc: esc,
    AMEN: AMEN, FILTER_AMEN: FILTER_AMEN, REGIONS: REGIONS, EXTRAS: EXTRAS, UNIT_TXT: UNIT_TXT, SEASONS: SEASONS, seasonFor: seasonFor,
    PROPS: PROPS, getProp: getProp, bookingsFor: bookingsFor, userBookings: userBookings, nightBooked: nightBooked, rangeFree: rangeFree,
    minNightsFor: minNightsFor, nightPrice: nightPrice, quote: quote, nearestFree: nearestFree, freeWindows: freeWindows,
    getUnit: getUnit, normUnits: normUnits, unitNames: unitNames, withArt: withArt, unitRangeFree: unitRangeFree, unitNightPrice: unitNightPrice,
    allocate: allocate, searchProp: searchProp, comboByCapacity: comboByCapacity, STORE_KEYS: [KEY, KEY2], CFG_KEY: CFG_KEY,
    DOW: DOW, DEF_SEASONS: DEF_SEASONS, wkNight: wkNight, arrivalOk: arrivalOk, departureOk: departureOk, firstBookable: firstBookable, lastBookable: lastBookable,
    depositFor: depositFor, depositText: depositText, isPreview: isPreview, DEFS: DEFS, getDef: getDef, defaultCfgFor: defaultCfgFor, effectiveCfg: effectiveCfg,
    storedCfg: storedCfg, hasSavedCfg: hasSavedCfg, saveCfg: saveCfg, clearCfg: clearCfg, saveDraft: saveDraft, previewProp: previewProp, mergeCfg: mergeCfg, clone: clone,
    saveBooking: saveBooking, forgetGuestData: forgetGuestData, ASK_KEY: ASK_KEY, ASK_LIM: ASK_LIM, askValidate: askValidate, askSave: askSave, askList: askList, askStats: askStats, askPurge: askPurge, localYM: localYM, PII_DAYS: PII_DAYS, storageWorks: storageWorks, resetAll: resetAll, bookingNo: bookingNo,
    bookingUrl: bookingUrl, saveHandoff: saveHandoff, takeHandoff: takeHandoff, calendarHtml: calendarHtml, illus: illus, photo: photo,
    AMEN_GROUPS: AMEN_GROUPS, DERIVED_AMEN: DERIVED_AMEN, BABY_AMEN: BABY_AMEN, parseCribs: parseCribs, cribCount: cribCount, cribsOf: cribsOf, cribShortMsg: cribShortMsg, kidBedsOf: kidBedsOf, kidBedShortMsg: kidBedShortMsg, parseKidBeds: parseKidBeds, isKidBedAge: isKidBedAge, KID_BED_MAX_AGE: KID_BED_MAX_AGE, MEALS: MEALS, MEAL_KEYS: MEAL_KEYS, MEAL_PRICED: MEAL_PRICED, MEAL_INCL: MEAL_INCL, MEAL_INCL_KEYS: MEAL_INCL_KEYS, MEAL_FILTERS: MEAL_FILTERS, mealFor: mealFor, AREA: AREA, LANGS: LANGS, PAYM: PAYM, PAYM_MANUAL: PAYM_MANUAL,
    REVIEW_CATS: REVIEW_CATS, wkLabel: wkLabel, defaultMeal: defaultMeal, mealPriceTxt: mealPriceTxt, paySchedule: paySchedule, dueTxt: dueTxt, onsiteOnly: onsiteOnly,
    cancelSummary: cancelSummary, flexDates: flexDates, imgOk: imgOk, IMAGES: IMAGES, cancelDeadline: cancelDeadline, urlOk: urlOk, embedUrl: embedUrl, detailUrl: detailUrl,
    REV_KEY: REV_KEY, REV_DAYS: REV_DAYS, REPORT_REASONS: REPORT_REASONS, REPORT_NOTE_REQ: REPORT_NOTE_REQ, REMOVE_REASONS: REMOVE_REASONS, pairLabel: pairLabel,
    reviewList: reviewList, reviewStats: reviewStats, findReview: findReview, reviewEligibility: reviewEligibility, submitReview: submitReview, reviewOf: reviewOf,
    replyToReview: replyToReview, reportReview: reportReview, decideReport: decideReport, allReports: allReports, removedLine: removedLine, reviewToken: reviewToken,
    mealSummary: mealSummary, mealBadge: mealBadge, MEAL_SHORT: MEAL_SHORT, MEAL_INC_FILTERS: MEAL_INC_FILTERS,
    HEADER_TYPES: HEADER_TYPES, LAYOUTS: LAYOUTS, PHOTO_SETS: PHOTO_SETS, IMG_INFO: IMG_INFO, imgAlt: imgAlt, photoSet: photoSet, ACCENTS: ACCENTS, videoOk: videoOk, videoSrc: videoSrc, defGallery: defGallery,
    FEATURED: FEATURED, isFeatured: isFeatured, DEMO_PROPS: DEMO_PROPS, demoMode: demoMode, featPool: featPool, featActiveIds: featActiveIds, featStatus: featStatus,
    featRegionStats: featRegionStats, featuredHome: featuredHome, featuredTop: featuredTop, shuffleSeeded: shuffleSeeded, newSeed: newSeed,
    FEAT_HOME: FEAT_HOME, FEAT_SEARCH_TOP: FEAT_SEARCH_TOP, FEAT_REGION_CAP: FEAT_REGION_CAP, lookSeq: lookSeq, mountCardVideo: mountCardVideo, slidesHtml: slidesHtml, slideCtrls: slideCtrls, initSlides: initSlides,
    reviewUrl: reviewUrl, simToday: simToday, setSimToday: setSimToday, displayName: displayName, stayLabel: stayLabel, fullDate: fullDate, bookingByNo: bookingByNo,
    TIERS: TIERS, TIER_NAMES: TIER_NAMES, PLAN_COLS: PLAN_COLS, PLAN_ROWS: PLAN_ROWS, planCol: planCol, planHas: planHas, dspec: dspec, PRICE_HIST: PRICE_HIST, priceHistory: priceHistory, low30: low30,
    PROMO_DEMO: PROMO_DEMO, PROMO_KEY: PROMO_KEY, PROMO_CODES: PROMO_CODES, PROMO_MIN_PCT: PROMO_MIN_PCT, PROMO_MONTH_MAX: PROMO_MONTH_MAX, LM_DAYS: LM_DAYS, promoList: promoList, checkPromo: checkPromo,
    verifyPromos: verifyPromos, verifiedPromos: verifiedPromos, bestPromo: bestPromo, validatePromoInput: validatePromoInput, savePromo: savePromo, cancelPromo: cancelPromo, newsletterList: newsletterList,
    resultCmp: resultCmp, promoPct: promoPct, PAY_DEMO: PAY_DEMO, BANK_DEMO: BANK_DEMO, PAY_ST: PAY_ST, PAYMARK_KEY: PAYMARK_KEY, normRef: normRef, paymentRows: paymentRows, setPayMark: setPayMark, payMarks: payMarks,
    COUPON_DEMO: COUPON_DEMO, COUPON_KEY: COUPON_KEY, COUPON_USE_KEY: COUPON_USE_KEY, COUPON_MAX_PCT: COUPON_MAX_PCT, COUPON_TYPES: COUPON_TYPES, COUPON_STATE: COUPON_STATE, normCode: normCode, couponList: couponList, couponState: couponState,
    couponValueTxt: couponValueTxt, checkCoupon: checkCoupon, couponAmount: couponAmount, validateCouponInput: validateCouponInput, saveCoupon: saveCoupon, cancelCoupon: cancelCoupon, useCoupon: useCoupon,
    BSTATE: BSTATE, payState: payState, nightStatus: nightStatus, hostBookings: hostBookings, unitFreeRooms: unitFreeRooms, unitMealPrice: unitMealPrice, BOARD_KEYS: BOARD_KEYS
  };
  if (typeof module !== "undefined" && module.exports) module.exports = SH; else root.SH = SH;
})(typeof window !== "undefined" ? window : globalThis);
