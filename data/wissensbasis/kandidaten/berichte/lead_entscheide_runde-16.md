# Lead-Entscheide W0 Runde 16 (Entscheid 0018, Issue #295)
Stand 28.11.2026. Erzeugt aus den Kandidatendateien (Spalte `notiz_tim` der freigegebenen Zeilen). Werkzeug: `scripts/w0/lead_entscheide_runde16.py` mit `scripts/w0/w0lib.py`, Bericht `scripts/w0/berichte.py`.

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
| `pw.valerianella_locusta.wachstum.wassertemp` | 16/20/25 | hortsci-valerianella-wurzeltemperatur-2011 (A) | eigener Wert aus pw.valerianella_locusta.wachstum.wassertemp#1: Runde 16 (#295), (A) Regel D3 aus dem Einzelwert 20 °C (Klasse A, Floating, beste von 15, 20 und 25 °C): 16 bis 25, typ 20; ersetzt für den Nüsslisalat den Standard 22 bis 24 (B1, allgemein), dessen Untergrenze über dem gemessenen Optimum liegt; die Obergrenze 25 ist die Stufe mit Stress in der Quelle, die feste Warnung «über 24 °C» (Konzept 5.7) greift davor (Fachkritik P1 bis P5) |

Dazu 0 Kulturgruppen-Mindestzeilen (V13) als Kopie der neuen Art-Zeilen der Leitkultur bzw. mit «(A) andere Art».

## Prüfaufträge des Nüsslisalats nach Runde 16 (R1.4)

Abfrage lokal nach `supabase db reset` und Seed auf `origin/main` 7492e36: `v_sollwert` liefert für «Dunkelgrüner vollherziger 2» sechs Zeilen der Klasse D, `v_vollstaendigkeit` zählt vier Prüfaufträge. `bluete.ph` und `fruchtbildung_reife.ph` kommen aus dem Standardprofil ohne Phasenfilter; beide Phasen sind auf Ebene Art `entfaellt` (freigegeben 12.11.2026, R1.1) und zählen nicht.

| Grösse | Ergebnis | Grund |
|---|---|---|
| `wachstum.wassertemp` | **geschlossen**: 16 bis 25 °C, typ 20 (Klasse A, Regel D3) | HortScience 46(12) 2011, Floating mit belüfteter Lösung, 20 °C beste von drei Stufen (Lesekopie, journals.ashs.org für Abrufe gesperrt) |
| `anzucht.bbch` | **bleibt** Kulturgruppe 10 bis 13 (Klasse D) | einziger Beleg des Anzucht-Endes ist ein Garten-Merkblatt (USU 2022, «4–6 mature leaves» beim Auspflanzen); nach `ablauf.md` Annahme 2 zählt für BBCH nur die Monografie oder eine hydroponische Quelle; methodisch verworfen |
| `anzucht.wechselmerkmal` | **bleibt** Kulturgruppe (Klasse D) | derselbe Satz der USU-Quelle, methodisch verworfen; keine hydroponische Quelle nennt den Zustand beim Umsetzen (Plants 2023 nur «After 22 days») |
| `wachstum.bbch` | **bleibt** Kulturgruppe 14 bis 49 (Klasse D) | geprüft nur «8-10 leaves» als Erntezustand (Klasse C, gelesene Angabe); keine Ableitungsregel macht aus einer Blattzahl einen Code, und ohne Anzucht-Ende auf Ebene Art fehlt der Beginn; die Blattpaare aus Plants 2023 sind eine Literaturangabe der Einleitung (verworfen) |

Prüfauftrag im Testbetrieb: Zustand der Nüsslisalat-Sämlinge in 3.1 (Blattzahl beim Wechsel der Phasen) und bei der Ernte beobachten; daraus entsteht nach Datenschluss eine Zeile der Klasse C mit Vermerk «Testbetrieb» (Konzept 9.1) oder die Suche nach einer neuen Quelle.

Hinweis zum Auftrag: `auftrag_runde-16.md` und die Recherche haben `ablauf.md` Annahme 2 zu weit gelesen (auch nicht hydroponische Quellen für Wechselmerkmale). Annahme 2 lässt nur die BBCH-Monografie oder eine hydroponische Quelle zu; die Methodenprüfung hat das richtig gestellt und die USU-Quelle verworfen. An den freigegebenen Daten ändert das nichts (Prüfer Runde 1, Befund 2).

Beobachtung für den Testbetrieb (Prüfer Runde 1, Befund 6): Die Obergrenze 25 °C ist die Stressstufe der Quelle; die App bewertet 25 °C beim Nüsslisalat noch als im Bereich, die feste Warnung «über 24 °C» (Konzept 5.7) greift davor. Das Optimum der Quelle gilt bei 20 °C Lufttemperatur, die die Anlage nicht misst.
