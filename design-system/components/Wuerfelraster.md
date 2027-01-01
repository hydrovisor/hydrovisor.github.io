# Würfelraster

Anzeige einer Anzuchtbox mit ihren Würfelplätzen (Issue #319, Entscheid 0041; Konzept 5.8, R6.3). Ohne `tipp` und `wahl` reine Anzeige; in «Keimung prüfen» mit `tipp` (Abschnitt «Antippbar»), in der Maske der Box und beim Säen mit `wahl` (Abschnitt «Wählbar»).

- Raster aus Reihen und Plätzen je Reihe. Reihe 1 liegt links, hinten steht je Reihe ein Kärtchen («R1» bis «R5» als Kopf oben). Platz 1 liegt vorne, also unten in der Grafik wie beim Deckel, so wie Tim vor dem Regal steht. Würfelplatz «Reihe.Platz»: 1.1 vorne links, 1.2 dahinter, 2.1 vorne in der zweiten Reihe.
- Dieselbe Nummernordnung wie die Löcher im `Deckel` (Loch 1 vorne links, spaltenweise von vorne nach hinten, E9): Würfelnummer n hat die Reihe ⌈n/P⌉ und den Platz ((n−1) mod P)+1 (`wuerfelplatz()` in `src/domain/anzucht/wuerfel.ts`).
- In der Anzeige sind Würfel Quadrate `size-loch` (48 dp) mit `radius-sm`, auch in Regal-Masken: Das Raster ist keine Taste, deshalb gilt die 68-dp-Regel nicht (Plan 319 A8). 5 Reihen brauchen 5 × 48 + 4 × 8 + 2 × 8 = 288 dp und passen ohne Scrollen auf 360 dp, auch in einer Satzkarte beim Säen (Plan 323); breitere Raster scrollen waagrecht im Rahmen `hv-deckel-rahmen`.
- Zustände nie nur über Farbe: Ein freier Würfel zeigt seine Nummer («1.1») mit Rand `line-control`. Ein belegter Würfel (`hv-wuerfel-belegt`) zeigt die Nummer und darunter die Marke des Satzes («S1», `hv-wuerfel-marke`) auf `brand-soft` mit dickerem Rand `brand`. Die Liste unter dem Raster löst die Marken auf («S1 Salat Lollo Rossa · 1.1 bis 1.4»). Ein doppelt vergebener Würfel (zwei Säen-Vorgänge vor dem Nachladen) zeigt beide Marken («S1·S2») und nennt beide Sorten («Würfel 1.1, Salat Lollo Rossa, Rucola»).
- Zustand «neu» (Säen, Plan 323): beim Säen vorgemerkte, noch nicht gespeicherte Würfel (`hv-wuerfel-neu`) haben einen gestrichelten Rand `brand` in der Breite des belegten Würfels auf `surface` und die Marke «neu»; der Name lautet «Würfel 1.1, neu für Salat Lollo Rossa».
- Zugänglich: Die Gruppe heisst «Anzuchtbox A1» (`role="group"`), jeder Würfel ist `role="img"` mit dem Namen «Würfel 1.1, Salat Lollo Rossa» bzw. «Würfel 1.5, frei».
- Kanten: «hinten» über den Reihenköpfen, «vorne · Gang» unter dem Raster (`hv-wuerfelraster-kante`).
- Props: `kennung`, `raster` (`{ reihen, plaetzeJeReihe }`), `wuerfel` (`{ nr, text, sorte?, marke?, marken?, neu? }[]` aus `wuerfelRaster()` bzw. `wuerfelMitNeuen()`).
- Klassen: `hv-wuerfelraster`, `hv-wuerfelraster-kopf`, `hv-wuerfelraster-kante`, `hv-wuerfel`, `hv-wuerfel-belegt`, `hv-wuerfel-neu`, `hv-wuerfel-marke`.

## Antippbar (Keimung prüfen, Issue #344)

In `#/keimung/box/<code>` ist jeder Würfel eines fälligen Satzes eine Taste. Lage, Köpfe und Kanten wie oben.

- Mass: Quadrat `size-wuerfel-tipp` (56 dp), Abstand `space-2`. Seitlicher Rand `space-1` (`hv-wuerfelraster-tipp`): 5 Reihen brauchen 5 × 56 + 4 × 8 + 2 × 4 + 2 = 322 dp und passen in die Seitenbreite von 328 dp bei 360 dp; mit `size-touch-regal` (68 dp) wären es 382 dp. Darum gilt hier 56 dp statt der 68-dp-Regel der Regal-Masken (Issue #344). Breitere Raster scrollen waagrecht im Rahmen.
- Ein Würfel ist ein Schwamm mit m gesäten Samen. Ein Tipp wechselt gekeimt → teils → nicht gekeimt → gekeimt; mit einem Samen ohne «teils». Keine Wischgeste, kein langes Drücken.
- Zustände, nie nur über Farbe (Symbol oder Zahl im Würfel, Wort im Namen):

| Zustand | Klasse | Inhalt | Farben | Name |
|---|---|---|---|---|
| gekeimt (vorbelegt) | `hv-wuerfel-gekeimt` | Symbol `keimung`, Kürzel | `status-ok` auf `status-ok-soft` | «Würfel 2.3, Basilikum Genoveser, gekeimt» |
| teils | `hv-wuerfel-teils` | Kürzel, Zahl «3/5» (`hv-wuerfel-zahl`) | `status-warn` auf `status-warn-soft` | «Würfel 2.3, Basilikum Genoveser, teils, 3 von 5 Samen» |
| nicht gekeimt | `hv-wuerfel-nicht` | Statussymbol «Quadrat mit Kreuz» (`StatusIcon` `danger`), Kürzel | `status-danger` auf `status-danger-soft` | «Würfel 2.3, Basilikum Genoveser, nicht gekeimt» |
| fest (nicht fällig, geprüft, in der Liste, doppelt belegt) | `hv-wuerfel-fest` | Kürzel, gestrichelter Rand | `ink-muted` auf `surface-sunken` | «Würfel 4.1, Rucola, nicht fällig» |
| leer | `hv-wuerfel-leer` | Platz «3.5» | `ink-muted`, dünner gestrichelter Rand | «Würfel 3.5, frei» |

- Feste und leere Würfel sind keine Tasten (`role="img"`). Der zuletzt getippte Würfel trägt `hv-wuerfel-gewaehlt` (Rand 4 dp); steht er auf «teils», erscheint unter dem Raster ein `Stepper` «n von m Samen» (1 bis m − 1) mit dem Namen «Würfel 2.3, Basilikum Genoveser».
- Kürzel: zwei Zeichen je Sorte, eindeutig in der Box (`sortenKuerzel()`); die Legende unter dem Raster löst sie auf (`hv-keimraster-legende`, «**Lo** Salat Lollo Rossa Loka»).
- Zähler unter dem Raster als Marken mit Symbol, Wort und Zahl (`hv-keimraster-zaehler` mit `hv-marke hv-marke-ok` «gekeimt 12», `hv-marke-warn` «teils 1», `hv-marke-danger` «nicht 1»); sie zählen Würfel.
- Hell und Dunkel nur über die Tokens.
- Props zusätzlich: `tipp` (`{ wuerfel: KeimWuerfel[], wert(pflanzungId), gewaehlt?, gesperrt?, onTipp(wuerfel) }` aus `keimRasterZuordnung()` in `src/domain/anzucht/keimraster.ts`); mit `tipp` entfällt `wuerfel`.
- Klassen zusätzlich: `hv-wuerfelraster-tipp`, `hv-wuerfel-tipp`, `hv-wuerfel-gekeimt`, `hv-wuerfel-teils`, `hv-wuerfel-nicht`, `hv-wuerfel-fest`, `hv-wuerfel-leer`, `hv-wuerfel-gewaehlt`, `hv-wuerfel-zahl`.

## Wählbar (Säen und Box, Issue #388)

Zuerst das Feld, dann die Handlung (Entscheid 0058). In der Maske der Anzuchtbox und beim Säen (Schritt 2, je Box ein Raster vor ihren Satzkarten) sind die wählbaren Würfel Tasten. Masse wie «Antippbar»: Quadrat `size-wuerfel-tipp` (56 dp) statt der 68-dp-Regel, weil fünf Reihen sonst nicht auf 360 dp passen.

- Ein Tipp schaltet einen Würfel ein oder aus, mehrere sind wählbar. Beim Säen ersetzt der erste Tipp den Vorschlag der App (`naechsteWahl()`). Keine Wischgeste, kein langes Drücken.
- Zustände, nie nur über Farbe (Marke oder Haken im Würfel, Wort im Namen):

| Zustand | Klasse | Inhalt | Farben | Name | Taste |
|---|---|---|---|---|---|
| frei | – | Platz «1.3» | `surface`, Rand `line-control` | «Würfel 1.3, frei» | ja |
| gewählt (Box) | `hv-wuerfel-wahl` | Platz, Symbol `haken` | `on-brand` auf `brand` | «Würfel 1.3, frei, gewählt» | ja, `aria-pressed` |
| gewählt (Säen) | `hv-wuerfel-wahl` | Platz, Marke «S1» | `on-brand` auf `brand` | «Würfel 1.3, gewählt für Chili Prairie Fire» | ja, für die aktive Sorte |
| Vorschlag (Säen) | `hv-wuerfel-neu` | Platz, Marke «neu» | gestrichelter Rand `brand` auf `surface` | «Würfel 2.1, neu für Chili Prairie Fire» | ja, für die aktive Sorte |
| andere Sorte des Vorgangs | `hv-wuerfel-fremd` | Platz, Marke | `ink-muted` auf `surface-sunken`, gestrichelter Rand | wie Vorschlag oder gewählt, mit der anderen Sorte | nein |
| belegt | `hv-wuerfel-belegt` | Platz, Marke «S1» (Box) oder «bel.» (Säen) | wie Anzeige | «Würfel 1.1, Tomate Vilma F1» | nur in der Box |

- Belegte Würfel sind beim Säen nie Tasten (`role="img"`). In der Box öffnet der Tipp ihre Handlungen; der gewählte belegte Würfel trägt `hv-wuerfel-gewaehlt` (Rand 4 dp). Es gilt immer nur eine Auswahl: freie Würfel oder ein belegter.
- Stehen beim Säen mehrere Sorten in derselben Box, wählt ein `Choice` (einzeln, Zeile) «Sorte für die Würfel» über dem Raster, für welche Sorte ein Tipp gilt.
- Leiste unten in der Box (`hv-wuerfelleiste`, haftet über der Navigation): ohne Wahl «Säen» (sekundär), mit Wahl «2 Würfel säen» (primär), beim belegten Würfel Titel «Würfel 1.1» und je Pflanze ein Eintrag (`hv-wuerfelleiste-eintrag`) mit Sorte, Phase und den Tasten «Keimung prüfen» (solange offen), «Verschieben» (solange ein Würfel frei ist) und «Pflanze öffnen». Die Tasten stehen in einer Zeile, ihr Text bricht um und bleibt im Rand. Dieselbe Leiste trägt in der Maske «Gefäss» die Handlungen zum gewählten Loch, dort nur mit einer Auswahl (`Deckel.md`, Issue #390).
- Props zusätzlich: `wahl` (`{ wuerfel: WahlWuerfel[], gesperrt?, onTipp(nr) }` aus `boxRasterWahl()` bzw. `saatRasterWahl()` in `src/domain/anzucht/wuerfelwahl.ts`); mit `wahl` entfällt `wuerfel`.
- Klassen zusätzlich: `hv-wuerfel-wahl`, `hv-wuerfel-fremd`, `hv-wuerfelleiste`, `hv-wuerfelleiste-titel`, `hv-wuerfelleiste-eintrag`, `hv-wuerfel-handlungen`.

## Verschieben (Box, Issue #389)

«Verschieben» in der Leiste eines belegten Würfels sucht einen freien Würfel derselben Box (Entscheid 0058 Punkt 7). Raster und Masse wie «Wählbar»; `wahl.wuerfel` kommt aus `verschiebRasterWahl()`.

| Zustand | Klasse | Inhalt | Farben | Name | Taste |
|---|---|---|---|---|---|
| Quelle | `hv-wuerfel-quelle` | Platz, Symbol `umsetzen` | `ink` auf `brand-soft`, Rand 4 dp gestrichelt `brand` | «Würfel 1.1, Tomate Vilma F1, wird verschoben» | nein |
| frei (Ziel) | – | Platz «2.4» | wie «Wählbar» | «Würfel 2.4, frei» | ja |
| belegt | `hv-wuerfel-belegt` | Platz, Marke «S1» | wie Anzeige | «Würfel 1.2, Tomate Vilma F1» | nein |

- Leiste: Titel «Tomate Vilma F1 von 1.1 verschieben», Zeile «Freien Würfel antippen» (volle Box «Kein freier Würfel»), «Abbrechen» (sekundär, volle Breite); ein Fehler steht als `Notice` dazwischen, der Zustand bleibt.
- Der Tipp auf einen freien Würfel speichert sofort; die `Meldezeile` zeigt «Tomate Vilma F1 auf 2.4 verschoben» mit «Rückgängig machen».
