# Stepper

Ganzzahl oder Datum in Schritten ändern ohne Systemtastatur (Säen: Samen je Schwamm, Schwämme, Pflanzen, «Früher gesät»; Konzept 6.1, UC5; Anlage: Pflege-Intervalle je Betriebsart «Messen alle», «Nachfüllen alle», «Lösung wechseln alle» mit Anzeige «n Tage» und Hinweis «bisher n», Konzept 5.3, #326).

- Aufbau: Beschriftung oben über die ganze Breite, darunter Knopf «−», Wert (mittig) und Knopf «+»; so passt die Zeile auch in eine Karte auf 360 dp. Die Knöpfe sind `size-touch` (48 dp), in Regal-Masken `size-touch-regal` (68 dp) gross; der Wert steht in `value-regal` bzw. `value`.
- Grenzen `min` und `max`: an der Grenze ist der Knopf deaktiviert (nicht ausgeblendet), damit die Zeile nicht springt. `gesperrt` deaktiviert beide Knöpfe (Eingabe fest, z. B. nach einem Teilerfolg beim Speichern).
- Zugängliche Namen «Schwämme weniger» und «Schwämme mehr»; der Wert ist mit `aria-live="polite"` angesagt. `anzeige` formatiert den Wert (z. B. Datum «7.1.»).
- Wert kurz halten: In Regal-Dichte (40 px) bleiben zwischen den Knöpfen auf 360 dp rund 176 px, also höchstens etwa 6 Zeichen. Ein Datum steht als «T.M.», Zusätze wie «Heute» oder «vor 2 Tagen» gehören in `hinweis`; den Hinweis immer setzen, wenn er wechseln kann, damit die Zeile nicht springt (Säen «Gesät», Plan 304).
- Kein Halten für Wiederholen, keine Wischgesten; jeder Tipp ein Schritt.
- Props: `label`, `wert`, `min`, `max`, `onWert(neu)`, `anzeige?(wert)`, `hinweis?` (Zusatzzeile, z. B. «Vorschlag 5»), `gesperrt?`. Datumswerte brechen nicht um (`hv-stepper-wert` mit `white-space: nowrap`).
- Halbe Liter (Blatt «Nachfüllen», #369): `wert` zählt halbe Liter, `anzeige` zeigt «2.0 l»; in `hv-dosis-liter` ist die Beschriftung nur für Vorlesehilfen da, weil Titel und Einheit sie schon nennen.
- Klassen: `hv-stepper`, `hv-stepper-label`, `hv-stepper-knopf`, `hv-stepper-wert`, `hv-stepper-hinweis`.
