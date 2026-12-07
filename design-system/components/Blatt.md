# Blatt

Unten angeschlagenes Blatt über der Maske für eine Auskunft, die nur auf Wunsch erscheint (Sortenansicht: «Wachstum · Herkunft», «Tütenfoto»; Plan 353, Entscheid 0045). Nicht zu verwechseln mit den Druckblättern (`hv-blatt`, Notfallblatt.md).

- Aufbau (`dialog.hv-bodenblatt`, modal): am unteren Rand über die ganze Breite (höchstens `size-content`), höchstens 85 % der Höhe, darüber hinaus scrollt der Inhalt. Fläche `surface-raised`, Radius `radius-xl` oben, Schatten `shadow-lg`; dahinter der Schleier `scrim`.
- Kopf (`hv-bodenblatt-kopf`, 56 dp): Titel als `h2` (Stil `heading`), davor wahlweise ein Zeichen (z. B. die Phasenmarke); rechts die Taste «Schliessen» (`hv-bodenblatt-schliessen`, 48 × 48 dp, Kreuz mit `aria-label`).
- Inhalt (`hv-bodenblatt-inhalt`) und wahlweise eine Fusszeile (`hv-bodenblatt-fuss`, Stil `caption`, z. B. die Legende der Klassen).
- Bedienung: Der Fokus liegt im Blatt, der Inhalt dahinter ist nicht bedienbar. «Schliessen», Escape und ein Tipp auf den Schleier schliessen das Blatt; der Fokus kehrt auf den Auslöser zurück. Kein Wischen (Konzept 6.3).
- Das Blatt zeigt nur an. Eingaben und Rückfragen gehören in die Maske (Rückfrage in der Kachel, Tile.md), nicht in ein Blatt.
- Props: `titel`, `marke`, `fuss`, `onSchliessen`, Inhalt als `children`.
