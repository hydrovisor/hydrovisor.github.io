# 0044 Temperaturhinweis unter 16 °C ohne Kultur

Datum: 6.12.2026 · Entschieden von: Tim (im Chat, Auswahl «Neutral») · Issue #335

## Ausgangslage

Konzept 7.5 (R10.5) gibt für eine Wassertemperatur unter 16 °C die Folge «zu kalt für Tomate und Chili» vor. Der Hinweis hängt nur an der Temperatur, nicht an der Belegung. Im Usability-Test des Leads vom 6.12.2026 stand er bei einem Gefäss mit Blattsalat.

## Entscheid

Die Folge des Auslösers `temp_tief` lautet «zu kalt für die Wurzeln». Grenze (unter 16.0 °C) und Massnahme («Raum heizen, Nachfüllwasser temperieren») bleiben. Kein Hinweistext nennt eine Kultur, die nicht aus den Eingaben stammt.

## Folgen

- Abweichung vom Wortlaut in Konzept 7.5 (Tabelle R10.5); die nächste Fassung des Konzepts übernimmt den Wortlaut mit Eintrag in Anhang B.2.
- `docs/spec/01_fachregeln.md` R10.5 nennt den neuen Wortlaut.
- Ein Hinweis je Kultur (etwa nur bei Tomate und Chili) ist damit nicht eingeführt; er bräuchte die Belegung als Eingabe.
