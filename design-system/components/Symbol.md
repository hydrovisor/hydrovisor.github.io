# Symbol

Linien-Symbole für Aufgabenarten, die Punkte der Kurzprüfung und die Bilder von Anzucht und Regal. Ein Symbol steht
immer neben einem Wort oder trägt einen zugänglichen Namen; es ersetzt nie den Text und trägt nie allein einen Status
(dafür `StatusBadge` und die drei Statussymbole).

- **Zeichnung**: Raster 24 × 24, Linie 2, runde Enden und Ecken, keine Füllung, Farbe der Schrift (`currentColor`), im
  Stil von Lucide (README «Symbole»). Mindestens 2 Einheiten Rand, keine Einzelheit kleiner als 2 Einheiten, damit das
  Symbol bei 20 dp noch lesbar ist.
- **Grösse**: `size-icon` (24 dp); über `--symbol-groesse` am Symbol oder an der Umgebung anders (20 dp in einer
  Textzeile, 32 dp in Kacheln; 24 dp in den Feldern der Kurzprüfung). Klasse `hv-symbol`.
- **Farbe**: `ink-muted` neben Text, `ink` in Feldern, die Statusfarbe nur zusammen mit Statussymbol und Wort.
- **Zugänglichkeit**: neben seinem Wort ist das Symbol Schmuck (`aria-hidden`); steht es für sich (Aufgabenart in der
  Aufgabenzeile), trägt es `role="img"` und `aria-label` mit dem Namen. Jedes Symbol trägt `data-symbol="<name>"`.
- **Namen** (deutsch ohne Umlaute, Liste `SYMBOLE` in `src/domain/symbole.ts`):

| Name | Bild | Verwendung |
|---|---|---|
| `gefaess` | Wanne mit Wasserlinie | Gefäss prüfen, Gefäss im Regalbild |
| `messen` | Messskala mit Zeiger | Messen |
| `messen_nachfuellen` | Messskala mit Tropfen | Messen und nachfüllen |
| `nachfuellen` | Tropfen mit Plus | Nachfüllen am Gefäss, Nachfüllen Kratky |
| `loesung_wechseln` | Tropfen zwischen zwei Pfeilen | Lösung wechseln |
| `ansatz` | Messbecher | Ansatz |
| `kontrolle` | Lupe mit Haken | Kontrolle am Folgetag |
| `kurzpruefung` | Klemmbrett mit Haken | Kurzprüfung |
| `belueftung` | Luftstein mit Blasen | Belüftung prüfen |
| `wurzeln` | Spross mit Wurzeln | Wurzeln prüfen |
| `temperatur` | Thermometer | Wärme prüfen, Wassertemperatur |
| `grundwasser` | Wasserhahn mit Tropfen | Grundwasser messen |
| `wuerfel` | Würfel | Würfel feucht, Würfelplatz |
| `deckel` | Box mit Deckel | Deckel öffnen |
| `abdeckung` | Haube mit Pfeil nach oben | Abdeckung entfernen |
| `keimung` | Keimling | Keimung prüfen |
| `umsetzen` | Topf mit Pfeil | Umsetzen |
| `blaetter` | Blatt | Station auf echte Blätter |
| `reservierung` | Lesezeichen | Reservierung prüfen |
| `reinigen` | Besen | Reinigen |
| `eigene` | Stern | eigene Aufgabe |
| `ernte` | Korb | Ernte |
| `pumpe` | Luftblasen | Kurzprüfung «Pumpe», Pumpen prüfen |
| `licht` | Glühlampe | Kurzprüfung «Licht» |
| `luefter` | Lüfterrad | Kurzprüfung «Lüfter» |
| `topfboden` | Topf im Wasser | Kurzprüfung «Topfboden» (Pegel berührt den Topfboden) |
| `luftzone` | Topf über dem Wasser | Kurzprüfung «Luftzone» |
| `kamera` | Fotoapparat | «Neues Saatgut erfassen», «Neu fotografieren», «Nächste Tüte» |
| `bild` | Bild mit Hügeln | «Galerie» in der Kamera |
| `stift` | Stift | Wert ändern (Wertzeile), «Von Hand» |
| `etikett` | Anhänger mit Loch | Sorte (Wertzeile) |
| `dunkel` | Mond | Dunkelkeimer (Wertzeile «Keimart») |
| `dauer` | Uhr | Keimdauer (Wertzeile) |
| `kalender` | Kalenderblatt | Aussaat (Wertzeile) |
| `plus` | Plus | Packung hinzufügen |
| `haken` | Haken | Tüte gespeichert, Seite aufgenommen |
| `unlesbar` | Fotoapparat mit Kreuz | Tüte nicht lesbar |
| `kein_netz` | Funkwellen, durchgestrichen | kein Netz beim Hochladen oder Lesen |
| `weiter` | Pfeil nach rechts | «Weiter», «Diese säen», «Nächste Aufgabe» |
| `zurueck` | Winkel nach links | «Zurück» |
| `naechster` | Winkel nach rechts | nächstes Gefäss im Kopf der Maske «Gefäss» (Plan 417) |
| `rueckgaengig` | Pfeil zurück im Bogen | «Rückgängig» |
| `schliessen` | Kreuz | «Abwählen», «Abbrechen» |
| `heute` | Kalenderblatt mit Haken | «Zu Heute» |
| `vergroessern` | zwei Pfeile nach aussen | Tütenfoto gross zeigen |
| `loeschen` | Papierkorb | Taste «Entfernen» |
| `erneut` | Pfeil im Kreis | Taste «Erneut versuchen» |
| `drucken` | Drucker | Taste «Drucken» |
| `saeen` | drei Samen über der Furche | Taste «Säen» |
| `verschieben` | vier Pfeile vom Mittelpunkt | Taste «Verschieben» |
| `teilernte` | Schere | Taste «Teilernte» |
| `beenden` | Quadrat im Kreis | Taste «Beenden» |
| `verlaengern` | Kalenderblatt mit Plus | Taste «Verlängern» |
| `spaeter` | Uhr mit Pfeil | Taste «Aufschieben» |
| `ueberspringen` | Dreieck vor einem Strich | Taste «Überspringen» |
| `starten` | Dreieck | Taste «Starten» |
| `melden` | Fahne | Taste «Problem melden» |
| `phase` | Treppe | Taste «Phase wechseln» |
| `bluete` | Blüte | Taste «Blüte melden» |
| `strom` | Blitz | Taste «Stromausfall erfassen» |
| `alle` | zwei Haken | Taste «Alle wählen» |
| `kopieren` | zwei Blätter | Taste «Kopieren» |
| `mehr` | drei Punkte | Taste «Mehr oder weniger zeigen» |
| `ruhe` | zwei Striche | Taste «Ruhen lassen» |
| `push` | Glocke | Taste «Push» |
| `suchen` | Lupe | Taste «Suchen» |
| `ziel` | Zielscheibe | Taste «Ziel wählen» |
| `leeren` | Wanne mit Pfeil nach unten | Taste «Leeren» |
| `anlage` | Regal | Taste «Zur Anlage» |
| `saatgut` | Tüte | Taste «Zum Saatgut» |
| `pflanze` | Topf mit Blättern | Taste «Zur Pflanze» |
| `anmelden` | Pfeil in eine Tür | Taste «Anmelden» |
| `installieren` | Pfeil in eine Ablage | Taste «App installieren» |
| `nach_oben` | Pfeil nach oben | Taste «Nach oben springen» |
| `lesen` | offenes Buch | Taste «Nachlesen» |
| `einstellungen` | zwei Schieberegler | Taste «Zu den Einstellungen» |
| `dateien` | Ordner | Taste «Aus Dateien wählen» |

- Welche Aufgabenart welches Symbol trägt, steht in der Tabelle `AUFGABEN_SYMBOL` (`src/domain/symbole.ts`); die 21
  Aufgabenarten der Tabelle R5.2 haben je ein eigenes Symbol, die Aufgaben nach Stromausfall das der gleichen
  Tätigkeit.
- **Tasten**: Jede Taste mit einer Handlung trägt links neben dem Wort das Symbol dieser Handlung (unten «Tasten»).
- Ein neues Symbol kommt zuerst hier in die Tabelle, dann in `SYMBOLE` und in die Zeichnungen von
  `src/ui/bausteine/Symbol.tsx`; die Musterseite `#/muster` zeigt alle mit Namen.
- Nachbau: `Symbol` mit `name` und optional `titel` (zugänglicher Name).
- Nicht für Status (Kreis mit Haken, Dreieck, Quadrat mit Kreuz bleiben `StatusIcon`) und nicht als einzige
  Beschriftung einer Taste.

## Tasten

Gleiche Handlung, gleiches Symbol in der ganzen App; ein Symbol steht nie für zwei Handlungen (Entscheide 0060 und 0063).
«…» steht für ein beliebiges Stück Text. Passt ein Wort genau, gilt diese Zeile vor einem Muster mit «…». Eine neue Taste
nimmt ein Wort dieser Tabelle oder ergänzt es hier; `tests/unit/tasten-symbol.test.ts` vergleicht den Quelltext damit.

| Handlung | Wörter | Symbol |
|---|---|---|
| Festhalten, bestätigen | «Speichern», «Speichern …», «… speichern», «Speichern und Etikett drucken», «Speichern und nächstes erfassen», «Übernehmen», «Alle übernehmen», «Vorschlag übernehmen», «Erledigt», «Alles ok», «Pegel ok», «Wurzeln ok», «Deckel geöffnet», «Abdeckung entfernt», «Nachgefüllt», «… gegeben», «Als gedruckt bestätigen», «Saatempfehlung bestätigen», «Ohne Rückseite», «Ohne Rückseite speichern», «Auskneifen und weiter», «Blüte nutzen, weiter» | `haken` |
| Weitergehen | «Weiter», «Weiter mit …», «Weiter wechseln», «Fortsetzen», «… fortsetzen», «Nächste Aufgabe: …», «Diese säen», «Ohne KI weiter», «Ohne Rückseite weiter» | `weiter` |
| Zurückgehen | «Zurück», «Zurück zu …», «Alle Gemüse» | `zurueck` |
| Zum Nachbargefäss blättern | Kennung des Ziels unter dem Winkel, «2.2» | `zurueck`, `naechster` |
| Abbrechen, schliessen | «Abbrechen», «Wechsel abbrechen», «Schliessen», «Feld schliessen», «Abwählen» | `schliessen` |
| Rückgängig machen | «Rückgängig», «Wiederherstellen», «Wieder vorrätig» | `rueckgaengig` |
| Dazunehmen | «… hinzufügen», «… erfassen», «Anlage anlegen», «Weitere» | `plus` |
| Ändern | «Ändern», «… ändern», «Korrigieren», «… korrigieren», «Menge eintragen», «Ziel-EC eingeben», «Von Hand», «Von Hand ausfüllen», «Ist eine andere Sorte» | `stift` |
| Entfernen | «Entfernen», «Entfernen bestätigen», «Gefäss entfernen», «Löschen», «Löschen bestätigen» | `loeschen` |
| Erneut versuchen | «Erneut senden», «Erneut lesen», «Speichern wiederholen», «Neu laden» | `erneut` |
| Säen | «Säen», «Jetzt säen», «Weiter säen», «Neu bepflanzen», «Säen öffnen», «… säen», «Aussaat erfassen» | `saeen` |
| Keimung prüfen | «Keimung prüfen» | `keimung` |
| Prüfen | «Prüfen», «Gefäss prüfen», «Gefässe prüfen», «Schreibweg prüfen» | `kurzpruefung` |
| Messen | «Messen», «Jetzt: Messen», «Leitungswasser messen» | `messen` |
| Nachfüllen | «Nachfüllen» | `nachfuellen` |
| Lösung wechseln | «Lösung wechseln», «Lösung wechseln in …», «Wechseln …» | `loesung_wechseln` |
| Ansetzen | «Ansetzen» | `ansatz` |
| Leeren | «Leeren» | `leeren` |
| Umsetzen | «Umsetzen», «Wie geplant umsetzen» | `umsetzen` |
| Ziel wählen | «Ziel wählen», «Anderes Loch», «Box wechseln» | `ziel` |
| Verschieben | «Verschieben», «Zurückstellen» | `verschieben` |
| Abernten | «Abernten», «Alle … abernten», «Jetzt abernten», «Sofort ernten und beenden» | `ernte` |
| Teilernte | «Teilernte» | `teilernte` |
| Phase wechseln | «Phase wechseln», «Phase» | `phase` |
| Blüte melden | «Blüte melden» | `bluete` |
| Problem melden | «Problem», «Auffällig», «… melden» | `melden` |
| Aufschieben | «Morgen», «Noch nicht», «In der Station lassen», «Am Ende korrigieren» | `spaeter` |
| Überspringen | «Überspringen», «… überspringen» | `ueberspringen` |
| Beenden | «Beenden», «Rundgang beenden», «Überzählige beenden», «Kein Saatgut mehr» | `beenden` |
| Verlängern | «Verlängern um … Tage» | `verlaengern` |
| Starten | «Rundgang starten…», «Einweichen starten» | `starten` |
| Stromausfall erfassen | «Stromausfall erfassen», «Stromausfall erfassen · …» | `strom` |
| Alle wählen | «Alle wählen», «Alle freien wählen» | `alle` |
| Kopieren | «Duplizieren», «Als Text kopieren» | `kopieren` |
| Mehr oder weniger zeigen | «Weitere Aktionen», «Alle Deckel zeigen», «Nur passende zeigen», «Nicht empfohlen (…) anzeigen» | `mehr` |
| Ruhen lassen | «Ruhen lassen», «Ruhe aufheben» | `ruhe` |
| Push | «Push einrichten», «Push einrichten und Test-Push senden», «Push prüfen», «Test-Push senden» | `push` |
| Suchen | «Recherche starten», «Nach neuer Version suchen» | `suchen` |
| Drucken | «Drucken», «… drucken», «Druckansicht öffnen», «Etiketten» | `drucken` |
| Fotografieren | «Neues Saatgut erfassen», «Neu fotografieren», «Nächste Tüte», «Tüte lesen», «Vorder- und Rückseite aufnehmen», «Fotos nachtragen · … ohne Foto», «Foto aufnehmen», «Foto ersetzen», «Tütenfoto ergänzen» | `kamera` |
| Aus der Galerie wählen | «Aus Galerie wählen», «Galerie» | `bild` |
| Aus Dateien wählen | «Aus Dateien wählen» | `dateien` |
| Anmelden | «Anmelden» | `anmelden` |
| App installieren | «App installieren» | `installieren` |
| Nach oben springen | «Nach oben springen» | `nach_oben` |
| Nachlesen | «Info öffnen», «Anleitung «Gerät neu»» | `lesen` |
| Zu den Einstellungen | «Zu den Einstellungen» | `einstellungen` |
| Zu Heute | «Zu Heute», «Heute öffnen» | `heute` |
| Zum Gefäss | «Zum Gefäss», «Zum Gefäss …», «Gefäss öffnen», «Öffnen» | `gefaess` |
| Zur Anlage | «Zur Anlage», «Anlage öffnen», «Anlage … öffnen», «Anlagen verwalten» | `anlage` |
| Zum Saatgut | «Zum Saatgut», «Saatgut öffnen», «Saatgut verwalten», «Sorte öffnen» | `saatgut` |
| Zur Pflanze | «Pflanze öffnen» | `pflanze` |

- «Prüfen» trägt `kurzpruefung`, in Heute und in der Maske Gefäss. Einzige Ausnahme: In der Aufgabenzeile «Keimung prüfen»
  steht `keimung`, weil die Taste zur Keimung führt.
- Welche Tasten kein Symbol tragen, steht in `Button.md` «Ohne Symbol».
