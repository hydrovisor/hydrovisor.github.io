# Hydrovisor – Arbeitsanweisung für Claude Code

Private PWA mit Supabase für Tims Hydroponikregal; einziger Nutzer Tim, bedient mit dem Honor Magic5 Pro in Chrome am Regal. Testbetrieb ab 1.1.2027 mit Welle 1 (Entscheid 0037), Stichtag der Projektarbeit 21.2.2027 und Abgabe Ende Februar, Datenschluss und letzter Tag mit Pflanzen im Regal 31.3.2027 (Umzug, Entscheid 0040). Rollen: Tim ist Product Owner, die Hauptsitzung ist Lead-Entwickler (Konzept 12.1, 12.2).

## Wo steht was

| Was | Wo |
|---|---|
| Fachkonzept (massgebend) | `docs/input/konzept_v1.28.md` (Fassung 1.28 vom 2.1.2027 mit E63 beauftragt am 2.1.2027; Fassung 1.27 vom 1.1.2027 mit E62 bestätigt am 1.1.2027; Fassung 1.26 vom 1.1.2027 mit E61 beauftragt am 1.1.2027; Fassung 1.25 vom 1.1.2027 mit E60 beauftragt am 1.1.2027; Fassung 1.24 vom 1.1.2027 mit E59 bestätigt am 1.1.2027; Fassung 1.23 vom 31.12.2026 mit E58 bestätigt am 31.12.2026; Fassung 1.22 vom 31.12.2026 mit E57 beauftragt am 31.12.2026; Fassung 1.21 vom 31.12.2026 mit E56 bestätigt am 31.12.2026; Fassung 1.20 vom 31.12.2026 mit E55 bestätigt am 31.12.2026; Fassung 1.19 vom 31.12.2026 mit E54 bestätigt am 31.12.2026; Fassung 1.18 vom 31.12.2026 mit E53 beauftragt am 31.12.2026; Fassung 1.17 vom 30.12.2026 mit E52 bestätigt am 31.12.2026; E47 bis E51 bestätigt am 31.12.2026; E43 bis E46 bestätigt am 6.12.2026; E37 bis E42 bestätigt am 29.11.2026; E31 bis E36 bestätigt am 28.11.2026; E26 bis E30 bestätigt am 28.11.2026; E24 und E25 bestätigt am 22.11.2026; E23 beauftragt am 21.11.2026; E17 bis E22 bestätigt am 18.11.2026; E16 Erntekalender beauftragt am 14.11.2026); Änderungen nur als neue Fassung mit Eintrag in Anhang B.2 |
| Rangfolge bei Widerspruch | Konzept vor `docs/input/use_cases_f4.md` vor `docs/input/duengeplan_v1.6.md` vor W0 |
| Spezifikation (abgenommen 1.11.2026) | `docs/spec/` (Fachregeln, Datenmodell, Import W0, Architektur, Masken, Tests, Glossar) |
| Entscheide | `docs/spec/00_rueckfragen.md` (Auftrag 1) und `docs/entscheide/` (je Entscheid eine Datei) |
| Paketplan, Risiken, Pläne | `docs/plaene/pakete.md`, `docs/plaene/risiken.md`, `docs/plaene/<issue>.md`, Vorlage `docs/plaene/vorlage.md` |
| Design System (Quelle) | `design-system/` (`tokens.json` → `tokens.css`, `components/*.md`, `bundle.css`) |
| Namen im Code | `docs/spec/glossar.md` |
| Rollen der Subagents | `.claude/agents/` (Modell und Denkstufe fest in der Datei) |
| Paketablauf | Skill `/umsetzen <issue>` in `.claude/skills/umsetzen/SKILL.md` |
| W0-Lauf (Koordinator) | `docs/w0/ablauf.md`, Rollen `.claude/agents/w0_*.md` |

Fakten nur aus dem Repository. Fachliche Fakten, die nicht im Repository stehen, fragst du Tim, statt sie anzunehmen. Technische Details entscheidest du selbst und kennzeichnest sie mit (A).

**Selbständig durcharbeiten** (`docs/entscheide/0010-lead-arbeitet-selbstaendig.md`): Der Lead committet, merged, startet Workflows, arbeitet im Terminal und im Browser ohne Rückfrage. Tim bestätigt nur: Schlüssel und Anmeldungen, Produktion (Zugriff, scharfer Seed und nicht additive Migrationen; additive Migrationen gibt der Lead frei, Entscheid 0024), die Planfreigabe der Kern-Pakete und der Fehler gegen eine Referenzdatei, die Hebung auf Fable, Abnahme 2 am Honor mit den [Gerät]-AK, endgültiges Löschen und Force-Push, fachliche Fakten und das Konzept sowie Änderungen an den Sperren. Seine Handgriffe bündelt der Lead in einer Nachricht oder einem Skript und prüft Ergebnisse selbst.

## Regeln, die nie gebrochen werden

1. **Merge durch den Lead ohne Einzelbestätigung, bis Tim widerruft** (`docs/entscheide/0008-merge-ohne-einzelbestaetigung.md`). Der Lead führt zusammen (`gh pr merge --squash`), sobald drei Bedingungen erfüllt sind: das Prüftor ist grün, der Prüfer hat «bestanden» geurteilt, Abnahme 1 ist kommentiert. Die Kurzzusammenfassung, was der Merge auslöst, steht weiterhin im Pull Request. Sie nennt Dateien und Bereiche, ausgelöste Workflows (Deploy, Migration mit Freigabe, Backup), die Wirkung auf Supabase und die Vorschau sowie Folgen für andere Zweige. Nach dem Merge meldet der Lead Tim das Endprodukt. Die Freigabe in `production` gibt der Lead selbst, wenn der Lauf ohne `seed_scharf` startet (Seed also trocken) und eine allfällige Migration additiv ist, vorher auf `hydrovisor-dev` lief und das letzte Backup grün ist (Entscheide 0010, 0024); mit `seed_scharf` oder einer nicht additiven Migration bleibt sie Tims Handgriff (Regel 2, Entscheid 0017). Nach einem Widerruf gilt wieder `0001-merge-nach-bestaetigung.md`: kein Merge ohne ausdrückliches «Ja» im Chat.
2. **Secrets, VAPID-Schlüssel, scharfer Seed und nicht additive Migrationen sind Tims Handgriffe** (Ausnahme: Vault-Einträge des Push-Cron über `deploy.yml` mit `push_cron=true`, Entscheid 0034). Der Agent liest keine Schlüssel, setzt keine Secrets und hat keinen Zugang zum Produktionsprojekt. Additive Migrationen spielt `deploy.yml` nach der Freigabe des Leads ein (Entscheid 0024).
3. **VAPID-Schlüssel nie neu erzeugen** (sonst sind alle Push-Abos ungültig).
4. **Supabase nur `hydrovisor-dev`** (Projekt-Referenz `jalvmzgvxvidgmoxuglp`, fest im MCP-Server `supabase` aus `.mcp.json`) oder lokal mit `supabase start`. Einen kontoweiten Supabase-Connector nicht verwenden. Nie `supabase link`, `--linked` oder `supabase db push`; die Produktion migriert nur `deploy.yml` mit Freigabe in der Umgebung `production` (Regel 1, Entscheid 0024), `hydrovisor-dev` nur `dev-migration.yml` und `dev-seed.yml` (Entscheide 0006, 0007; der MCP-Server lehnt schreibende Anweisungen ab). Workflows startet der Lead selbst mit `gh workflow run` (`docs/entscheide/0005-workflows-durch-den-lead.md`); Läufe von `dev-migration.yml` gibt der Lead selbst frei. Den Merge führt der Lead nach Regel 1 aus (Entscheid 0008). Die Freigabe von `deploy.yml` in `production` gibt der Lead selbst, auch mit additiver Migration nach dem Lauf auf `hydrovisor-dev` und grünem Backup; mit `seed_scharf` oder nicht additiver Migration nur Tim (Entscheide 0010, 0017, 0024).
5. **Nie direkt auf `main`**: jede Änderung auf einem Zweig (höchstens 28 Zeichen, Pakete `paket/<issue>-<kurz>`) mit Pull Request; Ruleset `main-schutz` verlangt Squash. Force-Push und endgültiges Löschen führt Tim selbst aus.
6. **Keine Personendaten im öffentlichen Repository**: keine Nachnamen, Adressen, Telefonnummern, E-Mail-Adressen, auch nicht in Fixtures oder Testdaten (`00_rueckfragen.md` Annahme 12).
7. **Referenzdateien sind Orakel**: `tests/golden/duengerrechner_referenz.csv` und `data/eval/tueten_referenz.csv` legt Tim an; Agenten ändern sie nie (Hash im Prüftor).

## Fachliche Grundregeln im Code

- **Ereignisse führen** (Konzept 8.1 Regel 2): Zustände (Phase, Status, Platz, Füllzustand, unsicher, Saatdatum, Ende einer Reservierung) sind Sichten oder ein Cache, den genau eine Datenbankfunktion aus Ereignissen nachrechnet. Die App schreibt nie direkt in ein Zustandsfeld; Korrektur = Storno plus neue Zeile.
- **«jetzt» als Parameter**: Jede Fachfunktion in `src/domain/` erhält `jetzt` und die Zeitzone (`Europe/Zurich`); `Date.now()` nur in der Oberfläche. Fälligkeiten sind Kalendertage in Zürich (`kalendertag()`).
- **`src/domain/` ist reines TypeScript** ohne Browser- oder Node-Abhängigkeit; Client (Vite) und Edge Functions (Deno) importieren dieselben Module (R5.1: gleiche Aufgabenliste).
- **Ein Schreibweg**: alle Erfassungen über `schreiben()` mit Client-UUID und Upsert (idempotent, Konzept 11.4).
- **Additive Migrationen** im Testbetrieb: neue Spalten nullable, Umbenennen in zwei Schritten über zwei Releases; nach dem 1.3.2027 nur `create or replace view` als Fehlerbehebung bis 17.3. Höchstens ein offener Pull Request mit `supabase/migrations` (Label `db-lock`).
- **RLS auf jeder Tabelle** über `ist_tim()`; `security definer`-Funktionen ohne eigene Prüfung entziehen `EXECUTE` ausdrücklich `anon` und `authenticated` (Default-Privileges von Supabase).
- **Datenart**: Push, Auswertungen, Keimrate, k-Vorschlag und Säurebedarf nur mit `echt` (8.1 Regel 7).
- **Zahlen**: EC in Hundertsteln als Ganzzahl rechnen (R10.1); Mengen auf 0.5 ml; keine Komponente auf 0 runden.

## Oberfläche

- **Honor-Viewport 360 × 780 dp** bis zum Gerätetest (Konzept 17), E2E mit 360 × 640 dp; Messmaske ohne Scrollen.
- Regal-Masken mit `data-density="regal"`, Tasten 68 dp (`size-touch-regal`), keine Systemtastatur, keine Wischgesten ausser im Tütenfoto und von Anlage zu Anlage in «Anlagen», dort mit gleichwertigem Tipp (Entscheide 0060, 0066); Schreibtisch-Masken Standarddichte 48 dp.
- Gestaltung nur mit dem Design System; fehlt ein Baustein, zuerst in `design-system/` ergänzen (Konzept 10, Entscheid R11).
- Thema für die ganze App nach `einstellung.thema`, Standard «Hell». Status nie nur über Farbe.
- Hash-Routing (`#/e/R-2.3`), Basis-URL `https://hydrovisor.github.io/` als Konstante.
- Texte deutsch, Du-Form, Doppel-s (Schweizer Rechtschreibung), Buttons beginnen mit dem Verb, keine Ausrufezeichen.

## Namen und Sprache

- Fachliche Namen deutsch ohne Umlaute (ae, oe, ue, ss): SQL `snake_case`, TypeScript `camelCase`, Typen `PascalCase`; technische Namen englisch (Konzept 11.2, Glossar).
- Commits, Pull Requests, Kommentare und Pläne deutsch mit Doppel-s. Commit-Betreff im Imperativ oder als Ergebnis, Bezug auf Issue (`#12`).
- Testnamen beginnen mit der AK-Nummer: `it('UC7-AK1 …')`, `-- UC0-AK2 …`; Randfälle zusätzlich `RF10`, `TZ5`, `TO2`, `TP1`, `TK1` (`06_tests.md` Abschnitt 2).

## Befehle

Die Skripte stehen seit Paket I0-01 (Grundgerüst) in `package.json`; ihre Namen sind der Vertrag für `pr.yml`. `test:mutation` endet mit Warnung, solange die Kernmodule fehlen.

| Zweck | Befehl |
|---|---|
| Abhängigkeiten | `npm ci` (Node 22 LTS) |
| Entwicklung | `npm run dev` |
| Lint und Format | `npm run lint` (ESLint mit Prettier) |
| Typen | `npm run typecheck` |
| Unit | `npm run test:unit` (Vitest, Bericht `reports/vitest.json`) |
| Mutation (Kern) | `npm run test:mutation` (StrykerJS, Module `rechner`, `zielbereich`, `aufgaben`, Mindestwert 80 %) |
| E2E | `npm run test:e2e` (Playwright, Chromium, 360 × 640, gegen `vite build` + `vite preview`) |
| Build | `npm run build` (schreibt `dist/version.json` mit Commit) |
| Datenbank lokal | `supabase start`, `supabase db reset`, `supabase test db` (pgTAP) |
| Typen erzeugen | `supabase gen types typescript --local > src/daten/datenbank.types.ts` |
| Edge Functions | `deno test supabase/functions` |
| W0-Validator | `npm run w0:pruefen` (V1 bis V13 ohne Datenbank, `-- --kandidaten` für `kandidaten/`) |
| Seed | `npm run seed -- --ziel lokal [--trocken]`; dev nur `gh workflow run dev-seed.yml -f zweig=<main\|paket/…> -f trockenlauf=true` (Entscheid 0007); Produktion nur `deploy.yml`: bei Push `--trocken`, scharf nur `gh workflow run deploy.yml --ref main -f seed_scharf=true` mit Tims Freigabe (Entscheid 0017) |
| Seed-Tests [SQL] | `npm run test:seed` (Vitest gegen die lokale Datenbank nach `supabase db reset`, Bericht `reports/vitest-seed.json`) |
| Demo-Daten | `npm run demo -- --laden` / `--loeschen` (lokal; dev nur über `gh workflow run dev-seed.yml -f demo=laden -f trockenlauf=false`; ersetzt alle Demo- und Testdaten, lädt lokal bei leerem Wissen zuerst W0, echte Sorten seit #199; in dev nur nach scharfem W0-Seed) |
| AK-Abdeckung | `node scripts/ak-abdeckung.ts --issue <nr> [--pr <nr>] --berichte reports` (ohne `--pr` warnen [Gerät] und [Eval] nur) |
| Rauchtest | `BASIS_URL=<adresse> ERWARTETER_COMMIT=<sha> npx playwright test -c playwright.rauchtest.config.ts` (in `deploy.yml` nach jedem Deploy; Rückfall-Probe: `deploy.yml` auf `main` mit `rueckfall_probe=true`, nur wenn `letzter-guter-stand` auf `main` zeigt) |
| Entwurf Datenmodell prüfen | `bash docs/spec/pruefung/lauf.sh` (Docker, PostgreSQL 17) |
| Sperr-Hook testen | `node --test .claude/hooks/sperre.test.mjs` |
| Wiederherstellungsprobe | `node scripts/wiederherstellungsprobe.mjs` (Ziel `dev`, nur Tim in der eigenen Konsole); Lead nur `--ziel lokal --identitaet <testschluessel> --archiv <datei.age>` |

## Paketablauf (Kurzfassung, vollständig im Skill)

1. `/umsetzen <issue>` legt `paket/<issue>-<kurz>` an und schreibt den Plan nach `docs/plaene/vorlage.md` in `docs/plaene/<issue>.md`.
2. Planfreigabe durch Tim nur bei Kern-Paketen und bei Fehlern gegen eine Referenzdatei: Tim schreibt im Chat «Plan freigegeben», der Lead setzt `plan-frei` und zitiert den Satz mit Commit im Issue ([Entscheid 0014](docs/entscheide/0014-planfreigabe-im-chat-und-pool.md)); ohne Label kein Code. Fachlogik mit Migration gibt der Lead selbst frei, Routine braucht keine Freigabe (Entscheid 0010, Abweichung vom Konzept 12.2 und 12.3).
3. Testentwickler schreibt rote Tests im eigenen Commit (`Tests: …`); Lead programmiert, bis das Prüftor grün ist; Prüfer urteilt mit Plan-Code-Abgleich; höchstens zwei Runden (`runde-1`, `runde-2`), danach entscheidet der Lead über das weitere Vorgehen und hält es im Issue fest (Entscheid 0010).
4. Pull Request mit Vorlage, Label `abnahme-wartet`; Abnahme 1 durch den Lead in der Vorschau ([Gerät]-AK bleiben offen bis Abnahme 2); Kurzzusammenfassung; Merge durch den Lead (Entscheid 0008); Abnahme 2 in der installierten App.
5. Statuskommentar im Issue nach jedem Planschritt und am Sitzungsende; Entscheide als Datei in `docs/entscheide/`.

Paketklassen, Rollen und Modelle: Konzept 12.2. Kern-Pakete: Datenmodell mit Zugriffsregeln (I0), Datenpfad mit Offline-Bündel (I0), Aufgaben-Rechnung (I1b), Passungs-Empfehlung (I2-4). Kern starten, solange höchstens 95 % des Wochenkontingents verbraucht sind ([Entscheid 0011](docs/entscheide/0011-kontingent-95-prozent.md)); Verbrauch (`get_usage` oder `/usage`) ins Issue. Kein neues I1b- oder I2-Paket, solange mehr als 20 `offen-regal`-Einträge offen sind.

## Sperren (Konzept 12.4)

- `.claude/settings.json`: Deny-Regeln für Push auf `main`, Force-Push, `supabase db push`, `supabase link` (Bash und PowerShell), Lesen von `.env*`, Schreiben in `.claude/settings.json`, `.claude/hooks/`, `.mcp.json` und die Referenzdateien; `gh pr merge` erlaubt, aber nur nach Regel 1.
- `.claude/hooks/sperre.mjs` (PreToolUse für Bash, PowerShell und MCP): lehnt Push-Ziel `main`, Force-Push, `--all`, `supabase db push`/`link`/`--linked` und jede Supabase-Projekt-Referenz ausser `hydrovisor-dev` ab, auch in Anführungszeichen und in `bash -c`/`pwsh -Command`. Den Hook nicht umgehen; scheitert er fälschlich, Tim fragen.
- Prüftor `pr.yml`, Job `pruefstor` als Pflichtcheck; `test.only`, `test.skip`, neue Schnappschüsse und Änderungen an Testdateien des Testentwicklers ohne Freigabe lassen es scheitern.

## Umgebungen

| Umgebung | Daten | Zugriff des Agenten |
|---|---|---|
| lokal (`supabase start`) | Demo-Szenarien S1 bis S9 | voll |
| `hydrovisor-dev` | Demo-Szenarien, Testanlage Y | lesen über MCP mit fester Referenz, Migration über `dev-migration.yml` |
| `hydrovisor` (Produktion) | Anlage R echt | keiner |

Vorschau: Cloudflare Pages `hydrovisor-vorschau` baut jeden Zweig (`<zweig>.hydrovisor-vorschau.pages.dev`) mit dem Dev-Projekt. Produktion: GitHub Pages aus `main` über `deploy.yml`.

## Entscheide

- [0001 Merge nach Tims Bestätigung](docs/entscheide/0001-merge-nach-bestaetigung.md)
- [0002 Design System im Repository](docs/entscheide/0002-design-system-im-repository.md)
- [0003 Typen im Pull Request erzeugt](docs/entscheide/0003-typen-im-pull-request.md)
- [0004 Workflows vor dem Grundgerüst](docs/entscheide/0004-workflows-vor-dem-grundgeruest.md)
- [0005 Workflows startet der Lead](docs/entscheide/0005-workflows-durch-den-lead.md)
- [0006 Migrationen nach hydrovisor-dev und Zugang ohne Handgriff](docs/entscheide/0006-dev-migration-und-zugang.md)
- [0007 Seed: Ladeskript, Ziele und [SQL]-Tests](docs/entscheide/0007-seed-ziele.md)
- [0008 Merge ohne Einzelbestätigung (bis auf Widerruf)](docs/entscheide/0008-merge-ohne-einzelbestaetigung.md)
- [0009 Default-Modell für das Lesen der Saattüten](docs/entscheide/0009-ki-default-modell.md)
- [0010 Der Lead arbeitet selbständig durch](docs/entscheide/0010-lead-arbeitet-selbstaendig.md)
- [0011 Kern-Pakete bis 95 % Kontingent, fachliche Lücken mit (A)](docs/entscheide/0011-kontingent-95-prozent.md)
- [0012 Referenzdatei Rechner und Push-Migration durch den Lead (Ausnahme)](docs/entscheide/0012-referenzdatei-und-push-migration.md)
- [0013 Tütenfotos über die S3-Schnittstelle sichern](docs/entscheide/0013-tuetenfotos-ueber-s3-sichern.md)
- [0014 Planfreigabe im Chat, Wechselblock vor M2](docs/entscheide/0014-planfreigabe-im-chat-und-pool.md)
- [0015 Karbonathärte wird nicht erfasst](docs/entscheide/0015-karbonathaerte-nicht-erfasst.md)
- [0016 Usability-Befragung nur im Claude-Chat](docs/entscheide/0016-befragung-im-chat.md)
- [0017 Seed-Konstanten vor W0 scharf laden](docs/entscheide/0017-seed-konstanten-vor-w0.md)
- [0018 W0-Freigabe durch den Lead, frankiesgarten.de, alle Arten](docs/entscheide/0018-w0-freigabe-durch-lead.md)
- [0019 Nacht-Freigabe vom 12.11.2026 bis 13.11. 07:00](docs/entscheide/0019-nacht-freigabe-12-11.md)
- [0020 Demo auf echten Sorten: S6 mit Salat, S8 sät vor 7 Tagen](docs/entscheide/0020-demo-auf-echten-sorten.md)
- [0021 Deckelwahl mit Lochbild und nach Box gefiltert](docs/entscheide/0021-deckelwahl-nach-box.md)
- [0023 Sortenwahl beim Säen nach Gemüse (Variante B)](docs/entscheide/0023-sortenwahl-nach-gemuese.md)
- [0024 Produktions-Migration gibt der Lead frei](docs/entscheide/0024-produktions-migration-durch-lead.md)
- [0025 Navigation unten und Saatgut-Manager](docs/entscheide/0025-navigation-unten.md)
- [0026 Erntekalender als Ziel der Leiste, Säen in Saatgut](docs/entscheide/0026-erntekalender-und-leiste.md)
- [0027 Spülen des Messbechers steht in der Dosierzeile](docs/entscheide/0027-spuelen-in-der-dosierzeile.md)
- [0028 Passung an den Zielen beim Säen](docs/entscheide/0028-passung-an-den-zielen.md)
- [0029 W0-Regeln D7 (Ernte ab Saat) und D8 (Umsetztag)](docs/entscheide/0029-w0-regeln-d7-d8.md)
- [0030 Eigene wiederkehrende Aufgaben vor M2](docs/entscheide/0030-eigene-aufgaben-vor-m2.md)
- [0031 Referenzdatei Tüten ins Repository durch den Lead (Ausnahme)](docs/entscheide/0031-tuetenreferenz-durch-den-lead.md)
- [0032 Spaltenrechte gestrichen, «Passt hierhin» bis 21.1., alte Worktrees gelöscht](docs/entscheide/0032-spaltenrechte-passt-hierhin-aufraeumen.md)
- [0033 Belegungsplan Runde 1: Umsetztag beim Säen, Petersilie, Schnittsalat, Babyleaf](docs/entscheide/0033-belegungsplan-runde-1.md)
- [0034 Vault-Einträge des Push-Cron durch den Lead über deploy.yml (Ausnahme)](docs/entscheide/0034-push-vault-durch-den-lead.md)
- [0035 Mix in Gefäss 2.1 bleibt: Basilikum mit Pak Choi](docs/entscheide/0035-mix-2-1-bleibt.md)
- [0036 Passungsmatrix nach W0 Runde 15: EC Tomate, Passung am Umsetztag, Höhenregel, Wasserbedarf](docs/entscheide/0036-passungsmatrix-nach-runde-15.md)
- [0037 Welle 1 am 1.1.2027, Auswertungsfenster ab 1.1.](docs/entscheide/0037-welle-1-ab-1-1.md)
- [0038 Probe «Gerät neu» mit zweitem Chrome-Profil entfällt](docs/entscheide/0038-geraet-neu-entfaellt.md)
- [0039 Tütenfotos nicht im Backup](docs/entscheide/0039-tuetenfotos-nicht-im-backup.md)
- [0040 Abgabe Ende Februar, letzter Pflanzentag 31.3., Anlage am neuen Ort](docs/entscheide/0040-abgabe-februar-ende-maerz.md)
- [0041 Würfelplätze der Anzuchtboxen: Reihen × Plätze, «Reihe.Platz»](docs/entscheide/0041-wuerfelplaetze-anzuchtbox.md)
- [0042 Säen beginnt in der Anzucht: zwei Schritte, Ziel optional](docs/entscheide/0042-saeen-box-zuerst.md)
- [0043 Anlage «Atlas» und Pflege-Intervalle je Anlage](docs/entscheide/0043-atlas-und-pflege-intervalle.md)
- [0044 Temperaturhinweis unter 16 °C ohne Kultur](docs/entscheide/0044-temperaturhinweis-neutral.md)
- [0045 Saatgut: Liste verdichtet, Sortenansicht mit Quelle erst auf Tipp](docs/entscheide/0045-saatgut-liste-und-sortenansicht.md)
- [0046 Regalbild gilt auch in der Maske «Anlage»](docs/entscheide/0046-regalbild-in-der-maske-anlage.md)
- [0047 Atlas: erster Durchgang als Monokultur Basilikum in jedem zweiten Loch](docs/entscheide/0047-atlas-basilikum-monokultur.md)
- [0048 Passung im Atlas: beide Seiten in Wachstum, Liste offen ohne Empfehlung](docs/entscheide/0048-passung-atlas-wachstum.md)
- [0049 Neue Version: Zeile in allen Masken](docs/entscheide/0049-neue-version-in-allen-masken.md)
- [0050 Info: nach neuer Version suchen](docs/entscheide/0050-nach-neuer-version-suchen.md)
- [0051 Düngerrechner je Gefäss, Grundwasser fest, pH-Minus als Pulver und flüssig](docs/entscheide/0051-duengerrechner-je-gefaess.md)
- [0052 pH mit zwei Nachkommastellen](docs/entscheide/0052-ph-zwei-nachkommastellen.md)
- [0053 Kalibrierung führt das Messgerät, nicht die App](docs/entscheide/0053-kalibrierung-am-geraet.md)
- [0054 Wirkung des pH-Minus erst ab 0.10 Senkung](docs/entscheide/0054-ph-wirkung-ab-0-10.md)
- [0055 Neues Saatgut erfassen: vier Tipps, neue Art als KI-Vorschlag](docs/entscheide/0055-neues-saatgut-erfassen.md)
- [0056 Keimart geklärt: Tomate dunkel, Petersilie und Pak Choi licht](docs/entscheide/0056-keimart-geklaert.md)
- [0057 Messstelle W prüft den Wasserwert](docs/entscheide/0057-wasserwert-pruefen.md)
- [0058 Zuerst das Feld wählen, dann die Handlung](docs/entscheide/0058-feld-zuerst.md)
- [0059 Schnittlauch entfällt in der ersten Runde](docs/entscheide/0059-schnittlauch-entfaellt.md)
- [0060 Tütenfoto wischen, Steckbrief neben dem Foto, «Weiter säen»](docs/entscheide/0060-tuetenfoto-wischen.md)
- [0061 Sorten stehen überall mit ihrem Gemüse](docs/entscheide/0061-sorten-mit-gemuese.md)
- [0062 Station verständlich melden und nachträglich setzen](docs/entscheide/0062-station-melden-und-setzen.md)
- [0063 Symbole auf allen Tasten](docs/entscheide/0063-symbole-auf-allen-tasten.md)
- [0064 Lösungswechsel kürzen: kein Dünger bis zur Keimung, keine Wartezeit, kein Umrühren](docs/entscheide/0064-loesungswechsel-kuerzen.md)
- [0065 Leeren Topf von der Station zurückstellen, Neuerfassen sperren](docs/entscheide/0065-topf-zurueckstellen.md)
- [0066 Anlagen wischen mit Reitern, Pfeile am Gefäss](docs/entscheide/0066-anlagen-wischen.md)
- Übrige Entscheide vom 1.11.2026: `docs/spec/00_rueckfragen.md` (R1 bis R13, W1 bis W14, Annahmen 1 bis 16)

## Arbeitsweise in der Sitzung

- Eine Sitzung, eine Aufgabe. Projektwissen in Dateien, nicht im Chat.
- Vor Änderungen am Datenmodell `docs/spec/02_datenmodell.sql` und `01_fachregeln.md` lesen; Abweichungen vom Konzept sind Fehler der Spezifikation.
- Annahmen im Code oder Plan mit (A) kennzeichnen und im Issue nennen.
- Keine Subagents ausserhalb der Rollen in `.claude/agents/`; Agent Teams nur für die zwei parallelen Prüfer in Kern-Paketen und das Vergleichspaket (Konzept 12.1).
