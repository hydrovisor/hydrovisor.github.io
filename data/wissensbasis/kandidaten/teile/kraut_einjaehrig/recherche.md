# Recherche kraut_einjaehrig (Basilikum, ocimum_basilicum), W0-Probelauf #184

Stand 12.11.2026 · Rechercheur kraut_einjaehrig · Kulturform `dauerkultur_blatt` (Entspitzen bei 12 cm), Sorten Genoveser und Pourpre, System DWC (Platz 2.1). Kein Standardprofil.

## Suchweg (Stichworte)

- Beratung und Universität: «hydroponic basil EC pH extension»; Oklahoma State HLA-6722 (Tabelle EC und pH je Kultur), UT/UF W 844-B (Blattkulturen in Kleinanlagen, Abschnitt Basil, Anzucht in Würfeln), FAO Technical Paper 589 (Aquaponik, Anhang 1 Basil), Ohio State Knowledge Bank (pH-Versuch Basilikum in DWC).
- Studien: HortScience-Studie 2018 (EC 0.5 bis 4.0 in NFT, kein Effekt), Ohio State und Arizona (pH 4.0 bis 5.5 in DWC), Arkansas 2020 (Umsetzzeitpunkt 14, 21, 28 Tage), Frontiers 2021 (Basilikum in Steinwollwürfel 2.5 cm, 2 Samen je Zelle).
- Hersteller und Praxis: Johnny's Selected Seeds (Basilikum-Leitfaden Hydroponik, Artikel Anzucht), Rise Gardens (Nährstoffe für Kräuter), Grodan (nichts zu Basilikum).
- BBCH: JKI-Monografie 2018 (Text im PDF nicht auslesbar, Schrift verschlüsselt), daher englische 2. Ausgabe 2001 (inhaltsgleich), allgemeine Skala, weil die Monografie keine Skala für Ocimum führt.
- Tüte: Produktseiten Sämereien.ch Genoveser und Pourpre (nur Keimart und Keimtemperatur verwendet).
- GBIF-API: usageKey 2927096, Ocimum basilicum L., Lamiaceae, deutscher Name Basilikum.

## Annahmen des Rechercheurs (A)

1. Werte ohne Phasenangabe (Oklahoma, Johnny's, FAO, Rise für pH) stehen in der Phase `wachstum`; die Phase `anzucht` erhält nur Werte, die die Quelle für Sämlinge oder junge Pflanzen nennt (Rise «young plants», W 844-B «seedlings», Johnny's Anzucht-Artikel).
2. `system_quelle` bei Quellen ohne System für den Wert: das in der Quelle selbst genannte oder abgebildete System (Oklahoma: Dutch Bucket mit Blähton → `substrat_inert`; W 844-B: Floating-System → `dwc`; Johnny's Basilikum: raft → `dwc`; Rise: Wasserkultur ohne Substrat → `dwc`; FAO: Aquaponik, empfohlen media beds, NFT, DWC → `dwc`). Der Methodenprüfer entscheidet, ob Aquaponik (FAO) als hydroponisch gilt.
3. BBCH-Grenzen sind eine Zuordnung zur allgemeinen Skala: Keimung 00 bis 09, Anzucht 10 bis 12 (Ende nach dem Umsetzmerkmal «4-5 true leaves» der FAO, bei gegenständigen Blättern 2 Blattpaare), Wachstum 13 bis 49 (Ende vor 51, Blütenknospen = Schossen nach R1.7). Der Fachkritiker möge prüfen, ob die Gruppe kohl (Anzucht 10 bis 19) einheitlich sein soll.
4. Pythium `hoch` aus «more susceptible than others» (Ohio State).
5. Saatempfehlung Klasse A: `obergrenze_samen` = 2, weil die Studie keine höhere Obergrenze nennt.

## Verworfene oder nicht verwendete Quellen

- HortScience-Studie 2018 (Bd. 53, NFT): nur Versuchsstufen 0.5 bis 4.0 mS/cm ohne Empfehlungsband; Artikel Greenhouse Grower 2016 dazu ebenso (pH «adjusted to 6 daily», 16 h, 72 °F als Versuchseinstellung).
- NC State, HortScience 2023 («recommended EC … 1.2 to 2.2 mS/cm»): Volltext nicht abrufbar (HTTP 403), kein Kurzzitat geprüft.
- Iowa State, Masterarbeit 2025 zum pH von Kräutern (Basilikum 4.5 bis 6.5, Optimum 5.5) und Zusammenfassung producegrower.com: nicht abrufbar (403), ausserdem pH-Band ausserhalb 5.2 bis 7.0.
- UT CEA HERB Teil 2 und 3 (greenhousemag.com, producegrower.com; laut Suchauszug Basilikum 15 bis 20 Samen je Zelle Phenolschaum, Umsetzen 14 Tage nach Saat in DWC): Seiten nicht abrufbar (Bot-Schutz), daher kein Kandidat. Wertvoll für Saatmenge (Schaum, Klasse A oder B) und Anzuchtdauer; Koordinator möge den Abruf von Hand prüfen.
- Begutachtete Studie HortTechnology 2024 (Saatdichte Phenolschaum): nur Petersilie, Koriander, Salbei, kein Basilikum (für kraut_ausdauernd interessant: Petersilie 16 Samen je Zelle).
- Ohio State pH-Versuch (Gillespie): pH 4.0 bis 5.5 ohne Wachstumsunterschied, kein Empfehlungsband; nur für Pythium verwendet.
- Arkansas, HortTechnology 2020: Umsetzen 14, 21, 28 Tage nach Saat als Versuchsstufen, keine Empfehlung.
- Frontiers 2025 (Wachstumsstadien Basilikum per Bild): Töpfe, kein hydroponisches System, keine BBCH-Codes.
- Johnny's Topfkultur («plug tray and after 2–3 weeks», 5 bis 15 Samen je 4-Zoll-Topf): Topfkultur mit Substrat, nicht hydroponisch. Johnny's Multi-Seed-Pellet (5 bis 6 Samen je 2.5-Zoll-Würfel): Würfel 6.4 cm, keine Angabe zu stehen lassen; nicht verwendet.
- Johnny's Temperatur 65 bis 70 °F: Lufttemperatur, keine Wassertemperatur.
- Oklahoma HLA-6722 «Water temperature of 72 to 75 F is optimal»: allgemein für Hydroponik, nicht artspezifisch, °F; dem Rechercheur des Standardprofils überlassen.
- Sämereien.ch Keimdauer (Genoveser 14 bis 20 Tage, Pourpre 6 bis 8 Tage), Ernte «2 Monate nach der Aussaat», Abstände: Tüte bzw. Erde, für Dauern ausgeschlossen.
- Blogs ohne erkennbare Quelle (agrifarming.in, pages.dev-Seiten, letpot, mequoda): ausgeschlossen.

Hinweis zu Rise Gardens: Blogartikel eines Herstellers hydroponischer Indoor-Gärten (2026), ohne Versuch; als B2 geführt, der Methodenprüfer möge die Klasse prüfen.

## Lückenliste (Klasse D, keine Zeile)

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| ocimum_basilicum | keimung | dauer | nur FAO 6 bis 7 Tage ohne typ (offen) |
| ocimum_basilicum | keimung | keimtemp | nur FAO 20 bis 25 °C ohne typ und Tüte 20 °C (offen) |
| ocimum_basilicum | anzucht | dauer | kein artspezifischer Wert; W 844-B 12 bis 18 Tage ab Saat allgemein (offen) |
| ocimum_basilicum | wachstum | dauer | nur FAO 5 bis 6 Wochen bis Erntebeginn und Johnny's 28 Tage Kulturzeit (offen); Dauer bis Kulturende fehlt |
| ocimum_basilicum | anzucht | ph | nur allgemeiner Wert für hydroponische Anzucht (Johnny's), kein artspezifischer |
| ocimum_basilicum | anzucht, wachstum | licht_h | nur Johnny's «Minimum 14 hours» (offen); kein Band |
| ocimum_basilicum | anzucht, wachstum | wassertemp | nur FAO «higher than 21 °C» und Rise 65 bis 72 °F (offen); kein Band in °C |
| ocimum_basilicum | anzucht | wassertemp, licht_h | kein Wert |
| ocimum_basilicum | – | art: standard_keimfaehigkeit, systemeignung, liter_je_pflanze, wasserbedarf_je_pflanze_l, pflanzen_je_m2, wuchshoehe_max_mm, wuchsform, photoperiode, umsetzen_ab_d, umsetzen_bis_d | kein hydroponischer Beleg im Format des Felds (FAO nennt 8 bis 40 Pflanzen/m² und 30 bis 70 cm Höhe nur als Bereich bzw. in cm) |
| ocimum_basilicum | dauerkultur_blatt | ernte_ab_d, ernteintervall_d, schnitte_max, kulturdauer_max_d, kulturdauer_typisch_d | kein Beleg in Tagen (FAO: Ernte ab 15 cm Höhe, Ernte «continues for 30-50 days») |

Saatmenge: Klasse A vorhanden (Steinwolle 2.5 cm, 2 Samen, 1 Pflanze), keine Lücke. Offene Frage für Tim: Babyleaf als weitere Kulturform (Johnny's nennt «Baby-leaf crop grown in hydroponic raft system»); nicht angelegt, weil der Auftrag nur Dauerkultur Blatt nennt.

## Runde 2 (12.11.2026)

### Suchweg

- frankiesgarten.de Basilikum-Anleitung (Klasse C nach Entscheid 0018): Keimart, Keimdauer, Keimtemperatur, pH, EC-Stufen, Wassertemperatur (Anzuchtkarte und Wachstum), Lichtstunden, Samen je Würfel, Ernte der Triebspitzen. System «Hydro Tower» (Pumpe, Lösung läuft an den Wurzeln vorbei) als `nft` erfasst, Keimung und Anzucht in Schaumstoffwürfeln als `substrat_inert`. Keine Tage bis Umsetzen oder Ernte (Felder der Anzuchtkarte leer).
- frankiesgarten.de FAQ: keine basilikumspezifischen Zahlen; Licht «14 bis 16 Stunden am Tag, egal ob Salat, Kräuter oder Fruchtgemüse» nicht übernommen (allgemein, Basilikum-Seite nennt dasselbe artbezogen).
- CAFRE «Hydroponic production of leafy salads and herbs» (B1): Abschnitt 5.6 Basil belegt Rückschnitt und wiederholte Ernte der Seitentriebe (Kulturform Schnitt). Anhang 2 (Balkengrafiken EC, pH, Lufttemperatur, Kulturzeit in Wochen) ist im Text nicht lesbar, Werte nicht ablesbar, nicht erfasst.
- Acta Horticulturae 1377 (2023, A): Basilikum in DWC und Kratky angebaut → `systemeignung = beide`.
- Johnny's Broschüre (C): Mehrsamen-Pille 5 bis 6 Samen je 2½-Zoll-Würfel → `saatempfehlung_offen.csv`.
- Frontiers 2021 (bereits Quelle): 16 h Licht für Sämlinge in Steinwolle unter LED, Einzelwert → offen.

### Verworfen

- Doty u. a. 2020 (HortTechnology 30(5), Umsetzen 14, 21, 28 Tage nach Saat in NFT): Sämlinge in Torfsubstrat angezogen, für Dauer und Umsetzfenster nicht hydroponisch (Konzept 9.1).
- Corrado u. a. 2020 (Agronomy 10, 830, Schnitte nach 47 und 75 Tagen): Töpfe mit Torf und Perlit, nicht hydroponisch.
- Walters und Currey 2015 (HortTechnology): Volltext gesperrt (HTTP 403), Umsetzen nur «2 weeks after sowing» (Wochen, Umrechnung verboten).
- Alabama Extension ANR-2954, Illinois Extension Handouts: keine Basilikumwerte.
- Johnny's Saatmenge 5 bis 15 Samen je 4-Zoll-Topf: Topf mit Substrat für den Verkauf, nicht hydroponisch belegt.
- Blogs und KI-Seiten aus der Websuche (agrifarming.in, climatebiz, pages.dev-Seiten): ohne erkennbare Quelle.

### Lückenliste nach Runde 2 (Klasse D)

| Art | Phase / Kulturform | Grösse / Feld | Stand |
|---|---|---|---|
| ocimum_basilicum | keimung | dauer | nur offen: FAO 6–7, frankiesgarten 5–14 Tage (je ohne typ) |
| ocimum_basilicum | keimung | keimtemp | nur offen: FAO und frankiesgarten 20–25 °C (ohne typ), Tüte 20 °C |
| ocimum_basilicum | anzucht | dauer | kein Wert in Tagen ab Anzuchtbeginn |
| ocimum_basilicum | anzucht | ec | nur offen: frankiesgarten Einzelwerte 0.4 (Anzucht) und 0.8 (Jungpflanze) |
| ocimum_basilicum | anzucht | ph | Kandidat frankiesgarten 5.5–6.5 ohne Phasenangabe (Methodenprüfung offen) |
| ocimum_basilicum | wachstum | dauer | kein Wert in Tagen ab Phasenbeginn |
| ocimum_basilicum | keimung | licht_h, wassertemp | kein Wert |
| ocimum_basilicum | anzucht | licht_h | nur offen: Frontiers 16 h (Einzelwert) |
| ocimum_basilicum | – | umsetzen_ab_d, umsetzen_bis_d, standard_keimfaehigkeit, samentyp | kein hydroponischer Beleg |
| ocimum_basilicum | dauerkultur_blatt | ernte_ab_d, ernteintervall_d, kulturdauer_typisch_d, kulturdauer_max_d | kein Wert in Tagen (CAFRE: Ernte «at roughly 3 week intervals», Wochen) |
| ocimum_basilicum | schnitt | ernte_ab_d, ernteintervall_d, kulturdauer_typisch_d, schnitte_max | kein Wert in Tagen (CAFRE wie oben) |

## Runde 3 (12.11.2026): Phasendauern Basilikum

Gesucht nur: `pw.ocimum_basilicum.anzucht.dauer`, `pw.ocimum_basilicum.wachstum.dauer`, Kulturform-Felder `ernte_ab_d`, `ernteintervall_d`, `kulturdauer_typisch_d` für `dauerkultur_blatt` und `schnitt`.

### Suchweg

- frankiesgarten.de, Basilikum-Hydroponik (Seite, Anzuchtkarte, FAQ): einzige Zeitangabe mit Zahl ist die Keimdauer 5 bis 14 Tage; die Anzuchtkarte hat nur leere Felder («In den Tower nach:», «Erste Ernte nach:»). Kein Wert für Anzucht, Wachstum oder Ernte.
- Websuche Universitäts-Merkblätter (Cornell, UF/IFAS, Purdue, Penn State, Extension «weeks after transplant»): kein basilikumspezifisches Hydroponik-Merkblatt mit Tagen gefunden.
- Studien in Floating Raft und NFT (Websuche «days after transplant», «days after sowing», Steinwolle, LED):
  - Vazquez u. a. 2013, Adv. Hort. Sci. 27(4) 166-172 (A, NFT, Gewächshaus, Herbst-Winter): erste Ernte 50 Tage nach dem Umsetzen, zwei Ernten mit Rückschnitt dazwischen, «interval of 37 days». → `profilwert_offen.csv` `wachstum.dauer#3` (Einzelwert) und `art.csv` `ak.ocimum_basilicum.schnitt.ernte_ab_d#1` = 50, `ak.ocimum_basilicum.schnitt.ernteintervall_d#1` = 37. Hinweis für den Lead: Die Probe «second harvest» liegt bei 92 Tagen nach dem Umsetzen, die Differenz zur ersten Ernte (42) weicht von den genannten 37 Tagen ab; beide Zahlen stehen so in der Quelle. Die Anzucht lief in Torf-Vermiculit-Perlit-Mischung (nicht hydroponisch), daher nur Werte ab dem Umsetzen erfasst.
  - Ciriello u. a. 2023, Plants 12(3) 486 (A, Floating Raft, Gewächshaus): Probenahme 23 Tage nach dem Umsetzen (Versuchsende) → `wachstum.dauer#4` offen (Einzelwert). Saatdatum bzw. Tage bis zum Umsetzen nicht genannt.
  - Frontiers in Plant Science 2022, 13, «Biostimulatory Action … 'Genovese' Basil» (A, Floating Raft, Gewächshaus): Umsetzen 18 Tage nach Saat → `anzucht.dauer#3` offen (Tage ab Saat, Anzuchtsubstrat nicht genannt). Erntezeitpunkt nicht in Tagen genannt.
  - Puccinelli u. a. 2025, Adv. Hort. Sci. 39(1) 21-30 (A, Klimakammer mit LED, Steinwollstopfen, belüftete Wasserkultur): Umsetzen 41 Tage nach Saat → `anzucht.dauer#2` offen (Tage ab Saat, Keimdauer nicht in derselben Quelle); Versuchsdauer 14 Tage nach dem Umsetzen → `wachstum.dauer#5` offen (Einzelwert, keine Erntereife).
- PDF-Texte mit eigenem Lesekript aus dem Zwischenspeicher gelesen (Ligaturen im Text, Zitate entsprechend wiederhergestellt: «a er» = «after»).

### Verworfen oder nicht verwendet

- Walters und Currey, ASHS 2015 (Abstract Paper21157): Umsetzen «two weeks after sowing», Frischmasse «three weeks after transplanting» nur aus Suchausschnitt (Wochen, Seite nicht erreichbar, HTTP 503); nicht erfasst, Wochen ohnehin nicht umrechnen.
- Doty u. a. 2020 (Arkansas, NFT, Umsetzen 14/21/28 Tage nach Saat, Ernte 35 Tage nach Saat): wie Runde 2 verworfen (Anzucht in Torfsubstrat; Werte ab Saat).
- Studie 2020, Eur. J. Hortic. Sci. 85(5) (Bologna, laut Suchausschnitt Umsetzen 21 Tage nach Saat, 21 Tage bis zur Ernte): Volltext gesperrt (HTTP 403), Zitat nicht prüfbar, nicht erfasst.
- Wageningen/LettUs Grow 2026 (J. Hortic. Sci. Biotechnol.): nur «4–5 weeks after transplanting» im Suchausschnitt, Wochen, nicht erfasst.
- Johnny's «approximately 28 days» (bereits `wachstum.dauer#2` offen), Rise Gardens 28 bis 35 Tage (Blog ohne Methode), hydroponiccalendar.pages.dev (ohne Quelle): nicht neu erfasst.

### Lückenliste nach Runde 3 (Klasse D)

| Art | Phase / Kulturform | Grösse / Feld | Stand |
|---|---|---|---|
| ocimum_basilicum | anzucht | dauer | nur offen: Tage ab Saat 41 (Steinwolle, LED) und 18 (Floating Raft), je Einzelwert ohne Keimdauer; UTK 12 bis 18 Tage ab Saat (allgemein Blattkulturen) |
| ocimum_basilicum | wachstum | dauer | nur offen: Einzelwerte 50 (NFT, erste Ernte), 23 und 14 Tage nach dem Umsetzen (Versuchsende), Johnny's 28, FAO 5 bis 6 Wochen |
| ocimum_basilicum | schnitt | ernte_ab_d, ernteintervall_d | Kandidaten 50 und 37 (Vazquez 2013, Gewächshaus Herbst-Winter) |
| ocimum_basilicum | schnitt | kulturdauer_typisch_d | kein Wert in Tagen ab Saat |
| ocimum_basilicum | dauerkultur_blatt | ernte_ab_d, ernteintervall_d, kulturdauer_typisch_d | kein Wert in Tagen (CAFRE «at roughly 3 week intervals», Wochen) |

## Runde 6 (12.11.2026): Anzuchtdauer Basilikum

Gesucht nur: `pw.ocimum_basilicum.anzucht.dauer`.

### Suchweg

- Websuche «hydroponic basil rockwool seedlings days after sowing germinated transplanted DWC study».
- Rise Gardens Plant Library (keine Basilikum-Seite; `/plants/genovese-basil/` 404), Produktseite «Super Sweet Genovese Basil» (HTTP 429).
- CEA HERB (scri-ceaherb.org) → PLOS ONE 2022 «Basil seedling production environment …» (PDF mit eigenem Lesekript gelesen, Leerzeichen im Zitat wiederhergestellt).

### Neuer Kandidat (offen)

| zeile_id | Quelle | Wert wörtlich | grund |
|---|---|---|---|
| pw.ocimum_basilicum.anzucht.dauer#4 | plos-one-basilikum-saemlingsumgebung-2022 (A, Steinwolle 2.5 cm, Klimakammer mit LED, danach Deep-Flow) | «Two weeks after sowing, 17 seedlings were transplanted» | Wochen ab Saat, Einzelwert, Keimdauer nicht in derselben Quelle; Umrechnung durch den Lead |

### Verworfen in Runde 6

| Quelle | Grund |
|---|---|
| Doty u. a. 2020 (Arkansas, NFT 14/21/28 Tage nach Saat) | schon Runde 2 und 3 verworfen (Torfsubstrat) |
| Fachartikel CEA HERB Part 2 (greenhousemag.com, producegrower.com; laut Suchausschnitt «10» Keimtage für grünes Basilikum) | Seiteninhalt nicht abrufbar (leer), Zitat nicht prüfbar |
| hydrogreenspace.pages.dev «7-10 days after germination» | Seite ohne erkennbare Quelle |
| Rise Gardens «8 Days to germinate» | Keimdauer, nicht gesucht; Seite nicht abrufbar |

### Lückenliste nach Runde 6

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| ocimum_basilicum | anzucht | dauer | nur offen: 41 und 18 Tage ab Saat, zwei Wochen ab Saat (neu), UTK 12–18 Tage; keine Tage ab Phasenbeginn |

## Runde 7 (12.11.2026): Anzuchtdauer Basilikum mit Keimdauer aus derselben Quelle

Gesucht nur: `pw.ocimum_basilicum.anzucht.dauer`, gezielt Quellen mit Keimdauer und Umsetztag oder mit Dauer ab Keimung.

### Suchweg

- Fork Farms Help Center (`/help/plant-guides`, `/help/herb-grow-guide`, `/help/seed-varieties`): keine Basilikum-Kopfdaten in Tagen; Herb Grow Guide nur «5-7 days» für Kräuter allgemein und Ernte nach Höhe.
- frankiesgarten.de Basilikum-Hydroponik erneut: Keimdauer 5 bis 14 Tage, Zeitplanfelder der Anzuchtkarte weiterhin leer.
- Rise Gardens: Plant library auf den Produktseiten (Shopify-Produktliste, Seiten mit curl gelesen) «Super Sweet Genovese Basil» und «Purple Basil» mit Stufen «Days 0-8 Germination», «Days 8-15 Move to Garden» bzw. 0-7 und 7-14; Blogartikel «How to Grow Hydroponic Basil» (11.2.2025) mit «typically 7-10 days after germination».
- Europe PMC (Volltext-XML): Biology 11(7) 991 (2022, Pflanzenfabrik mit LED, Schwammwürfel 2.3 cm): Keimung «48 h», Umsetzen 20 Tage nach Saat.
- Websuche CEA HERB (Tennessee) Keimung im Dunkeln, Taylor & Francis «Hydroponics for the Home Grower», The Growcer Knowledge Base.

### Neue Kandidaten (alle offen)

| zeile_id | Quelle | Wert wörtlich | grund |
|---|---|---|---|
| pw.ocimum_basilicum.anzucht.dauer#5 | risegardens-genovese-basilikum (B2, Indoor LED) | «Days 0-8 Germination … Days 8-15 Move to Garden» → 15 minus 8 = 7 | Einzelwert; Umsetztag im Fenster nicht eindeutig |
| pw.ocimum_basilicum.anzucht.dauer#6 | risegardens-purpur-basilikum (B2) | «Days 0-7 Germination … Days 7-14 Move to Garden» → 14 minus 7 = 7 | Einzelwert; wie #5 |
| pw.ocimum_basilicum.anzucht.dauer#7 | risegardens-basilikum-anleitung-2025 (B2) | «typically 7-10 days after germination» (Bezug ab Keimung, passt zur Phase) | Bereich ohne typ |
| pw.ocimum_basilicum.anzucht.dauer#8 | biology-11-991-basilikum-pflanzenfabrik-2022 (A, Schwamm 2.3 cm, LED) | «20 °C for 48 h for germination», «At 20 days after sowing» | Einzelwert; Keimung in Stunden, nicht selbst umgerechnet (Rechnung 20 Tage minus 48 h für den Lead) |

Hinweis für den Lead: #7 ist der einzige Kandidat mit Bezug ab Keimung ohne Rechnung; #5 und #6 stammen aus derselben Vorlage des Herstellers (gleiches Stufenschema für alle Kräuter). Der Blogartikel #7 verweist für die Zahl auf eine Literaturnummer [6], die auf der Seite nicht aufgelöst ist. #8 hat genau Tims Würfelgrösse (Schwamm 2.3 cm) unter LED.

### Verworfen in Runde 7

| Quelle | Grund |
|---|---|
| Europe PMC 2026 «Interactive effects of FR and UV-A … basil and parsley» (PMC13438295) | «After emergence (three weeks after sowing)», keine eigene Keimdauer; Wochen ab Saat |
| Plants 2025 Zitronenbasilikum (PMC12251977) | andere Art (Ocimum × citriodorum), Anzucht in Kokos-Perlit, Keimdauer nicht in Tagen |
| Frontiers 2023 «Italian Large Leaf» (PMC10332322) | Keimung in Torfwürfeln (nicht inert) |
| Vertical Farming 2023 Salat und Basilikum (PMC10130051) | Basilikum in Vermiculit-Töpfen, keine Tage |
| CEA HERB Part 2 und 3 (producegrower.com, greenhousemag.com) | Seiten blockiert (Bot-Schutz), Archivkopie nicht erreichbar; Zitat nicht prüfbar |
| Taylor & Francis «Hydroponics for the Home Grower» (laut Suchausschnitt Basilikum keimt «4 to 5 days», Umsetzen «14-18 days after sowing») | nur Suchausschnitt, Kapitel gesperrt; Umsetzzahl allgemein für Blattkulturen |
| The Growcer Knowledge Base «herbs … seedling area for 21 days» | nicht artspezifisch |
| AeroGarden Blog «What To Expect» | HTTP 403 |
| Johnny's Key Growing Information Basilikum | Erde/Katalog |

### Lückenliste nach Runde 7

| Art | Phase | Grösse | Stand |
|---|---|---|---|
| ocimum_basilicum | anzucht | dauer | weiterhin kein Kandidat mit `wert_min/wert_typ/wert_max`; offen neu: 7 (Rise Genovese), 7 (Rise Purple), 7–10 ab Keimung (Rise Blog), 20 Tage minus 48 h (A, Schwamm 2.3 cm) |

## Runde 11 (#242)

Gesucht: `ernteintervall_d`, `schnitte_max`, `kulturdauer_max_d` für `ocimum_basilicum`, Kulturformen `dauerkultur_blatt` und `schnitt`. Abruf 18.11.2026.

### Suchweg

- Bekannte Quellen erneut gelesen: CAFRE 2020 (Abschnitt 5.6), UT/UF W 844-B, Johnny's Hydroponic & Container Basil Guide, frankiesgarten.de Basilikum, Rise Gardens «How to Grow Hydroponic Basil».
- Websuche: «basil hydroponic NFT deep water culture successive harvests cuts days after regrowth number of harvests»; daraus Frontiers 2021 (Floating Raft, drei Genovese-Sorten) und Frontiers 2022 (rotes und grünes Basilikum) gelesen.

### Neue Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.ocimum_basilicum.schnitt.ernteintervall_d#2` | 3 Wochen («roughly 3 week intervals»; Umrechnung D4 durch den Lead) | CAFRE 2020 | B1 |
| `ak.ocimum_basilicum.schnitt.schnitte_max#1` | 2 («harvested twice») | Frontiers 2021, Floating Raft | A |
| `ak.ocimum_basilicum.schnitt.kulturdauer_max_d#1` | 47 Tage ab Saat (32 DAT plus 15 Tage Anzucht, beide aus derselben Quelle) | Frontiers 2021, Floating Raft | A |

Hinweis: Frontiers 2021 nennt die Schnitte bei 18 und 32 DAT, aber kein Intervall wörtlich (Differenz nicht eingetragen); Zahl der Schnitte und Ende sind Versuchsplan, keine Empfehlung zur Höchstzahl. Der CAFRE-Wert gilt für zurückgeschnittene Pflanzen mit Seitentrieben und passt ebenso zu `dauerkultur_blatt`; eingetragen bei `schnitt` wie `ernteart#1` derselben Quelle.

### Offene Werte (Form passt nicht, kein Kandidat)

| Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| `ernteintervall_d` | «With regular harvesting every 1-7 days, a single basil plant can produce fresh leaves continuously» | Rise Gardens Blog 2025 (C) | Bereich ohne typischen Wert, sehr breit |

### Verworfen

| Quelle | Grund |
|---|---|
| Frontiers 2022, 10.3389/fpls.2022.799213 (Schnitte bei 42 und 65 DAT) | Töpfe mit Perlit und Torf (2/3 Torf) mit Tropfbewässerung: kein inertes Substrat nach 9.1 |
| frankiesgarten.de Basilikum | keine Zahl zu Intervall, Schnitten oder Kulturende (Anzuchtkarte «Erster Rückschnitt nach:» ohne Wert) |
| Johnny's Basil Guide | nur «approximately 28 days» Kulturzeit und 4–6 Wochen bis Verkaufsware (Topf), nichts zu Folgeschnitten |
| UT/UF W 844-B | «Often basil plants can be grown and harvested for many weeks or months» ohne Zahl |
| Agronomy 10(6):830 (2020, laut Suchauszug Schnitte bei 47 und 75 DAT) | MDPI liefert 403, Spiegel liefert HTML; nicht gelesen |

### Lückenliste nach Runde 11 (Klasse D)

| Art | Kulturform | Feld | Stand und was Anbauquellen sagen |
|---|---|---|---|
| Basilikum | `dauerkultur_blatt` | `ernteintervall_d` | kein eigener Kandidat; CAFRE «roughly 3 week intervals» (bei `schnitt` eingetragen) und Rise Gardens «every 1-7 days» liegen vor; Lead entscheidet die Zuordnung |
| Basilikum | `dauerkultur_blatt` | `schnitte_max` | keine Quelle nennt eine Höchstzahl |
| Basilikum | `dauerkultur_blatt` | `kulturdauer_max_d` | keine hydroponische Zahl; W 844-B: «grown and harvested for many weeks or months» (https://uthort.tennessee.edu/wp-content/uploads/sites/228/2023/11/W844-B.pdf) |
| Basilikum | `schnitt` | `schnitte_max`, `kulturdauer_max_d` | nur Versuchsplan Frontiers 2021 (2 Schnitte, 47 Tage); weitere Quellen fehlen |

## Runde 12 (#250)

Gesucht: `ernte_ab_d` (Vorrang), `schnitte_max`, `kulturdauer_max_d` für `ocimum_basilicum` `dauerkultur_blatt`; `schnitte_max`, `kulturdauer_max_d` für `schnitt`. Abruf 19.11.2026.

### Suchweg

- Bekannte Quellen erneut gelesen: Frontiers 2021 (Floating Raft, Schnitte 18 und 32 DAT), Proc. FSHS 114 (2001, Table 1 als Bild geprüft), Adv. Hort. Sci. 27 (2013), CAFRE 2020 (Anhang 2 als Bild), Plants 12:486 (PMC), PLOS ONE 2022 (Sämlingsumgebung), Frontiers 2022 (Hydrolysat), Fork Farms Herb Grow Guide 2025.
- Websuche: «basil hydroponic multiple harvests days after transplanting NFT deep water culture», «hydroponic basil how long does a plant produce before replacing months». Neu gelesen: Agronomy 10(6):830 (2020) über mdpi-res.com, Masterarbeit University of Arkansas 2020 (NFT, DFT, Ebbe-Flut), AeroGarden-FAQ (Scotts Miracle-Gro), Rise Gardens Blog «Best Herbs to Grow Indoors Hydroponically» und «Best Hydroponic Seed Varieties for a Fast First Harvest».

### Neue Kandidaten (art.csv)

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.ocimum_basilicum.dauerkultur_blatt.ernte_ab_d#1` | 18 Tage ab Umsetzen (erster Schnitt CT1, Vorblüte) | frontiers-basilikum-raft-sorten-2021 | A |
| `ak.ocimum_basilicum.dauerkultur_blatt.ernte_ab_d#2` | 13 Tage ab Umsetzen (Table 1; der Text nennt 15 bis 28 für alle Kräuter) | fshs-kraeuter-vertikal-2001 (neu in dieser Gruppe) | A |
| `ak.ocimum_basilicum.dauerkultur_blatt.ernte_ab_d#3` | 50 Tage ab Umsetzen (gleicher Beleg wie das freigegebene `schnitt.ernte_ab_d#1`) | adv-hort-sci-27-basilikum-nft-2013 | A |

Hinweis für den Lead: Die Werte streuen stark (13, 18, 50). FSHS (Sommer bis Frühling, wöchentliche Ernte ab 6-8 in Stiellänge) und Frontiers (Schnitt in der Vorblüte) ernten früh; Adv. Hort. Sci. ist Herbst-Winter-Anbau in Argentinien.

### Offene Werte (Form passt nicht, kein Kandidat)

| Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| `ernte_ab_d` | «it will take about 6-8 weeks before they are ready for the first harvest» (alle Kräuter, ab Umsetzen, Steinwolle im Turm) | Fork Farms Herb Grow Guide 2025 (B2) | Bereich ohne typischen Wert; nicht artspezifisch |
| `ernte_ab_d` | «Basil — 28 to 35 days» bzw. «basil can be harvest-ready in as few as 21 days from transplant» | Rise Gardens Blog 2026 (C, System nicht genannt) | Bereich ohne typischen Wert bzw. Mindestwert |
| `kulturdauer_max_d` | «Herbs typically grow for about 3-4 months and can last 6 months or more.» «Some herbs, such as basil, can last longer than that» | AeroGarden-FAQ, Scotts Miracle-Gro (B2) | Bereich ohne typischen Wert; Zahl gilt für Kräuter allgemein, nicht für Basilikum |

### Verworfen oder ohne geeignete Zahl

| Quelle | Grund |
|---|---|
| Agronomy 10(6):830 (2020), Schnitte 47 und 75 Tage nach Umsetzen | Töpfe mit Torf und Perlit 2:1, kein inertes Substrat nach 9.1 (wie Frontiers 2022 in Runde 11) |
| Plants 12:486 (2023), Ernte 23 DAT | eine einzige, zerstörende Ernte bei 158 Pflanzen je m² (Versuchsende, eher `schnitt`; dort ist `ernte_ab_d` freigegeben) |
| PLOS ONE 2022 (Sämlingsumgebung), «three weeks after transplant (harvest)» | festes Versuchsende ohne Bezug zur Erntereife |
| University of Arkansas 2020 (Masterarbeit), Ernte 21 Tage nach Umsetzen bzw. 35 Tage nach Saat | festes Versuchsende zur Datenerhebung, keine Aussage zur ersten Ernte einer Kultur |
| CAFRE 2020, Anhang 2 «Approximate crop time (weeks)» | Balkendiagramm ohne Zahl im Text (Basil: Produktionsbereich etwa Woche 6 bis 11, Ernte Woche 12); nicht wörtlich belegbar |
| Adv. Hort. Sci. 27 (2013), zwei Ernten bis 92 DAT | nur Versuchsplan, keine Aussage zur Höchstzahl der Schnitte oder zum Kulturende (gleicher Grund wie Frontiers 2021 in Runde 11) |

### Lückenliste nach Runde 12 (Klasse D)

| Art | Kulturform | Feld | Stand und was Anbauquellen sagen |
|---|---|---|---|
| Basilikum | `dauerkultur_blatt` | `schnitte_max` | keine Quelle nennt eine Höchstzahl; Anbauquellen nennen nur fortlaufendes Schneiden bis zur Blüte oder Erschöpfung |
| Basilikum | `dauerkultur_blatt` | `kulturdauer_max_d` | keine artspezifische Hydroponik-Zahl; AeroGarden nur Kräuter allgemein «3-4 months … 6 months or more» (https://scottsmiraclegro.com/support/help-center/aerogardenfaqs.html); W 844-B «many weeks or months» |
| Basilikum | `schnitt` | `schnitte_max`, `kulturdauer_max_d` | nur Versuchspläne (Frontiers 2021: 2 Schnitte; Adv. Hort. Sci. 2013: 2 Ernten); keine Empfehlung zur Höchstzahl oder zum Kulturende |

## Runde 13 (#258)

Gesucht: `art.ocimum_basilicum.umsetzen_ab_d` (Vorrang), `umsetzen_bis_d`; `schnitte_max`, `kulturdauer_max_d` für `dauerkultur_blatt` und `schnitt`. Abruf 21.11.2026.

### Suchweg

- Lesekopie des Koordinators `adv-hort-sci-27-basilikum-nft-2013` gelesen: kein neuer Kandidat. Das Umsetzen steht nur als Stadium («two to three pairs of unfolded leaves»), das Ende (92 DAT, zweite Ernte) ist ein reines Versuchsende ohne Aussage zur Kultur; der bestehende Kandidat `dauerkultur_blatt.ernte_ab_d#3` (50 DAT) ist durch die Lesekopie wörtlich belegt («sample 5 (first harvest and 50 days after transplant)»).
- Bekannte Quellen erneut auf den Umsetztag gelesen: Frontiers 2021 (Floating Raft), Frontiers 2022 (Hydrolysat), PLOS ONE 2022 (Sämlingsumgebung), Plants 12:486 (PMC), Proc. FSHS 114 (Table 1), OSU Knowledge Bank, Johnny's Basil Guide (Seite und Broschüre), CAFRE 2020, Rise Gardens Blog 2025, frankiesgarten Basilikum.
- Iowa State Digital Repository über die DSpace-Schnittstelle (`/server/api/pid/find`, `/bundles`, Bitstream-PDF frei): Masterarbeit pH-Kräuter 2025, Dissertation Licht-Kräuter 2019, Masterarbeit Basilikum-Systeme 2015 (Grundlage von HortTechnology 25(5):645).
- Websuche: «hydroponic basil seedlings transplanted days after sowing deep water culture stone wool», «e-GRO basil transplant», «Grodan herbs basil propagation», «hydroponic basil replace plants after weeks harvest cycle». Daraus Hydroponics for the Home Grower (CRC Press 2015, Kapitel 22 und 24; Text als Leseprobe in der Kapitelseite von Taylor & Francis), Acta Agraria Debreceniensis 2023 (über das Repositorium dea.lib.unideb.hu frei), Folia Horticulturae 36(4) 2024, ACES (Alabama) Transplant Production, Arizona CEAC Kapitel 6, Arizona Propagation Workshop 2026.

### Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `art.ocimum_basilicum.umsetzen_ab_d#1` | 15 Tage ab Saat | frontiers-basilikum-raft-sorten-2021 (Floating Raft) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#2` | 18 Tage ab Saat | frontiers-2022-basilikum-hydrolysat-raft (Floating Raft) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#3` | 2 Wochen ab Saat (D4) | plos-one-basilikum-saemlingsumgebung-2022 (Steinwolle 2.5 cm, LED-Klimakammer, Deep-Flow) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#4` | 2 Wochen ab Saat (D4) | isu-ph-kraeuter-2025 (Phenolschaum, DFT; neu in dieser Gruppe) | B1 |
| `art.ocimum_basilicum.umsetzen_ab_d#5` | 14 Tage ab Saat | isu-diss-kraeuter-licht-2019 (Phenolschaum, DFT; neu) | B1 |
| `art.ocimum_basilicum.umsetzen_ab_d#6` | 2 Wochen ab Saat (D4) | isu-ms-basilikum-systeme-2015 (Phenolschaum, NFT und DFT; neu) | B1 |
| `art.ocimum_basilicum.umsetzen_ab_d#7` | 36 Tage ab Saat | fshs-kraeuter-vertikal-2001 (Perlit-Türme) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#8` | 3 Wochen ab Saat (D4) | crc-hydroponik-heimgaertner-2015 (1-Zoll-Steinwolle, Raft/NFT; neu) | C |
| `ak.ocimum_basilicum.dauerkultur_blatt.kulturdauer_max_d#1` | 3 Monate, Bezug nicht genannt | crc-hydroponik-heimgaertner-2015 | C |
| `ak.ocimum_basilicum.schnitt.kulturdauer_max_d#2` | 3 Monate, Bezug nicht genannt | crc-hydroponik-heimgaertner-2015 | C |

Hinweise für den Lead: Die Umsetztage liegen bei 14 bis 18 Tagen (fünf Quellen mit Phenolschaum, Steinwolle oder Floating Raft, «14 d», «15», «18», dreimal «two weeks») und 21 Tagen (CRC); FSHS 2001 mit 36 Tagen ist eine Herbst-Pflanzung in Florida mit Perlit-Türmen. Keine Quelle nennt einen spätesten Tag (`umsetzen_bis_d`). Die CRC-Stellen zum Kulturende nennen keinen Bezug; der Satz «Sow seeds 3 weeks prior to the transplanting date at which you remove the old plants» legt nahe, dass die 3 Monate die Standzeit im System meinen. Die Quelle nennt keine Zahl der Schnitte für Basilikum (die Angabe «up to three, harvests» im selben Kapitel betrifft Salatmischungen, «After three harvests, about 3 months» in Kapitel 24 betrifft Rucola).

### Offene Werte (Form passt nicht, kein Kandidat)

| Feld | Wortlaut | Quelle | grund |
|---|---|---|---|
| `umsetzen_ab_d` | «Move seedlings to your hydroponic system when they develop 2-3 sets of true leaves, typically 7-10 days after germination» | Rise Gardens Blog 2025 (B2) | Bezug Keimung, Keimdauer derselben Quelle nur als Bereich «within 3-10 days» |
| `umsetzen_ab_d`, `umsetzen_bis_d` | «into a plug tray and after 2–3 weeks of growth, transplanted into the retail container to finish» | Johnny's Hydroponic & Container Basil Guide (C) | Umsetzen in den Verkaufstopf (Topfkultur), nicht in ein Hydroponiksystem |

### Verworfen oder ohne geeignete Zahl

| Quelle | Grund |
|---|---|
| Plants 12:486 (2023, PMC) | Umsetzen nur als Stadium («2–3 true leaves»), kein Tag ab Saat |
| OSU Knowledge Bank (pH in DWC) | Umsetzen nur als Stadium («When cotyledons were fully expanded») |
| HortTechnology 30 (2020, University of Arkansas, NFT; Abstract unter https://scholarworks.uark.edu/hortpub/41) | 14, 21 und 28 Tage ab Saat sind Versuchsstufen, keine Empfehlung; Ergebnis: späteres Umsetzen senkt den Ertrag (spricht gegen einen späten `umsetzen_bis_d`, ohne Zahl) |
| Hydroponics for the Home Grower, Kapitel 24 (Basilikum «follow the preceding procedures for arugula») | Umsetztag 12-18 bzw. 14-18 Tage gilt wörtlich für Rucola; Gleiche-Art-Regel |
| Acta Agraria Debreceniensis 2023(2):91-98 (Aquaponik, Folientunnel) | Saat 4. Februar, Pflanzung 1. April nur als Datum; Ersatz alle 6 oder 12 Wochen sind Versuchsstufen; Schluss der Quelle: ein dauernd geschnittener Bestand braucht keinen Ersatz (keine Höchstdauer) |
| Folia Horticulturae 36(4) 2024 (NGS, erste Ernte 48 Tage nach Umsetzen, zweite 41 Tage danach) | Jungpflanzen aus Gärtnerei, Umsetzen nur als Stadium; zwei Ernten sind Versuchsplan |
| ACES Alabama «Transplant Production for Hydroponic Greenhouse Systems» | Umsetzen «when they are 2 weeks old» gilt für Salat, Basilikum nicht genannt |
| Arizona CEAC Kapitel 6, Arizona Propagation Workshop 2026, CAFRE 2020 Anhang 2 | keine Basilikum-Tage (CAFRE nur Balkendiagramm) |
| Rise Gardens Produktseite Genovese | HTTP 429 |

### Lückenliste Runde 13 (Klasse D)

| Art | Kulturform | Feld | Stand und was Anbauquellen sagen |
|---|---|---|---|
| Basilikum | Art | `umsetzen_bis_d` | keine hydroponische Quelle nennt einen spätesten Umsetztag; Johnny's nennt für Topfkultur «after 2–3 weeks of growth» ([Johnny's Basil Guide](https://www.johnnyseeds.com/growers-library/herbs/basil/hydroponic-container-basil-guide.html)) |
| Basilikum | `dauerkultur_blatt` | `schnitte_max` | keine Quelle nennt eine Höchstzahl; CRC nur fortlaufender Schnitt «every few weeks» bis zum Ersatz nach etwa 3 Monaten |
| Basilikum | `schnitt` | `schnitte_max` | wie oben; Versuchspläne mit 2 Schnitten (Frontiers 2021, Adv. Hort. Sci. 2013, Folia Hort. 2024) sind keine Höchstzahl |

### Nur im Browser lesbar

| Artikelseite | erwartete Fundstelle | gesuchtes Feld |
|---|---|---|
| HortTechnology 25(5):645 (2015), https://journals.ashs.org/view/journals/horttech/25/5/article-p645.xml (Bot-Prüfung) | Materials and Methods: «transplanted seedlings 2 weeks after sowing into either NFT or DFT» (laut Pressetext phys.org); gleicher Inhalt wie die frei lesbare Masterarbeit `isu-ms-basilikum-systeme-2015`, daher nur nötig, wenn der Lead die begutachtete Fassung will | `art.ocimum_basilicum.umsetzen_ab_d` |

## Runde 14 (#266)

Gesucht: `art.ocimum_basilicum.umsetzen_bis_d` (Regel D8: nur Klasse A oder B1, mindestens 27 Tage ab Saat); `schnitte_max`, `kulturdauer_max_d` für `dauerkultur_blatt` und `schnitt`. Abruf 22.11.2026.

### Suchweg

- CRC Kapitel 22 erneut gelesen (Leseprobe der Kapitelseite): Abschnitt Kräuter in Pflanztürmen mit Perlit, Absätze zu Direktsaat und Ersatz.
- Tower Garden Basil Plant Guide und «General Guidelines – Harvesting» (PDF des Herstellers, über schools.towergarden.com verlinkt).
- Websuche: «basil seedlings transplanted 28 days after sowing hydroponic», «Ocimum basilicum floating NFT transplanted 30/35 days after sowing», «hydroponic basil production extension ready to transplant 3 to 4 weeks», «hydroponic basil replace plants after harvests crop schedule». Gelesen: Plants 12(6):1355 (2023, PMC10053589, Floating Raft hydroponisch und aquaponisch, zwei Schnitte), Sci. Rep. 2021 (PMC8211801, aeroponisch, hydroponisch, Torfmatten), Rise Gardens «How Long Do Hydroponic Plants Live Before You Replant?».

### Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `ak.ocimum_basilicum.dauerkultur_blatt.kulturdauer_max_d#2` | 4 Monate (Bereich 3 bis 4 Monate, obere Grenze), ab Saat (Direktsaat in Pflanztürme) | crc-hydroponik-heimgaertner-2015 | C |
| `ak.ocimum_basilicum.schnitt.kulturdauer_max_d#3` | 4 Monate (gleicher Beleg) | crc-hydroponik-heimgaertner-2015 | C |

Hinweis für den Lead: Anders als `dauerkultur_blatt.kulturdauer_max_d#1` und `schnitt.kulturdauer_max_d#2` (Absatz über Basilikum, «after about 3 months», Bezug offen, verworfen) steht der neue Satz im Absatz über die Pflanztürme. Dort werden alle Kräuter ausser Lavendel, Rosmarin und Thymian direkt in die Turmtöpfe gesät («Sow the others directly into the substrate of the plant tower pot corners»). Damit zählen die Monate ab Saat. Einschränkung: Die Quelle empfiehlt für Basilikum eher NFT («it is preferable to grow basil in NFT to avoid the lodging»).

### Verworfen oder ohne geeignete Zahl

| Quelle | Grund |
|---|---|
| Plants 12(6):1355 (2023), Schnitte 35 und 79 Tage nach Pflanzung | zwei Schnitte und Versuchsende sind Versuchsplan (wie Frontiers 2021 in Runde 11) |
| Sci. Rep. 2021 (PMC8211801) | Anzucht in Torf, Messungen 4 und 7 Wochen nach Umsetzen sind Probenahmen, kein Umsetz- oder Erntewert |
| Tower Garden Basil Plant Guide | «TIME TO HARVEST 5-6 weeks» ohne Bezug, «ready for transplant (about 1-3 weeks)» Bereich ohne Klasse A oder B1 (Hersteller, B2); nichts zu Schnittzahl oder Ersatz |
| Tower Garden «General Guidelines – Harvesting» | Ersatz «Once the plant bolts», keine Zahl |
| Rise Gardens «How Long Do Hydroponic Plants Live Before You Replant?» | «ready to harvest and replace in as little as 30 days» ist eine Mindestangabe für Basilikum und Koriander zusammen |
| University of Arkansas (Masterarbeit 2020, HortTechnology 30), Umsetzen 14, 21, 28 Tage | Versuchsstufen; bereits in Runde 12 und 13 verworfen, nicht erneut angelegt |
| Notulae Botanicae 43(1) 2015 (Floating-Anzucht Basilikum, Minze) | Anzucht im Float-System mit Torfsubstrat in Schalen; laut Abstract keine Umsetzzeit in Tagen; nicht weiter verfolgt |
| Upstart «Growing basil in hydroponics: read this first» | nur als Spiegel auf einem fremden Server gefunden (plantgrower.org), Original nicht auffindbar; nicht gelesen |
| growai.shop, soilfreeharvest, truleaf, ponicslife, hydrohowto, smartgardenhome | Seiten ohne erkennbare Quelle, Verdacht auf KI-Texte (Konzept 9.1) |

### Lückenliste Runde 14 (Klasse D)

| Art | Kulturform | Feld | Stand und was Anbauquellen sagen |
|---|---|---|---|
| Basilikum | Art | `umsetzen_bis_d` | keine Quelle der Klasse A oder B1 mit mindestens 27 Tagen ab Saat; die Hydroponik-Studien setzen nach 14 bis 18 Tagen um, späteres Umsetzen senkt laut University of Arkansas den Ertrag ([HortTechnology 30, Abstract](https://scholarworks.uark.edu/hortpub/41/)); Johnny's (Topfkultur) «after 2–3 weeks of growth» ([Johnny's Basil Guide](https://www.johnnyseeds.com/growers-library/herbs/basil/hydroponic-container-basil-guide.html)) |
| Basilikum | `dauerkultur_blatt`, `schnitt` | `schnitte_max` | keine Quelle nennt eine Höchstzahl; CRC «Basils need to be cut often, usually every few weeks» bis zum Ersatz; Tower Garden «harvest basil continuously» ([Tower Garden Basil](https://cdn.shopify.com/s/files/1/0685/8981/3990/files/Basil_Plant_Guide_-_US_-_English.pdf)) |

### Nur im Browser lesbar

Keine neuen Einträge.

## Runde 15 (#290)

Gesucht (Auftrag `auftrag_runde-15.md`): C Umsetztag und Anzuchtdauer Basilikum (Keimung, Umsetzen ab Saat und Stadium aus derselben Quelle; `umsetzen_bis_d` nur Klasse A oder B1 mit mindestens 27 Tagen ab Saat, Regel D8); D Stammwerte `wuchshoehe_max_mm`, `wuchsform`, `photoperiode`, `wasserbedarf_je_pflanze_l`, `liter_je_pflanze`, `kulturdauer_typisch_d` (`dauerkultur_blatt`); E Katalogwerte der Sorten Genoveser und Pourpre. A (Systemeignung) ist für Basilikum freigegeben (`beide`). Abruf 28.11.2026.

### Suchweg

- Europe PMC (Volltext-XML, frei): Basilikum mit Steinwolle, Mineralwolle, Phenolschaum oder Schwamm, Umsetzen und «days after sowing»; gelesen PMC6930681, PMC13024418, PMC10675256, PMC12903902, PMC10688745, PMC12609672, PMC13535336, PMC9021895, PMC12358581, PMC10644351, PMC7952523, PMC6424884.
- Adv. Hort. Sci. 39 (2025, bestehende Quelle, PDF frei bei fupress) erneut gelesen: Umsetzen 41 Tage ab Saat.
- Iowa State (Masterarbeit 2015, Dissertation 2019) auf Keimtage durchsucht: nur «until radicle emergence» ohne Tageszahl.
- FAO TP 589 Anhang 1 (Basil), PlantVillage Basil, NC State Plant Toolbox Ocimum basilicum, Tower Garden Basil Plant Guide, frankiesgarten Basilikum, Acta Hort. 1377 (Abstract).
- Photoperiode: Websuche «sweet basil photoperiod day-neutral»; MSU Floriculture «herbs article 3» und MSU-Dissertation (etd 48176) gesperrt.
- Katalog: Sämereien.ch Genoveser und Pourpre (Reiter Beschreibung und Merkmale), Lieferanten Samen Maier (Genoveser) und Ferme de Sainte Marthe (Pourpre).

### Kandidaten

| kandidat_id | Wert | Quelle | Klasse |
|---|---|---|---|
| `art.ocimum_basilicum.umsetzen_ab_d#10` | 14 Tage ab Saat (Experiment 1: 18); Steinwollplugs, 5 Tage Keimkammer, Umsetzen bei vier echten Blättern in Floating | frontiers-2019-basilikum-jod-floating (neu) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#11` | 21 Tage ab Saat (Steinwolle, NFT-Aquaponik) | biology-15-511-basilikum-aquaponik-2026 (neu) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#12` | 3 Wochen ab Saat (Steinwolle 2.5 cm unter LED, Indoor-Vertikalfarm, Semi-DFT) | plants-12-3842-kraeuter-vertikalfarm-2023 (neu) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#13` | 14 Tage ab Saat (Mineralwolle, NFT) | peerj-20728-basilikum-nft-2026 (neu) | A |
| `art.ocimum_basilicum.umsetzen_ab_d#14` | 2 Wochen ab Saat (Phenolschaum 2.5 cm, Ebbe-Flut; Purpurbasilikum 3 Wochen) | plos-one-2023-basilikum-dli-temperatur (neu) | A |
| `art.ocimum_basilicum.umsetzen_bis_d#1` | 41 Tage ab Saat, zwei Blattpaare (Steinwolle, LED-Klimakammer, belüftetes Floating) | adv-hort-sci-39-basilikum-dauerlicht-2025 | A |
| `art.ocimum_basilicum.umsetzen_bis_d#2` | 28 Tage ab Saat (Thai-Basilikum, Steinwolle, Klimakammer, DFT in Pflanzenfabrik) | plants-14-3271-thai-basilikum-pflanzenfabrik-2025 (neu) | A |
| `art.ocimum_basilicum.wuchshoehe_max_mm#1` | 70 (cm, Bereich 30 bis 70) | fao-aquaponik-2014 | B1 |
| `art.ocimum_basilicum.wuchshoehe_max_mm#2` | 130 (cm, Bereich 30 bis 130, je nach Sorte) | plantvillage-psu-basilikum (neu) | B1 |
| `art.ocimum_basilicum.wuchshoehe_max_mm#3` | 3 (Fuss, 0 ft. 4 in. bis 3 ft. 0 in.) | ncsu-toolbox-basilikum (neu) | B1 |
| `art.ocimum_basilicum.wuchsform#1` | buschig (nach Rückschnitt im Tower) | frankiesgarten-basilikum | C |
| `art.ocimum_basilicum.wuchsform#2` | aufrecht («Ascending», Zuordnung des Rechercheurs) | ncsu-toolbox-basilikum | B1 |
| `pw.ocimum_basilicum.keimung.dauer#4` (offen) | 5 Tage Keimkammer bei 25 °C | frontiers-2019-basilikum-jod-floating | A |
| `pw.ocimum_basilicum.anzucht.dauer#10` (offen) | 9 bis 13 (14 bzw. 18 Tage ab Saat minus 5 Tage Keimkammer) | frontiers-2019-basilikum-jod-floating | A |
| `pw.ocimum_basilicum.anzucht.dauer#11` (offen) | 3 Wochen nach 48 h Dunkelphase | plants-12-3842-kraeuter-vertikalfarm-2023 | A |
| `sorte-basilikum-pourpre.wuchsform#1` | buschig («kompakten, buschigen Wuchs») | katalog-saemereien-basilikum-pourpre (neu) | C katalog |
| `sorte-basilikum-genoveser.wuchsform#1` | buschig («fördert buschiges Wachstum», durch Abknipsen der Triebspitzen) | katalog-samen-maier-basilikum-genoveser (neu) | C katalog |

Hinweise für den Lead:
- C: Nur Frontiers 2019 (`frontiers-2019-basilikum-jod-floating`) nennt in derselben Quelle Keimphase (5 Tage Keimkammer), Umsetztag (14 bzw. 18 Tage ab Saat) und Stadium (vier echte Blätter): Keimung plus Anzucht 14 bis 18 Tage, also deutlich unter der Summe 9 + 18 = 27 der freigegebenen Phasendauern. Die neuen Umsetztage liegen bei 14, 14, 2 Wochen, 21 und 3 Wochen (Umsetzen ab) sowie 28 und 41 (Umsetzen bis, beide Klasse A, über 27). Die 41 Tage (Pisa, LED, Steinwolle) sind eine lange Anzucht bei 220 µmol; die 28 Tage stammen von Thai-Basilikum (gleiche Art, Regel 4).
- `umsetzen_ab_d#12` (Steinwolle 2.5 cm unter LED, Indoor-Vertikalfarm) ist von den neuen Quellen am nächsten an der Anlage.
- D: Die Höhen streuen stark (70 Aquaponik, 130 und 3 ft. allgemein je nach Sorte); FAO ist die einzige hydroponische Quelle. `wuchsform`: «buschig» bei frankiesgarten folgt aus dem Rückschnitt, «Ascending» bei NC State ist nicht wörtlich «aufrecht».

### Offene Werte und nicht angelegt

| Feld | Wortlaut | Quelle | Grund |
|---|---|---|---|
| `liter_je_pflanze` | «plastic tanks with 14 litres of aerated nutrient solution … Twelve plants were grown in each tank» | adv-hort-sci-39-basilikum-dauerlicht-2025 | Versuchsvolumen je Tank, kein Wert je Pflanze und keine Empfehlung; Division wäre Umrechnung |
| `liter_je_pflanze` | «each tank hosted 16 plants» in 50-L-Tanks; «3-liter plastic pots … each one hosting 4 plants» | frontiers-2019-basilikum-jod-floating | wie oben; Wasseraufnahme je Pflanze nur als Abbildung 7A über 12 Versuchstage |
| `umsetzen_ab_d`, `umsetzen_bis_d` | «Germinate your seeds. This step will take roughly 1-2 weeks. Basil seeds should be ready for transplant (about 1-3 weeks)» | Tower Garden Basil Plant Guide (B2) | Bezug der 1 bis 3 Wochen (ab Saat oder ab Keimung) offen; `umsetzen_bis_d` verlangt Klasse A oder B1; schon in Runde 14 gelesen |
| `ernte_ab_d` (ab Saat) | «Bereits 6–8 Wochen nach Aussaat pflückbereit» | Samen Maier Genoveser (Katalog) | Katalog, nicht gesucht und für Dauern nicht zugelassen |

### Verworfen oder ohne geeignete Zahl

| Quelle | Grund |
|---|---|
| Sci. Rep. 2025 (PMC12358581, LED-Spektren Vertikalfarm) | Anzucht in Vermiculit-Töpfen, Umsetzen 7 Tage nach Saat; Anzucht nicht hydroponisch |
| Frontiers 2022 (PMC9021895, Blaulicht Basilikum) | nach 15 Tagen Umsetzen von Steinwollplugs in Steinwollblöcke auf Ebbe-Flut, kein Wechsel in ein Wasserkultursystem; nicht angelegt |
| Frontiers 2023 (PMC10644351) und Frontiers 2021 (PMC7952523) | Keimung in Torfwürfeln, Umsetzen in Torf-Perlit-Töpfe |
| Frontiers 2019 (PMC6424884, Rot-Blau-LED) | Keimung in Torf-Vermiculit, Umsetzen nach 3 Wochen; Anzucht nicht hydroponisch |
| Plant Environ. Interact. 2026 (PMC13535336, Vertikalfarm gegen Glashaus) | Kokos-Vermiculit-Schalen ohne Umsetzen, Ernte 25 Tage ab Saat |
| Acta Hort. 1377 (2023), Abstract | Lösungsverbrauch nur relativ («41% less»), keine Liter je Pflanze |
| MSU Floriculture und MSU-Dissertation (Genovese «day neutral» laut Suchauszug) | gesperrt (Incapsula, HTTP 403); siehe «Nur im Browser lesbar» |
| Promesse de Fleurs (Wiederverkäufer, Pourpre «30 cm») | weder shop_link noch Züchterseite; nicht verwendet |
| Sämereien.ch Genoveser | Seite nennt weder Wuchshöhe noch Wuchsform; Wert von der Seite des Lieferanten Samen Maier |

### Lückenliste Runde 15 (Klasse D)

| Art | Kulturform / Phase | Feld | Stand |
|---|---|---|---|
| ocimum_basilicum | – | `photoperiode` | keine hydroponische Quelle; MSU-Floriculture-Artikel (Genovese «day neutral») nicht abrufbar |
| ocimum_basilicum | – | `wasserbedarf_je_pflanze_l`, `liter_je_pflanze` | keine Quelle mit Litern je Pflanze; nur Versuchsvolumen je Tank (Adv. Hort. Sci. 39, Frontiers 2019) |
| ocimum_basilicum | `dauerkultur_blatt` | `kulturdauer_typisch_d` | keine Quelle mit Tagen ab Saat bis zum Kulturende (CRC 3 bis 4 Monate ohne Bezug, schon verworfen) |
| ocimum_basilicum | keimung, anzucht | `dauer` | weiterhin keine Quelle der Klasse A oder B1 mit Keimdauer als Bereich mit typischem Wert; neu nur Einzelwerte (offen) |
| sorte-basilikum-genoveser, sorte-basilikum-pourpre | – | `wuchshoehe_max_mm` | weder Sämereien.ch noch Samen Maier nennen eine Höhe; Ferme de Sainte Marthe nicht abrufbar (HTTP 429) |

### Nur im Browser lesbar

| Artikelseite | erwartete Fundstelle | gesuchtes Feld |
|---|---|---|
| MSU Floriculture «herbs article 3», https://www.canr.msu.edu/floriculture/uploads/files/herbs%20article%203.pdf (Incapsula) | Satz zu 'Genovese', 'Cinnamon', 'Sweet Dani Lemon': «not influenced by photoperiod and were classified as day neutral plants»; Anbauweise der Versuchspflanzen | `art.ocimum_basilicum.photoperiode` |
| Ferme de Sainte Marthe «Basilic pourpre AB», https://www.fermedesaintemarthe.com/products/basilic-pourpre-ab (HTTP 429) | Produktbeschreibung: Höhe («hauteur») und Wuchs der Sorte | `sorte-basilikum-pourpre.wuchshoehe_max_mm` |
