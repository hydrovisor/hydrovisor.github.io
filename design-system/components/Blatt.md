# Blatt

Unten angeschlagenes Blatt über der Maske für eine Auskunft, die nur auf Wunsch erscheint (Sortenansicht: «Wachstum · Herkunft», «Tütenfoto»; Plan 353, Entscheid 0045). Nicht zu verwechseln mit den Druckblättern (`hv-blatt`, Notfallblatt.md).

- Aufbau (`dialog.hv-bodenblatt`, modal): am unteren Rand über die ganze Breite (höchstens `size-content`), höchstens 85 % der Höhe, darüber hinaus scrollt der Inhalt. Fläche `surface-raised`, Radius `radius-xl` oben, Schatten `shadow-lg`; dahinter der Schleier `scrim`.
- Kopf (`hv-bodenblatt-kopf`, 56 dp): Titel als `h2` (Stil `heading`), davor wahlweise ein Zeichen (z. B. die Phasenmarke); rechts die Taste «Schliessen» (`hv-bodenblatt-schliessen`, 48 × 48 dp, Kreuz mit `aria-label`).
- Inhalt (`hv-bodenblatt-inhalt`) und wahlweise eine Fusszeile (`hv-bodenblatt-fuss`, Stil `caption`, z. B. die Legende der Klassen).
- Bedienung: Der Fokus liegt im Blatt, der Inhalt dahinter ist nicht bedienbar. «Schliessen», Escape und ein Tipp auf den Schleier schliessen das Blatt; der Fokus kehrt auf den Auslöser zurück. Das Blatt selbst reagiert nicht auf Wischen; im Tütenfoto wechselt Wischen die Seite (Konzept 6.3, Entscheid 0060).
- Das Blatt zeigt nur an. Eingaben und Rückfragen gehören in die Maske (Rückfrage in der Kachel, Tile.md), nicht in ein Blatt. Einzige Ausnahme ist «Nachfüllen» am Gefäss (Entscheid 0051): Stepper, Dosierzeilen (`hv-dosis`) und «Nachgefüllt» im klebenden Fuss (`hv-dosis-fuss`), damit die Taste ohne Scrollen erreichbar bleibt.
- Dosierzeile (`button.hv-dosis-zeile`, `size-touch-regal` 68 dp, `aria-pressed`): Flasche mit Spritze links, Menge in `value`, Haken rechts; ein Tipp hakt ab, der Haken wird nicht gespeichert. Darüber die Zeile `hv-dosis-jetzt` mit der EC im Gefäss; ist sie nicht von heute gemessen, steht «Schätzung» davor, der Grund wird `status-warn-soft` und rechts folgt «Messen».
- pH-Minus (`hv-dosis-ph`, #370) nach den Flaschen, ohne Haken: Name mit Vorschlag und eingetragene Menge, darunter die Form als Segmente (Choice) und «Menge eintragen» in einer Zeile. Der Ziffernblock ersetzt so lange den Inhalt des Blatts; danach steht die pH-Zeile im Bild. «Nachgefüllt» hängt nie davon ab.
- Props: `titel`, `marke`, `fuss`, `onSchliessen`, Inhalt als `children`.
