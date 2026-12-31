# 0055 Neues Saatgut erfassen: vier Tipps, neue Art als KI-Vorschlag

Datum: 31.12.2026 · Entschieden von: Tim (im Chat, Prototyp <https://claude.ai/artifact/S5YVwYvZebmtq6X9aFBBKK>, Freigabe «Ja, so umsetzen») · Issue #380

## Ausgangslage

«Tüte erfassen» steht als kleine Taste neben dem Titel. Der Ablauf hat eine Zwischenseite vor der Kamera, danach ein Formular mit Auswahllisten. Kennt die App die Art nicht (Probe mit Minze), endet er bei «Wähle die Art»; der Ausweg «Von Hand erfassen» verliert die Fotos.

## Entscheid

1. Unter «Säen» steht «Neues Saatgut erfassen», beide volle Breite, 68 dp, mit Symbol. «Tüte erfassen» im Kopf entfällt (ersetzt Entscheid 0045 Punkt 5 und, für den Weg «Von Hand», Punkt 1).
2. Die Taste öffnet sofort die Kamera. Nach Vorder- und Rückseite liest die KI von selbst. «Stimmt das?» zeigt die gelesenen Werte; Antippen korrigiert. «Speichern» schliesst ab: vier Tipps.
3. Kennt die App die Art nicht, schlägt die KI deutschen Namen, botanischen Namen und Kulturgruppe vor. Der Vorschlag trägt das Kennzeichen «neue Art» und gilt erst mit «Speichern». **Abweichung vom Konzept 11.3 und K3** («die KI liest nur, was auf der Tüte steht»): Die acht Tütenfelder bleiben streng beim Gedruckten; die Zuordnung steht getrennt davon.
4. Fotos bleiben bei fehlendem Netz, unlesbarer Tüte und «Von Hand ausfüllen» erhalten.

## Folgen

- Werte einer neuen Art erbt sie wie bisher von der Leitkultur ihrer Kulturgruppe (Klasse D, Vermerk «Leitkultur»); die Recherche ergänzt danach.
- Keine Migration: `wissen_app_schreiben('art_neu')` besteht.
- Die erste Sortenzeile rutscht um eine Taste nach unten (bisher höchstens 280 px, neu höchstens 360 px).
- Die nächste Fassung des Konzepts führt UC4 und 11.3 nach, mit Eintrag in Anhang B.2.
