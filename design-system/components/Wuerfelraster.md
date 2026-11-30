# Würfelraster

Anzeige einer Anzuchtbox mit ihren Würfelplätzen (Issue #319, Entscheid 0041; Konzept 5.8, R6.3). Nur Anzeige, keine Tippfläche.

- Raster aus Reihen und Plätzen je Reihe. Reihe 1 liegt links, hinten steht je Reihe ein Kärtchen («R1» bis «R5» als Kopf oben). Platz 1 liegt vorne, also unten in der Grafik wie beim Deckel, so wie Tim vor dem Regal steht. Würfelplatz «Reihe.Platz»: 1.1 vorne links, 1.2 dahinter, 2.1 vorne in der zweiten Reihe.
- Dieselbe Nummernordnung wie die Löcher im `Deckel` (Loch 1 vorne links, spaltenweise von vorne nach hinten, E9): Würfelnummer n hat die Reihe ⌈n/P⌉ und den Platz ((n−1) mod P)+1 (`wuerfelplatz()` in `src/domain/anzucht/wuerfel.ts`).
- Würfel sind Quadrate `size-loch` (48 dp) mit `radius-sm`, auch in Regal-Masken: Das Raster ist keine Taste, deshalb gilt die 68-dp-Regel nicht (Plan 319 A8). 5 Reihen brauchen 5 × 48 + 4 × 8 + 2 × 8 = 288 dp und passen ohne Scrollen auf 360 dp, auch in einer Satzkarte beim Säen (Plan 323); breitere Raster scrollen waagrecht im Rahmen `hv-deckel-rahmen`.
- Zustände nie nur über Farbe: Ein freier Würfel zeigt seine Nummer («1.1») mit Rand `line-control`. Ein belegter Würfel (`hv-wuerfel-belegt`) zeigt die Nummer und darunter die Marke des Satzes («S1», `hv-wuerfel-marke`) auf `brand-soft` mit dickerem Rand `brand`. Die Liste unter dem Raster löst die Marken auf («S1 Lollo Rossa · 1.1 bis 1.4»). Ein doppelt vergebener Würfel (zwei Säen-Vorgänge vor dem Nachladen) zeigt beide Marken («S1·S2») und nennt beide Sorten («Würfel 1.1, Lollo Rossa, Rucola»).
- Zustand «neu» (Säen, Plan 323): beim Säen vorgemerkte, noch nicht gespeicherte Würfel (`hv-wuerfel-neu`) haben einen gestrichelten Rand `brand` in der Breite des belegten Würfels auf `surface` und die Marke «neu»; der Name lautet «Würfel 1.1, neu für Lollo Rossa».
- Zugänglich: Die Gruppe heisst «Anzuchtbox A1» (`role="group"`), jeder Würfel ist `role="img"` mit dem Namen «Würfel 1.1, Lollo Rossa» bzw. «Würfel 1.5, frei».
- Kanten: «hinten» über den Reihenköpfen, «vorne · Gang» unter dem Raster (`hv-wuerfelraster-kante`).
- Props: `kennung`, `raster` (`{ reihen, plaetzeJeReihe }`), `wuerfel` (`{ nr, text, sorte?, marke?, marken?, neu? }[]` aus `wuerfelRaster()` bzw. `wuerfelMitNeuen()`).
- Klassen: `hv-wuerfelraster`, `hv-wuerfelraster-kopf`, `hv-wuerfelraster-kante`, `hv-wuerfel`, `hv-wuerfel-belegt`, `hv-wuerfel-neu`, `hv-wuerfel-marke`.
