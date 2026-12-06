# Verlaufskurve

Kleine Kurve einer Messgrösse über die Zeit (Issue #346): pH, EC und Wassertemperatur im Abschnitt «Verlauf» der Maske «Gefäss». Sie zeigt auf einen Blick, ob ein Wert wandert; die genauen Zahlen stehen in der Tabelle dahinter. SVG ohne Bibliothek, nur Anzeige, keine Tippfläche.

- Je Grösse eine Kurve, untereinander in `hv-verlaufskurven`, alle mit derselben Zeitachse. Kopf (`hv-verlaufskurve-kopf`): Bezeichnung in `ink-muted` («pH», «EC mS/cm», «°C») und der letzte Wert als Zahl in `heading` mit `hv-num`.
- Linie in `chart-ph`, `chart-ec` bzw. `chart-temp` (`data-groesse`), Strich 2.5. Die Farbe trägt keine Bedeutung allein: Jede Kurve hat ihre Beschriftung.
- **Zielband:** Fläche `chart-target` über die ganze Breite mit einer feinen Linie in `gauge-target` oben und unten (`hv-verlaufskurve-band`), damit es auf `surface` erkennbar bleibt. Die Skala reicht vom Band um eine Bandbreite nach oben und unten, damit das Band im mittleren Drittel liegt. Ohne Zielbereich kein Band; die Skala folgt dann den Werten.
- **Punkte:** jede Messung ein Punkt. Der letzte ist grösser (`hv-verlaufskurve-letzter`). Eine unsichere Messung ist ein hohler Punkt (`hv-verlaufskurve-unsicher`, Füllung `surface`). Ein Wert ausserhalb der Skala steht an ihrem Rand als Dreieck, das nach oben oder unten zeigt (`hv-verlaufskurve-geklemmt`). Fehlt ein Wert, ist die Linie dort unterbrochen.
- **Marke:** Ansatz und Teilwechsel als senkrechte, gestrichelte Linie in `ink-muted` mit Text («Ansatz 24.11.») in der Zeile über der Kurve; nahe am rechten Rand steht der Text links der Linie.
- **Legende** (`hv-verlaufskurve-legende`) einmal unter den Kurven, nur mit dem, was gezeichnet ist: «Band = Zielbereich», «Ansatz», «unsicher», «ausserhalb der Skala», je mit dem Zeichen davor.
- Zugänglich: Jede Kurve ist `role="img"` mit dem Namen aus letztem Wert, Richtung und Lage: «pH 6.00, steigt, im Zielbereich», «EC 1.60 mS/cm, steigt, über dem Zielbereich», «Wassertemperatur 19.7 °C, fällt, im Zielbereich». Richtung aus den letzten zwei Werten (steigt, fällt, gleich); ohne Zielbereich entfällt die Lage.
- Breite 100 % des Abschnitts, Seitenverhältnis 296 : 84; auf 360 dp sind drei Kurven mit Legende etwa 370 dp hoch. Schrift der Marke 13 Einheiten, auf 360 dp mindestens 14 dp.
- Die Umrechnung Messungen → Punkte ist eine reine Funktion (`kurve()`, `verlaufskurven()` in `src/domain/messung/verlaufskurve.ts`); der Baustein rechnet nur Anteile in Koordinaten um.
- Props: `Verlaufskurve` `kurve`; `Verlaufskurven` `kurven` (mit Legende).
- Nicht für Auswertungen über mehrere Gefässe und nicht als Ersatz der Zahlen: Die Tabelle bleibt hinter der `Aufklappzeile` «Alle Werte anzeigen».
