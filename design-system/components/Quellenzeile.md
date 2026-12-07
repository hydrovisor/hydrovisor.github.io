# Quellenzeile

Eine Quelle des Wissens zu einer Sorte (Plan 353, Entscheid 0045): im Blatt «Herkunft» mit den Werten, die sie belegt, in der Liste «Quellen» mit ihrer Verwendung.

- Aufbau (`hv-quellenzeile`, mindestens `size-touch` 48 dp, Trennlinie `line` oben): Text links, rechts das Zeichen für einen neuen Tab (20 px, `brand`).
- Im Blatt «Herkunft»: Werte fett («pH 5.5–6 · EC 1–1.6 mS/cm», `hv-quellenzeile-werte`), darunter Klasse, Kurzwort der Klasse, Ebene und Verlässlichkeit («Klasse B1 · Fachstelle · Wert der Art · belegt», `hv-quellenzeile-meta`, Stil `caption`), dann der Titel der Quelle (`hv-quellenzeile-titel`, Stil `small`, `ink-muted`). Werte derselben Quelle stehen in einem Eintrag.
- In der Liste «Quellen»: Titel zuerst (`ink`), darunter die Verwendung («Klasse A · Dauer Anzucht»).
- Mit Link ist die ganze Zeile ein Link in einem neuen Tab (`target="_blank"`, `rel="noreferrer"`) und trägt die Worte «Quelle öffnen» (`hv-quellenzeile-link`, `brand`, unterstrichen). Ohne Link oder ohne Quelle ist die Zeile keine Tippfläche; als Titel steht «Keine Quelle hinterlegt».
- Kurzwörter der Klassen (Konzept 9.1): A Studie, B1 Fachstelle, B2 Hersteller, C Praxis (bei Vermerk «Tüte» oder «Katalog» dieses Wort), D nicht belegt.
- Props: `werte`, `meta`, `titel`, `link`.
