# Fachkritik W0 Runde 16 (#295): Nüsslisalat, BBCH, Wechselmerkmal, Wassertemperatur

Stand 28.11.2026. Gegenstand: die Zeilen der Runde 16 für `valerianella_locusta` (Kulturgruppe `blattsalat`, Kulturform `kopf`, Ernte der ganzen Rosette) in `data/wissensbasis/kandidaten/teile/blattsalat/profilwert.csv` und `profilwert_offen.csv` mit den `zeile_id` `pw.valerianella_locusta.anzucht.bbch`, `.anzucht.wechselmerkmal`, `.wachstum.bbch` und `.wachstum.wassertemp`; Auftrag `teile/auftrag_runde-16.md`. Vergleich gegen `data/wissensbasis/freigegeben/profilwert.csv` (Art, Kulturgruppe `blattsalat`, Standardprofil). Massgebend: Konzept v1.12 9.1, 9.3 (Entscheidungsregel, D1 bis D8, E1 bis E3; Wortlaut `scripts/w0/w0lib.py` `REGELN`), 9.4 (V7), `docs/w0/ablauf.md` Annahmen 2, 3 und 5. Kein Konflikt ist entschieden, kein Kandidat bevorzugt; in den Dateien ist nichts geändert.

## Bezugswerte

| Zeile | Wert | Quelle, Klasse | Fundstelle bzw. Inhalt |
|---|---|---|---|
| `pw.valerianella_locusta.keimung.bbch` (frei) | 0 bis 9 | bbch-monografie-2001, B1 | PDF S. 122, Skala «Leaf vegetables not forming heads», Übertragung über Fussnote 1 |
| `pw.valerianella_locusta.keimung.wechselmerkmal` (frei) | «Sind die Keimblätter vollständig entfaltet?» | bbch-monografie-2001, B1 | Code 10 |
| `pw.valerianella_locusta.anzucht.dauer` / `wachstum.dauer` (frei) | 9/11/14 / 23/29/36 | plants-valerianella-salinity-2023, C bzw. A | 22 Tage bis zum Umsetzen; 29 Tage ab Umsetzen bis zum kommerziellen Stadium |
| `pw.blattsalat.anzucht.bbch` (frei) | 10 bis 13 | bbch-monografie-2001, B1 | Ende bei 3 bis 4 Laubblättern nach cornell-gpn-leafy-greens-2016 |
| `pw.blattsalat.anzucht.wechselmerkmal` (frei) | «Hat der Sämling drei bis fünf echte Blätter und sind Wurzeln unten am Würfel sichtbar?» | utk-ufl-w844b-2019, B1 | Salat |
| `pw.blattsalat.wachstum.bbch` (frei) | 14 bis 49 | bbch-monografie-2001, B1 | Stadien 14 bis 19 und 41 bis 49 («49 Typical leaf mass reached») |
| `pw.standard.wachstum.wassertemp` (frei) | 22 bis 24 °C | okstate-hla-6722-2016, B1 | «Water temperature of 72 to 75 F is optimal», allgemein |
| `pw.lactuca_sativa.wachstum.wassertemp` (frei) | 18 bis 22 °C | frankiesgarten-salat-hydroponik, C | NFT, «bis 24 °C noch in Ordnung» |
| `pw.spinacia_oleracea.wachstum.wassertemp` (frei) | 20 bis 25 °C | cornell-cea-spinat-2005, B1 | Teich, «dependent on cultivar» |
| Konzept 5.7 / 7.5 | Ziel 18 bis 22 °C, Warnung über 24 und unter 16 °C | – | Passung R3: Wassertemperatur-Maximum des Gefässes über «Wassertemperatur max.» der Art = «Nicht empfohlen» |

Auf Ebene Art ist für die vier Zeilen nichts freigegeben; die App erbt heute Kulturgruppe bzw. Standard (Klasse D).

## Geprüfte Kandidaten

| `zeile_id` | `kandidat_id` | Datei | Rohwert | Quelle | Klasse | System | Umgebung | `konflikt_id` |
|---|---|---|---|---|---|---|---|---|
| `pw.valerianella_locusta.wachstum.bbch` | `#3` | profilwert_offen (`grund`: Blattzahl-Bereich ohne Code) | «Ernte bei 8 bis 10 Blättern» | buckethydroponics-mache-2016 | C | kratky | andere | – |
| `pw.valerianella_locusta.wachstum.wassertemp` | `#1` | profilwert_offen (`grund`: Einzelwert, beste von drei Stufen) | typ 20 °C | hortsci-valerianella-wurzeltemperatur-2011 | A | dwc (Floating, belüftet, Lösung wöchentlich erneuert) | andere (Luft konstant 20 °C) | – |

Die Quellen stehen in `teile/blattsalat/quelle.csv` auf `freigegeben` (buckethydroponics) bzw. `geprueft` (hortsci); beide Kandidaten sind wählbar.

Nicht Gegenstand (Methodenprüfung verworfen, zählen nicht): `anzucht.bbch#1`, `#2`, `anzucht.wechselmerkmal#1` (alle mit usu-lambs-lettuce-2022, Gartenquelle), `wachstum.bbch#1` (Beginn aus derselben Gartenquelle), `wachstum.bbch#2` (offen, Blattpaare aus der Einleitung von plants-valerianella-salinity-2023), `wachstum.wassertemp#2` (offen, «surpasses 25 °C» aus derselben Einleitung).

## Konfliktliste

Keine Konflikte im Sinn des Auftrags: Je `zeile_id` gibt es höchstens einen geprüften Kandidaten, und auf Ebene Art ist kein Wert derselben `zeile_id` freigegeben. Das Standardprofil (`pw.standard.wachstum.wassertemp`) und die Kulturgruppe (`pw.blattsalat.wachstum.bbch`) sind andere `zeile_id`; ihr Unterschied zu den Kandidaten steht unter Plausibilität. Keine `konflikt_id` gesetzt.

**Hinweis «nur offener Wert».** Beide geprüften Kandidaten stehen nur in `profilwert_offen.csv`; ihre Zeilen haben keinen ladbaren Kandidaten. Nach der Rollenregel des Fachkritikers und `ablauf.md` Abschnitt 2 («erscheint in der Konfliktliste») wären das zwei Konflikte «nur offener Wert» (nächste freie Nummern K-nuesslisalat-08 und -09; Vorbild K-salat-19, K-spinat-12, K-randen-03 in Runde 15). Der Auftrag dieser Runde beschränkt `konflikt_id` auf Widersprüche; deshalb sind sie hier nur aufgeführt. Übernehmen kann sie nur der Lead als eigenen Wert (Annahme 5).

| Fall | Art | Phase | Grösse | `kandidat_id` | Wert | Einheit | Basis | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| nur offener Wert | valerianella_locusta | wachstum | wassertemp | `pw.valerianella_locusta.wachstum.wassertemp#1` | typ 20 | °C | Einzelwert, beste von drei Stufen 15, 20, 25 °C (Ertrag) | hortsci-valerianella-wurzeltemperatur-2011 | A | dwc (Floating) | andere, Luft 20 °C | 2011 |
| nur offener Wert | valerianella_locusta | wachstum | bbch | `pw.valerianella_locusta.wachstum.bbch#3` | «Ernte bei 8 bis 10 Blättern» | Blätter | Erntezustand, vom Autor gelesen, ohne Quelle | buckethydroponics-mache-2016 | C | kratky | andere (Leuchtstoffröhre 16 h) | 2016 |

## Plausibilität

| Nr. | `kandidat_id` | Regel | Wert | Befund |
|---|---|---|---|---|
| P1 | `wachstum.wassertemp#1` | Form, D1 bis D8, E1 bis E3 | 20 °C | Als Einzelwert erfüllt er die Form `wert_min`/`wert_max` nicht; von den Ableitungsregeln passt nur D3 (16 bis 25, gerundet ohne Rest), denn E1 gilt nur für pH und EC, D1 setzt einen Bereich voraus, D6 eine Grenze, und D2 verlangt mehrere Quellenwerte für dieselbe Aussage, während 15 und 25 °C Versuchsstufen mit schlechterem Ergebnis sind; D-Regeln sind nicht auf Dauern beschränkt (D1 ist für `keimtemp` von Mangold, Pak Choi und Petersilie angewandt). |
| P2 | `wachstum.wassertemp#1` | Wortlaut der Quelle | 16 bis 25 °C (D3) | Die Obergrenze 25 °C ist genau die Stufe, die die Quelle laut Auftrag mit Stress verbindet, und die Untergrenze 16 °C liegt 1 °C über der Stufe mit weniger Wachstum; die Quelle hat zwischen 15 und 20 sowie 20 und 25 °C nichts gemessen, das D3-Band trägt also an beiden Rändern Werte, die sie nicht als gut ausweist (das Kurzzitat in der Datei nennt nur das Optimum 20 °C; die Aussagen zu 15 und 25 °C habe ich nur aus dem Auftrag, nicht gegen die Lesekopie geprüft). |
| P3 | `wachstum.wassertemp#1` | V7 (10 bis 28 °C) | 20 bzw. 16 bis 25 °C | Wert und D3-Band liegen innerhalb der Validatorgrenze; für Wassertemperatur gibt es keine Bandbreitenregel, 9 °C Breite wäre zulässig. |
| P4 | `wachstum.wassertemp#1` | Standardprofil 22 bis 24 °C | 20 °C | Das artspezifische Optimum liegt 2 °C unter der Untergrenze des allgemeinen Standards (okstate, nicht artbezogen); das D3-Band 16 bis 25 enthält den Standard ganz, hebt aber «Wassertemperatur max.» für die Passung (R3) von 24 auf 25 °C, also über die Warnschwelle 24 °C des Konzepts 5.7 und auf die Stressstufe der Quelle. |
| P5 | `wachstum.wassertemp#1` | Kulturgruppe | 16 bis 25 °C (D3) | Breiter als Salat 18 bis 22 (C) und Spinat 20 bis 25 (B1); die Obergrenze gleicht Spinat, die Untergrenze 16 °C fällt mit der Warnschwelle «unter 16 °C» des Konzepts 5.7 zusammen; der Einzelwert 20 °C liegt in beiden Artbändern und im Betriebsziel 18 bis 22. |
| P6 | `wachstum.wassertemp#1` | Nähe zur Anlage | 20 °C | Quelle: Babyleaf-Ertrag (Titel) im belüfteten Floating mit wöchentlich erneuerter Lösung bei konstant 20 °C Luft; die Anlage zieht den Nüsslisalat als ganze Rosette (`kopf`) in 3.1 Kratky belüftet ohne Lösungswechsel; Stadium und Führung weichen ab, das System (Wurzeln in belüfteter Lösung) ist nah. |
| P7 | `wachstum.bbch#3` | Form, Ableitungsregeln | «8 bis 10 Blätter» | Keine Regel D1 bis D8 oder E1 bis E3 macht aus einer Blattzahl einen BBCH-Code; die Zuordnung ist wie bei Basilikum `anzucht.bbch` («Zuordnung des Rechercheurs») ein Lesen der Skala, keine Rechnung; D6 auf Codes (0.8 · 19 = 15, 0.8 · 18 = 14) wäre Arithmetik auf einer Ordinalskala und trägt keine Aussage. |
| P8 | `wachstum.bbch#3` | Spanne ohne Anzucht-Ende | – | Der Kandidat liefert nur das Ende (Ernte); der Beginn des Wachstums folgt auf das Anzucht-Ende, und `anzucht.bbch` hat auf Ebene Art keinen geprüften Kandidaten (beide verworfen). Eine Zeile trägt beide Grenzen; ein Beginn 14 aus der Kulturgruppe (13 + 1) stützt sich nicht auf einen Kandidaten derselben Art (Konzept 9.3, Entscheid 0018), deshalb entsteht aus `#3` allein keine Spanne auf Ebene Art. |
| P9 | `wachstum.bbch#3` | BBCH-Zählung, Fussnote 1 | 18 bis 19 oder 14 bis 15 | Die Skala «Leaf vegetables not forming heads» (S. 122, für die Art über Fussnote 1 freigegeben) zählt im Hauptstadium 1 einzelne Laubblätter bis «19 9 or more true leaves unfolded»; Fussnote 1 hängt am Rosettenstadium 3 («39 Rosette development completed¹») und ändert die Zählung nicht. Als einzelne Blätter gelesen ergäbe «8 bis 10» die Codes 18 bis 19 (10 Blätter fallen in 19). Die allgemeine Skala (S. 10, für Basilikum freigegeben) zählt bei gegenständigen Blättern Blattpaare («2 true leaves, leaf pairs or whorls»); 8 bis 10 Blätter als 4 bis 5 Paare ergäben dort 14 bis 15. Die Quelle sagt nicht, ob sie Blätter oder Paare zählt; der Wechsel auf die allgemeine Skala widerspräche der Skala, mit der `keimung.bbch` der Art freigegeben ist. |
| P10 | `wachstum.bbch#3` | Kulturgruppe 14 bis 49 | Ende 18/19 bzw. 14/15 | Beide Lesarten liegen in 14 bis 49, beenden das Wachstum aber im Hauptstadium 1, vor Rosette (3x) und erntbarer Blattmasse (4x); für `kopf` beschreibt 49 («Typical leaf mass reached») die Ernte, die Blattzahl ein anderes Merkmal desselben Zeitpunkts (BBCH-Hauptstadien laufen teils parallel). Mit der Paar-Lesart und dem geerbten Anzucht-Ende 13 schrumpfte das Wachstum auf 14 bis 14/15, also ein bis zwei Codes für 23 bis 36 Tage. |
| P11 | `wachstum.bbch#3` | Beleg | «I have read that …» | Die Blattzahl ist eine vom Autor gelesene Angabe ohne genannte Quelle, nicht seine Zählung bei der eigenen Ernte (Tag 51); als Erntemerkmal einer Kratky-Praxisquelle formal zulässig (Annahme 2), aber schwach. |
| P12 | `wachstum.bbch#3` | Dauer (Bezug) | Tag 16 bis 51 | Laut freigegebener Systemzeile derselben Quelle Einsetzen an Tag 16, Ernte an Tag 51: 35 Tage Wachstum, innerhalb `wachstum.dauer` 23/29/36; der Erntezeitpunkt der Quelle passt zur freigegebenen Dauer. |

## Lückenliste

Ohne geprüften Kandidaten (Klasse D, Prüfauftrag; die App erbt weiter):

| Art | Phase | Grösse | heute geerbt |
|---|---|---|---|
| valerianella_locusta | anzucht | bbch | Kulturgruppe 10 bis 13 |
| valerianella_locusta | anzucht | wechselmerkmal | Kulturgruppe (Salat, UTK) |

Mit geprüftem, aber nur offenem Kandidaten (kein ladbarer Wert; ohne eigenen Wert des Lead bleibt die Zeile Klasse D):

| Art | Phase | Grösse | offener Kandidat | heute geerbt |
|---|---|---|---|---|
| valerianella_locusta | wachstum | bbch | `#3` (nur Ende, P7 bis P10) | Kulturgruppe 14 bis 49 |
| valerianella_locusta | wachstum | wassertemp | `#1` (Einzelwert, P1 bis P6) | Standard 22 bis 24 °C |

`wachstum.wechselmerkmal` entfällt (letzte anwendbare Phase, 03_import_w0.md 9).

## Bestätigungen

Keine: zu keiner der vier `zeile_id` gibt es zwei geprüfte Kandidaten mit gleichem Wert.
