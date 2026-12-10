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
    /* v22: csomag, akciók, fizetések (a felület többi új szövege egyelőre magyar) */
    ["Csomag", "Plan", "Paket"],
    ["Akciók", "Offers", "Angebote"],
    ["Fizetések", "Payments", "Zahlungen"],
    /* v23: hotel / panzió és foglalási állapotok (a felület többi új szövege egyelőre magyar) */
    ["Naptár, foglalások", "Calendar, bookings", "Kalender, Buchungen"],
    ["Szobatípusok", "Room types", "Zimmertypen"],
    ["Szobatípusaink", "Our room types", "Unsere Zimmertypen"],
    ["Szobatípus", "Room type", "Zimmertyp"],
    ["Foglalva", "Booked (paid)", "Gebucht (bezahlt)"],
    ["Függőben", "Pending", "Ausstehend"],
    ["Legnagyobb kedvezmény", "Biggest discount", "Größter Rabatt"],
    ["Szabad napok: iCal-ból átvéve", "Free dates: imported via iCal", "Freie Tage: per iCal übernommen"],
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
    ["A vendeguzenet.js nem töltődött be.", "vendeguzenet.js did not load.", "vendeguzenet.js wurde nicht geladen."],
    /* v24: kuponkód (vendégoldal: összesítő, visszaigazolás; szállásadói oldal: Kuponkódok fül) */
    ["Kuponkód", "Coupon code", "Gutscheincode"],
    ["Kuponkód:", "Coupon code:", "Gutscheincode:"],
    ["Beváltás", "Apply", "Einlösen"],
    ["Eltávolítás", "Remove", "Entfernen"],
    ["Kuponkedvezmény", "Coupon discount", "Gutscheinrabatt"],
    ["Ezzel a foglalással a kedvezmény nem jár.", "No discount applies to this booking.", "Für diese Buchung gilt kein Rabatt."],
    ["A kupon értéke nagyobb a foglalás összegénél, ezért a kedvezményt a végösszegig vágtuk le.", "The coupon is worth more than the booking, so the discount was capped at the total.", "Der Gutschein ist mehr wert als die Buchung, daher wurde der Rabatt auf den Gesamtbetrag begrenzt."],
    ["Írd be a kuponkódot.", "Enter the coupon code.", "Gib den Gutscheincode ein."],
    ["Ennél a szállásnál nem lehet kuponkódot beváltani.", "Coupon codes cannot be redeemed at this property.", "Bei dieser Unterkunft können keine Gutscheincodes eingelöst werden."],
    ["Ismeretlen kuponkód. Ellenőrizd, hogy pontosan így kaptad-e a szállásadótól.", "Unknown coupon code. Check that you entered it exactly as the host gave it to you.", "Unbekannter Gutscheincode. Prüfe, ob du ihn genau so vom Gastgeber erhalten hast."],
    ["Ezt a kuponkódot a szállásadó kikapcsolta, már nem váltható be.", "The host has switched off this coupon code; it can no longer be redeemed.", "Der Gastgeber hat diesen Gutscheincode deaktiviert; er kann nicht mehr eingelöst werden."],
    ["Ez a kuponkód elfogyott: az egyetlen beváltása már megtörtént.", "This coupon code is used up: its single redemption has already been used.", "Dieser Gutscheincode ist aufgebraucht: seine einzige Einlösung wurde bereits genutzt."],
    ["Kuponkódok", "Coupon codes", "Gutscheincodes"],
    ["Kódjaid", "Your codes", "Deine Codes"],
    ["Új kuponkód", "New coupon code", "Neuer Gutscheincode"],
    ["Még nincs kuponkódod.", "You have no coupon codes yet.", "Du hast noch keine Gutscheincodes."],
    ["Kód", "Code", "Code"],
    ["Kedvezmény", "Discount", "Rabatt"],
    ["Érvényes", "Valid", "Gültig"],
    ["Beváltva", "Redeemed", "Eingelöst"],
    ["Legkevesebb éj", "Min. nights", "Min. Nächte"],
    ["Művelet", "Action", "Aktion"],
    ["Lejárt", "Expired", "Abgelaufen"],
    ["Még nem érvényes", "Not valid yet", "Noch nicht gültig"],
    ["Elfogyott", "Used up", "Aufgebraucht"],
    ["Kikapcsolva", "Switched off", "Deaktiviert"],
    ["Kikapcsolás", "Switch off", "Deaktivieren"],
    ["Kedvezmény típusa", "Discount type", "Rabattart"],
    ["Százalék (%)", "Percentage (%)", "Prozent (%)"],
    ["Fix összeg (Ft)", "Fixed amount (Ft)", "Fester Betrag (Ft)"],
    ["Érték", "Value", "Wert"],
    ["Érvényes ettől", "Valid from", "Gültig ab"],
    ["Érvényes eddig", "Valid until", "Gültig bis"],
    ["Hányszor váltható be", "Redemption limit", "Wie oft einlösbar"],
    ["Legkevesebb éjszaka", "Minimum nights", "Mindestnächte"],
    ["Kuponkód mentése", "Save coupon code", "Gutscheincode speichern"],
    ["Nem mentettem:", "Not saved:", "Nicht gespeichert:"],
    ["3-20 karakter: betű, szám, kötőjel.", "3-20 characters: letters, digits, hyphen.", "3-20 Zeichen: Buchstaben, Ziffern, Bindestrich."],
    ["A foglaláskor legfeljebb a végösszegig jár.", "At booking it is capped at the total.", "Bei der Buchung höchstens bis zum Gesamtbetrag."],
    ["Összesen, minden vendégre. 0 vagy üres = korlátlan.", "In total, across all guests. 0 or empty = unlimited.", "Insgesamt, über alle Gäste. 0 oder leer = unbegrenzt."],
    ["Kódot adhatsz a vendégeidnek (például hírlevélben vagy visszatérő vendégnek). A vendég a foglalásnál beírja, a rendszer azonnal ellenőrzi, és a kedvezmény külön sorban látszik az árösszesítőben. A kedvezményt te adod. Ez a fül azonnal ment, nem a fenti Mentés gombbal.",
      "You can give codes to your guests (for example in a newsletter or to returning guests). The guest enters it when booking, the system checks it immediately, and the discount appears as a separate line in the price summary. The discount is yours to give. This tab saves immediately, not with the Save button above.",
      "Du kannst deinen Gästen Codes geben (zum Beispiel im Newsletter oder Stammgästen). Der Gast gibt ihn bei der Buchung ein, das System prüft ihn sofort, und der Rabatt erscheint als eigene Zeile in der Preisübersicht. Den Rabatt gewährst du. Dieser Tab speichert sofort, nicht mit der Speichern-Schaltfläche oben."],
    ["A kód kis- és nagybetűtől független, a szóközt nem számoljuk.", "Codes are not case-sensitive; spaces are ignored.", "Codes unterscheiden keine Groß-/Kleinschreibung; Leerzeichen werden ignoriert."],
    ["A kód csak az érvényességi időszakban váltható be (a foglalás napja számít), és legfeljebb annyiszor, ahányszor megadod (0 = korlátlan).", "A code can only be redeemed within its validity period (the booking date counts), and at most as many times as you set (0 = unlimited).", "Ein Code ist nur im Gültigkeitszeitraum einlösbar (das Buchungsdatum zählt) und höchstens so oft, wie du festlegst (0 = unbegrenzt)."],
    ["Ha akció is fut, a kupon az akciós árból számol. Az idegenforgalmi adóból kedvezmény nem jár.", "If an offer is running too, the coupon is applied to the offer price. No discount applies to the tourist tax.", "Läuft auch ein Angebot, wird der Gutschein auf den Angebotspreis angewendet. Auf die Kurtaxe gibt es keinen Rabatt."],
    ["A kikapcsolt kód azonnal nem váltható be; a már megkötött foglalások kedvezménye megmarad.", "A switched-off code can no longer be redeemed immediately; bookings already made keep their discount.", "Ein deaktivierter Code ist sofort nicht mehr einlösbar; bereits getätigte Buchungen behalten ihren Rabatt."],
    ["Ez a szállás foglaló nélkül (hirdetési) módban szerepel: a vendég nálunk nem foglal, ezért kuponkód sem váltható be.", "This property is listed without the booking engine (advertising mode): guests do not book here, so no coupon code can be redeemed.", "Diese Unterkunft ist ohne Buchungssystem (Werbemodus) gelistet: Gäste buchen hier nicht, daher kann kein Gutscheincode eingelöst werden."],
    ["Kikapcsolva: a kód azonnal nem váltható be. A már megkötött foglalások kedvezménye megmarad.", "Switched off: the code can no longer be redeemed. Bookings already made keep their discount.", "Deaktiviert: Der Code ist nicht mehr einlösbar. Bereits getätigte Buchungen behalten ihren Rabatt."],
    ["Add meg a kódot (például NYAR10).", "Enter the code (for example SUMMER10).", "Gib den Code ein (zum Beispiel SOMMER10)."],
    ["A kód 3-20 karakter legyen, csak betű (ékezet nélkül), szám és kötőjel.", "The code must be 3-20 characters: letters without accents, digits and hyphens only.", "Der Code muss 3-20 Zeichen lang sein: nur Buchstaben ohne Akzente, Ziffern und Bindestriche."],
    ["Ez a kód már létezik ennél a szállásnál. Válassz másikat, vagy előbb kapcsold ki a régit.", "This code already exists for this property. Choose another one, or switch off the old one first.", "Dieser Code existiert bei dieser Unterkunft bereits. Wähle einen anderen oder deaktiviere zuerst den alten."],
    ["A kedvezmény értéke legyen nagyobb nullánál.", "The discount must be greater than zero.", "Der Rabatt muss größer als null sein."],
    ["Add meg az érvényesség első és utolsó napját.", "Enter the first and last day of validity.", "Gib den ersten und letzten Gültigkeitstag an."],
    ["Az utolsó nap nem lehet korábbi az első napnál.", "The last day cannot be earlier than the first day.", "Der letzte Tag darf nicht vor dem ersten liegen."],
    ["Az utolsó nap már elmúlt: így a kód rögtön lejárt lenne.", "The last day has already passed: the code would be expired right away.", "Der letzte Tag ist bereits vorbei: Der Code wäre sofort abgelaufen."],
    ["A beváltások száma 0 (korlátlan) vagy pozitív egész szám legyen.", "The redemption limit must be 0 (unlimited) or a positive whole number.", "Die Einlösegrenze muss 0 (unbegrenzt) oder eine positive ganze Zahl sein."],
    ["A legkevesebb éjszaka 1 és 60 közötti egész szám legyen.", "Minimum nights must be a whole number between 1 and 60.", "Mindestnächte müssen eine ganze Zahl zwischen 1 und 60 sein."],
    ["Foglaló nélküli (hirdetési) módban kuponkód nem adható: a foglalás a saját oldaladon történik.", "No coupon codes in advertising mode (without the booking engine): bookings happen on your own site.", "Im Werbemodus (ohne Buchungssystem) gibt es keine Gutscheincodes: Gebucht wird auf deiner eigenen Seite."]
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
  /* v24: kuponkód, mintás szövegek */
  PATS.en.push([/^Kuponkedvezmény \((.+)\)$/, "Coupon discount ($1)"]);
  PATS.de.push([/^Kuponkedvezmény \((.+)\)$/, "Gutscheinrabatt ($1)"]);
  PATS.en.push([/^Beváltva: (.+)\.$/, "Applied: $1."]);
  PATS.de.push([/^Beváltva: (.+)\.$/, "Eingelöst: $1."]);
  PATS.en.push([/^Kupon: (.+)$/, "Coupon: $1"]);
  PATS.de.push([/^Kupon: (.+)$/, "Gutschein: $1"]);
  PATS.en.push([/^Ez a kuponkód lejárt \(utolsó nap: (.+)\)\.$/, "This coupon code has expired (last day: $1)."]);
  PATS.de.push([/^Ez a kuponkód lejárt \(utolsó nap: (.+)\)\.$/, "Dieser Gutscheincode ist abgelaufen (letzter Tag: $1)."]);
  PATS.en.push([/^Ez a kuponkód még nem érvényes \(első nap: (.+)\)\.$/, "This coupon code is not valid yet (first day: $1)."]);
  PATS.de.push([/^Ez a kuponkód még nem érvényes \(első nap: (.+)\)\.$/, "Dieser Gutscheincode ist noch nicht gültig (erster Tag: $1)."]);
  PATS.en.push([/^Ez a kuponkód elfogyott: mind a (\d+) beváltás felhasználva\.$/, "This coupon code is used up: all $1 redemptions have been used."]);
  PATS.de.push([/^Ez a kuponkód elfogyott: mind a (\d+) beváltás felhasználva\.$/, "Dieser Gutscheincode ist aufgebraucht: alle $1 Einlösungen sind verbraucht."]);
  PATS.en.push([/^Ez a kuponkód legalább (\d+) éjszakás foglalásra érvényes, most (\d+) éjszakát választottál\.$/, function (m) { return "This coupon code is valid for bookings of at least " + pl(m[1], "night", "nights") + "; you have selected " + pl(m[2], "night", "nights") + "."; }]);
  PATS.de.push([/^Ez a kuponkód legalább (\d+) éjszakás foglalásra érvényes, most (\d+) éjszakát választottál\.$/, function (m) { return "Dieser Gutscheincode gilt für Buchungen ab " + pl(m[1], "Nacht", "Nächten") + "; du hast " + pl(m[2], "Nacht", "Nächte") + " gewählt."; }]);
  PATS.en.push([/^(.+?) ?Távolítsd el a kuponkódot, vagy adj meg másikat\.$/, function (m, lo) { return lo(m[1]) + " Remove the coupon code or enter another one."; }]);
  PATS.de.push([/^(.+?) ?Távolítsd el a kuponkódot, vagy adj meg másikat\.$/, function (m, lo) { return lo(m[1]) + " Entferne den Gutscheincode oder gib einen anderen ein."; }]);
  PATS.en.push([/^Elmentve: a (.+) kód mostantól beváltható a foglalásnál\.$/, "Saved: the code $1 can now be redeemed when booking."]);
  PATS.de.push([/^Elmentve: a (.+) kód mostantól beváltható a foglalásnál\.$/, "Gespeichert: Der Code $1 kann ab jetzt bei der Buchung eingelöst werden."]);
  PATS.en.push([/^Százalékos kedvezmény egész szám legyen, legfeljebb (\d+)%\.$/, "A percentage discount must be a whole number, at most $1%."]);
  PATS.de.push([/^Százalékos kedvezmény egész szám legyen, legfeljebb (\d+)%\.$/, "Ein Prozentrabatt muss eine ganze Zahl sein, höchstens $1 %."]);
  PATS.en.push([/^Legfeljebb (\d+)%\.$/, "At most $1%."]);
  PATS.de.push([/^Legfeljebb (\d+)%\.$/, "Höchstens $1 %."]);
  /* elöl, hogy az általánosabb minták ne előzzék meg */
  P.en = PATS.en.concat(P.en); P.de = PATS.de.concat(P.de);
})(typeof window !== "undefined" ? window : globalThis);
