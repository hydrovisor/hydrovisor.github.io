# Kennzahl

Eine Kennzahl im Steckbrief einer Sorte (Plan 353): Begriff, Wert mit Einheit und eine kurze Erklärung. Vier Kennzahlen stehen im Raster 2 × 2 (`hv-kennzahlen`, Abstand `space-2`).

- Aufbau (`hv-kennzahl`): Fläche `surface-raised`, Rand `line`, Radius `radius-md`, Innenabstand `space-3`. Begriff (`hv-kennzahl-begriff`, Stil `caption`, `ink-muted`), Wert (`hv-kennzahl-wert`, Stil `heading` fett, `tabular-nums`) mit Einheit (`hv-kennzahl-einheit`, Stil `small`, `ink-muted`), darunter die Erklärung (`hv-kennzahl-erklaerung`, Stil `caption`).
- Ein Fachbegriff steht nie allein: «Lichtkeimer» mit «braucht Licht» (wie Faktenliste.md).
- Fehlt der Wert, steht das Wort «offen» kursiv und gedämpft (`hv-kennzahl-offen`); das Wort trägt den Zustand.
- Als Taste (`button.hv-kennzahl`, mit `onClick`): Ein Tipp zeigt die Herkunft des Werts (Blatt.md). Der zugängliche Name beginnt mit dem Begriff und endet mit der Aktion («Keimart Lichtkeimer braucht Licht, Herkunft anzeigen»).
- Props: `begriff`, `wert`, `einheit`, `erklaerung`, `offen`, `aktion`, `onClick`.
- Nicht für Messwerte am Regal (dafür `Gauge` und die Stile `value`).
