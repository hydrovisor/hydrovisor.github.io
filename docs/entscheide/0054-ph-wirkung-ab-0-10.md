# 0054 Wirkung des pH-Minus erst ab 0.10 Senkung

Datum 31.12.2026 · Entscheid von Tim im Chat · Issue #378 · ändert Konzept R4.14 (v1.19, E54)

**Frage des Lead:** «Sollen für den pH-Minus-Vorschlag nur noch Senkungen ab 0.10 zählen?» **Tims Antwort (31.12.2026):** «Ja, ab 0.10». Damit ist seine frühere Wahl vom selben Tag, die pH-Regel zu lassen wie sie ist, überholt.

## Ausgangslage

Die App lernt aus den letzten fünf pH-Korrekturen, wie stark pH-Minus wirkt (w, Sicht `v_ph_wirkung`). Bisher zählte jede Senkung über 0. Seit der pH mit zwei Nachkommastellen erfasst wird (Entscheid 0052), kommen Senkungen wie 0.02 vor. Der Messstift ist auf ± 0.1 genau; eine so kleine Senkung kann ein Messfehler sein und macht w und den nächsten Vorschlag zu gross.

## Entscheid

Für w zählen nur pH-Korrekturen mit einer Senkung von mindestens 0.10. Genau 0.10 zählt.

## Umsetzung (A, Lead)

- Gilt für flüssig (ml) und Pulver (mg).
- Die letzten fünf sind die letzten fünf, die zählen; kleinere Senkungen belegen keinen Platz.
- Ohne zählende Korrektur gilt der Startwert der Form (0.1 ml bzw. 10 mg je Liter je 0.1 pH).
- Kleine Senkungen bleiben gespeichert und im Verlauf sichtbar.
- Der Säurebedarf (R4.13) ändert nicht.

## Folgen

- Konzept v1.19 trägt die Regel; gebaut wird sie mit #378 (additive Migration, `create or replace view`). Bis zu dessen Auslieferung rechnet die App wie bisher.
