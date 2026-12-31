# StatusBadge

Zeigt den Zustand eines Messwerts mit Symbol und festem Wort, nie mit Farbe allein.

- Props: `tone` = `ok` («Im grünen Bereich»), `warn` («Knapp daneben»), `danger` («Ausserhalb»), `info`, `neutral`, `stale` («veraltet»); `children` ersetzt das Wort (nur bei `info` und `neutral`, z. B. «Erinnerung», «Keimphase»).
- Die drei Statuswörter und das Kennzeichen nicht umformulieren, damit sie überall gleich lauten.
- `grund` (nur bei `stale`) hängt den Grund an das Kennzeichen; das Wort davor bleibt gleich. In Listen und Ortskacheln bleibt das Kennzeichen kurz.
- Das Kennzeichen «unsicher» (`uncertain`) ist mit der Kalibrierung entfallen (Entscheid 0053).
- **Kennzeichen** sagen nicht, wie gut ein Wert ist, sondern ob man ihm noch trauen kann. Sie stehen neben oder unter der Bewertung, nie an ihrer Stelle, und sind deshalb neutral gestaltet (Grund `surface-raised`, Text `ink-muted`, gestrichelter Rand `line-control`), nie in einer Statusfarbe.
  - `stale` «veraltet» (Symbol Uhr): Seit der letzten Messung wurde nachgefüllt oder die Lösung gewechselt. Die Messmaske zeigt den Banner «Veraltet seit Nachfüllen oder Wechsel: neu messen»; der Düngerrechner nutzt den Wert nicht mehr.
- Die Kennzeichen des Erntekalenders («Phase unbestätigt», «Termine noch offen», Plan 232) tragen denselben neutralen, gestrichelten Stil über `hv-badge-kennzeichen` mit Fragezeichen (`Phasenbalken.md`).
- In Regal-Masken steht das Statuswort in voller Breite in der Ergebniszone (`Tile`, `hv-ergebnis`); der Badge bleibt für Listen, Karten und Ortskacheln.
