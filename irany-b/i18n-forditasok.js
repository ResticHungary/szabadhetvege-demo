/* Szabad Hétvége v19: a szállásadói szövegek ELŐRE ELKÉSZÍTETT gépi fordítása a demóhoz (két szállás).
   A kulcs a pontos magyar eredeti: ha a szállásadó átírja az eredetit, a régi fordítás nem illeszkedik többé, és a vendég
   az új magyar szöveget látja „nincs még fordítás” jelzéssel (elavult fordítás nem kerül ki).
   A vendég mindig látja, hogy gépi fordításról van szó, és kinyithatja az eredetit (I18N.mtNote). */
(function (root) {
  "use strict";
  root.I18N_HOST = {
    "bukki-kucko": {
      en: {
        "Erdőszéli porta a Bükk lábánál, három külön lakóegységgel: kis ház dézsával, apartman jakuzzival és egy tornácos szoba. Reggel csak a madarak.":
          "A homestead at the edge of the forest at the foot of the Bükk hills, with three separate units: a little house with a hot tub, an apartment with a jacuzzi and a porch room. In the morning, only the birds.",
        "A portát a nagyszülőktől örököltük, és öt éve újítottuk fel: megmaradt a vályogfal, a gerendás mennyezet és a cserépkályha, a kert végébe pedig felépült a kis erdei ház.":
          "We inherited the homestead from our grandparents and renovated it five years ago: the adobe walls, the beamed ceiling and the tiled stove were kept, and the little forest house was built at the end of the garden.",
        "A Szalajka-völgy autóval tíz perc, a Bél-kő és az Istállós-kő túraútvonalai a kapu elől indulnak. Este a kertben lehet bográcsozni, az erdei ház dézsáját kérésre befűtjük.":
          "The Szalajka Valley is ten minutes by car, and the hiking trails to Bél-kő and Istállós-kő start right at the gate. In the evening you can cook goulash over the fire in the garden; we heat the forest house's hot tub on request.",
        "Három lakóegységünk van, mindegyik saját bejárattal, saját árral és saját naptárral. Nagyobb társaság egyszerre többet is lefoglalhat, egy foglalásban. A kulcsot személyesen adjuk át.":
          "We have three units, each with its own entrance, its own price and its own calendar. A larger group can book several of them at once, in one booking. We hand over the key in person.",
        "Erdőszéli porta három lakóegységgel: kis ház dézsával, jakuzzis apartman és tornácos szoba, a Szalajka-völgy közelében.":
          "A forest-edge homestead with three units: a little house with a hot tub, an apartment with a jacuzzi and a porch room, near the Szalajka Valley.",
        "Erdei ház": "Forest house",
        "Különálló kis ház a kert végében": "Detached little house at the end of the garden",
        "Különálló kis ház két hálószobával, kandallóval és saját fűtött dézsával a kert végében. Kisállattal is jöhettek.":
          "Detached little house with two bedrooms, a fireplace and its own heated hot tub at the end of the garden. Pets are welcome.",
        "franciaágy + 2 különálló ágy, pótágy a nappaliban": "double bed + 2 single beds, extra bed in the living room",
        "Patak-apartman": "Brook apartment",
        "Apartman a főépület patak felőli oldalán": "Apartment on the brook side of the main building",
        "Hálószoba és külön nappali kanapéággyal, felszerelt konyha és jakuzzi a fürdőben. Kisállatot ide nem fogadunk.":
          "Bedroom and a separate living room with a sofa bed, a fitted kitchen and a jacuzzi in the bathroom. No pets in this unit.",
        "franciaágy + kanapéágy a nappaliban": "double bed + sofa bed in the living room",
        "Tornácos szoba": "Porch room",
        "Stúdió a tornác felől": "Studio off the porch",
        "Kétszemélyes stúdió saját fürdővel és teakonyhával, ajtaja küszöb nélkül a tornácra nyílik. A legolcsóbb egységünk, babaágy kérhető.":
          "Studio for two with its own bathroom and kitchenette; its door opens step-free onto the porch. Our most affordable unit; a baby cot is available on request.",
        "franciaágy, babaágy kérésre": "double bed, baby cot on request",
        "Fűtött dézsa egy estére": "Heated hot tub for one evening",
        "Bekészített tűzifa a kandallóhoz": "Firewood ready for the fireplace",
        "Késői távozás 14 óráig": "Late check-out until 2 pm",
        "Babaágy és etetőszék": "Baby cot and high chair",
        "ingyenes, de jelezd előre": "free, but please let us know in advance"
      },
      de: {
        "Erdőszéli porta a Bükk lábánál, három külön lakóegységgel: kis ház dézsával, apartman jakuzzival és egy tornácos szoba. Reggel csak a madarak.":
          "Ein Hof am Waldrand am Fuß des Bükk-Gebirges mit drei getrennten Wohneinheiten: ein kleines Haus mit Badezuber, ein Apartment mit Whirlpool und ein Zimmer mit Veranda. Morgens hörst du nur die Vögel.",
        "A portát a nagyszülőktől örököltük, és öt éve újítottuk fel: megmaradt a vályogfal, a gerendás mennyezet és a cserépkályha, a kert végébe pedig felépült a kis erdei ház.":
          "Den Hof haben wir von unseren Großeltern geerbt und vor fünf Jahren renoviert: Die Lehmwände, die Balkendecke und der Kachelofen sind geblieben, und am Ende des Gartens entstand das kleine Waldhaus.",
        "A Szalajka-völgy autóval tíz perc, a Bél-kő és az Istállós-kő túraútvonalai a kapu elől indulnak. Este a kertben lehet bográcsozni, az erdei ház dézsáját kérésre befűtjük.":
          "Das Szalajka-Tal ist mit dem Auto zehn Minuten entfernt, die Wanderwege zum Bél-kő und zum Istállós-kő beginnen direkt am Tor. Abends kannst du im Garten im Kessel kochen; den Badezuber des Waldhauses heizen wir auf Wunsch an.",
        "Három lakóegységünk van, mindegyik saját bejárattal, saját árral és saját naptárral. Nagyobb társaság egyszerre többet is lefoglalhat, egy foglalásban. A kulcsot személyesen adjuk át.":
          "Wir haben drei Wohneinheiten, jede mit eigenem Eingang, eigenem Preis und eigenem Kalender. Größere Gruppen können mehrere zugleich in einer Buchung reservieren. Den Schlüssel übergeben wir persönlich.",
        "Erdőszéli porta három lakóegységgel: kis ház dézsával, jakuzzis apartman és tornácos szoba, a Szalajka-völgy közelében.":
          "Hof am Waldrand mit drei Wohneinheiten: kleines Haus mit Badezuber, Apartment mit Whirlpool und Zimmer mit Veranda, nahe dem Szalajka-Tal.",
        "Erdei ház": "Waldhaus",
        "Különálló kis ház a kert végében": "Freistehendes kleines Haus am Ende des Gartens",
        "Különálló kis ház két hálószobával, kandallóval és saját fűtött dézsával a kert végében. Kisállattal is jöhettek.":
          "Freistehendes kleines Haus mit zwei Schlafzimmern, Kamin und eigenem beheiztem Badezuber am Ende des Gartens. Haustiere sind willkommen.",
        "franciaágy + 2 különálló ágy, pótágy a nappaliban": "Doppelbett + 2 Einzelbetten, Zustellbett im Wohnzimmer",
        "Patak-apartman": "Bach-Apartment",
        "Apartman a főépület patak felőli oldalán": "Apartment auf der Bachseite des Haupthauses",
        "Hálószoba és külön nappali kanapéággyal, felszerelt konyha és jakuzzi a fürdőben. Kisállatot ide nem fogadunk.":
          "Schlafzimmer und separates Wohnzimmer mit Schlafsofa, ausgestattete Küche und Whirlpool im Bad. Haustiere sind hier nicht erlaubt.",
        "franciaágy + kanapéágy a nappaliban": "Doppelbett + Schlafsofa im Wohnzimmer",
        "Tornácos szoba": "Verandazimmer",
        "Stúdió a tornác felől": "Studio zur Veranda hin",
        "Kétszemélyes stúdió saját fürdővel és teakonyhával, ajtaja küszöb nélkül a tornácra nyílik. A legolcsóbb egységünk, babaágy kérhető.":
          "Studio für zwei mit eigenem Bad und Teeküche; die Tür öffnet sich schwellenlos zur Veranda. Unsere günstigste Einheit, Babybett auf Anfrage.",
        "franciaágy, babaágy kérésre": "Doppelbett, Babybett auf Anfrage",
        "Fűtött dézsa egy estére": "Beheizter Badezuber für einen Abend",
        "Bekészített tűzifa a kandallóhoz": "Bereitgelegtes Brennholz für den Kamin",
        "Késői távozás 14 óráig": "Später Check-out bis 14 Uhr",
        "Babaágy és etetőszék": "Babybett und Hochstuhl",
        "ingyenes, de jelezd előre": "kostenlos, aber bitte vorher Bescheid geben"
      }
    },
    "somfa-lak": {
      en: {
        "Kis faház közvetlenül az erdő mellett, finn szaunával, merülőmedencével és fatüzelésű dézsával. Pároknak ideális, csak felnőtteket fogadunk. Saját parkoló nincs, az autó a falu parkolójában marad.":
          "A small wooden cabin right next to the forest, with a Finnish sauna, a plunge pool and a wood-fired hot tub. Ideal for couples; adults only. There is no private parking, the car stays in the village car park.",
        "A házat egyben adjuk ki, egyszerre csak egy társaság van nálunk. Érkezéskor személyesen fogadunk, és szívesen adunk helyi tippeket.":
          "We rent out the house as a whole, so only one group stays with us at a time. We welcome you in person on arrival and are happy to share local tips.",
        "A teljes ház": "The whole house",
        "A házat egyben adjuk ki": "The house is rented as a whole",
        "Fűtött dézsa egy estére": "Heated hot tub for one evening",
        "Bekészített tűzifa a kandallóhoz": "Firewood ready for the fireplace",
        "Késői távozás 14 óráig": "Late check-out until 2 pm"
      },
      de: {
        "Kis faház közvetlenül az erdő mellett, finn szaunával, merülőmedencével és fatüzelésű dézsával. Pároknak ideális, csak felnőtteket fogadunk. Saját parkoló nincs, az autó a falu parkolójában marad.":
          "Kleines Holzhaus direkt am Wald, mit finnischer Sauna, Tauchbecken und holzbeheiztem Badezuber. Ideal für Paare, nur für Erwachsene. Es gibt keinen eigenen Parkplatz, das Auto bleibt auf dem Dorfparkplatz.",
        "A házat egyben adjuk ki, egyszerre csak egy társaság van nálunk. Érkezéskor személyesen fogadunk, és szívesen adunk helyi tippeket.":
          "Wir vermieten das Haus nur als Ganzes, es ist also immer nur eine Gruppe bei uns. Bei der Ankunft empfangen wir dich persönlich und geben gern Tipps für die Gegend.",
        "A teljes ház": "Das ganze Haus",
        "A házat egyben adjuk ki": "Das Haus wird nur als Ganzes vermietet",
        "Fűtött dézsa egy estére": "Beheizter Badezuber für einen Abend",
        "Bekészített tűzifa a kandallóhoz": "Bereitgelegtes Brennholz für den Kamin",
        "Késői távozás 14 óráig": "Später Check-out bis 14 Uhr"
      }
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
