-- 20261215120000_atlas.sql · Anlage «Atlas» (AT) mit Direktsaat je Loch und zweiter echter Anlage (Issue #327,
-- Plan 327 Abschnitte «Migration», Vorabklärung 2, Punkte 3 und 6, A2, A4, A7, A8; Konzept v1.15 E46 5.4, 5.8, 8.2,
-- 8.6, R2.2, R9.3; Entscheid 0043; Entwurf docs/spec/02_datenmodell.sql).
--
-- Zweck:
--   1. Topfgrösse 40 mm für Deckel und Töpfe des Atlas (R9.3): Prüfungen deckeltyp_topfdurchmesser_mm_check und
--      netztopf_groesse_mm_check von in (50, 80) auf in (40, 50, 80) erweitert. Die Namen sind die Standardnamen der
--      namenlosen Spaltenprüfungen aus 20261103140000_datenmodell.sql, lokal in pg_constraint nachgesehen; ein
--      anderer Name liesse die Migration scheitern statt still durchlaufen. Dass 40 mm nur in einer Anlage mit
--      Direktsaat je Loch vorkommt, prüft die Domäne (Plan 327 A6), nicht die Datenbank.
--   2. anlage.direktsaat_je_loch: Merkmal «jede Aussaat in Gefässe dieser Anlage ist Direktsaat je Loch» (5.8, A2).
--   3. aufgabe_tagesliste.anlage_id: Anlage der Aufgabe, damit die Termintreue nur die Hauptanlage zählt (A8).
--   4. Auswertung nur für die Hauptanlage (8.6 «nur Anlage R», A7): v_auswertung_platz, v_termintreue, v_pflegezeit,
--      v_etikett_scans. Hauptanlage = Anlage mit Datenart echt (dieselbe Bedingung wie bisher in v_auswertung_platz),
--      zuerst die nicht stornierte Anlage mit Kürzel R (auch inaktiv: bleibt nach dem Abbau des Regals die Anlage
--      der Auswertung, Entscheid 0040; Prüfer Runde 1 Befund 4), sonst aktive und nicht stornierte zuerst, darunter
--      die älteste (erfasst_am, dann Kürzel, dann id).
--      (A) Gibt es keine aktive, nicht stornierte echte Anlage, gilt die beste übrige echte Anlage; damit bleibt mit
--      genau einer echten Anlage (gleich welches Kürzel, gleich ob aktiv) jedes Ergebnis wie bisher. Die Auswahl steht
--      als unkorrelierte Unterabfrage in jeder der vier Sichten (keine neue Sicht, keine neue Funktion, Plan 327
--      Vorabklärung 2).
--   5. v_zielbereich mit der R2.2-Zeile «Gefäss mit Direktsaat je Loch» (E46, A4): An einem Platz einer Anlage mit
--      direktsaat_je_loch = true, dessen aktives Gefäss keine feste Dosis hat, zählen aktive Pflanzungen in der Phase
--      keimung nicht, solange dort eine aktive Pflanzung in einer späteren Phase steht; stehen nur Keimlinge dort,
--      zählen sie mit den Bändern der Phase anzucht. Alle übrigen Plätze rechnen wie bisher. Spiegel in TypeScript:
--      zielbereichZeile() in src/domain/phasen/ende.ts.
--
-- Additiv nach Entscheid 0024 (Plan 327 Vorabklärung 2, A21): Die Prüfungen werden nur erweitert, die Wertemenge
-- wird grösser; keine Zeile ändert sich, alle bestehenden Zeilen bleiben gültig (das neue add constraint validiert
-- sie). Zwei neue Spalten, nullable (direktsaat_je_loch mit Vorgabe false, ohne Umschreiben der Tabelle). Fünf Sichten
-- mit create or replace view, gleiche Spalten in gleicher Reihenfolge, weiter security_invoker. Kein RLS, keine
-- Rechte, keine Funktion, kein Trigger; die Policies über ist_tim() und die Tabellenrechte je Tabelle
-- (20261104170000_tabellenrechte.sql, Entscheid 0032 ohne Spaltenrechte) decken die neuen Spalten ab.
-- Sperre: ACCESS EXCLUSIVE kurz auf deckeltyp, netztopf, anlage und aufgabe_tagesliste (kleine Tabellen).
-- Wiederholbar ist die Migration nicht (add column); sie läuft einmal über die Migrationsliste.
--
-- Rückweg: Die Sichten mit ihrer vorherigen Fassung neu setzen (additiv, Lead): v_zielbereich, v_auswertung_platz,
-- v_pflegezeit und v_etikett_scans aus 20261103140000_datenmodell.sql, v_termintreue aus
-- 20261110120000_termintreue_einmal.sql. Die Spalten entfernen und die Prüfungen wieder verengen ist nicht additiv
-- und bleibt Tims Handgriff; das Verengen geht nur, solange keine 40-mm-Zeile existiert. Ohne Rückbau ignoriert eine
-- ältere App die Spalten.

-- ---------------------------------------------------------------------
-- 1. und 2. Topfgrösse 40 mm (R9.3, Atlas)
-- ---------------------------------------------------------------------
alter table public.deckeltyp
  drop constraint deckeltyp_topfdurchmesser_mm_check,
  add constraint deckeltyp_topfdurchmesser_mm_check check (topfdurchmesser_mm in (40, 50, 80));

alter table public.netztopf
  drop constraint netztopf_groesse_mm_check,
  add constraint netztopf_groesse_mm_check check (groesse_mm in (40, 50, 80));

comment on table public.deckeltyp is
  'Vorlage Deckel oder Pflanzplatte: Löcher je Reihe von vorne nach hinten; Loch 1 vorne links, spaltenweise nummeriert (Konzept v1.4, E9); Randlöcher abgeleitet (8.1 Regel 9). Topfgrösse 50 oder 80 mm, im Atlas 40 mm (R9.3, E46; die Domäne erlaubt 40 nur in einer Anlage mit Direktsaat je Loch). D1, D2, D3, D4, D6, S8, S5.';
comment on table public.netztopf is
  'Topf mit Kennung des Heimplatzes (2.3.4); aktueller Platz ist v_netztopf_platz. Grösse 50 oder 80 mm, im Atlas 40 mm (R9.3, E46). Ausschlussregel aufschiebbar für topf_neu_beschriften() (8.2). (A2) Heim über heim_platz_id.';

-- ---------------------------------------------------------------------
-- 3. Direktsaat je Loch an der Anlage (5.8, Plan 327 A2)
-- ---------------------------------------------------------------------
alter table public.anlage add column direktsaat_je_loch boolean default false;

comment on table public.anlage is
  'Oberste Ebene (5.1): R (echt), AT (Atlas, echt, Direktsaat je Loch), T (später), X (demo), Y (test). Hauptanlage der Auswertung ist die echte Anlage R, sonst die älteste echte (8.6, Plan 327 A7). Leitungswasser-Annahme gilt bis zur ersten W-Messung; Laufweg als Liste der Kennungen; Kürzel nach dem ersten Etikettendruck fest (Trigger anlage_kuerzel_fest).';
comment on column public.anlage.direktsaat_je_loch is
  'Konzept 5.8, E46: jede Aussaat in Gefässe dieser Anlage (ohne feste Dosis, jede Betriebsart) ist Direktsaat je Loch, ohne Anzuchtbox, Station und Umsetzen; der Startplatz ist ein Ortsereignis verschieben, keine Reservierung (Plan 327 A2, A3). Im Zielbereich zählen Keimlinge dort nicht neben älteren Pflanzungen (R2.2, v_zielbereich). Vorgabe false; leer gilt wie false.';

-- ---------------------------------------------------------------------
-- 4. Anlage der Aufgabe in der Tagesliste (8.6, Plan 327 A8)
-- ---------------------------------------------------------------------
alter table public.aufgabe_tagesliste add column anlage_id uuid references public.anlage (id) on delete cascade;

comment on column public.aufgabe_tagesliste.anlage_id is
  'Anlage der Aufgabe (Platz, Satz, Stromausfall, eigene Aufgabe), geschrieben von push-taeglich; leer bei Aufgaben am Messgerät (geräteweit), solange es nur eine echte Anlage gibt, und in Zeilen vor Plan 327. v_termintreue zählt Zeilen mit Anlage nur bei der Hauptanlage, Zeilen ohne Anlage nach der bisherigen Regel (Plan 327 A8). on delete cascade, damit datenart_loeschen() die Zeilen mit der Anlage entfernt.';

-- ---------------------------------------------------------------------
-- 5. Sichten (create or replace, gleiche Spalten, security_invoker)
-- ---------------------------------------------------------------------

-- v_zielbereich: Ausgang 20261103140000_datenmodell.sql. Neu: Atlas-Zeile R2.2 über die Spalte je_loch; für Plätze
-- ohne je_loch bleibt die Phase der Pflanzung, also das bisherige Ergebnis.
create or replace view public.v_zielbereich with (security_invoker = true) as
with stehend as (
  select p.id as platz_id, p.anlage_id, s.sorte_id, z.phase,
         coalesce(a.direktsaat_je_loch, false)
           and exists (select 1 from public.gefaess g
                        where g.platz_id = p.id and g.gueltig_bis is null and g.storniert_am is null
                          and not g.feste_dosis) as je_loch
    from public.v_pflanzung_zustand z
    join public.pflanzung pf on pf.id = z.pflanzung_id
    join public.satz s on s.id = pf.satz_id
    join public.platz p on p.id = coalesce(z.platz_id, s.direktsaat_platz_id)
    join public.anlage a on a.id = p.anlage_id
   where z.status = 'aktiv' and p.rolle = 'gefaess'
),
zaehlend as (
  select st.platz_id, st.anlage_id, st.sorte_id,
         case when st.je_loch and st.phase = 'keimung'
              then case when bool_or(st.phase <> 'keimung') over (partition by st.platz_id) then null
                        else 'anzucht'::public.phase end
              else st.phase end as phase
    from stehend st
)
select z.platz_id,
       max(v_ph.wert_min) as ph_min, min(v_ph.wert_max) as ph_max,
       max(public.ec_gesamt(v_ec.wert_min, v_ec.ec_basis_quelle, w.ec)) as ec_min,
       min(public.ec_gesamt(v_ec.wert_max, v_ec.ec_basis_quelle, w.ec)) as ec_max,
       max(v_t.wert_min) as temp_min, min(v_t.wert_max) as temp_max,
       count(*) as zaehlende_pflanzungen
  from zaehlend z
  join public.v_ec_wasser w on w.anlage_id = z.anlage_id
  left join public.v_sollwert v_ph on v_ph.sorte_id = z.sorte_id and v_ph.phase = z.phase and v_ph.groesse = 'ph'
  left join public.v_sollwert v_ec on v_ec.sorte_id = z.sorte_id and v_ec.phase = z.phase and v_ec.groesse = 'ec'
  left join public.v_sollwert v_t on v_t.sorte_id = z.sorte_id and v_t.phase = z.phase and v_t.groesse = 'wassertemp'
 where z.phase is not null
 group by z.platz_id;
comment on view public.v_zielbereich is '(A5) Zweck «Bewertung heute» aus R2.2: Schnittmenge der Pflanzungen mit aktuellem Platz in ihrer bestätigten Phase. Gefäss mit Direktsaat je Loch (E46, anlage.direktsaat_je_loch, aktives Gefäss ohne feste Dosis): Keimlinge zählen nicht, solange eine Pflanzung in einer späteren Phase dort steht; stehen nur Keimlinge dort, zählen sie mit der Phase anzucht (Plan 327 A4; Spiegel zielbereichZeile()). Leere Schnittmenge erkennbar an min > max; Mischentscheid, Stationen und die übrigen Zwecke in src/domain.';

-- v_auswertung_platz: Ausgang 20261103140000_datenmodell.sql. Neu: nur die Plätze der Hauptanlage (A7).
create or replace view public.v_auswertung_platz with (security_invoker = true) as
select p.id as platz_id
  from public.platz p
  join public.anlage a on a.id = p.anlage_id
 where a.datenart = 'echt'
   and a.id = (select h.id from public.anlage h
                where h.datenart = 'echt'
                order by (h.kuerzel = 'R' and h.storniert_am is null) desc, (h.aktiv and h.storniert_am is null) desc, h.erfasst_am, h.kuerzel, h.id
                limit 1);
comment on view public.v_auswertung_platz is 'Hilfssicht der Auswertungssichten: Plätze der Hauptanlage (8.6 «nur Anlage R», Plan 327 A7), also der echten Anlage mit Kürzel R, sonst der ältesten echten (erfasst_am, dann Kürzel); R bleibt es auch inaktiv, sonst aktive, nicht stornierte zuerst. Mit nur einer echten Anlage alle ihre Plätze wie bisher. Beantwortet selbst keine Frage des Messplans.';

-- v_termintreue: Ausgang 20261110120000_termintreue_einmal.sql (jüngste Fassung). Neu: Zeilen mit anlage_id zählen nur
-- bei der Hauptanlage; Zeilen ohne anlage_id nach der bisherigen Regel (ohne Platz oder Platz in v_auswertung_platz).
create or replace view public.v_termintreue with (security_invoker = true) as
with im_fenster as (
  select distinct on (t.aufgabe_schluessel) t.tag, t.aufgabe_schluessel, t.faellig_am
    from public.aufgabe_tagesliste t
    join public.auswertung_fenster f on f.name = 'testbetrieb' and t.tag >= public.kalendertag(f.von) and t.tag < public.kalendertag(f.bis)
    left join public.v_auswertung_platz ap on ap.platz_id = t.platz_id
   where (t.anlage_id is null and (t.platz_id is null or ap.platz_id is not null))
      or t.anlage_id = (select h.id from public.anlage h
                         where h.datenart = 'echt'
                         order by (h.kuerzel = 'R' and h.storniert_am is null) desc, (h.aktiv and h.storniert_am is null) desc, h.erfasst_am, h.kuerzel, h.id
                         limit 1)
   order by t.aufgabe_schluessel, t.tag
)
select t.tag, count(*) as faellig,
       count(*) filter (where exists (
         select 1 from public.ereignis e where e.aufgabe_schluessel = t.aufgabe_schluessel and e.storniert_am is null
            and not e.nacherfasst and public.kalendertag(e.gilt_ab) <= t.faellig_am + 1
         union all
         select 1 from public.messung m where m.aufgabe_schluessel = t.aufgabe_schluessel and m.storniert_am is null
            and not m.nacherfasst and public.kalendertag(m.gilt_ab) <= t.faellig_am + 1
         union all
         select 1 from public.naehrloesungsansatz a where a.aufgabe_schluessel = t.aufgabe_schluessel and a.storniert_am is null
            and not a.nacherfasst and public.kalendertag(a.gilt_ab) <= t.faellig_am + 1
         union all
         select 1 from public.kalibrierung k where k.aufgabe_schluessel = t.aufgabe_schluessel and k.storniert_am is null
            and not k.nacherfasst and public.kalendertag(k.gilt_ab) <= t.faellig_am + 1)) as erledigt_bis_folgetag
  from im_fenster t
 group by t.tag;
comment on view public.v_termintreue is 'Messplan Termintreue: Anteil der Aufgaben aus aufgabe_tagesliste, erledigt bis fällig + 1 Tag, ohne nacherfasste; je Schlüssel einmal, am frühesten Tag der Tagesliste im Fenster; nur die Hauptanlage (Zeilen mit anlage_id nur dieser Anlage, Zeilen ohne anlage_id ohne Platz oder mit Platz der Hauptanlage, Plan 327 A8) im Fenster testbetrieb.';

-- v_pflegezeit: Ausgang 20261103140000_datenmodell.sql. Neu im Ereignis-Zweig: Ereignisse mit Anlage nur der
-- Hauptanlage, Ereignisse ohne Anlage weiter über daten.datenart (Messgerät). Kalibrierungen geräteweit wie bisher;
-- Messungen, Ansätze und Pflanzvorgänge über v_auswertung_platz.
create or replace view public.v_pflegezeit with (security_invoker = true) as
with f as (select von, bis from public.auswertung_fenster where name = 'testbetrieb')
select date_trunc('week', public.kalendertag(x.zeit)) as woche, sum(x.sekunden) / 3600.0 as stunden
  from (select m.gilt_ab as zeit, m.erfassungsdauer_s as sekunden from public.messung m
          join public.v_auswertung_platz ap on ap.platz_id = m.platz_id where m.storniert_am is null
        union all
        select a.gilt_ab, a.dauer_s from public.naehrloesungsansatz a
          join public.v_auswertung_platz ap on ap.platz_id = a.platz_id where a.storniert_am is null
        union all
        select e.gilt_ab, e.dauer_s from public.ereignis e
          left join public.platz p on p.id = e.platz_id
          left join public.bereich b on b.id = e.bereich_id
          left join public.netztopf t on t.id = e.netztopf_id
          left join public.satz s on s.id = coalesce(e.satz_id, (select pf.satz_id from public.pflanzung pf where pf.id = e.pflanzung_id))
          left join public.platz sp on sp.id = coalesce(s.anzuchtort_platz_id, s.direktsaat_platz_id)
          left join public.anlage an on an.id = coalesce(e.anlage_id, p.anlage_id, b.anlage_id, t.anlage_id, sp.anlage_id)
         where e.storniert_am is null
           and ((an.id is null and e.daten ->> 'datenart' = 'echt')
                or an.id = (select h.id from public.anlage h
                             where h.datenart = 'echt'
                             order by (h.kuerzel = 'R' and h.storniert_am is null) desc, (h.aktiv and h.storniert_am is null) desc, h.erfasst_am, h.kuerzel, h.id
                             limit 1))
        union all
        select k.gilt_ab, k.dauer_s from public.kalibrierung k where k.storniert_am is null and k.datenart = 'echt'
        union all
        select pv.gespeichert_am, pv.dauer_s from public.pflanzvorgang pv
         where pv.storniert_am is null and exists (
               select 1 from public.pflanzung pf join public.satz s on s.id = pf.satz_id
                 join public.v_auswertung_platz ap on ap.platz_id = coalesce(s.anzuchtort_platz_id, s.direktsaat_platz_id)
                where pf.pflanzvorgang_id = pv.id)) x, f
 where x.sekunden is not null and x.zeit >= f.von and x.zeit < f.bis
 group by 1;
comment on view public.v_pflegezeit is 'Messplan Pflegezeit: Ist-Stunden am Regal je Woche aus Erfassungs- und Arbeitsdauern (14.5); nur die Hauptanlage (Plan 327 A7) im Fenster. Die Anlage eines Ereignisses folgt aus Anlage, Platz, Bereich, Netztopf oder Satz (auch über die Pflanzung) und muss die Hauptanlage sein; ohne Anlage zählt daten.datenart echt (Messgerät-Ereignisse); Kalibrierungen mit Datenart echt geräteweit; Ereignisse nur mit Art oder Sorte zählen nicht (A).';

-- v_etikett_scans: Ausgang 20261103140000_datenmodell.sql. Neu: nur Codes der Hauptanlage.
create or replace view public.v_etikett_scans with (security_invoker = true) as
select date_trunc('week', public.kalendertag(ea.aufgerufen_am)) as woche, ea.ergebnis, count(*) as anzahl
  from public.etikett_aufruf ea
  join public.anlage a on a.kuerzel = split_part(ea.code, '-', 1) and a.datenart = 'echt' and a.storniert_am is null
   and a.id = (select h.id from public.anlage h
                where h.datenart = 'echt'
                order by (h.kuerzel = 'R' and h.storniert_am is null) desc, (h.aktiv and h.storniert_am is null) desc, h.erfasst_am, h.kuerzel, h.id
                limit 1)
  join public.auswertung_fenster f on f.name = 'testbetrieb' and ea.aufgerufen_am >= f.von and ea.aufgerufen_am < f.bis
 group by 1, 2;
comment on view public.v_etikett_scans is 'Messplan Etiketten: Scans je Woche und Ergebnis (gefunden, unbekannt, entfernt) für Codes der Hauptanlage (Plan 327 A7); nur im Fenster testbetrieb.';
