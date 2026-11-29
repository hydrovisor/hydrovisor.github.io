# 0038 Probe «Gerät neu» mit zweitem Chrome-Profil entfällt

Datum 29.11.2026 · Entscheid von Tim

**Tims Wortlaut im Chat (29.11.2026):** «Punkt 4 mit den Schritten 1 bis 8 lassen wir weg. Ich habe dies bereits mit dem Erstprofil gemacht und alle Punkte erfüllt. Ich möchte die Entwicklungszeit verkürzen und wir lassen den Schritt weg.»

## Entscheid

1. **Die getrennte Probe «Gerät neu» mit einem zweiten Chrome-Profil und die Zeitmessung unter 20 Minuten (UC0-AK8, Issue #98) entfallen.** Tim hat die Schritte 1 bis 8 der Anleitung `docs/anleitung/geraet-neu.md` mit dem Erstprofil durchlaufen und alle erfüllt: Chrome öffnen, Anmelden, Installieren, Push abonnieren, Test-Push, Link-Freigabe, dauerhafter Speicher, Akku-Optimierung.
2. **Schritt 9** (Etikett scannen, Messung speichern und zurücknehmen) wird nicht eigens geprobt. Der Scan ist mit #85 abgenommen, das Messen prüft die Inbetriebnahme (#87) und die Messwoche ab 1.1.2027.
3. Die Anleitung «Gerät neu» bleibt für einen echten Gerätewechsel gültig.

## Folgen

- Issue #98 wird ohne Messung geschlossen (Grund «nicht geplant»), mit Verweis auf diesen Entscheid. Im Sammelauftrag #144 ist die Zeile gestrichen.
- `docs/anleitung/geraet-neu.md`, Abschnitt «Zeit messen», verweist auf diesen Entscheid.
- UC0-AK8 zählt in der Auswertung (Konzept 8.3, 13.5) als nicht gemessen. Die Anforderung aus Konzept 11.7 deckt die Anleitung ab.
- Das Dokument `docs/input/use_cases_f4.md` bleibt unverändert, weil es Tims Eingabe ist. Dieser Entscheid gilt daneben.
