# 0060 Tütenfoto wischen, Steckbrief neben dem Foto, «Weiter säen»

Datum 1.1.2027 · von Tim im Claude-Chat entschieden · Issue #401 · ergänzt Entscheid 0023, ändert Konzept 6.3 (Wischgesten)

## Ausgangslage

Tim hat am 1.1.2027 Prairie Fire in A3 gesät. Im Detail der Sorte füllten das Foto und zwei grosse Tasten «Vorderseite» und «Rückseite» den Bildschirm, die Werte der Sorte standen erst nach dem Scrollen. Das hochformatige Foto nutzte gut ein Drittel der Breite. Nach dem Speichern stand «Rückgängig machen» zuoberst, für die nächste Sorte gab es keinen direkten Weg, und die Tasten trugen keine Symbole.

Der Lead schlug in einem klickbaren Entwurf drei Varianten vor: A (Foto links, Werte rechts), B (beide Seiten nebeneinander, Werte darunter), C (grosses Foto, Werte nach dem Scrollen); Empfehlung A. Das Konzept schloss Wischgesten am Regal bisher aus.

**Tims Wortlaut im Chat (1.1.2027):** «1. A. 2. Konzept anpassen und mit Wischfunktion umsetzen. Erachte dies als elementar und sinnvoll für die Usability beim Ansähen.»

## Entscheid

1. **Variante A:** Im Detail der Sorte beim Säen steht das Foto links und daneben Keimart, Keimtemperatur, Keimdauer und Samen je Schwamm, darunter die Kulturform. Am Honor ist das ohne Scrollen sichtbar. Die übrigen Angaben stehen hinter «Alle Angaben».
2. **Wischen im Tütenfoto:** Waagrechtes Wischen wechselt zwischen Vorder- und Rückseite, auch in der grossen Ansicht, die ein Tipp aufs Foto öffnet. Die zwei Tasten entfallen.
3. **Die Ausnahme gilt nur für Tütenfotos.** Jede Wischgeste hat einen gleichwertigen Tipp (hier die Anzeige «Vorderseite»), weil nasse Finger schlecht wischen. Keine Handlung, die etwas speichert, hängt an einer Wischgeste. Sonst bleiben Wischgesten ausgeschlossen.
4. **Nach dem Säen** ist «Weiter säen» die Hauptaktion. Sie führt zu «Anlagen», die Anzuchtboxen der Anlage stehen im Bild; dort wählt Tim das nächste Gefäss. Darunter folgen «Nächste Aufgabe» und «Zu Heute».
5. **«Rückgängig»** steht in der Bestätigung als letzte Taste, in allen Masken, die nach dem Speichern eine Bestätigung zeigen (Säen, Keimung, Umsetzen, Verschieben, Messen), an derselben Stelle. Meldezeile und Ergebniszeile in der Pflanze bleiben, wie sie sind.
6. **Symbole:** Jede Handlung trägt in der ganzen App dasselbe Symbol, immer neben einem kurzen Wort. Mit diesem Paket in Säen und in den Bestätigungen, der Rest der App in einem eigenen Paket.

## Annahmen (A, Lead)

- Die Tasten im Detail heissen «Diese säen» (bisher «Wählen und weiter») und «Weitere» (bisher «Wählen»). Mit Symbol passen die bisherigen Wörter nicht auf 360 dp. Beide beginnen nicht mit einem Verb; das weicht bewusst von der Textregel in `CLAUDE.md` ab und stand so im Entwurf, den Tim gewählt hat. Vorlesehilfen hören «Weitere Sorte wählen».
- «Rückgängig» ist in den ersten 400 ms ohne Wirkung wie die übrigen Tasten der Bestätigung, weil es jetzt näher bei «Speichern» steht.
- «Weiter säen» erscheint auch nach «Rückgängig», ohne «Nächste Aufgabe».
- Die Bestätigung nennt den erwarteten Keimtag (Saatdatum plus typische Keimdauer).

## Folgen

- Konzept: Fassung 1.25 mit E60 (6.1 UC5, 6.3, 10), von Tim beauftragt am 1.1.2027.
- `docs/spec/05_masken.md`, `design-system/README.md`, `Tuetenfoto.md`, `Button.md`, `Symbol.md`, `Kulturform.md` und neu `Steckbrief.md` sind nachgeführt.
- Offen: Symbole in der übrigen App. Offen ist auch die Meldung «Zu wenig Platz auf der Station»: Sie erscheint in einer Anlage ohne Stationsplätze (dritte Priorität nach Tims Nachricht).
