-- 20261230190000_ph_minus_pulver.sql · pH-Minus als Pulver (mg) neben flüssig (ml) und Grundwasser mit Rückfall auf
-- eine andere Anlage (Issue #370, Plan 370 Abschnitte «Migration», «Entscheide» 1, 2, 5, 7 und «Entscheide des
-- Leads»; Plan 369 A1; Konzept R4.1, R4.13, R4.14, 8.1 Regeln 2 und 7, 11.4; Entscheide 0024 und 0051).
--
-- Zweck:
--   1. Produkt ph_minus_pulver: Prüfung produkt_produkt_id_check um 'ph_minus_pulver' erweitert (Name ist der
--      Standardname der namenlosen Spaltenprüfung aus 20261103140000_datenmodell.sql, lokal in pg_constraint
--      nachgesehen; ein anderer Name liesse die Migration scheitern statt still durchlaufen). Die Produktzeile legt
--      diese Migration an (Plan 370 A2, vom Lead bestätigt), damit die Produktion keinen scharfen Seed braucht;
--      src/domain/w0/konstanten.ts trägt dieselben Werte.
--   2. k_faktor: kein k für Pulver (k_faktor_nicht_ph_pulver, wie die bestehende Prüfung für ph_minus).
--   3. ansatz_position.soll_mg und ist_mg (ganze mg, nullable): Pulver-Positionen tragen soll_ml = 0 und ist_ml null,
--      die Menge steht nur in mg; jedes andere Produkt hat keine Werte in mg (ansatz_position_einheit, PM-AK6).
--   4. ansatz_schritt.ph_minus_mg (Zeile 12 mit Pulver): nie ml und mg zugleich (ansatz_schritt_eine_form).
--   5. v_ph_wirkung: wirkung_ml_je_l_je_0_1 mit genau der Rechnung aus 20261108120100_ansatz_zustand.sql (jetzt als
--      Skalar-Unterabfrage), dahinter neu wirkung_mg_je_l_je_0_1 gleich gebaut mit ph_minus_pulver und ist_mg (R4.14,
--      je Form die letzten fünf pH-Korrekturen echter Anlagen).
--   6. v_saeurebedarf: anlage_id und ml_je_l unverändert, dahinter neu mg_je_l aus ansatz_schritt.ph_minus_mg (R4.13).
--   7. v_ec_wasser: gleiche Spalten, Typen und Reihenfolge; ohne eigene W-Messung gilt die jüngste gültige W-Messung
--      einer anderen, nicht stornierten Anlage derselben Datenart mit Herkunft 'andere_anlage' und dem Zeitpunkt der
--      Quellmessung (Plan 369 A1, Plan 370 A11), sonst wie bisher die Annahme der eigenen Anlage. v_zielbereich
--      übernimmt den Wert ohne eigene Änderung.
--
-- Additiv nach Entscheid 0024: Die drei neuen Spalten sind nullable. Die Produktprüfung wird nur erweitert (Wertemenge
-- grösser). Die neuen Prüfungen betreffen nur Pulver oder die neuen Spalten; für jede Zeile ohne Pulver und ohne neue
-- Spalten sind sie wahr, also für alle bestehenden Zeilen (add constraint validiert sie) und für alles, was eine alte
-- App-Fassung schreibt. Die Sichten mit create or replace view: bestehende Spalten gleich benannt, gleich typisiert, in
-- gleicher Reihenfolge und gleich gerechnet, neue Spalten nur hinten, weiter security_invoker. Die eine Produktzeile ist
-- neu (on conflict do nothing) und ändert keinen Bestand.
-- Rechte und RLS: keine neue Tabelle, Sicht oder Funktion, kein security definer, kein Trigger. RLS über ist_tim()
-- greift in den Sichten über security_invoker auf naehrloesungsansatz, ansatz_position, ansatz_schritt, messung, platz
-- und anlage; create or replace behält die Rechte aus 20261104170000_tabellenrechte.sql; die neuen Spalten fallen
-- unter die Tabellenrechte (Entscheid 0032, keine Spaltenrechte).
-- Sperre: ACCESS EXCLUSIVE kurz auf produkt, k_faktor, ansatz_position und ansatz_schritt (kleine Tabellen; add column
-- ohne Vorgabe schreibt die Tabelle nicht um). Wiederholbar ist die Migration nicht (add column); sie läuft einmal
-- über die Migrationsliste.
--
-- Rückweg: Die Sichten mit ihrer vorherigen Fassung neu setzen (additiv, Lead) geht nicht mit create or replace, weil
-- dabei die Spalten in mg wegfielen; v_ph_wirkung (20261108120100_ansatz_zustand.sql) und v_saeurebedarf
-- (20261103140000_datenmodell.sql) zurück heisst drop und create, v_ec_wasser (20261103140000_datenmodell.sql) geht mit
-- create or replace. Spalten, Prüfungen und die Produktzeile entfernen ist nicht additiv und bleibt Tims Handgriff, nur
-- solange keine Pulverzeile existiert. Ohne Rückbau ignoriert eine ältere App Spalten und Produkt.

-- ---------------------------------------------------------------------
-- 1. Produkt pH-Minus Pulver (Plan 370 Entscheid 1, A2)
-- ---------------------------------------------------------------------
alter table public.produkt
  drop constraint produkt_produkt_id_check,
  add constraint produkt_produkt_id_check
    check (produkt_id in ('grow', 'micro_hard_water', 'bloom', 'ph_minus', 'ph_minus_pulver'));

insert into public.produkt (produkt_id, name, variante, gehalt, konzentration, app_version)
values ('ph_minus_pulver', 'pH- Powder', 'Terra Aquatica', '17-44-0', null, 'migration-370')
on conflict (produkt_id) do nothing;

comment on table public.produkt is
  'Grow 3-1-6, Micro Hard Water 5-0-1, Bloom 0-5-4, pH-Minus flüssig (5.6); Seed-Konstante. pH-Minus Pulver (ph_minus_pulver, pH- Powder 17-44-0, Menge in mg) legt 20261230190000_ph_minus_pulver.sql an (Plan 370 A2).';

-- ---------------------------------------------------------------------
-- 2. Kein k-Faktor für Pulver
-- ---------------------------------------------------------------------
alter table public.k_faktor
  add constraint k_faktor_nicht_ph_pulver check (produkt_id <> 'ph_minus_pulver');

comment on table public.k_faktor is
  'k je Komponente in mS/cm je ml/L (R4.1); gültig ist je Produkt die jüngste Zeile; Startwert 0.3. Die Grenze 0.2 bis 0.45 für k_wirksam prüft src/domain beim Übernehmen. Kein k für pH-Minus flüssig oder Pulver.';

-- ---------------------------------------------------------------------
-- 3. Positionen in mg für Pulver (Plan 370 Entscheid 2, PM-AK6)
-- ---------------------------------------------------------------------
alter table public.ansatz_position
  add column soll_mg integer check (soll_mg >= 0),
  add column ist_mg integer check (ist_mg >= 0),
  add constraint ansatz_position_einheit check (
    case when produkt_id = 'ph_minus_pulver'
         then soll_mg is not null and ist_mg is not null and soll_ml = 0 and ist_ml is null
         else soll_mg is null and ist_mg is null
    end);

comment on column public.ansatz_position.soll_mg is
  'Soll-Menge in ganzen mg, nur für ph_minus_pulver (dann soll_ml = 0 und ist_ml null; ansatz_position_einheit).';
comment on column public.ansatz_position.ist_mg is
  'Ist-Menge in ganzen mg, nur für ph_minus_pulver; mg stehen nie in einer Spalte in ml (PM-AK6).';
comment on table public.ansatz_position is
  'Dünger und pH-Minus je Ansatz mit Soll- und Ist-Menge (UC7 «Nach dem Ansatz»). Dünger und pH-Minus flüssig in ml; pH-Minus Pulver in mg (soll_mg, ist_mg) mit soll_ml = 0 (Plan 370).';

-- ---------------------------------------------------------------------
-- 4. Zeile 12 mit Pulver
-- ---------------------------------------------------------------------
alter table public.ansatz_schritt
  add column ph_minus_mg integer check (ph_minus_mg >= 0),
  add constraint ansatz_schritt_eine_form check (ph_minus_ml is null or ph_minus_mg is null);

comment on column public.ansatz_schritt.ph_minus_mg is
  'pH-Minus Pulver in ganzen mg in Zeile 12 «pH einstellen»; nie zugleich mit ph_minus_ml (ansatz_schritt_eine_form).';
comment on table public.ansatz_schritt is
  'Abhakliste Zeilen 0 bis 17 (R4.6); Haken zuerst lokal (IndexedDB), dann idempotent hier. Zeile 12 trägt pH-Minus flüssig in ph_minus_ml oder Pulver in ph_minus_mg.';

-- ---------------------------------------------------------------------
-- 5. v_ph_wirkung je Form (R4.14, PM-AK3)
-- ---------------------------------------------------------------------

-- Spalte 1 ist die Abfrage aus 20261108120100_ansatz_zustand.sql Wort für Wort, als Skalar-Unterabfrage; Spalte 2
-- ersetzt nur das Produkt (ph_minus_pulver) und die Menge (ist_mg). Je Form die letzten fünf.
create or replace view public.v_ph_wirkung with (security_invoker = true) as
select (select avg(w)
          from (select pos.ist_ml / (a.volumen_l * (a.ph_vorher - n.ph_nachher) / 0.1) as w
                  from public.naehrloesungsansatz a
                  cross join lateral (
                    select coalesce(a.ph_nachher,
                                    (select m.ph from public.messung m
                                      where m.ansatz_id = a.id and m.messart = 'nachmessen' and m.storniert_am is null
                                        and m.ph is not null
                                      order by m.gilt_ab desc, m.erfasst_am desc limit 1)) as ph_nachher) n
                  join public.ansatz_position pos on pos.ansatz_id = a.id and pos.produkt_id = 'ph_minus' and pos.storniert_am is null
                  join public.platz p on p.id = a.platz_id join public.anlage an on an.id = p.anlage_id and an.datenart = 'echt'
                 where a.typ = 'ph_korrektur' and a.storniert_am is null and a.ph_vorher > n.ph_nachher
                 order by a.begonnen_am desc limit 5) x) as wirkung_ml_je_l_je_0_1,
       (select avg(w)
          from (select pos.ist_mg / (a.volumen_l * (a.ph_vorher - n.ph_nachher) / 0.1) as w
                  from public.naehrloesungsansatz a
                  cross join lateral (
                    select coalesce(a.ph_nachher,
                                    (select m.ph from public.messung m
                                      where m.ansatz_id = a.id and m.messart = 'nachmessen' and m.storniert_am is null
                                        and m.ph is not null
                                      order by m.gilt_ab desc, m.erfasst_am desc limit 1)) as ph_nachher) n
                  join public.ansatz_position pos on pos.ansatz_id = a.id and pos.produkt_id = 'ph_minus_pulver' and pos.storniert_am is null
                  join public.platz p on p.id = a.platz_id join public.anlage an on an.id = p.anlage_id and an.datenart = 'echt'
                 where a.typ = 'ph_korrektur' and a.storniert_am is null and a.ph_vorher > n.ph_nachher
                 order by a.begonnen_am desc limit 5) y) as wirkung_mg_je_l_je_0_1;
comment on view public.v_ph_wirkung is
  'Mittel der letzten fünf protokollierten pH-Korrekturen je Form (R4.14): wirkung_ml_je_l_je_0_1 aus pH-Minus flüssig (ist_ml), wirkung_mg_je_l_je_0_1 aus pH-Minus Pulver (ist_mg, Plan 370); pH nachher aus ph_nachher, sonst aus der jüngsten gültigen Messung nachmessen des Ansatzes (Plan 29 A23); nur echt; ohne Daten null, dann Startwert 0.1 ml bzw. 10 mg in src/domain.';

-- ---------------------------------------------------------------------
-- 6. v_saeurebedarf je Form (R4.13, PM-AK3)
-- ---------------------------------------------------------------------

-- ml_je_l ist die Unterabfrage aus 20261103140000_datenmodell.sql Wort für Wort; mg_je_l gleich gebaut mit ph_minus_mg.
create or replace view public.v_saeurebedarf with (security_invoker = true) as
select an.id as anlage_id,
       (select avg(x.s) from (
          select st.ph_minus_ml / a.volumen_l as s
            from public.naehrloesungsansatz a
            join public.ansatz_schritt st on st.ansatz_id = a.id and st.schritt = 'ph_einstellen' and st.storniert_am is null
            join public.platz p on p.id = a.platz_id
           where p.anlage_id = an.id and a.typ = 'neuansatz' and a.storniert_am is null and st.ph_minus_ml is not null
           order by a.begonnen_am desc limit 5) x) as ml_je_l,
       (select avg(y.s) from (
          select st.ph_minus_mg / a.volumen_l as s
            from public.naehrloesungsansatz a
            join public.ansatz_schritt st on st.ansatz_id = a.id and st.schritt = 'ph_einstellen' and st.storniert_am is null
            join public.platz p on p.id = a.platz_id
           where p.anlage_id = an.id and a.typ = 'neuansatz' and a.storniert_am is null and st.ph_minus_mg is not null
           order by a.begonnen_am desc limit 5) y) as mg_je_l
  from public.anlage an
 where an.datenart = 'echt' and an.storniert_am is null;
comment on view public.v_saeurebedarf is
  'Mittel pH-Minus je Liter Frischwasser aus den letzten fünf Ersteinstellungen je Form (R4.13): ml_je_l flüssig (ph_minus_ml), mg_je_l Pulver (ph_minus_mg, Plan 370); nur echt; null = noch keine Erfahrung mit dieser Form.';

-- ---------------------------------------------------------------------
-- 7. v_ec_wasser mit Rückfall auf eine andere Anlage (Plan 369 A1, Plan 370 A11, R4.1)
-- ---------------------------------------------------------------------

-- Der erste lateral join ist die eigene Messung aus 20261103140000_datenmodell.sql unverändert. Der zweite sucht die
-- jüngste gültige W-Messung einer anderen, nicht stornierten Anlage derselben Datenart (Demo ändert echt nicht).
create or replace view public.v_ec_wasser with (security_invoker = true) as
select a.id as anlage_id,
       coalesce(w.ec, aw.ec, a.ec_wasser_annahme) as ec,
       coalesce(w.gilt_ab, aw.gilt_ab) as gemessen_am,
       case when w.ec is not null then 'messung'
            when aw.ec is not null then 'andere_anlage'
            else 'annahme' end as herkunft
  from public.anlage a
  left join lateral (
       select m.ec, m.gilt_ab
         from public.messung m join public.platz p on p.id = m.platz_id
        where p.anlage_id = a.id and m.messart = 'w' and m.ec is not null and m.storniert_am is null
        order by m.gilt_ab desc limit 1) w on true
  left join lateral (
       select m.ec, m.gilt_ab
         from public.messung m
         join public.platz p on p.id = m.platz_id
         join public.anlage q on q.id = p.anlage_id
        where q.id <> a.id and q.datenart = a.datenart and q.storniert_am is null
          and m.messart = 'w' and m.ec is not null and m.storniert_am is null
        order by m.gilt_ab desc, m.id limit 1) aw on true
 where a.storniert_am is null;
comment on view public.v_ec_wasser is
  'EC des Grundwassers je Anlage (R4.1): eigene jüngste W-Messung (Herkunft messung), sonst die jüngste W-Messung einer anderen, nicht stornierten Anlage derselben Datenart (andere_anlage, gemessen_am der Quellmessung; Plan 369 A1, Plan 370 A11), sonst ec_wasser_annahme der Anlage (annahme).';
