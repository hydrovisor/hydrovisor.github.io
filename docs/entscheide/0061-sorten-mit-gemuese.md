# 0061 Sorten stehen überall mit ihrem Gemüse

Datum 1.1.2027 · Auftrag von Tim im Claude-Chat · die Nummer 0060 ist auf dem offenen Pull Request #402 vergeben

**Tims Wortlaut im Chat (1.1.2027, gekürzt):** «Gewisse Sorten sagen mir nicht viel oder kann ich nicht zuordnen. Ich möchte in der Abfolge, dass immer noch steht, ob es sich zum Beispiel um Tomaten, Chili oder sonstiges handelt. Ich möchte in der Logik, dass sich jeweils die obere Ebene der Saatgutklassifizierung sehe, setze das bitte durchgängig um.»

## Ausgangslage

Unter dem Würfelraster von A3 stand «S1 Prairie Fire · 1.3 bis 1.4». Der Erntekalender nannte das Gemüse schon («Tomate Balconi Red»), die übrigen Masken nur die Sorte. Jede Stelle suchte den Sortennamen selbst.

## Entscheid

1. Wo eine Sorte genannt wird, steht ihr Gemüse (`art.name_de`) davor: «Chili Prairie Fire», «Petersilie glatt». Das gilt für Masken, Aufgaben in Heute, Meldungen, zugängliche Namen und Push.
2. Beginnt die Sorte schon mit dem Gemüse, steht es nicht doppelt («Rucola»).

## Umsetzung (A, Lead)

- Einzige Stelle für den Namen ist `src/domain/sorten/titel.ts`; Client und Push rechnen damit gleich (R5.1).
- Nur die Sorte steht weiterhin, wo das Gemüse direkt darüber oder darunter steht: Sortenliste beim Säen und in «Saatgut», Seite der Sorte, «Fotos nachtragen», Karte der Phasenfrage («Salat · A1 · gesät 7.1.»).
- Die Kürzel an Loch und Würfel bleiben beim Sortennamen («PF», nicht «CP»), sonst begännen alle Tomaten mit «T».
- Bei gleicher Anzahl ordnen die Sorten einer Anlage nach dem Namen mit Gemüse, gleiche Gemüse stehen also beisammen.
- In der Liste «Anlagen» bricht die Zeile der Sorten um, statt am Rand abgeschnitten zu werden.

## Folgen

- `docs/spec/05_masken.md` und die Beispiele in `design-system/components/` sind nachgeführt.
- Konzept: nachgeführt in der Fassung 1.27 mit E62 (6.3; von Tim bestätigt am 1.1.2027).
