# Tuetenfoto

Zeigt das Foto der Saattüte: im Detail einer Sorte beim Säen neben den Werten (`Steckbrief.md`) und gross im `Blatt` (Säen und Saatgut). Entscheide 0023 und 0060, Pakete #207, #211 und #401. Die Aufnahme bleibt am Schreibtisch: `Kamera` für Vorder- und Rückseite in einem Zug, `PhotoField` für eine einzelne Seite.

- Props: `bild` (Vorderseite, URL), `rueckseite` (URL), `hinweis` (`'offline'` oder `'laedt'`), `leerText` (zweite Zeile des Platzhalters), `ansicht` (`'schmal'` oder `'gross'`), `start` (Seite am Anfang), `onVergroessern(seite)`, `onFehler(seite)`.
- Fläche `surface-sunken`, Radius `radius-lg`; das Foto füllt sie mit `object-fit: contain`. `schmal` füllt die Spalte im Steckbrief (146 dp breit, mindestens 250 dp hoch, passend zu Hochformatfotos), `gross` die Höhe des Blatts. Alternativtext «Tütenfoto Vorderseite» bzw. «Tütenfoto Rückseite».
- **Wischen** (Konzept 6.3; die zweite Wischgeste der App ist das `Reiterband` in «Anlagen»): Beide Seiten liegen nebeneinander in einem Band, das waagrecht scrollt und je Seite einrastet (`hv-tuetenfoto-band`). Die nicht gezeigte Seite ist für Vorlesehilfen ausgeblendet.
- **Ohne Wischen:** Unten im Foto steht die Anzeige der Seite (`hv-tuetenfoto-marke`: zwei Punkte und «Vorderseite» oder «Rückseite», `ink-on-brand` auf `surface-brand`). Sie ist eine Taste über die ganze Breite des Fotos, `size-touch-regal` hoch, mit dem Namen «Vorderseite, Rückseite zeigen» in der Gruppe «Seite der Tüte». Wischen greift auch auf ihr. In der grossen Ansicht schieben die Pfeiltasten das Band.
- Mit `onVergroessern` öffnet ein Tipp aufs Foto die grosse Ansicht mit derselben Seite («Tütenfoto vergrössern», Zeichen `vergroessern` oben rechts).
- Nur eine Seite vorhanden: diese Seite ohne Anzeige und ohne Wischen.
- Ohne Foto (`hv-tuetenfoto-leer`): gestrichelter Rand `line-control`, Kamerasymbol 40 px, «Noch kein Tütenfoto» (Stil `body`, `ink`) und darunter `leerText`, Vorgabe «Das Foto ergänzt du am Schreibtisch unter Saatgut.» (Stil `small`, `ink-muted`); `role="img"` mit «Noch kein Tütenfoto» als Name.
- Foto vorhanden, aber nicht ladbar (`hinweis="offline"`, ohne Verbindung oder Link abgelaufen): derselbe Platzhalter mit «Foto nur mit Verbindung» und «Das Foto lädt, sobald du wieder online bist.»; `role="img"` mit «Foto nur mit Verbindung».
- Link wird geholt (`hinweis="laedt"`): Fläche wie der Platzhalter mit dem Text «Foto wird geladen» (Stil `small`, `ink-muted`), `role="img"` mit «Tütenfoto wird geladen» und `aria-busy`. Die Maske holt den Link mit Frist (8 s); danach gilt «offline».
- Lädt ein Bild nicht (`onFehler(seite)`, z. B. Link abgelaufen), signiert die Maske einmal neu und zeigt danach «Foto nur mit Verbindung».
- Bei `prefers-reduced-motion` springt das Band beim Tipp ohne Bewegung.
- Fotos kommen über signierte Links mit 60 s Gültigkeit aus dem privaten Bucket `saattueten`; den Link holt die Maske, der Baustein zeigt nur URLs.
