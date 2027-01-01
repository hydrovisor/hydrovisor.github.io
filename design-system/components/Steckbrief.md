# Steckbrief

Foto und die vier wichtigsten Werte einer Sorte nebeneinander, damit Tim beim Säen am Regal alles ohne Scrollen sieht (Detail der Sorte; Entscheid 0060, Plan 401).

- Aufbau (`hv-steckbrief`): links das `Tuetenfoto` (`schmal`, 146 dp), rechts eine Liste (`hv-steckbrief-werte`) mit höchstens vier Werten in gleich hohen Zeilen; Fläche `surface-raised`, Rand `line`, Radius `radius-lg`.
- Zeile (`hv-steckbrief-wert`, mindestens 62 dp): Symbol in `brand`, Wert fett (17 px, `tabular-nums`), darunter ein kurzer Text (Stil `small`, `ink-muted`): was der Wert ist («Keimdauer») oder was er heisst («keimt ohne Licht»). Ein Fachbegriff steht nie allein.
- Fehlt ein Wert, steht «offen» kursiv und darunter sein Name («Keimtemperatur»).
- Reine Anzeige, keine Taste ausser dem Foto. Erklärungen, typische Werte und Herkunft stehen in der `Faktenliste` hinter «Alle Angaben» bzw. in der Sortenansicht im Saatgut (`Kennzahl.md`).
- Props: `label` (Name der Liste), `foto`, `werte` (`{ symbol, wert?, text }[]`).
