# Auftrag W0 Runde 15 (Issue #290, 28.11.2026)

Koordinator: Lead (Entscheid 0018). Anlass: Die Passungsmatrix der ersten Runde (`docs/plaene/passungsmatrix_runde1.md`, Befunde 2, 3, 5 und 7) zeigt Lücken und Widersprüche in den freigegebenen Zeilen. Massgebend sind Konzept v1.12 9.1 bis 9.4 (Ableitungsregeln D1 bis D8, E1 bis E3, Lesekopie) und `docs/w0/ablauf.md`. Lies vor der Suche die früheren Abschnitte in `recherche.md` deiner Gruppe: Quellen, die dort verworfen oder als Lücke begründet sind, nicht erneut anlegen.

Die Anlage: Indoor-Regal mit LED. Ebenen 1 und 2 sind DWC mit dauernd laufender Luftpumpe (Tomate und Chili in 20 l mit 4 Töpfen; Kräuter, Pak Choi und Schnittsalat in 4 bis 9 l). Ebene 3 ist «Kratky belüftet»: ein Ansatz je Satz, kein Nachfüllen bis zur Startmarke, kein Umwälzen, Luft nur 10 Minuten je Stunde (Nüsslisalat, Spinat als Babyleaf, Babyleaf-Salat als Direktsaat). Keimung in Schaumstoffwürfeln 2.2 cm, Anzucht auf einer Station mit Nährlösung, dann Umsetzen in das Zielgefäss.

## A Systemeignung (`art.csv`, `art.<art_id>.systemeignung`)

Werte `dwc` oder `kratky` (ein Kandidat je Quelle und System; `beide` bildet der Lead aus zwei geprüften Kandidaten).

- `dwc` belegt eine Quelle, die die Art in belüfteter Tiefwasserkultur anbaut: DWC-Eimer oder -Wanne mit Luftstein, Floating Raft bzw. Teich mit Belüftung oder Umwälzung.
- `kratky` belegt eine Quelle, die die Art in einem **nicht zirkulierenden** Verfahren ohne dauernde Belüftung anbaut: Kratky, «non-circulating», «suspended pot», «static solution», Floating mit stehender Lösung ohne Luft.
- In `fundstelle` steht, woran man System, Belüftung und Umwälzung in der Quelle erkennt; `kurzzitat` nennt das System wörtlich.

| Art | steht frei | Anlage | gesucht |
|---|---|---|---|
| Tomate `solanum_lycopersicum` | `kratky` | DWC 1.1 | **`dwc`** |
| Chili `capsicum_annuum` | – | DWC 1.2 | **`dwc`**, auch `kratky` |
| Nüsslisalat `valerianella_locusta` | `dwc` | Kratky belüftet 3.1 | **`kratky`** |
| Spinat `spinacia_oleracea` | `dwc` | Kratky belüftet 3.2 | **`kratky`** (in `fuchsschwanz/art.csv` steht schon eine Kratky-Direktsaat als Quelle von `ak.spinacia_oleracea.schnitt.ernte_ab_d`, `smgardener-spinat-kratky-2022`, Klasse C; eine höhere Klasse ist gesucht) |
| Schnittlauch `allium_schoenoprasum` | – | DWC 2.2 | **`dwc`**, auch `kratky` |
| Petersilie `petroselinum_crispum` | `dwc` | DWC 2.2 | `kratky` (nachrangig) |
| Mangold `beta_vulgaris_cicla`, Randen `beta_vulgaris_conditiva` | – | zweite Runde | `dwc`, `kratky` (nachrangig; die verworfenen Kandidaten `#1` nicht wieder anlegen, sondern neue Quelle) |

## B Schmale Bänder der Tomate (`profilwert.csv`, nur Rechercheur Fruchtgemüse)

Zwei freigegebene Bänder sind nur 0.2 breit; die App verlangt für einen gemeinsamen Bereich mindestens 0.3.

- `pw.solanum_lycopersicum.anzucht.ph` 5.6 bis 5.8 (B2: Sättigung der Steinwollblöcke beim Umsetzen). Gesucht: pH-**Bereich** der Nährlösung für Tomaten-Jungpflanzen (Anzucht in Würfeln oder Blöcken, vom Auflaufen bis zum Umsetzen) aus Klasse A, B1 oder B2.
- `pw.solanum_lycopersicum.wachstum.ec` 1.2 bis 1.4 mS/cm, Basis gesamt (A: Eintrieb-Kultur, geschlossenes System). Gesucht: EC-**Bereich** für das vegetative Wachstum vom Umsetzen bis zur ersten Blüte, vorzugsweise DWC, NFT oder Steinwolle, Klasse A oder B1, mit Einheit und EC-Basis.

Neue Kandidaten erhalten die nächste Nummer derselben `zeile_id` (auch verworfene und offene zählen). Form des Validators beachten (Band 0.2 bis 1.2, EC höchstens 2.6); was die Form nicht erfüllt, nach `profilwert_offen.csv`. Nichts ergänzen, kürzen oder mitteln.

## C Umsetztag und Anzuchtdauer (Tomate, Chili, Basilikum, Pak Choi, Schnittlauch)

Bei diesen Arten beginnt das freigegebene `umsetzen_ab_d` vor Keimung typ + Anzucht typ:

| Art | `umsetzen_ab_d` / `_bis_d` (Quelle) | Keimung typ + Anzucht typ (Quellen) |
|---|---|---|
| Tomate | 10 / 16 (ForkFarms, B2) | 8 + 21 = 29 (frankiesgarten C; UA-Workshop B1: Umsetzen Tag 35 minus Auflaufen Tag 14) |
| Chili | 10 / 20 (ForkFarms, B2) | 8 + 14 = 22 (Alberta B1; frankiesgarten C) |
| Basilikum | 14 / – (PLOS ONE, A) | 9 + 18 = 27 (frankiesgarten C; Biology 11:991 A: 20 Tage ab Saat minus 2 Tage Keimung) |
| Pak Choi | 14 / 16 (SFA, B1) | 5 + 14 = 19 (frankiesgarten C) |
| Schnittlauch | 28 / 42 (Simply Hydroponics, C) | 10 + 21 = 31 (Johnny's C; PlantVillage C) |

Gesucht sind hydroponische Quellen (Klasse A oder B1 zuerst), die **in derselben Quelle** nennen: Tag des Auflaufens bzw. Keimdauer, Tag des Umsetzens ab Saat (aus Würfel oder Stopfen in das Kultursystem) und wenn möglich das Stadium beim Umsetzen (Zahl echter Blätter, Höhe). Daraus entstehen Kandidaten für `art.<art_id>.umsetzen_ab_d` / `umsetzen_bis_d` (Tage ab Saat; nennt die Quelle einen Bereich, je ein Kandidat für die untere und die obere Grenze) und für `pw.<art_id>.keimung.dauer` / `pw.<art_id>.anzucht.dauer` (Rechnung in `fundstelle`, nur aus Zahlen derselben Quelle; ohne typischen Wert nach `profilwert_offen.csv`). Wochen nicht umrechnen («Wochen: …» am Anfang von `fundstelle`).

## D Stammwerte für die Passung (`art.csv`)

Je Art deiner Gruppe, soweit eine hydroponische Quelle (A bis C) den Wert nennt; fehlt sie, Eintrag in die Lückenliste und keine Zeile. Einheiten nicht umrechnen: Rohzahl in `wert`, Einheit und Bereich am Anfang von `fundstelle` («cm: 30 bis 45; obere Grenze», «Zoll: …», «Liter je Woche: …»).

| Feld | `zeile_id` | Bedeutung | fehlt bei |
|---|---|---|---|
| `wuchshoehe_max_mm` | `art.<art_id>.wuchshoehe_max_mm` | grösste Wuchshöhe der Art in der Kultur (für Wuchsmerkmale der Art gilt wie für BBCH auch eine Beratungs- oder Züchterquelle ohne Hydroponik, `ablauf.md` Annahme 2 sinngemäss; in `fundstelle` vermerken) | allen Arten |
| `wuchsform` | `art.<art_id>.wuchsform` | `aufrecht`, `buschig`, `haengend` oder `rosette` | allen ausser Salat und Pak Choi |
| `pythium` | `art.<art_id>.pythium` | Anfälligkeit für Pythium-Wurzelfäule in Hydroponik: `hoch`, `mittel`, `gering`; die Quelle muss die Art nennen und die Anfälligkeit einordnen | allen ausser Basilikum und Spinat |
| `wasserbedarf_je_pflanze_l` | `art.<art_id>.wasserbedarf_je_pflanze_l` | Liter Nährlösung, die eine Pflanze über die ganze Kultur braucht (Kratky-Kriterium) | allen; Vorrang Nüsslisalat, Spinat, Salat |
| `liter_je_pflanze` | `art.<art_id>.liter_je_pflanze` | empfohlenes Lösungsvolumen je Pflanze im Gefäss | allen ausser Salat |
| `photoperiode`, `kritische_tageslaenge_h` | `art.<art_id>.…` | `langtag`, `kurztag`, `tagneutral`; Stunden | Salat, Nüsslisalat, Basilikum, Petersilie, Schnittlauch, Tomate, Chili, Mangold, Randen |
| `kulturdauer_typisch_d` | `ak.<art_id>.<kulturform>.kulturdauer_typisch_d` | typische Tage ab Saat bis zur Ernte bzw. bis zum Ende der Kultur | Tomate, Chili (`dauerkultur_frucht`), Basilikum, Petersilie, Schnittlauch (`dauerkultur_blatt`), Salat (`schnitt`, `babyleaf`), Mangold, Randen (`schnitt`) |

Ein reines Versuchsende belegt keine Kulturdauer; Pythium nur mit Aussage zur Anfälligkeit der Art, nicht mit einem blossen Befallsbericht.

## E Sortenwerte aus dem Katalog (`teile/<kulturgruppe_id>/sorte_katalog.csv`, neu in Runde 15)

Konzept 9.1: Wuchshöhe und Wuchsform einer Sorte dürfen aus dem Katalog des Saatguthändlers oder Züchters stammen (Klasse C, Vermerk `katalog`). Für jede Sorte deiner Kulturgruppen aus `data/stammdaten/sorten.csv`: Seite des `shop_link` lesen (sonst Katalogseite des Züchters) und je belegtem Wert eine Zeile anlegen. Spalten in dieser Reihenfolge:

`kandidat_id,sorte_zeile_id,feld,wert,quelle_id,fundstelle,kurzzitat,methodenpruefung,quellenpruefung,abgerufen_am,status,notiz_tim`

- `kandidat_id` = `<sorte_zeile_id>.<feld>#<n>`; `feld` ist `wuchshoehe_max_mm` (Rohzahl der oberen Grenze, Einheit und Bereich am Anfang von `fundstelle`, z. B. «cm: 40 bis 50; obere Grenze») oder `wuchsform` (`aufrecht`, `buschig`, `haengend`, `rosette`; das Kurzzitat muss die Form tragen, z. B. «Ampeltomate», «hängend»).
- Je Katalogseite eine Zeile in `quelle.csv` deiner Gruppe (`quelle_id` z. B. `katalog-saemereien-tomate-tumbling-tom`, Klasse wie bestehende Katalog- oder Praxisquellen nach `03_import_w0.md` 5, `anbaumethode` `keine`).
- Vorrang: Tomaten (Tumbling Tom, Ampelo Gelb F1, Vilma F1, Balconi Red, Balconi Yellow) und Chilis; danach die übrigen Sorten.
- Nennt die Seite den Wert nicht, keine Zeile; Eintrag in `recherche.md`.

## Gesperrte Volltexte: Lesekopien

Ist ein Volltext automatisch gesperrt (403, Bot-Prüfung, nur PDF bei MDPI, Seite nur mit JavaScript), aber für eine Lücke wichtig: **keinen** Kandidaten aus Suchauszügen anlegen, keinen anderen Server (Spiegel, Archiv) nutzen. Trage die Quelle in `recherche.md` unter «Nur im Browser lesbar» mit Artikelseite, erwarteter Fundstelle und gesuchtem Feld ein (höchstens vier, wichtigste zuerst). Der Koordinator liest die Seite im eingebauten Browser und legt die Absätze wörtlich als Lesekopie ab.

## Regeln für diese Runde

- Hydroponisch zuerst (DWC, Kratky, NFT, Floating, inertes Substrat), Klasse A bis C; frankiesgarten.de Klasse C (Entscheid 0018); Indoor mit LED vorziehen. Gleiche Art (Konzept 9.3 Regel 4): Mangold belegt nicht Randen, Paprika-Unterarten gelten für `capsicum_annuum`.
- Nur wörtlich belegte Werte, nichts schätzen, mitteln oder umrechnen. `vermerk` nur `keine`, `katalog`, `tuete` oder `testbetrieb`.
- **Erreichbarkeit:** Der Quellenprüfer muss die Fundstelle mit einem normalen Abruf lesen können, oder es gibt eine Lesekopie. PMC, Europe PMC, CORE und Hochschul-Repositorien sind frei; diesen Weg als `link` angeben.
- Bestehende Zeilen nicht ändern; neue Zeilen unten anhängen; `kandidat_id` fortlaufend nach den bestehenden Nummern derselben `zeile_id` (auch verworfene und offene zählen). Bestehende `quelle_id` wiederverwenden; ist die bestehende Quellenzeile verworfen, neue Zeile mit derselben `kandidat_id` und Status `entwurf`.
- `recherche.md`: Abschnitt «Runde 15 (#290)» unten anhängen mit «Kandidaten», «Lückenliste Runde 15 (Klasse D)», «Nur im Browser lesbar».
- Keine Personennamen (Autoren) im Repository, auch nicht in `recherche.md` oder `fundstelle`.
