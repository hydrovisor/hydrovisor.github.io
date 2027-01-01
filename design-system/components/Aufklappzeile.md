# Aufklappzeile

Eine Zeile, die einen Abschnitt zeigt oder einklappt, wenn er gerade nicht im Weg stehen soll (Heute: «Einrichtung · 4 von 9 erledigt», solange Aufgaben fällig sind).

- Die ganze Zeile ist eine Taste (`hv-aufklapp-knopf`, mindestens `size-touch` 48 dp, im Regal `size-touch-regal` 68 dp) mit `aria-expanded`. Links der Titel in der Schrift der Umgebung, rechts das Verb «anzeigen» bzw. «einklappen» (`hv-aufklapp-aktion`, `brand`, unterstrichen wie in der Checklist-Zeile «Punkte 1 bis n erledigt»).
- Zugänglicher Name: Titel und Verb, «Einrichtung · 4 von 9 erledigt anzeigen». Der Titel nennt den Stand, damit die eingeklappte Zeile für sich spricht.
- Die Zeile steht in der Überschrift des Abschnitts (`h2`), der Inhalt folgt direkt darunter; eingeklappt ist er nicht im Dokument.
- In einer Zeile (Aufgabenzeile.md «dicht»): Der Text der Zeile ist die Taste, das Verb heisst «Mehr» bzw. «Weniger», der Inhalt folgt im selben Listeneintrag.
- Phasenkarte in Heute (Plan 334): Die Frage ist die Taste, das Verb heisst «Einzeln beantworten» (zugleich der zugängliche Name, die Frage ist die Beschreibung); aufgeklappt stehen die Sätze einzeln unter ihrer Sorte.
- Heute, Übersicht der Orte (Plan 334): «Alle Orte · 23 anzeigen», eingeklappt, solange Aufgaben fällig sind.
- Props: `titel`, `offen`, `onWechsel(offen)`. Ob der Abschnitt am Anfang offen ist, entscheidet die Maske.
- Nicht für Navigation (dafür die Navigationsliste) und nicht für einzelne Zeilen einer Checklist (dort `erledigteZusammenfassen`).
- Beispiel Säen (Plan 323, Entscheid 0042): «Ziel jetzt reservieren» ist am Anfang zu, offen bei einem Ziel aus der Adresse oder einem Duplikat mit Zieltöpfen; der Titel nennt gewählte Töpfe.
- Beispiel Säen, Detail der Sorte (Plan 401): «Alle Angaben anzeigen» unter der Kulturform, am Anfang zu; die Faktenliste folgt direkt darunter.
- Beispiel Gefäss (Plan 346): «Alle Werte anzeigen» unter den Verlaufskurven, am Anfang zu; die Tabelle des Verlaufs folgt direkt darunter. Hier steht die Zeile unter den Kurven statt in der Überschrift, weil die Überschrift «Verlauf» für Kurven und Tabelle gilt.
