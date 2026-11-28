# Recherche Kulturgruppe fruchtgemuese (W0-Probelauf, #184)

Stand 12.11.2026 · Arten: Tomate (`solanum_lycopersicum`, Leitkultur), Chili (`capsicum_annuum`) · Kulturform `dauerkultur_frucht` · kein Standardprofil.

## Suchweg (Stichworte)

- GBIF API `species/match` und `species/<key>/vernacularNames` für beide Arten.
- BBCH: JKI-Ausgabe 2018 (de und en) heruntergeladen, Text aber nicht lesbar (eingebettete Schriften ohne Zeichentabelle); openagrar.de liefert eine Sicherheitsprüfung statt PDF. Verwendet: BBCH-Monografie 2. Auflage 2001 (BBA, heute JKI), gleicher Link wie Gruppe `kohl`; Abschnitt «solanaceous fruits» auf PDF-Seiten 134 bis 136. Die 2018-Ausgabe nennt den Inhalt laut Vorwort unverändert.
- Hochschul- und Beratungsquellen Hydroponik: UF/IFAS HS796 (Tomate, Perlite/Steinwolle/NFT), UF/IFAS HS1274 und HS787, Ohio State HYG-1437 (Tomate, Stufenlösungen), Oklahoma State HLA-6722 (EC/pH-Tabelle je Kultur), University of Arizona CEAC Kursunterlagen Kapitel 3, 6, 10 und Workshop 2026 Modul 2, Alabama ACES ANR-2954 (Jungpflanzen Hydroponik), Alberta «Production of sweet bell peppers» (Steinwolle, Kokos).
- Hersteller: Grodan (6-Phasen-Beratung Tomate), Greenhouse Canada «growing in the rootzone» #14 und #15 (Grodan-Fachberater).
- Peer-reviewed: Suche nach EC-Studien Tomate und Peperoni in DWC/NFT/Substrat; aufgenommen Journal of Horticultural Research 2023 (Einzeltrieb-Tomate, EC 1.2 bis 1.4).
- Praxis: Kursbeitrag «Pimientos hidropónicos» (UNALM Lima, Boletín 46, 2006).
- Saatmenge: Suche nach «one seed per rockwool cube» Tomate/Peperoni, Fork Farms, KidsGardening, UCR-Kursleitfaden, UNALM; keine verwertbare Quelle.

## Annahmen und Hinweise für Koordinator und Prüfrollen

1. Werte ohne Phasenangabe (ganze Kultur nach dem Auspflanzen, z. B. UF HS796 pH, OSU HLA-6722, Einzeltrieb-Studie, UNALM «Riego y nutrición») stehen je als eigener Kandidat in `wachstum`, `bluete` und `fruchtbildung_reife`; die Fundstelle sagt jeweils «ohne Phasenangabe».
2. BBCH-Bereiche je Phase folgen den Hauptstadien der Monografie: Keimung 0–9, Anzucht 10–19, Wachstum 21–59 (Hauptstadien 2 und 5), Blüte 61–69, Fruchtbildung und Reife 71–89. Die Hydroponik-Quellen setzen das Umsetzen bei fünf bis sechs Blättern an (BBCH 15/16); Anzucht 10–19 überlappt damit das Wachstum. Bitte durch den Fachkritiker beurteilen.
3. Wechselmerkmal Blüte nach BBCH 71 («first fruit has reached typical size»); Konzept R1.5 nennt «erste angesetzte Frucht, BBCH 71». Wortlaut der Monografie bleibt im Kurzzitat.
4. Einheiten «mmhos» (Alberta) und «mS» (UNALM) ohne Längenbezug sind als `mS/cm` erfasst, mit Vermerk in der Fundstelle; «dS/m» und «dS m-1» als `mS/cm` nach Rollenvorgabe; «mS / cm2» (Greenhouse Canada, Druckfehler der Quelle) als `mS/cm` mit Vermerk.
5. Einzeltrieb-Studie (JoHR 2023): geschlossenes Hydroponiksystem mit Medium in Rinnen, Medium nicht benannt; `system_quelle = substrat_inert` ist eine Annahme. EC-Basis `gesamt` (gemessene EC der Nährlösung, aus Leitungswasser angesetzt).
6. OSU HYG-1437 schreibt «These EC can be higher when the source water contains measurable amounts of salts»; das deutet auf Zuwachs-EC, ist aber nicht ausdrücklich; `ec_basis = unbekannt`.
7. UNALM-Beitrag als `praxis`/C eingestuft (Kursbeitrag eines Hydroponik-Praktikers im Bulletin der Universität, ohne eigenen Versuch). Der Link enthält im Dateinamen den Nachnamen des Autors; die `quelle_id` ist ohne Namen. Der Koordinator entscheidet, ob der Link so ins Repository darf.
8. `name_de` «Chili» (03_import_w0.md 4.3.1, Entscheid W13) steht nicht in GBIF; GBIF nennt deutsch «Paprika», «Paprika und Pfefferoni», «Peperoni», «Schotenpfeffer», «Spanischer Pfeffer». Keine Zeile angelegt; Entscheid Koordinator/Tim.
9. `keimtemp` ohne `wert_typ` in `profilwert.csv` (Quelle nennt nur einen Bereich; die Tüten-Zeilen aus `sorten.csv` tragen ebenfalls nur min und max). Falls der Validator `wert_typ` verlangt, gehören die drei Zeilen nach `profilwert_offen.csv`.
10. Dauer: Keine Quelle nennt min, typ und max; alle Dauern stehen in `profilwert_offen.csv`. Angaben in Wochen oder Monaten sind nicht in Tage umgerechnet. Die zwei Rechnungen «Tage ab Saat 35 minus Auflaufen 14» stammen beide aus derselben Folie (UA Workshop 2026).

## Verworfene oder nicht aufgenommene Quellen

| Quelle | Grund |
|---|---|
| JKI BBCH-Monografie 2018 (de, en) | Text im PDF nicht maschinenlesbar, openagrar mit Sicherheitsprüfung; Ausgabe 2001 verwendet |
| Mississippi State P1828 Greenhouse Tomato Handbook | PDF nicht abrufbar (nur Archivkopie 2009); Sackkultur teils mit Pinienrinde |
| UF/IFAS HS1274 | EC 1.5 bis 3.5 dS/m allgemein für alle Gewächshausgemüse, nicht artbezogen |
| UF/IFAS HS787 | pH 5.6 bis 6.0 als allgemeine Regel für P-Aufnahme, nicht artbezogen |
| OSU HYG-1437, pH-Satz | «range of pH where most nutrients are highly available is 5.5 to 6.5» ist eine allgemeine Aussage, kein Sollwert |
| OSU HLA-6722, Wassertemperatur | «72 to 75 F» nicht artbezogen und in °F (Umrechnung verboten) |
| Grodan 6-Phasen-Beratung Tomate | EC-Tropfwasser 2.8 bis 4.5 mS/cm für Hochdraht-Steinwolle; Wortlaut nur über Zusammenfassung des Abrufwerkzeugs gesehen, nicht wörtlich geprüft; alle Werte über 2.6 |
| Greenhouse Canada «growing in the rootzone» #15 | Veredelungsanzucht, EC 3.5 bis 5.0 mS; nicht aufgenommen (Veredelung nicht Teil der Anlage) |
| Greenhouse Canada #14, Aussaatstopfen | EC 1.2 bis 1.5 und pH 5.8 für die Keimung; Keimung hat keine pH/EC-Pflicht (03_import_w0.md 9), daher nicht aufgenommen |
| Journal of Horticultural Research 2023, Keimung | «germinated at 28 °C for three days» in Torfsubstrat, Einzelwert, nicht hydroponisch |
| UA Workshop Modul 2, Keimtemperatur | «~86F or 30C» allgemein, nicht artbezogen |
| Alberta, Wurzelraumtemperatur 19 bis 22 °C | Temperatur im Substrat, nicht Wassertemperatur der Nährlösung |
| Sakata Culture Sheets Tomate/Pepper | Saatgutfirma, Anzucht in Torf-Stopfen, nicht hydroponisch |
| scaleandstem.pages.dev | Seite ohne erkennbare Quelle |
| Friariello-Studie NFT (Horticultural Science 2017) | nur Abstract, EC 3.5 bis 4.4, anderer Peperoni-Typ; aus Aufwandsgründen nicht weiter verfolgt (Werte wären über 2.6) |
| Tropical and Subtropical Agroecosystems 2021 (Gemüsepaprika, EC 1.5 bis 3.0) | DOAJ-Seite mit HTTP 403, nicht geprüft |
| Fork Farms «Seeding and labeling» | nur Salat und Kräuter, keine Fruchtgemüse |
| KidsGardening «Starting Seeds for Hydroponics» | «one or two seeds» ohne Artbezug |
| Foren (Stack Exchange, thehotpepper.com) | Foren ausgeschlossen |
| UCR Kursleitfaden 2020 | keine Samenzahl je Würfel |

## Lückenliste (Klasse D, kein Hydroponik-Wert in gültiger Form)

Werte, die nur in `profilwert_offen.csv` stehen, sind mit «offen» markiert (belegt, aber Form des Validators nicht erfüllt; Tim entscheidet).

### Tomate (`solanum_lycopersicum`)

| Phase | Grösse | Stand |
|---|---|---|
| keimung | `dauer` | offen (5 Tage Einzelwert; 14 Tage Einzelwert) |
| keimung | `keimart` | D: keine Hydroponik-Quelle; Tütenwert fehlt in `sorten.csv` |
| anzucht | `dauer` | offen (4 bis 6 Wochen, 4 Wochen, 21 Tage) |
| anzucht | `ec` | offen (2.0 Einzelwert; 2.5 bis 3.0) |
| wachstum | `dauer` | offen (4 bis 6 Wochen) |
| bluete | `dauer` | offen ohne Zahl («4 weeks to 3 months») |
| fruchtbildung_reife | `dauer` | offen (3 bis 9 Monate) |
| alle | `licht_h`, `wassertemp` | D |
| – | Saatempfehlung `dauerkultur_frucht` | keine Quelle A bis C; Tims Entscheid «1 Pflanze je Topf» liegt vor (Koordinator) |
| – | Artmerkmale | D: `samentyp`, `standard_keimfaehigkeit`, `systemeignung`, `liter_je_pflanze`, `wasserbedarf_je_pflanze_l`, `pflanzen_je_m2` (CEAC nur Bereich «2.5-3 plants/m2»), `wuchshoehe_max_mm`, `wuchsform`, `photoperiode`, `bestaeubung_noetig`, `pythium`, `schossen_handlung`, `umsetzen_ab_d`, `umsetzen_bis_d`, `kulturformen_erlaubt`, `kulturform_vorgabe` |
| – | Kulturform-Felder | D: `ernte_ab_d`, `ernteintervall_d`, `schnitte_max`, `kulturdauer_max_d`, `kulturdauer_typisch_d`, `entspitzen` |

### Chili (`capsicum_annuum`)

| Phase | Grösse | Stand |
|---|---|---|
| – | `name_de` | «Chili» nicht in GBIF (siehe Hinweis 8) |
| keimung | `dauer` | offen (7 bis 10 Tage, 7 bis 14 Tage, 1 Woche, 14 Tage) |
| keimung | `keimart` | D: keine Hydroponik-Quelle; Tütenwert fehlt in `sorten.csv` |
| anzucht | `dauer` | offen (6 bis 9 Wochen, 6 Wochen, 6 bis 7 Wochen, 5 bis 6 Wochen, 21 Tage, 4 Wochen) |
| anzucht | `ph` | offen (5.8 Einzelwert) |
| anzucht | `ec` | offen (2.5, 2.0 bis 2.5 als Absenkung, 2.3) |
| anzucht | `licht_h` | offen (18 Einzelwert, Absenkung 18 auf 14) |
| wachstum | `dauer` | offen (4 bis 6 Wochen) |
| bluete | `dauer` | offen ohne Zahl |
| fruchtbildung_reife | `dauer` | offen (7 bis 9 Wochen, 7 Wochen, 4 Wochen, 3 bis 9 Monate) |
| wachstum, bluete, fruchtbildung_reife | `licht_h`, `wassertemp` | D |
| – | Saatempfehlung `dauerkultur_frucht` | D: keine Quelle A bis C (UNALM nennt Steinwollwürfel 2.5 x 3.0 cm, aber keine Samenzahl) |
| – | Artmerkmale | D wie Tomate; `pflanzen_je_m2` nur als Bereich (Alberta «3 to 6 plants/m²», CEAC «4-6 plants/m2») |
| – | Kulturform-Felder | D wie Tomate (ausser `ernteart`) |

## Runde 2 (12.11.2026, Auftrag `auftrag_runde-2.md`, Entscheid 0018)

Bestehende Zeilen unverändert; nur neue Kandidaten mit der nächsten freien Nummer je `zeile_id` (über `profilwert.csv` und `profilwert_offen.csv` bzw. beide Saatempfehlungsdateien gezählt). Alle neuen Zeilen `status = entwurf`.

### Suchweg

- frankiesgarten.de (Entscheid 0018 Punkt 5, Klasse C, `praxis`): Tomaten-Seite `/anleitungen/gemueseanbau/tomaten-hydroponik/` (Keimung im Schaumstoffwürfel, Anzuchtstation mit Nährlösung und Luftsprudler unter Lampe, danach HydroFlex-Tower mit Pumpe 5 an/30 aus im Gewächshaus), Paprika-Seite `/anleitungen/gemueseanbau/paprika-hydroponik/` (Schaumstoffwürfel, Anzuchtstation, Hydrotower drinnen), Tabelle `/anleitungen/keimtemperaturen-und-keimdauer/` (Zeilen Tomate, Paprika, Chili; Samen je Würfel), `/faq/`. Eine eigene Chili-Seite gibt es nicht; die Paprika-Seite gilt für `capsicum_annuum`, die Keimtabelle hat eine eigene Zeile Chili.
- Fork Farms Help Center (Hersteller des Indoor-Systems Flex Farm, B2): «Mini Tomatoes», «Mini Peppers» (Keimdauer, Tage bis zum Umsetzen, pH, Licht).
- University of Hawaii, Kratky-Versuch Tomate 2005 (nicht zirkulierend, B1): EC-Stufen, Systemeignung Kratky. PDF über WebFetch geladen und gelesen.
- EU-Richtlinie 2002/55/EG Anhang II (legislation.gov.uk): Mindestkeimfähigkeit Tomate und Paprika für `standard_keimfaehigkeit`.
- Suchen nach Dauer je Phase (Blüte bis Ernte, Tage ab Umsetzen bis Blüte) in Hydroponik-Studien und Beratungsschriften für Tomate und Peperoni: kein Treffer mit Tageswerten min, typ, max.

### Hinweise für Prüfer und Lead

1. `system_quelle`: Den HydroFlex-Tower (Wurzeln hängen in Nährlösung, Pumpe im Intervall) und die Flex Farm habe ich als `nft` erfasst, weil die Aufzählung kein Turmsystem kennt; die Seiten nennen den Begriff NFT nicht. Anzuchtstation mit Luftsprudler (Tomate) als `dwc`, Anzuchtstation mit Schaumstoff im Wasser (Paprika) und Keimbox als `substrat_inert`. Die Methodenprüfung möge das je Zeile bestätigen.
2. EC-Einheit frankiesgarten Tomate: Die Tomaten-Seite nennt neben den EC-Stufen keine Einheit; als `mS/cm` erfasst, weil die FAQ derselben Website für Tomaten «mS/cm» nennt und die Paprika-Seite «EC-Wert (mS/cm)». Kratky 2005 schreibt «mS» ohne Längenbezug.
3. `pw.capsicum_annuum.anzucht.dauer#7` (14/14/28): Rechnung Tage ab Saat minus Beginn der Anzuchtphase (Tag 7), alle Zahlen aus der Paprika-Seite (Unterzeile «etwa Tag 7 bis 21», «Nach etwa 21 Tagen», «Ab Tag 21 bis 35 Tag»). Prüfen, ob «Tag 7» als Phasenbeginn genügt (die Keimdauer derselben Seite ist 7 bis 14 Tage).
4. `standard_keimfaehigkeit`: gesetzliche Mindestkeimfähigkeit für Handelssaatgut (75 % Tomate, 65 % Paprika), als 0.75 bzw. 0.65 geschrieben; keine Hydroponik-Quelle, aber eine Saatguteigenschaft unabhängig vom Anbausystem. Klasse C, Quellenklasse `universitaet_beratung` (amtliche Norm); Lead entscheidet, ob die Grösse so zulässig ist.
5. `art.solanum_lycopersicum.systemeignung#1 = kratky`: Der Versuch füllt die Tanks über ein Schwimmerventil nach und nennt die Methode «has promise», warnt aber vor dem hohen Wasserbedarf langer Kulturen. Für DWC fand ich keine Tomaten- oder Chili-Quelle; `beide` ist daher nicht belegt.
6. `ak.solanum_lycopersicum.dauerkultur_frucht.entspitzen#1 = ja`: Die Quelle beschreibt Stabtomaten bis 2 m; die Sorten im Auftrag sind kompakte Balkon- und Ampeltomaten. Fachlich offen, ob Entspitzen bei ihnen gilt.
7. Saatempfehlung: frankiesgarten-keimtabelle nennt 1 Samen je Würfel für einzeln wachsende Pflanzen (Tomate, Paprika, Chili) und 2 Samen bei Keimkraft unter 50 Prozent; daraus `samen_je_schwamm 1`, `obergrenze_samen 2`, `pflanzen_stehen_lassen 1`, Skala B (Schaumstoffwürfel, Grösse nicht genannt). Die Tomaten- und die Paprika-Seite nennen nur «ein Samen», deshalb in `saatempfehlung_offen.csv`.
8. BBCH: In Runde 2 keine neuen BBCH-Zeilen. Die bestehende Quelle `bbch-monografie-2001` hat in `quelle.csv` noch den Link `reterurale.it`; laut Auftrag gilt https://www.politicheagricole.it/flex/AppData/WebLive/Agrometeo/MIEPFY800/BBCHengl2001.pdf. Die Zeile habe ich nicht geändert (Runde 1 abgeschlossen); Korrektur durch den Koordinator.

### Verworfene Quellen (Runde 2)

- scaleandstem.pages.dev, freshroot.pages.dev, mds.oandg.co.uk, my-niche-site-web-gmpz.vercel.app, mayfairfarms.com: ohne erkennbare Quelle bzw. Produkt-Vergleichsseiten.
- greenwaybiotech.com (Blog eines Düngerhändlers ohne eigene Versuchsangaben, nicht geöffnet), greenhousegrower.com Royalstar («eight weeks after transplanting», Wochenangabe, Erde oder Substrat nicht genannt).
- cales.arizona.edu/hydroponictomatoes: Seite nicht mehr erreichbar (404).
- University of Arizona, Workshop-Modul 5 (Tomato Morphology and Steering): PDF über 10 MB, nicht lesbar.
- EUR-Lex konsolidierte Fassung: Seite lieferte keinen Text; ersatzweise legislation.gov.uk (Fassung 31.12.2020).
- Studien zu Peperoni in NFT (Kolumbien, Indien) und zu schwimmender Kultur (BMC Plant Biology 2024): nur Messzeitpunkte nach dem Umsetzen, keine Phasendauern.
- frankiesgarten Tomaten-Seite, Termine (Aussaat ab 20. März, Umzug Mitte Mai, Ernte Anfang Juli bis Mitte Oktober): Kalenderdaten, keine Tage; nicht umgerechnet.
- Fork Farms «Days to Harvest: 50-55 Days» (Tomate) und «75-90 Days» (Peperoni): Bezugspunkt nicht eindeutig (ab Saat oder ab Umsetzen) und nur Bereich; nicht als `ernte_ab_d` erfasst.
- Kratky 2005, Daten Saat 5. Mai, Umsetzen 18. Juni, Ernte 18. August bis 29. Oktober 1999: Kalenderdaten, nicht in Tage umgerechnet; Erntedauer «72 day harvest period» ist ein Einzelwert der Sorte Big Beef und nicht als `kulturdauer` erfasst (Bezug ab Saat fehlt).

### Lückenliste nach Runde 2 (ohne ladbaren Kandidaten, Klasse D)

#### Tomate (`solanum_lycopersicum`)

| Phase | Grösse | Stand nach Runde 2 |
|---|---|---|
| keimung | `dauer` | weiter nur offen (6 bis 10 Tage zweimal, 2 bis 4 Tage; alle ohne typ) |
| keimung | `keimart` | geschlossen: `dunkel` (#1, #2, Klasse C) |
| anzucht | `dauer` | weiter nur offen; keine neue Quelle mit Tagen |
| anzucht | `ec` | neuer Kandidat #3 0.4 bis 1.3 mS/cm (C); dazu offen #4 (Einzelwerte) |
| wachstum, bluete, fruchtbildung_reife | `dauer` | D: keine Hydroponik-Quelle mit Tagen min, typ, max |
| keimung, anzucht | `licht_h` | keimung D; anzucht #1 12 bis 16 h |
| alle | `wassertemp` | Kandidaten für alle fünf Phasen (C) |
| wachstum, bluete, fruchtbildung_reife | `licht_h` | #1 14 bis 16 h (FAQ, C), offen #2 18 h |
| – | Artmerkmale | D: `samentyp`, `liter_je_pflanze`, `wasserbedarf_je_pflanze_l`, `pflanzen_je_m2`, `wuchshoehe_max_mm`, `wuchsform`, `photoperiode`, `pythium`, `schossen_handlung`; `systemeignung` nur `kratky` |
| – | Kulturform `dauerkultur_frucht` | D: `ernte_ab_d`, `ernteintervall_d`, `kulturdauer_typisch_d`, `kulturdauer_max_d` |

#### Chili (`capsicum_annuum`)

| Phase | Grösse | Stand nach Runde 2 |
|---|---|---|
| keimung | `dauer` | weiter nur offen (7 bis 14 Tage, 4 bis 7 Tage; ohne typ) |
| keimung | `keimart` | geschlossen: `dunkel` (#1, #2, Klasse C) |
| anzucht | `dauer` | neuer Kandidat #7 14/14/28 Tage (C, Rechnung siehe Hinweis 3) |
| anzucht | `ph` | neuer Kandidat #2 5.5/5.8/6.0 (C) |
| anzucht | `ec` | weiter nur offen (neu #4 Einzelwerte 0.5 und 1.0) |
| wachstum, bluete | `dauer` | D |
| fruchtbildung_reife | `dauer` | weiter nur offen (neu #5 3 bis 6 Wochen) |
| keimung | `licht_h`, `wassertemp` | D |
| anzucht bis fruchtbildung_reife | `licht_h`, `wassertemp` | Kandidaten 14 bis 16 h und 18 bis 24 °C (C) |
| – | Artmerkmale | D: `samentyp`, `systemeignung` (keine DWC- oder Kratky-Quelle), übrige wie Tomate |
| – | Kulturform `dauerkultur_frucht` | D: `ernte_ab_d`, `ernteintervall_d`, `kulturdauer_typisch_d`, `kulturdauer_max_d`, `entspitzen` |

## Runde 3 (12.11.2026): Phasendauern Wachstum, Blüte, Fruchtbildung und Kulturform `dauerkultur_frucht`

### Suchweg

- frankiesgarten.de Tomaten- und Paprika-Seite erneut gelesen: Tomate nennt für Wachstum, Blüte und Frucht nur Pflanzenhöhen und Kalenderdaten (Anfang Juli bis Mitte Oktober), Druckkarte mit leeren Feldern «Erste Blüte nach: _ Tagen»; Paprika nur «Ab Tag 21 bis 35» (Umsetzen, schon Kandidat anzucht #7) und «3 bis 6 Wochen» Reife (schon offen #5). Keine neuen Werte.
- Suche «days to first flowering» / «days after transplanting» Hydroponik Tomate und Chili, englisch und spanisch («días después del trasplante», «etapa vegetativa», Tezontle).
- Fund Chili: Revista Mexicana de Ciencias Agrícolas 13(1) 2022, Chilhuacle negro im offenen Hydroponiksystem auf Tezontle (Gewächshaus), Phasendauern ab Umsetzen gemessen (Klasse A): Wachstum 29 Tage, Blütenknospe bis Fruchtansatz 11 Tage, Fruchtbildung 184 Tage. Alle Einzelwerte, daher `profilwert_offen.csv`.
- Fund Tomate: CIGR Journal 27(2) 2025, NFT aus Reifenschläuchen im Folien-Gewächshaus (Klasse A): erste Blüte 43 Tage ab Saat (offen, Tage ab Saat), Erntebeginn 71 Tage nach dem Umsetzen (`ernte_ab_d` #1 in `art.csv`).

### Hinweise für den Lead

- Chilhuacle: Die Quelle widerspricht sich bei der Fruchtbildung (Ergebnisteil «duración de 184 días», Methodik «inició a los 41 ddt [...] finalizó a los 184 ddt»). Umsetzen bei 74 Tagen ab Saat (S. 157) und Ende der Ernte bei 184 ddt stehen in derselben Quelle; eine `kulturdauer_max_d` daraus wäre eine Rechnung, daher nicht angelegt. Die Phasen beginnen bzw. enden an der ersten Blütenknospe, nicht an der offenen Blüte.
- CIGR 2025: Im selben Methodenabsatz steht auch «Tomatoes were harvested after 85 days from sowing»; das widerspricht 71 DAT bei einem Umsetzen nach Anzucht. Ernteende 91 DAT ist Versuchsende, keine Kulturdauer.

### Verworfen

- Explora: Environment and Resource 2(3) 2025, «Evaluation of yield performance of Capsicum annuum (chili) cultivated using a low-cost, sustainable hydroponic system» (erste Blüte 58 Tage, erste Frucht 82 Tage): Artikel zurückgezogen (Retraction Notice), Bezugspunkt nicht genannt.
- Adams et al. 2001, Annals of Botany 88, «Effect of Temperature on the Growth and Development of Tomato Fruits» (Reife 95, 65, 46, 42 Tage nach Blühbeginn bei 14 bis 26 °C): Anbausystem auf der Seite nicht belegbar (nur «controlled environmental conditions»), Volltext nicht zugänglich.
- Alabama ACES ANR-2955, MSU P2364 (Glossar), MSU P1828 (404), UT Morgan 2003, Journal of Horticultural Research 2023 (Single Truss, nur Kalenderdaten): keine Phasendauern in Tagen.
- Revista Chapingo Serie Horticultura (Cherry-Tomate auf Tezontle, Tage bis Blüte und Reife): Server nicht erreichbar (Verbindungsabbruch), Werte nicht gelesen.
- INIFAP-Server cienciasagricolas.inifap.gob.mx nicht erreichbar (DNS); Chilhuacle-Artikel über Dialnet gelesen.
- University of Arizona Workshop-Modul 7 (Tomato Flowers and Fruit): PDF über 10 MB; WUR-Dissertation de Koning 1994: gescannt, ohne Text.
- Blogs und Händlerseiten (Rise Gardens, scaleandstem, Alibaba «spice basics»): ohne Versuch und Belege.

### Lückenliste nach Runde 3

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `wachstum.dauer` | nur offen (#1 4 bis 6 Wochen, #2 43 Tage ab Saat) |
| Tomate | `bluete.dauer`, `fruchtbildung_reife.dauer` | D für Tage; nur offen #1 (Wochen bzw. ohne Wert) |
| Tomate | `ernte_ab_d` | neu #1 71 Tage (A) |
| Tomate | `kulturdauer_typisch_d`, `kulturdauer_max_d` | D |
| Chili | `wachstum.dauer` | nur offen (#2 29 Tage, Einzelwert) |
| Chili | `bluete.dauer` | nur offen (#2 11 Tage, Einzelwert) |
| Chili | `fruchtbildung_reife.dauer` | nur offen (#1 bis #6, neu #6 184 Tage) |
| Chili | `ernte_ab_d`, `kulturdauer_typisch_d`, `kulturdauer_max_d` | D (Chilhuacle-Daten nur über Rechnung) |

## Runde 4 (12.11.2026): letzte gezielte Suche Phasendauern Tomate und Chili

### Suchweg

- Englisch: «days after anthesis» / «days from flowering» / «weeks after pollination» / «fruit growth period» mit rockwool, perlite, NFT, DWC; «days to first flowering» «after transplanting» hydroponic (MDPI Horticulturae, Agronomy).
- Spanisch: «días después del trasplante» mit floración, fructificación, inicio de cosecha, primer corte; Tezontle, hidroponía, jitomate, pimiento morrón, chile jalapeño/serrano/habanero.
- Rund 15 Treffer geöffnet (PDF lokal mit eigenem Textauszug gelesen, wo WebFetch nur Binärdaten lieferte). Kein neuer Kandidat: keine Quelle mit hydroponischem Anbausystem und Phasendauer ab Phasenbeginn, die sich wörtlich belegen liess.

### Verworfen

- University of Kentucky «Greenhouse Tomatoes» (2018): nur «harvested two to three times per week», keine Phasendauern.
- Advances in Horticultural Science 39(4) 2025, Cherry-Tomate Hydroponik (Perlit:Kokos) gegen Erde: keine Tage bis Blüte oder Reife.
- Horticulturae 11 (2025) 454, Tomaten- und Paprika-Jungpflanzen im Indoor Vertical Farm: nur Anzucht (30 bzw. 40 Tage ab Saat), nicht gesucht.
- Revista Chapingo Serie Horticultura 16(3) 2010, Pimiento morrón auf Tezontle (offenes Hydroponiksystem): nur Gesamtzyklus «de trasplante a fin de cosecha duró 110 a 120 días» (keine Phasendauer; allenfalls Kulturdauer, nicht Auftrag dieser Runde).
- Revista Chapingo Serie Horticultura 17(2) 2011, «Fenología y rendimiento de híbridos de pimiento morrón (Capsicum annuum L.) cultivados en hidroponía» (laut Suchauszug Floración 33, Fructificación 44, Cambio de color 93, Inicio de cosecha 102 ddt): Redalyc nicht erreichbar (ECONNREFUSED), Scribd-Kopie ohne Text; Werte nicht wörtlich gelesen, daher kein Kandidat. Empfehlung: bei erreichbarem Server nachlesen, Kandidaten für Chili `wachstum`, `bluete`, `fruchtbildung_reife` wahrscheinlich (Klasse A).
- Revista Mexicana de Ciencias Agrícolas 11(3) 2020, Fenología Chile im Gewächshaus: Substrat Torf, Perlit und «tierra de monte» (Erde), ausgeschlossen.
- UAM Xochimilco, Servicio-social-Bericht Jitomate (2023): studentischer Bericht, Textstelle «50-60 días después de la apertura floral» im Auszug nicht auffindbar, Substrat unklar.
- Horticultural Research (Japan) 17(3) 2018: Anbausystem nicht genannt, Abstract ohne Tageszahlen.
- Hydro Environment «Guía de Cultivo del Jitomate» (HTTP 403), NMBU-Masterarbeit (DNS), Massey-Dissertation (über 10 MB), SARE «tomato hydroponics» und UT W844-C (Text nicht extrahierbar): nicht gelesen.
- Blogs und Händlerseiten (Rise Gardens, scaleandstem, hydrobuilder, a-z-animals, Alibaba): ohne Versuch und Belege.

### Lückenliste nach Runde 4

Unverändert gegenüber Runde 3: Tomate `wachstum.dauer`, `bluete.dauer`, `fruchtbildung_reife.dauer` und Chili `wachstum.dauer`, `bluete.dauer`, `fruchtbildung_reife.dauer` ohne Kandidat in gültiger Form (nur Einträge in `profilwert_offen.csv`).

## Runde 5 (12.11.2026): Phasendauern Chili (Revista Chapingo 2011) und Tomate

### Suchweg

- Revista Chapingo Serie Horticultura 17(2) 2011 über Redalyc (PDF 60949936002) geladen und mit eigenem Textauszug gelesen: 13 Paprika-Hybride, Gewächshaus Chapingo 2007, Umsetzen bei 67 dds in Beete mit Tropfbewässerung und Nährlösung (Substrat der Beete im Methodenteil nicht genannt, Titel «cultivados en hidroponía»). Werte ab Umsetzen (ddt): Blüte 33 (Hybride 30 bis 45), Fruchtansatz 44, Farbwechsel 93, Erntebeginn 102 (Giacomo 91, Grandísimo 117).
- Neu Chili: `wachstum.dauer` #3 (30/33/45, `profilwert.csv`), `bluete.dauer` #3 (11 = 44 − 33, offen, Einzelwert), `fruchtbildung_reife.dauer` #7 (58 = 102 − 44, offen, Einzelwert), `ernte_ab_d` #1 (102, `art.csv`).
- Tomate spanisch («fenología jitomate hidroponía», «días a floración», «antesis», Tezontle, Despunte), portugiesisch («dias após o transplante», «início da floração», NFT) und englisch («days after transplanting» «first flowering» hydroponic): kein Treffer mit wörtlich lesbaren Tagen ab Umsetzen bis Blüte, Fruchtansatz oder Reife im hydroponischen System.

### Hinweise für den Lead

- Chapingo 2011: Das Substrat der Produktionsbeete ist nicht genannt (Anzucht in Torf und Perlit 2:1); `system_quelle = substrat_inert` stützt sich auf den Titel und die Bewässerung mit Nährlösung, Methodenprüfung bitte prüfen. Die Spannweite 30 bis 45 sind Mittel einzelner Hybride (Cuadro 3, DFL 30.0 bis 45.3), der typische Wert 33 das Gesamtmittel (Text; Cuadro 3 «Media gral.» 33.4).
- Der erste Fruchtansatz wurde entfernt («se eliminó el primer fruto»); Fruchtansatz 44 ddt bezieht sich laut Text auf «fructificación».

### Verworfen

- Revista Chapingo 18(2) 2012, sieben native Cherry-Tomaten auf Tezontle («días a floración», «días a madurez» des ersten Racimo): Server aramara.uan.mx nicht erreichbar (Socket geschlossen), Werte nicht gelesen.
- Revista Chapingo 27(2) 2021 (Containervolumen und Spättransplantation, Tezontle) und 15(1) 2009 (Treppen-Dosel, Tezontle): keine Tage bis Blüte, Fruchtansatz oder Reife.
- Revista Chapingo 31 (2025) e24011 und e25012: Feigen bzw. Text nicht extrahierbar, nicht einschlägig.
- Semina Ciências Agrárias 2011 (Raísa in NFT): DOAJ HTTP 403; Probenahmen nur zu festen DAT.
- Agrolink, agroportal.pt, Greenhouse Grower, UT W844-C: keine Hydroponik-Versuche oder nur allgemeine Angaben.

### Lückenliste nach Runde 5

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `wachstum.dauer`, `bluete.dauer`, `fruchtbildung_reife.dauer` | unverändert: nur offen, keine gültige Form (D für gültige Kandidaten) |
| Chili | `wachstum.dauer` | neu #3 30/33/45 Tage (A) |
| Chili | `bluete.dauer` | nur offen (#2 11, neu #3 11, Einzelwerte) |
| Chili | `fruchtbildung_reife.dauer` | nur offen (neu #7 58, Einzelwert) |
| Chili | `ernte_ab_d` | neu #1 102 Tage (A) |

## Runde 7 (12.11.2026): Phasendauern Tomate

Nur `pw.solanum_lycopersicum.wachstum.dauer`, `bluete.dauer` und `fruchtbildung_reife.dauer` (Ebene Art). Alle neuen Zeilen in `profilwert_offen.csv`, `status = entwurf`; kein Kandidat erfüllt die Form des Validators.

### Suchweg

- Revista Chapingo 18(2) 2012 (native Cherry-Tomaten auf Tezontle, in Runde 5 nicht erreichbar): aramara.uan.mx weiter unerreichbar; über die DOI-Weiterleitung `revistas.chapingo.mx` als PDF geladen und gelesen. Neu `wachstum.dauer#6`, `fruchtbildung_reife.dauer#4` (Tage ab Saat).
- Europe PMC (REST-Suche, Volltext-XML): «tomato» mit hydroponic, rockwool, nutrient film, coir und «days after transplanting», «first flower», «anthesis», «first harvest», «days after anthesis», «fruit set». Gelesen: Frontiers in Plant Science 2016 (NFT, Bari), New Phytologist 2020 (Steinwolle, Wageningen), Frontiers in Plant Science 2023 (Kokos-Tanks, Guangzhou). Neu `wachstum.dauer#3` bis `#5`, `fruchtbildung_reife.dauer#2`, `#3`.
- Portugiesisch («dias após o transplantio», florescimento, início da colheita, NFT): Treffer gefunden, aber alle brasilianischen Server (unicamp, ifto, ifmg, confea, Embrapa, scielo.br, redalyc 4457) lieferten keine Datei.
- Spanisch («ddt», «inicio de cosecha», «amarre de fruto», «primer corte», Tezontle, Despunte): Treffer geöffnet, ohne Tomaten-Phasendauern ab Umsetzen.
- UF/IFAS (Florida Greenhouse Vegetable Production Handbook HS785, HS940, Bericht 97-14 Perlite): nur Kalenderdaten.
- Fork Farms «Mini Tomatoes» und frankiesgarten.de Tomaten-Seite erneut gelesen: keine Tage oder Wochen bis Blüte, Fruchtansatz oder Ernte ab Umsetzen.

### Hinweise für den Lead

1. Keine Quelle nennt den Fruchtansatz als eigenen Zeitpunkt. Die drei Kandidaten für `fruchtbildung_reife` messen ab Blüte bzw. Anthese und umfassen damit Blüte und Fruchtbildung; für `bluete.dauer` allein gibt es keinen Wert.
2. Frontiers 2016 Table 3 ist eine Tabelle zur Planung der Nährlösung mit Phänologie je DAT (28 Blühbeginn erste Rispe, 117 erste Ernte); der Text nennt Erntebeginn 121 und 115 DAT für die zwei Versuche (Wintersatz Januar/Februar, Apulien).
3. New Phytologist 2020: Umsetzen erst mit 11 sichtbaren Blättern (rund 6 Wochen ab Saat, Anzucht 2 Wochen in Topferde, dann Steinwolle); Blüte 21.4 bis 22.6 Tage ab Umsetzen, Reife 67.0 bis 71.7 Tage nach Anthese.
4. Frontiers 2023: Umsetzen nach 15 Tagen Anzucht unter LED; erste Blüte 15.87 bis 16.80 Tage (Spalte «Time to first flower (day)», Bezug Umsetzen aus Zusammenhang).
5. Chapingo 2012: Saat 16. März, Umsetzen 15. April 2007 (Kalenderdaten, nicht umgerechnet); Text und Cuadro 1 widersprechen sich bei 109.6 dds (JCPRV-71 im Text, JCPRV-76 in der Tabelle).

### Verworfen

- Scientific Reports 9 (2019) (Perlit, NFT, DFT, Murcia): nur Probenahmen 25, 50, 101 DAT, keine Phänologie.
- Plants 2023 (PMC10097077, Blüte 20 und 27 Tage nach Umsetzen): Anbau in Erde.
- Plants 2026 (PMC13610534, Indien, geschlossene Hydroponik, Blüte 34.33 bis 52.33 DAT): Blattdüngung mit Zink-Nanopartikeln, Kontrollwert im Text (52.33) und in der Tabelle (T1 55.67) nicht eindeutig zuordenbar.
- PMC11375428 (2024, Micro-Tom, Pflanzenfabrik, Blüte 36.6 DAT): Steinwollwürfel 5 cm, Nährlösung im Text nicht eindeutig; genomeditierte Linien.
- PMC7753909 (Abwasser-Hydroponik, Ernte 72 bis 106 DAT): Nährlösung aus teilgereinigtem Abwasser, kein Blühtermin.
- PMC7961429, PMC10312241, PMC10628543: Probenahmen nach Anthese (DAA), keine Phasendauern.
- Hydroenv «Guía de Cultivo del Jitomate» (Cloudflare-Sperre), Revista Fitotecnia Mexicana 26(4) und INIFAP (keine Datei), UNAM-Lizentiatsarbeit (Fallstudie ohne Versuch).
- Fork Farms «support around weeks 6-8, right before fruit production»: Zeitpunkt der Stütze, keine Phasengrenze.

### Lückenliste nach Runde 7

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `wachstum.dauer` | nur offen: neu #3 28 DAT (Einzelwert, A), #4 21.4 bis 22.6 DAP (A), #5 15.87 bis 16.80 Tage (A), #6 42.4 bis 46.7 dds (A) |
| Tomate | `bluete.dauer` | D: keine Hydroponik-Quelle mit Tagen Blüte bis Fruchtansatz |
| Tomate | `fruchtbildung_reife.dauer` | nur offen: neu #2 89 Tage Blühbeginn bis erste Ernte (A), #3 67.0 bis 71.7 DAA (A), #4 96.0 bis 117.9 dds (A); alle ab Blüte, nicht ab Fruchtansatz |

## Runde 8 (13.11.2026): Blüte und Fruchtbildung Tomate

Nur `pw.solanum_lycopersicum.bluete.dauer` (Blüte bis Fruchtansatz) und `pw.solanum_lycopersicum.fruchtbildung_reife.dauer` (Fruchtansatz bis erste reife Frucht), Ebene Art. Alle neuen Zeilen in `profilwert_offen.csv`, `status = entwurf`; kein Kandidat erfüllt die Form des Validators (Dezimalwerte oder Einzelwerte). Neue Quellen: `unalm-tomate-mnb-tesis-2019` (B1), `frontiers-mo-genotyp-tomate-2018` (A), `sensors-cherry-greenhouse-ai-2020` (A).

### Suchweg

- Europe PMC (REST, Volltext-XML): tomato mit hydroponic, rockwool, soilless, perlite, coir, NFT und «fruit set» «days after transplanting», «from fruit set to», «anthesis to fruit set», «fruit set stage», «days after fruit set», «days to first fruit set», «fruit development period», «fruit growth period», «fruit set was determined» «days after anthesis». Gelesen u. a. PMC6328480, PMC7698269, PMC6515393, PMC11255863, PMC6403137, PMC13164892, PMC11882041, PMC12646150, PMC10319911.
- Beratung englisch: Alabama Extension (Greenhouse Tomato Production), UGA B1182, UF/IFAS HS169, Grodan-Whitepaper (Fruchtqualität), Tower Garden Tomaten: keine Tage Fruchtansatz bis Ernte.
- Japanisch («養液栽培» «着果から収穫まで»): Berichte der Präfekturen Akita, Ibaraki, Yamaguchi, Hokkaido: keine Tage ab Fruchtansatz.
- Spanisch («amarre de fruto» «ddt» Tezontle, «desde el cuajado hasta la recolección», «de cuajado a cosecha» hidropónico): Treffer Masterarbeit UNALM 2019 (CIHNM Lima) mit «Días a floración», «Días a fructificación», «Días a cosecha» ab Umsetzen; über die DSpace-REST-Schnittstelle als PDF geladen und gelesen.
- Portugiesisch («início da frutificação» «dias após o transplantio» hidropônico): Revista Ciência Agronômica, PAB 2007 (NFT Viçosa), Nativa, Embrapa: Fruchtansatz nur als Nährlösungsphase, ohne Tage.

### Neue Kandidaten (alle offen)

| kandidat_id | Wert | Quelle | grund |
|---|---|---|---|
| `bluete.dauer#2` | 14.00 bis 14.67 Tage (Fruchtansatz 28.00 bis 28.67 DDT minus Blüte 14.00 DDT) | UNALM-Tesis 2019, Cuadro 5 | Dezimalwerte, Bereich ohne typ |
| `fruchtbildung_reife.dauer#5` | 58.46 bis 59.13 Tage (erste Ernte 86.60 bis 87.13 DDT minus Fruchtansatz) | UNALM-Tesis 2019, Cuadro 5 | Dezimalwerte, Bereich ohne typ |
| `fruchtbildung_reife.dauer#6` | 35 Tage ab Markierung beim Fruchtansatz bis Handelsreife | Frontiers 2018 (Perlit) | Einzelwert, Probenahmeprotokoll |
| `fruchtbildung_reife.dauer#7` | 35 Tage Fruchtwachstum (Beginn sichtbares Fruchtwachstum bis Ernte der Rispe) | Sensors 2020 (Steinwolle) | Einzelwert, Rechenannahme der Autoren |

### Hinweise für den Lead

1. UNALM-Tesis 2019 ist die einzige Quelle mit Fruchtansatz als eigenem Zeitpunkt in Tagen ab Umsetzen («fructificación (desarrollo de primeros frutos)»). Blüte ist dort als «comenzaron a desarrollar el primer ramo floral» definiert, also Beginn der ersten Rispe und nicht ausdrücklich offene Blüte; alle Pflanzen 14 DDT.
2. UNALM-Tesis: Text und Cuadro 5 widersprechen sich bei der Spaltenzuordnung des Fruchtansatzes (28.67 laut Tabelle ConMNB Ar, laut Text ConMNB CAr) und bei der Ernte SinMNB Ar (Tabelle 87.13, Text 88.73; dann 60.20 Tage). Die Spanne der Kandidaten folgt der Tabelle. Substrat Ar ist Sand (inert), CAr Sand und Reisspelzen 1:1 (organischer Anteil); Anlage im CIHNM mit Schattennetz, Wetterstation mit Niederschlag, daher `umgebung_quelle = andere`. Masterarbeit ohne Begutachtung: Klasse B1 (Universität mit eigenen Hydroponik-Angaben), `quelle_klasse = universitaet_beratung`.
3. Frontiers 2018 und Sensors 2020 nennen je 35 Tage ab Fruchtansatz; beide sind Protokoll- bzw. Rechenwerte, keine gemessene Phasendauer. Sensors 2020 zeigt gemessene Fruchtwachstumsdauern nur in Abbildungen (nicht wörtlich lesbar).

### Verworfen

- PMC6403137 (2019, Phasen «flowering stage, first blossom to first fruit set» mit Datumsangaben): Anbau in Erde mit Salzzugabe in Containern und Freiland.
- PMC6515393 (Autonomous Greenhouse Challenge 2018): mittlere Fruchtwachstumsdauer 17.3 Tage gilt für Gurke, nicht Tomate.
- PMC11255863 (Kirschtomate, Kokos/Perlit, Palermo): keine Dauer ab Fruchtansatz.
- PMC12646150, PMC10319911 (Micro-Tom auf Steinwolle): Fruchtknotenwachstum 2 bis 4 DAA, kein Fruchtansatz als Phasengrenze.
- BUAP-Masterarbeit (Puebla, Bioles): Anbau in Erde (Bodenlösung mit Lysimetern).
- Revista Chapingo/Terra Latinoamericana (Redalyc 263119723001, 57311101006), MAPA-Hortícolas-Hefte (Galicien, Lorca, Almería): keine Hydroponik oder keine Tage ab Fruchtansatz.
- Costa Rica MAG F01-9820 (Phasen 31 bis 40 und 41 bis 79 DDT): laut Suchauszug Freiland, nicht geöffnet.
- Grodan-Whitepaper «Improving tomato fruit quality»: nur Risikofenster 10 bis 14 Tage nach Blüte (Blütenendfäule), keine Phasengrenze.
- Portalfrutícola «Manual de Producción de Tomate Bajo Invernadero» (60 bis 70 Tage Antesis bis Ernte, laut Suchauszug): Gewächshaus ohne Hydroponik-Angabe, zählt ab Antesis; nicht geöffnet.
- UNSM-Tesis 2023 (San Martín): Literaturarbeit ohne eigenen Versuch, zitiert die UNALM-Tesis.
- repositoriotec.tec.ac.cr (Costa Rica, Alter der Setzlinge), UTN Ecuador: keine Datei geladen.

### Lückenliste nach Runde 8

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `bluete.dauer` | nur offen: neu #2 14.00 bis 14.67 Tage (B1); kein gültiger Kandidat (D für gültige Form) |
| Tomate | `fruchtbildung_reife.dauer` | nur offen: neu #5 58.46 bis 59.13 Tage (B1), #6 35 Tage (A), #7 35 Tage (A); dazu #2 bis #4 aus Runde 7 (ab Blüte, verworfen); kein gültiger Kandidat |

## Runde 9 (13.11.2026): Blütedauer Tomate

Nur `pw.solanum_lycopersicum.bluete.dauer` (offene Blüte, BBCH 60/61, bis Fruchtansatz, BBCH 71), Ebene Art. Kein neuer Kandidat, keine neue Quelle.

### Suchweg

- Europe PMC (REST, Volltext-XML): tomato mit hydroponic, rockwool, soilless und «BBCH» mit anthesis/«fruit set»; «days to fruiting», «days to fruit setting», «days to 50% fruit set», «days to first fruiting», «first fruit setting»; «fruit set was (recorded|scored|determined)» mit «after anthesis»/«DAA». Gelesen: PMC12328372, PMC4235429, PMC13274057, PMC10142461, PMC12432177, PMC13360295, PMC10009779, PMC6211714, PMC6339924, PMC8777011.
- Websuche englisch «days from anthesis to fruit set», «from flowering to fruit set» mit hydroponic/rockwool/plant factory; türkisch («topraksız domates» «ilk çiçeklenme» «meyve tutumu»); chinesisch («番茄 基质栽培 始花期 坐果期 定植后»).
- University of Arizona CEAC, Workshop «Module 7 Tomato Flowers and Fruit» (2026, PDF) gelesen.
- Rise Gardens Blog (zwei Tomatenartikel) mit curl gelesen.

### Verworfen

| Quelle | Grund |
|---|---|
| Arizona CEAC Module 7 (2026): «Open flowers are ready for pollination (anthesis)» «After ~2 days, petals close and then fall off» | Lebensdauer der Einzelblüte (Schliessen der Kronblätter), nicht Blühbeginn bis Fruchtansatz; Fruchtansatz nur «visually confirm fruit set», ohne Tage |
| Frontiers 2014 PMC4235429 (Leitfaden Tomate in Klimakammern): «between 6 and 8 weeks after flowering fruits will reach the (red) ripe stage» | Blüte bis Reife, kein Fruchtansatz; zitiert Literatur ohne Systemangabe |
| PMC13274057, PMC12432177, PMC8777011, PMC10319911 und weitere Treffer zu «fruit set» mit DAA | Probenahmen oder Pflanzenmarkierung an festen Tagen nach Anthese (Protokoll), keine gemessene Dauer bis Fruchtansatz; PMC13274057 ist Peperoni |
| Rise Gardens Blog (Kirschtomaten, Hydroponik) | nur erste Ernte 55 bis 70 Tage ab Umsetzen, keine Blüte- oder Fruchtansatztage |
| JASHS (Scribd-Kopie, Klimakammer, 'Azes'): Tage Anthese bis Reife | laut Suchauszug Klimakammer ohne Hydroponik, ab Anthese bis Reife; Scribd-Kopie nicht geöffnet |
| Turkish Journal of Agriculture, Dergipark-Treffer (Kokopit, Perlit) | Auszüge nur Tage bis Blüte bzw. EC je Phase, kein Fruchtansatz in Tagen |
| Chinesische Treffer (casb.org.cn, napstic), Taiwan MOA A02_2 (PDF, Text nicht extrahierbar) | Erde bzw. ohne Phasentage; Taiwan-Merkblatt allgemeine Kulturübersicht |

### Lückenliste nach Runde 9

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `bluete.dauer` | unverändert D für gültige Form: keine Hydroponik-Quelle mit Tagen Blühbeginn bis Fruchtansatz; offen nur #1 (UA CEAC, verworfen) und #2 (UNALM 2019, verworfen) |

## Runde 10 (13.11.2026): Blütedauer Tomate nach Entscheid 0022

Nur `pw.solanum_lycopersicum.bluete.dauer` (offene Blüte, BBCH 60/61, bis Fruchtansatz, BBCH 71), Ebene Art. Nach Entscheid 0022 auch Anbauquellen (Erde, Gewächshaus, Beratung, Hersteller) mit höchstens Klasse C. Vier neue Kandidaten `#3` bis `#6`, alle in `profilwert_offen.csv` (Einzelwerte bzw. zwei Zeitpunkte ohne Bereich), `status = entwurf`. Vier neue Quellen.

### Suchweg

- Bisherige Verwerfungen geprüft: #1 (UA CEAC) und #2 (UNALM 2019) wurden nicht wegen fehlender Hydroponik verworfen, also nicht wiederholt. PMC6403137 (Runde 8, nur wegen Erde verworfen) nennt nur Kalenderdaten; nicht wieder aufgenommen, weil der Lead dann Daten statt Tagen umrechnen müsste. Plants 2023 PMC10097077 (Runde 7) nennt nur Tage bis Blüte, keinen Fruchtansatz.
- Websuche englisch: «fruit set» «days after anthesis», «days to first flowering» «days to first fruit set» (cherry, polyhouse, cocopeat, fertigation), «flowering truss» «setting truss», BBCH 61/71 tomato days after transplanting.
- Websuche deutsch («Tage nach der Blüte» Fruchtansatz) und spanisch («días a floración» «días al cuajado» invernadero cherry).
- Gelesen: Rev. Colomb. Cienc. Hortic. 2018 (PDF), Resumen-Folien Tesis La Molina (Tomate miniatura, Valle de Mala, PDF), Vegetos 2024 (Abstract-Seite), Haifa Crop Guide Tomate (curl), AHDB Knowledge Library «Tomato flower structure and fertilisation».

### Neue Kandidaten (alle offen)

| kandidat_id | Wert | Quelle | Klasse | grund |
|---|---|---|---|---|
| `bluete.dauer#3` | 30 Tage «De flor a fruto de tamaño típico» (BBCH 601 bei 44 ddt bis 701 bei 74 ddt) | Rev. Colomb. Cienc. Hortic. 2018, Figuras 1 bis 3 | C | Einzelwert; Bezug BBCH 61 bis 71 passt genau zum Wechselmerkmal; Medium nicht genannt |
| `bluete.dauer#4` | Blüte 42.3 DDT, Fruchtansatz 57.2 DDT (Mittel 11 Cherry-Cultivare) | Tesis La Molina, Valle de Mala (Folien) | C | zwei Einzelwerte, Dezimal; Erde; Differenz bildet der Lead |
| `bluete.dauer#5` | erste Blüte 20.00 Tage, erster Fruchtansatz 24.37 Tage (beste Behandlung) | Vegetos 2024 (Abstract) | C | zwei Einzelwerte, Dezimal; Zählbeginn nicht genannt; nur Abstract |
| `bluete.dauer#6` | Stufe «flowering» 10 Tage (Schätzung) | Haifa Crop Guide Tomate, Düngeplan Israel | C | Einzelwert; Stufe nicht als Blüte bis Fruchtansatz definiert; Erde |

### Hinweise für den Lead

1. `#3` ist die einzige Quelle, die die Phase nach der BBCH-Skala für Solanaceen abgrenzt (601 Floración, 701 Formación del fruto) und die Dauer selbst nennt («30 d» für alle drei Genotypen). Einschränkung: Blütenstände zwischen 22 und 36 ddt wurden entfernt, die Blüte bei 44 ddt betrifft also nicht den ersten angelegten Blütenstand; Gewächshaus Bogotá 14 bis 30 °C (kühl).
2. `#4` und `#5` liefern je zwei Zeitpunkte derselben Quelle; die Differenzen (nicht eingetragen) liegen weit auseinander. In `#4` ist der PDF-Text spaltenverschoben, nur die Zeile PROMEDIO ist eindeutig.
3. `#6` ist schwach (Düngeplan-Stufe, Schätzung); aufgenommen nur als weitere Quelle.

### Verworfen

| Quelle | Grund |
|---|---|
| AHDB Knowledge Library «Tomato flower structure and fertilisation» | nur Narbenempfängnis, Pollenschlauch und Befruchtung in Stunden; kein Fruchtansatz in Tagen |
| Agronomy 14(3):556 (2024, Cherry-Tomate Gewächshaus, Stadien Anthese bis Fruchtansatz je Blütenstand) | MDPI und DOAJ liefern 403, Europe PMC ohne Eintrag; nicht gelesen |
| SARE «tomato hydroponics» (PDF) | Link liefert HTML statt PDF |
| Frontiers 2023 (Tsukuba, Bestäubung), Springer-Kapitel «Fruit Set and Temperature Stress» | nur Stunden nach Bestäubung bzw. empfindliche Tage vor Anthese |
| SKUAST-K Cherry-Genotypen 2018, IJCMAS 2018, Madras Agric. J. 2017 | laut Auszug nur Tage bis Blüte, kein Fruchtansatz in Tagen |
| Blogs und Ratgeber (tomatodirt, freshroot, scaleandstem, mundohuerto, gardeningknowhow) | keine Gartenbau-, Beratungs- oder Herstellerquelle im Sinn von Entscheid 0022 |
| Artikel 2018 zur Phänologie von Cherrytomaten (Horticultura Argentina, Tage und Wärmesumme bis Blüte und Fruchtbildung) | nicht mehr abgerufen (Zeitbudget); Kandidat für eine weitere Runde |

### Lückenliste nach Runde 10

| Art | Phase / Feld | Stand |
|---|---|---|
| Tomate | `bluete.dauer` | kein Kandidat in Validatorform; offen neu #3 (30 Tage, BBCH 61 bis 71), #4 (42.3 und 57.2 DDT), #5 (20.00 und 24.37 Tage), #6 (10 Tage); Entscheid durch den Lead nach 0018 und 0022 (eigener Wert) |

## Runde 11 (#242)

Gesucht: `ernteintervall_d`, `schnitte_max`, `kulturdauer_max_d` für `solanum_lycopersicum` und `capsicum_annuum`, Kulturform `dauerkultur_frucht`. Abruf 18.11.2026.

### Suchweg

- Bekannte Quellen erneut gelesen: UA/CEAC Kapitel 3 (Anbauplanung), Alberta «Production of sweet bell peppers», frankiesgarten.de Tomaten und Paprika, Fork Farms Mini-Tomaten und Mini-Paprika, La Molina «Pimiento hidropónico» (Boletín 46).
- Neu: UA/CEAC Kapitel 8 «Harvesting», UA Tomato Workshop 2026 Modul 5, UT/UF W 844-C (Fruchtgemüse in Hydroponik).
- Websuche: «hydroponic greenhouse tomato harvested times per week», «bell pepper rockwool number of harvests days after transplanting», «sweet pepper rockwool crop end week 52».

### Neue Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.solanum_lycopersicum.dauerkultur_frucht.kulturdauer_max_d#1` | 364 Tage ab Saat («52 364 Remove Plants») | UA Tomato Workshop 2026, Modul 5 | B1 |
| `ak.capsicum_annuum.dauerkultur_frucht.ernteintervall_d#1` | 1 Woche («once a week»; Umrechnung D4 durch den Lead) | UA/CEAC Kapitel 8 | B1 |

### Offene Werte (Form passt nicht, kein Kandidat)

| Art, Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| Tomate, `ernteintervall_d` | «Tomato fruit should be harvested every 3-4 days or 2-3 times / week.» (S. 8-2, «HARVESTING», «Tomato»; im Kurs selbst «we will only harvest once a week» wegen Stundenplan) | UA/CEAC Kapitel 8 (B1) | Bereich ohne typischen Wert; das Feld ist eine Ganzzahl, Wahl durch den Lead |
| Paprika, `ernteintervall_d` | «se cosecha uno o tres por semana» (Abschnitt «COSECHA») | La Molina, Boletín 46 «Pimiento hidropónico» (Steinwolle) | Häufigkeit je Woche als Bereich, kein Intervall in Tagen |
| Tomate, `kulturdauer_max_d` | «Seed late July, transplant early August, plant 1-month-old seedlings late August. Harvest late October until May or June. Plants in 9-10 months» (S. 3-1, Example 1) | UA/CEAC Kapitel 3 (B1) | Monate, Bereich, ab Pflanzung statt ab Saat |
| Tomate, `kulturdauer_max_d` | «Greenhouse hydroponic tomatoes are grown for ~9 months» und «Yield can decline after ~9 months of continuous production» | UA Tomato Workshop 2026, Modul 5 | Monate, Zählbeginn nicht genannt |
| Tomate, `kulturdauer_max_d` | «Harvest started at 71 days after transplanting (DAT) and ended at 91 DAT.» | CIGR NFT 2025 (A, schon Quelle von `ernte_ab_d#1`) | ab Umsetzen; Anzuchtdauer in derselben Quelle nicht eindeutig (Widerspruch «harvested after 85 days from sowing»); Versuchsende, kein Kulturende |

### Verworfen

| Quelle | Grund |
|---|---|
| frankiesgarten.de Tomaten («Ernte von Anfang Juli bis Mitte Oktober», «Aussaat ab 20. März») | nur Monatsangaben, keine Zahl in Tagen oder Wochen; kein Ernteintervall |
| frankiesgarten.de Paprika | keine Zahl zu Intervall, Ernten oder Kulturende |
| Fork Farms Mini-Tomaten und Mini-Paprika | nur Tage bis Ernte (50-55, 75-90), nichts zu Intervall oder Ende |
| UT/UF W 844-C | «harvest can continue for several months» ohne Zahl |
| UF/IFAS HS368 (Paprika-Sortenversuch, Pinienrinde unter Schattierung, laut Suchauszug Ernte alle 7 bis 14 Tage) | Pinienrinde nicht als inertes Hydroponik-Substrat geführt, offene Schattenhalle; nicht gelesen |
| Chapingo 2011 (Phänologie Paprika) | redalyc liefert 403; die vorhandene Zusammenfassung nennt nur Tage bis Erntebeginn |

### Lückenliste nach Runde 11 (Klasse D)

| Art | Feld | Stand und was Anbauquellen sagen |
|---|---|---|
| Tomate | `ernteintervall_d` | nur Bereich «every 3-4 days» (UA/CEAC, offen oben); Lead wählt |
| Tomate | `schnitte_max` | keine Quelle nennt eine Zahl der Pflückgänge (Auftrag: nur dann); Feld leer lassen |
| Paprika | `schnitte_max` | keine Quelle nennt eine Zahl der Pflückgänge; Feld leer lassen |
| Paprika | `kulturdauer_max_d` | keine hydroponische Zahl in Tagen oder Wochen. Alberta (Steinwolle/Kokos, B1) nennt Saat «around November 15» und «December is usually the month when crops are pulled» (Jahreskultur, nur Monate; https://www.alberta.ca/production-of-sweet-bell-peppers); La Molina Boletín 46 nennt Saat Mitte Oktober, Ernte bis November (https://www.lamolina.edu.pe/hidroponia/Boletin46/PIMIENTO_HIDROPONICO_RESH.pdf). Nächstliegende Analogie: Jahreskultur wie bei der Tomate (364); Entscheid durch den Lead |

## Runde 12 (#250)

Gesucht: Tomate `ernteintervall_d`, `schnitte_max`; Chili `schnitte_max`, `kulturdauer_max_d` (je `dauerkultur_frucht`). Abruf 19.11.2026. Kein neuer Kandidat.

### Suchweg

- «hydroponic tomato rockwool harvested twice a week / once a week», «tomato soilless a total of harvests», «pepper hydroponic last harvest days after transplanting number of harvests», «greenhouse sweet pepper rockwool end of crop weeks after sowing».
- CIGR NFT 2025 und Chapingo 2012 (Tomate) erneut gelesen: keine Erntefrequenz, keine Zahl der Pflückgänge.

### Offene Werte (Form passt nicht, kein Kandidat)

| Art, Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| Tomate, `ernteintervall_d` | «Fruits were harvested two times per week.» (Abschnitt «Harvest») | Frontiers Plant Sci 2021, «Organic Waste-Based Fertilizer in Hydroponics Increases Tomato Fruit Size but Reduces Fruit Quality», https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2021.680030/full (Steinwollwürfel, Blähton, Niederdruck-Hydroponik) | Häufigkeit je Woche, kein Intervall in ganzen Tagen |
| Tomate, `ernteintervall_d` | «Tomatoes are harvested 2-4 times weekly, as they start to ripen.» | U.S. Greenhouse/Hothouse Hydroponic Tomato Timeline (IPM Centers), https://ipmdata.ipmcenters.org/documents/timelines/USgreenhousetomato.PDF | Häufigkeit als Bereich |

### Verworfen

| Quelle | Grund |
|---|---|
| Acta Hort. 819 (2009), Tomate auf wiederverwendeten Steinwollmatten («36 harvests» in 171 Tagen laut Suchauszug) | Volltext nur auf ResearchGate bzw. CroRIS mit Warteseite, nicht automatisch abrufbar |
| Horticulturae 8(3) 272 (Hanffaser und Steinwolle, wöchentliche Ernte über 24 Wochen) | MDPI 403, Kopie bei d-nb.info mit TLS-Fehler nicht abrufbar |
| Horticulturae 12(6) 655 bzw. Preprint (Capsicum, Hydroponik im Low-Tech-Gewächshaus, sechs Ernten) | Zahl der Ernten im Versuchszeitraum, keine Aussage zur Kultur (Versuchsende) |
| ScienceDirect «Biquinho»-Paprika (Ende 163 Tage ab Saat) | Versuchsende, Volltext gesperrt |
| truleaf.org, herbals.co.nz, lanitexhydrogarden.com.au, pepperseeds.ca | Praxisblogs ohne Beleg bzw. Saatgut-Händler |

### Lückenliste Runde 12 (Klasse D)

| Art | Feld | Stand und was Anbauquellen sagen |
|---|---|---|
| Tomate | `ernteintervall_d` | nur Häufigkeiten je Woche («2-3 times / week» UA/CEAC, «two times per week» Frontiers 2021, «2-4 times weekly» IPM Centers); Wahl durch den Lead |
| Tomate | `schnitte_max` | keine Zahl der Pflückgänge je Pflanze; IPM Centers nennt «harvest 20-35 weeks from one plant» (https://ipmdata.ipmcenters.org/documents/timelines/USgreenhousetomato.PDF) |
| Chili | `schnitte_max` | keine Quelle nennt eine Zahl der Pflückgänge je Pflanze |
| Chili | `kulturdauer_max_d` | keine hydroponische Zahl in Tagen oder Wochen ab Saat; Alberta (Steinwolle) nennt «approximately 20 weeks (4 months) from seeding the crop to first pick» und «The greenhouses are empty for only 2 or 3 weeks during the year» (Jahreskultur, https://www.alberta.ca/production-of-sweet-bell-peppers) |

## Runde 13 (#258)

Gesucht: Tomate `ernteintervall_d`, `schnitte_max`; Chili `schnitte_max`, `kulturdauer_max_d` (je `dauerkultur_frucht`). Abruf 21.11.2026.

### Suchweg

- «hydroponic tomato "harvested every" days rockwool NFT», «tomato soilless "were harvested at" "day intervals" hydroponic greenhouse», «hydroponic tomato "a total of" harvests pickings perlite NFT», «dwarf tomato vertical farm LED hydroponic harvested every days».
- Chili: «Capsicum annuum hydroponic harvests days after sowing crop terminated», «chili pepper indoor vertical farm LED hydroponic harvested weekly final harvest», «greenhouse hydroponic hot pepper perlite weeks after seeding crop removed», frankiesgarten.de Chili (nur Erd-Ratgeber gefunden).
- Gelesen: JKSUS 2023 (Perlit, Volltext frei), IntechOpen 2023 «Hydroponic Production Systems in Greenhouses», VTechWorks-Masterarbeit 2023 «Dwarf Tomatoes in an Indoor Vertical System» (NFT, Steinwollwürfel 25 mm, LED), JABFQ 2015 (Steinwollersatz), Horticultura Brasileira 2014 (Perlit), Virginia Tech SPES-466.

### Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.solanum_lycopersicum.dauerkultur_frucht.ernteintervall_d#1` | 7 Tage («Every-seven days … were harvested», Abschnitt 2.2) | JKSUS 35(2) 102515, Perlit-Hydroponik im Glasgewächshaus | A |

### Offene Werte (Form passt nicht, kein Kandidat)

| Art, Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| Tomate, `ernteintervall_d` | «Brix measurements were recorded at the time of each harvest, which took place at two- and three-day intervals» (S. 6, «Data Collection»); S. 5 «harvested twice weekly until the study concluded at 92 days after transplant (DAT)» | VTechWorks, Masterarbeit Virginia Tech 2023 «Dwarf Tomatoes in an Indoor Vertical System», https://vtechworks.lib.vt.edu/items/b4b2537d-6ece-481a-a18e-57fcc4cea71f (NFT indoor mit LED, Anzucht in Grodan-Würfeln 25 mm; entspricht der Anlage) | Bereich 2 bis 3 Tage ohne typischen Wert; Wahl durch den Lead |
| Tomate, `ernteintervall_d` | «every 3 to 5 days in tomatoes» (Abschnitt 2.2.3 «Plant care measures and harvest»; dieselbe Stelle: «every 10 to 14 days in peppers») | IntechOpen 2023, «Hydroponic Production Systems in Greenhouses», DOI 10.5772/intechopen.113056, https://www.intechopen.com/chapters/88713 | Bereich ohne typischen Wert |
| Tomate, `ernteintervall_d` | «fruits were collected from 48 plants per treatment 3 times per week» (Material and methods) | Horticultura Brasileira 32 (2014) 385-390, Perlit, https://www.scielo.br/j/hb/a/9xHsqcHqdhpVRfDVgdRJfnr/?lang=en | Häufigkeit je Woche, kein Intervall in Tagen |

### Verworfen

| Quelle | Grund |
|---|---|
| JABFQ 88 (2015) 68-77, Steinwollersatz für Tomate | nur «harvested, counted and weighed weekly», keine Tageszahl, keine Zahl der Ernten |
| Horticultura Brasileira 2014 (Perlit) | Ernte 19.5. bis 20.7. «3 times per week», keine Zahl der Pflückgänge; Kulturende Woche 21 nach Pflanzung (Tomate `kulturdauer_max_d` ist schon freigegeben) |
| Virginia Tech SPES-466 | Versuch wegen COVID-19 abgebrochen, keine Erntefrequenz und keine Zahl der Ernten |
| Frontiers Plant Sci 2023 (Capsicum, Steinwolle, 10.3389/fpls.2023.1280314) | Ernte nach Tagen ab Bestäubung für Probenahme, keine Kulturangabe |
| Bio-Stimulanz-Studie Capsicum (ResearchGate, «seven harvests») | ResearchGate, Versuchszeitraum ohne Aussage zur Kultur |
| frankiesgarten.de Chili, familie.de, utopia.de, gartenjournal.net (Überwintern) | keine Hydroponik-Quelle bzw. Topf mit Erde |

### Lückenliste Runde 13 (Klasse D)

| Art | Feld | Stand und was Anbauquellen sagen |
|---|---|---|
| Tomate | `schnitte_max` | keine hydroponische Quelle nennt eine Zahl der Pflückgänge je Pflanze bis zum Ersatz; Studien nennen nur Häufigkeiten (2 bis 3 je Woche) und Erntezeiträume (Horticultura Brasileira 2014: 19.5. bis 20.7., https://www.scielo.br/j/hb/a/9xHsqcHqdhpVRfDVgdRJfnr/?lang=en) |
| Chili | `schnitte_max` | keine frei lesbare hydroponische Quelle; Container-Farm-Studie (DWC, LED) laut Suchauszug «harvested weekly over four harvest days» am Kulturende, Volltext gesperrt (siehe unten) |
| Chili | `kulturdauer_max_d` | keine frei lesbare hydroponische Zahl ab Saat; Alberta (Steinwolle) nur Monate bzw. Wochen bis zur ersten Ernte (https://www.alberta.ca/production-of-sweet-bell-peppers); Container-Farm-Studie gesperrt (siehe unten) |

### Nur im Browser lesbar

| Rang | Artikelseite | erwartete Fundstelle | Feld |
|---|---|---|---|
| 1 | «Experimental life cycle assessment of container-based vertical farming of chili pepper under two light intensities and three energy supply scenarios», Resources, Environment and Sustainability 2026, 100342, DOI 10.1016/j.resenv.2026.100342, https://www.sciencedirect.com/science/article/pii/S2666916126000563 (403; TUM-Repositorium mediatum mit Anubis-Sperre) | Methoden, Abschnitt Anbau und Ernte: Saat, Umsetzen, Dauer der Kultur in Tagen bzw. Wochen, Satz «harvested weekly over four harvest days, corresponding to the final four weeks of the cultivation period» (DWC, LED, Sorte 'Sweet Heat') | Chili `schnitte_max`, `kulturdauer_max_d` (auch `ernteintervall_d`) |
| 2 | «Capsicum annuum in vertical indoor farming: yield and capsaicinoid responses to reduced light and additional UV-A», Scientia Horticulturae 350 (2025) 114364, DOI 10.1016/j.scienta.2025.114364, https://www.sciencedirect.com/science/article/pii/S0304423825004133 | Material und Methoden: Kulturdauer ab Saat, Erntetermine bzw. Zahl der Ernten | Chili `kulturdauer_max_d`, `schnitte_max` |

## Runde 14 (#266)

Gesucht: Tomate `schnitte_max`; Chili `schnitte_max`, `kulturdauer_max_d` (je `dauerkultur_frucht`). Abruf 22.11.2026.

### Suchweg

- «hydroponic sweet pepper rockwool weeks after sowing last harvest crop removed», «sweet pepper greenhouse rockwool year-round crop cycle weeks», «hydroponic greenhouse pepper crop is terminated plants are removed», «hydroponic chili pepper flushes harvests before replacing indoor LED».
- Hersteller hydroponischer Indoor-Systeme: LetPot (DWC-Anleitung Paprika), Gardyn Help Center, AeroGarden-FAQ (Scotts Miracle-Gro), Rise Gardens.
- Spanischsprachige Hydroponik-Literatur zu Kulturzyklen: «chile pimiento invernadero hidroponia cortes ciclo de cultivo», «tomate hidropónico ciclo largo cortes número de cortes por ciclo»; gelesen: Agric. Téc. Méx. 35(1) 2009 (PDF scielo.org.mx), Agrociencia 51(4) 2017, Agrociencia 48(2) 2014 (PDF scielo.org.mx), Span. J. Agric. Res. 6(3) 2008 (PDF dialnet).

### Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.capsicum_annuum.dauerkultur_frucht.kulturdauer_max_d#2` | 12 Monate («average lifespan for fruiting vegetables is about 12 months», Paprika ausdrücklich genannt; Zählbeginn nicht genannt) | AeroGarden-FAQ | B2 |
| `ak.capsicum_annuum.dauerkultur_frucht.kulturdauer_max_d#3` | 213 Tage ab Saat (55 dds Umsetzen plus 158 Tage bis Ende der Ernte) | Agric. Téc. Méx. 2009, Tezontle mit Nährlösung | A |
| `ak.capsicum_annuum.dauerkultur_frucht.kulturdauer_max_d#4` | 10 Monate (langer Jahreszyklus; kurzer Zyklus 6 Monate; Zählbeginn nicht genannt) | Span. J. Agric. Res. 2008, Steinwolle | A |
| `ak.capsicum_annuum.dauerkultur_frucht.schnitte_max#1` | 11 («11 cortes … durante 61 días de cosecha», danach Zyklusende) | Agric. Téc. Méx. 2009 | A |
| `ak.solanum_lycopersicum.dauerkultur_frucht.schnitte_max#1` | 5 («Los cortes de fruto fueron cinco», Zyklus nach 114 ddt abgeschlossen) | Agrociencia 2014, Tezontle mit Nährlösung | A |

### Hinweise für Methodenprüfung und Lead

- Die beiden mexikanischen Studien beschreiben ein **Kurzzyklus-System** (entspitzte Pflanzen, hohe Dichte, eine Ernteperiode, danach Ersatz; 2.3 bzw. 3 Zyklen je Jahr). Das ist eine Aussage zur Kultur (Zyklus abgeschlossen, neue Pflanzen), nicht nur ein Versuchsende; es ist aber keine langlaufende Dauerkultur wie im Regal. Passt die Kulturform nicht, sind `kulturdauer_max_d#3`, `schnitte_max#1` (Chili) und `schnitte_max#1` (Tomate) zu verwerfen. Die Tomate-Zahl 5 widerspricht der freigegebenen Tomate-Kulturdauer 364 Tage mit Intervall 7 Tage (Langzyklus).
- AeroGarden: `anbaumethode` als `dwc` geführt (Wurzeln im Wassertank mit Flüssignährstoff, Seite nennt «indoor hydroponic system»; die Seite nennt den Systemtyp nicht wörtlich). Die Angabe gilt für Fruchtgemüse allgemein mit «tomatoes or peppers» als Beispiele; ob das Konzept 9.3 Regel 4 (gleiche Art) genügt, entscheidet die Methodenprüfung.
- Span. J. Agric. Res. 2008: Die 10 Monate stehen in der Einleitung als Praxis im beheizten Gewächshaus; der Versuch selbst lief auf Steinwolle mit Nährlösung (Zyklen von etwa 6 Monaten «Following the cultural practices of the local growers»). Klasse A nach Studientyp; kein gemessener Wert für die 10 Monate.

### Offene Werte (Form passt nicht, kein Kandidat)

| Art, Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| Chili, `kulturdauer_max_d` | «En ambos sistemas, el ciclo de cultivo dura de 8 a 10 meses del trasplante a la cosecha, más 45 a 60 d que la plántula se desarrolla en el semillero» (Einleitung, Holländisches und Spanisches System) | Agrociencia 51(4) 2017, «Producción de pimiento morrón (Capsicum annuum L.) en ciclos cortos», https://www.scielo.org.mx/scielo.php?script=sci_arttext&pid=S1405-31952017000400437 | zwei Bereiche in verschiedenen Einheiten (Monate und Tage); Satz nennt kein Hydroponik-System (Zitat aus Literatur) |
| Chili, `kulturdauer_max_d` | «Un ciclo de cultivo dura cuatro meses, si el fruto se cosecha con su color final, a partir del trasplante de plántulas de 60 d» (Diskussion) | Agrociencia 51(4) 2017 (Tezontle-Hydroponik) | Monate ab Umsetzen plus Tage Anzucht gemischt; Zitat aus anderer Arbeit; Kurzzyklus |
| Chili, `kulturdauer_max_d` | «el ciclos de cultivo es de 9 a 11 meses» (Einleitung, holländischer Schnitt) | Agric. Téc. Méx. 2009 | Satz nennt kein Hydroponik-System, Zitat aus Literatur, Zählbeginn nicht genannt |

### Verworfen

| Quelle | Grund |
|---|---|
| LetPot «How to grow Hydroponic Bell Peppers indoors» | nur «60 to 90 days after planting» bis Reife, keine Zahl zu Ernten oder Kulturende |
| Gardyn Help Center «How do I know when to remove a plant» | nur «several months», keine Zahl |
| Rise Gardens «All about peppers» | nur Tage bis zur ersten Ernte, keine Zahl zu Ernten oder Ende |
| SDSU Extension P-00337 (Hydroponik-Leitfaden 2025) | keine Angaben zu Ernten oder Kulturende bei Tomate und Paprika |
| dutchgreenhouses.com «Sweet pepper» | «long-cycle crop planted once and carried through most of the year» ohne Zahl; Substrat ohne Nährlösungsangabe |
| UGA Extension B1182 «Greenhouse Vegetable Production» | Tomate «Over the 10 months the plants are in production» (Tomate `kulturdauer_max_d` ist schon freigegeben); Paprika ohne Zahl |
| hydroenv.com.mx (Jitomate-Leitfaden, laut Suchauszug Ersatz «cada cinco meses») | Cloudflare-Sperre; betrifft nur Tomate `kulturdauer_max_d` (schon freigegeben), daher nicht unter «Nur im Browser lesbar» |
| Hobby- und Ratgeberseiten (peppergeek, hackaday, thehotpepper, mayfairfarms, hydrogreenspace, newsbytesapp) | Foren bzw. Praxisblogs ohne Beleg |

### Lückenliste Runde 14 (Klasse D)

| Art | Feld | Stand und was Anbauquellen sagen |
|---|---|---|
| Tomate | `schnitte_max` | für den Langzyklus keine Zahl der Pflückgänge je Pflanze; nur der Kurzzyklus-Kandidat (5, entspitzt über drei Trauben) |
| Chili | `schnitte_max` | für den Langzyklus keine Zahl; nur der Kurzzyklus-Kandidat (11); Span. J. Agric. Res. 2008 nennt «Hand harvests … twice weekly until the following crop cycle» ohne Gesamtzahl |

### Nur im Browser lesbar

Keine neuen Einträge; die zwei Einträge aus Runde 13 (Container-Farm-Studie Chili, Scientia Horticulturae 2025) gelten weiter.

## Runde 15 (#290)

Auftrag `teile/auftrag_runde-15.md`, Abschnitte A bis E. Abruf 28.11.2026. Alle neuen Zeilen `status = entwurf`, Nummern fortlaufend nach den bestehenden Kandidaten derselben `zeile_id` (über `profilwert.csv` und `profilwert_offen.csv` gezählt). Bestehende Zeilen unverändert.

### Suchweg

- A Systemeignung: Websuche «deep water culture» mit tomato, pepper, Capsicum; Europe PMC (REST) «deep water culture» bzw. «floating raft», «kratky», «non-circulating» mit tomato und pepper; Kratky-Veröffentlichungen der University of Hawaii (Wheel Garden, Projektseite NIFA) nach Paprika durchsucht; indonesische Kratky-Arbeiten zu Cabai; Extension-Merkblätter zu DWC-Eimern (UF/IFAS Volusia, University of Missouri über SARE, University of Minnesota).
- B Schmale Bänder Tomate: Alberta «Tomato plant propagation», UA/CEAC Kapitel 6 und 10, UA Workshop Modul 2 und Arbeitsheft 2026, Alabama ANR-2954, SARE/Missouri «Production steps», Grodan 6-Phasen-Beratung (Prestige 10 cm), Frontiers 2023 (LED-Sämlinge, PMC10400448), VTechWorks-Masterarbeit 2023 (Zwergtomaten indoor, NFT, Grodan-Würfel 25 mm, LED); Websuchen «tomato seedlings» mit «pH was maintained» und Bereichen.
- C Umsetztag: dieselben Anzuchtquellen, dazu Alberta «Production of sweet bell peppers», BMC Plant Biology 2024 (Paprika in belüfteten Eimern), Revista Chapingo 17(2) 2011 (Paprika, Auflaufen 16 dds, Umsetzen 67 dds), La Molina Boletín 46.
- D Stammwerte: frankiesgarten.de Tomaten und Paprika (Volltext), Alberta Tomate und Paprika, Kratky 2005 (Wasserbedarf), Frontiers 2016 NFT Bari (PMC4876364, Lösungsverbrauch je Pflanze), Frontiers 2018 Paprika NFT (PMC6117410), BC Ministry of Agriculture «Pythium diseases of greenhouse vegetables», SciELO-Review zu Pythium in Hydroponik (nur Suchauszug), Websuchen zu Photoperiode (tagneutral) und zu Liter je Pflanze im DWC.
- E Katalog: alle neun `shop_link` aus `sorten.csv` (saemereien.ch) mit curl geladen, Reiter «Beschreibung» und Tabelle «Produkteigenschaft» gelesen; Züchterseiten für fehlende Höhen gesucht (Quedlinburger), nicht gefunden.

### Kandidaten

| Abschnitt | kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|---|
| A | `art.solanum_lycopersicum.systemeignung#2` | `dwc` («Floating Raft or Deep Water Culture (DWC) … air pump. Can be used for miniature tomato varieties.») | University of Missouri Extension (SARE) | B1 |
| A | `art.solanum_lycopersicum.systemeignung#3` | `dwc` (DWC-Eimer mit Luftpumpe und Luftstein, «suitable for … Tomatoes - Peppers») | UF/IFAS Extension Volusia County | B1 |
| A | `art.capsicum_annuum.systemeignung#1` | `dwc` (Eimer mit 4 l belüfteter Nährlösung, Luftpumpe 2 W) | BMC Plant Biology 2024 | A |
| A | `art.capsicum_annuum.systemeignung#2` | `dwc` (wie Tomate #3) | UF/IFAS Extension Volusia County | B1 |
| B | `pw.solanum_lycopersicum.anzucht.ph#3` bis `#6` (offen) | 5.7, 5.8, 5.5, 6.0 (je Einzelwert) | VTechWorks 2023, Alberta, Frontiers 2023, UA Arbeitsheft 2026 | B1, B1, A, B1 |
| B | `pw.solanum_lycopersicum.wachstum.ec#7` bis `#11` (offen) | 1.5 gesamt und 1.1 zuwachs (UA Arbeitsheft, Woche 4 bis 8), 1.8 und 2.0 (VTechWorks, Wochen 1 bzw. 2 bis 3 nach Umsetzen, NFT indoor LED), ~1.2 (UA/CEAC Kap. 10, erste 6 Wochen) | siehe links | B1 |
| C | `art.solanum_lycopersicum.umsetzen_ab_d#2` | 35 Tage ab Saat (Auflaufen Dy 14 auf derselben Folie) | UA Workshop Modul 2 | B1 |
| C | `art.solanum_lycopersicum.umsetzen_ab_d#3`, `umsetzen_bis_d#2` | Wochen 5 bis 6 (7 bis 8 echte Blätter; Auflaufen «within 10 days») | Alberta Tomate | B1 |
| C | `art.solanum_lycopersicum.umsetzen_ab_d#4` | Wochen 4 (Tucson, Sommer) | UA/CEAC Kap. 6 | B1 |
| C | `pw.solanum_lycopersicum.keimung.dauer#7` (offen) | bis 10 Tage («within 10 days») | Alberta Tomate | B1 |
| C | `art.capsicum_annuum.umsetzen_ab_d#3` | 35 Tage ab Saat (Spalte Pepper, Auflaufen Dy 14) | UA Workshop Modul 2 | B1 |
| C | `art.capsicum_annuum.umsetzen_ab_d#4` | Wochen 6 (etwa 25 cm, 4 Blätter am Haupttrieb) | Alberta Paprika | B1 |
| C | `art.capsicum_annuum.umsetzen_ab_d#5` | Wochen 5 (vier echte Blätter) | BMC Plant Biology 2024 | A |
| C | `art.capsicum_annuum.umsetzen_ab_d#6` | Wochen 4 | UA/CEAC Kap. 6 | B1 |
| C | `art.capsicum_annuum.umsetzen_ab_d#7`, `umsetzen_bis_d#3`; `umsetzen_ab_d#8`, `umsetzen_bis_d#4` | Wochen 5 bis 6 (S. 72) bzw. 6 bis 7 (S. 70) | La Molina Boletín 46 | C |
| D | `art.solanum_lycopersicum.wuchshoehe_max_mm#1`, `#2` | m: 2 (Stabtomaten im Tower); m: 3.5 (Bestandeshöhe am Tragdraht) | frankiesgarten.de; Alberta Tomate | C; B1 |
| D | `art.capsicum_annuum.wuchshoehe_max_mm#1` | m: bis 4 je Trieb | Alberta Paprika | B1 |
| D | `art.solanum_lycopersicum.wasserbedarf_je_pflanze_l#1`, `#2` | 137 l bzw. 168 l je Pflanze über die Kultur (NFT) | Frontiers 2016 (Bari) | A |
| D | `art.solanum_lycopersicum.liter_je_pflanze#1` | Gallonen: 5 (Eimer je Pflanze) | UF/IFAS Volusia | B1 |
| D | `art.capsicum_annuum.liter_je_pflanze#1` | 3 l je Pflanze (umlaufendes Volumen im NFT-Versuch) | Frontiers 2018 (Athen) | A |
| E | 14 Zeilen in `sorte_katalog.csv` | siehe Tabelle unten | saemereien.ch (9 Produktseiten) | Katalog |

### Hinweise für Methodenprüfung und Lead

1. A Tomate: Beide DWC-Quellen sind Beratungsmerkblätter ohne Versuch. Die Missouri-Quelle schränkt ein: «Cannot support large varieties well»; das passt zu den kompakten Sorten der Anlage. Die BMC-Studie (Paprika) ist ein Physiologieversuch über 10 Wochen nach dem Umsetzen, kein Ertragsversuch; die Conclusion nennt das System «floating hydroponic culture», die Methode beschreibt Eimer mit Deckel, Luftspalt und Luftpumpe (entspricht DWC-Eimer). Die Eimer tragen vier Pflanzen in 4 l, wie Tims 20-l-Behälter mit 4 Töpfen, aber mit viel weniger Volumen.
2. B: Keine Quelle der Klassen A bis B2 nennt einen pH-**Bereich** für Tomaten-Jungpflanzen oder einen EC-**Bereich** für das vegetative Wachstum in Validatorform. Alle Funde sind Einzelwerte und stehen in `profilwert_offen.csv`. Die Einzelwerte für die Anzucht liegen zwischen 5.5 und 6.0 (vier Quellen, davon eine A und drei B1); für das Wachstum zwischen 1.1 (Zuwachs) bzw. 1.2 und 2.0 (gesamt). Ein Band daraus bildet der Lead (Regel E1 o. ä.); ich habe nichts zusammengesetzt.
3. B, UA Arbeitsheft 2026: Die Tabelle nennt keine Einheit für EC; der Text des PDF ist spaltenweise verschoben, die Zuordnung (Spalte «1. Vegetative (Week 4 - 8)»: TDS 704, EC 1.1, EC+tap 1.5, pH 6.0) habe ich im Fliesstext-Auszug (`pdftotext` ohne Layout) geprüft; bitte am PDF, Seite 9, bestätigen. «EC» ist die Leitfähigkeit des Rezepts, «EC+tap» mit Leitungswasser, daher `zuwachs` bzw. `gesamt`.
4. B, VTechWorks 2023: Die Toleranz «± 0.1» ist nicht als Band erfasst (wäre 0.2 breit und eine Rechnung). Die Zeichen «±» und «·» sind im PDF-Text nur als Ersatzzeichen lesbar; Quellenprüfer bitte am PDF bestätigen.
5. C: Die Wochenangaben stehen nach Auftrag ohne Umrechnung in `wert` mit «Wochen: …» am Anfang der Fundstelle; die Umrechnung macht der Lead (Regel D4). Nur UA Modul 2 nennt Tage (35, beide Arten). Keine Quelle nennt Auflaufen **und** Umsetzen in Tagen mit Bereich; daher keine neuen gültigen `keimung.dauer`- oder `anzucht.dauer`-Kandidaten. Rechnung aus UA Modul 2 (35 − 14 = 21) steht schon als `anzucht.dauer#2` (Tomate) bzw. `#5` (Chili) in `profilwert_offen.csv`. Alberta Tomate: Umsetzen 5 bis 6 Wochen und Auflaufen bis 10 Tage stammen aus derselben Quelle, eine Anzuchtdauer daraus wäre eine Umrechnung von Wochen und ist nicht angelegt.
6. C, Stadium beim Umsetzen: Alberta Tomate 7 bis 8 echte Blätter (Umsetzen ins Produktionshaus) bzw. erstes Umsetzen in Blöcke bei Keimblättern oder erstem echten Blatt; Alberta Paprika etwa 25 cm, 4 Blätter am Haupttrieb; BMC vier echte Blätter; VTechWorks nach dem vierten echten Blatt (Tage nicht genannt); Missouri «when the first pair of true leaves are fully expanded. About 2 weeks after germinating» (Bezug Keimung, nicht Saat; nicht angelegt).
7. C, Tims Anlage setzt aus 2.2-cm-Würfeln um; die Quellen mit 5 bis 7 Wochen setzen aus Steinwollblöcken (10 cm) in Produktionshäuser um. Näher an der Anlage sind UA Modul 2 (35 Tage) und Fork Farms (10 bis 16 bzw. 10 bis 20 Tage, schon freigegeben).
8. D, `wuchshoehe_max_mm`: Rohzahlen in Metern (2, 3.5, 4); beide Alberta-Werte beschreiben Hochdraht-Gewächshauskulturen und sind für die kompakten Sorten der Anlage nicht typisch. Die Sortenwerte in `sorte_katalog.csv` (20 bis 50 cm) sind für die Passung massgebender.
9. D, `wasserbedarf_je_pflanze_l` Tomate: 137 bzw. 168 l gelten für Cherry-Tomate Naomi im NFT über einen Winter-Frühjahrs-Satz (Apulien, Erntebeginn um 115 bis 121 DAT); Kulturlänge laut Quelle bis Versuchsende. Für Tims Kratky-Kriterium ist Tomate ohnehin DWC.
10. D, `liter_je_pflanze`: Beide Werte sind keine Empfehlung im engeren Sinn (Volusia: Eimergrösse 5 Gallonen für eine Pflanze; Frontiers 2018: Systemvolumen je Pflanze im NFT-Versuch, derselbe Absatz nennt später 70 l je Versuchseinheit). Methodenprüfung bitte entscheiden.
11. E: Die Shop-Tabelle «Höhe: 21 - 50 cm» ist eine Höhenklasse des Shops (Filter), keine Sortenangabe des Züchters; bei Vilma F1 nennt der Beschreibungstext zusätzlich «ca. 30 cm» (#2). Ampelo Gelb F1: dieselbe Stelle trägt «überhängend» und «buschig», darum zwei Kandidaten (`haengend`, `buschig`); Lead wählt.

### Katalogwerte (Abschnitt E)

| Sorte | `wuchshoehe_max_mm` | `wuchsform` | Bemerkung |
|---|---|---|---|
| Tumbling Tom | – | `haengend` («Hängende Tomate») | Höhe nicht genannt |
| Ampelo Gelb F1 | cm: 21 bis 50 → 50 | `haengend` #1, `buschig` #2 | «überhängenden, buschigem … Wuchs» |
| Vilma F1 | 50 (Höhenklasse) #1, 30 (Text) #2 | `buschig` («Buschtomate») | |
| Balconi Red | – | `buschig` | Höhe nicht genannt |
| Balconi Yellow | – | `buschig` | Höhe nicht genannt |
| Basket of Fire F1 | 30 («Pflanzenhöhe ca. 30cm») | `buschig` | «Hängekörbe» als Verwendung, nicht als Wuchsform erfasst |
| Prairie Fire | – | `buschig` («breit-buschigen») | Höhe nicht genannt |
| Sweet Pickle | 50 (Höhenklasse 21 bis 50 cm) | – | Wuchsform nicht genannt |
| Sibirischer Hauspaprika | 20 («etwa 20 cm» im 18-cm-Topf) | – | «kompakten Wuchs», «stark verzweigt», im Garten «buschiger»: kein Wert der Aufzählung eindeutig, keine Zeile |

### Verworfen (Runde 15)

| Quelle | Grund |
|---|---|
| PMC12677966 (2025, Gemüse in «Deep Water Culture» im Gewächshaus, Pakistan, mit Tomate und Chili) | Aufbau ist ein Rohrsystem mit Umwälzpumpe ohne Belüftung, kein pH- und kein EC-Management; keine belüftete Tiefwasserkultur |
| PMC13608903 (2026, Tomaten Heinz und Roma in DWC, Johannesburg) | DWC als «open containers … covered with perforated polystyrene trays» ohne Angabe zu Belüftung oder Umwälzung; belegt weder `dwc` (Belüftung) noch `kratky` (stehend ohne Luft) eindeutig |
| Revista Chapingo 17(2) 2011 (Auflaufen 16 dds, Umsetzen bei vier echten Blättern 67 dds) | Anzucht in Torf und Perlit 2:1 (organisches Substrat); Keim- und Anzuchtdauer nicht hydroponisch |
| Explora: Environment and Resource 2025 (Chili in nicht zirkulierenden Flaschen) | schon in Runde 3 wegen Rückzug verworfen |
| Philippinische Studie zu Chili in verschiedenen Systemen (ejournals.ph) | Art Capsicum frutescens, nicht C. annuum (Konzept 9.3 Regel 4) |
| Indonesische Arbeiten zu Cabai (Unhas, Jurnal Hortikultura Indonesia 2026) | kein Kratky-Versuch bzw. Salzstress-Versuch ohne Hydroponik-Systemangabe |
| University of Hawaii, Wheel Garden und NIFA-Projektseite | keine Paprika im nicht zirkulierenden Verfahren |
| SARE/Missouri «3 Production steps» (Folien) | pH 5.5 bis 6.0 gehört zur Salatlösung, nicht zu Tomaten; Tomaten-Stufen ohne pH- und EC-Zahl |
| Grodan 6-Phasen-Beratung Tomate (Prestige 10 cm) | Block-EC 4.0 bis 11.0 mS/cm in der generativen Steuerung, keine Jungpflanzen-pH-Spanne |
| Alberta «Tomatoes, electrical conductivity and temperature» | EC über 3.5 «millimhos» für Hochdraht-Tomaten, Leserfrage aus 1999; nicht Jungpflanze |
| Alabama ANR-2954, UA/CEAC Kapitel 6, UA Workshop Modul 2 | keine pH- oder EC-Angabe für die Anzucht (nur ppm N) |
| BC Ministry of Agriculture «Pythium diseases of greenhouse vegetables», Penn State «Pythium», SciELO-Review 2020 | nennen Tomate und Paprika als Wirte, ordnen die Anfälligkeit aber nicht ein («no Pythium resistant varieties»); trägt `pythium` nicht |
| AgriEngineering 7 (2025) 242 (Cherry-Tomate im Vertical Farm, Photoperiode) | nur die ersten drei Seiten lesbar; Einordnung lang-, kurz- oder tagneutral nur allgemein, nicht für Tomate |
| Kratky 2005 (Tomate nicht zirkulierend) | kein Wasserverbrauch je Pflanze, nur Topf- und Substratvolumen |
| frankiesgarten.de Tomaten und Paprika | Wasserverbrauch nur für 36 Pflanzen gemeinsam («200 Liter in der Woche»), Behältervolumen für 9 Pflanzen; je Pflanze wäre eine Rechnung. Paprika: «2,50 Meter» ist die Höhe des Towers, nicht der Pflanze |
| University of Minnesota Extension «Small-scale hydroponics» | HTTP 403 |
| fryd.app, sekluva.lt, toom.de (Höhen von Balconi Red) | Pflanzendatenbank bzw. fremde Händler, nicht der `shop_link` und nicht der Züchter |

### Lückenliste Runde 15 (Klasse D)

| Art | Feld | Stand |
|---|---|---|
| Tomate | `pw.anzucht.ph` als Bereich | D: nur Einzelwerte 5.5 bis 6.0 (offen #3 bis #6) |
| Tomate | `pw.wachstum.ec` als Bereich | D: nur Einzelwerte 1.1 bis 2.0 (offen #7 bis #11) |
| Tomate, Chili | `keimung.dauer`, `anzucht.dauer` aus einer Quelle mit Auflaufen und Umsetzen in Tagen | D: nur UA Modul 2 (Einzelwerte 14 und 35, schon offen); übrige in Wochen |
| Chili | `systemeignung = kratky` | D: keine Quelle mit C. annuum im nicht zirkulierenden, unbelüfteten Verfahren |
| Tomate | `wuchsform` (Art) | D: sortenabhängig (Stab-, Busch-, Ampeltomate); nur Sortenwerte aus dem Katalog |
| Chili | `wuchsform` (Art) | D |
| Tomate, Chili | `pythium` | D: Quellen nennen beide Arten als Wirte ohne Einordnung der Anfälligkeit |
| Chili | `wasserbedarf_je_pflanze_l` | D: einziger Fund betrifft C. chinense («Biquinho», Suchauszug) |
| Tomate, Chili | `photoperiode`, `kritische_tageslaenge_h` | D: keine hydroponische Quelle mit Einordnung (tagneutral) gefunden |
| Tomate, Chili | `ak.….dauerkultur_frucht.kulturdauer_typisch_d` | D: nur Monatsangaben ohne Zählbeginn (UA Modul 5 «~9 months», UA/CEAC Kap. 3 «9-10 months» ab Pflanzung; Alberta Paprika Jahreskultur), schon in Runde 11 als offen geführt |
| Tumbling Tom, Balconi Red, Balconi Yellow, Prairie Fire | `wuchshoehe_max_mm` (Sorte) | D: Shopseite ohne Höhe, Züchterseite nicht gefunden |
| Sweet Pickle, Sibirischer Hauspaprika | `wuchsform` (Sorte) | D: Seite ohne eindeutigen Wert der Aufzählung |

### Nur im Browser lesbar

| Rang | Artikelseite | erwartete Fundstelle | Feld |
|---|---|---|---|
| 1 | University of Minnesota Extension, «A quick guide to hydroponics» bzw. «Small-scale hydroponics», https://extension.umn.edu/gardening-minnesota/small-scale-hydroponics (HTTP 403 beim automatischen Abruf) | Abschnitte zu Kratky und DWC mit geeigneten Kulturen; ob Paprika oder Tomate genannt werden, ist offen | Chili `systemeignung` (`kratky`), Tomate `systemeignung` |

Die zwei Einträge aus Runde 13 (Container-Farm-Studie Chili mit DWC und LED, Scientia Horticulturae 2025) gelten weiter; der erste würde zusätzlich Chili `systemeignung = dwc` (Klasse A, Indoor mit LED) und `liter_je_pflanze` belegen.
