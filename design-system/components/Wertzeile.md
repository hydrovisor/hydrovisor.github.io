# Wertzeile

Ein gelesener Wert zum Prüfen (Plan 380, Entscheid 0055): Symbol, Begriff, Wert, Stift. Die ganze Zeile ist ein Knopf und öffnet das `Blatt` mit genau diesem Wert.

- Aufbau: Liste `hv-wertliste` (Karte, `surface-raised`, Trennlinien), je Zeile `hv-wertzeile`, mindestens 56 px hoch. Begriff 13 px in `ink-muted`, Wert 17 px, 600. Darunter wahlweise ein Zusatz, zum Beispiel «Mentha spicata · Ausdauernde Kräuter».
- Kennzeichen neben dem Wert als `hv-badge-info`, zum Beispiel «neue Art» für einen Vorschlag der KI.
- Zugänglicher Name: «<Begriff>: <Wert>, ändern».
- Fehlt ein Wert, steht das als Wort: «nicht auf der Tüte» oder «offen» (`ink-muted`), bei Pflichtwerten «fehlt» (`status-danger`). Nie nur Farbe.
- Gesperrt (nach einem Teilerfolg beim Speichern): ohne Stift, `disabled`.
- Während die KI liest, dieselbe Liste mit Balken (`hv-wertzeile-platz`) und `aria-hidden`.
- Korrektur im Blatt: Tasten 68 px; Keimart übernimmt mit einem Tipp, die übrigen Werte mit «Übernehmen».
