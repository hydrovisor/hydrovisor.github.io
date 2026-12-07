# Card

Rahmt eine Einheit am Regal (Ebene, Gefäss, Nährlösung) mit Titel, Inhalt und Aktionen.

- Props: `title`, `meta` (z. B. «Zuletzt gemessen 14:20»), `footer` (Buttons, `compact`), `tone="brand"` für die Markenfläche (Kopf der Startseite, Nährlösung); Inhalt als `children`.
- Werte in der Karte mit den Stilen `value` und `unit`, Status mit `StatusBadge`.
- Karten nicht verschachteln. Abstand zwischen Karten `space-6`.
- **Kennzeichen im Kopf** (`kopf`, Plan 353): rechts neben dem Titel ein `StatusBadge` («Vorrat» mit «Vorrätig»), senkrecht mittig (`hv-card-head-mitte`).
- **Aufklappkarte** (`hv-card hv-card-aufklapp`, Plan 353): Der Titel der Karte ist eine Aufklappzeile (Aufklappzeile.md), zugeklappt ist die Karte nur diese Zeile («Quellen · 8 anzeigen», «Tütenfotos · 2 Seiten anzeigen»); der Inhalt folgt direkt darunter.
