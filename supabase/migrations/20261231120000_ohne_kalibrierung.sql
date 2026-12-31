-- 20261231120000_ohne_kalibrierung.sql · Kalibrierung führt das Messgerät, nicht die App (Issue #376, Entscheid 0053,
-- Konzept v1.18 E53; Plan 376).
--
-- Zweck:
--   1. v_messung_unsicher: gleiche Spalten, Typen und Reihenfolge wie in 20261103140000_datenmodell.sql (messung_id
--      uuid, unsicher boolean), weiter security_invoker. Eine Zeile je nicht stornierter Messung, unsicher immer
--      false: Die Marke «unsicher» entstand nur aus der Kalibrierung und entfällt mit Entscheid 0053. Die Sicht bleibt,
--      weil v_sollbereichsquote sie liest und ältere App-Fassungen sie abfragen können.
--   2. v_termintreue: wörtlich die Fassung aus 20261215120000_atlas.sql; neu lässt im_fenster Zeilen der Tagesliste mit
--      typ 'kalibrieren' oder 'ph_kontrolle' aus, in beiden Zweigen (mit und ohne anlage_id). Der Zweig auf
--      public.kalibrierung im Zähler bleibt unverändert; er trifft ohne solche Zeilen im Nenner nichts mehr.
--   3. Kommentare an public.kalibrierung, v_kalibrierung_faellig und einstellung.feste_kalibriertermine: seit
--      Entscheid 0053 ungenutzt, bleiben wegen der additiven Migrationen im Testbetrieb.
--
-- Additiv nach Entscheid 0024: nur create or replace view (Spalten gleich benannt, gleich typisiert, gleiche
-- Reihenfolge) und comment on. Keine Tabelle, Spalte, Enum, Funktion, Recht oder Policy geändert; Tabelle
-- kalibrierung, Ereignistypen sonde_gereinigt und als_unsicher_markiert, Messart ph_kontrolle und die Seed-Konstante
-- bleiben stehen. create or replace view behält die Rechte aus 20261104170000_tabellenrechte.sql; RLS über ist_tim()
-- greift über security_invoker auf messung, aufgabe_tagesliste und die übrigen gelesenen Tabellen.
-- Sperre: ACCESS EXCLUSIVE nur kurz auf den zwei Sichten. Wiederholbar (create or replace, comment on).
--
-- Rückweg: beide Sichten mit create or replace view in der Fassung aus 20261103140000_datenmodell.sql
-- (v_messung_unsicher) und 20261215120000_atlas.sql (v_termintreue) neu setzen; die Kommentare ebenso.

-- ---------------------------------------------------------------------
-- 1 v_messung_unsicher: immer false
-- ---------------------------------------------------------------------

create or replace view public.v_messung_unsicher with (security_invoker = true) as
select m.id as messung_id,
       false as unsicher
  from public.messung m
 where m.storniert_am is null;
comment on view public.v_messung_unsicher is 'Entfällt fachlich seit Entscheid 0053 (Kalibrierung führt das Messgerät): eine Zeile je nicht stornierter Messung, unsicher immer false. Bleibt für v_sollbereichsquote und ältere App-Fassungen; alle Messungen zählen gleich, auch frühere mit der Marke «unsicher».';

-- ---------------------------------------------------------------------
-- 2 v_termintreue: ohne Aufgaben kalibrieren und ph_kontrolle
-- ---------------------------------------------------------------------

-- Ausgang 20261215120000_atlas.sql (jüngste Fassung). Neu: «and t.typ not in ('kalibrieren', 'ph_kontrolle')» für
-- beide Zweige der Platz- und Anlagenregel (Entscheid 0053).
create or replace view public.v_termintreue with (security_invoker = true) as
with im_fenster as (
  select distinct on (t.aufgabe_schluessel) t.tag, t.aufgabe_schluessel, t.faellig_am
    from public.aufgabe_tagesliste t
    join public.auswertung_fenster f on f.name = 'testbetrieb' and t.tag >= public.kalendertag(f.von) and t.tag < public.kalendertag(f.bis)
    left join public.v_auswertung_platz ap on ap.platz_id = t.platz_id
   where ((t.anlage_id is null and (t.platz_id is null or ap.platz_id is not null))
          or t.anlage_id = (select h.id from public.anlage h
                             where h.datenart = 'echt'
                             order by (h.kuerzel = 'R' and h.storniert_am is null) desc, (h.aktiv and h.storniert_am is null) desc, h.erfasst_am, h.kuerzel, h.id
                             limit 1))
     and t.typ not in ('kalibrieren', 'ph_kontrolle')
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
comment on view public.v_termintreue is 'Messplan Termintreue: Anteil der Aufgaben aus aufgabe_tagesliste, erledigt bis fällig + 1 Tag, ohne nacherfasste; je Schlüssel einmal, am frühesten Tag der Tagesliste im Fenster; nur die Hauptanlage (Zeilen mit anlage_id nur dieser Anlage, Zeilen ohne anlage_id ohne Platz oder mit Platz der Hauptanlage, Plan 327 A8) im Fenster testbetrieb; ohne die Aufgabentypen kalibrieren und ph_kontrolle, auch in alten Zeilen (Entscheid 0053).';

-- ---------------------------------------------------------------------
-- 3 Kommentare: ungenutzt seit Entscheid 0053
-- ---------------------------------------------------------------------

comment on table public.kalibrierung is 'Seit Entscheid 0053 ungenutzt: Tim kalibriert nach Herstellerangaben und nach der Anzeige am Messgerät, die App schreibt keine Kalibrierung mehr. Bleibt wegen additiver Migrationen im Testbetrieb mit den bisherigen Zeilen stehen (früher: Kalibrierung je Messgerät und Datenart, R10.3, R5.2).';
comment on view public.v_kalibrierung_faellig is 'Seit Entscheid 0053 ungenutzt (keine Aufgabe, keine Push, keine Fälligkeit); bleibt wegen additiver Migrationen. Früher: Fälligkeit je Datenart (8.1 Regel 7), +30 Tage, feste Termine (einstellung), sofort nach Sonde gereinigt derselben Datenart (R5.2); faellig_am null = noch nie kalibriert.';
comment on column public.einstellung.feste_kalibriertermine is 'Seit Entscheid 0053 ungenutzt (keine Kalibriertermine in der App); bleibt wegen additiver Migrationen, ebenso die Seed-Konstante. Früher: feste Kalibriertermine nach R5.2.';
