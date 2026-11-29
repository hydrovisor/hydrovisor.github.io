# Risikoregister

Stand 1.11.2026 · Grundlage Konzept v1.2 Kapitel 13.6 · Durchsicht wöchentlich 10 Minuten (Montag, mit dem Statuskommentar der Woche); jede Durchsicht ergänzt unten eine Zeile im Protokoll. Status: ruhend (Auslöser nicht erreicht), beobachten, eingetreten.

| Nr. | Risiko | Auslöser | Massnahme | Status |
|---|---|---|---|---|
| RR1 | Subagents oder Agent Teams instabil | mehr als 2 abgebrochene Sitzungen pro Woche oder im Mittel mehr als 2 Nachbesserungsrunden | Rollen vereinfachen, Pakete kleiner schneiden | ruhend |
| RR2 | Kontingent erschöpft | mehr als 70 % des Wochenkontingents bis Mittwoch | Rückfallreihenfolge E-16 (Lead Routine auf Sonnet 5.5, dann Testentwickler, dann Denkstufen); W0 höchstens 30 % des Kontingents; Kern-Pakete nur zu Fensterbeginn mit mindestens 50 % frei | eingetreten (Woche bis 10.11.: 94 % am Sonntag 8.11.); über 95 % beginnt kein neues Paket (Entscheid 0011), Halt bis zum Reset; Wochen 47 und 48 sind Bedingung des Prüfpunkts (höchstens 80 %, `pruefpunkt_2026-11-30.md`) |
| RR3 | Modellwechsel oder Abkündigung | keiner | Modell-IDs nur in `.claude/agents/`, Wechsel nur an Meilensteinen; API-Parameter vor dem Einsatz an der Dokumentation geprüft (I0-09) | ruhend |
| RR4 | Tim fällt aus (besonders 1. bis 15.1.) | keiner | Papierprozess, Nacherfassung, Vertretungsblatt (I1b-07), Aussaat entkoppelt | ruhend |
| RR5 | Hardware verspätet oder defekt | Hardware-Vollständigkeit nicht bis 15.11. geprüft oder Wareneingang nicht bis 30.11. | Ersatzbestellung sofort, Lieferung bis spätestens 1.1.; sonst Minimal-Regal mit Ebene 4 und 3.1 | beobachten (Termine 15.11., 30.11.) |
| RR6 | Keimversagen oder Pflanzenausfall | Keimrate unter 0.5 in einem Satz | Reservesorte, 20 % Saatreserve, Folgesatz nach 2 Wochen, Keimtemperatur prüfen | ruhend |
| RR7 | Fehler im KI-Code bleiben unentdeckt | keiner | Referenzdatei, AK-Abdeckung, Mutationstest, Prüfer mit Plan-Code-Abgleich | ruhend |
| RR8 | Kosten ohne Dach | Monatsrechnung über dem Dach | Kostendach: Supabase Pro mit `hydrovisor` und `hydrovisor-dev` rund 35 USD pro Monat (Entscheid W4); Claude API im Arbeitsbereich «hydrovisor» der Claude Console mit Ausgabenlimit 15 USD pro Monat (Kosten je Tüte unter 0.05 USD, höchstens 30 Aufrufe pro Tag); Resend Gratisstufe; Cloudflare Pages und GitHub Pages kostenlos; Claude-Abo nach Tims Vertrag | beobachten |
| RR9 | Referent verlangt Änderungen | Rückmeldung nach der Freigabe | am 31.10. als Freigabe ohne Änderungen eingetreten (Z3, E5); Umfang in der ersten Woche anpassen | eingetreten, erledigt |
| RR10 | Testbetrieb liefert zu wenig Daten | erste Aussaat nach 20.1. oder M1 nach 31.1. | Kapitel 6 der Arbeit auf Messgüte, Rechnergüte, Termintreue, EK6 umstellen (14.4) | ruhend |
| RR11 | Fehldosis, Kalibrierfehler, falscher Sollwert | Endmessung über ECSoll_ist + 0.3; Frischwasser ausserhalb 0.2 bis 1.0; Validator-Konflikt | harte Grenzen R4.4, Gegenprobe, Validator; Rücksetzablauf R4.7 | ruhend |
| RR12 | Strom-, Pumpen-, Lüfterausfall; Hitze | Melder, Kurzprüfung, Wassertemperatur | Checkliste «Nach Stromausfall», Wärmesperre, «Wärme prüfen» | ruhend |
| RR13 | Z3 verdichtet zu stark (Tims Stunden, Kontingent, Planfreigaben während der Reise) | Prüfpunkt 30.11. verfehlt; später Ist-Zeit über 120 % in zwei Wochen in Folge | Rückfall auf Z2 am 30.11.; danach Streichreihenfolge (13.5); Abnahmen an zwei festen Tagen je Woche bündeln | beobachten (Prüfpunkt 30.11.: Bedingungen 1, 2 und 5 erfüllt, 3, 4 und 6 offen, siehe `pruefpunkt_2026-11-30.md`) |
| RR14 | Testdaten setzen Fälligkeiten zurück | pH-Kontrollen der Schreibprobe (`datenart = test`, echtes Messgerät) zählen in einer Fälligkeit | Fälligkeit R5.2 «Kalibrierung oder Kontrolle + 7» und jede Regel auf `messung` filtern `datenart = echt` (8.1 Regel 7, Kommentar der Tabelle `messung`); Testfall im I1b-Plan (Prüferbefund I0-04, Sicherheit 4) | ruhend (Filter `datenart = echt` in `src/domain/aufgaben-regeln.ts` mit Unit-Tests, I1b-02 #110) |
| RR15 | Demo ohne echte Sorten | W0 in `hydrovisor-dev` geladen, `npm run demo` bricht ab («Wissen enthält andere Sorten») | Folgepaket nach der W0-Teilfreigabe: Fixtures `tests/fixtures/demo` auf echte Sorten umstellen (Plan 15 A5); bis dahin Demo nur lokal und in dev vor W0 | erledigt (13.11.: #199 stellt die Demo auf echte Sorten aus W0 um; Prüftor lädt W0 und die Demo; in `hydrovisor-dev` Demo laden nach dem scharfen W0-Seed) |
| RR16 | W0-Wissen nicht rechtzeitig im Repository | bis 15.11. kein Probelauf (Konzept 9.5 Schritt 2) unter `data/wissensbasis/`; Teilfreigabe nicht bis 15.12. (M0) | Seed-Konstanten vorher scharf laden (Entscheid 0017, #178; Einrichtung Punkte 1 bis 8 möglich, Anleitung Inbetriebnahme Schritt 0); W0-Lauf mit den Rollen aus `docs/input/w0_vorgehen.md` starten, Probelauf mit den acht Arten zuerst; Aussaat am 7.1. braucht mindestens `art.csv` für den Sortenstamm | erledigt (13.11.: W0 freigegeben (#188, #190, #193) und in Produktion scharf geladen, Läufe 43318210369 und 43325621271; acht Arten voll, Tomate, Schnittlauch und Nüsslisalat mit Teilfreigabe) |
| RR17 | Eine Kultur steht am 31.3.2027 noch im Regal oder Kapitel 6 der Arbeit hat zu wenig Daten (Konzept v1.14, 13.6, E39; Entscheid 0040: Umzug, Abgabe Ende Februar) | Satz mit erwarteter Ernte nach dem 31.3.; Probeauswertung 7.2. zeigt Lücken | keine Aussaat, deren erste Ernte nach W0 nach dem 31.3. liegt (W5 nur Babyleaf, kein Zusatztermin, keine W6); am 31.3. alle Pflanzungen beenden und Gefässe leeren; Lücken bis 21.2. schliessen, sonst verkürzte Auswertung (14.4) | beobachten (ab 7.2.) |

## Protokoll der Durchsichten

| Datum | Änderung |
|---|---|
| 1.11.2026 | Register aus Konzept 13.6 angelegt; Kostendach RR8 nach Entscheid W4 |
| 1.11.2026 | RR8: Ausgabenlimit 15 USD pro Monat im Arbeitsbereich «hydrovisor» (von Tim eingerichtet) |
| 3.11.2026 | RR15 Demo ohne echte Sorten (I0-10, Prüferbefund 2) |
| 8.11.2026 | Durchsicht der Woche (vorgezogen vom Montag 9.11.): RR2 eingetreten (Kontingent 94 %); RR13 Prüfpunkt vorbereitet (`pruefpunkt_2026-11-30.md`, `data/eval/tueten_referenz.csv` fehlt noch); RR14 ruhend (Filter umgesetzt); RR15 unverändert (W0 nicht in dev); RR5 Termine 15.11. und 30.11. bei Tim |
| 12.11.2026 | RR16 neu: W0-Wissen fehlt im Repository (Befund beim Durchspielen der Inbetriebnahme, #174) |
| 13.11.2026 | RR16 erledigt (W0 in Produktion, #190, #193); RR15 beobachten (Auslöser W0 in dev noch nicht eingetreten; Folgepaket Demo-Fixtures) |
| 13.11.2026 | RR15 erledigt mit #199 (Demo auf echten Sorten, Entscheid 0020) |
| 22.11.2026 | RR13: vorgezogene Zwischenprognose zum Prüfpunkt 30.11. (#268, `pruefpunkt_2026-11-30.md`): Bedingungen 1, 2, 5 erfüllt, 3 hält bisher (65 %, Fable 80 %), 4 offen (Tims Novemberstunden), 6 nicht erfüllt (`data/eval/tueten_referenz.csv` fehlt, Tims Handgriff); Prüfpunkt deshalb nicht vorgezogen, Entscheid am 30.11. |
| 28.11.2026 | RR13: Bedingung 4 erfüllt (Tim 50 h, 104 %), Bedingung 6 erfüllt (`data/eval/tueten_referenz.csv` mit Hash, #273, Entscheid 0031); Bedingung 3 hält bisher (KW 48 bei 2 %); Entscheid am 30.11. |
| 28.11.2026 | RR13 Prüfpunkt 30.11. vorgezogen abgeschlossen (#275): **Z3 bleibt**, alle sechs Bedingungen erfüllt (Bedingung 3 mit der Annahme (A) zur Fable-Teilgrenze, von Tim bestätigt); M0-Zwischenprognose in `m0_2026-12-15.md` (5 von 10 erfüllt); Abgleich Belegungsplan mit drei Entscheiden für Tim (`belegungsplan_abgleich_2026-11-28.md`) |
| 29.11.2026 | RR17 neu mit Konzept v1.14 (#317, Entscheid 0040): Abgabe Ende Februar mit Stichtag 21.2., letzter Tag mit Pflanzen 31.3.; die Nummer RR14 der Konzeptfassung ist im Register schon vergeben und heisst hier wie im Konzept RR17. |
