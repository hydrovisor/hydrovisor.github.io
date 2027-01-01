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
| `rueckgaengig` | Pfeil zurück im Bogen | «Rückgängig» |
| `schliessen` | Kreuz | «Abwählen», «Abbrechen» |
| `heute` | Kalenderblatt mit Haken | «Zu Heute» |
| `vergroessern` | zwei Pfeile nach aussen | Tütenfoto gross zeigen |

- Welche Aufgabenart welches Symbol trägt, steht in der Tabelle `AUFGABEN_SYMBOL` (`src/domain/symbole.ts`); die 21
  Aufgabenarten der Tabelle R5.2 haben je ein eigenes Symbol, die Aufgaben nach Stromausfall das der gleichen
  Tätigkeit.
- **Tasten (Plan 401, Entscheid 0060):** Jede Handlung trägt in der ganzen App dasselbe Symbol links neben dem Wort:
  säen `keimung`, speichern `haken`, eine weitere dazu `plus`, sonst nach der Tabelle. Mit Plan 401 in Säen und in den
  Bestätigungen nach dem Speichern; die übrigen Masken folgen.
- Ein neues Symbol kommt zuerst hier in die Tabelle, dann in `SYMBOLE` und in die Zeichnungen von
  `src/ui/bausteine/Symbol.tsx`; die Musterseite `#/muster` zeigt alle mit Namen.
- Nachbau: `Symbol` mit `name` und optional `titel` (zugänglicher Name).
- Nicht für Status (Kreis mit Haken, Dreieck, Quadrat mit Kreuz bleiben `StatusIcon`) und nicht als einzige
  Beschriftung einer Taste.
