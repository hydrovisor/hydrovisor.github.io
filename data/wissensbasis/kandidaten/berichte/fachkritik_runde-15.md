# Fachkritik W0 Runde 15 (#290): Systemeignung, schmale Tomatenbänder, Umsetztag, Stamm- und Sortenwerte

Stand 28.11.2026. Gegenstand: die 85 Zeilen mit `status = geprueft` und `abgerufen_am = 2026-11-28` in `data/wissensbasis/kandidaten/teile/{blattsalat,fruchtgemuese,fuchsschwanz,kohl,kraut_ausdauernd,kraut_einjaehrig}/` (`art.csv` 58, `art_offen.csv` 5, `profilwert_offen.csv` 8, `sorte_katalog.csv` 14). In `profilwert.csv` gibt es in dieser Runde keine neue Zeile. Vergleich gegen `data/wissensbasis/freigegeben/art.csv` und `freigegeben/profilwert.csv`, Auftrag `teile/auftrag_runde-15.md` (A bis E), Anlass `docs/plaene/passungsmatrix_runde1.md` Befunde 2, 3, 5 und 7. Die Quellenzeilen aller geprüften Kandidaten stehen in `quelle.csv` auf `geprueft` oder `freigegeben`; alle Kandidaten sind wählbar. Die Umgebung stammt aus der `fundstelle`, `quelle.csv` führt keine.

Rohwerte stehen in der Einheit der Quelle (Einheit am Anfang der `fundstelle`). «geprüft als» nennt die Bedeutung in der Feldeinheit nur als Rechenhilfe (Tage nach D4 = 7 · Wochen, 1 Zoll = 25.4 mm, 1 Fuss = 304.8 mm, 1 Gallone = 3.785 l); in den Dateien bleiben die Rohwerte, umrechnen und entscheiden darf nur der Lead (`ablauf.md` Annahme 10). Kein Konflikt ist entschieden, kein Kandidat bevorzugt.

## Bezugswerte

Phasendauern der App (freigegeben), «Umsetzen nach Phasen» = Keimung typ + Anzucht typ (in Klammern min-Summe bis max-Summe), freigegebenes Umsetzfenster, Richtwert Konzept 5.8 (Q3) und geplanter Umsetztag Konzept 14.1 (Tage ab Saat):

| Art | Keimung min/typ/max | Anzucht min/typ/max | Wachstum min/typ/max | Umsetzen nach Phasen | `umsetzen_ab_d` / `_bis_d` frei | Konzept 5.8 | Konzept 14.1 |
|---|---|---|---|---|---|---|---|
| solanum_lycopersicum | 6/8/10 | 17/21/26 | 16/28/35 | 29 (23 bis 36) | 10 / 16 | 21 bis 35 oder 10 bis 12 cm | 21 |
| capsicum_annuum | 7/8/10 | 14/14/28 | 30/33/45 | 22 (21 bis 38) | 10 / 20 | 21 bis 35 oder 10 bis 12 cm | 21 |
| ocimum_basilicum | 5/9/14 | 7/18/23 | 18/23/50 | 27 (12 bis 37) | 14 / – | 14 bis 21 | 20 |
| brassica_rapa_chinensis | 4/5/7 | 11/14/18 | 14/21/35 | 19 (15 bis 25) | 14 / 16 | 10 bis 14 | 14 |
| allium_schoenoprasum | 7/10/14 | 18/21/34 | 32/40/50 | 31 (25 bis 48) | 28 / 42 | – | 28 |

Weitere Bezugswerte: freigegebene Systemeignung Tomate `kratky`, Nüsslisalat `dwc`, Spinat `dwc`, Petersilie `dwc`, Basilikum, Pak Choi, Salat `beide`; Tomate `anzucht.ph` 5.6 bis 5.8 (B2), `wachstum.ph` 5.8 bis 6.2, `wachstum.ec` 1.2 bis 1.4 gesamt (A); Gegenprobe Düngeplan Tomate Wachstum 1.5 (03_import_w0.md 7); feste pH-Spanne der Stationen 5.8 bis 6.3 (Konzept 5.3, R4.14); nutzbare Höhe über Deckel 450, 200, 150, 150 mm, Mindestabstand 100 mm zur Leiste, P5 ausser Kulturform babyleaf, schnitt, dauerkultur_blatt mit `entspitzen` (frei nur Basilikum und Tomate) und Wuchsform hängend (01_fachregeln.md R3.3, Tabelle R3.2); Lösung je Topf der Anlage (Rechenhilfe): 1.1 und 1.2 je 5 l, 2.1 und 2.3 je 1.5 l, 2.2 2 l, 3.1 und 3.3 je 0.875 l, 3.2 0.5 l.

## Geprüfte Kandidaten

| Art | Feld bzw. Zeile | `kandidat_id` | Rohwert | geprüft als | Quelle | Klasse | `konflikt_id` |
|---|---|---|---|---|---|---|---|
| solanum_lycopersicum | systemeignung | `art.solanum_lycopersicum.systemeignung#2` | dwc | dwc | missouri-tomaten-hydroponik-einsteiger | B1 | K-tomate-17 |
| solanum_lycopersicum | systemeignung | `…#3` | dwc | dwc | ufifas-volusia-dwc-eimer | B1 | K-tomate-17 |
| solanum_lycopersicum | umsetzen_ab_d | `art.solanum_lycopersicum.umsetzen_ab_d#2` | 35 | 35 d | ua-tomato-workshop-modul2-2026 | B1 | K-tomate-18 |
| solanum_lycopersicum | umsetzen_ab_d | `…#3` | 5 (Wochen, 5 bis 6) | 35 d | alberta-tomaten-vermehrung | B1 | K-tomate-18 |
| solanum_lycopersicum | umsetzen_ab_d | `…#4` | 4 (Wochen) | 28 d | ua-ceac-kurs-kap6 | B1 | K-tomate-18 |
| solanum_lycopersicum | umsetzen_bis_d | `art.solanum_lycopersicum.umsetzen_bis_d#2` | 6 (Wochen, 5 bis 6) | 42 d | alberta-tomaten-vermehrung | B1 | K-tomate-19 |
| solanum_lycopersicum | wuchshoehe_max_mm | `art.solanum_lycopersicum.wuchshoehe_max_mm#1` | 2 (m) | 2000 mm | frankiesgarten-tomaten | C | K-tomate-22 |
| solanum_lycopersicum | wuchshoehe_max_mm (offen) | `…#2` (art_offen) | 3.5 (m) | 3500 mm | alberta-tomaten-vermehrung | B1 | K-tomate-22 |
| solanum_lycopersicum | wasserbedarf_je_pflanze_l | `art.solanum_lycopersicum.wasserbedarf_je_pflanze_l#1` | 137 | 137 l | frontiers-nft-cherry-bari-2016 | A | K-tomate-23 |
| solanum_lycopersicum | wasserbedarf_je_pflanze_l | `…#2` | 168 | 168 l | frontiers-nft-cherry-bari-2016 | A | K-tomate-23 |
| solanum_lycopersicum | pw anzucht.ph (offen) | `pw.solanum_lycopersicum.anzucht.ph#3` | typ 5.7 | 5.7 | vtechworks-zwergtomaten-indoor-2023 | B1 | K-tomate-20 |
| solanum_lycopersicum | pw anzucht.ph (offen) | `…#4` | typ 5.8 | 5.8 | alberta-tomaten-vermehrung | B1 | K-tomate-20 |
| solanum_lycopersicum | pw anzucht.ph (offen) | `…#5` | typ 5.5 | 5.5 | frontiers-led-saemlinge-2023 | A | K-tomate-20 |
| solanum_lycopersicum | pw anzucht.ph (offen) | `…#6` | typ 6.0 | 6.0 | ua-tomato-workshop-arbeitsheft-2026 | B1 | K-tomate-20 |
| solanum_lycopersicum | pw wachstum.ec (offen) | `pw.solanum_lycopersicum.wachstum.ec#9` | typ 1.8 mS/cm gesamt | 1.8 gesamt | vtechworks-zwergtomaten-indoor-2023 | B1 | K-tomate-21 |
| solanum_lycopersicum | pw wachstum.ec (offen) | `…#11` | typ 1.2 mS/cm unbekannt | 1.2 | ua-ceac-kurs-kap10 | B1 | K-tomate-21 |
| solanum_lycopersicum | pw keimung.dauer (offen) | `pw.solanum_lycopersicum.keimung.dauer#7` | max 10 | max 10 d | alberta-tomaten-vermehrung | B1 | – |
| capsicum_annuum | systemeignung | `art.capsicum_annuum.systemeignung#1` | dwc | dwc | bmc-paprika-sauerstoff-hydroponik-2024 | A | – |
| capsicum_annuum | systemeignung | `…#2` | dwc | dwc | ufifas-volusia-dwc-eimer | B1 | – |
| capsicum_annuum | umsetzen_ab_d | `art.capsicum_annuum.umsetzen_ab_d#3` | 35 | 35 d | ua-tomato-workshop-modul2-2026 | B1 | K-chili-19 |
| capsicum_annuum | umsetzen_ab_d | `…#4` | 6 (Wochen) | 42 d | alberta-sweet-bell-peppers | B1 | K-chili-19 |
| capsicum_annuum | umsetzen_ab_d | `…#5` | 5 (Wochen) | 35 d | bmc-paprika-sauerstoff-hydroponik-2024 | A | K-chili-19 |
| capsicum_annuum | umsetzen_ab_d | `…#6` | 4 (Wochen) | 28 d | ua-ceac-kurs-kap6 | B1 | K-chili-19 |
| capsicum_annuum | umsetzen_ab_d | `…#7` | 5 (Wochen, 5 bis 6, S. 72) | 35 d | unalm-pimientos-hidroponicos-2006 | C | K-chili-19 |
| capsicum_annuum | umsetzen_ab_d | `…#8` | 6 (Wochen, 6 bis 7, S. 70) | 42 d | unalm-pimientos-hidroponicos-2006 | C | K-chili-19 |
| capsicum_annuum | umsetzen_bis_d | `art.capsicum_annuum.umsetzen_bis_d#3` | 6 (Wochen, 5 bis 6) | 42 d | unalm-pimientos-hidroponicos-2006 | C | K-chili-20 |
| capsicum_annuum | umsetzen_bis_d | `…#4` | 7 (Wochen, 6 bis 7) | 49 d | unalm-pimientos-hidroponicos-2006 | C | K-chili-20 |
| capsicum_annuum | wuchshoehe_max_mm | `art.capsicum_annuum.wuchshoehe_max_mm#1` | 4 (m je Trieb) | 4000 mm | alberta-sweet-bell-peppers | B1 | – |
| ocimum_basilicum | umsetzen_ab_d | `art.ocimum_basilicum.umsetzen_ab_d#10` | 14 | 14 d | frontiers-2019-basilikum-jod-floating | A | K-basilikum-15 |
| ocimum_basilicum | umsetzen_ab_d | `…#11` | 21 | 21 d | biology-15-511-basilikum-aquaponik-2026 | A | K-basilikum-15 |
| ocimum_basilicum | umsetzen_ab_d | `…#12` | 3 (Wochen) | 21 d | plants-12-3842-kraeuter-vertikalfarm-2023 | A | K-basilikum-15 |
| ocimum_basilicum | umsetzen_ab_d | `…#13` | 14 | 14 d | peerj-20728-basilikum-nft-2026 | A | K-basilikum-15 |
| ocimum_basilicum | umsetzen_ab_d | `…#14` | 2 (Wochen) | 14 d | plos-one-2023-basilikum-dli-temperatur | A | K-basilikum-15 |
| ocimum_basilicum | umsetzen_bis_d | `art.ocimum_basilicum.umsetzen_bis_d#1` | 41 | 41 d | adv-hort-sci-39-basilikum-dauerlicht-2025 | A | K-basilikum-16 |
| ocimum_basilicum | umsetzen_bis_d | `…#2` | 28 | 28 d | plants-14-3271-thai-basilikum-pflanzenfabrik-2025 | A | K-basilikum-16 |
| ocimum_basilicum | wuchshoehe_max_mm | `art.ocimum_basilicum.wuchshoehe_max_mm#1` | 70 (cm, 30 bis 70) | 700 mm | fao-aquaponik-2014 | B1 | K-basilikum-17 |
| ocimum_basilicum | wuchshoehe_max_mm | `…#2` | 130 (cm, 30 bis 130) | 1300 mm | plantvillage-psu-basilikum | B1 | K-basilikum-17 |
| ocimum_basilicum | wuchshoehe_max_mm | `…#3` | 3 (ft, 4 in bis 3 ft) | 914 mm | ncsu-toolbox-basilikum | B1 | K-basilikum-17 |
| petroselinum_crispum | wuchshoehe_max_mm | `art.petroselinum_crispum.wuchshoehe_max_mm#1` | 60 (cm, 30 bis 60) | 600 mm | fao-aquaponik-2014 | B1 | K-petersilie-16 |
| petroselinum_crispum | wuchshoehe_max_mm | `…#2` | 100 (cm, 30 bis 100) | 1000 mm | plantvillage-psu-petersilie | B1 | K-petersilie-16 |
| petroselinum_crispum | wuchshoehe_max_mm | `…#3` | 3 (ft, 8 in bis 3 ft) | 914 mm | ncsu-toolbox-petersilie | B1 | K-petersilie-16 |
| petroselinum_crispum | wuchsform | `art.petroselinum_crispum.wuchsform#1` | aufrecht | aufrecht | plantvillage-psu-petersilie | B1 | – |
| petroselinum_crispum | wuchsform | `…#3` | aufrecht | aufrecht | ncsu-toolbox-petersilie | B1 | – |
| allium_schoenoprasum | wuchshoehe_max_mm | `art.allium_schoenoprasum.wuchshoehe_max_mm#1` | 46 (cm) | 460 mm | plantvillage-psu-schnittlauch | B1 | – |
| allium_schoenoprasum | wuchshoehe_max_mm | `…#2` | 18 (Zoll, 12 bis 18) | 457 mm | johnnys-schnittlauch-key-growing | C (katalog) | – |
| brassica_rapa_chinensis | umsetzen_ab_d | `art.brassica_rapa_chinensis.umsetzen_ab_d#3` | 21 | 21 d | frankiesgarten-pakchoi-2026 | C | K-pakchoi-18 |
| brassica_rapa_chinensis | umsetzen_ab_d | `…#4` | 1 (Woche) | 7 d | frontiers-bokchoy-plasma-2024 | A | K-pakchoi-18 |
| brassica_rapa_chinensis | umsetzen_ab_d | `…#5` | 35 | 35 d | caatinga-pakchoi-ec-2024 | A | K-pakchoi-18 |
| brassica_rapa_chinensis | wasserbedarf_je_pflanze_l | `art.brassica_rapa_chinensis.wasserbedarf_je_pflanze_l#1` | 2 (Gallonen, «less than») | unter 7.6 l | ctahr-vc1-2010 | B1 | – |
| brassica_rapa_chinensis | wuchshoehe_max_mm | `art.brassica_rapa_chinensis.wuchshoehe_max_mm#1` | 18 (Zoll, 12 bis 18) | 457 mm | risegardens-bok-choy-2026 | B2 | – |
| brassica_rapa_chinensis | pw keimung.dauer (offen) | `pw.brassica_rapa_chinensis.keimung.dauer#4` | text «1 week» | 7 d | frontiers-bokchoy-plasma-2024 | A | K-pakchoi-19 |
| lactuca_sativa | wasserbedarf_je_pflanze_l | `art.lactuca_sativa.wasserbedarf_je_pflanze_l#1` | 1.5 (Gallonen, 1 bis 1.5) | 5.7 l | ufl-hs1488-2025 | B1 | – |
| lactuca_sativa | babyleaf.kulturdauer_typisch_d | `ak.lactuca_sativa.babyleaf.kulturdauer_typisch_d#2` | 25 | 25 d ab Saat | frontiers-babyleaf-nitrat-floating-2021 | A | K-salat-18 |
| lactuca_sativa | babyleaf.kulturdauer_typisch_d | `…#3` | 21 | 21 d ab Saat | risegardens-salat-dauer-2026 | B2 | K-salat-18 |
| lactuca_sativa | schnitt.kulturdauer_typisch_d | `ak.lactuca_sativa.schnitt.kulturdauer_typisch_d#1` | 6 (Wochen) | 42 d ab Saat | jas-lettuce-cut-and-come-again-2017 | A | – |
| lactuca_sativa | wuchshoehe_max_mm (offen) | `art.lactuca_sativa.wuchshoehe_max_mm#1` (art_offen) | 1 ft. 0 in. | 305 mm | ncsu-toolbox-lactuca-sativa | B1 | K-salat-19 |
| valerianella_locusta | systemeignung | `art.valerianella_locusta.systemeignung#2` | kratky | kratky | buckethydroponics-mache-2016 | C | K-nuesslisalat-07 |
| valerianella_locusta | liter_je_pflanze | `art.valerianella_locusta.liter_je_pflanze#1` | 0.5 (Gallonen) | 1.9 l | buckethydroponics-mache-2016 | C | – |
| valerianella_locusta | wuchshoehe_max_mm | `art.valerianella_locusta.wuchshoehe_max_mm#1` | 3 (Zoll, 2 bis 3, Erntehöhe) | 76 mm | johnnys-mache-key-growing-information | C | – |
| valerianella_locusta | wuchsform | `art.valerianella_locusta.wuchsform#2` | rosette | rosette | johnnys-mache-key-growing-information | C | – |
| spinacia_oleracea | systemeignung | `art.spinacia_oleracea.systemeignung#3` | kratky | kratky | ahs-spinat-floating-belueftung-2011 | A | K-spinat-10 |
| spinacia_oleracea | wuchsform | `art.spinacia_oleracea.wuchsform#1` | rosette | rosette | bbch-monografie-2001 | B1 | K-spinat-11 |
| spinacia_oleracea | wuchsform | `…#2` | aufrecht | aufrecht | ncsu-toolbox-spinacia-oleracea | B1 | K-spinat-11 |
| spinacia_oleracea | wuchshoehe_max_mm (offen) | `art.spinacia_oleracea.wuchshoehe_max_mm#1` (art_offen) | 1 ft. 0 in. | 305 mm | ncsu-toolbox-spinacia-oleracea | B1 | K-spinat-12 |
| beta_vulgaris_cicla | systemeignung | `art.beta_vulgaris_cicla.systemeignung#2` | dwc | dwc | plants-mangold-durchfluss-2021 | A | – |
| beta_vulgaris_cicla | wuchshoehe_max_mm | `art.beta_vulgaris_cicla.wuchshoehe_max_mm#1` | 24 (Zoll) | 610 mm | ufl-hs1279 | B1 | – |
| beta_vulgaris_cicla | wuchshoehe_max_mm (offen) | `…#2` (art_offen) | 2 ft. 0 in. | 610 mm | ncsu-toolbox-beta-vulgaris-leaf-beet | B1 | – |
| beta_vulgaris_cicla | wuchsform | `art.beta_vulgaris_cicla.wuchsform#1` | aufrecht | aufrecht | ufl-hs1279 | B1 | – |
| beta_vulgaris_cicla | pythium | `art.beta_vulgaris_cicla.pythium#1` | gering | gering | ufl-hs1279 | B1 | – |
| beta_vulgaris_conditiva | wuchsform | `art.beta_vulgaris_conditiva.wuchsform#1` | aufrecht | aufrecht | ncsu-toolbox-beta-vulgaris-garden-beet | B1 | – |
| beta_vulgaris_conditiva | wuchshoehe_max_mm (offen) | `art.beta_vulgaris_conditiva.wuchshoehe_max_mm#1` (art_offen) | 1 ft. 6 in. | 457 mm | ncsu-toolbox-beta-vulgaris-garden-beet | B1 | K-randen-03 |

Sortenwerte (`sorte_katalog.csv`, alle Klasse C Katalog, `abgerufen_am` 2026-11-28; die Datei hat keine Spalte `konflikt_id`, der Konflikt K-tomate-24 steht deshalb nur in diesem Bericht):

| Sorte | Feld | `kandidat_id` | Rohwert | geprüft als | Quelle | Konflikt |
|---|---|---|---|---|---|---|
| Tumbling Tom | wuchsform | `sorte-tomate-tumbling-tom.wuchsform#1` | haengend | haengend | katalog-saemereien-tomate-tumbling-tom | – |
| Ampelo Gelb F1 | wuchsform | `sorte-tomate-ampelo-gelb-f1.wuchsform#1` | haengend | haengend | katalog-saemereien-tomate-ampelo-gelb-f1 | K-tomate-24 |
| Ampelo Gelb F1 | wuchsform | `sorte-tomate-ampelo-gelb-f1.wuchsform#2` | buschig | buschig | katalog-saemereien-tomate-ampelo-gelb-f1 | K-tomate-24 |
| Vilma F1 | wuchshoehe_max_mm | `sorte-tomate-vilma-f1.wuchshoehe_max_mm#2` | 30 (cm, ca.) | 300 mm | katalog-saemereien-tomate-vilma-f1 | – |
| Vilma F1 | wuchsform | `sorte-tomate-vilma-f1.wuchsform#1` | buschig | buschig | katalog-saemereien-tomate-vilma-f1 | – |
| Balconi Red | wuchsform | `sorte-tomate-balconi-red.wuchsform#1` | buschig | buschig | katalog-saemereien-tomate-balconi-red | – |
| Balconi Yellow | wuchsform | `sorte-tomate-balconi-yellow.wuchsform#1` | buschig | buschig | katalog-saemereien-tomate-balconi-yellow | – |
| Basket of Fire F1 | wuchshoehe_max_mm | `sorte-chili-basket-of-fire-f1.wuchshoehe_max_mm#1` | 30 (cm, ca.) | 300 mm | katalog-saemereien-chili-basket-of-fire-f1 | – |
| Basket of Fire F1 | wuchsform | `sorte-chili-basket-of-fire-f1.wuchsform#1` | buschig | buschig | katalog-saemereien-chili-basket-of-fire-f1 | – |
| Prairie Fire | wuchsform | `sorte-chili-prairie-fire.wuchsform#1` | buschig | buschig | katalog-saemereien-chili-prairie-fire | – |
| Pourpre | wuchsform | `sorte-basilikum-pourpre.wuchsform#1` | buschig | buschig | katalog-saemereien-basilikum-pourpre | – |
| Misome | wuchsform | `sorte-pak-choi-misome.wuchsform#1` | rosette | rosette | katalog-saemereien-pak-choi-misome | – |
| Twiggy | wuchsform | `sorte-schnittlauch-twiggy.wuchsform#1` | aufrecht | aufrecht | katalog-samen-maier-schnittlauch-twiggy | – |
| Dunkelgrüner vollherziger 2 | wuchsform | `sorte-nuesslisalat-dunkelgruener-vollherziger-2.wuchsform#1` | rosette | rosette | katalog-saemereien-nuesslisalat-dunkelgruener-vollherziger-2 | – |

Nicht Gegenstand (in Methoden- oder Quellenprüfung verworfen, zählen nicht): Tomate `liter_je_pflanze#1`, Chili `liter_je_pflanze#1`, Tomate `wachstum.ec#7`, `#8`, `#10`, Basilikum `wuchsform#2`, Petersilie `systemeignung#3`, `wuchsform#2`, Schnittlauch `systemeignung#1`, `kulturdauer_typisch_d#1`, Salat `wasserbedarf_je_pflanze_l#2`, Nüsslisalat `wasserbedarf_je_pflanze_l#1`, Spinat `systemeignung#4`, `#5`, Randen `systemeignung#2`, Sorten Ampelo Gelb und Vilma `wuchshoehe_max_mm#1`, Sweet Pickle und Sibirischer Hauspaprika `wuchshoehe_max_mm#1`.

## 1 Systemeignung je Art (Befund 2)

Konzept 8.1 Regel 8: `dwc` deckt DWC und Konstantpegel, `kratky` deckt Kratky belüftet und Kratky, `beide` alle vier. `beide` bildet der Lead aus zwei geprüften Kandidaten (Auftrag A); nach dem Muster K-pakchoi-11 und K-salat-14 ist ein neuer Kandidat mit anderem System als der freigegebene Wert als Konflikt geführt, obwohl die beiden Systeme einander nicht ausschliessen.

| Art | Startbelegung (Konzept 5.5) | freigegeben | neu geprüft (Klasse) | belegt nach Runde 15 | passt zur Startbelegung | ohne Beleg |
|---|---|---|---|---|---|---|
| Tomate | 1.1 DWC | `kratky` (uh-kratky-tomaten-2005, B1) | `dwc` #2 (B1), #3 (B1) | dwc B1 (zwei Quellen), kratky B1 | nur mit `beide` oder `dwc` (K-tomate-17); heute «nicht für DWC» | – |
| Chili | 1.2 DWC | – | `dwc` #1 (A), #2 (B1) | dwc A | ja, sobald freigegeben | kratky |
| Nüsslisalat | 3.1 Kratky belüftet | `dwc` (plants-valerianella-salinity-2023, A) | `kratky` #2 (C) | dwc A, kratky C | nur mit `beide` oder `kratky` (K-nuesslisalat-07) | – |
| Spinat | 3.2 Kratky belüftet | `dwc` (medagrsci-spinat-floating-2022, A) | `kratky` #3 (A) | dwc A, kratky A | nur mit `beide` oder `kratky` (K-spinat-10) | – |
| Schnittlauch | 2.2 DWC | – | – (#1 verworfen) | nichts | bleibt «nicht geprüft» (P1 wertet nicht ab) | dwc, kratky |
| Petersilie | 2.2 DWC | `dwc` (vt-spes-466-2023, B1) | – (#3 kratky verworfen) | dwc B1 | ja | kratky (nachrangig) |
| Basilikum | 2.1 DWC | `beide` (A) | – | beide | ja | – |
| Pak Choi | 2.1 DWC | `beide` (B1) | – | beide | ja | – |
| Salat | 2.3 DWC, 3.3 Kratky belüftet | `beide` (B1) | – | beide | ja | – |
| Mangold | zweite Runde | – | `dwc` #2 (A) | dwc A | – | kratky |
| Randen | zweite Runde | – | – (#2 verworfen) | nichts | – | dwc, kratky |

Nähe der Quellen zur Anlage:

- **Tomate.** missouri (B1): Floating Raft oder DWC mit Luftpumpe, ausdrücklich «Can be used for miniature tomato varieties» und nicht für grosse Sorten; das passt zu den kompakten Sorten in 1.1. ufifas-volusia (B1): Vortragsfolien einer County Extension mit Bauanleitung für einen 5-Gallonen-Eimer mit Luftstein und Tomatenkäfig. Beides sind Anleitungen ohne Anbauversuch, aber mit dauernder Belüftung wie 1.1 (P1, P2).
- **Chili.** bmc-paprika (A): Anzucht in Perlit, Umsetzen bei vier echten Blättern in Eimer mit 4 l belüfteter Nährlösung und 2-W-Luftpumpe, Glasgewächshaus; System wie 1.2 (DWC, dauernd Luft), Umgebung Gewächshaus statt LED (P3).
- **Spinat** (Lesekopie `ahs-spinat-floating-belueftung-2011`, Methodenteil S. 22): Sorte Seven R, Direktsaat (drei Samen je Zelle) in schwimmende Polystyrolplatten mit 160 Zellen auf 42, 21 oder 10 l Lösung je Becken (252, 126, 60 l/m²), Glashaus Sesto Fiorentino, Sommer und Herbst 2008; Varianten «continuously aerated» (Aquarienbelüfter, rund 2 l Luft je Stunde und Liter) und «non aerated»; Umwälzung nennt der Methodenteil nicht; die verbrauchte Lösung wurde einmal mit Leitungswasser ersetzt (nach 10 bzw. 14 Tagen); Ernte bei rund 12 cm als Schnittsalat-Ware nach 22 Tagen (Sommer) bzw. 30 Tagen (Herbst); ohne Belüftung sank der Sauerstoff bis zur Ernte auf 1.92 bzw. 2.83 mg/l ohne Ertragsverlust. Gleich wie «Kratky belüftet» in 3.2: Direktsaat, ein Ansatz mit einmaligem Nachfüllen, kein Umwälzen, Babyleaf-Stadium in 3 bis 4 Wochen (Konzept 5.5). Anders: die Platten schwimmen, die Wurzeln bleiben im gleichen Abstand zur Lösung, es entsteht keine wachsende Luftzone wie unter einem festen Deckel; die Anlage belüftet 10 Minuten je Stunde und liegt damit zwischen den beiden Versuchsvarianten (die belegte Variante ist ganz ohne Luft); Glashaus mit Lufttemperatur im Mittel 27.5 °C (Sommer) statt Indoor mit LED. Rechenhilfe (A): 3.2 hat 3 l auf rund 0.06 m² (rund 50 l/m², unter dem kleinsten Versuchsvolumen 60 l/m²), der Verbrauch der Quelle lag bei 74 bis 80 l/m² je Zyklus; in 3.2 ist also mindestens ein Nachfüllen nach der Kratky-Regel zu erwarten (P4).
- **Nüsslisalat** (buckethydroponics-mache-2016, Praxisblog Klasse C): nicht zirkulierend ohne Luft- und Wasserpumpe nach Kratky, feste Netztöpfe über der Lösung (Luftzone wie in 3.1), Kunstlicht 16 h (Leuchtstoffröhre). Anders als 3.1: Saat in Steinwollwürfel und Einsetzen ins Glas erst an Tag 16 (keine Direktsaat), eine Pflanze je 0.5-Gallonen-Glas (rund 1.9 l statt 0.875 l je Topf), bis Tag 38 mehrere Pflanzen im Würfel, und laut der Methodenprüfung von `wasserbedarf_je_pflanze_l#1` ein Lösungswechsel an Tag 30 (die `fundstelle` der Systemzeile sagt «Nachfüllen nicht erwähnt», P5); ohne Belüftung. Nähe zur Anlage: Wurzelgeometrie und Licht nah, Ansatzführung und Klasse schwach.
- **Mangold** (plants-mangold-durchfluss-2021, A): Floating-Platten in 40-l-Behältern mit dauernd umgewälzter Lösung (Pumpe 2 bis 8 l/min), LED 12 h, Ernte nach 21 Tagen; `dwc` nach Auftrag A (Umwälzung) (P6).

## 2 Tomate, schmale Bänder (Befund 3)

### 2.1 `pw.solanum_lycopersicum.anzucht.ph` (frei 5.6 bis 5.8)

| `kandidat_id` | Datei | Wert | Breite (nach E1) | Quelle | Klasse | System | Umgebung | Stadium laut Fundstelle | Status |
|---|---|---|---|---|---|---|---|---|---|
| `#1` | profilwert | 5.6 bis 5.8 | 0.2 | greenhousecanada-rootzone14-2013 | B2 | Steinwolle | Gewächshaus | Sättigung der Steinwollblöcke beim Umsetzen der Jungpflanzen aus den Stopfen in die Blöcke | freigegeben (K-tomate-13) |
| `#2` | profilwert | 5.8 bis 6.2 | 0.4 | frankiesgarten-tomaten | C | DWC-Station | Indoor LED | «Anzuchtphase in der Station» | verworfen, nicht gewählt (K-tomate-13) |
| `#3` | offen | 5.7 | 5.5 bis 5.9 (0.4) | vtechworks-zwergtomaten-indoor-2023 | B1 | Steinwollwürfel 25 × 25 × 40 mm, danach NFT | Indoor LED 16 h | Keimung und Anzucht bis nach dem 4. echten Blatt, Zwergtomaten | geprüft (K-tomate-20) |
| `#4` | offen | 5.8 | 5.6 bis 6.0 (0.4) | alberta-tomaten-vermehrung | B1 | Steinwollstopfen | Gewächshaus | Tränken der Stopfen bei der Saat, laut Fundstelle dieselbe Lösung bis zum ersten Umsetzen | geprüft (K-tomate-20) |
| `#5` | offen | 5.5 | 5.3 bis 5.7 (0.4) | frontiers-led-saemlinge-2023 | A | Schwämme 2 × 2 × 2 cm | Pflanzenfabrik LED 12/12 h | 15 Tage Anzucht bis zum Umsetzen | geprüft (K-tomate-20) |
| `#6` | offen | 6.0 | 5.8 bis 6.2 (0.4) | ua-tomato-workshop-arbeitsheft-2026 | B1 | Gewächshaus-Hydroponik | Gewächshaus | Rezept «1/2x Propagation (Week 0 - 4)» | geprüft (K-tomate-20) |

**Was die freigegebene Fundstelle belegt.** Das Zitat lautet «initially saturating the blocks with a higher EC in the range 2.5 to 3.0 mS / cm2 and a pH of 5.6 to 5.8»; die `fundstelle` ordnet es der «Sättigung der Steinwollblöcke beim Umsetzen der Tomaten-Jungpflanzen aus den Aussaatstopfen in die Blöcke» zu. Belegt ist damit der pH der Lösung, mit der die Blöcke einmal zu Beginn («initially») getränkt werden, zusammen mit einer erhöhten EC zur Steuerung; ein Sollbereich der Nährlösung über die ganze Anzucht steht dort nicht. Derselbe Satz wurde als `anzucht.ec#1` in der Methodenprüfung verworfen («einmalige Sättigung der Blöcke mit erhöhter EC zur generativen Steuerung … keinen Sollbereich der Nährlösung in der Anzucht»); für den pH ist er freigegeben. Die beiden Urteile über denselben Satz widersprechen einander (P22).

**Stützt ein geprüfter Kandidat eine breitere Spanne?** Ja, nach Regel 1 stehen vier Kandidaten über der freigegebenen Klasse B2: #5 (A) und #3, #4, #6 (B1). Alle vier sind Einzelwerte; ein Band entsteht nur über E1 (±0.2), jedes wäre 0.4 breit und damit breiter als 0.3. Nach Regel 1 käme zuerst #5 (A, 5.3 bis 5.7); unter den B1 wäre nach Regel 2 #3 (Indoor mit LED vor Gewächshaus, Würfel wie die Anlage) der erste. Regel 3 (Schnittmenge, «pH immer der Bereich näher bei 6.0») gilt nur für gleichwertige Quellen. D2 (kleinster bis grösster Quellenwert, hier 5.5 bis 6.0) gilt nur für Dauern und trägt keinen pH-Bereich. Die Wahl ist ein Konflikt mit dem freigegebenen Wert (Konzept 9.3, letzter Absatz; K-tomate-20, Gegenkandidat #1 trägt weiterhin K-tomate-13). Bezug zur Station (Konzept 5.3: fester pH 5.8 bis 6.3 während der Anzucht): die E1-Bänder überlappen sie zu 0.4 (#6), 0.2 (#4), 0.1 (#3) und gar nicht (#5); das freigegebene Band berührt sie nur bei 5.8.

### 2.2 `pw.solanum_lycopersicum.wachstum.ec` (frei 1.2 bis 1.4 gesamt)

| `kandidat_id` | Datei | Wert (mS/cm) | Basis | Breite (nach E1/E2) | Gegenprobe (Mitte gegen 1.5) | Quelle | Klasse | System, Umgebung | Stadium | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | profilwert | 1.2 bis 1.4 | gesamt | 0.2 | 1.3, Abstand 0.2 | johr-singletruss-ec-2023 | A | geschlossenes System mit Medium in Rinnen, Gewächshaus | ganze Kultur ab Pflanzung, Eintrieb (single-truss) | freigegeben (K-tomate-07) |
| `#2` | offen | 2.0 | unbekannt | 1.8 bis 2.2 (0.4) | 2.0, Abstand 0.5 | osu-hyg1437-2018 | B1 | Substrat, Gewächshaus | Stage 1: Auflaufen bis zweite Traube in Blüte | verworfen, nicht gewählt (K-tomate-07) |
| `#3` | offen | 2.0 bis 4.0 | unbekannt | E2 2.0 bis 2.6 (0.6) | 2.3, Abstand 0.8 | okstate-hla6722-2016 | B1 | ohne Phase | ohne Phase | verworfen, nicht gewählt (K-tomate-07) |
| `#4` | profilwert | 1.4 bis 2.0 | unbekannt | 0.6 | 1.7, Abstand 0.2 | frankiesgarten-tomaten | C | NFT-Turm, Gewächshaus | «Wachstum bis zur Blüte» | verworfen, nicht gewählt (K-tomate-07) |
| `#5` | offen | 1.9 | unbekannt | 1.7 bis 2.1 (0.4) | 1.9, Abstand 0.4 | frankiesgarten-faq | C | ohne System | Stufe Wachstum | verworfen, nicht gewählt (K-tomate-07) |
| `#9` | offen | 1.8 | gesamt | 1.6 bis 2.0 (0.4) | 1.8, Abstand 0.3 | vtechworks-zwergtomaten-indoor-2023 | B1 | vertikales NFT, Indoor LED 18 h | erste Woche nach dem Umsetzen | geprüft (K-tomate-21) |
| `#11` | offen | 1.2 | unbekannt | 1.0 bis 1.4 (0.4) | 1.2, Abstand 0.3 (als Zuwachs 1.7, Abstand 0.2) | ua-ceac-kurs-kap10 | B1 | Gewächshaus-Hydroponik | erste 6 Wochen der Kultur, danach ~1.8 | geprüft (K-tomate-21) |

Nicht gezählt: `#6` (uh-kratky, Quellenprüfung «abweichend»), `#7`, `#8`, `#10` (Runde 15, verworfen).

**Stützt ein geprüfter Kandidat eine breitere Spanne?** Nach der Entscheidungsregel nicht: #1 ist der einzige Kandidat der Klasse A, Regel 1 stellt ihn vor alle B1 und C; Regel 3 (Schnittmenge) setzt mehrere gleichwertige Quellen voraus und greift nicht; E1 gilt nur für Einzelwerte, #1 ist ein Bereich; E2 kürzt nur. Eine breitere Spanne trägt nur ein B1-Kandidat über E1 (#9 1.6 bis 2.0, #11 1.0 bis 1.4, #2 1.8 bis 2.2, letzterer über der Gegenprobe) und damit nur mit ausdrücklicher Abweichung von Regel 1. Vergleich zur freigegebenen Quelle: #1 ist ein Gewächshausversuch mit Eintrieb-Kultur (eine Traube) und einer Empfehlung für die ganze Kultur, nicht für das vegetative Stadium; #9 liegt im System und in der Umgebung am nächsten an 1.1 (Indoor mit LED, Zwergtomaten, belüfteter Tank, Basis gesamt), gilt aber nur für die erste Woche nach dem Umsetzen; #11 umfasst die ersten sechs Wochen und reicht damit über Wachstum typ 28 d in die Blüte, Basis unbekannt. Das E1-Band von #11 enthält das freigegebene Band ganz.

## 3 Umsetztag gegen Phasendauern (Befund 5)

### Tomate

| Zeile | Wert | Quelle, Klasse | Rechenweg bzw. Inhalt laut `fundstelle` und `notiz_tim` |
|---|---|---|---|
| frei `umsetzen_ab_d#1` / `umsetzen_bis_d#1` | 10 / 16 | forkfarms-minitomaten-2026, B2 | «Days to Transplant: 10-16 Days», Tage ab Saat bis zum Umsetzen in die Flex Farm (Indoor LED, NFT-Turm); Bereich der Quelle |
| frei `keimung.dauer#6` | 6/8/10 | frankiesgarten-tomaten, C | D1 aus «6 bis 10 Tage» (Schaumstoffwürfel); `notiz_tim`: vor dem Wochenraster UA «Woche 2» (14) gewählt, Abweichung von Regel 1 |
| frei `anzucht.dauer#4` | 17/21/26 | ua-tomato-workshop-modul2-2026, B1 | 35 (Transplant, Wk 5) minus 14 (Emergence, Wk 2) derselben Folie = 21 (D5), D3 für min und max |
| `umsetzen_ab_d#2` (neu) | 35 | ua-tomato-workshop-modul2-2026, B1 | dieselbe Folie wie die Anzucht; Umsetzen in den Boost-Block Dy 28, endgültig Dy 35; Auflaufen Dy 14 |
| `umsetzen_ab_d#3` / `umsetzen_bis_d#2` (neu) | 5 / 6 Wochen (35 / 42 d) | alberta-tomaten-vermehrung, B1 | Bereich der Quelle; Stadium 7 bis 8 echte Blätter; Auflaufen «within 10 days» (`keimung.dauer#7`); Steinwollstopfen, dann Blöcke |
| `umsetzen_ab_d#4` (neu) | 4 Wochen (28 d) | ua-ceac-kurs-kap6, B1 | Tucson Juli/August, «from seed to final transplant»; Auflaufen nicht genannt |

(a) Kein Zählfehler: die Anzucht ist nach D5 mit der Keimdauer derselben Quelle gerechnet (35 − 14); das Umsetzfenster zählt ab Saat; D8 Satz 1 (Bereich der gewählten Quelle) trägt 10 / 16 formal, denn die Mindestbedingung «mindestens Keimung typ plus Anzucht typ» gilt nur für Satz 2. (b) Ja: die Keimung typ 8 stammt aus frankiesgarten, die abgezogenen 14 Tage aus UA, deshalb ergibt die Phasensumme 29 statt der 35 der Anzuchtquelle; das Fenster 10 bis 16 stammt aus einem System, das kleine Stopfen früh in einen NFT-Turm setzt, die Anzucht aus Gewächshausquellen mit grosser Jungpflanze (Boost-Block, 7 bis 8 Blätter). Das ganze freigegebene Fenster liegt vor dem kleinsten Phasenende 23. (c) D8 mit den geprüften Kandidaten: Satz 1 mit Alberta ergäbe 35 / 42, mit ForkFarms bliebe 10 / 16; nach Satz 2 wäre «Umsetzen bis» der grösste Wert der Klasse A oder B1 über 29, also 42 (Alberta `umsetzen_bis_d#2`; 35 aus UA und Alberta erfüllt die Bedingung ebenfalls, 28 aus UA-Kap. 6 nicht); «Umsetzen ab» wäre der Wert der anlagenächsten Quelle (ForkFarms als einzige Indoor-Quelle mit LED, die übrigen Gewächshaus mit Steinwolle). Konzept 5.8 nennt 21 bis 35 oder 10 bis 12 cm, Konzept 14.1 plant Tag 21; 42 liegt eine Woche über dem Richtwert, und eine Jungpflanze mit 7 bis 8 echten Blättern passt kaum unter die 15 cm nutzbare Höhe der Station auf Ebene 4 (P8).

### Chili

| Zeile | Wert | Quelle, Klasse | Rechenweg bzw. Inhalt |
|---|---|---|---|
| frei `umsetzen_ab_d#1` / `umsetzen_bis_d#1` | 10 / 20 | forkfarms-minipaprika-2026, B2 | «Days to Transplant: 10-20 Days» (K-chili-17/18) |
| verworfen, nicht gewählt `#2` / `bis#2` | 21 / 35 | frankiesgarten-paprika, C | «nach etwa 21 bis 35 Tagen» |
| frei `keimung.dauer#7` | 7/8/10 | alberta-sweet-bell-peppers, B1 | D1 aus «in about 7 to 10 days» (Steinwollstopfen) |
| frei `anzucht.dauer#7` | 14/14/28 | frankiesgarten-paprika, C | Tage ab Saat bis Umzug minus Beginn der Anzuchtphase Tag 7 derselben Quelle: 21 − 7 = 14 (typ und min), 35 − 7 = 28 (max) |
| `umsetzen_ab_d#3` (neu) | 35 | ua-tomato-workshop-modul2-2026, B1 | Spalte Pepper, Auflaufen Dy 14 |
| `umsetzen_ab_d#4` (neu) | 6 Wochen (42 d) | alberta-sweet-bell-peppers, B1 | rund 25 cm hoch, 4 Blätter am Haupttrieb; erstes Umsetzen in Blöcke nach rund 2 Wochen; Auflaufen 7 bis 10 Tage |
| `umsetzen_ab_d#5` (neu) | 5 Wochen (35 d) | bmc-paprika-sauerstoff-hydroponik-2024, A | vier echte Blätter, Perlit, dann DWC-Eimer belüftet; Auflaufen nicht genannt |
| `umsetzen_ab_d#6` (neu) | 4 Wochen (28 d) | ua-ceac-kurs-kap6, B1 | Tucson Juli/August |
| `umsetzen_ab_d#7` / `bis#3` (neu) | 5 / 6 Wochen (35 / 42 d) | unalm-pimientos-hidroponicos-2006, C | S. 72; dieselbe Quelle S. 70: 6 bis 7 Wochen |
| `umsetzen_ab_d#8` / `bis#4` (neu) | 6 / 7 Wochen (42 / 49 d) | unalm-pimientos-hidroponicos-2006, C | S. 70; Keimung «En una semana» (verworfene `keimung.dauer#3`) |

(a) Kein Zählfehler im Wert: die Anzucht zieht den Beginn der Anzuchtphase derselben Quelle ab (Tag 7, zugleich die untere Grenze der Keimdauer 7 bis 14 dieser Quelle); Umsetzfenster ab Saat; D8 Satz 1 trägt 10 / 20. (b) Ja: Keimung typ 8 (Alberta) plus Anzucht typ 14 (frankiesgarten) ergibt 22 statt 21 der Anzuchtquelle; das Fenster 10 bis 20 stammt aus dem frühen Umsetzen in den Flex-Farm-Turm, alle neuen Quellen setzen nach 4 bis 7 Wochen um. Das freigegebene Fenster endet vor dem typischen Phasenende 22. (c) D8 Satz 2: «Umsetzen bis» = grösster Wert der Klasse A oder B1 über 22 = 42 (Alberta `#4`; BMC 35, UA 35 und UA-Kap. 6 28 erfüllen die Bedingung ebenfalls; UNALM 49 ist Klasse C). «Umsetzen ab» der anlagenächsten Quelle: BMC 35 im System (DWC, Klasse A) oder ForkFarms 10 in der Umgebung (Indoor LED). Satz 1 mit UNALM ergäbe 35 / 42 oder 42 / 49 (zwei Bereiche derselben Quelle, P12). Konzept 5.8: 21 bis 35, Konzept 14.1: Tag 21. Alberta beschreibt 25 cm hohe Pflanzen, über der nutzbaren Höhe der Station (15 cm, P10).

### Basilikum

| Zeile | Wert | Quelle, Klasse | Rechenweg bzw. Inhalt |
|---|---|---|---|
| frei `umsetzen_ab_d#9` | 14 | plos-one-basilikum-saemlingsumgebung-2022, A | «Two weeks after sowing», D4; Steinwollwürfel 2.5 cm unter LED, dann Deep-Flow; `notiz_tim`: D8, am nächsten an der Anlage (K-basilikum-14; nicht gewählt #1 15, #2 18, #3 bis #6 14, #8 21) |
| frei `umsetzen_bis_d` | – | – | Klasse D (kein A- oder B1-Wert über 27 in Runde 13) |
| frei `keimung.dauer#3` | 5/9/14 | frankiesgarten-basilikum, C | D1 aus «5 bis 14 Tage» |
| frei `anzucht.dauer#9` | 7/18/23 | biology-11-991-basilikum-pflanzenfabrik-2022, A | typ 20 Tage ab Saat minus 48 h Keimung derselben Quelle = 18 (D5); min 7 aus Rise Gardens (B2); max 1.25 · 18 (D6) |
| `umsetzen_ab_d#10` (neu) | 14 | frontiers-2019-basilikum-jod-floating, A | Table 1: Experimente 2 bis 4 14, Experiment 1 18; Steinwollplugs, 5 Tage Keimkammer, vier echte Blätter, Floating (Belüftung nicht genannt) |
| `umsetzen_ab_d#11` (neu) | 21 | biology-15-511-basilikum-aquaponik-2026, A | Steinwolle, dann NFT (Aquaponik), Gewächshaus; Stadium nicht genannt |
| `umsetzen_ab_d#12` (neu) | 3 Wochen (21 d) | plants-12-3842-kraeuter-vertikalfarm-2023, A | Steinwollwürfel 2.5 cm, 48 h dunkel, LED-Vertikalfarm, dann Semi-DFT |
| `umsetzen_ab_d#13` (neu) | 14 | peerj-20728-basilikum-nft-2026, A | Mineralwollwürfel, dann NFT, Gewächshaus |
| `umsetzen_ab_d#14` (neu) | 2 Wochen (14 d) | plos-one-2023-basilikum-dli-temperatur, A | Phenolschaum 2.5 cm, Gewächshaus, Ebbe-Flut; Purpurbasilikum derselben Quelle 3 Wochen |
| `umsetzen_bis_d#1` (neu) | 41 | adv-hort-sci-39-basilikum-dauerlicht-2025, A | Steinwollplugs, Klimakammer mit LED, dann Floating Raft belüftet; zwei Blattpaare |
| `umsetzen_bis_d#2` (neu) | 28 | plants-14-3271-thai-basilikum-pflanzenfabrik-2025, A | Thai-Basilikum, Steinwollwürfel, Klimakammer, dann DFT in der Pflanzenfabrik |

(a) Kein Zählfehler: Anzucht nach D5 mit der Keimdauer derselben Quelle (20 − 2), Umsetzen ab Saat, `umsetzen_ab_d` nach D8 Satz 2 aus der anlagenächsten Quelle. (b) Ja: Keimung typ 9 stammt aus frankiesgarten (Würfel ohne Heizung), die Anzucht aus einer Pflanzenfabrik mit 2 Tagen Keimung; die Phasensumme 27 liegt 7 Tage über dem Umsetztag der Anzuchtquelle (20) und 13 Tage über dem freigegebenen 14 (andere Quelle mit kleinerer Jungpflanze). (c) D8 Satz 2 mit den neuen Kandidaten: «Umsetzen bis» = grösster Wert der Klasse A oder B1 über 27 = 41 (`umsetzen_bis_d#1`; 28 aus `#2` erfüllt die Bedingung ebenfalls; 21 aus `#11` und `#12` nicht); «Umsetzen ab» bleibt eine Frage der Anlagennähe (14 aus `#9`, bestätigt von `#10`, `#13`, `#14`; 21 aus `#12` mit Indoor-LED in beiden Phasen). Konzept 5.8: 14 bis 21, Konzept 14.1: Tag 20; 41 liegt fast drei Wochen über dem Richtwert, «Umsetzen überfällig» erschiene ab Tag 48 (P16).

### Pak Choi

| Zeile | Wert | Quelle, Klasse | Rechenweg bzw. Inhalt |
|---|---|---|---|
| frei `umsetzen_ab_d#1` / `umsetzen_bis_d#1` | 14 / 16 | sfa-ph-blattgemuese-2026, B1 | «transplanted between 14-16 days after sowing» (Xiao Bai Cai, Oasis-Würfel, NFT); Bereich der Quelle (K-pakchoi-01/02) |
| verworfen, nicht gewählt `#2` / `bis#2` | 7 / 10 | risegardens-bok-choy-2026, B2 | «around day 7–10» |
| frei `keimung.dauer#3` | 4/5/7 | frankiesgarten-pakchoi-2026, C | D1 aus «meist 4 bis 7 Tage» |
| frei `anzucht.dauer#5` | 11/14/18 | frankiesgarten-pakchoi-2026, C | Tage ab Saat 21 minus 7 (Keimphase «Tag 0 bis 7» derselben Quelle), D3; `notiz_tim`: «passt zum Umsetzfenster 14 bis 16 Tage ab Saat (sfa)» |
| `umsetzen_ab_d#3` (neu) | 21 | frankiesgarten-pakchoi-2026, C | Umzug in den Tower «etwa ab Tag 21» bei mehreren echten Blättern und Wurzeln ausserhalb des Würfels; dieselbe Quelle wie Keimung und Anzucht |
| `umsetzen_ab_d#4` (neu) | 1 Woche (7 d) | frontiers-bokchoy-plasma-2024, A | Schwammwürfel 1 Woche dunkel bei 25 °C, danach direkt in belüftete Hoagland-Lösung; keine Anzuchtphase |
| `umsetzen_ab_d#5` (neu) | 35 | caatinga-pakchoi-ec-2024, A | Kokosfaser-Zellen mit Kapillar-Fertigation im Floating, Umsetzen bei 4 bis 5 echten Blättern in NFT; Keimdauer nicht genannt |
| `keimung.dauer#4` (neu, offen) | «1 week» | frontiers-bokchoy-plasma-2024, A | Inkubation des Protokolls, siehe K-pakchoi-19 |

(a) Der Wert der Anzucht ist richtig gezählt (Tage ab Saat minus Keimphase derselben Quelle), aber die Begründung in `notiz_tim` von `pw.brassica_rapa_chinensis.anzucht.dauer#5` vergleicht die Anzuchtdauer 14 (ab Phasenbeginn) mit dem Umsetzfenster 14 bis 16 (ab Saat): ein Bezugsfehler in der Plausibilisierung, nicht im Wert; tatsächlich ergibt Keimung typ plus Anzucht typ 19, drei Tage nach «Umsetzen bis» 16. (b) Ja: das Fenster stammt aus einer NFT-Quelle mit frühem Umsetzen (SFA), Keimung und Anzucht aus frankiesgarten, die selbst am Tag 21 umsetzt; dazu zieht die Anzucht 7 Tage Keimphase ab, während die freigegebene Keimung typ 5 ist (Summe 19 statt 21). (c) D8 Satz 2: «Umsetzen bis» = grösster Wert der Klasse A oder B1 über 19 = 35 (`#5`); «Umsetzen ab» der anlagenächsten Quelle: im System plasma (Schwamm, dann belüftete Lösung, A) mit 7, in der Führung (Würfel, Station, dann Zielsystem) frankiesgarten mit 21 (C) oder SFA mit 14 (B1). Satz 1 mit SFA bleibt 14 / 16. Konzept 5.8: 10 bis 14, Konzept 14.1: Tag 14; 35 liegt drei Wochen darüber.

### Schnittlauch

| Zeile | Wert | Quelle, Klasse | Rechenweg bzw. Inhalt |
|---|---|---|---|
| frei `umsetzen_ab_d#4` / `umsetzen_bis_d#2` | 28 / 42 | simplyhydro-schnittlauch, C | «After four to six weeks», D4; Bezug ab Saat aus dem Satz nach der Keimung «within eight to ten days»; D8 Satz 1 |
| frei `keimung.dauer#14` | 7/10/14 | johnnys-schnittlauch-key-growing, C (katalog) | D1 aus «7-14 days» |
| frei `anzucht.dauer#11` | 18/21/34 | plantvillage-psu-schnittlauch, C | typ 28 − 7 (Auflaufen und Alter beim Umsetzen im selben Satz, D5); min 28 − 10 und max 42 − 8 aus simplyhydro (D2) |
| neue Umsetztag-Kandidaten | – | – | keine in Runde 15 (frühere: `#1`, `#3` verworfen, `#2`, `bis#1` gleichwertig nicht gewählt) |

(a) Kein Zählfehler: D5 mit der Keimdauer derselben Quelle, Umsetzen ab Saat, D8 Satz 1. (b) Ja, schwach: Keimung typ 10 (Johnny's) und die abgezogenen 7 Tage (PlantVillage) stammen aus verschiedenen Quellen, die Phasensumme 31 liegt 3 Tage über dem Umsetztag 28 beider Anzuchtquellen; das Fenster 28 bis 42 umfasst 31. (c) Ohne neue Kandidaten bleibt D8 Satz 1 (28 / 42); es gibt keinen Umsetztag-Kandidaten der Klasse A oder B1. Konzept 14.1 plant Tag 28.

**Zusammenfassung Befund 5.** Bei keiner der fünf Arten ist ein freigegebener Wert nach D5 oder D8 falsch gezählt; bei Pak Choi enthält die Freigabebegründung der Anzucht einen Bezugsfehler (Tage ab Phasenbeginn gegen Tage ab Saat). Die Abweichungen entstehen aus zwei Quellenmischungen: Keimung typ und Anzucht typ stammen aus verschiedenen Quellen (Summe weicht vom Umsetztag der Anzuchtquelle ab: Tomate −6, Chili +1, Basilikum +7, Pak Choi −2, Schnittlauch +3 Tage), und das Umsetzfenster stammt aus Quellen mit kleinem, frühem Umsetzen (ForkFarms, SFA, PLOS ONE), die Anzucht aus Quellen mit grosser Jungpflanze. D8 Satz 2 mit den neuen Kandidaten führt bei Tomate, Chili, Basilikum und Pak Choi zu «Umsetzen bis» 42, 42, 41 und 35, deutlich über den Richtwerten in Konzept 5.8; D8 Satz 1 kennt keine Mindestbedingung, deshalb sind die heutigen Fenster formal zulässig.

## Konfliktliste

23 Konflikte, davon 3 «nur offener Wert» (K-salat-19, K-spinat-12, K-randen-03) und 12 mit einem freigegebenen Wert (K-tomate-17 bis -21, K-chili-19, -20, K-basilikum-15, K-pakchoi-18, -19, K-nuesslisalat-07, K-spinat-10). Nummern fortlaufend nach den bestehenden (höchste bisher: K-tomate-16, K-chili-18, K-basilikum-14, K-petersilie-15, K-pakchoi-17, K-salat-17, K-nuesslisalat-06, K-spinat-09, K-randen-02). `konflikt_id` ist in den Teil-Dateien gesetzt (`art.csv`, `art_offen.csv`, `profilwert_offen.csv`); bei Konflikten mit freigegebenem Wert auch auf der freigegebenen Kandidatenzeile in `teile/`, wenn sie noch keine `konflikt_id` trug (Tomate `systemeignung#1`, `umsetzen_ab_d#1`, `umsetzen_bis_d#1`, Nüsslisalat `systemeignung#1`, Spinat `systemeignung#2`); trägt sie schon eine ältere Nummer, bleibt diese stehen und ist hier genannt. K-tomate-24 steht nur im Bericht (`sorte_katalog.csv` hat keine Spalte `konflikt_id`).

### K-tomate-17: solanum_lycopersicum, Art, `systemeignung` (mit freigegebenem Wert)

| `kandidat_id` | Wert | Basis | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|
| `art.solanum_lycopersicum.systemeignung#1` | kratky | nicht zirkulierende Tanks, 10-cm-Töpfe mit Perlit | uh-kratky-tomaten-2005 | B1 | kratky | nicht genannt | 2005 | freigegeben |
| `#2` | dwc | Floating Raft oder DWC mit Luftpumpe, für Miniatur-Tomaten | missouri-tomaten-hydroponik-einsteiger | B1 | dwc | Heimanlage | – | geprueft |
| `#3` | dwc | DWC-Eimer mit Luftstein, Tomate im 5-Gallonen-Eimer | ufifas-volusia-dwc-eimer | B1 | dwc | Heimanlage | – | geprueft |

Ergänzend, nicht widersprechend: alle drei B1, zusammen trügen sie `beide`. #2 und #3 bestätigen einander.

### K-tomate-18: solanum_lycopersicum, Art, `umsetzen_ab_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 10 | Tage | ab Saat, untere Grenze 10 bis 16 | 10 d | forkfarms-minitomaten-2026 | B2 | NFT-Turm (Flex Farm) | Indoor LED | 2026 | freigegeben |
| `#2` | 35 | Tage | ab Saat, Einzelwert (Wk 5) | 35 d | ua-tomato-workshop-modul2-2026 | B1 | Steinwoll- oder Kokosblöcke | Gewächshaus | 2026 | geprueft |
| `#3` | 5 | Wochen | ab Saat, untere Grenze 5 bis 6, 7 bis 8 echte Blätter | 35 d | alberta-tomaten-vermehrung | B1 | Steinwolle | Gewächshaus | – | geprueft |
| `#4` | 4 | Wochen | ab Saat bis endgültiges Umsetzen, Tucson Sommer | 28 d | ua-ceac-kurs-kap6 | B1 | Würfel, Gewächshaus-Hydroponik | Gewächshaus | – | geprueft |

#2 und #3 bedeuten beide 35 Tage.

### K-tomate-19: solanum_lycopersicum, Art, `umsetzen_bis_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 16 | Tage | ab Saat, obere Grenze 10 bis 16 | 16 d | forkfarms-minitomaten-2026 | B2 | NFT-Turm | Indoor LED | 2026 | freigegeben |
| `#2` | 6 | Wochen | ab Saat, obere Grenze 5 bis 6 | 42 d | alberta-tomaten-vermehrung | B1 | Steinwolle | Gewächshaus | – | geprueft |

### K-tomate-20: solanum_lycopersicum, Phase `anzucht`, `ph` (mit freigegebenem Wert)

Kandidaten, Basis, System und Stadium in Abschnitt 2.1. Die vier neuen Kandidaten sind Einzelwerte in `profilwert_offen.csv` (Grund «Einzelwert»), der freigegebene `#1` (5.6 bis 5.8, B2) trägt K-tomate-13. Ein ladbarer Kandidat besteht (der freigegebene), deshalb kein «nur offener Wert».

### K-tomate-21: solanum_lycopersicum, Phase `wachstum`, `ec` (mit freigegebenem Wert)

Kandidaten mit Einheit mS/cm, Basis, System, Umgebung und Stadium in Abschnitt 2.2 (`#9` 2023 B1 gesamt NFT Indoor LED; `#11` ohne Jahr B1 unbekannt Gewächshaus). Der freigegebene `#1` (1.2 bis 1.4 gesamt, A, 2023) trägt K-tomate-07.

### K-tomate-22: solanum_lycopersicum, Art, `wuchshoehe_max_mm`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Datei |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 2 | m | Stabtomaten im HydroFlex-Turm, bei 2 m entspitzt; Buschtomaten «bleiben klein» | 2000 mm | frankiesgarten-tomaten | C | NFT-Turm | Gewächshaus | – | art.csv |
| `#2` | 3.5 | m | Bestandeshöhe bis zum Tragdraht im Hochdraht-Gewächshaus, im Sommer höchstens 2.5 m | 3500 mm | alberta-tomaten-vermehrung | B1 | Steinwolle | Gewächshaus | – | art_offen.csv (Rohwert keine Ganzzahl) |

### K-tomate-23: solanum_lycopersicum, Art, `wasserbedarf_je_pflanze_l`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|
| `#1` | 137 | l je Pflanze | Mittel der drei Behandlungen, erster Versuch, ganze Kultur | 137 l | frontiers-nft-cherry-bari-2016 | A | NFT geschlossen | Gewächshaus | 2016 |
| `#2` | 168 | l je Pflanze | Behandlung DS (Standardlösung), zweiter Versuch | 168 l | frontiers-nft-cherry-bari-2016 | A | NFT geschlossen | Gewächshaus | 2016 |

Eine Quelle, zwei Versuche.

### K-tomate-24: Sorte Ampelo Gelb F1, `wuchsform` (nur Bericht)

| `kandidat_id` | Wert | Basis | Quelle | Klasse | Jahr |
|---|---|---|---|---|---|
| `sorte-tomate-ampelo-gelb-f1.wuchsform#1` | haengend | «Mit dem überhängenden, buschigem stark verzweigten Wuchs passen ‚Ampelo Gelb F1‘ perfekt in grössere Ampeln» | katalog-saemereien-tomate-ampelo-gelb-f1 | C (Katalog) | – |
| `sorte-tomate-ampelo-gelb-f1.wuchsform#2` | buschig | derselbe Satz | katalog-saemereien-tomate-ampelo-gelb-f1 | C (Katalog) | – |

### K-chili-19: capsicum_annuum, Art, `umsetzen_ab_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 10 | Tage | ab Saat, untere Grenze 10 bis 20 | 10 d | forkfarms-minipaprika-2026 | B2 | NFT-Turm | Indoor LED | 2026 | freigegeben (K-chili-17) |
| `#3` | 35 | Tage | ab Saat, Einzelwert (Wk 5) | 35 d | ua-tomato-workshop-modul2-2026 | B1 | Steinwoll- oder Kokosblöcke | Gewächshaus | 2026 | geprueft |
| `#4` | 6 | Wochen | ab Saat, rund 25 cm, 4 Blätter am Haupttrieb | 42 d | alberta-sweet-bell-peppers | B1 | Steinwolle | Gewächshaus | – | geprueft |
| `#5` | 5 | Wochen | ab Saat, 4 echte Blätter | 35 d | bmc-paprika-sauerstoff-hydroponik-2024 | A | DWC-Eimer belüftet | Glasgewächshaus | 2024 | geprueft |
| `#6` | 4 | Wochen | ab Saat bis endgültiges Umsetzen, Tucson Sommer | 28 d | ua-ceac-kurs-kap6 | B1 | Würfel | Gewächshaus | – | geprueft |
| `#7` | 5 | Wochen | untere Grenze 5 bis 6 (S. 72) | 35 d | unalm-pimientos-hidroponicos-2006 | C | Steinwolle | Gewächshaus | 2006 | geprueft |
| `#8` | 6 | Wochen | untere Grenze 6 bis 7 (S. 70) | 42 d | unalm-pimientos-hidroponicos-2006 | C | Steinwolle | Gewächshaus | 2006 | geprueft |

Gleiche Bedeutung: 35 Tage (#3, #5, #7), 42 Tage (#4, #8).

### K-chili-20: capsicum_annuum, Art, `umsetzen_bis_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 20 | Tage | ab Saat, obere Grenze 10 bis 20 | 20 d | forkfarms-minipaprika-2026 | B2 | NFT-Turm | Indoor LED | 2026 | freigegeben (K-chili-18) |
| `#3` | 6 | Wochen | obere Grenze 5 bis 6 (S. 72) | 42 d | unalm-pimientos-hidroponicos-2006 | C | Steinwolle | Gewächshaus | 2006 | geprueft |
| `#4` | 7 | Wochen | obere Grenze 6 bis 7 (S. 70) | 49 d | unalm-pimientos-hidroponicos-2006 | C | Steinwolle | Gewächshaus | 2006 | geprueft |

### K-basilikum-15: ocimum_basilicum, Art, `umsetzen_ab_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#9` | 14 | Tage | ab Saat, Steinwollwürfel unter LED, dann Deep-Flow | 14 d | plos-one-basilikum-saemlingsumgebung-2022 | A | Deep-Flow | Klimakammer LED, Kultur Glasgewächshaus | 2022 | freigegeben (K-basilikum-14) |
| `#10` | 14 | Tage | ab Saat, Experimente 2 bis 4 (Exp. 1: 18), 4 echte Blätter | 14 d | frontiers-2019-basilikum-jod-floating | A | Floating, Belüftung nicht genannt | Glashaus | 2019 | geprueft |
| `#11` | 21 | Tage | ab Saat, Stadium nicht genannt | 21 d | biology-15-511-basilikum-aquaponik-2026 | A | NFT (Aquaponik) | Gewächshaus | 2026 | geprueft |
| `#12` | 3 | Wochen | ab Saat, Steinwollwürfel 2.5 cm | 21 d | plants-12-3842-kraeuter-vertikalfarm-2023 | A | Semi-DFT | Indoor-Vertikalfarm LED | 2023 | geprueft |
| `#13` | 14 | Tage | ab Saat, Mineralwollwürfel | 14 d | peerj-20728-basilikum-nft-2026 | A | NFT | Gewächshaus | 2026 | geprueft |
| `#14` | 2 | Wochen | ab Saat, Phenolschaum 2.5 cm | 14 d | plos-one-2023-basilikum-dli-temperatur | A | Ebbe-Flut | Gewächshaus | 2023 | geprueft |

Gleiche Bedeutung: 14 Tage (#9, #10, #13, #14), 21 Tage (#11, #12).

### K-basilikum-16: ocimum_basilicum, Art, `umsetzen_bis_d`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|
| `#1` | 41 | Tage | ab Saat, zwei Blattpaare | 41 d | adv-hort-sci-39-basilikum-dauerlicht-2025 | A | Floating Raft belüftet | Klimakammer LED | 2025 |
| `#2` | 28 | Tage | ab Saat, Thai-Basilikum, Stadium nicht genannt | 28 d | plants-14-3271-thai-basilikum-pflanzenfabrik-2025 | A | DFT | Klimakammer, dann Pflanzenfabrik | 2025 |

Nichts freigegeben (Klasse D).

### K-basilikum-17: ocimum_basilicum, Art, `wuchshoehe_max_mm`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|
| `#1` | 70 | cm | obere Grenze 30 bis 70 | 700 mm | fao-aquaponik-2014 | B1 | Aquaponik (Kiesbeet, NFT, DWC) | – | 2014 |
| `#2` | 130 | cm | obere Grenze 30 bis 130, je nach Sorte | 1300 mm | plantvillage-psu-basilikum | B1 | keine | – | – |
| `#3` | 3 | ft | obere Grenze 4 in bis 3 ft | 914 mm | ncsu-toolbox-basilikum | B1 | keine | – | – |

### K-petersilie-16: petroselinum_crispum, Art, `wuchshoehe_max_mm`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|
| `#1` | 60 | cm | obere Grenze 30 bis 60 | 600 mm | fao-aquaponik-2014 | B1 | Aquaponik | – | 2014 |
| `#2` | 100 | cm | obere Grenze 30 bis 100, je nach Sorte | 1000 mm | plantvillage-psu-petersilie | B1 | keine | – | – |
| `#3` | 3 | ft | obere Grenze 8 in bis 3 ft | 914 mm | ncsu-toolbox-petersilie | B1 | keine | – | – |

### K-pakchoi-18: brassica_rapa_chinensis, Art, `umsetzen_ab_d` (mit freigegebenem Wert)

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#1` | 14 | Tage | ab Saat, untere Grenze 14 bis 16 | 14 d | sfa-ph-blattgemuese-2026 | B1 | Oasis-Würfel, dann NFT | Gewächshaus | 2026 | freigegeben (K-pakchoi-01) |
| `#3` | 21 | Tage | ab Saat, mehrere echte Blätter, Wurzeln aus dem Würfel | 21 d | frankiesgarten-pakchoi-2026 | C | Schaumstoffwürfel, Station, Turm | nicht genannt | 2026 | geprueft |
| `#4` | 1 | Woche | ab Saat, direkt nach der Keimung | 7 d | frontiers-bokchoy-plasma-2024 | A | Schwamm, dann belüftete Lösung (DWC) | nicht genannt | 2024 | geprueft |
| `#5` | 35 | Tage | ab Saat, 4 bis 5 echte Blätter | 35 d | caatinga-pakchoi-ec-2024 | A | Kokos-Zellen im Floating, dann NFT | Gewächshaus | 2024 | geprueft |

### K-pakchoi-19: brassica_rapa_chinensis, Phase `keimung`, `dauer` (mit freigegebenem Wert)

| `kandidat_id` | Wert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `#3` | 4/5/7 | Tage | D1 aus «meist 4 bis 7 Tage» | 4/5/7 d | frankiesgarten-pakchoi-2026 | C | Schaumstoffwürfel | andere | 2026 | freigegeben (K-pakchoi-14) |
| `#4` | text «1 week» | Woche | Inkubation im Schwamm bei 25 °C im Dunkeln | 7 d | frontiers-bokchoy-plasma-2024 | A | substrat_inert | andere | 2024 | geprueft, offen (Grund: Wochen, ohne min, typ, max) |

### K-salat-18: lactuca_sativa, Kulturform `babyleaf`, `kulturdauer_typisch_d`

| `kandidat_id` | Rohwert | Einheit | Basis | geprüft als | Quelle | Klasse | System | Umgebung | Jahr |
|---|---|---|---|---|---|---|---|---|---|
| `#2` | 25 | Tage | ab Saat, Herbstzyklus, Romana | 25 d | frontiers-babyleaf-nitrat-floating-2021 | A | Floating und Ebbe-Flut (Perlit-Schalen) | Gewächshaus | 2021 |
| `#3` | 21 | Tage | ab Saat, Saatpods im System | 21 d | risegardens-salat-dauer-2026 | B2 | NFT | Indoor LED | 2026 |

### K-salat-19: lactuca_sativa, Art, `wuchshoehe_max_mm`, nur offener Wert

`art.lactuca_sativa.wuchshoehe_max_mm#1` (art_offen.csv): «1 ft. 0 in.» (Bereich 6 in bis 1 ft), 305 mm, ncsu-toolbox-lactuca-sativa, B1, ohne Hydroponik, ohne Jahr. Kein ladbarer Kandidat.

### K-nuesslisalat-07: valerianella_locusta, Art, `systemeignung` (mit freigegebenem Wert)

| `kandidat_id` | Wert | Basis | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|
| `#1` | dwc | Floating-Flösse nach 22 Tagen in Steinwolle | plants-valerianella-salinity-2023 | A | dwc | Gewächshaus | 2023 | freigegeben |
| `#2` | kratky | Glas ohne Luft- und Wasserpumpe, eigener Anbau | buckethydroponics-mache-2016 | C | kratky | Indoor, Leuchtstoffröhre 16 h | 2016 | geprueft |

Ergänzend: zusammen trügen sie `beide` (A und C).

### K-spinat-10: spinacia_oleracea, Art, `systemeignung` (mit freigegebenem Wert)

| `kandidat_id` | Wert | Basis | Quelle | Klasse | System | Umgebung | Jahr | Status |
|---|---|---|---|---|---|---|---|---|
| `#2` | dwc | Floating-Tank mit Belüftung | medagrsci-spinat-floating-2022 | A | dwc | Glashaus und Freiland | 2022 | freigegeben |
| `#3` | kratky | Floating ohne Belüftung, stehende Lösung (Lesekopie) | ahs-spinat-floating-belueftung-2011 | A | kratky | Glashaus | 2011 | geprueft |

Ergänzend: zusammen trügen sie `beide` (A und A).

### K-spinat-11: spinacia_oleracea, Art, `wuchsform`

| `kandidat_id` | Wert | Basis | Quelle | Klasse | Jahr |
|---|---|---|---|---|---|
| `#1` | rosette | BBCH, Blattgemüse ohne Kopf, Fussnote: Spinat bei den Arten mit Rosettenwuchs | bbch-monografie-2001 | B1 | 2001 |
| `#2` | aufrecht | «Habit/Form: Erect» | ncsu-toolbox-spinacia-oleracea | B1 | – |

### K-spinat-12: spinacia_oleracea, Art, `wuchshoehe_max_mm`, nur offener Wert

`art.spinacia_oleracea.wuchshoehe_max_mm#1` (art_offen.csv): «1 ft. 0 in.» (Bereich 6 in bis 1 ft), 305 mm, ncsu-toolbox-spinacia-oleracea, B1, ohne Hydroponik. Kein ladbarer Kandidat.

### K-randen-03: beta_vulgaris_conditiva, Art, `wuchshoehe_max_mm`, nur offener Wert

`art.beta_vulgaris_conditiva.wuchshoehe_max_mm#1` (art_offen.csv): «1 ft. 6 in.» (Bereich 1 ft bis 1 ft 6 in), 457 mm, ncsu-toolbox-beta-vulgaris-garden-beet, B1, ohne Hydroponik. Kein ladbarer Kandidat.

### Kein Konflikt

- Chili `systemeignung`: #1 (A) und #2 (B1) beide `dwc` (Bestätigung).
- Petersilie `wuchsform`: #1 und #3 beide `aufrecht` (Bestätigung).
- Schnittlauch `wuchshoehe_max_mm`: #1 46 cm und #2 18 Zoll beschreiben dieselbe Höhe (PlantVillage schreibt «46 cm (18 in)»); 460 gegen 457 mm nur durch Rundung (Bestätigung, siehe unten).
- Mangold `wuchshoehe_max_mm`: #1 24 Zoll (art.csv) und #2 «2 ft. 0 in.» (art_offen.csv), beide 610 mm (Bestätigung).
- Tomate `keimung.dauer#7` (nur max 10): gleich dem freigegebenen max 10 (Bestätigung der Obergrenze, kein typ).
- Einzelkandidaten ohne Gegenkandidat: Chili `wuchshoehe_max_mm#1`; Pak Choi `wasserbedarf_je_pflanze_l#1`, `wuchshoehe_max_mm#1`; Salat `wasserbedarf_je_pflanze_l#1`, `schnitt.kulturdauer_typisch_d#1`; Nüsslisalat `liter_je_pflanze#1`, `wuchshoehe_max_mm#1`, `wuchsform#2`; Mangold `systemeignung#2`, `wuchsform#1`, `pythium#1`; Randen `wuchsform#1`; alle Sortenwerte ausser Ampelo Gelb.

## Plausibilität

Validatorgrenzen: alle pH-Einzelwerte liegen in 5.2 bis 7.0, alle EC-Werte unter 2.6 (Fruchtgemüse); E1-Bänder 0.4 breit. Die offenen Zeilen verletzen nur die Form (Einzelwert, Wochen, Text). Gegenprobe Tomate Wachstum 1.5: siehe Abschnitt 2.2.

| Nr. | `kandidat_id` | Regel | Wert | Befund |
|---|---|---|---|---|
| P1 | `art.solanum_lycopersicum.systemeignung#2` | Klasse, Anlage | dwc | Beratungsmerkblatt ohne Anbauversuch, das DWC ausdrücklich nur für Miniatur-Tomaten empfiehlt; das deckt die kompakten Sorten von 1.1, nicht Stabtomaten. |
| P2 | `art.solanum_lycopersicum.systemeignung#3`, `art.capsicum_annuum.systemeignung#2` | Klasse, Quelle | dwc | Vortragsfolien einer County Extension mit Eignungsaussage und Bauanleitung; dieselbe Foliensammlung wurde für `liter_je_pflanze#1` verworfen (nur Eimergrösse), für die Systemeignung trägt sie. |
| P3 | `art.capsicum_annuum.systemeignung#1`, `umsetzen_ab_d#5` | Fundstelle | dwc, 5 Wochen | Die `fundstelle` nennt «vier Pflanzen je Eimer», das Kurzzitat «individual buckets … containing 4 L»; für System und Umsetztag unerheblich, für ein späteres Liter-Feld zu klären. |
| P4 | `art.spinacia_oleracea.systemeignung#3` | Auftrag A, Anlage | kratky | Nach Auftrag A «Floating mit stehender Lösung ohne Luft» gültig; die Quelle belegt die unbelüftete Variante in schwimmenden Platten, die Anlage belüftet 10 Minuten je Stunde unter festem Deckel (Abschnitt 1). |
| P5 | `art.valerianella_locusta.systemeignung#2` | Fundstelle gegen Methodenprüfung | kratky | Die `fundstelle` sagt «Nachfüllen nicht erwähnt», die Methodenprüfung von `wasserbedarf_je_pflanze_l#1` derselben Seite nennt einen Lösungswechsel an Tag 30; «ein Ansatz je Satz» ist damit nicht belegt, Umsetzen an Tag 16 statt Direktsaat. |
| P6 | `art.beta_vulgaris_cicla.systemeignung#2` | Auftrag A | dwc | Dauernde Umwälzung 2 bis 8 l/min im Floating ist nach Auftrag A `dwc`; Kratky für Mangold bleibt unbelegt. |
| P7 | `art.solanum_lycopersicum.umsetzen_ab_d#2`, `art.capsicum_annuum.umsetzen_ab_d#3` | quellinterne Stimmigkeit | 35 d | Dieselbe Folie liefert die freigegebene Tomaten-Anzucht (35 − 14); der Wert ist ein Wochenraster für beide Arten (Wk 5) und das endgültige Umsetzen nach einem Zwischenschritt in den Boost-Block an Tag 28. |
| P8 | `art.solanum_lycopersicum.umsetzen_ab_d#3`, `umsetzen_bis_d#2` | Konzept 5.8, Ebene 4 | 35 bis 42 d | Stadium 7 bis 8 echte Blätter liegt weit über dem Wechselmerkmal der Anlage (2 bis 4 echte Blätter oder 10 bis 12 cm) und über der nutzbaren Höhe der Station von 15 cm. |
| P9 | `art.solanum_lycopersicum.umsetzen_ab_d#4`, `art.capsicum_annuum.umsetzen_ab_d#6` | Phasensumme | 28 d | Warmes Sommerbeispiel aus Tucson; bei Tomate einen Tag unter der Phasensumme 29, bei Chili 6 Tage darüber. |
| P10 | `art.capsicum_annuum.umsetzen_ab_d#4` | Ebene 4 | 42 d | Die Quelle beschreibt Pflanzen von rund 25 cm, über der nutzbaren Höhe der Station (15 cm); das erste Umsetzen in Blöcke nach rund 2 Wochen entspricht eher dem Schritt Würfel zu Station. |
| P11 | `art.capsicum_annuum.umsetzen_ab_d#5` | D5 | 35 d | System am nächsten an 1.2 (DWC belüftet, Klasse A), aber ohne Keimdauer; eine Anzuchtdauer aus derselben Quelle ist nicht rechenbar. |
| P12 | `art.capsicum_annuum.umsetzen_ab_d#7`, `#8`, `umsetzen_bis_d#3`, `#4` | quellinterner Widerspruch | 35 bis 49 d | Dieselbe Quelle nennt S. 72 5 bis 6 und S. 70 6 bis 7 Wochen; D8 Satz 1 gibt mit ihr kein eindeutiges Fenster. |
| P13 | `art.ocimum_basilicum.umsetzen_ab_d#10` | Bereich, D5 | 14 d | Table 1 nennt 18 (Exp. 1) und 14 (Exp. 2 bis 4); mit den 5 Tagen Keimkammer derselben Quelle ergäbe D5 eine Anzucht von 9 Tagen, halb so lang wie die freigegebene 18. |
| P14 | `art.ocimum_basilicum.umsetzen_ab_d#11`, `#12` | Konzept 5.8, Phasensumme | 21 d | Am oberen Rand des Richtwerts 14 bis 21 und 6 Tage unter der Phasensumme 27; `#12` ist die einzige Quelle mit LED in Anzucht und Kultur, die 48 h Dunkelbehandlung ist nicht ausdrücklich die Keimdauer. |
| P15 | `art.ocimum_basilicum.umsetzen_ab_d#14` | Sorte | 14 d | Dieselbe Quelle nennt für Purpurbasilikum (gleiche Art) 3 Wochen; für die Sorte Pourpre wäre der Umsetztag später als für Genoveser. |
| P16 | `art.ocimum_basilicum.umsetzen_bis_d#1` | D8, Konzept 5.8 | 41 d | Erfüllt D8 Satz 2 (A, ≥ 27), liegt 4 Tage über der Summe der Maxima 37 und fast drei Wochen über dem Richtwert 21; zwei Blattpaare erst an Tag 41 deuten auf langsame Anzucht in der Klimakammer. |
| P17 | `art.ocimum_basilicum.umsetzen_bis_d#2` | gleiche Art, Fundstelle | 28 d | Thai-Basilikum ist Ocimum basilicum (Regel 4 erfüllt); die Fundstelle nennt «LED lighting (TL5 14W/865 …)», TL5 bezeichnet eine Leuchtstoffröhre, für den Tag unerheblich. |
| P18 | `art.brassica_rapa_chinensis.umsetzen_ab_d#4` | Phasen, Wechselmerkmal | 7 d | Umsetzen direkt nach der Keimung ohne Anzucht; 7 d liegt in der Keimung (max 7), das Wechselmerkmal der Anlage (2 bis 4 echte Blätter) ist dann nicht erreicht. |
| P19 | `art.brassica_rapa_chinensis.umsetzen_ab_d#5` | Phasensumme, Konzept 5.8 | 35 d | 10 Tage über der Summe der Maxima 25 und drei Wochen über dem Richtwert 10 bis 14; 4 bis 5 echte Blätter sind eine grosse Jungpflanze. |
| P20 | `art.brassica_rapa_chinensis.umsetzen_ab_d#3` | quellinterne Stimmigkeit | 21 d | Stimmig mit der freigegebenen Anzucht derselben Quelle (21 − 7 = 14); mit Keimung typ 5 ergibt die Phasensumme 19, zwei Tage vor dem Umsetztag der Quelle. |
| P21 | `pw.brassica_rapa_chinensis.keimung.dauer#4` | Bezug, Versuchsplan | «1 week» | Die Woche ist die Inkubationszeit des Protokolls («incubated … for 1 week. After germination …»), keine beobachtete Keimdauer; nach D4 7 d, gleich dem freigegebenen max 7. |
| P22 | `pw.solanum_lycopersicum.anzucht.ph#1` (frei) gegen `anzucht.ec#1` (verworfen) | Methodenprüfung | 5.6 bis 5.8 | Derselbe Satz zur einmaligen Sättigung der Blöcke ist für die EC als «kein Sollbereich der Anzucht» verworfen und für den pH freigegeben. |
| P23 | `pw.solanum_lycopersicum.anzucht.ph#3` bis `#6` | E1, Station | 5.5 bis 6.0 | E1-Bänder 0.4 breit und im Validator; mit der festen Stationsspanne 5.8 bis 6.3 überlappen sie 0.4 (#6), 0.2 (#4), 0.1 (#3) und nicht (#5). |
| P24 | `pw.solanum_lycopersicum.anzucht.ph#4` | Phase | 5.8 | Das Zitat nennt pH 5.8 nur für das Tränken der Stopfen bei der Saat, die Fortsetzung «Continue to water with the 0.5 E.C. feed solution» nennt nur die EC; der gleichartige Chili-Kandidat (Alberta, pH 5.8 bei der Saat) wurde als Keimungswert verworfen. |
| P25 | `pw.solanum_lycopersicum.anzucht.ph#5` | Klasse, Anlage | 5.5 | Versuchseinstellung der Anzuchtlösung (1/2 Hoagland) in einer LED-Pflanzenfabrik mit 2-cm-Schwämmen, nah an der Anlage; die EC-Einheit der Quelle («mS cm−2») ist verschrieben, betrifft den pH nicht. |
| P26 | `pw.solanum_lycopersicum.wachstum.ec#9` | Stadium, Gegenprobe | 1.8 gesamt | Teilstufe der ersten Woche nach dem Umsetzen (danach 2.0 und 2.4); Gegenprobe 0.3 unter der Schwelle 0.4. |
| P27 | `pw.solanum_lycopersicum.wachstum.ec#11` | Stadium, Basis | 1.2 | «the first 6 weeks» reicht über Wachstum typ 28 d hinaus; Basis unbekannt, als gesamt Abstand 0.3, als Zuwachs (1.7) Abstand 0.2 zur Gegenprobe. |
| P28 | `pw.solanum_lycopersicum.wachstum.ec#1` (frei) | Stadium, System | 1.2 bis 1.4 gesamt | Empfehlung für eine Eintrieb-Kultur über die ganze Kultur, nicht für das vegetative Stadium einer Dauerkultur; Gegenprobe 0.2. |
| P29 | `pw.solanum_lycopersicum.keimung.dauer#7` | Form, D6 | max 10 | Nur Obergrenze («within 10 days»); gleich dem freigegebenen max, typ und min fehlen in der Quelle. |
| P30 | `art.solanum_lycopersicum.wuchshoehe_max_mm#1`, `#2` | Bedeutung, P5 | 2 m, 3.5 m | Beide beschreiben Stab- bzw. Hochdrahtkultur im Gewächshaus, nicht die kompakten Sorten von 1.1; als Artwert ergäbe P5 (2000 bzw. 3500 + 100 > 450 mm) für jede Sorte ohne eigene Höhe «zu hoch für Ebene 1». |
| P31 | `art.capsicum_annuum.wuchshoehe_max_mm#1` | Bedeutung, P5 | 4 m je Trieb | Trieblänge an Schnüren im Hochdraht-Gewächshaus; als Artwert «zu hoch für Ebene 1» für Prairie Fire, Sweet Pickle und Sibirischer Hauspaprika, die keine Sortenhöhe haben. |
| P32 | `sorte-tomate-vilma-f1.wuchshoehe_max_mm#2`, `sorte-chili-basket-of-fire-f1.wuchshoehe_max_mm#1` | P5 | 30 cm | 300 + 100 = 400 ≤ 450 mm, Ebene 1 passt; stimmig mit Konzept 5.5 (Vilma rund 20 bis 30 cm). |
| P33 | K-tomate-24 | P5, R3.3 | haengend / buschig | Derselbe Satz nennt beide Formen; nur «hängend» befreit von P5 und löst den Hinweis Längskante aus, ohne Sortenhöhe fiele Ampelo Gelb sonst auf den Artwert zurück; Konzept 5.5 führt Ampelo als hängende Sorte. |
| P34 | K-basilikum-17 | P5, P9 | 700 bis 1300 mm | Basilikum ist als Dauerkultur Blatt mit `entspitzen` von P5 befreit; der Wert wirkt nur in P9 (Schatten), Konzept 5.5 hält Basilikum durch Entspitzen bei 12 cm. |
| P35 | K-petersilie-16 | P5 | 600 bis 1000 mm | Höhe der ausgewachsenen Pflanze ohne Hydroponik (ausser FAO); Petersilie hat kein `entspitzen`, mit jedem Kandidaten ergäbe P5 in 2.2 (200 mm) «Nicht empfohlen». |
| P36 | `art.allium_schoenoprasum.wuchshoehe_max_mm#1`, `#2` | P5 | 460 / 457 mm | Ohne `entspitzen` ergäbe P5 in 2.2 «Nicht empfohlen»; die Anlage schneidet laufend, die Höhe der Kulturform ist kleiner. |
| P37 | `art.brassica_rapa_chinensis.wuchshoehe_max_mm#1` | Bedeutung, P5 | 18 Zoll | Vollgrösse; Misome ist eine Minisorte, schon die Babyhöhe 4 Zoll (102 + 100 > 200 mm) überschritte in 2.1 die Grenze, Kulturform Kopf ist nicht befreit. |
| P38 | `art.valerianella_locusta.wuchshoehe_max_mm#1` | Bedeutung, P5 | 3 Zoll | Erntehöhe junger Rosetten, keine Höchsthöhe (so auch die `fundstelle`); selbst 76 + 100 = 176 > 150 mm ergäbe für 3.1 (Kopf) «zu hoch für Ebene 3». |
| P39 | K-salat-19, K-spinat-12, K-randen-03, Mangold `wuchshoehe_max_mm` | P5 | 305 bis 610 mm | In den Kulturformen der Anlage (Schnitt, Babyleaf) von P5 befreit; der Wert wirkt nur für Kopfsalat und in P9. |
| P40 | K-spinat-11 | R3.3 | rosette / aufrecht | Die Passung nutzt die Wuchsform nur für «hängend»; der Konflikt ändert kein Urteil. |
| P41 | `art.beta_vulgaris_cicla.pythium#1` | Zuordnung | gering | «gering» ist die Lesart eines Vergleichs mit Spinat («does not generally have the susceptibility … that spinach does»), keine eigene Einstufung. |
| P42 | `art.brassica_rapa_chinensis.wasserbedarf_je_pflanze_l#1` | Bedeutung, Bezug | unter 2 Gallonen | Eignungsgrenze des Kratky-Verfahrens für alle genannten Kulturen, kein Messwert für Pak Choi, gezählt ab Umsetzen; in 2.1 (DWC) nur Hinweis. |
| P43 | `art.lactuca_sativa.wasserbedarf_je_pflanze_l#1` | Bedeutung, P11 | 1.5 Gallonen | Bedarf eines Salatkopfs im 5-Gallonen-Eimer von der Saat bis zur Ernte; als Artwert ergäbe P11 in 3.3 (0.875 l je Topf, Babyleaf) «zu wenig Liter je Pflanze», obwohl Babyleaf nach 3 bis 4 Wochen geerntet wird. |
| P44 | `art.valerianella_locusta.liter_je_pflanze#1` | Methodenprüfung | 0.5 Gallonen | Nur die Glasgrösse einer Heimanlage; der gleichartige Tomaten-Kandidat (nur Eimergrösse) wurde verworfen, dieser zugelassen; 3.1 bietet 0.875 l je Topf. |
| P45 | K-tomate-23 | Bezug, Anlage | 137 / 168 l | Bedarf einer NFT-Kultur über die ganze Saison; in 1.1 (DWC, 5 l je Topf) nur Hinweis, die Anlage füllt alle 2 Tage nach. |
| P46 | K-salat-18 | Ordnung | 25 / 21 d | Beide zwischen dem freigegebenen `babyleaf.ernte_ab_d` 21 und `kulturdauer_max_d` 30; #2 hat dieselbe Fundstelle wie der verworfene `ernte_ab_d#2`, für die Kulturdauer ab Saat ist der Bezug richtig; Konzept 14.1 plant 28 d (21.1. bis 18.2.). |
| P47 | `ak.lactuca_sativa.schnitt.kulturdauer_typisch_d#1` | Ordnung, Konzept 14.1 | 6 Wochen | 42 d ab Saat ≤ freigegebenes max 56; die Belegung plant 42 Tage Standzeit ab Umsetzen (56 ab Saat), das typische Ende läge 14 Tage früher. |
| P48 | `sorte-pak-choi-misome.wuchsform#1` | Zuordnung | rosette | «Blätterkranz» als Rosette zugeordnet, gleich der freigegebenen Artform rosette; die Sortenwerte Pourpre, Twiggy und Nüsslisalat stimmen mit den Artkandidaten überein, soweit vorhanden. |

## Lückenliste (Klasse D, Prüfauftrag)

Felder aus `teile/auftrag_runde-15.md` ohne geprüften Kandidaten und ohne freigegebenen Wert.

**A Systemeignung (7):**

| Art | Feld |
|---|---|
| capsicum_annuum | systemeignung `kratky` |
| allium_schoenoprasum | systemeignung `dwc` |
| allium_schoenoprasum | systemeignung `kratky` |
| petroselinum_crispum | systemeignung `kratky` |
| beta_vulgaris_cicla | systemeignung `kratky` |
| beta_vulgaris_conditiva | systemeignung `dwc` |
| beta_vulgaris_conditiva | systemeignung `kratky` |

**D Stammwerte (54):**

| Art | Felder ohne Kandidaten |
|---|---|
| solanum_lycopersicum | wuchsform, pythium, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, dauerkultur_frucht.kulturdauer_typisch_d |
| capsicum_annuum | wuchsform, pythium, wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, dauerkultur_frucht.kulturdauer_typisch_d |
| ocimum_basilicum | wuchsform, wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, dauerkultur_blatt.kulturdauer_typisch_d |
| petroselinum_crispum | pythium, wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, dauerkultur_blatt.kulturdauer_typisch_d |
| allium_schoenoprasum | wuchsform, pythium, wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, dauerkultur_blatt.kulturdauer_typisch_d |
| brassica_rapa_chinensis | pythium, liter_je_pflanze |
| lactuca_sativa | pythium, photoperiode, kritische_tageslaenge_h |
| valerianella_locusta | pythium, **wasserbedarf_je_pflanze_l** (Vorrang), photoperiode, kritische_tageslaenge_h |
| spinacia_oleracea | **wasserbedarf_je_pflanze_l** (Vorrang), liter_je_pflanze |
| beta_vulgaris_cicla | wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, schnitt.kulturdauer_typisch_d |
| beta_vulgaris_conditiva | pythium, wasserbedarf_je_pflanze_l, liter_je_pflanze, photoperiode, kritische_tageslaenge_h, schnitt.kulturdauer_typisch_d |

Dazu ohne ladbaren Kandidaten (Konflikt «nur offener Wert»): Salat, Spinat und Randen `wuchshoehe_max_mm`. Nüsslisalat `wuchshoehe_max_mm` ist nur mit einer Erntehöhe belegt (P38).

**C Umsetztag und Phasendauern aus derselben Quelle (kein Klasse-D-Feld, weil freigegeben; Auftrag nicht gedeckt):** neue `anzucht.dauer`-Kandidaten fehlen bei allen fünf Arten; `keimung.dauer` aus der Umsetzquelle fehlt bei Chili, Basilikum und Schnittlauch (Tomate nur Obergrenze `#7`, Pak Choi nur «1 week» `#4`); Schnittlauch ohne neuen Umsetztag-Kandidaten, ohne Kandidaten der Klasse A oder B1.

**E Sortenwerte (31):**

| Sorte | fehlt |
|---|---|
| Tumbling Tom, Balconi Red, Balconi Yellow, Prairie Fire, Pourpre, Misome, Twiggy, Dunkelgrüner vollherziger 2 | wuchshoehe_max_mm |
| Ampelo Gelb F1 | wuchshoehe_max_mm (wuchsform im Konflikt K-tomate-24) |
| Sweet Pickle, Sibirischer Hauspaprika, Genoveser, Petersilie glatt, Roxette, Lollo Rossa Loka, Lattughino Verde, Babyleaf-Mischung, Butterfly, Bright Lights, Bull's Blood | wuchshoehe_max_mm und wuchsform |

Gedeckt: Vilma F1 und Basket of Fire F1 beide Felder; Wuchsform bei Tumbling Tom, Balconi Red, Balconi Yellow, Prairie Fire, Pourpre, Misome, Twiggy, Nüsslisalat. Für Genoveser liegt eine geprüfte Katalogquelle (`katalog-samen-maier-basilikum-genoveser`) ohne Sortenzeile vor.

92 Lücken (7 Systemeignung, 54 Stammwerte, 31 Sortenwerte).

## Bestätigungen

- Chili `systemeignung` `dwc`: bmc-paprika-sauerstoff-hydroponik-2024 (A) und ufifas-volusia-dwc-eimer (B1).
- Tomate `systemeignung` `dwc`: missouri und ufifas-volusia (beide B1), innerhalb K-tomate-17.
- Petersilie `wuchsform` `aufrecht`: plantvillage-psu-petersilie und ncsu-toolbox-petersilie (beide B1).
- Mangold `wuchshoehe_max_mm`: ufl-hs1279 24 Zoll und ncsu-toolbox-beta-vulgaris-leaf-beet 2 ft (beide B1, beide 610 mm). Die Rohwerte stehen verschieden (24 in `art.csv`, «2 ft. 0 in.» in `art_offen.csv`), die mechanische Regel nach Annahme 8 greift deshalb nicht; den mm-Wert bildet der Lead.
- Schnittlauch `wuchshoehe_max_mm`: plantvillage-psu-schnittlauch 46 cm (B1) und johnnys-schnittlauch-key-growing 18 Zoll (C katalog); dieselbe Höhe, 460 gegen 457 mm nur Rundung; Rohwerte verschieden wie bei Mangold.
- Innerhalb der Konflikte gleiche Bedeutung: Tomate `umsetzen_ab_d` 35 d (#2, #3); Chili `umsetzen_ab_d` 35 d (#3, #5, #7) und 42 d (#4, #8); Basilikum `umsetzen_ab_d` 14 d (frei #9, #10, #13, #14) und 21 d (#11, #12).
- Tomate `keimung.dauer` Obergrenze 10: alberta-tomaten-vermehrung (B1, offen) gleich dem freigegebenen max der frankiesgarten-Zeile (C).
- Ebenenübergreifend (keine gleiche `zeile_id`): Sorte Nüsslisalat `rosette` = Artkandidat `wuchsform#2`; Sorte Misome `rosette` = freigegebene Pak-Choi-Form; Sorte Vilma «ca. 30 cm» stimmt mit Konzept 5.5 (rund 20 bis 30 cm). Hinweis ohne Kandidatenzeile: buckethydroponics erntet Nüsslisalat an Tag 51, gleich dem freigegebenen `kopf.ernte_ab_d` und `kulturdauer_typisch_d` 51 (andere Quelle).
