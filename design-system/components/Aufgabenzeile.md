# Aufgabenzeile

Eine fällige Aufgabe mit ihren Tasten. Derselbe Baustein steht in Heute (in den Ortskarten und in der Liste «Aufgaben»)
und in der Maske Gefäss unter «Offene Aufgaben»; keine Aufgabe steht ohne Taste.

- **Aufbau** (`li.hv-aufgabe.hv-aufgabe-umbruch` in `ul.hv-aufgaben`): Fläche `surface-raised`, Rand `line`, Radius
  `radius-lg`. Ganz links das Symbol der Aufgabenart (`Symbol`, 24 dp, `ink-muted`, zugänglicher Name der
  Aufgabenart; Klasse `hv-aufgabe-symbol` an der Zeile). Daneben der Text (`hv-aufgabe-text`): Titel der Aufgabe,
  darunter die Fälligkeit als Marke mit allfälligem Hinweis. Darunter die Tastenreihe (`hv-aufgabe-knoepfe`) über
  die ganze Breite; nichts ragt über 360 dp hinaus. Der Ort steht nicht in der Zeile, sondern im Kopf der Ortskarte
  bzw. der Maske.
- **Marke der Fälligkeit** (`span.hv-marke`, Plan 342): ein Wort statt eines Satzes, 14 sp, 600, Fläche
  `surface-sunken`, Text `ink-muted`: «heute», «fällig 12.1.». Überfällig und mehrfach verschoben
  (`hv-marke-warn`): Fläche `status-warn-soft`, Text `status-warn`, davor das Warnsymbol (`StatusIcon` «warn»,
  14 dp) und die Dauer mit dem Wort: «1 Tag überfällig», «5 Tage überfällig», «3 Tage verschoben». Nie nur Farbe:
  das Symbol und das Wort «überfällig» tragen den Status. «danger» bleibt dem Messwert «Ausserhalb» vorbehalten.
  Ein Hinweis («zuerst umrühren», «6 Ansätze heute») folgt der Marke als Text. Die Marke rechnet
  `faelligMarke()` in `src/domain/aufgaben-marke.ts`.
- **Variante «dicht»** (`li.hv-aufgabe.hv-aufgabe-dicht`, Heute seit Plan 334; die Maske Gefäss behält die Tastenreihe):
  eine Zeile je Aufgabe. Ganz links das Symbol der Aufgabenart (ausserhalb der Aufklapptaste, damit sein Name für
  Hilfstechnik sichtbar bleibt), daneben der Text als Aufklapptaste (`button.hv-aufgabe-mehr`, mindestens 68 dp, `aria-expanded`,
  Name «<Titel> Mehr» bzw. «<Titel> Weniger»): Titel (`hv-aufgabe-titel`, bricht um, nie gekürzt) und rechts daneben das Wort «Mehr»
  (`hv-aufgabe-kopfzeile`), darunter über die Breite von Symbol und Text einzeilig
  die Marke der Fälligkeit mit dem Hinweis (`hv-aufgabe-unter`, der Hinweis gekürzt mit Auslassung, Zeilenhöhe 18 dp). Rechts in
  derselben Zeile genau eine Haupttaste (`secondary`, ohne Umbruch). Aufgeklappt bricht der Grund ganz um, und unter
  der Zeile stehen im selben Eintrag die Nebentasten (`hv-aufgabe-neben`, `ghost`, 68 dp): die Zweitaktion, «Morgen»,
  «Überspringen», «Pegel ok», «Öffnen»; eingeklappt stehen sie nicht im Dokument. Haupttaste ist die Aktion der
  Aufgabe; hat sie keine, «Öffnen» (`tastenTeilen()`). Während der Sperre nach einem Tipp ist auch die Aufklapptaste
  gesperrt. Die Zeilen eines Orts bilden eine Karte (`hv-ortskarten` > `hv-ortskarte`: ein Rand, Kopf mit der Kennung,
  Trennlinien zwischen den Zeilen); die Liste «Aufgaben» ohne Ort ebenso (`hv-aufgaben-karte`). Dieselbe Zeile trägt
  «Ernte möglich» (Link zur Pflanze mit dem Ort darunter, rechts «Alle n abernten»). Die Erntezeile trägt noch kein
  Symbol (das Symbol `ernte` steht bereit). Der Titel steht in
  `text-heading` (19 sp).
- **Tasten**: Die erste Taste ist die Aktion der Aufgabe und als einzige betont (`secondary`); alle weiteren sind
  `ghost`. `primary` bleibt der einen Hauptaktion des Screens vorbehalten. In Regal-Masken 68 dp hoch. Reihenfolge:
  Aktion, Zweitaktion, «Morgen», «Überspringen», «Pegel ok», zuletzt «Öffnen».
  - Aufgaben mit Erfassungsmaske: ein Link mit dem Verb der Maske («Messen», «Prüfen», «Ansetzen», «Nachfüllen»,
    «Umsetzen»).
  - Aufgaben, die ein Tipp erledigt: «Erledigt», «Deckel geöffnet», «Abdeckung entfernt»; Kurzprüfung «Alles ok»
    bzw. «<Feld> melden» (siehe «Kurzprüfung»); Wurzeln «Wurzeln ok» mit «Auffällig».
  - «Öffnen» (Maske Gefäss) nur in Heute und nur bei Zeilen, deren Aktion schreibt; in der Maske Gefäss nie.
- **Kurzprüfung als Felder** (Plan 342): Statt eines Satzes mit Fragen zeigt die Zeile je Frage ein Feld
  (`div.hv-kurzfelder[role=group]`, Name «Etwas stimmt nicht? Feld antippen»; je Feld
  `button.hv-kurzfeld[aria-pressed]`, mindestens 68 × 68 dp, Symbol 24 dp über dem Wort, 14 sp, 600). Die Felder
  kommen aus der Regel (`pruefFelder()` in `src/domain/rundgang/kurzpruefung.ts`): der Hauptpunkt des Orts («Pumpe»
  bei DWC und Konstantpegel; bei Kratky und Kratky belüftet «Luftzone», bei Direktsaat bis Satzalter 13 Tage
  «Topfboden»), dazu «Licht» und «Lüfter», solange sie an der Ebene heute noch offen sind. Nicht gedrückt heisst
  «stimmt»; ein Tipp wechselt das Feld auf «stimmt nicht»: Statussymbol «danger» (Quadrat mit Kreuz) statt des
  Symbols, das Wort der Abweichung («Pumpe aus», «Luftzone fehlt», «Topfboden trocken», «Licht aus», «Lüfter aus»)
  und `status-danger` auf `status-danger-soft` mit Rand; ein zweiter Tipp nimmt es zurück. Die Haupttaste heisst ohne
  gedrücktes Feld «Alles ok», mit einem «<Feld> melden» («Licht melden»), mit mehreren «n melden». Sie schreibt in
  einem Vorgang dieselben Ereignisse wie die Kurzprüfung des Rundgangs; die Meldezeile nennt bei einer Abweichung
  die Massnahme. Lange Wörter brechen an einem weichen Trennstrich um («Topf-boden»); der zugängliche Name steht
  ungetrennt im `aria-label`.
  - In Heute (`li.hv-aufgabe-dicht.hv-aufgabe-kurz`): eine schmale Titelzeile (`hv-aufgabe-kurz-kopf`: Symbol 20 dp,
    Titel, klein «Nicht ok? Antippen»), darunter in einer Zeile links die Felder (Abstand `space-1`) und
    rechts die Haupttaste (90 dp breit, mindestens 68 dp hoch, 21 sp, Zeilenhöhe 24 dp, Text bricht um); die Zeile ist rund 98 dp hoch. Kein
    «Mehr»: die Kurzprüfung kennt weder «Morgen» noch «Überspringen», und zum Gefäss führen die übrigen Zeilen der
    Ortskarte.
  - In der Maske Gefäss (`li.hv-aufgabe-umbruch.hv-aufgabe-kurz`): Symbol, Titel und klein «Nicht ok? Antippen», darunter die Felder über die ganze Breite, darunter die Haupttaste.
  - Hat der Ort keine Felder (keine Ebene im Rundgang-Plan), bleibt die Zeile eine gewöhnliche Zeile mit «Alles ok».
- **Sammelzeile «Keimung prüfen · n Sätze»** (Plan 227): Ab zwei fälligen Keimprüfungen in derselben Anzuchtbox steht
  in Heute eine Zeile statt einer je Satz, an der Stelle der ersten. Unter dem Titel stehen die Sorten mit Anzahl und
  die älteste Fälligkeit («Lollo Rossa × 2, Eichblatt × 1 · heute fällig»). Tasten: «Prüfen» (`secondary`, Link in
  die Maske Keimung je Box) und «Morgen» (`ghost`, nur wenn jeder Satz es erlaubt; verschiebt alle Sätze der Zeile).
  Kein «Öffnen». Nachbau `KeimBoxZeile`, die Gruppierung liefert `heuteZeilen()` in
  `src/domain/pflanzung/keimbox.ts`.
- **Nach dem Tipp**: Die Zeile verschwindet, die Meldezeile nennt, was gespeichert wurde, mit «Rückgängig machen»
  (Meldezeile.md). Während des Sendens und 400 ms danach sind alle Tasten und Links der Liste gesperrt (Links mit
  `aria-disabled="true"`, Aussehen wie gesperrte Tasten), damit ein Doppeltipper nicht die nachgerückte Zeile trifft.
- **Gewicht**: `data-gewicht` an der Zeile; «Ausserhalb» steht als Wort mit Symbol (`StatusBadge`) im Kopf der
  Ortskarte, nie nur als Farbe.
- Nachbau in `src/ui/Aufgabenzeilen.tsx`: `Aufgabenzeile` mit `a`, `wo` (`heute` oder `gefaess`) und `aktionen` aus
  `useAufgabenAktionen()`; die Tasten je Aufgabentyp liefert die reine Tabelle `aufgabenTasten()` in
  `src/domain/aufgaben-tasten.ts`.
