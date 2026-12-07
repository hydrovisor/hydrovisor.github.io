# Segmente

Filter einer Liste als eine Zeile gleich breiter Tasten (Saatgut: «Vorrätig», «Ohne Foto», «Aufgebraucht»; Plan 353, Entscheid 0045). Für zwei bis vier kurze Wörter; mehr Optionen oder längere Texte gehören in eine `Choice`.

- Aufbau (`hv-segmente`, `role="group"` mit Namen): Fläche `surface-sunken`, Innenabstand `space-1`, Radius `radius-md`. Je Segment eine Taste (`hv-segment`, mindestens `size-touch` 48 dp) mit `aria-pressed`; das Wort oben (Stil `small`), die Zahl darunter (`hv-segment-zahl`, Stil `caption`, `tabular-nums`), damit drei Segmente auf 328 px passen.
- Gewählt: Fläche `brand-soft`, Rand 2 px `brand`, Schrift fett und `ink`; nicht gewählt `ink-muted` ohne Rand. Rand und Schriftschnitt tragen den Zustand, nie nur die Farbe.
- Zugänglicher Name: Wort und Zahl, «Vorrätig · 22».
- Ein Segment ohne Treffer lässt die Maske weg, solange es nicht gewählt ist; bleibt nur eines, steht statt der Gruppe ein Satz («22 Sorten vorrätig»).
- Props: `label`, `segmente` (`wert`, `wort`, `zahl`), `gewaehlt`, `onWahl(wert)`.
- Nicht für Navigation zwischen Masken (dafür die Tabbar) und nicht in Regal-Masken mit langen Wörtern (dort `Choice` mit `zeile`).
