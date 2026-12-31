-- 27_ph_minus_pulver.test.sql · pH-Minus als Pulver (mg) und flüssig (ml); Rückfall von v_ec_wasser auf eine andere
-- Anlage (Issue #370, Plan 370 Abschnitte «Migration», «AK» und Testliste SQL; PM-AK3, PM-AK6, GR-AK6; Konzept R4.1,
-- R4.13, R4.14, 8.1 Regeln 2 und 7, 11.4; Entscheide 0024 und 0051).
-- Muster 16_ansatz_zustand.test.sql und 26_atlas.test.sql: Jeder Fall läuft in pg_temp.isoliert() bzw. pg_temp.fehler()
-- (Unterblock, danach zurückgerollt). Alles, was neue Spalten oder das neue Produkt braucht, steht in plpgsql-Hilfen mit
-- execute oder in den Fixtures der Fälle, damit eine fehlende Migration einzelne Fälle rot macht statt die Datei
-- abzubrechen. Alles in einer Transaktion mit rollback. Keine Personendaten. Die Datenbank läuft in UTC; alle
-- Zeitpunkte stehen ausdrücklich in Europe/Zurich.
--
-- Vorausgesetzt (Plan 370, Migration 20270102120000_ph_minus_pulver.sql oder späterer Zeitstempel):
--   produkt: Prüfung erweitert um 'ph_minus_pulver'; Zeile ('ph_minus_pulver', 'pH- Powder', 'Terra Aquatica',
--     '17-44-0') aus der Migration (A2), nicht aus dem Seed.
--   k_faktor: Prüfung k_faktor_nicht_ph_pulver (produkt_id <> 'ph_minus_pulver').
--   ansatz_position: soll_mg, ist_mg integer (nullable, >= 0); Prüfung ansatz_position_einheit: Pulver mit soll_mg und
--     ist_mg, soll_ml = 0, ist_ml null; jedes andere Produkt ohne soll_mg und ist_mg.
--   ansatz_schritt: ph_minus_mg integer (nullable, >= 0); Prüfung ansatz_schritt_eine_form (nicht ml und mg zugleich).
--   v_ph_wirkung: wirkung_ml_je_l_je_0_1 unverändert, neu wirkung_mg_je_l_je_0_1 (Pulver, ist_mg) je Form aus den
--     letzten fünf echten pH-Korrekturen.
--   v_saeurebedarf: anlage_id, ml_je_l unverändert, neu mg_je_l (ph_minus_mg / volumen_l der letzten fünf Neuansätze).
--   v_ec_wasser: gleiche Spalten; ohne eigene W-Messung die jüngste W-Messung einer anderen, nicht stornierten Anlage
--     derselben Datenart mit Herkunft 'andere_anlage' und gemessen_am der Quellmessung; sonst die Annahme.
--
-- Rechenbeispiele (vom Testentwickler nachgerechnet; 9 l, pH vorher 6.90):
--   flüssig 2.9 ml, nachher 6.60: w = 2.9 / (9 · 0.30 / 0.1) = 2.9 / 27 = 0.107407 → 0.1074
--   Pulver 290 mg, nachher 6.55: w = 290 / (9 · 0.35 / 0.1) = 290 / 31.5 = 9.206349 → 9.2063
--   Pulver 315 mg, nachher 6.55: w = 315 / 31.5 = 10; Pulver 900 mg, nachher 6.80: w = 900 / 9 = 100
--   letzte fünf Pulver: 4 · 9.206349 + 10 = 46.825397, / 5 = 9.365079 → 9.3651 (mit der sechsten 24.4709)
--   Säurebedarf: 1.8 ml / 9 l = 0.20 ml/l; 540 mg / 9 l = 60 mg/l
--   Zielbereich AT Basilikum Wachstum EC 1.0–1.6 als Zuwachs: mit Wasser von R 0.40 → 1.40–2.00 (Annahme 0.5:
--   1.50–2.10)
--
-- Fixture (als postgres): Anlagen PMR (echt) und PMA (echt, «Atlas») und PMX (demo), je mit Gefäss und Messstelle W;
-- ein Messgerät. IDs f3700000-…
begin;
create extension if not exists pgtap with schema extensions;
set local timezone to 'UTC';
select plan(25);

-- ---------------------------------------------------------------------
-- Hilfen
-- ---------------------------------------------------------------------

-- Fixture ausführen, Abfrage lesen, alles zurückrollen (wie 05_auswertung)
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

-- SQLSTATE einer Anweisungsfolge («ok», wenn sie gelingt); zurückrollen (wie 26_atlas)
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

-- Zeitpunkt am Tag des Januars 2027 in Zürich
create function pg_temp.t(tag int, hhmm text) returns timestamptz language sql immutable as $$
  select ('2027-01-' || lpad(tag::text, 2, '0') || ' ' || hhmm || ':00 Europe/Zurich')::timestamptz
$$;

-- Fremde Bestände ausblenden: echte pH-Korrekturen und W-Messungen anderer Anlagen der lokalen Datenbank
create function pg_temp.ohne_bestand() returns void language sql as $$
  update public.naehrloesungsansatz set storniert_am = now(), storno_grund = 'korrektur'
   where typ = 'ph_korrektur' and storniert_am is null;
  update public.messung set storniert_am = now(), storno_grund = 'korrektur'
   where messart = 'w' and storniert_am is null;
$$;

-- pH-Korrektur 9 l, pH 6.90 → ph_nachher, am Tag tag 18:00, mit einer Position pH-Minus: flüssig in ml (ph_minus)
-- oder Pulver in mg (ph_minus_pulver; neue Spalten erst zur Laufzeit über execute)
create function pg_temp.korrektur(id uuid, platz uuid, tag int, form text, menge numeric, ph_nachher numeric)
returns void language plpgsql as $$
begin
  insert into public.naehrloesungsansatz (id, client_id, platz_id, typ, begonnen_am, timer_ende, volumen_l,
                                          ph_vorher, ph_nachher, ist_ersteinstellung, gilt_ab, app_version)
  values (id, id, platz, 'ph_korrektur', pg_temp.t(tag, '18:00'), pg_temp.t(tag, '18:15'), 9, 6.9,
          ph_nachher, false, pg_temp.t(tag, '18:00'), 'pgtap');
  if form = 'fluessig' then
    insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, ist_ml, bezugsvolumen_l, app_version)
    values (gen_random_uuid(), id, 'ph_minus', menge, menge, 9, 'pgtap');
  else
    execute 'insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, ist_mg,
                                                 bezugsvolumen_l, app_version)
             values (gen_random_uuid(), $1, ''ph_minus_pulver'', 0, $2, $2, 9, ''pgtap'')'
      using id, menge::integer;
  end if;
end $$;

-- Neuansatz 9 l am Tag tag mit Zeile 12 «pH einstellen»: flüssig ph_minus_ml oder Pulver ph_minus_mg
create function pg_temp.neuansatz(id uuid, platz uuid, tag int, form text, menge numeric) returns void
language plpgsql as $$
begin
  insert into public.naehrloesungsansatz (id, client_id, platz_id, typ, begonnen_am, stadium_vorschlag, volumen_l,
                                          gilt_ab, app_version)
  values (id, id, platz, 'neuansatz', pg_temp.t(tag, '18:00'), 'wachstum', 9, pg_temp.t(tag, '18:00'), 'pgtap');
  if form = 'fluessig' then
    insert into public.ansatz_schritt (client_id, ansatz_id, nr, schritt, erledigt_am, ph_minus_ml, app_version)
    values (gen_random_uuid(), id, 12, 'ph_einstellen', pg_temp.t(tag, '18:30'), menge, 'pgtap');
  else
    execute 'insert into public.ansatz_schritt (client_id, ansatz_id, nr, schritt, erledigt_am, ph_minus_mg,
                                                app_version)
             values (gen_random_uuid(), $1, 12, ''ph_einstellen'', $2, $3, ''pgtap'')'
      using id, pg_temp.t(tag, '18:30'), menge::integer;
  end if;
end $$;

-- W-Messung an der Messstelle einer Anlage
create function pg_temp.w(platz uuid, ec numeric, gilt timestamptz) returns void language sql as $$
  insert into public.messung (client_id, platz_id, messgeraet_id, messart, ec, gilt_ab, app_version)
  values (gen_random_uuid(), platz, 'f3700000-0000-4000-8000-000000000201', 'w', ec, gilt, 'pgtap');
$$;

-- Zeile von v_ec_wasser als «EC Herkunft TT.MM. HH:MI» (Zürich), ohne Zeitpunkt «-»
create function pg_temp.wasser(anlage uuid) returns text language sql stable as $$
  select round(ec, 2) || ' ' || herkunft || ' '
         || coalesce(to_char(gemessen_am at time zone 'Europe/Zurich', 'DD.MM. HH24:MI'), '-')
    from public.v_ec_wasser where anlage_id = anlage
$$;

-- Atlas-Gefäss PMA-1.1 wie 26_atlas: Direktsaat je Loch, Deckel 40 mm (6, 5, 6), DWC 8 l, 17 Töpfe
create function pg_temp.atlas_gefaess() returns void language plpgsql as $$
begin
  update public.anlage set direktsaat_je_loch = true where id = 'f3700000-0000-4000-8000-000000000302';
  insert into public.deckeltyp (id, name, topfdurchmesser_mm, loecher_je_reihe, service_oeffnung, app_version)
    values ('f3700000-0000-4000-8000-000000000412', 'pgtap PM Atlas 17', 40, '{6,5,6}', false, 'pgtap');
  insert into public.gefaess (platz_id, gefaessmodell_id, deckeltyp_id, betriebsart, feste_dosis, betriebsvolumen_l,
                              intervall_messen_d, intervall_nachfuellen_d, intervall_wechseln_d, gueltig_von, app_version)
    values ('f3700000-0000-4000-8000-000000000321', 'f3700000-0000-4000-8000-000000000401',
            'f3700000-0000-4000-8000-000000000412', 'dwc', false, 8, 2, 2, 14, '2026-12-20 10:00 Europe/Zurich', 'pgtap');
  insert into public.netztopf (id, anlage_id, kennung, groesse_mm, heim_platz_id, heim_loch_nr, app_version)
    select ('f3700000-0000-4000-8000-0000000006' || lpad(n::text, 2, '0'))::uuid, 'f3700000-0000-4000-8000-000000000302',
           '1.1.' || n, 40, 'f3700000-0000-4000-8000-000000000321', n, 'pgtap'
      from generate_series(1, 17) n;
end $$;

-- Basilikum mit Direktsaat in PMA-1.1 Loch 3, gesät 2.1.2027, Phase Wachstum (wie 26_atlas)
create function pg_temp.basilikum() returns void language plpgsql as $$
declare
  gilt timestamptz := '2027-01-02 09:00 Europe/Zurich';
begin
  insert into public.satz (id, client_id, sorte_id, kulturform, direktsaat_platz_id, anzahl_schwaemme, samen_je_schwamm,
                           saatdatum, gilt_ab, app_version)
    values ('f3700000-0000-4000-8000-000000000701', gen_random_uuid(), 'f3700000-0000-4000-8000-000000000101',
            'dauerkultur_blatt', 'f3700000-0000-4000-8000-000000000321', 1, 1, '2027-01-02', gilt, 'pgtap');
  insert into public.pflanzung (id, client_id, satz_id, gilt_ab, app_version)
    values ('f3700000-0000-4000-8000-000000000711', gen_random_uuid(), 'f3700000-0000-4000-8000-000000000701', gilt,
            'pgtap');
  insert into public.ereignis (client_id, typ, pflanzung_id, netztopf_id, daten, gilt_ab, app_version)
    values (gen_random_uuid(), 'verschieben', 'f3700000-0000-4000-8000-000000000711',
            'f3700000-0000-4000-8000-000000000603',
            jsonb_build_object('von_platz_id', null, 'von_loch_nr', null,
                               'nach_platz_id', 'f3700000-0000-4000-8000-000000000321', 'nach_loch_nr', 3),
            gilt, 'pgtap');
  insert into public.ereignis (client_id, typ, satz_id, daten, gilt_ab, app_version)
    values (gen_random_uuid(), 'phase_antwort', 'f3700000-0000-4000-8000-000000000701',
            jsonb_build_object('phase', 'wachstum', 'antwort', 'ja'), gilt + interval '1 day', 'pgtap');
end $$;

-- Spalten einer Sicht oder Tabelle in Reihenfolge
create function pg_temp.spalten(relation text) returns text language sql stable as $$
  select string_agg(a.attname, ', ' order by a.attnum)
    from pg_attribute a
   where a.attrelid = relation::regclass and a.attnum > 0 and not a.attisdropped
$$;

-- ---------------------------------------------------------------------
-- Fixtures als postgres
-- ---------------------------------------------------------------------

insert into public.auswertung_fenster (name, von, bis, app_version)
  values ('testbetrieb', '2027-01-07 00:00 Europe/Zurich', '2027-04-01 00:00 Europe/Zurich', 'pgtap')
  on conflict (name) do nothing;
insert into public.produkt (produkt_id, name, app_version) values
  ('grow', 'Grow', 'pgtap'), ('micro_hard_water', 'Micro', 'pgtap'), ('bloom', 'Bloom', 'pgtap'),
  ('ph_minus', 'pH-Minus', 'pgtap')
  on conflict (produkt_id) do nothing;
insert into public.messgeraet (id, modell, app_version) values ('f3700000-0000-4000-8000-000000000201', 'Testgeraet', 'pgtap');
insert into public.anlage (id, name, kuerzel, datenart, app_version) values
  ('f3700000-0000-4000-8000-000000000301', 'Testregal pH-Minus', 'PMR', 'echt', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000302', 'Testatlas pH-Minus', 'PMA', 'echt', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000303', 'Demo pH-Minus', 'PMX', 'demo', 'pgtap');
-- …311 PMR-2.3, …312 PMR-W, …321 PMA-1.1, …322 PMA-W, …331 PMX-2.3, …332 PMX-W
insert into public.platz (id, anlage_id, kennung, rolle, app_version) values
  ('f3700000-0000-4000-8000-000000000311', 'f3700000-0000-4000-8000-000000000301', '2.3', 'gefaess', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000312', 'f3700000-0000-4000-8000-000000000301', 'W', 'messstelle', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000321', 'f3700000-0000-4000-8000-000000000302', '1.1', 'gefaess', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000322', 'f3700000-0000-4000-8000-000000000302', 'W', 'messstelle', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000331', 'f3700000-0000-4000-8000-000000000303', '2.3', 'gefaess', 'pgtap'),
  ('f3700000-0000-4000-8000-000000000332', 'f3700000-0000-4000-8000-000000000303', 'W', 'messstelle', 'pgtap');
insert into public.gefaessmodell (id, name, form, innen_l_mm, innen_b_mm, innen_h_mm, betriebsvolumen_l, app_version)
  values ('f3700000-0000-4000-8000-000000000401', 'pgtap PM Atlas 17', 'rechteckig', 300, 220, 200, 8, 'pgtap');

-- Wissen für den Zielbereich (Testdaten, keine Fachwerte): Basilikum EC als Zuwachs über dem Wasser
insert into public.quelle (quelle_id, titel, link, klasse, anbaumethode, app_version)
  values ('pgtap-pm-q', 'Testquelle pH-Minus', 'https://example.invalid/pm', 'peer_review', 'dwc', 'pgtap');
insert into public.art_schluessel (art_id) values ('pgtap_pm_basilikum');
insert into public.kulturgruppe (kulturgruppe_id, name, leitkultur_art_id, ec_obergrenze_validator, app_version)
  values ('pgtap_pm_kg', 'Testgruppe pH-Minus', 'pgtap_pm_basilikum', 2.0, 'pgtap');
insert into public.art (art_id, name_de, name_wiss, kulturgruppe_id, quelldatei, zeile_id, commit, app_version) values
  ('pgtap_pm_basilikum', 'Testbasilikum PM', 'Testus ocimoides pm', 'pgtap_pm_kg', 'art.csv', 'art.pgtap_pm_basilikum',
   'pgtap', 'pgtap');
insert into public.sorte_schluessel (id, sorte_key) values ('f3700000-0000-4000-8000-000000000101', 'pgtap-pm-basilikum');
insert into public.sorte (sorte_id, name, art_id, kulturtyp, quelldatei, zeile_id, commit, app_version) values
  ('f3700000-0000-4000-8000-000000000101', 'Testbasilikum PM', 'pgtap_pm_basilikum', 'blatt', 'sorten.csv',
   'pgtap-pm-basilikum', 'pgtap', 'pgtap');
insert into public.profilwert (ebene, art_id, phase, groesse, wert_min, wert_max, ec_einheit_quelle, ec_basis_quelle,
                               quelle_id, fundstelle, kurzzitat, evidenzklasse, vermerk, quelldatei, zeile_id, commit,
                               app_version)
  select 'art', 'pgtap_pm_basilikum', x.phase::public.phase, x.groesse::public.groesse, x.min, x.max,
         case when x.groesse = 'ec' then 'mS/cm'::public.ec_einheit end,
         case when x.groesse = 'ec' then 'zuwachs'::public.ec_basis end,
         'pgtap-pm-q', 'S. 1', 'Zitat', 'B1', 'keine', 'profilwert.csv',
         'pw.pgtap_pm_basilikum.' || x.phase || '.' || x.groesse, 'pgtap', 'pgtap'
    from (values ('keimung', 'ph', 5.8, 6.5), ('keimung', 'ec', 0.5, 0.9),
                 ('anzucht', 'ph', 5.8, 6.5), ('anzucht', 'ec', 0.9, 1.6),
                 ('wachstum', 'ph', 5.5, 6.5), ('wachstum', 'ec', 1.0, 1.6)) x(phase, groesse, min, max);

-- ---------------------------------------------------------------------
-- PM-AK3 Wirkung je Form nur aus eigenen Einträgen der Datenart echt (R4.14, 8.1 Regel 7)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000501', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  $f$,
  $q$select round(wirkung_ml_je_l_je_0_1, 4) || ' ' || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1074 -',
  'PM-AK3 Wirkung je Form: nur flüssig 2.9 ml, 6.90 → 6.60 ergibt ml 0.1074 und keinen Wert für Pulver');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000501', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000502', 'f3700000-0000-4000-8000-000000000311', 11,
                           'pulver', 290, 6.55);
  -- Demo: Pulver 100 mg, 6.90 → 6.80 (w 11.1) zählt nicht
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000503', 'f3700000-0000-4000-8000-000000000331', 12,
                           'pulver', 100, 6.8);
  $f$,
  $q$select round(wirkung_ml_je_l_je_0_1, 4) || ' ' || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1074 9.2063',
  'PM-AK3 Wirkung je Form: Pulver 290 mg, 6.90 → 6.55 ergibt mg 9.2063, ml bleibt 0.1074; Pulver der Demo-Anlage zählt nicht');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  -- sechs Pulver-Korrekturen: die älteste (Tag 3, w 100) fällt heraus, die fünfte (Tag 4, w 10) zählt
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000511', 'f3700000-0000-4000-8000-000000000311', 3,
                           'pulver', 900, 6.8);
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000512', 'f3700000-0000-4000-8000-000000000311', 4,
                           'pulver', 315, 6.55);
  select pg_temp.korrektur(('f3700000-0000-4000-8000-00000000051' || n)::uuid, 'f3700000-0000-4000-8000-000000000311',
                           n + 2, 'pulver', 290, 6.55)
    from generate_series(3, 6) n;
  -- die jüngste Korrektur ist flüssig: sie nimmt Pulver keinen der fünf Plätze
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000521', 'f3700000-0000-4000-8000-000000000311', 12,
                           'fluessig', 2.9, 6.6);
  $f$,
  $q$select round(wirkung_ml_je_l_je_0_1, 4) || ' ' || coalesce(round(wirkung_mg_je_l_je_0_1, 4)::text, '-')
       from public.v_ph_wirkung$q$),
  '0.1074 9.3651',
  'PM-AK3 Wirkung je Form: je Form die letzten fünf ((4 · 9.2063 + 10) / 5 = 9.3651), eine flüssige zählt nicht mit');

-- ---------------------------------------------------------------------
-- PM-AK3 Säurebedarf je Form (R4.13)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000531', 'f3700000-0000-4000-8000-000000000311', 8,
                           'fluessig', 1.8);
  $f$,
  $q$select round(ml_je_l, 2) || ' ' || coalesce(round(mg_je_l, 2)::text, '-')
       from public.v_saeurebedarf where anlage_id = 'f3700000-0000-4000-8000-000000000301'$q$),
  '0.20 -',
  'PM-AK3 Säurebedarf je Form: Neuansatz mit 1.8 ml auf 9 l ergibt ml_je_l 0.20 und keinen Wert in mg');

select is(pg_temp.isoliert($f$
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000531', 'f3700000-0000-4000-8000-000000000311', 8,
                           'fluessig', 1.8);
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000532', 'f3700000-0000-4000-8000-000000000311', 10,
                           'pulver', 540);
  -- Demo-Anlage mit Pulver: erscheint nicht in der Sicht (nur echt)
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000533', 'f3700000-0000-4000-8000-000000000331', 11,
                           'pulver', 900);
  $f$,
  $q$select round(s.ml_je_l, 2) || ' ' || coalesce(round(s.mg_je_l, 2)::text, '-') || ' '
            || (select count(*) from public.v_saeurebedarf where anlage_id = 'f3700000-0000-4000-8000-000000000303')
       from public.v_saeurebedarf s where s.anlage_id = 'f3700000-0000-4000-8000-000000000301'$q$),
  '0.20 60.00 0',
  'PM-AK3 Säurebedarf je Form: zweiter Neuansatz mit 540 mg ergibt mg_je_l 60.00, ml_je_l bleibt 0.20; Demo ohne Zeile');

-- ---------------------------------------------------------------------
-- PM-AK6 Einheit passt zum Produkt (Konzept 11.4; Prüfungen der Migration)
-- ---------------------------------------------------------------------

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000541', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, ist_ml, soll_mg, ist_mg,
                                      bezugsvolumen_l, app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000541', 'ph_minus_pulver', 0, 2.9, 290, 290, 9, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: Pulver mit ist_ml abgelehnt');

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000541', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, bezugsvolumen_l, app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000541', 'ph_minus_pulver', 0, 290, 9, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: Pulver ohne ist_mg abgelehnt');

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000541', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, ist_mg, bezugsvolumen_l,
                                      app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000541', 'ph_minus_pulver', 2.9, 290, 290, 9, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: Pulver mit soll_ml ungleich 0 abgelehnt (mg nie in ml)');

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000541', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, ist_ml, soll_mg, bezugsvolumen_l,
                                      app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000541', 'ph_minus', 2.9, 2.9, 290, 9, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: ph_minus mit soll_mg abgelehnt');

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000541', 'f3700000-0000-4000-8000-000000000311', 10,
                           'fluessig', 2.9, 6.6);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, ist_mg, bezugsvolumen_l,
                                      app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000541', 'ph_minus_pulver', 0, 290, -10, 9, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: negative Menge in mg abgelehnt');

select is(pg_temp.fehler($f$
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000542', 'f3700000-0000-4000-8000-000000000311', 8,
                           'fluessig', 1.8);
  insert into public.ansatz_schritt (client_id, ansatz_id, nr, schritt, erledigt_am, ph_minus_ml, ph_minus_mg,
                                     app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000542', 12, 'ph_einstellen',
          '2027-01-08 18:40 Europe/Zurich', 1.8, 540, 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: Schritt mit ph_minus_ml und ph_minus_mg zugleich abgelehnt');

select is(pg_temp.fehler($f$
  insert into public.k_faktor (client_id, produkt_id, wert, gilt_ab, quelle, app_version)
  values (gen_random_uuid(), 'ph_minus_pulver', 0.3, '2027-01-02 10:00 Europe/Zurich', 'becherversuch', 'pgtap')$f$),
  '23514',
  'PM-AK6 Einheit passt zum Produkt: k_faktor für ph_minus_pulver abgelehnt');

select is(pg_temp.fehler($f$
  select pg_temp.korrektur('f3700000-0000-4000-8000-000000000543', 'f3700000-0000-4000-8000-000000000311', 10,
                           'pulver', 290, 6.55);
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000544', 'f3700000-0000-4000-8000-000000000311', 8,
                           'pulver', 540);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, soll_mg, ist_mg, bezugsvolumen_l,
                                      app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000544', 'ph_minus_pulver', 0, 0, 540, 9, 'pgtap')$f$),
  'ok',
  'PM-AK6 Einheit passt zum Produkt: Pulver-Position mit soll_ml 0, soll_mg, ist_mg und Schritt mit ph_minus_mg angenommen');

select is(pg_temp.fehler($f$
  select pg_temp.neuansatz('f3700000-0000-4000-8000-000000000545', 'f3700000-0000-4000-8000-000000000311', 8,
                           'fluessig', 1.8);
  insert into public.ansatz_position (client_id, ansatz_id, produkt_id, soll_ml, ist_ml, bezugsvolumen_l, app_version)
  values (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000545', 'grow', 10.5, 10.5, 9, 'pgtap'),
         (gen_random_uuid(), 'f3700000-0000-4000-8000-000000000545', 'ph_minus', 0, 1.8, 9, 'pgtap');
  insert into public.k_faktor (client_id, produkt_id, wert, gilt_ab, quelle, app_version)
  values (gen_random_uuid(), 'grow', 0.3, '2027-01-02 10:00 Europe/Zurich', 'becherversuch', 'pgtap')$f$),
  'ok',
  'PM-AK6 alte App-Fassung: Insert ohne neue Spalten für grow und ph_minus, Schritt nur mit ph_minus_ml und k_faktor grow gelingen');

select is(
  (select produkt_id || ' ' || name || ' ' || coalesce(variante, '-') || ' ' || coalesce(gehalt, '-')
     from public.produkt where produkt_id = 'ph_minus_pulver'),
  'ph_minus_pulver pH- Powder Terra Aquatica 17-44-0',
  'PM-AK6 Produkt ph_minus_pulver aus der Migration vorhanden (A2, ohne scharfen Seed)');

select is(
  (select string_agg(conname || ' ' || convalidated, ', ' order by conname)
     from pg_constraint
    where conname in ('ansatz_position_einheit', 'ansatz_schritt_eine_form', 'k_faktor_nicht_ph_pulver')),
  'ansatz_position_einheit true, ansatz_schritt_eine_form true, k_faktor_nicht_ph_pulver true',
  'PM-AK6 neue Prüfungen vorhanden und am Bestand validiert (additiv)');

select is(
  (select string_agg(table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable, ', '
                     order by table_name, column_name)
     from information_schema.columns
    where table_schema = 'public'
      and ((table_name = 'ansatz_position' and column_name in ('soll_mg', 'ist_mg'))
           or (table_name = 'ansatz_schritt' and column_name = 'ph_minus_mg'))),
  'ansatz_position.ist_mg integer YES, ansatz_position.soll_mg integer YES, ansatz_schritt.ph_minus_mg integer YES',
  'PM-AK6 neue Spalten ganzzahlig und nullable (additiv, alte App-Fassungen bleiben gültig)');

select is(
  pg_temp.spalten('public.v_ph_wirkung') || ' | ' || pg_temp.spalten('public.v_saeurebedarf'),
  'wirkung_ml_je_l_je_0_1, wirkung_mg_je_l_je_0_1 | anlage_id, ml_je_l, mg_je_l',
  'PM-AK6 Sichten behalten ihre Spalten, die Spalten in mg stehen hinten (create or replace view)');

select is(
  (select string_agg(c.relname, ', ' order by c.relname)
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('v_ph_wirkung', 'v_saeurebedarf', 'v_ec_wasser')
      and exists (select 1 from unnest(c.reloptions) o where o ~* '^security_invoker=(true|on|yes|1)$')),
  'v_ec_wasser, v_ph_wirkung, v_saeurebedarf',
  'PM-AK6 v_ph_wirkung, v_saeurebedarf und v_ec_wasser bleiben security_invoker (RLS über ist_tim())');

-- ---------------------------------------------------------------------
-- GR-AK6 v_ec_wasser Rückfall auf eine andere Anlage derselben Datenart (Plan 369 A1, R4.1, A11)
-- ---------------------------------------------------------------------

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.w('f3700000-0000-4000-8000-000000000312', 0.40, '2027-01-05 10:00 Europe/Zurich');
  $f$,
  $q$select pg_temp.wasser('f3700000-0000-4000-8000-000000000302') || ' | '
            || pg_temp.wasser('f3700000-0000-4000-8000-000000000301')$q$),
  '0.40 andere_anlage 05.01. 10:00 | 0.40 messung 05.01. 10:00',
  'GR-AK6 v_ec_wasser Rückfall: PMA ohne eigene W-Messung übernimmt 0.40 von PMR mit Herkunft andere_anlage und deren Zeitpunkt');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.w('f3700000-0000-4000-8000-000000000312', 0.40, '2027-01-05 10:00 Europe/Zurich');
  select pg_temp.w('f3700000-0000-4000-8000-000000000322', 0.60, '2027-01-03 10:00 Europe/Zurich');
  $f$,
  $q$select pg_temp.wasser('f3700000-0000-4000-8000-000000000302')$q$),
  '0.60 messung 03.01. 10:00',
  'GR-AK6 v_ec_wasser Rückfall: eine eigene W-Messung geht vor, auch wenn die andere Anlage jünger gemessen hat');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.w('f3700000-0000-4000-8000-000000000312', 0.40, '2027-01-05 10:00 Europe/Zurich');
  -- Demo jünger: ändert echt nicht; die Demo-Anlage selbst misst
  select pg_temp.w('f3700000-0000-4000-8000-000000000332', 0.30, '2027-01-10 10:00 Europe/Zurich');
  -- stornierte jüngere echte Messung zählt nicht
  select pg_temp.w('f3700000-0000-4000-8000-000000000312', 0.70, '2027-01-11 10:00 Europe/Zurich');
  update public.messung set storniert_am = now(), storno_grund = 'korrektur'
   where platz_id = 'f3700000-0000-4000-8000-000000000312' and ec = 0.70;
  $f$,
  $q$select pg_temp.wasser('f3700000-0000-4000-8000-000000000302') || ' | '
            || pg_temp.wasser('f3700000-0000-4000-8000-000000000303')$q$),
  '0.40 andere_anlage 05.01. 10:00 | 0.30 messung 10.01. 10:00',
  'GR-AK6 v_ec_wasser Rückfall: eine jüngere W-Messung der Demo-Anlage und eine stornierte Messung ändern echt nicht');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  update public.anlage set ec_wasser_annahme = 0.55 where id = 'f3700000-0000-4000-8000-000000000302';
  $f$,
  $q$select pg_temp.wasser('f3700000-0000-4000-8000-000000000302') || ' | '
            || pg_temp.wasser('f3700000-0000-4000-8000-000000000301')$q$),
  '0.55 annahme - | 0.50 annahme -',
  'GR-AK6 v_ec_wasser Rückfall: ohne W-Messung überall gilt die Annahme der eigenen Anlage');

select is(
  (select string_agg(column_name || ' ' || data_type, ', ' order by ordinal_position)
     from information_schema.columns where table_schema = 'public' and table_name = 'v_ec_wasser'),
  'anlage_id uuid, ec numeric, gemessen_am timestamp with time zone, herkunft text',
  'GR-AK6 v_ec_wasser behält Spaltennamen, Typen und Reihenfolge');

select is(pg_temp.isoliert($f$
  select pg_temp.ohne_bestand();
  select pg_temp.atlas_gefaess();
  select pg_temp.basilikum();
  select pg_temp.w('f3700000-0000-4000-8000-000000000312', 0.40, '2027-01-05 10:00 Europe/Zurich');
  $f$,
  $q$select zaehlende_pflanzungen || ' ' || round(ph_min, 2) || '-' || round(ph_max, 2) || ' '
            || round(ec_min, 2) || '-' || round(ec_max, 2)
       from public.v_zielbereich where platz_id = 'f3700000-0000-4000-8000-000000000321'$q$),
  '1 5.50-6.50 1.40-2.00',
  'GR-AK6 v_zielbereich für PMA mit EC-Basis zuwachs rechnet mit dem Wasser 0.40 der anderen Anlage (1.0–1.6 + 0.40)');

select * from finish();
rollback;
