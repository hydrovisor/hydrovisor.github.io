# Lead-Entscheide W0 Runde 15 (Entscheid 0018, Issue #290)
Stand 28.11.2026. Erzeugt aus den Kandidatendateien (Spalte `notiz_tim` der freigegebenen Zeilen). Werkzeug: `scripts/w0/lead_entscheide_runde15.py` mit `scripts/w0/w0lib.py`, Bericht `scripts/w0/berichte.py`.

## Fachregeln für offene Werte (A)
| Regel | Inhalt |
|---|---|
| D1 | Bereich ohne typischen Wert: typ = abgerundete Mitte |
| D2 | mehrere Einzelwerte: min und max = kleinster und grösster Quellenwert, typ = Wert der besten Quelle nach Regel 9.3 |
| D3 | ein Einzelwert x: min = 0.8·x, max = 1.25·x (gerundet), typ = x |
| D4 | Angabe in Wochen: Tage = 7·Wochen |
| D5 | Tage ab Saat: minus Keimdauer derselben Quelle, sonst minus Keimdauer typ der Art |
| D6 | nur eine Grenze aus einem Quellenwert (typ ist der grösste bzw. kleinste Quellenwert): die andere nach D3 (0.8·typ bzw. 1.25·typ) |
| D7 | ernte_ab_d ab Saat ohne Umsetztag derselben Quelle oder aus Direktsaat der Quelle, in der Anlage umgesetzt: minus art.umsetzen_ab_d, fehlt er minus Keimung typ plus Anzucht typ der Art |
| D8 | Umsetztag: nennt die gewählte Quelle selbst einen Bereich, gelten seine Grenzen; sonst umsetzen_ab_d = Wert der Quelle am nächsten an der Anlage (Würfel unter LED, dann DWC, Floating oder NFT); umsetzen_bis_d = grösster Wert einer Quelle der Klasse A oder B1 derselben Art, nur wenn er mindestens Keimung typ plus Anzucht typ erreicht (die App zeigt «In der Station lassen bis» Saat plus umsetzen_bis_d und mahnt «Umsetzen überfällig» sieben Tage danach; ein früherer Wert endete vor dem Ende der Anzucht nach Phasen), sonst Klasse D |
| E1 | pH- oder EC-Einzelwert: Band ±0.2 um den Wert |
| E2 | Band über der Validatorgrenze: auf die Grenze gekürzt |
| E3 | EC-Basis nach der Quelle korrigiert (Methodenprüfer) |

## Neue oder geänderte freigegebene Zeilen auf Ebene Art

| zeile_id | Wert | Quelle (Klasse) | Entscheid |
|---|---|---|---|
| `ak.lactuca_sativa.babyleaf.kulturdauer_typisch_d` | 25 | frontiers-babyleaf-nitrat-floating-2021 (A) | Runde 15 (#290), K-salat-18, Konzept 9.3 Regel 1: 25 Tage ab Saat (Klasse A, Floating, einmalige Babyleaf-Ernte) vor #3 (21 Tage, B2); zwischen ernte_ab_d 21 und kulturdauer_max_d 30 (P46) |
| `ak.lactuca_sativa.schnitt.kulturdauer_typisch_d` | 42 | jas-lettuce-cut-and-come-again-2017 (A) | eigener Wert aus ak.lactuca_sativa.schnitt.kulturdauer_typisch_d#1: Runde 15 (#290), Regel D4 (A): 6 Wochen = 42 Tage ab Saat bis zum zweiten Schnitt (Klasse A, einziger geprüfter Kandidat; die Quelle empfiehlt, nach zwei Schnitten neu zu säen); unter kulturdauer_max_d 56 (Tims Entscheid C vom 28.11.2026: Standzeit 42 Tage ab Umsetzen), das typische Ende liegt 14 Tage früher (P47) |
| `art.allium_schoenoprasum.wuchshoehe_max_mm` | 460 | plantvillage-psu-schnittlauch (B1) | eigener Wert aus art.allium_schoenoprasum.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 46 cm (Einzelwert) = 460 mm; B1 vor #2 (C, 18 Zoll = 457 mm, gleiche Höhe; Konzept 9.3 Regel 1); Schnittlauch trägt kein Entspitzen, die Passung meldet in 2.2 «zu hoch für Ebene 2 (20 cm)» (P36): Frage an Tim im Issue |
| `art.beta_vulgaris_cicla.pythium` | gering | ufl-hs1279 (B1) | Runde 15 (#290), «gering» (B1, hydroponische Sortenempfehlung: «does not generally have the susceptibility to Pythium that spinach does»; Einordnung im Vergleich mit Spinat, der «hoch» trägt, P41), einziger geprüfter Kandidat |
| `art.beta_vulgaris_cicla.systemeignung` | dwc | plants-mangold-durchfluss-2021 (A) | Runde 15 (#290), DWC belegt mit Klasse A (Floating-Platten in 40-l-Behältern, Lösung dauernd umgewälzt, LED; Auftrag A, Fachkritik P6); einziger geprüfter Kandidat; Kratky für Mangold bleibt Klasse D |
| `art.beta_vulgaris_cicla.wuchsform` | aufrecht | ufl-hs1279 (B1) | Runde 15 (#290), «aufrecht» (B1, hydroponische Sortenempfehlung, «upright»), einziger geprüfter Kandidat |
| `art.beta_vulgaris_cicla.wuchshoehe_max_mm` | 610 | ufl-hs1279 (B1) | eigener Wert aus art.beta_vulgaris_cicla.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 24 Zoll (obere Grenze) × 25.4 = 610 mm; hydroponische Sortenempfehlung (B1, «upright plants can reach 24" tall»), bestätigt durch #2 (2 ft. 0 in., B1); Schnitt ist befreit (P39) |
| `art.beta_vulgaris_conditiva.wuchsform` | aufrecht | ncsu-toolbox-beta-vulgaris-garden-beet (B1) | Runde 15 (#290), «aufrecht» (B1, «Habit/Form: Erect», ohne Hydroponik, A4), einziger geprüfter Kandidat |
| `art.beta_vulgaris_conditiva.wuchshoehe_max_mm` | 457 | ncsu-toolbox-beta-vulgaris-garden-beet (B1) | eigener Wert aus art.beta_vulgaris_conditiva.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 1 ft. 6 in. (obere Grenze) = 18 Zoll × 25.4 = 457 mm; K-randen-03, einziger geprüfter Kandidat (B1, ohne Hydroponik, A4); Schnitt ist befreit (P39) |
| `art.brassica_rapa_chinensis.wuchshoehe_max_mm` | 457 | risegardens-bok-choy-2026 (B2) | eigener Wert aus art.brassica_rapa_chinensis.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 18 Zoll (obere Grenze 12 bis 18, Vollgrösse) × 25.4 = 457 mm; einziger geprüfter Kandidat (B2, hydroponisch): Vollgrösse der Art; Misome ist eine Minisorte ohne Katalogwert, dieselbe Quelle nennt für Babysorten 4 bis 6 Zoll; mit der Reserve von 10 cm meldet die Passung in 2.1 «zu hoch für Ebene 2 (20 cm)» (P37): Frage an Tim im Issue |
| `art.capsicum_annuum.systemeignung` | dwc | bmc-paprika-sauerstoff-hydroponik-2024 (A) | Runde 15 (#290), DWC belegt mit Klasse A (belüftete Eimer mit Nährlösung, Umsetzen bei vier echten Blättern; Konzept 9.3 Regel 1 vor #2, B1, gleicher Wert); System wie 1.2; Kratky für Chili bleibt Klasse D (keine Quelle) |
| `art.lactuca_sativa.wasserbedarf_je_pflanze_l` | 5.7 | ufl-hs1488-2025 (B1) | eigener Wert aus art.lactuca_sativa.wasserbedarf_je_pflanze_l#1: Runde 15 (#290), (A) Umrechnung in Liter (Plan 290 A3): 1.5 Gallonen × 3.785 = 5.7 l; einziger geprüfter Kandidat (B1, nicht zirkulierendes Verfahren, Salatkopf von der Anzucht bis zur Ernte; Konzept R3.2 nennt als Startwert 4 l für den Salatkopf); als Artwert meldet die Passung für Babyleaf in 3.3 (0.875 l je Topf) «zu wenig Liter je Pflanze» (Möglich, P43): Frage an Tim im Issue |
| `art.lactuca_sativa.wuchshoehe_max_mm` | 305 | ncsu-toolbox-lactuca-sativa (B1) | eigener Wert aus art.lactuca_sativa.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 1 ft. 0 in. (obere Grenze) = 12 Zoll × 25.4 = 305 mm; K-salat-19, einziger geprüfter Kandidat (B1, Beratungsquelle ohne Hydroponik, Plan 290 A4); Schnitt und Babyleaf sind von der Höhenregel befreit, der Wert wirkt für Kopfsalat und die Beschattung (P39) |
| `art.ocimum_basilicum.umsetzen_bis_d` | 41 | adv-hort-sci-39-basilikum-dauerlicht-2025 (A) | Runde 15 (#290), K-basilikum-16, Regel D8 Satz 2 (A): 41 Tage ab Saat («41 days after sowing, the seedlings with two pairs of true leaves were transplanted», Klasse A, Steinwollplugs unter LED, dann Floating Raft belüftet; Lesekopie 28.11.2026), grösster Wert der Klasse A oder B1 über Keimung typ 9 plus Anzucht typ 18 = 27 (vor #2 28, Thai-Basilikum); Fenster 14 bis 41 mit dem freigegebenen umsetzen_ab_d; liegt fast drei Wochen über dem Richtwert in Konzept 5.8 (14 bis 21), als spätester Tag zulässig (Fachkritik P16) |
| `art.ocimum_basilicum.wuchshoehe_max_mm` | 700 | fao-aquaponik-2014 (B1) | eigener Wert aus art.ocimum_basilicum.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 70 cm (obere Grenze 30 bis 70) = 700 mm; K-basilikum-17, Konzept 9.3 Regel 2: gleiche Klasse B1, hydroponische Quelle (Aquaponik mit NFT und DWC) vor #2 (130 cm) und #3 (3 ft), beide ohne Hydroponik; Dauerkultur Blatt mit Entspitzen ist von der Höhenregel befreit (P34) |
| `art.petroselinum_crispum.wuchsform` | aufrecht | plantvillage-psu-petersilie (B1) | Runde 15 (#290), «aufrecht» (B1), bestätigt durch #3 (B1, «Erect»); gleicher Wert, kleinste Nummer (ablauf.md Annahme 8) |
| `art.petroselinum_crispum.wuchshoehe_max_mm` | 600 | fao-aquaponik-2014 (B1) | eigener Wert aus art.petroselinum_crispum.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 60 cm (obere Grenze 30 bis 60) = 600 mm; K-petersilie-16, Konzept 9.3 Regel 2: gleiche Klasse B1, hydroponische Quelle (Aquaponik) vor #2 (100 cm) und #3 (3 ft), beide ohne Hydroponik; Petersilie trägt kein Entspitzen, die Passung meldet in 2.2 «zu hoch für Ebene 2 (20 cm)» (P35): Frage an Tim im Issue |
| `art.solanum_lycopersicum.systemeignung` | beide | missouri-tomaten-hydroponik-einsteiger (B1) | eigener Wert aus art.solanum_lycopersicum.systemeignung#2: Runde 15 (#290), K-tomate-17, (A) eigener Wert «beide»: DWC belegt durch #2 (B1, Miniatur-Tomaten im belüfteten DWC, wie die kompakten Sorten in 1.1) und #3 (B1, DWC-Eimer mit Luftstein), Kratky durch die bisher freigegebene #1 (B1); die Quellen ergänzen einander (Muster Salat und Pak Choi); die App meldet in 1.1 nicht mehr «nicht für DWC» |
| `art.solanum_lycopersicum.wasserbedarf_je_pflanze_l` | 168 | frontiers-nft-cherry-bari-2016 (A) | Runde 15 (#290), K-tomate-23: 168 l je Pflanze (Klasse A, NFT, Standardlösung des zweiten Versuchs, wörtlich in Table 6) vor #1 (137 l, vom Rechercheur gebildetes Mittel dreier Behandlungen; Konzept 9.1: nie mitteln); in DWC nur Hinweis (P45) |
| `art.spinacia_oleracea.systemeignung` | beide | ahs-spinat-floating-belueftung-2011 (A) | eigener Wert aus art.spinacia_oleracea.systemeignung#3: Runde 15 (#290), K-spinat-10, (A) eigener Wert «beide»: DWC belegt durch die bisher freigegebene #2 (A), nicht zirkulierend ohne Belüftung durch #3 (A): Direktsaat, stehende Lösung, einmal aufgefüllt, Babyleaf-Stadium nach 22 bzw. 30 Tagen, «Such levels of hypoxia did not affect yield»; nah an «Kratky belüftet» in 3.2 (die Anlage belüftet zusätzlich 10 Minuten je Stunde; Unterschied: schwimmende Platten statt festem Deckel, Fachkritik P4); die App meldet in 3.2 nicht mehr «nicht für Kratky» |
| `art.spinacia_oleracea.wuchsform` | rosette | bbch-monografie-2001 (B1) | Runde 15 (#290), K-spinat-11: «rosette» (BBCH-Monografie, B1, Spinat ausdrücklich bei den Arten mit Rosettenwuchs; gleiche Fundstelle wie die freigegebene Wuchsform des Salats) vor #2 «aufrecht» (B1, Pflanzendatenbank ohne Hydroponik): gleiche Klasse, die Babyleaf- und Schnittkultur der Anlage erntet die Rosette; die Passung nutzt die Wuchsform nur für «hängend» (P40) |
| `art.spinacia_oleracea.wuchshoehe_max_mm` | 305 | ncsu-toolbox-spinacia-oleracea (B1) | eigener Wert aus art.spinacia_oleracea.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 1 ft. 0 in. (obere Grenze) = 12 Zoll × 25.4 = 305 mm; K-spinat-12, einziger geprüfter Kandidat (B1, ohne Hydroponik, A4); Babyleaf und Schnitt sind befreit (P39) |
| `art.valerianella_locusta.systemeignung` | beide | buckethydroponics-mache-2016 (C) | eigener Wert aus art.valerianella_locusta.systemeignung#2: Runde 15 (#290), K-nuesslisalat-07, (A) eigener Wert «beide»: DWC belegt durch die bisher freigegebene #1 (A), Kratky durch #2 (nur Klasse C, Praxisblog; nicht zirkulierend ohne Luft, feste Netztöpfe über der Lösung wie 3.1, aber Einsetzen an Tag 16 statt Direktsaat und Lösungswechsel an Tag 30, Fachkritik P5); die Zeile trägt Klasse C; kein Beleg der Klasse A oder B für Kratky gefunden, Hinweis an Tim im Issue; die App meldet in 3.1 nicht mehr «nicht für Kratky» |
| `art.valerianella_locusta.wuchsform` | rosette | johnnys-mache-key-growing-information (C) | Runde 15 (#290), «rosette» (C, geerntet werden ganze Rosetten), einziger geprüfter Kandidat; gleich der Sortenangabe im Katalog |
| `art.valerianella_locusta.wuchshoehe_max_mm` | 76 | johnnys-mache-key-growing-information (C) | eigener Wert aus art.valerianella_locusta.wuchshoehe_max_mm#1: Runde 15 (#290), (A) Umrechnung in mm (Plan 290 A3): 3 Zoll (obere Grenze 2 bis 3) × 25.4 = 76 mm; einziger geprüfter Kandidat (C): Höhe der Rosetten bei der Ernte, also die grösste Höhe in der Kulturform Kopf mit einmaliger Ernte (keine Höhe der blühenden Pflanze, P38); mit der Reserve von 10 cm (R3.3, A) meldet die Passung in 3.1 «zu hoch für Ebene 3 (15 cm)»: Frage an Tim im Issue |
| `pw.solanum_lycopersicum.anzucht.ph` | 5.3/5.7 | frontiers-led-saemlinge-2023 (A) | eigener Wert aus pw.solanum_lycopersicum.anzucht.ph#5: Runde 15 (#290), K-tomate-20, Regel E1 (A): Einzelwert pH 5.5 der Anzuchtlösung (Klasse A, Schwämme 2 × 2 × 2 cm in der Pflanzenfabrik mit LED, 15 Tage bis zum Umsetzen), Band ±0.2 = 5.3 bis 5.7; Konzept 9.3 Regel 1 (A vor B1 #3 5.7, #4 5.8, #6 6.0) und Regel 2 (Indoor mit LED, Würfel wie die Anlage); ersetzt 5.6 bis 5.8 (B2), das nur das einmalige Tränken der Steinwollblöcke beim Umsetzen belegt (derselbe Satz ist für die EC verworfen, Fachkritik P22); Breite 0.4 statt 0.2 |

Dazu 1 Kulturgruppen-Mindestzeilen (V13) als Kopie der neuen Art-Zeilen der Leitkultur bzw. mit «(A) andere Art».

## Ergänzungen des Lead zu Runde 15

Anlass: Passungsmatrix der ersten Runde (`docs/plaene/passungsmatrix_runde1.md`, Befunde 2, 3, 5 und 7). Recherche durch drei Rechercheure (Fruchtgemüse; Blattsalat, Fuchsschwanz und Kohl; Kräuter), Methoden- und Quellenprüfung je Bereich, Fachkritik `fachkritik_runde-15.md` (85 geprüfte Zeilen, 23 Konflikte, P1 bis P48). Ohne Redaktor: Die Konflikte hat der Lead direkt aus der Fachkritik entschieden, wie in den Runden 13 und 14 (A).

### Ersetzte Fassungen (Konzept 9.3 und 9.4: neue W0-Zeile, der Seed schliesst die alte)

| zeile_id | alt | neu | Grund |
|---|---|---|---|
| `art.solanum_lycopersicum.systemeignung` | kratky (B1) | beide (B1) | DWC für Miniatur-Tomaten und im Eimer mit Luftstein belegt (zwei Quellen B1), Kratky wie bisher |
| `art.valerianella_locusta.systemeignung` | dwc (A) | beide (C) | Kratky nur mit einem Praxisbericht der Klasse C belegt; die Zeile trägt die Klasse der schwächeren Quelle |
| `art.spinacia_oleracea.systemeignung` | dwc (A) | beide (A) | Floating in stehender, nicht belüfteter Lösung ohne Ertragsverlust (A, Lesekopie) |
| `pw.solanum_lycopersicum.anzucht.ph` | 5.6 bis 5.8 (B2) | 5.3 bis 5.7 (A) | die alte Fundstelle belegt nur das einmalige Tränken der Steinwollblöcke; neuer Einzelwert 5.5 der Klasse A, Regel E1 |
| `pw.fruchtgemuese.anzucht.ph` | 5.6 bis 5.8 (B2) | 5.3 bis 5.7 (A) | Mindestzeile V13 als Kopie der Leitkultur Tomate |

### Geprüft und nicht geändert

- **`pw.solanum_lycopersicum.wachstum.ec` 1.2 bis 1.4 (A, gesamt)** bleibt (K-tomate-21). Kein geprüfter Kandidat nennt eine breitere Spanne. Breiter würde das Band nur über E1 aus einem Einzelwert der Klasse B1 (UA-CEAC Kap. 10: rund 1.2 in den ersten sechs Wochen, also 1.0 bis 1.4, Basis unbekannt; Virginia Tech: 1.8 in der ersten Woche nach dem Umsetzen, also 1.6 bis 2.0), und das nur gegen Konzept 9.3 Regel 1. Frage 1 an Tim.
- **Umsetzfenster von Tomate (10/16), Chili (10/20), Pak Choi (14/16), Schnittlauch (28/42) und `umsetzen_ab_d` von Basilikum (14)** bleiben. Die Fachkritik (Abschnitt 3) findet bei keiner Art einen Zählfehler nach D5 oder D8: Umsetzfenster und Anzuchtdauer stammen aus verschiedenen Quellen mit verschiedener Praxis (frühes Umsetzen aus dem kleinen Würfel gegen grosse Jungpflanze). Konzept 5.8 (Q3) setzt in der Phase Anzucht um; dass «Umsetzen ab» vor Keimung typ plus Anzucht typ liegt, ist deshalb kein Fehler in W0. Die neuen Kandidaten der Klasse A und B1 (35 bis 42 Tage ab Saat) beschreiben Gewächshaus-Jungpflanzen mit 4 bis 8 echten Blättern; sie liegen über dem Wechselmerkmal (2 bis 4 echte Blätter) und der nutzbaren Höhe der Station (15 cm) und bleiben geprüfte Alternativen. Frage 2 an Tim.
- Die Notiz der Freigabe von `pw.brassica_rapa_chinensis.anzucht.dauer` (Runde 2) vergleicht 14 Tage ab Phasenbeginn mit dem Fenster 14 bis 16 Tage ab Saat (Bezugsfehler in der Begründung, Fachkritik Abschnitt 3); der Wert 11/14/18 ist richtig gezählt und bleibt.

### Sortenwerte aus dem Katalog (`data/stammdaten/sorten.csv`)

13 Werte für 11 Sorten (Klasse C, Vermerk «Katalog», `katalog_quelle` je Sorte): Wuchsform «hängend» für Tumbling Tom und Ampelo Gelb F1 (K-tomate-24: derselbe Satz nennt «überhängend» und «buschig», gewählt «hängend» wie in Konzept 5.5); «buschig» für Vilma F1, Balconi Red, Balconi Yellow, Basket of Fire F1, Prairie Fire, Pourpre; «rosette» für Nüsslisalat Dunkelgrüner vollherziger 2 und Misome; «aufrecht» für Twiggy; Wuchshöhe 300 mm für Vilma F1 und Basket of Fire F1. Verworfen (Methodenprüfung): die Höhenklasse «21 - 50 cm» des Shops (Filter, keine Sortenhöhe) bei Vilma, Ampelo Gelb und Sweet Pickle; 20 cm im 18-cm-Topf beim Sibirischen Hauspaprika; ein Pflegehinweis beim Genoveser.

### Gesperrte Volltexte (Lesekopien, Konzept 9.3)

Im eingebauten Browser gelesen und ausserhalb des Repositorys abgelegt: Adv. Hort. Sci. 25(1) 21–25 (Spinat im Floating, Abstract und Methodenteil in der Leseansicht des Verlags), Adv. Hort. Sci. 39(1) 21–30 (Basilikum, Methodenteil), J. Soil Water Conserv. 20(3) (nur Abstract; die Zeile ist in der Quellenprüfung verworfen). Nicht gelesen: University of Minnesota Extension «Small-scale hydroponics» (HTTP 403; möglicher Beleg Chili Kratky, nachrangig), ein Fachartikel zur Photoperiode von Basilikum (Bot-Sperre) und eine Katalogseite zu Pourpre (HTTP 429).

### Verbleibende Lücken (Klasse D, keine Zeile)

| Feld | ohne Zeile bei | Grund |
|---|---|---|
| `systemeignung` | Schnittlauch, Randen; Kratky für Chili, Petersilie, Mangold | keine geprüfte Quelle; Schnittlauch DWC nur als allgemeine Aussage ohne Anbaubericht (verworfen) |
| `wuchshoehe_max_mm` (Art) | Tomate, Chili | Hochdraht-Trieblängen (2 bis 4 m), nicht die Kulturform der Anlage; Sortenmerkmal |
| `wuchshoehe_max_mm` (Sorte) | alle Sorten ausser Vilma F1 und Basket of Fire F1 | der Katalog nennt keine Höhe (Tumbling Tom, Balconi Red und Yellow, Prairie Fire, Sweet Pickle, Sibirischer Hauspaprika, Ampelo Gelb F1 und alle Blattsorten) |
| `wuchsform` (Art) | Tomate, Chili, Basilikum, Schnittlauch, Salat hat sie schon | keine geprüfte Aussage zur Art (Basilikum: buschig nur als Folge des Rückschnitts; Schnittlauch: Horst passt zu keinem der vier Werte) |
| `pythium` | Salat, Nüsslisalat, Tomate, Chili, Pak Choi, Petersilie, Schnittlauch, Randen | Quellen nennen die Arten nur als Wirte, ohne Einordnung der Anfälligkeit |
| `wasserbedarf_je_pflanze_l` | Nüsslisalat, Spinat, Chili, Pak Choi, Kräuter, Mangold, Randen | kein Bedarf einer Pflanze über die ganze Kultur belegt (Pak Choi: nur Eignungsgrenze des Verfahrens) |
| `liter_je_pflanze` | alle ausser Salat | nur Gefässgrössen einzelner Versuche, keine Empfehlung |
| `photoperiode`, `kritische_tageslaenge_h` | Salat, Nüsslisalat, Basilikum, Petersilie, Schnittlauch, Tomate, Chili, Mangold, Randen | keine geprüfte Aussage zur Reaktion auf die Tageslänge |
| `kulturdauer_typisch_d` | Tomate, Chili, Basilikum, Petersilie, Schnittlauch, Mangold, Randen | nur Versuchsenden, Monate ohne Zählbeginn oder bedingte Lebensdauern |
| `umsetzen_bis_d` | Nüsslisalat, Spinat | Direktsaat in der Anlage; unverändert |

### Offene Fragen an Tim (im Issue #290)

1. Tomate im Wachstum: EC 1.2 bis 1.4 bleibt 0.2 breit. Lassen (Mischentscheid nach R2.4 bei jedem Ansatz im Wachstum) oder als eigener Wert 1.0 bis 1.4 aus der B1-Quelle (Abweichung von Regel 1)?
2. Passung am Umsetztag: Die App bewertet mit den Sollwerten der Anzucht, weil nach Konzept 5.8 in der Phase Anzucht umgesetzt wird. So lassen oder die Regel R3.1 ändern (Bewertung im Zielgefäss mit den Sollwerten des Wachstums)?
3. Höhenregel R3.3: Mit den belegten Wuchshöhen und der Reserve von 10 cm (A) meldet die Passung «zu hoch» für Nüsslisalat in 3.1, Petersilie und Schnittlauch in 2.2 und Pak Choi in 2.1. Reserve, nutzbare Höhe, Entspitzen oder Belegung?
4. Wasserbedarf Salat 5.7 l als Artwert: für Babyleaf in 3.3 (0.875 l je Topf) meldet die Passung «zu wenig Liter je Pflanze» (Möglich). Als Hinweis lassen?
5. Nüsslisalat in «Kratky belüftet»: nur mit einem Praxisbericht der Klasse C belegt. Zur Kenntnis; Beobachtung im Testbetrieb.
