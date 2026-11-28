# Recherche Kulturgruppe blattsalat (W0-Probelauf, Issue #184)

Stand 12.11.2026 · Rechercheur blattsalat · Arten `lactuca_sativa` (Kulturform Schnitt, DWC 2.3), `valerianella_locusta` (Kopf, Kratky belüftet 3.1, Direktsaat) · zusätzlich Standardprofil (`ph`, `wassertemp`, `licht_h`).

## Suchweg (Stichworte)

- Cornell CEA Hydroponic Lettuce Handbook (Kopie bei Haifa; Text mit pdftotext gelesen), Cornell-Artikel GPN 2016 «Growing Hydroponic Leafy Greens».
- Merkblätter der Beratung: Oklahoma State HLA-6722, Tennessee/Florida W 844-B, Kentucky CCD-CP-63, Purdue HO-309-W, Florida HS1258, USask «Hydroponic Leafy Greens», Virginia Tech SPES-464, UNH «Hydroponics at Home».
- Keimung Salat: Scientia Agricola 2003 (Thermoinhibition), Kentucky CCD-CP-63 (Lichtkeimer).
- BBCH: JKI-Monografie 2018 (deutsch und englisch) heruntergeladen, Text der Artenkapitel wegen Schriftkodierung nicht lesbar; deshalb 2. Auflage 2001 (BBA, Vorgängerin des JKI) als Quelle, Kapitel «Leaf vegetables (not forming heads)», PDF S. 122 bis 124.
- Nüsslisalat: Plants 2023 (Floating, Steinwolle-Plugs, Kontroll-Nährlösung), Acta Hort 644 (2004), 659 (2004), 807 (2009), 1142 (2016), 267 (1990), Rivista di Agraria 2018; Suche deutsch, italienisch, kroatisch nach pH/EC-Tabellen für Floating.
- Mehrfachschnitt Salat: Agronomy 2020 und 2021 (Floating, zwei Schnitte); Volltext bei MDPI für das Werkzeug gesperrt, nur Titel verwendet.
- Standardprofil: Virginia Tech SPES-464 (pH), Bluelab (Lösungstemperatur), UNH (Lichtstunden).
- GBIF-API für `gbif_key` und deutsche Namen.

## Verworfene oder nicht verwendete Quellen

| Quelle | Grund |
|---|---|
| scaleandstem.pages.dev (Mâche, pH 6–7, EC 1–1.6) | Seite ohne erkennbare Quelle, vermutlich KI-Text |
| hydrogreenspace.pages.dev, home-hydroponics-systems-uk.pages.dev, my-niche-site (vercel) | Seiten ohne erkennbare Quelle |
| nidopro.com, agrowtronics.com, fifthseasongardening.com, toledoindoorgarden.com | Praxisseiten ohne belegte Herkunft der Werte; im Probelauf nicht nötig |
| gardenmyths.com, gardenbetty.com, Reddit | Garten bzw. Forum, nicht hydroponisch |
| SFA Singapur 2025 (Nutrient Management) | nur asiatische Blattgemüse, kein Salat |
| Acta Hort 807 (2009), 1142 (2016) | Abstract ohne Zahlen zu pH, EC oder Dauer |
| Johnny's Seeds (Mâche «Trophy» hydroponisch geeignet) | Katalog einer anderen Sorte, keine Saatmenge |
| Agronomy 2020 (10(9) 1358, zwei Schnitte Salad Bowl) | Volltext nicht abrufbar; nur 2021er Titel als Beleg für Mehrfachernte verwendet |
| USask «pH of 5 to 7 is sufficient to grow greens» | Band 2.0 und unter 5.2; nicht artbezogen genug für `lactuca_sativa`, nicht als Kandidat aufgenommen |
| Virginia Tech «Many leafy greens perform well at EC 1.2 to 2.0» | nicht artbezogen; für das Standardprofil ist EC nicht erlaubt |
| JKI BBCH-Monografie 2018 (PDF) | Text der Kapitel nicht extrahierbar; ersetzt durch Ausgabe 2001 |

## Hinweise für den Koordinator

- `system_quelle = keine` steht bei allgemeinen Hydroponik-Quellen ohne genanntes System (Oklahoma State, Bluelab, UNH); die Aufzählung `system` kennt keinen Wert «Hydroponik allgemein». Der Methodenprüfer sollte das nicht als «nicht hydroponisch» lesen; die Fundstelle sagt es jeweils.
- BBCH für Nüsslisalat: Die Monografie nennt Valerianella nicht; übertragen über Fussnote 1 (Arten mit Rosettenwuchs) der Skala «Leaf vegetables (not forming heads)».
- Phasengrenzen BBCH (eigene Zuordnung aus der Skala): Keimung 00–09, Anzucht 10–13 (Umsetzen bei 3 bis 4 Laubblättern nach Cornell GPN), Wachstum 14–49.
- Keimtemperatur Salat (Scientia Agricola) und Nüsslisalat (Acta Hort 267) stammen aus Keimungsstudien ohne Hydroponik; die Grundregel 9.1 schliesst Nicht-Hydroponik für die Keimtemperatur nicht aus. Evidenzklasse B1 gesetzt, weil «A» eine hydroponische Messung verlangt.
- Saatempfehlung Salat: beide Quellen nennen genau einen Samen je Würfel; `obergrenze_samen = 1` folgt daraus (keine höhere Zahl genannt).
- `ernte_ab_d` Nüsslisalat: #1 (40) zählt ab Saat (Saat direkt in schwimmende Schalen), #2 (29) ab Umsetzen.
- Die Kandidaten für EC und pH des Nüsslisalats (Plants 2023) gelten für die Phase Wachstum im Floating; die Lösung hatte EC 2.47 und pH 5.6 als Einzelwerte (offen).

## Lückenliste (Klasse D, keine Zeile angelegt)

| Art | Phase | Grösse oder Feld | Bemerkung |
|---|---|---|---|
| lactuca_sativa | keimung | dauer | nur offen: Einzelwert Tag 2 (Cornell), 24 bis 48 h (W 844-B) |
| lactuca_sativa | anzucht | dauer | nur offen (Einzelwerte, Bereiche ohne typ, Wochen) |
| lactuca_sativa | wachstum | dauer | nur offen (Einzelwerte 24 und 48 Tage) |
| lactuca_sativa | wachstum | licht_h | kein Hydroponik-Wert für die Wachstumsphase |
| lactuca_sativa | wachstum | wassertemp | nur offen (Cornell-Stellwerte 24/25/26 °C) |
| lactuca_sativa | anzucht | wassertemp | kein Wert |
| lactuca_sativa | – | ak schnitt: ernte_ab_d, ernteintervall_d, schnitte_max, kulturdauer_typisch_d, kulturdauer_max_d, entspitzen | kein hydroponischer Wert für Mehrfachschnitt gefunden (Agronomy 2020/2021 nicht lesbar) |
| lactuca_sativa | – | systemeignung, photoperiode, pythium, schossen_handlung, standard_keimfaehigkeit, kulturform_vorgabe, wuchshoehe_max_mm | im Probelauf nicht belegt |
| lactuca_sativa | – | kulturformen_erlaubt: keimling | keine hydroponische Quelle für Salat-Microgreens gesucht |
| valerianella_locusta | keimung | dauer, keimart | kein Wert (Keimart auch nicht aus Fachliteratur) |
| valerianella_locusta | keimung | keimtemp | nur offen (5–20 °C, Optimum 15–20 °C ohne typ) |
| valerianella_locusta | anzucht | dauer | nur offen (22 Tage ab Saat inkl. Keimung) |
| valerianella_locusta | anzucht | bbch, wechselmerkmal | keine Quelle für das Ende der Anzucht (Blattzahl beim Umsetzen) |
| valerianella_locusta | anzucht | ph, ec | kein Hydroponik-Wert |
| valerianella_locusta | wachstum | dauer, ph, ec | nur offen (Einzelwerte Plants 2023; EC 2.47 über 2.0) |
| valerianella_locusta | wachstum | bbch | abhängig von der fehlenden Anzucht-Grenze |
| valerianella_locusta | keimung bis wachstum | licht_h, wassertemp | kein Hydroponik-Wert |
| valerianella_locusta | – | Saatempfehlung kopf (Samen je Schwamm, Pflanzen stehen lassen) | keine Quelle nennt Samen je Würfel oder Zelle (Saatmenge D) |
| valerianella_locusta | – | systemeignung (Kratky), liter_je_pflanze, schossen_handlung, photoperiode, umsetzen_ab_d/bis_d | nicht belegt |
| standard | keimung | ph, wassertemp, licht_h | keine allgemeine Quelle für die Keimung im Würfel |
| standard | wachstum | ph #2, wassertemp #2 | nur offen (UNH pH 5.5–7.0 zu breit; Oklahoma State in °F) |

## Runde 2 (Issue #188, 12.11.2026)

### Suchweg (Stichworte)

- frankiesgarten.de (Entscheid 0018, Klasse C): Seite «Salat in Hydroponik», FAQ, «Keimtemperaturen und Keimdauer», Übersicht Gemüseanbau. Keine Seite zu Feldsalat, Babyleaf oder Microgreens (Übersicht geprüft; Websuche ohne Treffer).
- Cornell GPN 2016 neu gelesen (PDF mit pdftotext): Kopfsalat 35 Tage ab Saat, 24 Tage ab Umsetzen; Abschnitt Baby Leaf Greens (6 bis 12 Samen je Zelle, Versuch 'Outredgeous' 3 Tage Keimung plus 10 Tage DWC).
- University of Hawaii CTAHR VC-1 (2010, Kratky-Verfahren für Salat): pH, EC, Anzucht 1 bis 3 Wochen, Ernte 4 bis 6 Wochen nach Umsetzen, ein bis zwei Samen je Zelle.
- Nüsslisalat: Plants 2023 Volltext über Europe PMC (PMC10097257) für Saat, Umsetzen und Ernte; Acta Hort 644 (Abstract), Acta Hort 1377 (Abstract), Rivista di Agraria 2018; Suchen italienisch (floating, alveolo, semi per foro) und englisch (mâche hydroponic rockwool).

### Hinweise für den Koordinator

- `system_quelle` der Salat-Seite von frankiesgarten.de: Keimung im Schaumstoffwürfel = `substrat_inert`; Anzucht in der «Station» mit Luftsprudler Tag und Nacht = `dwc`; Wachstum im HydroFlex Tower (Intervallpumpe 5 min an, 30 min aus, Wurzeln hängen frei) = `nft` als nächster Wert der Aufzählung (A). `umgebung_quelle = indoor_led`, weil die Seite Werte für «Licht drinnen» mit Pflanzenlampe nennt (A).
- Die EC-Werte von frankiesgarten.de stehen in der Tabelle ohne Einheit; die FAQ derselben Seite nennt mS/cm. `ec_basis = unbekannt`. Die Kurzzitate der Dünge-Tabelle (anzucht.ec #3, wachstum.ec #6) sind aus Tabellenzellen zusammengesetzt («…»); der Quellenprüfer möge sie durch den Zellentext ersetzen.
- `kulturdauer_typisch_d` als Summe aus derselben Quelle: Salat Babyleaf 13 = 3 Tage Keimung plus 10 Tage DWC (GPN); Nüsslisalat Kopf 51 = 22 Tage bis Umsetzen plus 29 Tage bis Ernte (Plants 2023, Saat 15.9., Ernte 5.11.2021). Rechnung jeweils in `fundstelle`.
- Babyleaf Salat (GPN): Der Versuch lief in Speedling-Schalen mit Torf/Perlit, schwimmend im DWC; die Methodenprüfung hat in Runde 1 ein gleiches Substrat beim Nüsslisalat verworfen (Acta Hort 659). Die Werte stehen trotzdem als Kandidaten, weil die Wachstumsphase im DWC lief; Entscheid beim Lead.
- `systemeignung` Salat: #1 `kratky` (CTAHR VC-1), #2 `dwc` (GPN); zusammen sprechen sie für `beide`, eine einzelne Quelle mit beiden Systemen fehlt.
- `kulturformen_erlaubt` Salat: #1 (HS1258) nennt alle drei Formen, #2 (GPN) nur `kopf;babyleaf`. Nüsslisalat: #1 `kopf` (Plants 2023), #2 `babyleaf` (Rivista 2018); zusammen `kopf;babyleaf` wie Entscheid 0018.
- `kulturform_vorgabe`: keine Quelle legt eine Vorgabe fest; die Kandidaten belegen nur die Nutzung der Form (Salat `schnitt` mit HS1258, Nüsslisalat `kopf` mit Plants 2023), die Wahl folgt Entscheid 0018.
- `umsetzen_ab_d` Nüsslisalat 22 (Plants 2023) ist ein einzelner Umsetztag; `umsetzen_bis_d` nicht angelegt.
- Saatempfehlung Salat Kopf: frankiesgarten.de (Schaumstoffwürfel, B) neu; Schnitt #3 als Analogie über Pflücksalat (C). CTAHR VC-1 («one or two seeds») und GPN Babyleaf («six to 12 depending on crop») in `saatempfehlung_offen.csv`.

### Verworfene oder nicht verwendete Quellen (Runde 2)

| Quelle | Grund |
|---|---|
| sites.google.com/view/ukybaehydroponics (Capstone-Projekt, Salat in NFT, zwei Samen je Steinwollwürfel, Umsetzen nach 1 bis 2 Wochen) | Projektseite von Studierenden ohne Herkunft der Werte, keine Organisation genannt |
| LWG Bayern, Faltblatt «Salatkultur im Wasserbeet» (2018) | DWC beschrieben, aber keine Zahlen zu pH, EC, Dauer oder Saat |
| Acta Hort 1377 (2023, Valerianella, Gaswechsel) | Abstract ohne pH, EC, Dauer oder Saatmenge |
| Johnny's Seeds, West Coast Seeds, MIgardener, True Leaf Market (Mâche) | Katalog bzw. Erde; Keimdauer 7 bis 21 Tage gilt für Erde, nicht für Sollwerte |
| frankiesgarten.de FAQ «Wie viele Samen kommen in einen Würfel?» | Frage ohne Antwort auf der FAQ-Seite; Antwort nur auf der Salat-Seite (verwendet) |
| Agronomy 2020 und 2021 (Mehrfachschnitt) | Volltext weiter nicht abrufbar; kein Ernteintervall und keine Schnittzahl |

### Lückenliste nach Runde 2 (Klasse D, keine Zeile angelegt)

| Art | Phase | Grösse oder Feld | Bemerkung |
|---|---|---|---|
| lactuca_sativa | keimung | dauer | weiter nur offen: Einzelwerte «etwa 3 Tage» (frankiesgarten.de, zwei Seiten), 24 h (GPN); keine Quelle mit min, typ, max |
| lactuca_sativa | anzucht | dauer | nur offen (neu VC-1 «1-3 weeks», Bereich ohne typ) |
| lactuca_sativa | wachstum | dauer | nur offen (neu 4 bis 6 Wochen, frankiesgarten.de und VC-1) |
| lactuca_sativa | keimung | wassertemp | kein Wert (Keimung ohne Nährlösung) |
| lactuca_sativa | – | name_de, kulturgruppe_id | GBIF nennt «Salat» und die Kulturgruppe nicht; Stammfelder legt der Koordinator nach 4.3.1 und 4.2.1 fest |
| lactuca_sativa | – | standard_keimfaehigkeit, samentyp | keine Hydroponik-Quelle |
| lactuca_sativa | – | ak schnitt: ernte_ab_d, kulturdauer_typisch_d, ernteintervall_d, schnitte_max | kein Wert (frankiesgarten.de nennt keinen Erntetakt) |
| lactuca_sativa | – | ak babyleaf: ernteart | kein Wert |
| lactuca_sativa | – | Saatempfehlung babyleaf | nur offen (GPN 6 bis 12, nicht artbezogen) |
| valerianella_locusta | keimung | dauer, keimart | kein Hydroponik-Wert (frankiesgarten.de: Keimtyp «siehe Tüte») |
| valerianella_locusta | keimung | keimtemp | nur offen (neu frankiesgarten.de 15 bis 18 °C ohne typ) |
| valerianella_locusta | anzucht | dauer | nur offen (Plants 2023: 22 Tage ab Saat inkl. Keimung) |
| valerianella_locusta | anzucht | bbch, wechselmerkmal, ph, ec | keine Quelle (Plants 2023 nennt keine Blattzahl beim Umsetzen und keine Anzucht-Lösung) |
| valerianella_locusta | wachstum | dauer, ph, ec | nur offen (Einzelwerte Plants 2023) |
| valerianella_locusta | wachstum | bbch | abhängig von der fehlenden Anzucht-Grenze |
| valerianella_locusta | alle | licht_h, wassertemp | kein Hydroponik-Wert |
| valerianella_locusta | – | umsetzen_bis_d, standard_keimfaehigkeit, samentyp | nicht belegt |
| valerianella_locusta | – | ak babyleaf: ernte_ab_d, ernteart | nicht belegt |
| valerianella_locusta | – | Saatempfehlung kopf und babyleaf | keine Quelle nennt Samen je Würfel oder Zelle (Saatmenge D, Lead nach Entscheid 0018) |

## Runde 3 (12.11.2026, gezielte Pflichtlücken)

### Suchweg

- frankiesgarten.de: Keimtabelle (Feldsalat nur Zusatztabelle ohne Keimdauer, Keimtyp «siehe Tüte»), Sitemap, Seite «EC-Wert» (kein Feldsalat); keine eigene Feldsalat-Seite gefunden.
- Feldsalat: «lamb's lettuce/corn salad floating system pH EC», «Valerianella locusta hydroponic rockwool», «Feldsalat Hydroponik Steinwolle»; Plants 2023 (PMC) erneut auf Samen je Würfel und Anzucht-Lösung geprüft (nicht genannt).
- Salat: «hydroponic lettuce rockwool germinate days transplant»; Alabama ANR-2954, UF/IFAS HS1488 und Rutgers «Lettuce Production» (Floating Hydroponics Greenhouse) ausgewertet.

### Neue Kandidaten (alle in `profilwert_offen.csv`)

| Kandidat | Wert | Quelle | Grund |
|---|---|---|---|
| pw.valerianella_locusta.anzucht.ph#1, wachstum.ph#2 | pH 6 | Acta Hort 242 (1989), PUR-Matten mit fliessender Lösung, Direktsaat | Einzelwert |
| pw.valerianella_locusta.anzucht.ec#1, wachstum.ec#2 | about 1,4 mS/cm | dieselbe | Einzelwert, ec_basis unbekannt |
| pw.lactuca_sativa.keimung.dauer#6 | 3-4 Tage | ANR-2954 Table 2 | Bereich ohne typ |
| pw.lactuca_sativa.anzucht.dauer#6 | 2 weeks old | ANR-2954 | Wochen ab Saat, Einzelwert |
| pw.lactuca_sativa.anzucht.dauer#7, #8 | one to three weeks; about two to three weeks old | HS1488 | Wochen ab Saat, Bereich ohne typ |
| pw.lactuca_sativa.anzucht.dauer#9 | After 12 days | Rutgers | Tage ab Saat ohne Keimdauer derselben Quelle |

Hinweis: ANR-2954 Table 2 gilt allgemein für Jungpflanzen im Gewächshaus; die Sämlinge stehen laut Abschnitt Lettuce in 1-inch Oasis-Würfeln. HS1488 nennt zudem «one to two seeds per grow cube» für Salat (nicht beauftragt, nicht angelegt).

### Verworfen

| Quelle | Grund |
|---|---|
| Hochschule Bochum, «Aussaatanleitung - Feldsalat» (THALES) | Erde und Freiland |
| Horticulturae 11(9) 1076 (2025, Valerianella in Perlit), Biol. Life Sci. Forum 26 (Valerianella im Vertical Farm, Ebbe-Flut, Steinwolle), Iacuzzo et al. (Floating, Fe und Sulfat), J Sci Food Agric (hydroponisch vs. Erde, Feldsalat), Appl. Therm. Eng. 2014 | Volltext nicht abrufbar (403); Werte aus Suchauszügen nicht wörtlich prüfbar, daher keine Kandidaten |
| Haifa «Hydroponic Lettuce Handbook» | Abruf gescheitert (TLS) |
| hortamericas.com «Hydroponic Lettuce Production in Phenolic Foam» | 404 |
| Uni Halle, Bachelorarbeit (Feldsalat) | Bot-Sperre, Inhalt nicht prüfbar |
| scaleandstem.pages.dev, freshroot.pages.dev, plantiary.com | Seiten ohne erkennbare Quelle |

### Lückenliste nach Runde 3 (Klasse D)

| Art | Phase | Grösse oder Feld | Bemerkung |
|---|---|---|---|
| valerianella_locusta | keimung | dauer, keimart | weiter kein Hydroponik-Wert |
| valerianella_locusta | anzucht | ph, ec | nur offen (Einzelwerte Acta Hort 242, Direktsaat ohne getrennte Anzucht) |
| valerianella_locusta | anzucht | bbch, wechselmerkmal | keine Quelle |
| valerianella_locusta | wachstum | ph, ec als Band | nur offen (Einzelwerte Plants 2023 und Acta Hort 242) |
| valerianella_locusta | – | Saatempfehlung kopf, babyleaf | keine Quelle mit Samen je Würfel (Saatmenge D) |
| lactuca_sativa | keimung | dauer mit min, typ, max | nur offen (neu ANR-2954 3-4 Tage ohne typ) |
| lactuca_sativa | anzucht | dauer | nur offen (neu ANR-2954, HS1488, Rutgers; alle ab Saat oder in Wochen) |

## Runde 6 (12.11.2026, nur Nüsslisalat keimung.dauer)

### Suchweg

- «mâche corn salad hydroponic days to germinate Rise Gardens/Gardyn/AeroGarden»; «Valerianella locusta hydroponic rockwool/stone wool/foam days after sowing germination»; «Feldsalat Hydroponik keimt nach Tagen Steinwolle/Anzuchtschwamm/Kratky».

### Ergebnis

- Kein Kandidat. Treffer nur Saatgutkataloge (Johnny's, Fedco, Renee's, Baker Creek, MIgardener: Keimdauer für Erde bzw. Freiland), scaleandstem.pages.dev (ohne erkennbare Quelle), Plants 2023 (MDPI, gesperrt; Keimdauer ohnehin nicht genannt), KTBL-Arbeitsblatt und Uni-Halle-Bachelorarbeit (bereits in Runde 3 verworfen bzw. ohne Feldsalat-Keimdauer im Auszug).

### Lückenliste nach Runde 6

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | keimung | dauer | weiter Klasse D |

## Runde 7 (12.11.2026): Nüsslisalat keimung.dauer und anzucht.dauer

### Suchweg

- frankiesgarten.de: Übersicht `anleitungen/gemueseanbau/` und Sitemap erneut; weiterhin keine Feldsalat-Seite.
- Fork Farms Help Center (`farmative.forkfarms.com/help/plant-guides`, `seed-varieties`): nur Salat, Kräuter, Blüten, Mini-Gurke, -Paprika, -Tomate; kein Feldsalat.
- Websuche «lamb's lettuce Valerianella floating system seedlings emergence days after sowing», «corn salad … germination chamber days»; Horticulture Journal 85(2) 2016 (Floating-Pilotanlage, J-STAGE Volltext).
- Europe PMC (Volltextsuche Valerianella/lamb's lettuce/corn salad mit hydroponic/floating/soilless, Open Access): PMC8706042, PMC10818939, PMC7831921, PMC10457958, PMC12430617, PMC13523218 nach Keim- und Umsetzangaben durchsucht.

### Neue Kandidaten

- profilwert_offen: pw.valerianella_locusta.anzucht.dauer#2 «Fourteen-day-old plants … transferred to 5-liter pots with a nutrient solution» (Plants 10(12) 2733, 2021; Saat in Perlit mit halbstarker Nährlösung, Gewächshaus; Klasse A). Grund: Einzelwert ab Saat, Keimdauer nicht in derselben Quelle.
- quelle: plants-valerianella-selen-2021 (peer_review; `anbaumethode = dwc` (A): Töpfe mit Nährlösung, Belüftung nicht genannt).
- Hinweis, nicht beauftragt: dieselbe Quelle nennt pH 5.6 ± 0.1 und EC 2.1 ± 0.1 dS/m für die Topf-Phase (Wachstum) und Ernte 38, 52 und 66 Tage ab Saat.

### Verworfen

| Quelle | Grund |
|---|---|
| Plants 13(2) 165 (2024, PMC10818939, Röntgen-Priming Valerianella) | Keimung auf Filterpapier in Petrischalen (Keimtest mit 1 mm Radikula, kein Auflaufen im Hydrosystem); Keimzeit nur als Abbildung, Text nennt «100% seed germination within 12 days» für beide Arten zusammen |
| Foods 10(1) 2021 (PMC7831921, Valerianella im Floating, Gewächshaus) | nur «Thirty days after transplanting» (Wachstum, nicht beauftragt); keine Keim- oder Anzuchtdauer |
| Horticulture Journal 85(2) 2016 (Floating-Pilotanlage Babyleaf) | Direktsaat in Styropor-Schalen, keine Keim- oder Umsetztage für Feldsalat |
| PMC10457958, PMC12430617, PMC13523218 | keine Keim- oder Umsetzangaben für Feldsalat im Hydrosystem |
| Fork Farms, frankiesgarten.de | keine Feldsalat-Seite |

### Lückenliste nach Runde 7

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | keimung | dauer | weiter Klasse D (keine Hydroponik-Quelle mit Keimdauer) |
| valerianella_locusta | anzucht | dauer | nur offen (#1 22 Tage ab Saat, #2 14 Tage ab Saat; beide ohne Keimdauer derselben Quelle) |

## Runde 8 (13.11.2026): Nüsslisalat keimung.dauer und anzucht.dauer

### Suchweg

- Websuche «lamb's lettuce Valerianella hydroponic seedlings emergence days rockwool floating transplanted», «corn salad floating system nursery days after sowing», «Valerianella locusta … germination chamber / seedlings emerged … NFT», «Elixir lamb's lettuce vertical farm ebb-and-flow rockwool after germination», deutsch «Feldsalat Hydroponik Steinwolle Tage nach der Aussaat».
- Europe PMC (Volltext, Open Access) Valerianella/lamb's lettuce/corn salad/mache mit hydroponic/floating/soilless/rockwool/vertical farm: PMC9654129, PMC9855646, PMC10084971, PMC10097257, PMC8549008, PMC13577782 durchsucht.
- Horticulture Journal 85(2) 2016 als PDF (J-STAGE) erneut, Tabelle 1 gelesen.
- ISHS Acta Hort. 242_38 (PUR-Matten 1989) und 1164_5 (Bioseedling 2017), SARE «Leafy Greens Hydroponic» (2022), Johnny's Hydroponics Information Guide.
- Biol. Life Sci. Forum 26, 10 (2023): mdpi.com und sciforum HTTP 403, PDF über `mdpi-res.com` (HTTP 200) gelesen.

### Neuer Kandidat (offen)

| zeile_id | Quelle | Wert wörtlich | grund |
|---|---|---|---|
| pw.valerianella_locusta.anzucht.dauer#3 | blsf-valerianella-vertikalfarm-2023 (A, Vertical Farm mit LED, Ebbe-Flut, Steinwolle; Proceedings-Beitrag) | «transferred in the VF on rockwool 14 days after germination» | Einzelwert; «germination» statt Auflaufen, Anzuchtort vor dem Umsetzen nicht genannt |

Hinweis für die Methodenprüfung: Erster Fund mit Bezug ab Keimung statt ab Saat. Klasse A gesetzt, weil Konferenzbeitrag mit Begutachtung im MDPI-Proceedings-Format (A); falls die Prüfung Proceedings nicht als begutachtet zählt, B1. Dieselbe Quelle nennt pH 5.6 und 16 h Licht in der Vertical Farm (nicht beauftragt).

### Verworfen in Runde 8

| Quelle | Grund |
|---|---|
| Horticulture Journal 85(2) 2016, Tabelle 1 «From sowing to flotation (days)» 15 (Frühling) bzw. 9 (Spätfrühling) für Valerianella olitoria | Torfsubstrat (Neuhaus Huminsubstrat N17) mit Überkopfbewässerung im Anzuchthaus, also nicht hydroponisch; zudem ab Saat einschliesslich Keimung |
| Notulae Bot. Horti Agrobot. 52(2) 2024 (Hydroponik vs. Erde, Salz) | Artikelseite HTTP 403; Abstract ohne Keim- oder Umsetztage |
| ISHS 242_38 (PUR-Matten, 1989) | vorgekeimtes Saatgut, nur «ready for harvesting after about 60 days» |
| ISHS 1164_5 (Bioseedling 2017) | Saatgutqualität, ökologischer Anbau, keine Hydroponik-Zeiten |
| PMC9855646 (Baby-Leaf im Floating) | nur «48 h in the dark» nach Saat und Baby-Leaf «five/six weeks after sowing», kein Auflaufen oder Umsetzen |
| PMC10084971 | Erde bzw. Direktsaat, Gewächshaus und Freiland |
| PMC9654129, PMC8549008, PMC13577782 | keine Valerianella-Keim- oder Umsetztage im Hydrosystem |
| SARE Leafy Greens Hydroponic 2022, Johnny's Hydroponics Guide, USAMV 2022 (NFT-Salat) | kein Feldsalat |
| scaleandstem.pages.dev | Seite ohne erkennbare Quelle |

### Lückenliste nach Runde 8

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | keimung | dauer | weiter Klasse D (keine Hydroponik-Quelle mit Keim- oder Auflaufdauer) |
| valerianella_locusta | anzucht | dauer | kein Kandidat in Validatorform; offen: #1 22 Tage ab Saat, #2 14 Tage ab Saat, neu #3 14 Tage ab Keimung (Einzelwert) |

## Runde 9 (13.11.2026): Nüsslisalat keimung.dauer und anzucht.dauer

Kein neuer Kandidat, keine neue Quelle.

### Suchweg

- Websuche deutsch «Feldsalat Floating-Verfahren/Hydrokultur Versuch Aussaat Auflaufen Tage Pflanzung» (LVG, LWG, Versuchsanstalten); italienisch «valerianella floating system semina emergenza giorni trapianto»; englisch «Gonnella lamb's lettuce floating system sowing emergence».
- Europe PMC (Volltext, Open Access) Valerianella/lamb's lettuce/corn salad/mache mit hydroponic, floating, rockwool, vertical farm, plant factory, NFT, soilless, growth chamber und germination/emergence/transplanted: neu gelesen PMC12197136, PMC12526387, PMC8117335.
- unibz-Repositorium (JSFA 91(2) 2011, Feldsalat im Floating mit Eisen und Sulfat): nur Metadaten.

### Verworfen

| Quelle | Grund |
|---|---|
| Plants 14 (2025, PMC12197136, Valerianella unter Rot-Blau-LED, Klimakammer) | Anzucht in Sand und Perlit 1:1, «cultivated for 36 days from seed sowing»; keine Keim- oder Umsetztage |
| Front. Plant Sci. 2021 (PMC8117335, Floating und Ebbe-Flut, Baby-Leaf) | «At the cotyledon stage (6–8 days after sowing), plantlets were transferred» gilt für Salat und Endivie; Feldsalat nur zitiert (Gonnella) |
| PMC12526387 | kein Feldsalat |
| JSFA 91(2) 2011 (unibz, Floating) | Volltext nicht frei; Repositorium nur Titel |
| Gonnella et al., Acta Hort. 644 (2004), Floating | Volltext nicht frei; Abstracts nur Ernte rund 50 Tage nach Saat |
| Zanin et al. (Padova, Floating mit Saatdichten), CNR-Eintrag | Abstracts ohne Keim- oder Umsetztage |
| oekolandbau.nrw.de (Feldsalat unter Glas, Saat- und Pflanztermine) | Anbau in Erde bzw. Topfballen, nicht hydroponisch; nur Kalenderdaten |
| Uni-Halle-Bachelorarbeit, Horticulture Journal 85(2), BLSF 2023 | schon in früheren Runden geprüft |

### Lückenliste nach Runde 9

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | keimung | dauer | weiter Klasse D (keine Hydroponik-Quelle mit Keim- oder Auflaufdauer) |
| valerianella_locusta | anzucht | dauer | unverändert: kein Kandidat in Validatorform; offen #1 bis #3 (Einzelwerte, ab Saat bzw. ab Keimung) |

## Runde 10 (13.11.2026)

Nur `pw.valerianella_locusta.keimung.dauer` und `pw.valerianella_locusta.keimung.keimart` nach Entscheid 0022 (Anbauquellen zugelassen, höchstens Klasse C, `anbaumethode = keine`, `system_quelle = keine`, `umgebung_quelle = andere`).

### Suchweg

- Websuche deutsch «Feldsalat Dunkelkeimer Keimdauer Tage Aussaat Kulturanleitung», «Bingenheimer Saatgut Feldsalat Keimdauer», «Sativa Feldsalat Aussaat Keimung», «Dürr Samen Feldsalat Dunkelgrüner vollherziger», «Nüsslisalat Dunkelkeimer», «Feldsalat ist ein Dunkelkeimer» mit Kiepenkerl, Sperli, Zollinger, Hild, Bingenheimer, Reinsaat, Arche Noah, Samen Mauser.
- Websuche englisch «corn salad mache days to emergence Johnny's», «Valerianella locusta seedling emergence mean emergence time», «Valerianella germination light dark», «lamb's lettuce darkness germinate».
- Gelesen: Johnny's Grower's Library (Mâche), Kiepenkerl-Aussaat-Ratgeber (PDF über Hornbach), ProSpecieRara «Angaben zur Pflanzenanzucht» (PDF), Hornbach-Produktseite Dürr Samen «Dunkelgrüner vollherziger» (gleiche Sorte wie im Auftrag), West Coast Seeds, Gartenjournal.net (Feldsalat), Arche-Noah-Keimtabelle (nach ISTA), Heistinger «Handbuch Samengärtnerei» (Löwenzahn, Auszug), LWG Bayern Merkblatt 2103, Alltron (Samen Mauser Nüsslisalat), Garden Betty.

### Ergebnis

- `profilwert.csv`: `keimart#1` = `dunkel` (Gartenjournal.net 2026, C). Einzige Quelle mit ausdrücklicher Keimart; Saatgutfirmen nennen nur «leicht bedecken» bzw. 1 bis 2 cm Saattiefe. Die Seite nennt keine Literatur (Redaktionsprozess vorhanden); Entscheid beim Lead.
- `profilwert_offen.csv`: `keimung.dauer#1` bis `#7`, alle ohne typischen Wert, daher keine Zeile in Validatorform:
  - #1 Johnny's 10–14 Tage (Saat bei 5–20 °C)
  - #2 Kiepenkerl 8–14 Tage bei 10–15 °C
  - #3 ProSpecieRara 8–14 Tage, optimal 15–18 °C
  - #4 Dürr Samen (Sorte Dunkelgrüner vollherziger) «etwa eine Woche», Einzelwert, nicht in Tage umgerechnet
  - #5 West Coast Seeds 7–21 Tage
  - #6 Gartenjournal.net 8–14 Tage bei 16–18 °C
  - #7 Arche Noah Keimtest auf Papier, Erst 7 und End 28 Tage bei 20 bzw. 15 °C
- Drei unabhängige Quellen (#2, #3, #6) nennen übereinstimmend 8–14 Tage bei kühler Keimtemperatur (10–18 °C). Einen typischen Wert nennt keine; der Lead kann nach Entscheid 0018 einen «eigenen Wert» festlegen.
- Neue Quellen in `quelle.csv`: johnnys-mache-key-growing-information, kiepenkerl-aussaat-ratgeber, prospecierara-pflanzenanzucht-2022, duerr-feldsalat-dunkelgruener-vollherziger, westcoastseeds-grow-corn-salad, gartenjournal-feldsalat-2026, arche-noah-keimtabelle (alle `anbaumethode = keine`).

### Verworfen

| Quelle | Grund |
|---|---|
| Hochschule Bochum THALES «Aussaatanleitung – Feldsalat» | nennt weder Keimdauer noch Keimart (nur «ab ca. 25 Grad Celsius bleibt die Keimung aus») |
| Heistinger, Handbuch Samengärtnerei (Auszug Feldsalat) | nur Keimruhe frischer Samen (1–2 Monate), keine Keimdauer, keine Keimart |
| LWG Bayern Merkblatt 2103 (Gemüsesorten) | nur Sortenwahl |
| Alltron (Samen Mauser, Nüsslisalat dunkelgrüner) | nur Aussaatzeit |
| Garden Betty (Licht- und Dunkelkeimer) | Feldsalat nicht genannt; nur Pauschalsatz «alle Gemüse indifferent» |
| Promesse de Fleurs (Ronde Maraîchère), Sativa (Vit), Kaufland, Bauhaus (Sperli) | Seite ohne Angaben im abrufbaren Text, 404 bzw. 403; Werte aus Suchauszügen nicht wörtlich prüfbar |
| Bingenheimer Hauptkatalog, Preisliste | im Suchauszug keine Keimangaben; nicht weiter verfolgt (Zeitbudget) |
| Plants 13(2) 165 (PMC10818939), scaleandstem.pages.dev | schon in Runde 7 bzw. 6 aus anderen Gründen verworfen (Keimzeit nur als Abbildung bzw. ohne Quelle), nicht wiederholt |
| test-vergleiche.com (15–25 Tage für Dunkelgrüner vollherziger) | Vergleichsportal ohne erkennbare Herkunft |

### Lückenliste nach Runde 10

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | keimung | dauer | kein Kandidat in Validatorform; offen #1 bis #7 (Bereiche ohne typ, ein Einzelwert in Wochen); Lead entscheidet nach Entscheid 0018 und 0022 |
| valerianella_locusta | keimung | keimart | ein Kandidat (#1 dunkel, Klasse C, Gartenbau-Ratgeber); keine Saatgutfirma mit ausdrücklicher Keimart gefunden |
| valerianella_locusta | anzucht | dauer | bildet der Lead aus `anzucht.dauer#1` minus Keimdauer (nicht gesucht) |

## Runde 11 (#242)

Auftrag `auftrag_runde-11.md`: Kulturform-Felder für den Erntekalender (`ernteintervall_d`, `schnitte_max`, `kulturdauer_max_d`).

### Suchweg

- `agronomy-lettuce-sequential-harvest-2021` (Floating, zwei Schnitte): Volltext bei MDPI gesperrt (HTTP 403, auch PDF), OpenAlex nennt nur den MDPI-Link; nach Suchtreffern beschreibt die Studie zwei aufeinanderfolgende Schnitte als Versuchsanlage, ohne Abstand im Abstract. Kein Kandidat.
- Suche «lettuce hydroponic multiple harvests regrowth cut-and-come-again» führt zur Studie J. Agric. Sci. 9(1) 64 (2017, `jas-lettuce-cut-and-come-again-2017`): schwimmende Speedling-Schalen mit Vermiculit in Aquaponik-Durchflusskanälen (Folientunnel), Schnitt «Cut-and-Come-Again» wöchentlich, sechs Schnitte bis zum Ende der Produktivität, Empfehlung Neusaat nach zwei Schnitten. Kandidaten `ernteintervall_d#1` (1 Woche), `schnitte_max#1` (2), `kulturdauer_max_d#1` (6 Wochen bis zum zweiten Schnitt). Hinweis für die Methodenprüfung: Nährlösung ist Fischwasser (EC 0.13 mS/cm), Substrat Vermiculit; im Versuch bis zur letzten Ernte «ten week growing period» (10 Wochen, sechs Schnitte), steht nur in `fundstelle`.
- Rise Gardens «Hydroponic Lettuce» (Hersteller, B2; Titel aus dem Linkpfad, vom Quellenprüfer zu bestätigen): Pflücksalat alle 2 Wochen (`ernteintervall_d#2`), Kopf «4-5 weeks total growing time from seed» (`kopf.kulturdauer_max_d#1` = 5 Wochen, obere Grenze). Zu `schnitte_max` nur «until it begins to bolt», keine Zahl.
- frankiesgarten.de Salat: Pflücksalat «über Wochen immer wieder Blätter», «4 bis 6 Wochen erntereif»; keine Zahl zu Abstand, Schnitten oder Ende. Kein Kandidat.
- Nüsslisalat: `plants-valerianella-selen-2021` (Volltext Europe PMC PMC8706042): Ernten 38, 52, 66 Tage ab Saat, «At the last stage (66 DAS) … commercial maturity» → `valerianella_locusta.kopf.kulturdauer_max_d#2` = 66.
- UKY CCD und Purdue HO-309 durchsucht: keine Kulturdauer ab Saat (Purdue nur «After four weeks, we harvested plants», Versuchsdauer ab Umsetzen ohne Anzucht).
- Babyleaf: Suche «baby leaf lettuce hydroponic … days after sowing» ohne verwertbaren Volltext (eine Studie von 2020 als PDF nicht abrufbar; Purdue «17-day crop cycle» nur als Suchtreffer).

### Verworfen

- hydrogreenspace.pages.dev, scaleandstem.pages.dev (Hydroponik-Blogs ohne erkennbaren Autor oder Quelle, mutmasslich KI-Texte): nennen 7 bis 14 bzw. 10 bis 14 Tage Abstand und 3 bis 4 Schnitte.
- gardeningchores.com, countrylife.co.uk (Gartenbau, Erde).

### Lückenliste Runde 11 (Klasse D)

| Art | Kulturform | Feld | Stand |
|---|---|---|---|
| lactuca_sativa | babyleaf | kulturdauer_max_d | kein Hydroponik-Wert; der einzige Babyleaf-Wert (Cornell GPN, 3 Tage Keimung plus 10 Tage DWC) wurde in Runde 2 wegen Torf/Perlit-Schalen verworfen. Anbauquellen: Purdue nennt für dicht gesäten Babysalat «Rouxai» einen 17-Tage-Zyklus im Vertical Farming (Suchtreffer https://journals.ashs.org/downloadpdf/view/journals/hortsci/60/7/article-p1092.pdf, nicht geprüft) |
| lactuca_sativa | schnitt | schnitte_max | nur eine Quelle (A, Aquaponik); Blogs ohne Beleg nennen 3 bis 4 |

## Runde 12 (#250)

Auftrag `auftrag_runde-12.md`: Salat `ernte_ab_d` (schnitt, babyleaf, Vorrang), `kulturdauer_max_d` (babyleaf, kopf). Abruf 19.11.2026.

### Suchweg

- JAS 9(1) 64 (2017) erneut gelesen (Volltext ccsenet.org über doi.org): erster Schnitt «five weeks after seeds were sown», Saat direkt in die schwimmenden Vermiculit-Schalen, kein Umsetzen genannt → `schnitt.ernte_ab_d#1` (5 Wochen ab Saat, Direktsaat).
- Rise Gardens «How Long Does Hydroponic Lettuce Take to Grow from Seed?» (2026, Indoor mit LED, Hersteller B2; `anbaumethode` nft nach dem Befund des Prüfers aus Runde 11, die Seite selbst nennt kein System): erster Blattschnitt «as early as day 21 to 25» (`schnitt.ernte_ab_d#2`), Babyleaf «by day 21» (`babyleaf.ernte_ab_d#3`), Pflücksalat «25–35 days to baby greens» (`babyleaf.kulturdauer_max_d#2` = 35), «30 to 45 days … seed to harvest» (`kopf.kulturdauer_max_d#2` = 45). Dieselbe Seite: «3 to 4 harvests over 6 to 8 weeks» (schnitte_max ist freigegeben, nicht eingereicht).
- frankiesgarten.de Salat (C): «nach etwa 4 bis 6 Wochen im Tower», Pflücksalat von aussen ernten → `schnitt.ernte_ab_d#3` (4 Wochen ab Umsetzen, untere Grenze).
- Frontiers Plant Sci 12:645671 (2021, Volltext PMC8117335): Babyleaf-Romana in Perlit-Schalen, Floating und Ebbe-Flut, Ernte 25 Tage ab Saat (Herbst) und 30 Tage ab Saat (Frühjahr); Übertragen der Schalen 6 bis 8 Tage ab Saat → `babyleaf.ernte_ab_d#2` (25 ab Saat), `babyleaf.kulturdauer_max_d#1` (30).
- UKY CCD-CP-63 Fassung 2026 (neue PDF, eigene `quelle_id` `uky-ccd-cp63-2026`): Umsetzen 14 bis 21 Tage ab Saat, Ernte 21 bis 35 Tage ab Umsetzen → `kopf.kulturdauer_max_d#3` = 56 (obere Grenzen, Rechnung in `fundstelle`); Zeitachse S. 6 ergäbe 3 + 10 + 40 = 53 (nur hier vermerkt).

### Hinweise für die Prüfung

- `schnitt.ernte_ab_d#1` ist Aquaponik (Fischwasser, EC 0.13 mS/cm) wie die freigegebenen Zeilen derselben Quelle.
- Bereiche: bei `ernte_ab_d` steht die untere, bei `kulturdauer_max_d` die obere Grenze im Wert; der Bereich steht in `fundstelle`.
- Frontiers 2021: Babyleaf-Romana dicht gesät (1896 Pflanzen je m²); Babyleaf-Kulturform passt, Sorte der Anlage ist eine Babyleaf-Mischung.

### Verworfen

- PMC6804913 (Babyleaf-Salat, Vitamine): Topferde im Gewächshaus.
- HortScience 60(7) 1092 (Purdue, Babysalat 17 Tage): Volltext nur über eine Skript-Seite, nicht abrufbar.
- Rise Gardens «How to Harvest Hydroponic Lettuce So It Keeps Growing» (2026): nur Intervall 7–10 Tage und «up to 3 months», keine erste Ernte.
- getgrowee.com, cropfarming.org, nosoilsolutions.com, soilfreeharvest.com, growlettuceguide.com, truleaf.org: Blogs ohne Beleg.

### Lückenliste Runde 12 (Klasse D)

Keine offene Lücke mehr in den gesuchten Feldern; je Feld mindestens ein Kandidat (Klasse A bis C).

## Runde 15 (#290)

Auftrag `auftrag_runde-15.md`: A Systemeignung `kratky` Nüsslisalat (Vorrang); D Stammwerte Salat und Nüsslisalat (Vorrang `wasserbedarf_je_pflanze_l`; `pythium`, `wuchshoehe_max_mm`, Salat `kulturdauer_typisch_d` schnitt und babyleaf); E Katalogwerte der fünf Sorten. Abruf 28.11.2026.

### Suchweg

- Websuche englisch: «lamb's lettuce Valerianella floating aeration non-aerated», «Kratky mâche corn salad non-circulating», «Valerianella Kratky passive hydroponic LED», «mache kratky jar»; deutsch «Feldsalat Kratky Hydroponik ohne Pumpe»; italienisch «valerianella floating ossigenazione non aerata».
- Gelesen: Acta Hort 644 (2004, Abstract ishs.org), 1142 und 633 (Abstracts), Hort. J. 85(2) MI-R01 (J-STAGE, Übersicht Babyleaf im Floating), Plants 10(12) 2733 (Europe PMC), Plants 14(12) 1887 (LED, kein Hydroponik-System), Blog Bucket Hydroponics (Startseite und Beitrag Mâche), Ratgeber univers-aquaponie.com.
- Wasserbedarf Salat: UF/IFAS HS1488 (Kratky-Eimer), Acta Hort 843 (2009, «Three Non-Circulating Hydroponic Methods for Growing Lettuce») und CTAHR VC-1 (PDF der University of Hawaii, pdftotext).
- Wuchshöhe: NC State Extension Gardener Plant Toolbox (Lactuca sativa; Valerianella fehlt dort), Johnny's Mâche Key Growing Information.
- Pythium Salat: Cornell CEA Lettuce Handbook (Abschnitt Disease), Cornell GPN 2016, UF HS1279.
- Kulturdauer Salat: bestehende Quellen JAS 9(1) 64, Frontiers 12:645671, Rise Gardens 2026 erneut ausgewertet.
- Katalog: fünf Produktseiten von saemereien.ch (Roxette, Lollo Rossa Loka, Lattughino Verde, Babyleaf-Mischung, Nüsslisalat Dunkelgrüner vollherziger 2).

### Kandidaten

| Kandidat | Wert | Quelle | Hinweis |
|---|---|---|---|
| art.valerianella_locusta.systemeignung#2 | kratky | buckethydroponics-mache-2016 (C, neu) | eigener Anbau einer Mâche-Pflanze im 0.5-Gallonen-Glas nach Kratky (Seite: «non-circulating … does not involve any air pumps»), Steinwollwürfel, Leuchtstoffröhre 16 h, Ernte Tag 51; keine höhere Klasse gefunden |
| art.valerianella_locusta.wasserbedarf_je_pflanze_l#1 | 0.24 (Liter) | buckethydroponics-mache-2016 (C) | Einzelwert über 35 Tage im Glas; kleine Pflanze, «not growing too much» |
| art.valerianella_locusta.liter_je_pflanze#1 | 0.5 (Gallonen) | buckethydroponics-mache-2016 (C) | Glas für eine Pflanze (bis Tag 38 mehrere im Würfel) |
| art.valerianella_locusta.wuchshoehe_max_mm#1 | 3 (Zoll) | johnnys-mache-key-growing-information (C) | Erntehöhe junger Rosetten 2 bis 3 Zoll, Saatgutfirma ohne Hydroponik (Annahme 2 sinngemäss) |
| art.valerianella_locusta.wuchsform#2 | rosette | johnnys-mache-key-growing-information (C) | «Cut young rosettes (entire plants)»; #1 (Plants 2023) war wegen Einleitungszitat verworfen |
| art.lactuca_sativa.wasserbedarf_je_pflanze_l#1 | 1.5 (Gallonen) | ufl-hs1488-2025 (B1) | Kratky-Eimer, «1–1.5 gallons … from seed starting to harvest», obere Grenze |
| art.lactuca_sativa.wasserbedarf_je_pflanze_l#2 | 6 (Liter) | acta-hort-843-salat-nicht-zirkulierend-2009 (A, neu) | «3 to 6 liters per plant» bei Köpfen 150 bis 250 g, obere Grenze; dieselbe Quelle: 200-g-Pflanze «about 3-4 liters» |
| art.lactuca_sativa.wuchshoehe_max_mm#1 | 1 ft. 0 in. | ncsu-toolbox-lactuca-sativa (B1, neu) | Beratungsquelle ohne Hydroponik; Rohwert in Fuss und Zoll, nicht umgerechnet |
| ak.lactuca_sativa.babyleaf.kulturdauer_typisch_d#2 | 25 | frontiers-babyleaf-nitrat-floating-2021 (A) | einmalige Babyleaf-Ernte im Herbstzyklus; Frühjahr 30 (= kulturdauer_max_d#1) |
| ak.lactuca_sativa.babyleaf.kulturdauer_typisch_d#3 | 21 | risegardens-salat-dauer-2026 (B2) | «reach baby-leaf size by day 21», Indoor mit LED, gleich ernte_ab_d#3 |
| ak.lactuca_sativa.schnitt.kulturdauer_typisch_d#1 | 6 (Wochen) | jas-lettuce-cut-and-come-again-2017 (A) | sechs Wochen ab Saat bis zum zweiten Schnitt mit der Empfehlung «resow … after two harvests»; dieselbe Stelle wie kulturdauer_max_d#2/#3 (dort nach Tims Entscheid C 56 Tage); ob typisch und max zusammenfallen dürfen, entscheidet der Lead |

`sorte_katalog.csv` (neu): `sorte-nuesslisalat-dunkelgruener-vollherziger-2.wuchsform#1` = rosette («damit sich schöne, grosse Rosetten bilden können»).

Neue Quellen: `acta-hort-843-salat-nicht-zirkulierend-2009` (peer_review, kratky), `ncsu-toolbox-lactuca-sativa` (universitaet_beratung, keine), `buckethydroponics-mache-2016` (praxis, kratky), `katalog-saemereien-nuesslisalat-dunkelgruener-vollherziger-2` (katalog, keine).

Hinweise für den Lead:
- Mengen in Gallonen, Zoll und Fuss stehen als Rohwert in `wert`, Einheit und Bereich am Anfang von `fundstelle` (nicht umgerechnet).
- Der Wasserbedarf beim Nüsslisalat (0.24 l) stammt aus einer einzelnen, eher schwach gewachsenen Pflanze; für das Kratky-Kriterium (R3.2) ist er nur ein Anhaltspunkt.

### Verworfen oder ohne Zahl

| Quelle | Grund |
|---|---|
| Acta Hort 644 (2004, Nüsslisalat im Floating, Abstract) | stehende Lösung in Becken erwähnt, aber die Autoren verlangen Sauerstoffanreicherung durch Umwälzen oder Lufteinblasen in der Hauptwachstumsphase; kein nicht belüfteter Anbau beschrieben; Wasserverbrauch nur je m² (51 l), nicht je Pflanze |
| Acta Hort 1142 (Nüsslisalat Floating, Kroatien), Acta Hort 604 und 633 (Universität Turin) | Abstracts ohne Angabe zur Belüftung; 604 und 633 mit Torf-Perlit- bzw. Steinwolle-Schalen im Vergleich Ebbe-Flut und Floating |
| Hort. J. 85(2) MI-R01 (Babyleaf im Floating, Übersicht) | nennt Belüftung als wachstumsfördernd, Nüsslisalat nur in Ebbe-Flut gegen Floating; kein nicht belüfteter Anbau |
| Plants 10(12) 2733 (Selen, Nüsslisalat) | 5-l-Töpfe mit wöchentlich erneuerter Lösung, Belüftung nicht genannt; weder Kratky noch belegtes DWC; Liter je Pflanze nur als eigene Rechnung (5 l, vier Pflanzen), nicht erfasst |
| Plants 14(12) 1887 (Nüsslisalat unter LED) | kein Hydroponik-System |
| univers-aquaponie.com (Ratgeber Kratky, 2026) | Händler-Ratgeber ohne eigenen Anbau, nennt Nüsslisalat, Spinat, Pak Choi und Mangold nur in einer Eignungsliste |
| NDSU «Dakota Gardener: Water you growing?» (Kratky, Spinat) | Seite leitet auf die Nachrichtenübersicht um, Spiegel auf theminotvoice.com mit HTTP 403; nicht gelesen |
| Cornell CEA Lettuce Handbook, Cornell GPN 2016 | keine Einordnung der Pythium-Anfälligkeit für Salat (GPN nur «spinach … much more susceptible … than other crops», Art Salat nicht genannt) |
| saemereien.ch Roxette, Lollo Rossa Loka, Lattughino Verde, Babyleaf-Mischung | keine Wuchshöhe; Wuchsform nur als Kopf- bzw. Pflücksalat beschrieben, keine der Formen `aufrecht`, `buschig`, `haengend`, `rosette`; keine Zeile |
| saemereien.ch Nüsslisalat | keine Wuchshöhe (nur Wuchsform) |

### Lückenliste Runde 15 (Klasse D)

| Art | Feld | Stand |
|---|---|---|
| valerianella_locusta | systemeignung `kratky` in Klasse A oder B | kein Versuch mit Nüsslisalat ohne dauernde Belüftung gefunden; nur Praxisblog (C) |
| valerianella_locusta | pythium | keine Quelle mit Einordnung |
| valerianella_locusta | photoperiode, kritische_tageslaenge_h | nicht gefunden |
| lactuca_sativa | pythium | keine Quelle, die Salat nennt und einordnet |
| lactuca_sativa | photoperiode, kritische_tageslaenge_h | nicht gefunden (Hydroponik-Quellen nennen Schossen nur über Wärme) |
| Sorten Roxette, Lollo Rossa Loka, Lattughino Verde, Babyleaf-Mischung | wuchshoehe_max_mm, wuchsform | Katalogseite nennt keinen Wert |
| Sorte Nüsslisalat Dunkelgrüner vollherziger 2 | wuchshoehe_max_mm | Katalogseite nennt keinen Wert |

### Nur im Browser lesbar

Keine Quelle dieser Gruppe.

## Runde 16 (Issue #295, 28.11.2026): Nüsslisalat, Anzucht und Wachstum

Gesucht: `pw.valerianella_locusta.anzucht.bbch`, `.anzucht.wechselmerkmal`, `.wachstum.bbch`, `.wachstum.wassertemp` (Ebene Art).

### Suchweg

- BBCH-Monografie 2001 (PDF S. 122 bis 123) neu gelesen: Skala Leaf vegetables not forming heads, Stadien 10 bis 19, 33 bis 39 (Fussnote 1, Rosette) und 41 bis 49.
- Freigegebene Quellen des Nüsslisalats durchgesehen: Plants 12(7) 1454 (Volltext über Europe PMC, PMC10097257, weil mdpi.com mit 403 sperrt), Plants 10(12) 2733 (PMC8706042), Acta Hort 242 (Abstract), Bucket Hydroponics (Blog), Johnny's Key Growing Information.
- Websuche «mâche hydroponic transplant true leaves», «Valerianella locusta seedlings transplanted floating leaf stage», «Feldsalat Jungpflanzen Presstopf Blattstadium», «lamb's lettuce nutrient solution temperature».
- Literaturverweise in Plants 12(7) 1454 verfolgt: Ref. 25 HortScience 46(12) 1619 (Wurzeltemperatur, Floating) und Ref. 26 Applied Thermal Engineering 73 (2014).
- Hort. J. 85(2) MI-R01 (Übersicht Floating, Babyleaf) nach Temperaturangaben durchsucht; Acta Hort 644 und 1377 (Abstracts) durchgesehen.

### Ergebnis

| Kandidat | Wert | Quelle | Klasse | Datei |
|---|---|---|---|---|
| `pw.valerianella_locusta.anzucht.bbch#1` | 10 bis 14 | bbch-monografie-2001 (Ende nach USU) | B1 | profilwert |
| `pw.valerianella_locusta.anzucht.bbch#2` | 10 bis 14 | usu-lambs-lettuce-2022 (Beginn nach Monografie) | B1 | profilwert |
| `pw.valerianella_locusta.anzucht.wechselmerkmal#1` | «Hat der Sämling vier bis sechs ausgewachsene Blätter und ein gut entwickeltes Wurzelsystem?» | usu-lambs-lettuce-2022 | B1 | profilwert |
| `pw.valerianella_locusta.wachstum.bbch#1` | 15 bis 49 | bbch-monografie-2001 | B1 | profilwert |
| `pw.valerianella_locusta.wachstum.bbch#2` | 3–4, 4–6 bzw. 7–8 Blattpaare | plants-valerianella-salinity-2023 (Literaturangabe) | A | profilwert_offen |
| `pw.valerianella_locusta.wachstum.bbch#3` | 8 bis 10 Blätter | buckethydroponics-mache-2016 | C | profilwert_offen |
| `pw.valerianella_locusta.wachstum.wassertemp#1` | 20 °C (beste von 15, 20, 25) | hortsci-valerianella-wurzeltemperatur-2011 | A | profilwert_offen |
| `pw.valerianella_locusta.wachstum.wassertemp#2` | über 25 °C schädlich | plants-valerianella-salinity-2023 (Literaturangabe) | A | profilwert_offen |

Hinweise für die Prüfung:

- Ende der Anzucht 14: USU nennt «4–6 mature leaves» beim Umsetzen; 14 ist die untere Grenze (wie Salat: «three to four true leaves» ergab 13). Liest der Lead die obere Grenze, wäre das Ende 16. Die USU-Quelle beschreibt Jungpflanzen für das Freiland (Annahme 2 lässt sie für BBCH und Wechselmerkmal zu); eine hydroponische Quelle zum Zustand beim Umsetzen wurde nicht gefunden (Plants 12(7) 1454 nennt nur «After 22 days»).
- Ende des Wachstums 49 folgt der Lösung beim Salat (ganze Pflanze bei typischer Blattmasse); die Erntezustände des Nüsslisalats stehen nur als Blattpaare (Plants, Literaturangabe aus Acta Hort 467) oder Blattzahl (Bucket, vom Autor nur gelesen) in `profilwert_offen.csv`. Johnny's und USU nennen für die Ernte nur die Höhe («when 2–3" tall»), die keinem Code entspricht; keine Zeile.
- Wassertemperatur: HortScience 2011 ist ein Versuch im Floating-System (belüftet, Lösung wöchentlich erneuert) mit drei Stufen; 20 °C war die beste, 15 °C ergab wenig Wachstum, 25 °C Stress. Wörtlich belegt ist nur der Einzelwert; ein Bereich steht nicht in der Quelle. Umgebung im Abstract nicht genannt (nur Lufttemperatur konstant 20 °C), daher `andere`.

### Verworfen

| Quelle | Grund |
|---|---|
| Plants 10(12) 2733 (Selen) | Umsetzen nach 14 Tagen ohne Blattzahl; Ernte nur in Tagen ab Saat (38, 52, 66); keine Lösungstemperatur |
| Hort. J. 85(2) MI-R01 | Lösungstemperatur gemessen, aber kein Wert für Nüsslisalat genannt |
| Acta Hort 644 (Floating, Nüsslisalat), Acta Hort 1377 (Gaswechsel) | Abstracts ohne Lösungstemperatur und ohne Blattstadium |
| Applied Thermal Engineering 73 (2014), Temperaturregelung im Floating | Elsevier, geschlossen; Abstract bei Semantic Scholar vom Verlag ausgeblendet; nicht gelesen |
| Cornell GPN Leafy Greens 2016 | «three to four true leaves» gilt für Kopfsalat, nicht übertragbar |
| scaleandstem.pages.dev (Mâche) | Seite ohne erkennbare Quelle, vermutlich KI-Text |
| UC Master Gardener Sonoma und Santa Clara (Mâche), merge.epicgardening.com (Mâche) | HTTP 403; zudem nicht hydroponisch (für Wechselmerkmal nach Annahme 2 zulässig, aber USU deckt die Frage ab) |
| FiBL Merkblatt Gemüsejungpflanzen, Gartenakademie RLP | kein Blattstadium für Feldsalat (Feldsalat dort Direktsaat) |

### Lückenliste Runde 16 (Klasse D)

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| valerianella_locusta | wachstum | wassertemp | kein Bereich min bis max aus einer Hydroponik-Quelle; nur Einzelwert 20 °C (A) und Obergrenze 25 °C (Literaturangabe), beide in `profilwert_offen.csv` |
| valerianella_locusta | anzucht | bbch, wechselmerkmal | keine hydroponische Quelle zum Zustand beim Umsetzen; nur USU (Freiland-Jungpflanzen) |
| valerianella_locusta | wachstum | bbch (Ende) | keine Quelle, die den Erntezustand als BBCH-Code oder Zahl entfalteter Laubblätter nennt; Blattpaare und Blattzahl nur in `profilwert_offen.csv` |

### Gesperrt (Lesekopie durch den Koordinator)

- https://journals.ashs.org/hortsci/view/journals/hortsci/46/12/article-p1619.xml (HortScience 46(12) 1619, Volltext; WebFetch 403, curl liefert nur die JavaScript-Hülle; PDF-Link `https://journals.ashs.org/downloadpdf/journals/hortsci/46/12/article-p1619.pdf` ebenso). Abstract wörtlich über `api.semanticscholar.org` gelesen.
- https://www.mdpi.com/2223-7747/12/7/1454/htm (403; Volltext über Europe PMC PMC10097257 gelesen).
- https://air.uniud.it/handle/11390/881103 (Repositorium der Universität Udine zu HortScience 2011, Cloudflare-Prüfung).
