# Auftrag W0 Runde 16 (Issue #295, 28.11.2026)

Koordinator: Lead (Entscheid 0018). Anlass: Nach der Gesamtfreigabe (#292) liefert `v_sollwert` für den Nüsslisalat (`valerianella_locusta`, Kulturgruppe `blattsalat`, Sorte «Dunkelgrüner vollherziger 2», Kulturform `kopf`, Ernte der ganzen Rosette) vier Grössen nur aus Kulturgruppe oder Standardprofil (Klasse D, Prüfauftrag nach R1.4). Massgebend sind Konzept v1.12 9.1 bis 9.4 und `docs/w0/ablauf.md` (Annahmen 2 und 3). Ein Rechercheur, Arbeitsdateien `teile/blattsalat/`.

Die Anlage: Indoor-Regal mit LED, Ebene 3 «Kratky belüftet» (ein Ansatz je Satz, kein Umwälzen, Luft nur zeitweise). Die Phasen der App: Keimung (Saat bis Keimblätter entfaltet), Anzucht (bis zum Umsetzen in den Netztopf), Wachstum (bis zur Ernte). Blüte und Fruchtbildung sind für Nüsslisalat `entfaellt` (freigegeben), dort wird nichts gesucht.

## Gesuchte Zeilen (`profilwert.csv`, `ebene = art`, `bezug = valerianella_locusta`)

| zeile_id | heute (Kulturgruppe oder Standard) | gesucht |
|---|---|---|
| `pw.valerianella_locusta.anzucht.bbch` | 10 bis 13 (Blattsalat; Ende nach einer Salatquelle) | BBCH-Codespanne der Anzucht für Nüsslisalat: Beginn 10 (Keimblätter entfaltet), Ende = Stadium beim Umsetzen, belegt durch eine Quelle, die den Zustand der Nüsslisalat-Sämlinge beim Umsetzen nennt (Blattzahl, «true leaves»), und die BBCH-Monografie (Skala «Leaf vegetables not forming heads», PDF S. 122, Fussnote 1 für Arten mit Rosettenwuchs; so ist `pw.valerianella_locusta.keimung.bbch` freigegeben). Zwei Belege in einer Zeile sind nicht möglich: je Quelle ein Kandidat; in `vermerk` bzw. `fundstelle` angeben, welcher Teil woher stammt. |
| `pw.valerianella_locusta.anzucht.wechselmerkmal` | «Hat der Sämling drei bis fünf echte Blätter und sind Wurzeln unten am Würfel sichtbar?» (Salat, UTK) | Frage (höchstens 120 Zeichen, nahe am Kurzzitat) nach dem Zustand beim Umsetzen aus einer Quelle für Nüsslisalat (hydroponisch bevorzugt; Annahme 2 lässt auch nicht hydroponische Quellen zu) |
| `pw.valerianella_locusta.wachstum.bbch` | 14 bis 49 (Blattsalat) | Codespanne vom Umsetzen bis zur Ernte der Rosette aus der BBCH-Monografie (Fussnote 1) und, für das Ende, eine Quelle zum Erntezustand |
| `pw.valerianella_locusta.wachstum.wassertemp` | Standardprofil | Temperatur der Nährlösung (°C) für Nüsslisalat in Hydroponik (Floating, DWC, NFT, Kratky), Bereich oder Einzelwert mit Fundstelle; Klasse A bis C; **nur Hydroponik** (Konzept 9.1) |

Hinweise: Die freigegebenen Quellen des Nüsslisalats (`data/wissensbasis/freigegeben/quelle.csv`) zuerst lesen: `plants-valerianella-salinity-2023` (MDPI Plants, Floating, Steinwoll-Plugs, 22 Tage bis zum Umsetzen), `plants-valerianella-selen-2021`, `acta-hort-242-lambs-lettuce-pur-1989`, `buckethydroponics-mache-2016`, `johnnys-mache-key-growing-information`. Wörtliche Zitate (Kurzzitat), keine Schätzung, kein Mittel, keine Umrechnung; Werte des Kopfsalats nicht auf Nüsslisalat übertragen. Gesperrte Verlagsseiten (403): im Bericht `teile/blattsalat/recherche.md` vermerken, der Koordinator legt eine Lesekopie an.

`kandidat_id`: `<zeile_id>#<n>` ab `#1` (für diese vier `zeile_id` gibt es noch keine Kandidaten). Neue Quellen in `teile/blattsalat/quelle.csv` (bestehende `quelle_id` wiederverwenden). Spalten und Reihenfolge nach `ablauf.md` Abschnitt 6, Status `entwurf`. Die Lückenliste (gesucht, nicht gefunden, Suchweg) in einen neuen Abschnitt «Runde 16» am Ende von `teile/blattsalat/recherche.md`.
