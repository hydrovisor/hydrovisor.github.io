# Button

Löst eine Aktion aus; `primary` höchstens einmal pro Screen, für das, wofür der Screen da ist.

- Props: `variant` = `primary` (Standard), `secondary`, `ghost`, `danger`; `size` = `default` (48px hoch) oder `compact` (40px); `block` für volle Breite; `symbol` (ein Name aus `Symbol.md`, 24px, links neben dem Wort; je Handlung in der ganzen App dasselbe, Tabelle «Tasten» in `Symbol.md`, Entscheide 0060 und 0063; in der Vorlage `bundle.js` heisst die Prop noch `icon`); alle Attribute von `<button>`.
- Beschriftung beginnt mit dem Verb: «Messwert speichern». Keine Ausrufezeichen.
- `danger` nur für Aktionen, die etwas entfernen; vorher bestätigen lassen.
- Am Handy steht der Hauptbutton unten im Daumenbereich, mit `block`.
- Zweizeilig (`hv-btn-zweizeilig`, Plan 30): Verb oben, Unterzeile in `<small>` («Speichern» · «Pegel auf der Marke»); im Regal 72 dp hoch. Zwei solche Buttons nebeneinander ersetzen den einen Speicherknopf.
- Gedrückt (U-01): jede Taste reagiert beim Tippen sofort (dunkler, 1 px eingedrückt, ohne Übergang); in Regal-Masken dazu beim Auslösen (click) eine kurze Vibration von 10 ms (`src/ui/haptik.ts`), wo das Gerät es kann; gesperrte Tasten vibrieren nicht. Gilt ebenso für Kacheln, Auswahl, Löcher, Stepper und Haken.
- In Listenzeilen (Aufgaben in Heute): die Aktion der Zeile steht zuerst und ist `secondary`, Nebenwege wie «Öffnen», «Morgen» oder «Überspringen» folgen als `ghost`. `primary` bleibt der einen Hauptaktion des Screens vorbehalten.

- Gestapelt (`hv-btn-gestapelt`, Plan 408): Symbol über dem Wort, wo daneben kein Platz ist: dichte Aufgabenzeilen in Heute,
  «Rückgängig» in der Meldezeile, Tasten in der Checkliste, «Zu Heute» und «Zurück» im Kopf der Regal-Masken, «Umsetzen» je Satz neben dem Lochbild, «Abbrechen» und «Übernehmen» unter dem Ziffernblock, Glieder im Wechselblock und «Speichern» neben «über ⅓» und «unter ⅓». Die Taste ist dann so breit wie ihr Wort und im Regal weiterhin 68 dp hoch.

## Ohne Symbol

Jede Taste mit einer Handlung trägt ein Symbol (Entscheid 0063). Ohne Symbol bleiben:

- Ziffernblock und Stepper.
- Auswahl: `Choice`, `Segmente`, Tasten mit `aria-pressed` oder `aria-current` (Kannen, «heute»/«gestern», Zielgefäss,
  Anlagenwahl, «Offen lassen»), «über ⅓» und «unter ⅓», Felder der Kurzprüfung im Rundgang.
- Würfel, Löcher, Kacheln und ganze Listenzeilen.
- Antworten auf eine Frage: «Ja …», «Nein …», «Alle Ja», «Stimmt», «Stimmt nicht».
- Aufklappzeilen («Mehr», «Weniger», «anzeigen» am Zeilenende) und reine Textlinks. Eine eigene Taste, die mehr zeigt
  («Weitere Aktionen», «Alle Deckel zeigen»), trägt `mehr`.
- Der Auslöser der Kamera; er trägt seinen eigenen Kreis.

## Weiterführung nach dem Speichern

Nach dem Speichern einer Erfassung (Messen, Keimung, Umsetzen, Säen) führt die Bestätigung weiter, ohne Umweg über Heute.

- `div.hv-weiter`: Tasten untereinander über die ganze Breite, jede mit Symbol. Zuoberst die Hauptaktion `primary`, sonst
  `secondary`: eine eigene Hauptaktion der Maske (`haupt`; Säen: «Weiter säen»), dann «Nächste Aufgabe: <Titel> <Ort>»
  (`hv-weiter-folge`, «Nächste Aufgabe:» als kleine Zeile oben in `<small>`, darunter Titel und Ort, die umbrechen dürfen),
  dann «Zu Heute». Ohne `haupt` ist die nächste Aufgabe `primary`, ohne nächste Aufgabe «Zu Heute». Es bleibt bei einer
  `primary` je Maske.
- Zuletzt «Rückgängig» (`RueckgaengigTaste`, `ghost`, volle Breite, zugänglicher Name «Rückgängig machen»), in jeder
  Bestätigung an derselben Stelle (Konzept 6.3, Entscheid 0060).
- Die nächste Aufgabe ist die folgende in der Reihenfolge von Heute (Laufweg), nicht die dringendste.
- Alle Tasten sind nach dem Erscheinen 400 ms gesperrt (Links mit `aria-disabled="true"`, «Rückgängig» mit `disabled`), weil sie dort
  erscheinen, wo eben «Speichern» getippt wurde.
- Nachbau in `src/ui/NachSpeichern.tsx`.
- In der Aufgabenliste von Heute sind nach einer Aktion («Erledigt», «Morgen», «Überspringen», «Pegel ok», Deckel) alle
  Tasten und Links der Liste 400 ms gesperrt (Links mit `aria-disabled="true"`, Aussehen wie gesperrte Tasten), damit ein
  Doppeltipper nicht die nachgerückte Zeile trifft (U13).
