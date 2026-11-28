# Passungsmatrix der ersten Runde (Konzept 9.6)

Stand 28.11.2026 · Lead · gerechnet mit `scripts/w0/passungsmatrix.ts` aus `data/wissensbasis/freigegeben/` (382 Profilwerte, 11 Arten) und der Entscheidungstabelle R3.2 der App (`passung()`). Tim bestätigt damit den Mix je Gefäss aus Konzept 5.5 oder passt ihn an.

Annahmen (A): Sollwerte der Art, sonst der Kulturgruppe, sonst der Standard (die Ebene Sorte hat in W0 keine Sollwerte); Wuchshöhe und Wuchsform der Art (die App nimmt zuerst den Katalogwert der Sorte aus der Sortendatei, Befund 7); EC-Basis «Zuwachs» plus ECWasser 0.5 (W0 hat keine solche Zeile; 29 von 40 EC-Zeilen tragen die Basis «unbekannt», die App zeigt dazu «EC-Basis unklar»); u_EC 0.10; Bereiche mit den Startwerten aus Konzept 5.2 (15 h Licht, nutzbare Höhe 45, 20, 15, 15 cm); keine gemessene Wassertemperatur. Die Phase am Umsetztag folgt dem Alter nach den typischen Dauern aus W0, ohne bestätigte Phasen. «nicht geprüft» nennt die Zeilen von R3.2, für die in W0 ein Stammwert fehlt; sie werten nicht ab (Fachregeln R3.4).

Codes: P1 Systemeignung, P2 Restbreite pH oder EC, P3 freies Loch, P4 Licht und Schossen, P5 Höhe, P6 Wassertemperatur, P7 Pythium, P8 Kulturdauer gegen Leitkultur, P9 Beschattung, P10 EC-Mitte, P11 Liter je Pflanze.

## 1 Sollbereiche der Arten der ersten Runde

| Art | Phase | pH | EC (mS/cm) | Wasser (°C) | Licht max. (h) | Herkunft pH / EC |
|---|---|---|---|---|---|---|
| Tomate | Anzucht | 5.3 bis 5.7 | 0.4 bis 1.3 | 18 bis 24 | 16 | Art / Art |
| Tomate | Wachstum | 5.8 bis 6.2 | 1.2 bis 1.4 | 18 bis 24 | 16 | Art / Art |
| Tomate | Blüte | 5.8 bis 6.2 | 2.0 bis 2.5 | 18 bis 24 | 16 | Art / Art |
| Tomate | Fruchtbildung und Reife | 5.8 bis 6.2 | 2.0 bis 2.5 | 18 bis 24 | 16 | Art / Art |
| Chili | Anzucht | 5.5 bis 6.0 | 0.5 bis 1.0 | 18 bis 24 | 16 | Art / Art |
| Chili | Wachstum | 5.5 bis 6.0 | 0.8 bis 1.8 | 18 bis 24 | 16 | Art / Art |
| Chili | Blüte | 5.5 bis 6.0 | 1.8 bis 2.2 | 18 bis 24 | 16 | Art / Art |
| Chili | Fruchtbildung und Reife | 5.5 bis 6.0 | 1.8 bis 2.2 | 18 bis 24 | 16 | Art / Art |
| Basilikum | Anzucht | 5.5 bis 6.5 | 0.4 bis 0.8 | 18 bis 22 | – | Art / Art |
| Basilikum | Wachstum | 5.5 bis 6.0 | 1.0 bis 1.6 | 18 bis 24 | 16 | Art / Art |
| Pak Choi | Anzucht | 6.0 bis 7.0 | 1.0 bis 1.4 | 18 bis 22 | 16 | Art / Art |
| Pak Choi | Wachstum | 5.5 bis 6.5 | 1.5 bis 2.0 | 18 bis 22 | 16 | Art / Art |
| Petersilie | Anzucht | 5.5 bis 6.0 | 0.4 bis 0.8 | 18 bis 22 | 16 | Art / Art |
| Petersilie | Wachstum | 5.5 bis 6.0 | 1.0 bis 1.3 | 18 bis 22 | – | Art / Art |
| Schnittlauch | Anzucht | 5.5 bis 6.5 | 0.4 bis 0.8 | – | 16 | Art / Art |
| Schnittlauch | Wachstum | 5.5 bis 6.0 | 1.0 bis 1.3 | 18 bis 22 | 16 | Art / Art |
| Salat | Anzucht | 5.5 bis 6.5 | 0.5 bis 1.0 | 18 bis 22 | 16 | Art / Art |
| Salat | Wachstum | 5.6 bis 6.0 | 1.2 bis 1.5 | 18 bis 22 | 16 | Art / Art |
| Nüsslisalat | Anzucht | 5.8 bis 6.2 | 1.2 bis 1.6 | – | – | Art / Art |
| Nüsslisalat | Wachstum | 5.6 bis 6.0 | 1.2 bis 1.6 | 16 bis 25 | – | Art / Art |
| Spinat | Anzucht | 6.0 bis 7.0 | 1.6 bis 1.8 | – | – | Art / Art |
| Spinat | Wachstum | 6.0 bis 7.0 | 1.4 bis 2.0 | 20 bis 25 | 14 | Art / Art |

## 2 Mix je Gefäss nach Konzept 5.5

Jede Kultur wird gegen alle übrigen Töpfe ihres Gefässes gerechnet, nach der Topfzahl aus Konzept 5.5 und auch gegen die der eigenen Art. Zeile «Umsetztag»: wie die App beim Säen, am geplanten Umsetztag aus Konzept 14.1, jede Pflanze in der Phase ihres Alters an diesem Tag (Wachstum ab Keimung + Anzucht nach den typischen Dauern in W0, davor Anzucht). Zeile «später»: alle im Wachstum, bei Fruchtgemüse auch Blüte und Fruchtbildung (A, unabhängig vom Datum). Direktsaat (3.1 bis 3.3) zählt in der App immer im Wachstum. (A) Der Kandidat gilt als zuletzt gesät, und die übrigen Töpfe des eigenen Satzes zählen mit; die App zählt sie beim Säen erst ab dem nächsten Satz, bei Basilikum und Pak Choi nennt sie deshalb einen anderen Zielbereich im Text, die Einstufung bleibt gleich.

| Gefäss | Kultur (Töpfe) | Zeitpunkt und Phase | Urteil | Gemeinsamer Bereich pH | Gemeinsamer Bereich EC | nicht geprüft |
|---|---|---|---|---|---|---|
| 1.1 | Tomate (4) | Umsetztag 22.1. (Tag 21, Wachstum ab Tag 29): Anzucht | **Empfohlen** · passt: pH 5.3 bis 5.7, EC 0.4 bis 1.3 | 5.3 bis 5.7 | 0.4 bis 1.3 | P5, P7, P8, P9 |
| 1.1 | Tomate (4) | später: Wachstum | **Nicht empfohlen** · EC bleibt 1.2 bis 1.4, schmaler als 0.3 | 5.8 bis 6.2 | 1.2 bis 1.4 | P5, P7, P8, P9 |
| 1.1 | Tomate (4) | später: Blüte | **Empfohlen** · passt: pH 5.8 bis 6.2, EC 2.0 bis 2.5 | 5.8 bis 6.2 | 2.0 bis 2.5 | P5, P7, P8, P9 |
| 1.1 | Tomate (4) | später: Fruchtbildung und Reife | **Empfohlen** · passt: pH 5.8 bis 6.2, EC 2.0 bis 2.5 | 5.8 bis 6.2 | 2.0 bis 2.5 | P5, P7, P8, P9 |
| 1.2 | Chili (4) | Umsetztag 22.1. (Tag 21, Wachstum ab Tag 22): Anzucht | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 0.5 bis 1.0 | 5.5 bis 6.0 | 0.5 bis 1.0 | P5, P7, P8, P9 |
| 1.2 | Chili (4) | später: Wachstum | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 0.8 bis 1.8 | 5.5 bis 6.0 | 0.8 bis 1.8 | P5, P7, P8, P9 |
| 1.2 | Chili (4) | später: Blüte | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 1.8 bis 2.2 | 5.5 bis 6.0 | 1.8 bis 2.2 | P5, P7, P8, P9 |
| 1.2 | Chili (4) | später: Fruchtbildung und Reife | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 1.8 bis 2.2 | 5.5 bis 6.0 | 1.8 bis 2.2 | P5, P7, P8, P9 |
| 2.1 | Basilikum (3) | Umsetztag 24.2. (Tag 20, Wachstum ab Tag 27): Anzucht; Pak Choi Wachstum | **Nicht empfohlen** · EC: keine Schnittmenge mit 1.5 bis 0.8 | 5.5 bis 6.5 | leer | P4, P8 |
| 2.1 | Basilikum (3) | später: Wachstum | **Nicht empfohlen** · EC bleibt 1.5 bis 1.6, schmaler als 0.3 | 5.5 bis 6.0 | 1.5 bis 1.6 | P8 |
| 2.1 | Pak Choi (3) | Umsetztag 18.2. (Tag 14, Wachstum ab Tag 19): Anzucht; Basilikum Anzucht | **Nicht empfohlen** · EC: keine Schnittmenge mit 1.0 bis 0.8 · zu hoch für Ebene 2 (20 cm) | 6.0 bis 6.5 | leer | P7, P8 |
| 2.1 | Pak Choi (3) | später: Wachstum | **Nicht empfohlen** · EC bleibt 1.5 bis 1.6, schmaler als 0.3 · zu hoch für Ebene 2 (20 cm) | 5.5 bis 6.0 | 1.5 bis 1.6 | P7, P8 |
| 2.2 | Petersilie (1) | Umsetztag 5.2. (Tag 35, Wachstum ab Tag 21): Wachstum; Schnittlauch Wachstum | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 1.0 bis 1.3 | 5.5 bis 6.0 | 1.0 bis 1.3 | P4, P7, P8 |
| 2.2 | Schnittlauch (1) | Umsetztag 29.1. (Tag 28, Wachstum ab Tag 31): Anzucht; Petersilie Wachstum | **Nicht empfohlen** · EC: keine Schnittmenge mit 1.0 bis 1.3 | 5.5 bis 6.0 | leer | P1, P6, P7, P8 |
| 2.2 | Schnittlauch (1) | später: Wachstum | **Empfohlen** · passt: pH 5.5 bis 6.0, EC 1.0 bis 1.3 | 5.5 bis 6.0 | 1.0 bis 1.3 | P1, P7, P8 |
| 2.3 | Schnittsalat (Lollo Rossa, Eissalat, Eichblatt) (6) | Umsetztag 15.1. (Tag 14, Wachstum ab Tag 12): Wachstum | **Empfohlen** · passt: pH 5.6 bis 6.0, EC 1.2 bis 1.5 | 5.6 bis 6.0 | 1.2 bis 1.5 | P7 |
| 3.1 | Nüsslisalat (8) | Direktsaat: Wachstum | **Nicht empfohlen** · zu hoch für Ebene 3 (15 cm) | 5.6 bis 6.0 | 1.2 bis 1.6 | P4, P7, P11 |
| 3.2 | Spinat Babyleaf (6) | Direktsaat: Wachstum | **Empfohlen** · passt: pH 6.0 bis 7.0, EC 1.4 bis 2.0 | 6.0 bis 7.0 | 1.4 bis 2.0 | P11 |
| 3.3 | Babyleaf-Mischung (8) | Direktsaat: Wachstum | **Möglich** · zu wenig Liter je Pflanze | 5.6 bis 6.0 | 1.2 bis 1.5 | P7 |

## 3 Matrix Art gegen Art

Zeile: Kultur, die dazukommt. Spalte: Kultur, die schon im Gefäss steht (Leitkultur). Gerechnet in einem DWC-Gefäss ohne Angaben zu Bereich und Systemeignung, also nur die Zeilen, die vom Paar abhängen (P2, P6, P7, P8, P10). E = Empfohlen, M = Möglich, N = Nicht empfohlen, mit den Codes der Gründe.

### Phase Anzucht (nur zum Vergleich; im Zielgefäss bewertet die App ab Wachstum)

| dazu ↓ / steht → | Salat | Nüsslisalat | Tomate | Chili | Pak Choi | Basilikum | Petersilie | Schnittlauch | Spinat | Mangold | Randen |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Salat (schnitt) | · | N P2 | N P2 | E | N P2 | E | E | E | N P2 | E | E |
| Nüsslisalat (kopf) | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |
| Tomate (dauerkultur_frucht) | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |
| Chili (dauerkultur_frucht) | E | N P2 | N P2 | · | N P2 | E | E | E | N P2 | E | N P2 |
| Pak Choi (kopf) | N P2 | N P2 | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |
| Basilikum (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | · | E | E | N P2 | E | M P10 |
| Petersilie (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | E | · | E | N P2 | E | N P2 |
| Schnittlauch (dauerkultur_blatt) | E | N P2 | N P2 | E | N P2 | E | E | · | N P2 | E | M P10 |
| Spinat (babyleaf) | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | · | N P2 | N P2 |
| Mangold (schnitt) | E | N P2 | N P2 | E | N P2 | E | E | E | N P2 | · | E |
| Randen (schnitt) | E | N P2 | N P2 | N P2 | N P2 | M P10 | N P2 | M P10 | N P2 | E | · |

### Phase Wachstum

| dazu ↓ / steht → | Salat | Nüsslisalat | Tomate | Chili | Pak Choi | Basilikum | Petersilie | Schnittlauch | Spinat | Mangold | Randen |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Salat (schnitt) | · | E | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | N P2 | N P2 |
| Nüsslisalat (kopf) | M P8 | · | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | E | N P2 |
| Tomate (dauerkultur_frucht) | N P2 | N P2 | · | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 | N P2 |
| Chili (dauerkultur_frucht) | E | E | N P2 | · | M P10 | E | E | E | N P2 | E | N P2 |
| Pak Choi (kopf) | N P2 | N P2 | N P2 | M P10 | · | N P2 | N P2 | N P2 | M P8 | N P2 | E |
| Basilikum (dauerkultur_blatt) | E | E | N P2 | E | N P2 | · | E | E | N P2 | E | N P2 |
| Petersilie (dauerkultur_blatt) | N P2 | N P2 | N P2 | E | N P2 | E | · | E | N P2 | N P2 | N P2 |
| Schnittlauch (dauerkultur_blatt) | N P2 | N P2 | N P2 | E | N P2 | E | E | · | N P2 | N P2 | N P2 |
| Spinat (babyleaf) | N P2 | N P2 | N P2 | N P2 | E | N P2 | N P2 | N P2 | · | N P2 | E |
| Mangold (schnitt) | N P2 | E | N P2 | E | N P2 | E | N P2 | N P2 | N P2 | · | N P2 |
| Randen (schnitt) | N P2 | N P2 | N P2 | N P2 | E | N P2 | N P2 | N P2 | E | N P2 | · |

## 4 Befunde (Lead, 28.11.2026, nach W0 Runde 15 und den Entscheiden 0036 und 0037)

Stand nach der W0-Nachrecherche Runde 15 (#290, Entscheid 0018) und Tims Antworten vom 28.11.2026 (Entscheid 0036, #292). Seit Konzept v1.13 (E36, Entscheid 0037, #302) zählt die Matrix ab der Saat der Welle 1 am 1.1.2027 statt am 7.1.: Die Termine der Welle 1 rücken um 6 Tage vor, W2 bis W6 behalten ihr Datum; die Tage ab Saat und damit alle Urteile bleiben gleich. Am Umsetztag sind 1.1, 1.2, 2.3 und 3.2 «Empfohlen», 3.3 «Möglich», 2.1 und 3.1 «Nicht empfohlen»; in 2.2 ist Petersilie «Empfohlen», Schnittlauch am 29.1. «Nicht empfohlen» und ab dem Wachstum «Empfohlen». Vor Runde 15 waren es fünf Gefässe mit «Nicht empfohlen» (1.1, 2.1, 2.2, 3.1, 3.2).

1. **2.1 Basilikum mit Pak Choi: «Nicht empfohlen», von Tim entschieden.** Am Umsetztag gibt es keine gemeinsame EC: am 18.2. stehen beide in der Anzucht (Basilikum 0.4 bis 0.8, Pak Choi 1.0 bis 1.4), am 24.2. ist Pak Choi im Wachstum (1.5 bis 2.0) und Basilikum noch in der Anzucht. Später, beide im Wachstum, bleibt nur 1.5 bis 1.6 (Basilikum 1.0 bis 1.6), schmaler als die Mindestbreite 0.3. Beide EC-Bänder tragen in W0 die Basis «unbekannt». Tim hat am 28.11.2026 entschieden, den Mix zu lassen (Entscheid 0035); bei jedem Ansatz verlangt die App den Mischentscheid nach R2.4. Neu seit Runde 15: Pak Choi trägt die Wuchshöhe 45.7 cm (Vollgrösse), die App meldet zusätzlich «zu hoch für Ebene 2 (20 cm)» (Befund 7).
2. **Systemeignung: Widerspruch zur Startbelegung behoben.** Runde 15 hat für Tomate DWC belegt (zwei Quellen der Klasse B1, eine davon ausdrücklich für Miniatur-Tomaten), für Spinat ein nicht zirkulierendes Verfahren ohne Belüftung (Klasse A, Floating in stehender Lösung ohne Ertragsverlust) und für Nüsslisalat Kratky (nur Klasse C, ein Praxisbericht). Alle drei tragen jetzt «beide»; Chili trägt «dwc» (Klasse A). Die App meldet in 1.1 nicht mehr «nicht für DWC» und in 3.1 und 3.2 nicht mehr «nicht für Kratky». Für Schnittlauch fehlt der Wert weiter (nicht geprüft, wertet nicht ab). Zur Kenntnis für Tim: Nüsslisalat in «Kratky belüftet» stützt sich nur auf Klasse C; die Quelle setzt am Tag 16 ins Glas um und wechselt die Lösung einmal, 3.1 sät direkt mit einem Ansatz je Satz.
3. **Tomate in 1.1: am Umsetztag «Empfohlen», im Wachstum bleibt die EC zu schmal.** Der pH der Anzucht war 5.6 bis 5.8; die Fundstelle belegte nur das einmalige Tränken der Steinwollblöcke. Runde 15 hat ihn durch 5.3 bis 5.7 ersetzt (Klasse A, Einzelwert 5.5 für Sämlinge in 2-cm-Schwämmen unter LED, Regel E1). Damit ist 1.1 am Umsetztag 22.1. «Empfohlen». Im Wachstum bleibt die EC 1.2 bis 1.4 (Klasse A, 0.2 breit): Keine geprüfte Quelle nennt eine breitere Spanne, die App meldet weiter «EC bleibt 1.2 bis 1.4, schmaler als 0.3» und verlangt bei jedem Ansatz im Wachstum den Mischentscheid nach R2.4. Tim hat am 28.11.2026 entschieden, den Wert zu lassen (Entscheid 0036); ein eigener Wert 1.0 bis 1.4 aus einem Einzelwert der Klasse B1 wäre eine Abweichung von Konzept 9.3 Regel 1 gewesen.
4. **2.2 Petersilie mit Schnittlauch: am Umsetztag des Schnittlauchs «Nicht empfohlen».** Am 29.1. steht Schnittlauch nach W0 noch in der Anzucht (EC 0.4 bis 0.8), Petersilie zählt als reservierte Pflanze im Wachstum (1.0 bis 1.3): keine gemeinsame EC. Sind beide im Wachstum, passen pH 5.5 bis 6.0 und EC 1.0 bis 1.3. Tim kann den Umsetztag des Schnittlauchs beim Säen ab Tag 31 (1.2.) wählen, das Fenster in W0 reicht bis 12.2. (Umsetzen bis Tag 42); Konzept 14.1 nennt seit v1.13 das Fenster aus W0, 29.1. bis 12.2. (E31, E36; bis v1.12 4.2. bis 11.2.), und plant den 29.1. Beide Arten tragen seit Runde 15 eine Wuchshöhe (Petersilie 60 cm, Schnittlauch 46 cm); als geschnittene Kulturen sind sie nach Tims Entscheid vom 28.11.2026 von der Höhenregel ausgenommen (Entscheid 0036, Befund 7).
5. **Umsetzfenster vor dem Ende der Anzucht: kein Fehler in W0; Bewertung am Umsetztag von Tim bestätigt (Entscheid 0036).** Bei 5 Arten beginnt «Umsetzen ab» in W0 vor Keimung + Anzucht nach den typischen Dauern: Tomate (Umsetzen ab Tag 10, Wachstum ab Tag 29), Chili (Umsetzen ab Tag 10, Wachstum ab Tag 22), Basilikum (Umsetzen ab Tag 14, Wachstum ab Tag 27), Pak Choi (Umsetzen ab Tag 14, Wachstum ab Tag 19), Schnittlauch (Umsetzen ab Tag 28, Wachstum ab Tag 31). Runde 15 hat die Quellen nachgeprüft: Falsch gezählt (Regeln D5 und D8) war kein Wert. Das Umsetzfenster stammt aus Quellen, die früh aus dem kleinen Würfel umsetzen, die Anzuchtdauer aus Quellen mit grosser Jungpflanze; Konzept 5.8 setzt in der Phase Anzucht um. Die neu gefundenen Quellen der Klassen A und B1 setzen nach 35 bis 42 Tagen um (4 bis 8 echte Blätter, zu gross für die Station mit 15 cm). Geändert ist nur «Umsetzen bis», wo der Wert den Zweck der Regel D8 verfehlte oder fehlte: Tomate und Chili Tag 42 (vorher 16 und 20, also vor dem Ende der Anzucht; die App hätte ab Tag 23 und 27 «Umsetzen überfällig» gemeldet, Konzept 14.1 plante bis v1.12 bis Tag 35), Basilikum Tag 41 (vorher ohne Wert). «Umsetzen ab» bleibt bei allen Arten, es ist nur der Vorschlag der App, den Tag wählt Tim beim Säen. Konzept 14.1 nennt für Tomate und Chili seit v1.13 das Fenster aus W0, 11.1. bis 12.2. ab der Saat am 1.1. (E31, E36; bis v1.12 28.1. bis 11.2.), und plant den 22.1. Die Stationen 4.2 und 4.3 müssen trotzdem bis 11.2. frei sein, weil 4.2 dann für Basilikum angesetzt wird (Einzug 11. bis 14.2.). Die App bewertet diese Kulturen am Umsetztag weiter mit den Sollwerten der Anzucht (R3.1). Tim hat am 28.11.2026 entschieden, dass das so bleibt (Entscheid 0036); R3.1 wird nicht geändert.
6. **1.2, 2.3 und 3.2 sind «Empfohlen», 3.3 «Möglich».** Chili in 1.2 hat Reserve (EC-Breite mindestens 0.4). In 2.3 (Salat, EC 1.2 bis 1.5) ist die Restbreite EC genau die Mindestbreite 0.3 ohne Reserve; liegt u_EC aus der Geräteprüfung über 0.15, wird es zum Konfliktfall (Konzept, Risiko u_EC). 3.3 (Babyleaf-Mischung) passt in der EC ebenfalls genau mit 0.3, ist aber neu «Möglich»: Salat trägt seit Runde 15 den Wasserbedarf 5.7 l je Pflanze über die Kultur (Klasse B1, Salatkopf im nicht zirkulierenden Verfahren), 3.3 bietet 0.875 l je Topf, die App meldet «zu wenig Liter je Pflanze». Der Wert gilt für einen Salatkopf, Babyleaf wird nach drei bis vier Wochen geerntet; Tim hat am 28.11.2026 entschieden, dass der Hinweis so bleibt (Entscheid 0036).
7. **Höhenregel: Nüsslisalat in 3.1 und Pak Choi in 2.1 «zu hoch», geschnittene Kulturen ausgenommen.** W0 trägt jetzt die Wuchshöhe von neun Arten. Die Passung rechnet Wuchshöhe plus 10 cm Reserve gegen die nutzbare Höhe der Ebene (R3.3; Reserve und Höhen 45, 20, 15, 15 cm sind Annahmen bis zur Messwoche). Befreit sind Babyleaf, Schnitt, Dauerkultur Blatt mit Höhenbegrenzung und hängende Sorten. Tim hat am 28.11.2026 entschieden, geschnittene Kulturen auszunehmen (Entscheid 0036): Petersilie (60 cm) und Schnittlauch (46 cm) tragen in W0 jetzt wie Basilikum die Höhenbegrenzung, 2.2 ist nicht mehr «zu hoch». Es bleiben zwei Kulturen, die nicht geschnitten werden: Nüsslisalat in 3.1 (Kopf, Erntehöhe der Rosetten 7.6 cm, mit Reserve 17.6 cm gegen 15 cm) und Pak Choi in 2.1 (Kopf, Vollgrösse 45.7 cm; Misome ist eine Minisorte ohne Katalogwert). Auf Ebene 3 lässt die Regel ungeschnittene Pflanzen nur bis 5 cm zu, auf Ebene 2 bis 10 cm. Tim ändert die Belegung nicht; die App empfiehlt und sperrt nicht. Die Reserve und die nutzbaren Höhen werden in der Messwoche 1. bis 7.1.2027 nachgemessen. Für Tomate und Chili führt W0 keinen Artwert (A): Die Höhe ist dort ein Sortenmerkmal, die geprüften Quellen nennen Trieblängen von 2 bis 4 m aus der Hochdrahtkultur, und ein Artwert würde jede Sorte ohne Katalogwert als «zu hoch» einstufen; aus dem Katalog stammen 30 cm für Vilma F1 und Basket of Fire F1 und die Wuchsform «hängend» für Tumbling Tom und Ampelo Gelb F1, die übrigen Sorten in 1.1 und 1.2 bleiben in der Höhe nicht geprüft.
8. **Weiter fehlende Stammwerte:** Pythium (P7) fehlt bei allen Arten ausser Basilikum, Spinat und Mangold, «Kulturdauer typisch» (P8) bei Tomate, Chili, Basilikum, Petersilie, Schnittlauch, Mangold und Randen, der Wasserbedarf je Pflanze (P11) bei Nüsslisalat und Spinat, die Wuchshöhe der meisten Sorten. Runde 15 fand dafür keine geprüfte Quelle (Liste in `data/wissensbasis/kandidaten/berichte/lead_entscheide_runde-15.md`); diese Zeilen werten nicht ab.

