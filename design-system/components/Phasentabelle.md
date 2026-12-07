# Phasentabelle

Die Phasen einer Sorte mit Dauer, pH und EC auf einen Blick (Sortenansicht, Plan 353, Entscheid 0045). Ersetzt je Phase eine Karte mit Wertliste und Quellenlink.

- **Phasenstreifen** (`hv-phasenstreifen`, 28 dp hoch, Rand `line-control`, Radius `radius-sm`): je anwendbarer Phase ein Abschnitt in der Farbe `phase-*` (Klasse `hv-phasenfarbe` mit `data-phase`) mit ihrem Buchstaben K, A, W, B, F; Breite im Verhältnis der typischen Dauer, mindestens 24 px. Darunter «Verhältnis der typischen Dauer». Der Streifen ist Schmuck (`aria-hidden`), alle Zahlen stehen in der Tabelle. Buchstabe Pflicht, nie nur Farbe.
- **Tabelle** (`hv-phasentabelle`): Kopfzeile «Phase», «Dauer Tage», «pH», «EC mS/cm» (Stil `caption`, `ink-muted`); Spalten 100 px und drei gleich breite. Je Phase eine Zeile (`hv-phasentabelle-zeile`, mindestens 60 dp, Trennlinie `line`), die als Ganzes eine Taste ist: Ein Tipp zeigt Herkunft und Quelle (Blatt.md). Darunter der Hinweis «Tipp auf eine Zeile zeigt Herkunft und Quelle.»
- **Phase**: Kästchen mit Buchstabe (`hv-phasenmarke`, 20 × 20 px, Farbe `phase-*`), Name (Stil `small` fett; «Fruchtbildung und Reife» kurz «Frucht»), darunter «BBCH 13–49» (Stil `caption`).
- **Wert**: Zahl fett mit `tabular-nums`, darunter die Evidenzklasse «Klasse A» (Stil `caption`, `ink-muted`). Gilt die Grösse in der Phase nicht, steht «entfällt» kursiv; fehlt ein Pflichtwert, «fehlt». Ein Wert ohne Beleg trägt zusätzlich das Wort «Prüfauftrag» (`hv-phasentabelle-pruef`, gestrichelt unterstrichen): das Wort trägt den Zustand, nie die Farbe.
- Zugänglicher Name der Zeile: Phase, BBCH, je Grösse Name, Wert und Klasse, am Ende «Herkunft anzeigen».
- **Wechsel** (`hv-phasenwechsel`): unter der Tabelle «Wechsel zur nächsten Phase» mit Kürzel «K → A» (`hv-phasenwechsel-kuerzel`, Fläche `surface-sunken`) und dem Wechselmerkmal als Satz.
- Props `Phasentabelle`: `zeilen` (Phase, Name, Kurzname, Buchstabe, BBCH, Zellen Dauer, pH, EC, Anteil), `onZeile(phase)`; `Phasenwechsel`: `kuerzel`, `text`; `Phasenmarke`: `phase`, `buchstabe`.
- Nicht für den Verlauf eines Satzes über die Zeit (dafür Phasenbalken.md).
