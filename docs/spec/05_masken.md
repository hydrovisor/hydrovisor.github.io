# 05 Masken

Stand 1.11.2026 · Auftrag 2 «Spezifikation» · Grundlage: Konzept v1.2 Kapitel 6 und 10, Use Cases Fassung 4 (Bedienmuster U1 bis U14), `design-system/`. (A) = Annahme dieser Spezifikation. Nachgeführt am 14.11.2026 auf Konzept v1.7 (von Tim am 14.11.2026 bestätigt; E12: Leiste unten, Anlagen, Mehr, Saatgut, Säen nach Gemüse, Deckelwahl nach Box; Entscheide 0021, 0023, 0025) und auf Konzept v1.8 (E16: Erntekalender, Leiste mit Ernte, Säen in Saatgut; Entscheid 0026, Plan 232).

## 1 Grundsätze

- **Zwei Kontexte (Konzept 6.3).** Regal: Heute, Rundgang, Gefäss, Messen, Ansatz, Säen, Keimung, Umsetzen, Pflanze, Gefäss prüfen, Erntekalender; Dichte «regal» (`data-density="regal"`), keine Systemtastatur, keine Wischgesten. Schreibtisch: Anmeldung, Anlage, Vorlagen, Gefäss erfassen, Saatgut (bisher Sorten), Etiketten, Einstellungen, Info, Druckansichten; Standarddichte (48 dp), Systemtastatur erlaubt.
- **Leiste unten (Konzept 6.3, Entscheide 0025 und 0026, Baustein `Tabbar`).** Fünf feste Ziele Heute (`#/`), Anlagen (`#/anlagen`), Ernte (`#/ernte`, Symbol Weizenähre, seit v1.8 statt Säen), Saatgut (`#/saatgut`, `#/sorten` leitet weiter) und Mehr (`#/mehr`); je Ziel 68 dp, Symbol und Wort, aktives Ziel mit Balken, Pille und fetter Schrift. Sichtbar nur auf diesen fünf Hauptseiten und in Säen Schritt 1 mit «Saatgut» als aktivem Ziel (Saatgut nicht in «Tüte erfassen» und «Fotos nachtragen»); «Säen» steht als oberste Taste in «Saatgut»; in Abläufen und auf Unterseiten fehlt sie, dort führen «Zurück» und «Zu Heute» heraus. Feste Füsse einer Hauptseite stehen über der Leiste (`bottom: var(--hv-leiste-hoehe)`).
- **Jeder Ablauf geht vollständig ab Heute.** Nur Antippen als Pflichtgeste. Status nie nur über Farbe (StatusBadge mit Wort und Symbol). Thema nach `einstellung.thema`, Standard «Hell».
- **Zahlen** nach de-CH mit Dezimalpunkt, Tabellenziffern (`hv-num`); Einheit klein daneben; Bereiche «5.8–6.3»; Statuswörter fix: «Im grünen Bereich», «Knapp daneben», «Ausserhalb», Kennzeichen «veraltet», «unsicher».
- **Schutz vor Fehltipps (U13):** Prellfilter 80 ms im Ziffernblock, Sperre 400 ms nur für Aktionsknöpfe (Speichern, Ja, Erledigt, Morgen); während des Speicherns und 400 ms danach steht die Ansicht still, Karten und Tasten, die danach verschwinden oder wechseln, bleiben so lange stehen (Erntekarte seit UX4, Phasenkarten und Umsetzen seit RB1 #241; Konzept v1.9, E21); Rückgängig bis zur nächsten Handlung, mindestens 10 s, immer unten über der Hauptaktion (U4).
- **Nach dem Speichern (seit UX2, #224; Konzept v1.9, E20):** Die Meldezeile (Baustein `Meldezeile`) steht fest über der Hauptaktion mit «Rückgängig machen» bis zur nächsten Handlung; die Haupttaste «Nächste Aufgabe» führt zur nächsten fälligen Aufgabe (eine seit dem Öffnen am selben Ort entstandene Aufgabe geht vor). In Messen verdrängt kein Banner «Zu Heute» mehr die Ergebniszone (Abweichung von Plan 12).
- **Viewports:** Referenz 360 × 640 dp und Honor-Viewport (Default 360 × 780 dp bis zum Gerätetest). CSS-Pixel entsprechen in Chrome auf Android den dp.

## 2 Bausteine

| Baustein | Stand im Design System | Verwendung |
|---|---|---|
| Logo, Button, Card, StatusBadge, Notice, TextField | vorhanden (`bundle.css`) | überall; Button `primary` höchstens einmal je Maske |
| Gauge | vorhanden; **nicht** `tolerance` und `gaugeStatus` verwenden, Status kommt aus R10 (Beipackzettel Abschnitt 4) | Pflanzenansicht, Verlauf |
| Label, LabelSheet | vorhanden mit 70 × 42 mm; Nachführung auf 70 × 42.3 mm, 4 mm, 32 mm im Design-System-Paket (E6) | Etiketten |
| **Dichte «regal»** (neu) | Tokens `size-touch-regal` 68 dp, `value-regal` 40 sp, `status-regal` 28 sp, `text-regal` 21 sp, `icon-status-regal` 32 dp | alle Regal-Masken |
| **NumPad** (neu) | Ziffernblock 4 × 4, Tasten 68 dp hoch, Abstand 8 dp, Prellfilter 80 ms, ± in 0.1-Schritten, «leeren» oben rechts, Rücktaste unten rechts (E-F4-5), jede Ziffer gross wiederholt | Messen, Mengen, Kannen |
| **Tile** (neu) | Kachel für Messwert (Bezeichnung, Wert 40 sp, Statussymbol 32 dp, Trendzeile, Sollband als Spur) und für Orte der Anlagenübersicht | Messen, Anlage, Heute |
| **Checklist** (neu) | Abhakliste mit Zeilennummer, Soll-Menge und Messmittel, Haken abwählbar bis zum nächsten Schritt, Timer-Zeile mit Countdown gegen absolute Endzeit | Ansatz |
| **Notfallblatt** (neu) | Druckvorlage A4 «Stand je Gefäss» und Vertretungsblatt | Druck |
| **Tabbar** (seit v1.7) | Leiste unten mit fünf Zielen, 68 dp, Symbol und Wort; Navigationsliste `hv-navliste` für «Mehr» (Entscheid 0025) | alle Hauptseiten, Mehr |
| **Phasenbalken** (seit v1.8) | Zeitachse eines Satzes über 8 Wochen: Abschnitte je Phase mit Buchstabe K, A, W, B, F (Tokens `phase-*`), voll = bestätigt, schraffiert = Prognose, Wochenmarken, Linie «heute», Ernte-Marken mit Schere, Kennzeichen «Phase unbestätigt» und «Termine noch offen» neutral gestrichelt (Plan 232) | Erntekalender |
| **Belegungszeile** (seit v1.7) | Gefäss mit Topfpunkten belegt, reserviert, frei, Gruppen je Ebene (Paket #216) | Anlagen |
| **Deckel: Vorschau** (seit v1.7) | `DeckelVorschau`, kleines Lochbild mit Text «6 Löcher · 8 cm · Reihen 3, 3 · für Rako 40 × 30» (Entscheid 0021) | Gefäss erfassen, Gefäss ändern |
| **Tuetenfoto, Sortenzeile, Faktenliste, Kulturform, Tile «Gemüse»** (seit v1.7) | Tütenfoto mit Platzhalter «Noch kein Tütenfoto», Sortenzeile mit Tütenbild, Faktenliste, Block Kulturform mit Vorgabe und Wirkung, Kachel je Gemüse (Entscheid 0023) | Säen, Saatgut |

Die neuen Bausteine entstehen im Design-System-Paket vor I1a in `design-system/` (E6) und erst danach in der App.

## 3 Regal-Masken

### 3.1 Heute (UC8, UC0)

- **Kopf:** Logo klein, Datum (seit Konzept v1.7 ohne Kopfknöpfe «Anlage öffnen», «Säen», «Info öffnen», «Einstellungen öffnen»; diese Wege laufen über die Leiste unten, Entscheid 0025), «Letzte Erinnerung: heute 07:00 zugestellt» oder Warnung (48 h), laufende Abläufe mit Countdown («1.1 Wechsel läuft · messen ab 19:12»). Bilden 2 oder 3 Ansätze einen Wechselblock (R5.6), stehen sie im Abschnitt «Wechselblock»: oben «Nächster Schritt: 1.2 · Zeile 1 absaugen» [Weiter] (alle Timer laufen: «Alle Timer laufen · weiter ab 19:02»), darunter je Glied ein zweizeiliger Knopf nebeneinander ([Beginnen] «2.1 · noch nicht begonnen», [Fortsetzen] «2.3 Wechsel läuft · Zeile 11 · weiter ab 19:02»); auf 360 × 640 ohne Scrollen. **AK:** WB-AK4, WB-AK5.
- **Reihenfolge seit UX1 (#223; Konzept v1.9, E20):** Ortskarten zuerst, darunter die Phasenkarten, die Einrichtungs-Checkliste (eingeklappt, solange Aufgaben fällig sind) und der Push-Hinweis. Je Ort lassen sich Kurzprüfung und «Wurzeln prüfen» mit «Alles ok» bzw. «Etwas stimmt nicht» (öffnet `#/kurzpruefung/<Code>`) erledigen (UX3, #225). Die folgende Aufzählung nennt die Bereiche; massgebend für die Reihenfolge ist dieser Absatz.
- **Bereiche von oben:** Einrichtungs-Checkliste (UC0, neun Punkte, verschwindet nach Abschluss); Hinweise (neue Version, Backup älter als 8 Tage, Warteschlange älter als 24 h, Push nicht eingerichtet, «4 Ansätze heute»); Karte «Phasen nachführen (n Sätze)»; gebündelte Phasenfragen; Ortskarten in Laufweg-Reihenfolge (Anzuchtorte zuerst), «Ausserhalb» hervorgehoben ohne Umsortieren; je Aufgabe Grund («Messen und nachfüllen alle 2 Tage · zuletzt vor 3 Tagen»), Knöpfe «Erfassen», «Morgen» oder «Überspringen» nur wo erlaubt (R5.2, R5.3).
- **Hauptaktion:** «Rundgang starten (n Orte)», unten im Daumenbereich über der Leiste. Daneben sekundär «Stromausfall erfasst».
- **Leer:** «Heute nichts zu tun · nächste: Mi, Messen und nachfüllen 1.1».
- **AK:** UC8-AK9 (≤ 2 s), UC0-AK1, UC0-AK6.

### 3.2 Rundgang (UC8 → UC9 → UC7)

- Je Ebene zuerst die Kurzprüfung als Sammel-Tipp «Pumpen laufen, Licht an, Lüfter läuft» mit Ausnahmen je Gefäss (Pumpe sprudelt, Luftzone bzw. «Lösung berührt Topfboden» bei Direktsaat unter 14 Tagen, wöchentlich «Wurzeln weiss?», je Anzuchtbox «Würfel feucht»). Abweichung «Pumpe sprudelt nicht» oder «keine Luftzone» markiert die Gefässe derselben Luftpumpe (E6).
- Je Ort die Messmaske (3.4); bei fälligem Nachfüllen direkt «Wie viele Kannen?» und die Dosis je Kanne.
- Beim Ortswechsel zeigt der Kopf 1 s die Kennung bildschirmfüllend; danach die Zeile «Sonde abspülen».
- Abweichung → Halt mit Massnahme: [Am Ende] (vorgewählt) [Jetzt korrigieren].
- Abschluss: «Fertig: 13 von 13 · 11 im grünen Bereich · 2 korrigieren», je Abweichung eine Zeile mit Knopf.
- Seit UX3 (#225; Konzept v1.9, E20): Die Kurzprüfung je Ort gibt es auch ausserhalb des Rundgangs, in Heute und in der Maske Gefäss (`#/kurzpruefung/<Code>`, dieselben Punkte wie im Rundgang); «Nachfüllen Kratky» hat die eigene Route `#/nachfuellen/<Code>` mit demselben Schritt wie im Rundgang (R4.10).
- **AK:** Rundgang-AK1a bis 1c (10, 11, 13 Berührungen), AK2 bis AK5.

### 3.3 Gefäss (UC1)

- **Ohne Scrollen sichtbar (UC1-AK2):** Kopf mit Kennung sehr gross (40 sp, gleich geschrieben wie das Etikett), Betriebsart, Volumen, Prüfstatus («nicht geprüft»); Zustand: Zielbereich mit begrenzender Pflanze, letzte Messung mit Bewertung, Trendzeile und Kennzeichen, Lösungsalter («Lösung 12/14 Tage» oder «leer · bereit»), Pflanzdauer, Phase und Dosis je Komponente (EK3); Hauptknopf für die nächste fällige Handlung («Jetzt: Messen und nachfüllen», 72 dp, A).
- **Darunter (darf scrollen):** offene Aufgaben mit denselben Tasten wie in Heute (Baustein `Aufgabenzeile`, seit UX3, #225; Konzept v1.9, E20); Nebenknöpfe Nachfüllen, Wechseln, Pflanzen (68 dp); Verlauf als Zahlenreihe mit Ereignismarkern (ohne Diagramm); Deckelgrafik mit Topfkennungen, reservierten Löchern, Töpfen ausserhalb des Heimplatzes («2.3.1 auf 2.3.4»), Satz-Chips; «Wie weiter?» [Neu bepflanzen] [Lösung wechseln] [Leeren] [Gefäss ruht].
- **Stationen** zusätzlich Messen, Nachfüllen, Umsetzen; **Anzuchtbox** zeigt ihre Sätze, «Säen» und das Würfelraster «Würfelplätze · 5 × 5» (1.1 vorne links, belegte Würfel mit Marke «S1» und Sortenliste «S1 Lollo Rossa · 1.1 bis 1.4», Entscheid 0041); **W** öffnet die Messmaske.
- **AK:** UC1-AK2, AK3 (≤ 1 s), AK4.

### 3.4 Messen (UC9) mit Platzbudget

Skizze und Masse nach UC A3, Tasten 68 dp (W14):

| Element | Höhe (dp) bei 360 × 640 |
|---|---|
| Kopf (Kennung 40 sp, Kultur, Betriebsart, «x»; bei Kratky «nach einem Pumpintervall messen» bzw. «zuerst umrühren») | 48 |
| Drei Kacheln pH, EC, °C (Wert 40 sp, Statussymbol 32 dp, Trendzeile, Sollband als Spur) | 132 |
| Füllstand «über / unter ⅓» (nur Kratky, Segmentschalter) | 0 oder 48 |
| Ziffernblock 4 Reihen × 68 dp, 3 × 8 dp Abstand | 296 |
| Abstand über «Speichern» | 16 |
| «Speichern» (Hauptaktion) | 72 |
| **Summe ohne Kratky und ohne Banner** | **564** |
| Reserve für genau ein Hinweisbanner (z. B. «Kalibrierung überfällig: Werte unsicher») | 56 |

Bei Kratky ersetzt der Füllstand das Banner, wenn beide anstehen; das Banner wandert dann in die Ergebniszone (A). Bei Systemschrift 130 % wachsen nur Schriften; Kacheln und Tasten behalten ihre Höhe, Texte kürzen mit Ellipse (A, Prüfung [Gerät] UC9-AK1). Nach dem dritten Wert ersetzt die Ergebniszone den Ziffernblock: Statuswort je Wert in voller Breite, Folge und Massnahme je Betriebsart (R10.5), bei pH über Ziel der Vorschlag pH-Minus nach R4.14 mit «pH-Minus gegeben» (startet Timer 15 min). Felder starten leer; ein leeres Feld wird nicht gespeichert (U2). **AK:** UC9-AK1 bis AK13.

### 3.5 Ansatz: Rechner und Abhakliste (UC7)

- Kopf wie Messen; Zeile «Gerechnet für: 4 × Tomate Blüte, 2 reserviert Basilikum Anzucht» mit [Stimmt nicht] → Deckelgrafik.
- Rechnung: Stadium (Vorschlag, übersteuerbar), Zielbereich, Ziel-EC, Teil-Dosis-Stand («75 % bis zum Becherversuch»), Mengen je Komponente mit Messmittel («10.5 ml, 20-ml-Spritze») und Rundungsabweichung; bei Mischentscheid die drei Optionen als gleichwertige Knöpfe (R2.4).
- Abhakliste (Checklist) Zeilen 0 bis 17 nach R4.6 ohne die Zeilen 6 und 8 (Spülen als Hinweis «danach Messbecher spülen» in den Dosierzeilen Micro und Grow, Entscheid 0027, UX8 #230; Konzept v1.9, E18); jede Zeile ein Tipp; Aufzüge einzeln abhakbar; Timer-Zeilen mit Countdown; Kontroll- und Endmessung öffnen die Messmaske im Ablauf.
- Nachfüllen: «Wie viele Kannen?» als grosse Zahlknöpfe [1] … [n] plus Teilkanne in Litern über den NumPad; Dosis je Kanne.
- Block-Leiste unter dem Kopf, wenn das Gefäss Glied eines Wechselblocks ist und der nächste Schritt in einem anderen Gefäss liegt: [Weiter im Block: 2.1 · Zeile 0 …]; läuft dort ein Timer ab, gibt die Maske einmal das Timersignal (R5.6, WB-AK5).
- Bildschirm bleibt an; Rückfrage nach 2 Minuten Pause mit Zeitstempel. **AK:** UC7-AK1 bis AK15, Lösungswechsel-AK1 bis AK6.

### 3.6 Säen (UC5)

- Drei Schritte: (1) Sorte («Wie letztes Mal» zuerst; mit Zielgefäss Einstufung und höchstens zwei Gründe je Sorte, «Nicht empfohlen» eingeklappt, ab I2-4) und Kulturform; (2) Zieltöpfe in der Deckelgrafik (Löcher, Zeilenköpfe, «alle freien»; nur passende Grösse) oder «Ziel später»; (3) Anzuchtbox nach Keimart vorbelegt mit den vergebenen Würfelplätzen («Box A1 · Lichtkeimer · 1.1 bis 1.4», R6.4) oder Direktsaat, Datum, Samen je Schwamm und Schwämme als Vorschlag (R12), Hinweis Keimart, «Deckel zu» oder «abdecken», Stationsvorschau «Station am TT.MM.: frei x von 32 (5 cm), y von 8 (8 cm)» mit Warnungen (R6.1). Einmal speichern.
- **AK:** UC5-AK1 (≤ 14 Berührungen, 3 Schritte), AK13, AK15; EK2 (Pflanzvorgang ≤ 60 s).
- **Schritt 1 nach Gemüse (seit Konzept v1.7, Entscheid 0023, Paket #205):** Kacheln je Gemüse (`art.name_de`, Tile «Gemüse», zwei nebeneinander, Zahl der Sorten oder «n gewählt» mit Haken; ein Gemüse mit nur einer Sorte öffnet direkt die Sorte); Zeile «Gewählt» über den Kacheln mit allen gewählten Sorten und Kulturform; Sorten eines Gemüses mit «Alle Gemüse», gemeinsamen Angaben («Für alle 5 Sorten: Dunkelkeimer · 23–25 °C · keimt in 6–10 Tagen») und je Sorte einer Sortenzeile mit Tütenbild oder Platzhalter; Detail mit Tütenfoto, Gemüse und Kulturtyp, Sortenname, botanischem Namen, Block «Kulturform» (Vorgabe oder geändert, Bedeutung, Erntewerte; «Kulturform ändern» nur bei mehreren erlaubten Formen), Faktenliste, unten «Wählen» und «Wählen und weiter» (Abwählen im Detail). «Wie letztes Mal», Passung und «Satz duplizieren» bleiben. Die Leiste unten erscheint nur in Schritt 1.
- **Schritt 2 «Wohin?» (seit UX6, #228, Plan 228, Entscheid 0028):** Überschrift «Wohin? · Anlage <Kürzel>»; die Zielgefässe als `Choice` im Raster (zwei Spalten) mit Kennung, Urteil der Passung als Baustein `Stufe` (oder «ohne Urteil») und «n freie Löcher» (passende Grösse am Umsetzdatum der ersten Sorte), geordnet Empfohlen, Möglich, Nicht empfohlen, ohne Urteil, bei Gleichstand nach Kennung; das erste empfohlene Ziel mit freiem Loch, das weder ruht noch in Prüfung ist, ist vorgewählt (Ziel aus der Adresse und aus «Satz duplizieren» gehen vor). «Direktsaat» steht beim Deckel des gewählten Ziels, die Zeilen «<Sorte>: <Urteil> · …» unter Deckel und Taste. Mit einer Sorte heisst die Taste «Alle freien wählen und weiter» und öffnet Schritt 3; mit mehreren bleibt «Alle freien wählen». Tipperzahl mit einer Sorte: 6 ab «Säen» in Saatgut, 7 ab der Leiste. UX6-AK2, UX6-AK3.
- **Umsetzen am (seit #278, Plan 278):** In Schritt 3 hat jeder Satz mit Zieltöpfen in einer Anzucht (keine Direktsaat, nicht «Ziel später», «Umsetzen ab» bekannt) einen `Stepper` «Umsetzen am» mit dem Vorschlag Saat + «Umsetzen ab» und dem Hinweis «Vorschlag TT.MM. · spätestens TT.MM.» (letzter wählbarer Tag = Grenze Saat + «Umsetzen bis» + 7 minus 1, R6.2) bzw. «Vorschlag TT.MM. · wählbar bis TT.MM.» ohne «Umsetzen bis» (Vorschlag + 14, Plan 278 A4); − am Vorschlag und + am letzten Tag deaktiviert. Ein Tag ungleich dem Vorschlag wird als Ereignis `umsetzdatum_geaendert` am Satz (Grund `saeen`) gespeichert; Aufgabe «Umsetzen», Stationsvorschau und Erntekalender rechnen damit. Ohne Fenster bleibt die Zeile «Umsetzen ab TT.MM.». Derselbe Stepper steht in Schritt 2 für die aktive Sorte (mit mehreren Sorten Hinweis mit Sortenname); der Deckel zeigt die Zieltöpfe am gewählten Tag, damit ein Nachfolge-Topf eines Folgesatzes am Plantag wählbar ist (Plan 278 A10). Wird der Tag danach verkleinert, meldet «Säen speichern» «Topf … ist belegt». Einstufung und Rang der Passung in Schritt 3 und an der Pflanzung gelten am gewählten Tag (R3.1); Schritt 1 und die Zielliste in Schritt 2 rechnen am Vorschlag. UC5-AK17 bis AK21.
- Seit #215 zeigt Schritt 1 nur vorrätige Sorten (sonst «Alle Sorten aufgebraucht» mit «Zum Saatgut»); das Detail zeigt keinen Bestand in Korn. VR1-AK6.

### 3.7 Keimung prüfen, Umsetzen, Pflanze (UC6, UC5)

- **Keimung prüfen:** je Schwamm gekeimte Samen 0 bis n (vorbelegt), «Keimtemperatur eingehalten» ja oder nein, danach Stationsplätze antippen (vorbelegt nach R6.1). UC6-AK2, AK9, AK10.
- **Umsetzen:** «Wie geplant umsetzen» (1 Berührung plus Bestätigung) oder Zielgefäss und Loch; Optionen bei belegtem Zieltopf; Hinweise zum Topf (R6.2). UC5-AK3, AK7.
- **Pflanze:** Sorte, Kulturform, Topfkennung und Platz, «Tag x seit Saat», Phase «Tag y von min–max», Sollbereich neben Zielbereich mit Herkunft und Verlässlichkeit, nächste Phase; Aktionen Phase wechseln, Noch nicht, Problem, Teilernte und (räumlich getrennt, sekundär) Abernten, Umsetzen, Verschieben; Menü Ausfall. UC6-AK1 bis AK10.

- **Pflanze aus dem Erntekalender (seit v1.8, Plan 232):** Mit `#/pflanze/<id>?von=ernte` steht im Kopf «Zurück»; es führt nach `#/ernte/<satz>` mit derselben Auswahl. UC15-AK7.

### 3.8 Gefäss prüfen (UC3)

Schritte 1 bis 3, je ein Tipp, Bildschirm bleibt an: Scan oder Kennung tippen («Richtiges Gefäss: 2.3»), Deckel vergleichen mit Grafik («Stimmt» / «Stimmt nicht»), Topfgrösse. UC3-AK5.

### 3.9 Erntekalender (UC15, seit v1.8)

- Hauptseite «Ernte» der Leiste (`#/ernte`, Regal-Dichte, nur lesen; Entscheid 0026, Plan 232, Vorlage Mockup Variante A «Zeitachse» in `docs/plaene/232-mockup.html`). Kopf «Erntekalender» mit «Do 18.3. · n Sätze», Legende, Achse mit «heute» und den Montagen.
- Je aktivem Satz eine Zeile (Taste, 68 dp): «Art Sorte» und Ort («R-2.3», alle Anlagen), Phasenbalken über 56 Kalendertage ab Montag der laufenden Woche, Kurzzeile mit dem nächsten Ereignis («Anzucht fällig seit 14.3. · Ernte ab 5.5.»), Kennzeichen «Phase unbestätigt» bzw. «Termine noch offen». Reihenfolge: unbestätigte Wechsel zuerst, dann nach Datum, ohne Termin zuletzt, bei gleichem Datum nach Ort.
- Ein Tipp wählt den Satz (`#/ernte/<satz>`, ohne Eintrag im Verlauf) und zeigt unten das Feld «Termine des Satzes»: Kulturform, Ort, Saat, Phase mit Tag, Nächstes (Prognose mit «möglich ab», «spätestens»), Ernte («ab …», bei Mehrfachernte nächster Schnitt und Ende, fehlende Werte «Termine noch offen»); «Feld schliessen», «Pflanze öffnen». Ohne Satz: «Kein Satz aktiv. Säen findest du unter Saatgut.» mit «Saatgut öffnen».
- Termine nur aus `phasenStand()`, `phaseAm()`, `ernteStand()`, `voraussichtlichesEnde()` und `ersteErnteAb()` (`src/domain/phasen/kalender.ts`). Mehrfachernte vor dem Umsetzen und ohne Teilernte: «Ernte ab» als Prognose aus `ersteErnteAb()` (Bezug Direktsaat, Reservierung, Saat + «Umsetzen ab» oder erster Prognosetag Wachstum; Issue #254, Plan 254). **AK:** UC15-AK1 bis AK13.

## 4 Schreibtisch-Masken

| Maske | Inhalt | AK |
|---|---|---|
| Anmeldung | Logo mit Claim, E-Mail, Passwort, «Anmelden»; keine Registrierung, kein Magic Link | UC0-AK7 |
| Anlagen (seit Konzept v1.7, Entscheid 0025, Pakete #212 und #216) | Hauptseite der Leiste: Wahl «Indoor · n» oder «Outdoor · n»; je Anlage eine Karte mit «Töpfe: …» (belegt, reserviert, frei), Gruppen je Ebene von oben nach unten mit Belegungszeilen, «Anzuchtboxen» (hell vor dunkel, Raster und Inhalt je Sorte: «Anzucht hell · 5 × 5 · 4 von 25»), «Messstelle»; Tipp → `#/gefaess/<code>`, bei W die Messmaske; Fuss «Anlage <Kürzel> öffnen» → Regalbild; ohne Outdoor-Anlage «Noch keine Outdoor-Anlage» mit «Anlage anlegen» | NV1, NV4-AK1 bis AK7 |
| Mehr (seit Konzept v1.7, Entscheid 0025, Paket #212) | Hauptseite der Leiste: Navigationsliste Einstellungen, Etiketten, Vorlagen, Push-Erinnerungen, Notfallblatt, Info und Version | NV1 |
| Anlage | Regalbild Ebene 4 oben bis 1 unten; je Platz eine Tile (mindestens 72 × 80 dp, Kennung 28 sp, A) mit Belegung, Status, Füllzustand, Prüfstatus; Ebene 4 in drei Gruppen untereinander: «Keimung» (A1/A2 weiss, A3/A4 schwarz), «Jungpflanzen» (4.2/4.3 8 cm, 4.4/4.5 5 cm), «Halbbox» (4.1); W; ohne Scrollen auf 360 × 640 (E-F4-1). Anlage anlegen und Bereiche als Formular. Darunter (darf scrollen) «Eigene Aufgaben» (Pool, #249, Entscheid 0030): je Aufgabe eine Card mit Name und «alle n Tage · fällig T.M.», «Ändern» (Storno plus neue Zeile mit `ersetzt_id`) und «Entfernen» (nach Rückfrage); «Aufgabe hinzufügen» mit Name (1 bis 80 Zeichen) und Intervall (1 bis 365 Tage). Heute zeigt sie in der Liste «Aufgaben» mit «Erledigt», «Morgen», «Überspringen». | UC1-AK1, AK5 bis AK7; EA-AK6, EA-AK7 |
| Vorlagen | Box (Name, Form, Innenmasse mm, Volumen) und Deckel/Platte (Topfdurchmesser, Löcher je Reihe, Service-Öffnung) mit sofortiger Grafik, Löcher ≥ 48 dp | UC2-AK1 bis AK5 |
| Gefäss erfassen | Assistent in vier Schritten (Platz, Box, Deckel, Zusammenfassung) mit Betriebsart, feste Dosis, Luftpumpe, Intervallen; «Speichern und Etikett drucken» schreibt im selben Vorgang die Belegung und das Ereignis `gefaess_erfasst` (Status «in Prüfung», Füllzustand «leer», R9.3); spätere Änderungen von Volumen oder Betriebsart nicht. Schritt Deckel seit Konzept v1.7 (Entscheid 0021): je Option `DeckelVorschau` und Text, nach der Grundfläche der Box gefiltert (passende und «Grösse nicht hinterlegt» oben, übrige hinter «Alle Deckel zeigen», ohne bekannte Grundfläche alle mit Hinweis), vorgesehener Deckel («vorgesehen für 2.1») zuoberst und vorgewählt, wenn er passt; neuer Box-Tipp setzt die Wahl zurück; dieselbe Beschreibung in Zusammenfassung und «Gefäss ändern». Rolle «Anzuchtbox» (Entscheid 0041): Stepper «Reihen» (von links nach rechts) und «Plätze je Reihe» (von vorne nach hinten), Vorgabe 5 und 5, Produkt höchstens 100, Anzeige «25 Würfel» | UC3-AK1 bis AK9, WP-AK5 |
| Saatgut (bisher Sorten) | Liste mit Vollständigkeit und Prüfaufträgen; «Neue Sorte» mit Foto (zwei Seiten; seit UX6, #228, liest die App nach der Rückseite von selbst, «Ohne Rückseite lesen» bleibt) oder Text, KI-Felder zum Bestätigen, Katalogmerkmale, Saatempfehlung anlegen (Klasse C aus der Tüte oder D) und bestätigen, Packung; neue Art über die Kulturgruppe mit Merkmalen der Leitkultur als «Prüfauftrag». Seit E8 (Plan 37): vier Schritte (Tüte, Sorte und Art, Merkmale, Packung) mit «Weiter»; «<Name> gibt es schon» mit «Packung zu <Name> erfassen»; nach dem Speichern «Recherche läuft» und das Ergebnis; Detail `#/sorten/<sorte_id>` mit Werten je Phase, Herkunft, Vermerk und Quelle, «Recherche starten» solange unvollständig; Saatempfehlung von Hand nur, wenn die Recherche nichts ergänzt. Seit #207: Card «Tütenfoto» im Detail mit Anzeige über signierte Links (60 s), je Seite «Tütenfoto ergänzen» oder «Foto ersetzen»; «Neue Sorte» und «Packung zu …» schreiben die Fotos nach `tuetenfoto`. Seit #232 (Plan 232, Entscheid 0026) steht «Säen» als oberste Taste (Hauptaktion, volle Breite) vor «Tüte erfassen» und führt zu Säen Schritt 1 (UC15-AK6). Seit #211 (Plan 211) heisst die Maske «Saatgut»: Liste nach Gemüse mit Tütenbild, Status als Wort («vollständig», «Recherche offen», «ohne Foto») und Filter «Vorrätig» und «Ohne Foto»; «Tüte erfassen» in drei Schritten (Vorderseite, Rückseite oder «Ohne Rückseite lesen»; seit UX6 #228 liest die App nach der Rückseite ohne weiteren Tipp, «Tüte lesen» entfällt; Ergebnis der KI mit «Packung zu <Name> hinzufügen» oder «Sorte speichern», danach Recherche von selbst); «Fotos nachtragen» durch alle Sorten ohne Foto («3 von 22: Genoveser», «Überspringen», «Beenden»); «Von Hand erfassen» = bisherige «Neue Sorte»; kein Bestand in Korn mehr in Liste, Detail und Erfassung | UC4-AK1 bis AK9, TF1-AK4, TF1-AK6, SG1-AK4 bis AK7, UX6-AK4 |
| Saatgut: Tütenfotos mit der Kamera (Plan kamera) | «Vorder- und Rückseite aufnehmen» öffnet den Sucher in der App (Baustein Kamera): je Tüte ein Tipp für die Vorderseite, einer für die Rückseite, dann Speichern; «Ohne Rückseite weiter» bzw. «Ohne Rückseite speichern» oder «lesen», «Beenden». Im Detail der Sorte schliesst die Kamera nach dem Speichern; in «Tüte erfassen» liest die App danach die Tüte ohne weiteren Tipp; in «Fotos nachtragen» bleibt die Kamera offen, zeigt «n von N: <Sorte>» und springt nach dem Speichern zur nächsten Sorte, «Sorte überspringen». Das Fotofeld bietet drei Wege: Kamera (direkt), «Aus Galerie wählen», «Aus Dateien wählen» (Drive und andere Cloud-Ablagen) | KA1-AK1 bis KA1-AK5 |
| Saatgut: Kein Saatgut mehr (#215, Plan 215) | Card «Vorrat» im Detail vor «Tütenfoto»: Status als Wort («Vorrätig» oder «Aufgebraucht»), «Kein Saatgut mehr» bzw. «Wieder vorrätig» (sofort, umkehrbar), Verlauf «TT.MM.JJJJ · …»; eine neue Packung macht wieder vorrätig. Liste mit drittem Filter «Aufgebraucht» und Status-Wort «aufgebraucht»; «Vorrätig», «Ohne Foto» und «Fotos nachtragen» nur vorrätige Sorten. Nichts wird gelöscht | VR1-AK5, VR1-AK7 |
| Etiketten | Liste mit Stand, Auswahl, Startfeld, Druckversatz X/Y, Testbogen, Druckansicht | UC14-AK1 bis AK7 |
| Einstellungen (über Mehr) | Push-Zeit, Test-Push, Vorlauf n, Kannengrösse mit Rechenbeispiel, Messmittel, k je Komponente, Messgerät (u_EC, u_pH), Thema, Pflegebudget, Ruhe je Gefäss, Telefonnummer fürs Vertretungsblatt; Einstiege Anlagen, Etiketten, Notfallblatt, Gerät neu | UC0-AK3, AK4 |
| Info | Logo mit Claim, App-Version mit Commit, Datenstand, Lizenz der Schrift | Abnahme 2 |
| Druck | Etikettenbogen A4 3 × 7 (`@page { size: A4; margin: 0 }`), Notfallblatt «Stand je Gefäss» (Kennung, Betriebsart, Zielbereich, Dosis je Kanne, letzte Messung, nächster Wechsel), Vertretungsblatt | UC14-AK3 |

## 5 Texte (Auszug)

Buttons beginnen mit dem Verb, keine Ausrufezeichen, Du-Form, Doppel-s. Feste Texte aus dem Konzept werden wörtlich übernommen, u. a.: «Kein Netz, nicht gespeichert, erneut senden», «Neue Version, neu laden», «Etikett nicht bekannt», «Gefäss 2.3 entfernt am …», «Richtiges Gefäss? Hier wächst: Salate», «Ziel nicht ganz erreichbar», «Leitungswasser zu hoch für dieses Gefäss», «Mehr EC als erwartet: Dosis, Volumen oder Kanne prüfen», «möglicherweise doppelt dosiert», «Wurzeln vermutlich verwachsen, nur innerhalb des Gefässes tauschen», «Satz belegt 18 von höchstens 16 Plätzen», «Saatgut prüfen», «Sollwert nicht belegt», «EC-Basis unklar», «Nachfüllwasser noch nicht ansäuern», «Push nicht eingerichtet». Warnhinweise nennen Messwert und Sollwert: «Gemessen 6.7, Sollwert deiner Anlage 6.0–6.5.»
