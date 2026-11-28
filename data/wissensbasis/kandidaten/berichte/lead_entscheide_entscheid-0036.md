# Lead-Entscheide nach Entscheid 0036 (Issue #292)

Stand 28.11.2026. Von Hand geschrieben (A): Das Paket führt nur zwei freigegebene Zeilen und sechs verworfene Kandidaten nach (zwei nach Tims Entscheid, vier nach der Nachbesserung). Werkzeuge: `scripts/w0/lead_entscheide_entscheid_0036.py` und `scripts/w0/lead_entscheide_entscheid_0036_nachbesserung.py` mit `scripts/w0/w0lib.py` (je einmal mit `--schreiben` gelaufen).

Anlass: Tims Antworten im Chat am 28.11.2026 auf die vier Fragen des Lead nach W0 Runde 15 (#290), wörtlich: «1. lassen, 2. weiter mit Sollwerten bewerten. 3. geschnittene Kulturen ausnehmen, 4. ja, Führe alle weiteren Schritte nun eigenständig aus.» Entscheid: `docs/entscheide/0036-passungsmatrix-nach-runde-15.md`.

## Neue freigegebene Zeilen (Prüfliste nach Konzept 9.4)

Beide Zeilen stehen in `freigegeben/art.csv` mit `freigegeben_am` 2026-11-28. Der Wert `ja` stützt sich auf Tims Entscheid (Antwort 3), nicht auf die Quelle. Quelle, Fundstelle, Kurzzitat und Klasse sind die der freigegebenen Zeile `ernteintervall_d` derselben Kulturform: Sie belegt den regelmässigen Schnitt (Muster Korrektur C vom 28.11.2026, #277, Plan 277 A3). Die Ableitung steht in der Spalte `fundstelle`.

| Nr. | zeile_id | Wert | Quelle (Klasse) | Fundstelle | Kurzzitat | Link |
|---|---|---|---|---|---|---|
| 1 | `ak.petroselinum_crispum.dauerkultur_blatt.entspitzen` | ja | fshs-kraeuter-vertikal-2001 (A) | S. 333, linke Spalte, Absatz zur Ernte (Verti-Gro-Türme mit Perlit, Gewächshaus) | «Herbs were harvested weekly by hand, at the petiole base when petiole or stem length exceeded 6-8 in.» | https://svaec.ifas.ufl.edu/media/svaecifasufledu/docs/pdf/svreports/crops/leafygreens/Fresh-cut-herbs-in-Vertical-hydroponic-Systems.pdf |
| 2 | `ak.allium_schoenoprasum.dauerkultur_blatt.entspitzen` | ja | agrowtronics-schnittlauch-2021 (C) | Abschnitt «How and When to Harvest Hydroponic Chives», Absatz nach dem Schnitt; ebenso Kopfliste «Harvest every 2-3 weeks» | «Chives grow back to be harvested again within two to three weeks.» | https://www.agrowtronics.com/hydroponic-chives-the-grow-guide/ |

Zu prüfen je Zeile:

- Das Kurzzitat steht an der Fundstelle und belegt einen wiederholten Schnitt derselben Pflanze.
- Quelle, Fundstelle, Kurzzitat und Klasse sind gleich wie in `ak.<art>.dauerkultur_blatt.ernteintervall_d` (Petersilie Zeile vom 18.11.2026, Schnittlauch vom 22.11.2026).
- Die Fundstelle nennt die Ableitung des Lead und Tims Entscheid als Grundlage des Werts.
- R3.2, Zeile Höhe: «Dauerkultur Blatt mit Höhenbegrenzung (`art_kulturform.entspitzen`)» ist von der Höhenregel ausgenommen; das Feld wird nur in der Passung gelesen (`src/domain/passung/passung.ts`).

Begründung: Petersilie (Wuchshöhe 600 mm) und Schnittlauch (460 mm) stehen in 2.2 auf Ebene 2 mit 20 cm nutzbarer Höhe. Beide werden als Dauerkultur Blatt regelmässig geschnitten und erreichen die Höhe der ungeschnittenen Pflanze nicht. Basilikum trägt das Feld schon; die Kulturform Schnitt ist nach R3.2 ohnehin ausgenommen (Plan 292 A2).

## Verworfene Kandidaten (K-tomate-21)

| Kandidat | Wert | Quelle (Klasse) | Entscheid |
|---|---|---|---|
| `pw.solanum_lycopersicum.wachstum.ec#9` | 1.8 mS/cm | vtechworks-zwergtomaten-indoor-2023 (B1) | verworfen: Tims Entscheid vom 28.11.2026 («1. lassen») |
| `pw.solanum_lycopersicum.wachstum.ec#11` | 1.2 mS/cm | ua-ceac-kurs-kap10 (B1) | verworfen: Tims Entscheid vom 28.11.2026 («1. lassen») |

Freigegeben bleibt `pw.solanum_lycopersicum.wachstum.ec` mit 1.2 bis 1.4 mS/cm (johr-singletruss-ec-2023, Klasse A; Konzept 9.3 Regel 1). Keine Änderung in `freigegeben/profilwert.csv`.

## Ohne Datenänderung

- Antwort 2: Die Passung am Umsetztag rechnet weiter mit den Sollwerten der Phase an diesem Tag (R3.1).
- Antwort 4: Der Wasserbedarf des Salats bleibt als Artwert 5.7 l je Pflanze; 3.3 bleibt «Möglich».

## Passungsmatrix danach

`docs/plaene/passungsmatrix_runde1.md` ist neu erzeugt (`scripts/w0/passungsmatrix.ts`, Befunde 3 bis 7 nachgeführt).

| Gefäss | Einstufung |
|---|---|
| 1.2, 2.3, 3.2 | Empfohlen |
| 1.1 | am Umsetztag (Anzucht), in Blüte und Fruchtbildung «Empfohlen»; im Wachstum «Nicht empfohlen» (EC bleibt 1.2 bis 1.4, schmaler als 0.3; Antwort 1) |
| 2.2 | Petersilie «Empfohlen»; Schnittlauch am 4.2. «Nicht empfohlen» (EC, Anzucht), ab Wachstum «Empfohlen» |
| 3.3 | Möglich (zu wenig Liter je Pflanze) |
| 2.1 | Nicht empfohlen (am Umsetztag keine gemeinsame EC, später EC 1.5 bis 1.6 schmaler als 0.3; Pak Choi «zu hoch», wird nicht geschnitten; Entscheid 0035) |
| 3.1 | Nicht empfohlen (Nüsslisalat «zu hoch», wird nicht geschnitten) |

## Nachbesserung nach dem Urteil des Prüfers (Runde 1, Befund 1)

Drei ältere Konflikte zu Lichtstunden trugen noch Kandidaten im Status `geprueft` ohne Entscheid. Der Lead hat sie am 28.11.2026 nach Entscheid 0018 entschieden (`scripts/w0/lead_entscheide_entscheid_0036_nachbesserung.py`). Keiner wird gewählt, es entsteht keine freigegebene Zeile, `freigegeben/` bleibt unverändert. Lichtstunden sind in diesen Phasen keine Pflichtgrösse (R1.4); die Passung führt «Licht und Schossen» (P4) dort weiter als nicht geprüft.

| Konflikt | Kandidat | Wert | Quelle (Klasse) | Entscheid |
|---|---|---|---|---|
| K-basilikum-09 | `pw.ocimum_basilicum.anzucht.licht_h#1` | 16 h | frontiers-basilikum-cea-2021 (A) | verworfen: Einzelwert als Versuchsbedingung der Wachstumskammer, keine Empfehlung und kein Bereich (wie K-spinat-07, K-salat-06) |
| K-petersilie-04 | `pw.petroselinum_crispum.wachstum.licht_h#1` | 16 h | isu-ph-kraeuter-2025 (B1) | verworfen: Einzelwert als Versuchseinstellung (Tagverlängerung im Gewächshaus) |
| K-petersilie-04 | `pw.petroselinum_crispum.wachstum.licht_h#3` | 14 bis Ziel 18 h | forkfarms-herb-guide-2025 (B2) | verworfen: Sammelangabe für alle Kräuter ohne Höchstwert; dieselbe Angabe ist für Schnittlauch nicht gewählt (K-schnittlauch-02) |
| K-petersilie-09 | `pw.petroselinum_crispum.keimung.licht_h#1` | 10 h | vt-spes-466-2023 (B1) | verworfen: Einzelwert der Beleuchtung im Laborversuch; die Keimart «licht» bleibt freigegeben (K-petersilie-07) |

Danach trägt kein Kandidat mit Konflikt-ID mehr den Status `geprueft`.

Mit Tims Antworten und diesen drei Lead-Entscheiden sind alle Konflikte und Klasse-D-Werte von W0 entschieden. Die Gesamtfreigabe nach Konzept 9.5 Schritt 5 hält der Lead im Issue #292 fest (Entscheid 0018). Der scharfe Seed in die Produktion bleibt Tims direkter Auftrag (Entscheid 0017).
