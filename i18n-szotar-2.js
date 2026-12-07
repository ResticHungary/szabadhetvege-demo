/* Szabad Hétvége v19/v20: kiegészítő felületi szótár — a Fordítás és a Vendégüzenetek fül, valamint néhány pótolt felirat.
   Az i18n-szotar.js UTÁN töltődik, és ugyanabba a szótárba fűz (azonos kulcsnál ez nyer). */
(function (root) {
  "use strict";
  var D = root.I18N_DICT = root.I18N_DICT || { en: {}, de: {} };
  var P = root.I18N_PAT = root.I18N_PAT || { en: [], de: [] };
  D.en = D.en || {}; D.de = D.de || {}; P.en = P.en || []; P.de = P.de || [];
  /* [magyar, angol, német] */
  var ROWS = [
    /* pótolt feliratok */
    ["Ágyak:", "Beds:", "Betten:"],
    ["Kérhető:", "On request:", "Auf Anfrage:"],
    ["Mentve", "Saved", "Gespeichert"],
    ["Nem mentett változás", "Unsaved changes", "Nicht gespeicherte Änderungen"],
    ["Saját tornác", "Own porch", "Eigene Veranda"],
    ["Különálló ház", "Detached house", "Freistehendes Haus"],
    ["Külön nappali", "Separate living room", "Separates Wohnzimmer"],
    ["Gyerekbarát", "Child-friendly", "Kinderfreundlich"],
    ["Felszerelt konyha", "Fitted kitchen", "Ausgestattete Küche"],
    ["Csatorna", "Channel", "Kanal"],
    ["E-mail", "Email", "E-Mail"],
    ["SMS", "SMS", "SMS"],
    ["Szállásadóknak", "For hosts", "Für Gastgeber"],
    /* Fordítás fül */
    ["Fordítás", "Translation", "Übersetzung"],
    ["Vendégüzenetek", "Guest messages", "Gästenachrichten"],
    /* kérdés a szállásnak, érdeklődések */
    ["Érdeklődések", "Enquiries", "Anfragen"],
    ["Kérdés a szállásnak", "Ask the property", "Frage an die Unterkunft"],
    ["Neved", "Your name", "Dein Name"],
    ["E-mail-címed", "Your email", "Deine E-Mail-Adresse"],
    ["Létszám", "Guests", "Personen"],
    ["Kérdésed", "Your question", "Deine Frage"],
    ["Kérdés elküldése", "Send question", "Frage senden"],
    ["Új kérdés", "New question", "Neue Frage"],
    ["A szállás elérhetősége", "Property contact", "Kontakt der Unterkunft"],
    ["Összesen", "Total", "Gesamt"],
    ["Ebben a hónapban", "This month", "Diesen Monat"],
    ["Szállásonként", "By property", "Nach Unterkunft"],
    ["Beérkezett kérdések", "Received questions", "Eingegangene Fragen"],
    ["Válasz e-mailben", "Reply by email", "Per E-Mail antworten"],
    ["A felület (gombok, menük, szűrők) angolul és németül is megjelenik. A te szövegeidet (leírás, lakóegységek, extrák) gépi fordítással tesszük át; a vendég mindig látja a „Gépi fordítás” jelzést, és ki tudja nyitni a magyar eredetit. Ami nincs lefordítva, az magyarul látszik, „nincs még fordítás” jelzéssel. Ez a fül külön mentődik, nem a fenti Mentés gombbal.",
      "The interface (buttons, menus, filters) is also shown in English and German. Your own texts (description, units, extras) are machine-translated; guests always see the “Machine translation” label and can open the original Hungarian. Anything not translated is shown in Hungarian with a “no translation yet” note. This tab is saved separately, not with the Save button above.",
      "Die Oberfläche (Schaltflächen, Menüs, Filter) erscheint auch auf Englisch und Deutsch. Deine eigenen Texte (Beschreibung, Wohneinheiten, Extras) werden maschinell übersetzt; Gäste sehen immer den Hinweis „Maschinelle Übersetzung“ und können das ungarische Original aufklappen. Was nicht übersetzt ist, erscheint auf Ungarisch mit dem Hinweis „noch keine Übersetzung“. Dieser Tab wird separat gespeichert, nicht mit der Speichern-Schaltfläche oben."],
    ["Fordítás kérése: a szövegeid a gépi fordítóhoz kerülnek.", "Request translation: your texts go to the machine translator.", "Übersetzung anfordern: Deine Texte gehen an den maschinellen Übersetzer."],
    ["Átnézés: minden sort kijavíthatsz.", "Review: you can correct every line.", "Prüfen: Du kannst jede Zeile korrigieren."],
    ["Mentés: a vendégek ettől kezdve a fordítást látják, „Gépi fordítás” jelzéssel.", "Save: from then on guests see the translation, with the “Machine translation” label.", "Speichern: Ab dann sehen Gäste die Übersetzung mit dem Hinweis „Maschinelle Übersetzung“."],
    ["Demó: a kérés nem megy ki sehova, előre elkészített fordítás töltődik be (a demóban két szálláshoz van ilyen).", "Demo: the request is not sent anywhere; a pre-made translation is loaded (the demo has one for two properties).", "Demo: Die Anfrage wird nirgendwohin gesendet; eine vorbereitete Übersetzung wird geladen (in der Demo gibt es sie für zwei Unterkünfte)."],
    ["Fordítás kérése", "Request translation", "Übersetzung anfordern"],
    ["Mentett fordítás elvetése", "Discard saved translation", "Gespeicherte Übersetzung verwerfen"],
    ["Fordítás folyamatban… (demó: az előre elkészített fordítás töltődik be)", "Translating… (demo: the pre-made translation is being loaded)", "Übersetzung läuft… (Demo: die vorbereitete Übersetzung wird geladen)"],
    ["Ehhez a szálláshoz a demóban nincs előre elkészített fordítás. Élesben a gépi fordító készítené el; a sorokat kézzel is kitöltheted.", "The demo has no pre-made translation for this property. In the live service the machine translator would create it; you can also fill in the lines by hand.", "Für diese Unterkunft gibt es in der Demo keine vorbereitete Übersetzung. Im Live-Betrieb würde der maschinelle Übersetzer sie erstellen; du kannst die Zeilen auch von Hand ausfüllen."],
    ["Nem sikerült menteni: ebben a böngészőben nem érhető el a tár.", "Could not save: storage is not available in this browser.", "Speichern nicht möglich: In diesem Browser ist kein Speicher verfügbar."],
    ["A mentett fordítást elvetettük; a beépített (ha van) vagy a magyar eredeti látszik.", "The saved translation was discarded; the built-in one (if any) or the Hungarian original is shown.", "Die gespeicherte Übersetzung wurde verworfen; angezeigt wird die eingebaute (falls vorhanden) oder das ungarische Original."],
    ["Eredeti:", "Original:", "Original:"],
    ["Ehhez a sorhoz nincs előre elkészített fordítás: ha üresen hagyod, a vendég a magyar eredetit látja.", "No pre-made translation for this line: if you leave it empty, guests see the Hungarian original.", "Für diese Zeile gibt es keine vorbereitete Übersetzung: Bleibt sie leer, sehen Gäste das ungarische Original."],
    ["Átnéztem, mentés", "Reviewed, save", "Geprüft, speichern"],
    /* Vendégüzenetek fül */
    ["Automatikus üzenetek a vendégeidnek a foglalás körül: visszaigazolás, emlékeztető, útvonal, köszönő levél. A sablonokat te írod; a helyettesítők (pl. a vendég neve, az érkezés napja) foglalásonként töltődnek ki. Ez a fül külön mentődik, nem a fenti Mentés gombbal.",
      "Automatic messages to your guests around a booking: confirmation, reminder, directions, thank-you note. You write the templates; the placeholders (e.g. the guest’s name, the arrival date) are filled in for each booking. This tab is saved separately, not with the Save button above.",
      "Automatische Nachrichten an deine Gäste rund um die Buchung: Bestätigung, Erinnerung, Anfahrt, Dankesnachricht. Die Vorlagen schreibst du; die Platzhalter (z. B. Name des Gastes, Anreisetag) werden für jede Buchung ausgefüllt. Dieser Tab wird separat gespeichert, nicht mit der Speichern-Schaltfläche oben."],
    ["E-mail:", "Email:", "E-Mail:"],
    ["a prémium csomag része, külön díj nélkül.", "included in the premium plan, at no extra charge.", "im Premium-Paket enthalten, ohne Aufpreis."],
    ["SMS:", "SMS:", "SMS:"],
    ["külön kapcsolható kiegészítő; darabonként, felárral továbbszámlázzuk.", "a separate add-on you can switch on; charged per message, passed on with a surcharge.", "ein separat zuschaltbares Zusatzmodul; pro Nachricht mit Aufschlag weiterberechnet."],
    ["Ár: később.", "Price: to be announced.", "Preis: folgt später."],
    ["SMS kiegészítő bekapcsolása (demó)", "Turn on the SMS add-on (demo)", "SMS-Zusatzmodul einschalten (Demo)"],
    ["SMS darabár, Ft (feltételezés, demó; üresen: „ár: később”)", "SMS price per message, Ft (assumption, demo; empty: “price to be announced”)", "SMS-Preis pro Nachricht, Ft (Annahme, Demo; leer: „Preis folgt später“)"],
    ["Minta-foglalás az előnézethez:", "Sample booking for the preview:", "Beispielbuchung für die Vorschau:"],
    ["Bekapcsolva", "On", "Aktiv"],
    ["SMS (kiegészítő)", "SMS (add-on)", "SMS (Zusatzmodul)"],
    ["E-mail (prémium csomag)", "Email (premium plan)", "E-Mail (Premium-Paket)"],
    ["Megnevezés", "Name", "Bezeichnung"],
    ["Időzítés", "Timing", "Zeitpunkt"],
    ["Foglaláskor azonnal", "Immediately on booking", "Sofort bei Buchung"],
    ["Érkezés előtt", "Before arrival", "Vor der Anreise"],
    ["Távozás után", "After departure", "Nach der Abreise"],
    ["Hány nappal érkezés előtt", "Days before arrival", "Tage vor der Anreise"],
    ["Hány nappal távozás után", "Days after departure", "Tage nach der Abreise"],
    ["Ha a foglalás ennél később jön létre", "If the booking is made later than this", "Wenn die Buchung später eingeht"],
    ["a foglaláskor azonnal megy", "send immediately on booking", "sofort bei Buchung senden"],
    ["kimarad", "skipped", "entfällt"],
    ["Tárgy", "Subject", "Betreff"],
    ["Tárgy:", "Subject:", "Betreff:"],
    ["Szöveg", "Text", "Text"],
    ["Helyettesítők (kattintásra beszúrja):", "Placeholders (click to insert):", "Platzhalter (zum Einfügen klicken):"],
    ["a vendég neve", "the guest’s name", "Name des Gastes"],
    ["érkezés napja", "arrival date", "Anreisetag"],
    ["távozás napja", "departure date", "Abreisetag"],
    ["a szállás neve", "the property name", "Name der Unterkunft"],
    ["a szállás címe", "the property address", "Adresse der Unterkunft"],
    ["értékelő link", "review link", "Bewertungslink"],
    ["Ismeretlen helyettesítő:", "Unknown placeholder:", "Unbekannter Platzhalter:"],
    ["— így, kitöltetlenül menne ki.", "— it would be sent like this, unfilled.", "— so würde er unausgefüllt verschickt."],
    ["(ékezet nélküli kódolás: 160 karakter egy SMS, összefűzve 153-as szeletek)", "(plain GSM encoding: 160 characters per SMS, 153-character parts when joined)", "(GSM-Kodierung ohne Akzente: 160 Zeichen pro SMS, verkettet 153er-Teile)"],
    ["(ékezetes szöveg: 70 karakter egy SMS, összefűzve 67-es szeletek)", "(text with accents: 70 characters per SMS, 67-character parts when joined)", "(Text mit Akzenten: 70 Zeichen pro SMS, verkettet 67er-Teile)"],
    ["A minta-foglalással kitöltve számolva.", "Counted with the sample booking filled in.", "Mit der Beispielbuchung ausgefüllt gezählt."],
    ["Az SMS kiegészítő nincs bekapcsolva: ez az üzenet nem menne ki.", "The SMS add-on is off: this message would not be sent.", "Das SMS-Zusatzmodul ist aus: Diese Nachricht würde nicht versendet."],
    ["Előnézet a minta-foglalással", "Preview with the sample booking", "Vorschau mit der Beispielbuchung"],
    ["Üzenetek mentése", "Save messages", "Nachrichten speichern"],
    ["Alap-sablonok visszaállítása", "Restore default templates", "Standardvorlagen wiederherstellen"],
    ["Kiküldési napló", "Sending log", "Versandprotokoll"],
    ["Demó: valódi üzenet nem megy ki.", "Demo: no real message is sent.", "Demo: Es wird keine echte Nachricht versendet."],
    ["A napló csak kiszámolja, melyik üzenet mikor menne ki.", "The log only calculates which message would be sent when.", "Das Protokoll berechnet nur, welche Nachricht wann verschickt würde."],
    ["Eddig elment volna:", "Would have been sent so far:", "Bisher wäre verschickt worden:"],
    [", ezután menne:", ", still to be sent:", ", noch zu versenden:"],
    ["Kiküldés ideje", "Send time", "Versandzeit"],
    ["Foglalás száma", "Booking no.", "Buchungsnr."],
    ["Üzenet", "Message", "Nachricht"],
    ["Állapot", "Status", "Status"],
    ["elment volna", "would have been sent", "wäre verschickt worden"],
    ["kimenne", "would be sent", "würde verschickt"],
    ["nem menne ki: az SMS kiegészítő ki van kapcsolva", "would not be sent: the SMS add-on is off", "würde nicht verschickt: das SMS-Zusatzmodul ist aus"],
    ["kikapcsolt sablon", "template switched off", "Vorlage ausgeschaltet"],
    ["lemondott foglalás", "cancelled booking", "stornierte Buchung"],
    ["(a foglalás később jött létre)", "(the booking was made later)", "(die Buchung ging später ein)"],
    ["(késői foglalás: a foglaláskor azonnal)", "(late booking: sent immediately on booking)", "(späte Buchung: sofort bei Buchung)"],
    ["(nincs foglalási időbélyeg)", "(no booking timestamp)", "(kein Buchungszeitpunkt)"],
    ["Az üzenet-sablonok elmentve. (Demó: valódi üzenet nem megy ki.)", "Message templates saved. (Demo: no real message is sent.)", "Nachrichtenvorlagen gespeichert. (Demo: Es wird keine echte Nachricht versendet.)"],
    ["Az alap-sablonok visszaállítva (még nincs mentve).", "Default templates restored (not saved yet).", "Standardvorlagen wiederhergestellt (noch nicht gespeichert)."],
    ["A vendeguzenet.js nem töltődött be.", "vendeguzenet.js did not load.", "vendeguzenet.js wurde nicht geladen."]
  ];
  ROWS.forEach(function (r) { D.en[r[0]] = r[1]; D.de[r[0]] = r[2]; });
  function pl(n, one, many) { return n + " " + (+n === 1 ? one : many); }
  var PATS = {
    en: [
      [/^Most a vendégoldalon: (\d+) \/ (\d+) szöveg lefordítva( \(átnézve, mentve\))?\.$/, function (m) { return "Live on the guest page: " + m[1] + " / " + m[2] + " texts translated" + (m[3] ? " (reviewed, saved)" : "") + "."; }],
      [/^Kész: (\d+) sor gépi fordítása betöltve\. Nézd át, javítsd, és mentsd el\.$/, "Done: machine translation of $1 lines loaded. Review it, correct it and save it."],
      [/^Mentve: (\d+) sor\. A vendégoldal ettől kezdve ezt mutatja, „Gépi fordítás” jelzéssel\.$/, "Saved: $1 lines. From now on the guest page shows this, with the “Machine translation” label."],
      [/^Darabár: ([\d.,]+) Ft \(feltételezés, demó\)\.$/, "Price per message: $1 Ft (assumption, demo)."],
      [/^(\d+) karakter · (\d+) SMS$/, function (m) { return pl(m[1], "character", "characters") + " · " + m[2] + " SMS"; }],
      [/^· ékezetek nélkül (\d+) SMS lenne$/, "· without accents it would be $1 SMS"],
      [/^Most: (.+) \(helyi idő\)\.$/, "Now: $1 (local time)."],
      [/^Az érkezéshez és távozáshoz kötött üzenetek (\d\d:\d\d)-kor mennek\.$/, "Messages tied to arrival and departure go out at $1."],
      [/^SMS-darab a naplóban: (\d+), költség: ár: később\.$/, "SMS parts in the log: $1, cost: price to be announced."],
      [/^SMS-darab a naplóban: (\d+), költség: (\d+) Ft \(feltételezett darabárral\)\.$/, "SMS parts in the log: $1, cost: $2 Ft (at the assumed price)."],
      [/^\((.+), nyilvános\)$/, "($1, public)"]
    ],
    de: [
      [/^Most a vendégoldalon: (\d+) \/ (\d+) szöveg lefordítva( \(átnézve, mentve\))?\.$/, function (m) { return "Jetzt auf der Gästeseite: " + m[1] + " / " + m[2] + " Texte übersetzt" + (m[3] ? " (geprüft, gespeichert)" : "") + "."; }],
      [/^Kész: (\d+) sor gépi fordítása betöltve\. Nézd át, javítsd, és mentsd el\.$/, "Fertig: maschinelle Übersetzung von $1 Zeilen geladen. Prüfe, korrigiere und speichere sie."],
      [/^Mentve: (\d+) sor\. A vendégoldal ettől kezdve ezt mutatja, „Gépi fordítás” jelzéssel\.$/, "Gespeichert: $1 Zeilen. Ab jetzt zeigt die Gästeseite dies mit dem Hinweis „Maschinelle Übersetzung“."],
      [/^Darabár: ([\d.,]+) Ft \(feltételezés, demó\)\.$/, "Preis pro Nachricht: $1 Ft (Annahme, Demo)."],
      [/^(\d+) karakter · (\d+) SMS$/, "$1 Zeichen · $2 SMS"],
      [/^· ékezetek nélkül (\d+) SMS lenne$/, "· ohne Akzente wären es $1 SMS"],
      [/^Most: (.+) \(helyi idő\)\.$/, "Jetzt: $1 (Ortszeit)."],
      [/^Az érkezéshez és távozáshoz kötött üzenetek (\d\d:\d\d)-kor mennek\.$/, "Nachrichten zu An- und Abreise gehen um $1 Uhr raus."],
      [/^SMS-darab a naplóban: (\d+), költség: ár: később\.$/, "SMS-Teile im Protokoll: $1, Kosten: Preis folgt später."],
      [/^SMS-darab a naplóban: (\d+), költség: (\d+) Ft \(feltételezett darabárral\)\.$/, "SMS-Teile im Protokoll: $1, Kosten: $2 Ft (zum angenommenen Preis)."],
      [/^\((.+), nyilvános\)$/, "($1, öffentlich)"]
    ]
  };
  PATS.en.push([/^(.+?) · (Verified guest) · (.+?) · foglalás: (.+)$/, "$1 · $2 · $3 · booking: $4"]);
  PATS.de.push([/^(.+?) · (Verifizierter Gast) · (.+?) · foglalás: (.+)$/, "$1 · $2 · $3 · Buchung: $4"]);
  PATS.en.push([/^(.+), (\d+) éj, (\d+) felnőtt(?:, (\d+) gyerek)?$/, function (m) { return m[1] + ", " + pl(m[2], "night", "nights") + ", " + pl(m[3], "adult", "adults") + (m[4] ? ", " + pl(m[4], "child", "children") : ""); }]);
  PATS.de.push([/^(.+), (\d+) éj, (\d+) felnőtt(?:, (\d+) gyerek)?$/, function (m) { return m[1] + ", " + pl(m[2], "Nacht", "Nächte") + ", " + pl(m[3], "Erwachsener", "Erwachsene") + (m[4] ? ", " + pl(m[4], "Kind", "Kinder") : ""); }]);
  /* elöl, hogy az általánosabb minták ne előzzék meg */
  P.en = PATS.en.concat(P.en); P.de = PATS.de.concat(P.de);
})(typeof window !== "undefined" ? window : globalThis);
