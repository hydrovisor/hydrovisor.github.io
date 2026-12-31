-- 26_atlas.test.sql · Anlage «Atlas» (AT): Topfgrösse 40 mm, Zielbereich ohne Keimlinge im Gefäss je Loch und
-- Auswertung nur der Hauptanlage (Issue #327, Plan 327 Abschnitte «Migration», «AK» und Testliste SQL; AT-AK1, AT-AK4,
-- AT-AK6; Konzept v1.15 E46 5.4, 5.8, 8.6, R2.2, R9.3; Migration 20261215120000_atlas.sql).
-- Muster 05_auswertung.test.sql und 19_termintreue.test.sql (isoliert: Fixture, Abfrage, zurückrollen) und
-- 14_umsetzen.test.sql (Sollwerte über profilwert, Ort über verschieben, Phase über phase_antwort).
-- Eigene Anlagen R (echt, Hauptanlage) und AT (echt) mit IDs f3270000-…; Fenster testbetrieb 7.1. bis 1.4.2027.
-- Alles, was neue Spalten oder 40 mm braucht, steht in plpgsql-Hilfen oder in isoliert(), damit ein fehlender Teil
-- der Migration einen einzelnen Fall rot macht statt die Datei abzubrechen. Alles in einer Transaktion mit rollback.
-- Keine Personendaten. Die Datenbank läuft in UTC; alle Zeitpunkte stehen ausdrücklich in Europe/Zurich.
--
-- Sollwerte (Testdaten, keine Fachwerte; dieselben Bänder wie tests/unit/atlas-fixture.ts für zielbereichZeile()):
--   Testbasilikum: Keimung pH 5.8–6.5, EC 0.5–0.9; Anzucht pH 5.8–6.5, EC 0.9–1.6; Wachstum pH 5.5–6.5, EC 1.0–1.6.
--   Testpetersilie: Keimung pH 6.2–6.8, EC 0.4–0.8; Anzucht pH 5.8–6.3, EC 0.8–1.2; Wachstum pH 5.8–6.5, EC 1.2–1.8.
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(18);

-- ---------------------------------------------------------------------
-- Hilfsfunktionen
-- ---------------------------------------------------------------------

-- Fixture ausführen, Abfrage lesen, alles zurückrollen (wie 05_auswertung.test.sql)
create function pg_temp.isoliert(fixture text, abfrage text) returns text language plpgsql as $$
declare
  ergebnis text;
begin
  begin
    execute fixture;
    execute abfrage into ergebnis;
    ergebnis := coalesce(ergebnis, '(leer)');
    raise exception using errcode = 'HV001', message = 'Fixture zurückrollen';
  exception
    when sqlstate 'HV001' then
      return ergebnis;
    when others then
      return 'Fehler ' || sqlstate || ': ' || sqlerrm;
  end;
end $$;

-- Abfrage nach der Grundlage der Hauptanlage R und nach den Zeilen der Anlage AT, als «vorher | nachher»; zurückrollen
create function pg_temp.vergleich(basis text, dazu text, abfrage text) returns text language plpgsql as $$
declare
  vorher text;
  nachher text;
begin
  begin
    execute basis;
    execute abfrage into vorher;
    execute dazu;
    execute abfrage into nachher;
    vorher := coalesce(vorher, '(leer)') || ' | ' || coalesce(nachher, '(leer)');
    raise exception using errcode = 'HV001', message = 'Fixture zurückrollen';
  exception
    when sqlstate 'HV001' then
      return vorher;
    when others then
      return 'Fehler ' || sqlstate || ': ' || sqlerrm;
  end;
end $$;

-- SQLSTATE einer Anweisung (ok, wenn sie gelingt); zurückrollen
create function pg_temp.fehler(anweisung text) returns text language plpgsql as $$
begin
  begin
    execute anweisung;
    raise exception using errcode = 'HV001', message = 'Fixture zurückrollen';
  exception
    when sqlstate 'HV001' then
      return 'ok';
    when others then
      return sqlstate;
  end;
end $$;

-- Messung am Platz (wie 05_auswertung.test.sql)
create function pg_temp.messung(platz uuid, gilt timestamptz, messart public.messart, dauer_s integer,
                                bewertung_ph public.bewertung) returns uuid language sql as $$
  insert into public.messung (client_id, platz_id, messgeraet_id, messart, ec, erfassungsdauer_s, bewertung_ph,
                              schnappschuss, gilt_ab, app_version)
  values (gen_random_uuid(), platz, 'f3270000-0000-4000-8000-000000000201', messart, 1.2, dauer_s, bewertung_ph,
          '{"betriebsart":"dwc"}', gilt, 'pgtap')
  returning id
$$;

-- Atlas-Gefäss AT-1.1: Merkmal Direktsaat je Loch, Deckel «Atlas 17» (6, 5, 6, 40 mm), DWC 8 l ohne feste Dosis,
-- 17 Töpfe 1.1.1 bis 1.1.17 mit 40 mm (plpgsql: braucht die Migration erst beim Aufruf)
create function pg_temp.atlas_gefaess() returns void language plpgsql as $$
begin
  update public.anlage set direktsaat_je_loch = true where id = 'f3270000-0000-4000-8000-000000000302';
  insert into public.deckeltyp (id, name, topfdurchmesser_mm, loecher_je_reihe, service_oeffnung, app_version)
    values ('f3270000-0000-4000-8000-000000000412', 'pgtap Atlas 17', 40, '{6,5,6}', false, 'pgtap');
  insert into public.gefaess (platz_id, gefaessmodell_id, deckeltyp_id, betriebsart, feste_dosis, betriebsvolumen_l,
                              intervall_messen_d, intervall_nachfuellen_d, intervall_wechseln_d, gueltig_von, app_version)
    values ('f3270000-0000-4000-8000-000000000321', 'f3270000-0000-4000-8000-000000000401',
            'f3270000-0000-4000-8000-000000000412', 'dwc', false, 8, 2, 2, 14, '2026-12-20 10:00 Europe/Zurich', 'pgtap');
  insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
    select ('f3270000-0000-4000-8000-0000000006' || lpad(n::text, 2, '0'))::uuid, 'f3270000-0000-4000-8000-000000000302',
           '1.1.' || n, 40, 'f3270000-0000-4000-8000-000000000321', n, 'pgtap'
      from generate_series(1, 17) n;
end $$;

-- Satz mit Direktsaat je Loch in AT-1.1 (Plan 327 A3): eine Pflanzung im Loch, Ortsereignis verschieben ohne Herkunft
-- mit Topf am Saattag 09:00; Phase über phase_antwort am Satz (keimung = ohne Antwort)
create function pg_temp.direktsaat(satz uuid, pflanzung uuid, sorte uuid, kulturform public.kulturform, saat date,
                                   loch integer, phase public.phase) returns void language plpgsql as $$
declare
  gilt timestamptz := (saat::text || ' 09:00')::timestamp at time zone 'Europe/Zurich';
begin
  insert into public.satz (id, client_id, sorte_id, kulturform, direktsaat_platz_id, anzahl_schwaemme, samen_je_schwamm,
                           saatdatum, gilt_ab, app_version)
    values (satz, gen_random_uuid(), sorte, kulturform, 'f3270000-0000-4000-8000-000000000321', 1, 1, saat, gilt, 'pgtap');
  insert into public.pflanzung (id, client_id, satz_id, gilt_ab, app_version)
    values (pflanzung, gen_random_uuid(), satz, gilt, 'pgtap');
  insert into public.ereignis (client_id, typ, pflanzung_id, netztopf_id, daten, gilt_ab, app_version)
    select gen_random_uuid(), 'verschieben', pflanzung, t.id,
           jsonb_build_object('von_platz_id', null, 'von_loch_nr', null,
                              'nach_platz_id', 'f3270000-0000-4000-8000-000000000321', 'nach_loch_nr', loch),
           gilt, 'pgtap'
      from public.netztopf t
     where t.anlage_id = 'f3270000-0000-4000-8000-000000000302' and t.kennung = '1.1.' || loch and t.storniert_am is null;
  if phase <> 'keimung' then
    insert into public.ereignis (client_id, typ, satz_id, daten, gilt_ab, app_version)
      values (gen_random_uuid(), 'phase_antwort', satz, jsonb_build_object('phase', phase, 'antwort', 'ja'),
              gilt + interval '1 day', 'pgtap');
  end if;
end $$;

-- Satz aus der Box R-A1, eine Pflanzung in R-2.3 Loch n (verschieben mit Topf 2.3.n), Phase wie oben
create function pg_temp.im_regal(satz uuid, pflanzung uuid, sorte uuid, saat date, loch integer, phase public.phase)
returns void language plpgsql as $$
declare
  gilt timestamptz := (saat::text || ' 09:00')::timestamp at time zone 'Europe/Zurich';
begin
  insert into public.satz (id, client_id, sorte_id, kulturform, anzuchtort_platz_id, anzahl_schwaemme, samen_je_schwamm,
                           saatdatum, gilt_ab, app_version)
    values (satz, gen_random_uuid(), sorte, 'schnitt', 'f3270000-0000-4000-8000-000000000312', 1, 1, saat, gilt, 'pgtap');
  insert into public.pflanzung (id, client_id, satz_id, gilt_ab, app_version)
    values (pflanzung, gen_random_uuid(), satz, gilt, 'pgtap');
  insert into public.ereignis (client_id, typ, pflanzung_id, netztopf_id, daten, gilt_ab, app_version)
    values (gen_random_uuid(), 'verschieben', pflanzung,
            ('f3270000-0000-4000-8000-0000000005' || lpad(loch::text, 2, '0'))::uuid,
            jsonb_build_object('von_platz_id', 'f3270000-0000-4000-8000-000000000312', 'von_loch_nr', null,
                               'nach_platz_id', 'f3270000-0000-4000-8000-000000000311', 'nach_loch_nr', loch),
            gilt + interval '1 hour', 'pgtap');
  if phase <> 'keimung' then
    insert into public.ereignis (client_id, typ, satz_id, daten, gilt_ab, app_version)
      values (gen_random_uuid(), 'phase_antwort', satz, jsonb_build_object('phase', phase, 'antwort', 'ja'),
              gilt + interval '1 day', 'pgtap');
  end if;
end $$;

-- Zeile von v_zielbereich als «zählende pH_min-pH_max EC_min-EC_max»
create function pg_temp.zielbereich(platz uuid) returns text language sql stable as $$
  select zaehlende_pflanzungen || ' ' || round(ph_min, 2) || '-' || round(ph_max, 2) || ' '
         || round(ec_min, 2) || '-' || round(ec_max, 2)
    from public.v_zielbereich where platz_id = platz
$$;

-- ---------------------------------------------------------------------
-- Gemeinsame Fixtures als postgres
-- ---------------------------------------------------------------------

insert into public.auswertung_fenster (name, von, bis, app_version)
  values ('testbetrieb', '2027-01-07 00:00 Europe/Zurich', '2027-04-01 00:00 Europe/Zurich', 'pgtap')
  on conflict (name) do nothing;
insert into public.quelle (quelle_id, titel, link, klasse, anbaumethode, app_version)
  values ('pgtap-at-q', 'Testquelle Atlas', 'https://example.invalid/at', 'peer_review', 'dwc', 'pgtap');
insert into public.art_schluessel (art_id) values ('pgtap_at_basilikum'), ('pgtap_at_petersilie');
insert into public.kulturgruppe (kulturgruppe_id, name, leitkultur_art_id, ec_obergrenze_validator, app_version)
  values ('pgtap_at_kg', 'Testgruppe Atlas', 'pgtap_at_basilikum', 2.0, 'pgtap');
insert into public.art (art_id, name_de, name_wiss, kulturgruppe_id, quelldatei, zeile_id, commit, app_version) values
  ('pgtap_at_basilikum', 'Testbasilikum', 'Testus ocimoides', 'pgtap_at_kg', 'art.csv', 'art.pgtap_at_basilikum', 'pgtap', 'pgtap'),
  ('pgtap_at_petersilie', 'Testpetersilie', 'Testus petroselinoides', 'pgtap_at_kg', 'art.csv', 'art.pgtap_at_petersilie',
   'pgtap', 'pgtap');
insert into public.sorte_schluessel (id, sorte_key) values
  ('f3270000-0000-4000-8000-000000000101', 'pgtap-at-basilikum'),
  ('f3270000-0000-4000-8000-000000000102', 'pgtap-at-petersilie');
insert into public.sorte (sorte_id, name, art_id, kulturtyp, quelldatei, zeile_id, commit, app_version) values
  ('f3270000-0000-4000-8000-000000000101', 'Testbasilikum', 'pgtap_at_basilikum', 'blatt', 'sorten.csv',
   'pgtap-at-basilikum', 'pgtap', 'pgtap'),
  ('f3270000-0000-4000-8000-000000000102', 'Testpetersilie', 'pgtap_at_petersilie', 'blatt', 'sorten.csv',
   'pgtap-at-petersilie', 'pgtap', 'pgtap');
insert into public.profilwert (ebene, art_id, phase, groesse, wert_min, wert_max, ec_einheit_quelle, ec_basis_quelle,
                               quelle_id, fundstelle, kurzzitat, evidenzklasse, vermerk, quelldatei, zeile_id, commit,
                               app_version)
  select 'art', x.art, x.phase::public.phase, x.groesse::public.groesse, x.min, x.max,
         case when x.groesse = 'ec' then 'mS/cm'::public.ec_einheit end,
         case when x.groesse = 'ec' then 'gesamt'::public.ec_basis end,
         'pgtap-at-q', 'S. 1', 'Zitat', 'B1', 'keine', 'profilwert.csv',
         'pw.' || x.art || '.' || x.phase || '.' || x.groesse, 'pgtap', 'pgtap'
    from (values ('pgtap_at_basilikum', 'keimung', 'ph', 5.8, 6.5), ('pgtap_at_basilikum', 'keimung', 'ec', 0.5, 0.9),
                 ('pgtap_at_basilikum', 'anzucht', 'ph', 5.8, 6.5), ('pgtap_at_basilikum', 'anzucht', 'ec', 0.9, 1.6),
                 ('pgtap_at_basilikum', 'wachstum', 'ph', 5.5, 6.5), ('pgtap_at_basilikum', 'wachstum', 'ec', 1.0, 1.6),
                 ('pgtap_at_petersilie', 'keimung', 'ph', 6.2, 6.8), ('pgtap_at_petersilie', 'keimung', 'ec', 0.4, 0.8),
                 ('pgtap_at_petersilie', 'anzucht', 'ph', 5.8, 6.3), ('pgtap_at_petersilie', 'anzucht', 'ec', 0.8, 1.2),
                 ('pgtap_at_petersilie', 'wachstum', 'ph', 5.8, 6.5), ('pgtap_at_petersilie', 'wachstum', 'ec', 1.2, 1.8))
         x(art, phase, groesse, min, max);

insert into public.messgeraet (id, modell, app_version) values ('f3270000-0000-4000-8000-000000000201', 'Testgeraet', 'pgtap');
-- R ist die Hauptanlage (Kürzel R); AT ist die zweite echte Anlage
insert into public.anlage (id, name, kuerzel, datenart, app_version) values
  ('f3270000-0000-4000-8000-000000000301', 'Testregal', 'R', 'echt', 'pgtap'),
  ('f3270000-0000-4000-8000-000000000302', 'Atlas', 'AT', 'echt', 'pgtap');
-- …311 R-2.3, …312 R-A1, …321 AT-1.1
insert into public.platz (id, anlage_id, kennung, rolle, app_version) values
  ('f3270000-0000-4000-8000-000000000311', 'f3270000-0000-4000-8000-000000000301', '2.3', 'gefaess', 'pgtap'),
  ('f3270000-0000-4000-8000-000000000312', 'f3270000-0000-4000-8000-000000000301', 'A1', 'anzuchtort', 'pgtap'),
  ('f3270000-0000-4000-8000-000000000321', 'f3270000-0000-4000-8000-000000000302', '1.1', 'gefaess', 'pgtap');
insert into public.gefaessmodell (id, name, form, innen_l_mm, innen_b_mm, innen_h_mm, betriebsvolumen_l, app_version) values
  ('f3270000-0000-4000-8000-000000000401', 'pgtap Atlas 17', 'rechteckig', 300, 220, 200, 8, 'pgtap'),
  ('f3270000-0000-4000-8000-000000000402', 'pgtap Rako', 'rechteckig', 365, 265, 200, 9, 'pgtap');
insert into public.deckeltyp (id, name, topfdurchmesser_mm, loecher_je_reihe, app_version)
  values ('f3270000-0000-4000-8000-000000000411', 'pgtap D2', 80, '{3,3}', 'pgtap');
insert into public.gefaess (platz_id, gefaessmodell_id, deckeltyp_id, betriebsart, feste_dosis, betriebsvolumen_l,
                            intervall_messen_d, intervall_nachfuellen_d, intervall_wechseln_d, gueltig_von, app_version)
  values ('f3270000-0000-4000-8000-000000000311', 'f3270000-0000-4000-8000-000000000402',
          'f3270000-0000-4000-8000-000000000411', 'dwc', false, 9, 2, 2, 14, '2026-12-01 10:00 Europe/Zurich', 'pgtap');
insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
  select ('f3270000-0000-4000-8000-0000000005' || lpad(n::text, 2, '0'))::uuid, 'f3270000-0000-4000-8000-000000000301',
         '2.3.' || n, 80, 'f3270000-0000-4000-8000-000000000311', n, 'pgtap'
    from generate_series(1, 6) n;

-- ---------------------------------------------------------------------
-- AT-AK1 Topfgrösse 40 mm (R9.3; Migration 1 und 2)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  insert into public.deckeltyp (id, name, topfdurchmesser_mm, loecher_je_reihe, app_version)
    values ('f3270000-0000-4000-8000-000000000421', 'pgtap Atlas 17', 40, '{6,5,6}', 'pgtap');
  insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
    values ('f3270000-0000-4000-8000-000000000431', 'f3270000-0000-4000-8000-000000000302', '1.1.1', 40,
            'f3270000-0000-4000-8000-000000000321', 1, 'pgtap');
  $f$,
  $q$select d.topfdurchmesser_mm || ' ' || array_to_string(d.loecher_je_reihe, ',') || ' ' || t.groesse_mm
       from public.deckeltyp d, public.netztopf t
      where d.id = 'f3270000-0000-4000-8000-000000000421' and t.id = 'f3270000-0000-4000-8000-000000000431'$q$),
  '40 6,5,6 40',
  'AT-AK1 Deckeltyp 40 mm mit Lochbild {6,5,6} und Netztopf 40 mm angenommen');

select is(pg_temp.isoliert($f$
  insert into public.deckeltyp (id, name, topfdurchmesser_mm, loecher_je_reihe, app_version) values
    ('f3270000-0000-4000-8000-000000000422', 'pgtap D3', 50, '{4,4}', 'pgtap'),
    ('f3270000-0000-4000-8000-000000000423', 'pgtap D1', 80, '{2,2}', 'pgtap');
  insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version) values
    ('f3270000-0000-4000-8000-000000000432', 'f3270000-0000-4000-8000-000000000301', '9.9.1', 50,
     'f3270000-0000-4000-8000-000000000311', 7, 'pgtap'),
    ('f3270000-0000-4000-8000-000000000433', 'f3270000-0000-4000-8000-000000000301', '9.9.2', 80,
     'f3270000-0000-4000-8000-000000000311', 8, 'pgtap');
  $f$,
  $q$select (select string_agg(topfdurchmesser_mm::text, ',' order by topfdurchmesser_mm) from public.deckeltyp
              where id in ('f3270000-0000-4000-8000-000000000422', 'f3270000-0000-4000-8000-000000000423'))
            || ' ' ||
            (select string_agg(groesse_mm::text, ',' order by groesse_mm) from public.netztopf
              where id in ('f3270000-0000-4000-8000-000000000432', 'f3270000-0000-4000-8000-000000000433'))$q$),
  '50,80 50,80',
  'AT-AK1 50 und 80 bleiben gültig (deckeltyp und netztopf)');

select is(pg_temp.fehler($f$
  insert into public.deckeltyp (name, topfdurchmesser_mm, loecher_je_reihe, app_version)
    values ('pgtap 30 mm', 30, '{6,5,6}', 'pgtap')$f$),
  '23514',
  'AT-AK1 30 abgelehnt (deckeltyp)');

select is(pg_temp.fehler($f$
  insert into public.netztopf (anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
    values ('f3270000-0000-4000-8000-000000000302', '1.1.9', 30, 'f3270000-0000-4000-8000-000000000321', 9, 'pgtap')$f$),
  '23514',
  'AT-AK1 30 abgelehnt (netztopf)');

-- ---------------------------------------------------------------------
-- AT-AK4 v_zielbereich gleich zielbereichZeile() (R2.2 Zeile «Gefäss mit Direktsaat je Loch», A4)
-- Basilikum gesät 2.1. in Loch 3 (Wachstum), Petersilie gesät 9.1. in Loch 4
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.atlas_gefaess();
  select pg_temp.direktsaat('f3270000-0000-4000-8000-000000000701', 'f3270000-0000-4000-8000-000000000711',
                            'f3270000-0000-4000-8000-000000000101', 'dauerkultur_blatt', '2027-01-02', 3, 'wachstum');
  select pg_temp.direktsaat('f3270000-0000-4000-8000-000000000702', 'f3270000-0000-4000-8000-000000000712',
                            'f3270000-0000-4000-8000-000000000102', 'schnitt', '2027-01-09', 4, 'keimung');
  $f$,
  $q$select pg_temp.zielbereich('f3270000-0000-4000-8000-000000000321')$q$),
  '1 5.50-6.50 1.00-1.60',
  'AT-AK4 v_zielbereich gleich zielbereichZeile(): Basilikum Wachstum mit Keimling wie ohne Keimling');

select is(pg_temp.isoliert($f$
  select pg_temp.atlas_gefaess();
  select pg_temp.direktsaat('f3270000-0000-4000-8000-000000000701', 'f3270000-0000-4000-8000-000000000711',
                            'f3270000-0000-4000-8000-000000000101', 'dauerkultur_blatt', '2027-01-02', 3, 'wachstum');
  select pg_temp.direktsaat('f3270000-0000-4000-8000-000000000702', 'f3270000-0000-4000-8000-000000000712',
                            'f3270000-0000-4000-8000-000000000102', 'schnitt', '2027-01-09', 4, 'anzucht');
  $f$,
  $q$select pg_temp.zielbereich('f3270000-0000-4000-8000-000000000321')$q$),
  '2 5.80-6.30 1.00-1.20',
  'AT-AK4 v_zielbereich gleich zielbereichZeile(): Keimling in Anzucht zählt mit');

select is(pg_temp.isoliert($f$
  select pg_temp.atlas_gefaess();
  select pg_temp.direktsaat('f3270000-0000-4000-8000-000000000702', 'f3270000-0000-4000-8000-000000000712',
                            'f3270000-0000-4000-8000-000000000102', 'schnitt', '2027-01-09', 4, 'keimung');
  $f$,
  $q$select pg_temp.zielbereich('f3270000-0000-4000-8000-000000000321')$q$),
  '1 5.80-6.30 0.80-1.20',
  'AT-AK4 v_zielbereich gleich zielbereichZeile(): nur Keimlinge mit der Phase Anzucht');

select is(pg_temp.isoliert($f$
  select pg_temp.im_regal('f3270000-0000-4000-8000-000000000703', 'f3270000-0000-4000-8000-000000000713',
                          'f3270000-0000-4000-8000-000000000101', '2027-01-02', 1, 'wachstum');
  select pg_temp.im_regal('f3270000-0000-4000-8000-000000000704', 'f3270000-0000-4000-8000-000000000714',
                          'f3270000-0000-4000-8000-000000000102', '2027-01-09', 2, 'keimung');
  $f$,
  $q$select pg_temp.zielbereich('f3270000-0000-4000-8000-000000000311')$q$),
  '2 6.20-6.50 1.00-0.80',
  'AT-AK4 v_zielbereich im Regal-Gefäss mit Keimling unverändert (Schnittmenge leer an min > max)');

select is(
  (select string_agg(a.attname, ', ' order by a.attnum)
     from pg_attribute a
    where a.attrelid = 'public.v_zielbereich'::regclass and a.attnum > 0 and not a.attisdropped),
  'platz_id, ph_min, ph_max, ec_min, ec_max, temp_min, temp_max, zaehlende_pflanzungen',
  'AT-AK4 v_zielbereich behält Name und Spalten');

-- ---------------------------------------------------------------------
-- AT-AK6 Auswertungssichten zählen nur die Hauptanlage R (8.6; Migration 4 und 5, A7, A8)
-- Je Fall: Abfrage mit den Zeilen von R, dann zusätzlich mit Zeilen von AT; beide Werte gleich.
-- ---------------------------------------------------------------------

select is(pg_temp.vergleich($b$
  select pg_temp.messung('f3270000-0000-4000-8000-000000000311', '2027-01-07 08:00 Europe/Zurich', 'aufgabe', 10, null);
  $b$, $d$
  select pg_temp.messung('f3270000-0000-4000-8000-000000000321', '2027-01-07 09:00 Europe/Zurich', 'aufgabe', 50, null);
  select pg_temp.messung('f3270000-0000-4000-8000-000000000321', '2027-01-08 09:00 Europe/Zurich', 'aufgabe', 90, null);
  $d$,
  $q$select string_agg(woche::date || ' ' || anzahl || ' ' || median_s, ', ' order by woche) from public.v_ek6_messdauer$q$),
  '2027-01-04 1 10 | 2027-01-04 1 10',
  'AT-AK6 v_ek6_messdauer unverändert mit Messungen von AT');

select is(pg_temp.vergleich($b$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, anlage_id, faellig_am, app_version) values
    ('2027-02-10', 'messen|pgtap-r|2027-02-10', 'messen', 'f3270000-0000-4000-8000-000000000311',
     'f3270000-0000-4000-8000-000000000301', '2027-02-10', 'pgtap');
  $b$, $d$
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, anlage_id, faellig_am, app_version) values
    ('2027-02-10', 'messen|pgtap-at|2027-02-10', 'messen', 'f3270000-0000-4000-8000-000000000321',
     'f3270000-0000-4000-8000-000000000302', '2027-02-10', 'pgtap'),
    ('2027-02-10', 'keimung_pruefen|pgtap-at-satz|2027-02-10', 'keimung_pruefen', null,
     'f3270000-0000-4000-8000-000000000302', '2027-02-10', 'pgtap'),
    ('2027-02-10', 'eigene_aufgabe|pgtap-at-eigene|2027-02-10', 'eigene_aufgabe', null,
     'f3270000-0000-4000-8000-000000000302', '2027-02-10', 'pgtap');
  $d$,
  $q$select string_agg(tag || ' ' || faellig || ' ' || erledigt_bis_folgetag, ', ' order by tag) from public.v_termintreue$q$),
  '2027-02-10 1 0 | 2027-02-10 1 0',
  'AT-AK6 v_termintreue unverändert mit Aufgaben von AT (Platz, Satz, ohne Ort)');

select is(pg_temp.vergleich($b$
  select pg_temp.messung('f3270000-0000-4000-8000-000000000311', '2027-02-10 10:00 Europe/Zurich', 'aufgabe', null, 'gruen');
  $b$, $d$
  select pg_temp.messung('f3270000-0000-4000-8000-000000000321', '2027-02-10 10:00 Europe/Zurich', 'aufgabe', null, 'ausserhalb');
  select pg_temp.messung('f3270000-0000-4000-8000-000000000321', '2027-02-11 10:00 Europe/Zurich', 'aufgabe', null, 'gruen');
  $d$,
  $q$select string_agg(betriebsart || ' ' || messgroesse || ' ' || bewertung || ' ' || anzahl, ', ' order by bewertung::text)
       from public.v_sollbereichsquote$q$),
  'dwc ph gruen 1 | dwc ph gruen 1',
  'AT-AK6 v_sollbereichsquote unverändert');

select is(pg_temp.vergleich($b$
  select pg_temp.messung('f3270000-0000-4000-8000-000000000311', '2027-01-07 10:00 Europe/Zurich', 'aufgabe', 60, null);
  $b$, $d$
  -- Messung, Pflanzvorgang mit Satz und Pflanzung, Ereignisse an Satz, Pflanzung, Platz und Anlage von AT
  select pg_temp.messung('f3270000-0000-4000-8000-000000000321', '2027-01-07 11:00 Europe/Zurich', 'aufgabe', 600, null);
  insert into public.pflanzvorgang (id, client_id, begonnen_am, gespeichert_am, einstieg, anzahl_pflanzungen, app_version)
    values ('f3270000-0000-4000-8000-000000000801', gen_random_uuid(), '2027-01-07 12:00 Europe/Zurich',
            '2027-01-07 12:05 Europe/Zurich', 'gefaess', 1, 'pgtap');
  insert into public.satz (id, client_id, sorte_id, kulturform, direktsaat_platz_id, anzahl_schwaemme, samen_je_schwamm,
                           saatdatum, gilt_ab, app_version)
    values ('f3270000-0000-4000-8000-000000000802', gen_random_uuid(), 'f3270000-0000-4000-8000-000000000101',
            'dauerkultur_blatt', 'f3270000-0000-4000-8000-000000000321', 1, 1, '2027-01-07',
            '2027-01-07 12:05 Europe/Zurich', 'pgtap');
  insert into public.pflanzung (id, client_id, satz_id, pflanzvorgang_id, gilt_ab, app_version)
    values ('f3270000-0000-4000-8000-000000000803', gen_random_uuid(), 'f3270000-0000-4000-8000-000000000802',
            'f3270000-0000-4000-8000-000000000801', '2027-01-07 12:05 Europe/Zurich', 'pgtap');
  insert into public.ereignis (client_id, typ, anlage_id, platz_id, satz_id, pflanzung_id, daten, dauer_s, gilt_ab, app_version)
  values
    (gen_random_uuid(), 'beobachtung', null, null, 'f3270000-0000-4000-8000-000000000802', null,
     '{"kategorie":"sonstiges"}', 60, '2027-01-08 10:00 Europe/Zurich', 'pgtap'),
    (gen_random_uuid(), 'beobachtung', null, null, null, 'f3270000-0000-4000-8000-000000000803',
     '{"kategorie":"sonstiges"}', 70, '2027-01-08 10:00 Europe/Zurich', 'pgtap'),
    (gen_random_uuid(), 'kurzpruefung', null, 'f3270000-0000-4000-8000-000000000321', null, null,
     '{"punkt":"pumpe","ok":true,"ausnahmen":[]}', 30, '2027-01-08 10:00 Europe/Zurich', 'pgtap'),
    (gen_random_uuid(), 'stromausfall', 'f3270000-0000-4000-8000-000000000302', null, null, null,
     '{"beginn":"2027-01-08T01:00:00Z","ende":"2027-01-08T02:00:00Z"}', 120, '2027-01-08 10:00 Europe/Zurich', 'pgtap');
  $d$,
  $q$select string_agg(woche::date || ' ' || round(stunden * 3600), ', ' order by woche) from public.v_pflegezeit$q$),
  '2027-01-04 60 | 2027-01-04 60',
  'AT-AK6 v_pflegezeit unverändert mit Pflanzungen und Ereignissen von AT');

select is(pg_temp.isoliert($f$
  -- Zeilen vor Plan 327 ohne anlage_id: Platz der Hauptanlage und Zeile ohne Ort zählen wie bisher, ein Platz von AT
  -- gehört nicht zur Hauptanlage (v_auswertung_platz). Zeile ohne Ort als eigene Aufgabe, weil v_termintreue seit
  -- Entscheid 0053 (20261231120000_ohne_kalibrierung.sql) kalibrieren und ph_kontrolle auslässt
  insert into public.aufgabe_tagesliste (tag, aufgabe_schluessel, typ, platz_id, faellig_am, app_version) values
    ('2027-02-10', 'messen|pgtap-r-alt|2027-02-10', 'messen', 'f3270000-0000-4000-8000-000000000311', '2027-02-10', 'pgtap'),
    ('2027-02-10', 'eigene_aufgabe|pgtap-ohne-ort|2027-02-10', 'eigene_aufgabe', null, '2027-02-10', 'pgtap'),
    ('2027-02-10', 'messen|pgtap-at-alt|2027-02-10', 'messen', 'f3270000-0000-4000-8000-000000000321', '2027-02-10', 'pgtap');
  $f$,
  $q$select string_agg(tag || ' ' || faellig || ' ' || erledigt_bis_folgetag, ', ' order by tag) from public.v_termintreue$q$),
  '2027-02-10 2 0',
  'AT-AK6 Zeilen ohne anlage_id zählen wie bisher (ohne Ort und Platz der Hauptanlage)');

select is(pg_temp.vergleich($b$
  insert into public.etikett_aufruf (code, aufgerufen_am, ergebnis, app_version)
    values ('R-2.3', '2027-01-07 10:00 Europe/Zurich', 'gefunden', 'pgtap');
  $b$, $d$
  insert into public.etikett_aufruf (code, aufgerufen_am, ergebnis, app_version) values
    ('AT-1.1', '2027-01-07 11:00 Europe/Zurich', 'gefunden', 'pgtap'),
    ('AT-1.1', '2027-01-08 11:00 Europe/Zurich', 'unbekannt', 'pgtap');
  $d$,
  $q$select string_agg(woche::date || ' ' || ergebnis || ' ' || anzahl, ', ' order by woche, ergebnis) from public.v_etikett_scans$q$),
  '2027-01-04 gefunden 1 | 2027-01-04 gefunden 1',
  'AT-AK6 v_etikett_scans zählt nur Codes der Hauptanlage');

-- Hauptanlage nach Kürzel R, auch inaktiv (Entscheid 0040, Prüfer Runde 2 Befund 4): AT ist älter und aktiv, ohne die
-- Regel «Kürzel R zuerst» wäre AT die Hauptanlage. Vorher R aktiv, nachher R inaktiv; beide Male die Plätze von R.
select is(pg_temp.vergleich($b$
  update public.anlage set erfasst_am = '2026-11-01 10:00 Europe/Zurich' where id = 'f3270000-0000-4000-8000-000000000302';
  update public.anlage set erfasst_am = '2026-12-01 10:00 Europe/Zurich' where id = 'f3270000-0000-4000-8000-000000000301';
  $b$, $d$
  update public.anlage set aktiv = false where id = 'f3270000-0000-4000-8000-000000000301';
  $d$,
  $q$select string_agg(right(platz_id::text, 3), ',' order by platz_id::text) from public.v_auswertung_platz$q$),
  '311,312 | 311,312',
  'AT-AK6 R inaktiv, AT aktiv: v_auswertung_platz bleibt bei den Plätzen von R');

-- Ohne R (R als Demo-Anlage, also keine echte Anlage mit Kürzel R): zwei echte Anlagen AT und ZZ; ZZ ist älter, aber
-- im Kürzel später, damit erfasst_am entscheidet und nicht das Kürzel. Erwartet die Plätze von ZZ (…331).
select is(pg_temp.isoliert($f$
  update public.anlage set datenart = 'demo' where id = 'f3270000-0000-4000-8000-000000000301';
  update public.anlage set erfasst_am = '2026-11-15 10:00 Europe/Zurich' where id = 'f3270000-0000-4000-8000-000000000302';
  insert into public.anlage (id, name, kuerzel, datenart, erfasst_am, app_version)
    values ('f3270000-0000-4000-8000-000000000303', 'Testanlage alt', 'ZZ', 'echt', '2026-11-01 10:00 Europe/Zurich', 'pgtap');
  insert into public.platz (id, anlage_id, kennung, rolle, app_version)
    values ('f3270000-0000-4000-8000-000000000331', 'f3270000-0000-4000-8000-000000000303', '1.1', 'gefaess', 'pgtap');
  $f$,
  $q$select string_agg(right(platz_id::text, 3), ',' order by platz_id::text) from public.v_auswertung_platz$q$),
  '331',
  'AT-AK6 ohne R: die älteste echte Anlage ist Hauptanlage');

select ok(
  (select bool_and(coalesce('security_invoker=true' = any (c.reloptions), false))
     from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relname in ('v_auswertung_platz', 'v_termintreue', 'v_pflegezeit', 'v_etikett_scans', 'v_zielbereich')),
  'AT-AK6 die ersetzten Sichten behalten security_invoker');

select * from finish();
rollback;
