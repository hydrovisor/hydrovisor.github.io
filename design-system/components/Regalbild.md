# Regalbild

Eine Anlage als Regal gezeichnet (Plan 345): Ebenen von oben nach unten, je Ort ein Feld mit Kennung, Symbol und Wort. Ein Blick zeigt, wo etwas zu tun ist; ein Tipp öffnet den Ort. Steht in «Anlagen» je Anlage, am Ende von Heute und in der Maske «Anlage» (Plan 355); es ist die einzige Darstellung des Regals.

- **Aufbau** (`hv-regalbild`, `role="group"`, Name «Regalbild <Name der Anlage>»): Rahmen 2 px `line-control` (`hv-regalbild-rahmen`), Radius `radius-md`, Fläche `surface-raised`. Darin je Fach eine Liste (`ul.hv-regalbild-fach`, `aria-label` «Ebene 4» … «Ebene 1», «ohne Ebene», «Anzucht», «Messstelle»), Polster `space-1`. Zwischen zwei Fächern liegt der Regalboden (Linie 4 px `line-control`). Die Fächer «Anzucht» und «Messstelle» liegen auf `surface-sunken`, damit sie sich vom Regal abheben.
- **Reihenfolge**: Ebenen mit der höchsten Nummer zuoberst, je Ebene die Orte in der Reihenfolge ihrer Kennung (numerisch: 4.9 vor 4.10), darunter «ohne Ebene», «Anzucht», «Messstelle». Ebene und Platz kommen aus den Daten des Orts (`regalAnordnung()` in `src/domain/anlage/regalbild.ts`), nie aus einer festen Zeichnung. Kein Ort geht verloren.
- **Umbruch**: Höchstens vier Felder nebeneinander (360 dp: 328 dp Inhalt, Rahmen und Polster 12 dp, drei Abstände à `space-1`). Hat ein Fach mehr Orte, bricht es in gleich lange Reihen um (fünf als 3 + 2, neun als 3 + 3 + 3). Die Reihen bleiben im selben Fach über demselben Regalboden. Alle Reihen eines Fachs stehen im selben Raster (so viele Spalten wie die längste Reihe), die Felder teilen die Breite gleichmässig und stehen untereinander. In «Anzucht» und «Messstelle» hat das Raster mindestens vier Spalten, damit eine einzelne Messstelle nicht die ganze Breite füllt.
- **Feld** (`a.hv-regalbild-feld`, immer ein Link): mindestens `size-tile-min-width` × `size-tile-min-height` (72 × 80 dp), Radius `radius-sm`, Inhalt mittig untereinander: Kennung ohne Kürzel der Anlage (`hv-regalbild-kennung`, 20 sp fett, Tabellenziffern, gleich geschrieben wie auf dem Etikett), Symbol 20 dp aus dem Symbolsatz (`Symbol.md`, `aria-hidden`) und Wort (`hv-regalbild-wort`, 11 sp fett, höchstens zwei Zeilen). Kein Titel neben der Ebene: Die Kennung nennt die Ebene schon, und die Spalte kostete das vierte Feld.
- **Zustand** (`data-zustand`), nie nur über Farbe, immer Symbol und Wort:

  | Zustand | Rand und Fläche | Symbol | Wort | Name |
  |---|---|---|---|---|
  | `leer` | 1 px gestrichelt `line-control`, Text `ink-muted` | `gefaess` (Anzuchtbox `wuerfel`) | «leer», mit Prüfstatus «ruht», «nicht geprüft», «Volumen offen» | «4.1, leer» |
  | `heute` | 2 px `brand`, Fläche `brand-soft` | Symbol der Aufgabenart (Symbolsatz der Aufgabenzeile) | Kurzwort der Art («messen»), weitere Aufgaben als «+1» | «2.3, messen, heute» |
  | `ueberfaellig` | 2 px `status-danger`, Fläche `status-danger-soft` | Symbol der Aufgabenart | «überfällig» | «3.1, messen, überfällig, 1 weitere» |
  | `ok` | 2 px `status-ok`, Fläche `status-ok-soft` | Statussymbol «ok» (Kreis mit Haken) | «ok» | «3.2, ok» |

  Mehrere Aufgaben am Ort: Das Feld zeigt die am längsten überfällige, sonst die erste der Aufgabenliste.
- **Anzuchtbox**: Symbol `wuerfel`, Wort «belegt / Plätze» («2 / 25», Name «A1, 2 von 25»), leer «leer». Mit Aufgabe Symbol und Zustand der Aufgabe; das Wort bleibt die Belegung, überfällig «überfällig».
- **Messstelle**: Zustand `leer` mit Symbol `messen` und Wort «Wasser», Name «W, Leitungswasser»; der Tipp öffnet die Messmaske.
- **Ausnahme von der Mindestschrift der Regal-Dichte** (README «Dichte», 14 sp): Im Feld bleibt das Wort auch in Regal-Masken (Heute) bei 11 sp und die Kennung bei 20 sp, wie beim früheren Regalbild der Maske «Anlage». Grund: Vier Felder à 72 dp lassen dem Wort 68 dp; «überfällig» braucht bei 14 sp fett mehr. Das Feld trägt den Zustand zusätzlich über Symbol, Rand und Fläche, und der Tipp öffnet den Ort mit Text in voller Grösse.
- Gedrückt wie `Tile` (Fläche `surface-sunken`, 1 px tiefer). Fokusring wie Links.
- **Titel** (`hv-regalbild-titel`, optional): Zeile über dem Regal («X · Demo-Anlage X», Stil `label`), wenn mehrere Regalbilder untereinander stehen und keine Überschrift sie trennt.
- In einer `Card` reicht das Regalbild bis `space-1` an den Kartenrand, damit vier Felder Platz haben.
- **Füllzustand und Prüfstatus** (Option, nur Maske «Anlage»; Entscheid 0046, Plan 355): Tragen die Felder die Angaben aus `mitFuellzustand()`, zeigt jedes Feld eines Gefässes zwei Zusätze, beide ohne sichtbaren Text und im zugänglichen Namen genannt.
  - **Fristbalken** (`hv-regalbild-frist`, unter dem Wort am unteren Feldrand): der Baustein `Fristbalken` in der Form `schmal` (`Fristbalken.md`). Gefäss mit Lösung: je Tag ein Feld, Name «…, Lösung, Tag 12 von 14»; ohne Wechselintervall (Kratky) ein voller Balken, Name «…, Lösung, Tag 12». Frist erreicht: höher, mit Rand und schraffiert, Name «…, Lösung, Tag 15 von 14, Wechsel fällig». Ohne Lösung («leer · bereit»): leere, gestrichelte Spur, Name «…, ohne Lösung». Die drei Zustände unterscheiden sich in der Form, nie nur in der Farbe.
  - **Marke des Prüfstatus** (`svg.hv-regalbild-marke`, 12 dp, oben rechts, `ink-muted`, `aria-hidden`): Raute «nicht geprüft», halb gefülltes Quadrat «Volumen offen», Pause (zwei Balken) «ruht». Sie bleibt stehen, wenn das Wort eine fällige Aufgabe zeigt; der Name nennt den Status einmal («3.3, prüfen, überfällig, nicht geprüft, ohne Lösung»).
  - Anzuchtboxen, Messstelle und Plätze ohne Gefäss tragen keinen Zusatz. «Anlagen» und Heute zeigen die Zusätze nicht. Das Feld bleibt mindestens 72 × 80 dp.
- Props: `name` (Anlage), `faecher` (Ergebnis von `regalFelder()`, für die Maske «Anlage» durch `mitFuellzustand()` ergänzt), `titel`. Nachbau in `src/ui/bausteine/Regalbild.tsx`.
