# Lead-Entscheide W0 Runde 15 nach Entscheid 0018 (Issue #290): Nachrecherche zur Passungsmatrix der ersten Runde
# (docs/plaene/passungsmatrix_runde1.md, Befunde 2, 3, 5 und 7). Grundlage: Fachkritik berichte/fachkritik_runde-15.md
# (K-tomate-17 bis -24, K-chili-19/-20, K-basilikum-15 bis -17, K-petersilie-16, K-pakchoi-18/-19, K-salat-18/-19,
# K-nuesslisalat-07, K-spinat-10 bis -12, K-randen-03; P1 bis P48).
# Aufruf im Repository-Wurzelordner (genau einmal mit --schreiben; danach nie erneut, E() legt sonst doppelt an):
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde15.py              Trockenlauf mit Protokoll
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_runde15.py --schreiben  Status nachführen, Übertrag
# Nur geprüfte Kandidaten (Methoden- und Quellenprüfung) werden gewählt oder als eigener Wert (ablauf.md Annahme 5, 9, 10)
# umgerechnet. Klasse D erzeugt keine Zeile; Lücken und nicht geänderte Werte stehen im Bericht lead_entscheide_runde-15.md.
# Ersetzt eine neue Zeile eine freigegebene Fassung, wird die alte verworfen mit Verweis (Konzept 9.3 und 9.4); der Seed
# schliesst die alte Fassung (gueltig_bis).
import csv
import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w0lib import *  # noqa: F401,F403,E402

b = Bestand()
LOG = []
RN = 'Runde 15 (#290), '
PRE = 'Lead nach Entscheid 0018: '


def ok(kid):
    try:
        _, _, r = finde(b, kid)
    except KeyError:
        return False
    return r['status'] in OK + ('freigegeben',)


def teile_von(zid):
    t = zid.split('.')
    if t[0] == 'ak':
        return t[1], t[2], t[3]
    return t[1], '', t[2]


def W(zid, kid, grund):
    """Auswahl eines geprüften Kandidaten"""
    if not ok(kid):
        LOG.append(('UEBERSPRUNGEN', zid, f'{kid} nicht geprüft'))
        return
    freigeben(b, zid, kid, RN + grund)
    LOG.append(('WAHL', zid, kid, finde(b, kid)[2]['wert']))


def E(zid, basis, wert, ableitung, grund):
    """eigener Wert (Annahme 5, 10) aus einem geprüften Kandidaten derselben Art; die Ableitung steht in der Fundstelle"""
    if not ok(basis):
        LOG.append(('UEBERSPRUNGEN', zid, f'{basis} nicht geprüft'))
        return None
    a, kf, feld = teile_von(zid)
    alt = frei(b, zid)
    _, _, r = finde(b, basis)
    fundstelle = f'{r["fundstelle"]}; Ableitung des Lead 28.11.2026 (#290): {ableitung}'
    neu = eigen(b, zid, basis, dict(art_id=a, kulturform=kf, feld=feld, wert=str(wert), fundstelle=fundstelle), RN + grund)
    ersetzt(alt, neu, wert)
    LOG.append(('EIGEN', zid, neu['kandidat_id'], wert))
    return neu


def ersetzt(alt, neu, wert):
    """alte freigegebene Fassung: verworfen mit Verweis auf die neue (Muster Korrektur 28.11., #277)"""
    if alt is None or alt is neu:
        return
    alt['status'] = 'verworfen'
    alt['notiz_tim'] = notiz(RN + f'ersetzt durch {neu["kandidat_id"]} ({wert}); vorher: ' + alt['notiz_tim'].removeprefix(PRE))
    LOG.append(('ERSETZT', alt['kandidat_id'], '->', neu['kandidat_id']))


art = 'art.'
ak = 'ak.'

# Lesekopien (Konzept 9.3): Die Prüfrollen haben diese zwei Zeilen gegen die Lesekopie des Koordinators geprüft; die
# Fundstelle beginnt deshalb mit dem Hinweis (mechanisch, kein Wert geändert).
LESEKOPIE = 'Lesekopie 28.11.2026 (Artikelseite im Browser): '
for kid in ('art.spinacia_oleracea.systemeignung#3', 'art.ocimum_basilicum.umsetzen_bis_d#1'):
    _, _, r = finde(b, kid)
    if not r['fundstelle'].startswith('Lesekopie'):
        r['fundstelle'] = LESEKOPIE + r['fundstelle']

# ================= A Systemeignung (Befund 2) =================
# Konzept 8.1 Regel 8: «dwc» deckt DWC und Konstantpegel, «kratky» deckt Kratky belüftet und Kratky, «beide» alle vier.
# «beide» ist ein eigener Wert aus zwei geprüften Kandidaten mit verschiedenem System (Muster Salat und Pak Choi, Runde 2):
# die Quellen ergänzen einander, sie widersprechen sich nicht.

# K-tomate-17: frei «kratky» (uh-kratky-tomaten-2005, B1); neu «dwc» #2 (Missouri, B1: Floating Raft oder DWC mit Luftpumpe,
# ausdrücklich für Miniatur-Tomaten wie die kompakten Sorten in 1.1, P1) und #3 (UF/IFAS Volusia, B1, DWC-Eimer mit Luftstein, P2).
a = 'solanum_lycopersicum'
E(f'{art}{a}.systemeignung', f'{art}{a}.systemeignung#2', 'beide',
  'DWC belegt durch diese Quelle (Floating Raft oder DWC mit Luftpumpe, «miniature tomato varieties») und durch '
  'ufifas-volusia-dwc-eimer (#3, B1); Kratky belegt durch uh-kratky-tomaten-2005 (#1, B1, bisher freigegeben); beide '
  'Systeme belegt, also «beide» (Konzept 8.1 Regel 8)',
  'K-tomate-17, (A) eigener Wert «beide»: DWC belegt durch #2 (B1, Miniatur-Tomaten im belüfteten DWC, wie die kompakten '
  'Sorten in 1.1) und #3 (B1, DWC-Eimer mit Luftstein), Kratky durch die bisher freigegebene #1 (B1); die Quellen ergänzen '
  'einander (Muster Salat und Pak Choi); die App meldet in 1.1 nicht mehr «nicht für DWC»')

# Chili: #1 (A, belüftete Eimer mit 4 l, BMC Plant Biology 2024) und #2 (B1) beide «dwc»; Kratky ohne Quelle (Klasse D).
a = 'capsicum_annuum'
W(f'{art}{a}.systemeignung', f'{art}{a}.systemeignung#1',
  'DWC belegt mit Klasse A (belüftete Eimer mit Nährlösung, Umsetzen bei vier echten Blättern; Konzept 9.3 Regel 1 vor #2, '
  'B1, gleicher Wert); System wie 1.2; Kratky für Chili bleibt Klasse D (keine Quelle)')

# K-nuesslisalat-07: frei «dwc» (A, Floating-Flösse); neu «kratky» #2 nur Klasse C (Praxisblog, Glas ohne Luft- und
# Wasserpumpe, Ernte der ganzen Pflanze an Tag 51). Die Quelle weicht von 3.1 ab (Einsetzen an Tag 16 statt Direktsaat, rund
# 1.9 l je Pflanze, Lösungswechsel an Tag 30; Fachkritik P5). Sie belegt, dass die Art ohne Belüftung und Umwälzung bis zur
# Ernte wächst; mehr verlangt das Feld nicht. Die neue Zeile trägt die Klasse C der schwächeren Quelle.
a = 'valerianella_locusta'
E(f'{art}{a}.systemeignung', f'{art}{a}.systemeignung#2', 'beide',
  'Kratky belegt durch diese Quelle (Klasse C, Glas ohne Luft- und Wasserpumpe, Ernte der ganzen Pflanze an Tag 51); DWC '
  'belegt durch plants-valerianella-salinity-2023 (#1, A, Floating-Flösse, bisher freigegeben); beide Systeme belegt, also '
  '«beide» (Konzept 8.1 Regel 8); die Zeile trägt die Klasse C der schwächeren Quelle',
  'K-nuesslisalat-07, (A) eigener Wert «beide»: DWC belegt durch die bisher freigegebene #1 (A), Kratky durch #2 (nur '
  'Klasse C, Praxisblog; nicht zirkulierend ohne Luft, feste Netztöpfe über der Lösung wie 3.1, aber Einsetzen an Tag 16 '
  'statt Direktsaat und Lösungswechsel an Tag 30, Fachkritik P5); die Zeile trägt Klasse C; kein Beleg der Klasse A oder B '
  'für Kratky gefunden, Hinweis an Tim im Issue; die App meldet in 3.1 nicht mehr «nicht für Kratky»')

# K-spinat-10: frei «dwc» (A, Floating mit Belüftung); neu «kratky» #3 (A, Floating ohne Belüftung in stehender Lösung, einmal
# mit Wasser aufgefüllt, Direktsaat, Ernte nach 22 bzw. 30 Tagen bei rund 12 cm, ohne Ertragsverlust; Lesekopie, P4).
a = 'spinacia_oleracea'
E(f'{art}{a}.systemeignung', f'{art}{a}.systemeignung#3', 'beide',
  'Lesekopie 28.11.2026 (Leseansicht des Verlags, Methodenteil S. 22): Direktsaat in schwimmende Platten auf stehender, nicht '
  'belüfteter Lösung, einmal mit Leitungswasser aufgefüllt, Ernte als Schnittware bei rund 12 cm; Kratky belegt durch diese '
  'Quelle, DWC durch medagrsci-spinat-floating-2022 (#2, A, bisher freigegeben); beide Systeme belegt, also «beide» '
  '(Konzept 8.1 Regel 8)',
  'K-spinat-10, (A) eigener Wert «beide»: DWC belegt durch die bisher freigegebene #2 (A), nicht zirkulierend ohne '
  'Belüftung durch #3 (A): Direktsaat, stehende Lösung, einmal aufgefüllt, Babyleaf-Stadium nach 22 bzw. 30 Tagen, «Such '
  'levels of hypoxia did not affect yield»; nah an «Kratky belüftet» in 3.2 (die Anlage belüftet zusätzlich 10 Minuten je '
  'Stunde; Unterschied: schwimmende Platten statt festem Deckel, Fachkritik P4); die App meldet in 3.2 nicht mehr «nicht '
  'für Kratky»')

# Mangold (zweite Runde): #2 (A) Floating mit dauernd umgewälzter Lösung unter LED = dwc; Kratky bleibt Klasse D.
a = 'beta_vulgaris_cicla'
W(f'{art}{a}.systemeignung', f'{art}{a}.systemeignung#2',
  'DWC belegt mit Klasse A (Floating-Platten in 40-l-Behältern, Lösung dauernd umgewälzt, LED; Auftrag A, Fachkritik P6); '
  'einziger geprüfter Kandidat; Kratky für Mangold bleibt Klasse D')
# Schnittlauch (dwc, kratky), Petersilie kratky, Randen, Chili kratky: kein geprüfter Kandidat, keine Zeile (Klasse D).

# ================= B Tomate, schmale Bänder (Befund 3) =================
# K-tomate-20, pw.solanum_lycopersicum.anzucht.ph: Die freigegebene Zeile #1 (5.6 bis 5.8, B2) belegt nur den pH der Lösung,
# mit der die Steinwollblöcke beim Umsetzen einmal getränkt werden («initially saturating the blocks»); derselbe Satz wurde
# für die EC als «kein Sollbereich der Anzucht» verworfen (Fachkritik P22). Das ist ein belegter Erfassungsfehler. Vier neue
# Einzelwerte liegen über der Klasse B2: #5 (A) sowie #3, #4, #6 (B1). Konzept 9.3 Regel 1: Klasse A zuerst; #5 ist zugleich
# nach Regel 2 am nächsten an der Anlage (Schwämme 2 cm, Pflanzenfabrik mit LED, 15 Tage Anzucht bis zum Umsetzen, P25).
# Regel E1: Einzelwert 5.5, Band ±0.2 = 5.3 bis 5.7 (im Validator, Breite 0.4).
zid = 'pw.solanum_lycopersicum.anzucht.ph'
basis = f'{zid}#5'
if ok(basis):
    alt = frei(b, zid)
    _, _, r5 = finde(b, basis)
    neu = eigen(b, zid, basis,
                dict(band(r5['wert_typ']),
                     fundstelle=r5['fundstelle'] + '; Ableitung des Lead 28.11.2026 (#290): Einzelwert pH 5.5 der Quelle, '
                     'Regel E1 (Band ±0.2) = 5.3 bis 5.7'),
                RN + 'K-tomate-20, Regel E1 (A): Einzelwert pH 5.5 der Anzuchtlösung (Klasse A, Schwämme 2 × 2 × 2 cm in der '
                'Pflanzenfabrik mit LED, 15 Tage bis zum Umsetzen), Band ±0.2 = 5.3 bis 5.7; Konzept 9.3 Regel 1 (A vor B1 #3 '
                '5.7, #4 5.8, #6 6.0) und Regel 2 (Indoor mit LED, Würfel wie die Anlage); ersetzt 5.6 bis 5.8 (B2), das nur '
                'das einmalige Tränken der Steinwollblöcke beim Umsetzen belegt (derselbe Satz ist für die EC verworfen, '
                'Fachkritik P22); Breite 0.4 statt 0.2')
    ersetzt(alt, neu, '5.3 bis 5.7')
    LOG.append(('EIGEN', zid, neu['kandidat_id'], '5.3/5.7'))
    # Mindestzeile der Kulturgruppe (V13) ist eine Kopie der Leitkultur Tomate: mit ersetzen
    gz = 'pw.fruchtgemuese.anzucht.ph'
    galt = frei(b, gz)
    gneu = eigen(b, gz, neu['kandidat_id'], dict(ebene='kulturgruppe', bezug='fruchtgemuese'),
                 RN + f'Mindestzeile V13 als Kopie von {neu["kandidat_id"]} (Leitkultur Tomate), ersetzt die Kopie der '
                 'alten Fassung 5.6 bis 5.8')
    ersetzt(galt, gneu, '5.3 bis 5.7')
    LOG.append(('EIGEN', gz, gneu['kandidat_id'], '5.3/5.7'))
else:
    LOG.append(('UEBERSPRUNGEN', zid, f'{basis} nicht geprüft'))

# K-tomate-21, pw.solanum_lycopersicum.wachstum.ec: bleibt 1.2 bis 1.4 (A, gesamt). Kein geprüfter Kandidat nennt eine
# breitere Spanne; breiter würde es nur über E1 aus einem B1-Einzelwert (#11 1.2 -> 1.0 bis 1.4, Basis unbekannt; #9 1.8 ->
# 1.6 bis 2.0, nur erste Woche nach dem Umsetzen), also gegen Regel 1. Keine neue Zeile; Frage an Tim im Issue.
LOG.append(('BLEIBT', 'pw.solanum_lycopersicum.wachstum.ec', '1.2 bis 1.4 (A); keine belegte breitere Spanne, Frage an Tim'))

# ================= C Umsetztag und Anzuchtdauer (Befund 5) =================
# Fachkritik Abschnitt 3: Bei keiner der fünf Arten ist ein freigegebener Wert nach D5 oder D8 falsch gezählt; die
# Abweichung entsteht, weil Umsetzfenster (frühes Umsetzen aus dem kleinen Würfel) und Anzuchtdauer (grosse Jungpflanze)
# aus verschiedenen Quellen stammen. Konzept 5.8 (Q3) setzt in der Phase Anzucht um. D8 Satz 1: Nennt die gewählte Quelle
# (am nächsten an der Anlage) selbst einen Bereich, gelten seine Grenzen: Tomate 10/16, Chili 10/20 (ForkFarms, einzige
# Indoor-Quelle mit LED), Pak Choi 14/16 (SFA), Schnittlauch 28/42 bleiben. Die neuen Kandidaten (K-tomate-18/-19,
# K-chili-19/-20, K-pakchoi-18) beschreiben Gewächshaus-Jungpflanzen mit 4 bis 8 echten Blättern (P8, P10, P19), über dem
# Wechselmerkmal und der nutzbaren Höhe der Station (15 cm); sie bleiben geprüfte Alternativen.
for z in ('art.solanum_lycopersicum.umsetzen_ab_d', 'art.solanum_lycopersicum.umsetzen_bis_d',
          'art.capsicum_annuum.umsetzen_ab_d', 'art.capsicum_annuum.umsetzen_bis_d',
          'art.brassica_rapa_chinensis.umsetzen_ab_d', 'art.ocimum_basilicum.umsetzen_ab_d'):
    LOG.append(('BLEIBT', z, frei(b, z)['wert'] + ' (D8, kein Zählfehler; Frage an Tim zur Passung am Umsetztag)'))

# K-basilikum-16: «Umsetzen bis» war Klasse D. D8 Satz 2: grösster Wert der Klasse A oder B1, der mindestens Keimung typ 9
# plus Anzucht typ 18 = 27 erreicht: #1 41 (A, Steinwollplugs in der Klimakammer mit LED, zwei Blattpaare, dann Floating
# Raft belüftet; Lesekopie) vor #2 28 (A, Thai-Basilikum).
a = 'ocimum_basilicum'
W(f'{art}{a}.umsetzen_bis_d', f'{art}{a}.umsetzen_bis_d#1',
  'K-basilikum-16, Regel D8 Satz 2 (A): 41 Tage ab Saat («41 days after sowing, the seedlings with two pairs of true leaves '
  'were transplanted», Klasse A, Steinwollplugs unter LED, dann Floating Raft belüftet; Lesekopie 28.11.2026), grösster '
  'Wert der Klasse A oder B1 über Keimung typ 9 plus Anzucht typ 18 = 27 (vor #2 28, Thai-Basilikum); Fenster 14 bis 41 mit '
  'dem freigegebenen umsetzen_ab_d; liegt fast drei Wochen über dem Richtwert in Konzept 5.8 (14 bis 21), als spätester '
  'Tag zulässig (Fachkritik P16)')

# ================= D Stammwerte (Befund 7) =================
# Wuchshöhe (A, Plan 290 A3 und A4): Rohwert der Quelle in mm umgerechnet (1 Zoll = 25.4 mm, 1 Fuss = 304.8 mm, gerundet auf
# ganze mm), bei Bereichen die obere Grenze («max.»). Bei mehreren Quellen gleicher Klasse die hydroponische (Konzept 9.3
# Regel 2). Tomate und Chili erhalten keinen Artwert: die geprüften Kandidaten (2 m Stabtomate, 3.5 m Tragdraht, 4 m je
# Trieb; P30, P31) beschreiben Hochdrahtkultur, nicht die kompakten Sorten der Anlage; die Wuchshöhe ist dort ein
# Sortenmerkmal (Konzept 9.1) und steht je Sorte in sorten.csv, soweit der Katalog sie nennt.
HOEHE = [
    ('lactuca_sativa', '#1', 305, '1 ft. 0 in. (obere Grenze) = 12 Zoll × 25.4 = 305 mm',
     'K-salat-19, einziger geprüfter Kandidat (B1, Beratungsquelle ohne Hydroponik, Plan 290 A4); Schnitt und Babyleaf sind '
     'von der Höhenregel befreit, der Wert wirkt für Kopfsalat und die Beschattung (P39)'),
    ('valerianella_locusta', '#1', 76, '3 Zoll (obere Grenze 2 bis 3) × 25.4 = 76 mm',
     'einziger geprüfter Kandidat (C): Höhe der Rosetten bei der Ernte, also die grösste Höhe in der Kulturform Kopf mit '
     'einmaliger Ernte (keine Höhe der blühenden Pflanze, P38); mit der Reserve von 10 cm (R3.3, A) meldet die Passung in '
     '3.1 «zu hoch für Ebene 3 (15 cm)»: Frage an Tim im Issue'),
    ('spinacia_oleracea', '#1', 305, '1 ft. 0 in. (obere Grenze) = 12 Zoll × 25.4 = 305 mm',
     'K-spinat-12, einziger geprüfter Kandidat (B1, ohne Hydroponik, A4); Babyleaf und Schnitt sind befreit (P39)'),
    ('beta_vulgaris_cicla', '#1', 610, '24 Zoll (obere Grenze) × 25.4 = 610 mm',
     'hydroponische Sortenempfehlung (B1, «upright plants can reach 24" tall»), bestätigt durch #2 (2 ft. 0 in., B1); '
     'Schnitt ist befreit (P39)'),
    ('beta_vulgaris_conditiva', '#1', 457, '1 ft. 6 in. (obere Grenze) = 18 Zoll × 25.4 = 457 mm',
     'K-randen-03, einziger geprüfter Kandidat (B1, ohne Hydroponik, A4); Schnitt ist befreit (P39)'),
    ('brassica_rapa_chinensis', '#1', 457, '18 Zoll (obere Grenze 12 bis 18, Vollgrösse) × 25.4 = 457 mm',
     'einziger geprüfter Kandidat (B2, hydroponisch): Vollgrösse der Art; Misome ist eine Minisorte ohne Katalogwert, '
     'dieselbe Quelle nennt für Babysorten 4 bis 6 Zoll; mit der Reserve von 10 cm meldet die Passung in 2.1 «zu hoch für '
     'Ebene 2 (20 cm)» (P37): Frage an Tim im Issue'),
    ('ocimum_basilicum', '#1', 700, '70 cm (obere Grenze 30 bis 70) = 700 mm',
     'K-basilikum-17, Konzept 9.3 Regel 2: gleiche Klasse B1, hydroponische Quelle (Aquaponik mit NFT und DWC) vor #2 '
     '(130 cm) und #3 (3 ft), beide ohne Hydroponik; Dauerkultur Blatt mit Entspitzen ist von der Höhenregel befreit (P34)'),
    ('petroselinum_crispum', '#1', 600, '60 cm (obere Grenze 30 bis 60) = 600 mm',
     'K-petersilie-16, Konzept 9.3 Regel 2: gleiche Klasse B1, hydroponische Quelle (Aquaponik) vor #2 (100 cm) und #3 '
     '(3 ft), beide ohne Hydroponik; Petersilie trägt kein Entspitzen, die Passung meldet in 2.2 «zu hoch für Ebene 2 '
     '(20 cm)» (P35): Frage an Tim im Issue'),
    ('allium_schoenoprasum', '#1', 460, '46 cm (Einzelwert) = 460 mm',
     'B1 vor #2 (C, 18 Zoll = 457 mm, gleiche Höhe; Konzept 9.3 Regel 1); Schnittlauch trägt kein Entspitzen, die Passung '
     'meldet in 2.2 «zu hoch für Ebene 2 (20 cm)» (P36): Frage an Tim im Issue'),
]
for a, nr, mm, rechnung, grund in HOEHE:
    E(f'{art}{a}.wuchshoehe_max_mm', f'{art}{a}.wuchshoehe_max_mm{nr}', mm, rechnung,
      f'(A) Umrechnung in mm (Plan 290 A3): {rechnung}; {grund}')
for a in ('solanum_lycopersicum', 'capsicum_annuum'):
    LOG.append(('KLASSE_D', f'{art}{a}.wuchshoehe_max_mm', 'Hochdraht-Trieblänge, kein Artwert; Sortenwerte aus dem Katalog'))

# Wuchsform
W(f'{art}spinacia_oleracea.wuchsform', f'{art}spinacia_oleracea.wuchsform#1',
  'K-spinat-11: «rosette» (BBCH-Monografie, B1, Spinat ausdrücklich bei den Arten mit Rosettenwuchs; gleiche Fundstelle wie '
  'die freigegebene Wuchsform des Salats) vor #2 «aufrecht» (B1, Pflanzendatenbank ohne Hydroponik): gleiche Klasse, die '
  'Babyleaf- und Schnittkultur der Anlage erntet die Rosette; die Passung nutzt die Wuchsform nur für «hängend» (P40)')
W(f'{art}valerianella_locusta.wuchsform', f'{art}valerianella_locusta.wuchsform#2',
  '«rosette» (C, geerntet werden ganze Rosetten), einziger geprüfter Kandidat; gleich der Sortenangabe im Katalog')
W(f'{art}beta_vulgaris_cicla.wuchsform', f'{art}beta_vulgaris_cicla.wuchsform#1',
  '«aufrecht» (B1, hydroponische Sortenempfehlung, «upright»), einziger geprüfter Kandidat')
W(f'{art}beta_vulgaris_conditiva.wuchsform', f'{art}beta_vulgaris_conditiva.wuchsform#1',
  '«aufrecht» (B1, «Habit/Form: Erect», ohne Hydroponik, A4), einziger geprüfter Kandidat')
W(f'{art}petroselinum_crispum.wuchsform', f'{art}petroselinum_crispum.wuchsform#1',
  '«aufrecht» (B1), bestätigt durch #3 (B1, «Erect»); gleicher Wert, kleinste Nummer (ablauf.md Annahme 8)')
# Basilikum, Schnittlauch, Tomate, Chili: keine geprüfte Wuchsform der Art (Klasse D).

# Pythium
W(f'{art}beta_vulgaris_cicla.pythium', f'{art}beta_vulgaris_cicla.pythium#1',
  '«gering» (B1, hydroponische Sortenempfehlung: «does not generally have the susceptibility to Pythium that spinach does»; '
  'Einordnung im Vergleich mit Spinat, der «hoch» trägt, P41), einziger geprüfter Kandidat')

# Wasserbedarf je Pflanze über die Kultur (Kratky-Kriterium P11)
E(f'{art}lactuca_sativa.wasserbedarf_je_pflanze_l', f'{art}lactuca_sativa.wasserbedarf_je_pflanze_l#1', 5.7,
  '1.5 Gallonen (obere Grenze 1 bis 1.5, US-Gallone 3.785 l) = 5.7 l',
  '(A) Umrechnung in Liter (Plan 290 A3): 1.5 Gallonen × 3.785 = 5.7 l; einziger geprüfter Kandidat (B1, nicht '
  'zirkulierendes Verfahren, Salatkopf von der Anzucht bis zur Ernte; Konzept R3.2 nennt als Startwert 4 l für den '
  'Salatkopf); als Artwert meldet die Passung für Babyleaf in 3.3 (0.875 l je Topf) «zu wenig Liter je Pflanze» (Möglich, '
  'P43): Frage an Tim im Issue')
W(f'{art}solanum_lycopersicum.wasserbedarf_je_pflanze_l', f'{art}solanum_lycopersicum.wasserbedarf_je_pflanze_l#2',
  'K-tomate-23: 168 l je Pflanze (Klasse A, NFT, Standardlösung des zweiten Versuchs, wörtlich in Table 6) vor #1 (137 l, '
  'vom Rechercheur gebildetes Mittel dreier Behandlungen; Konzept 9.1: nie mitteln); in DWC nur Hinweis (P45)')
# Pak Choi #1 («weniger als 2 Gallonen»): Eignungsgrenze des Verfahrens für alle genannten Kulturen, kein Bedarf der Art
# (P42): keine Zeile. Nüsslisalat liter_je_pflanze #1 (0.5 Gallonen): Glasgrösse eines Einzelanbaus, keine Empfehlung
# (P44; der gleichartige Tomaten-Kandidat wurde verworfen): keine Zeile.
for z, g in ((f'{art}brassica_rapa_chinensis.wasserbedarf_je_pflanze_l', 'Eignungsgrenze des Verfahrens, kein Bedarf der Art (P42)'),
             (f'{art}valerianella_locusta.liter_je_pflanze', 'Glasgrösse eines Einzelanbaus, keine Empfehlung (P44)')):
    kid = f'{z}#1'
    if ok(kid):
        _, _, r = finde(b, kid)
        r['status'] = 'verworfen'
        r['notiz_tim'] = notiz(RN + f'nicht gewählt: {g}; das Feld bleibt Klasse D')
        LOG.append(('NICHT_GEWAEHLT', kid, g))

# Kulturdauer typisch (Tage ab Saat)
W(f'{ak}lactuca_sativa.babyleaf.kulturdauer_typisch_d', f'{ak}lactuca_sativa.babyleaf.kulturdauer_typisch_d#2',
  'K-salat-18, Konzept 9.3 Regel 1: 25 Tage ab Saat (Klasse A, Floating, einmalige Babyleaf-Ernte) vor #3 (21 Tage, B2); '
  'zwischen ernte_ab_d 21 und kulturdauer_max_d 30 (P46)')
E(f'{ak}lactuca_sativa.schnitt.kulturdauer_typisch_d', f'{ak}lactuca_sativa.schnitt.kulturdauer_typisch_d#1', 42,
  '6 Wochen ab Saat bis zum zweiten Schnitt, Regel D4 = 42 Tage',
  'Regel D4 (A): 6 Wochen = 42 Tage ab Saat bis zum zweiten Schnitt (Klasse A, einziger geprüfter Kandidat; die Quelle '
  'empfiehlt, nach zwei Schnitten neu zu säen); unter kulturdauer_max_d 56 (Tims Entscheid C vom 28.11.2026: Standzeit 42 '
  'Tage ab Umsetzen), das typische Ende liegt 14 Tage früher (P47)')

# ================= E Sortenwerte aus dem Katalog (ablauf.md Annahme 11) =================
# Konzept 9.1: Wuchshöhe und Wuchsform der Sorte aus dem Katalog des Saatguthändlers, Klasse C, Vermerk «Katalog».
# K-tomate-24 Ampelo Gelb F1: derselbe Satz nennt «überhängend» und «buschig» für eine «Ampel-, Balkon- und Topftomate»;
# gewählt «haengend» (Ampeltomate; Konzept 5.5 führt Ampelo als hängende Sorte an der gangseitigen Längskante, R3.3).
SORTE = {  # kandidat_id -> (Wert in sorten.csv, Grund)
    'sorte-tomate-tumbling-tom.wuchsform#1': ('haengend', 'Ampeltomate, einziger geprüfter Kandidat'),
    'sorte-tomate-ampelo-gelb-f1.wuchsform#1': (
        'haengend', 'K-tomate-24: «überhängender» Wuchs einer Ampeltomate vor #2 «buschig» (derselbe Satz); Konzept 5.5 und '
        'R3.3 führen Ampelo als hängende Sorte an der gangseitigen Längskante'),
    'sorte-tomate-vilma-f1.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat'),
    'sorte-tomate-vilma-f1.wuchshoehe_max_mm#2': ('300', '(A) Umrechnung: ca. 30 cm = 300 mm (Plan 290 A3); stimmig mit Konzept 5.5'),
    'sorte-tomate-balconi-red.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat (kompakter Wuchs, Buschtomate)'),
    'sorte-tomate-balconi-yellow.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat (kompakter Wuchs, Buschtomate)'),
    'sorte-chili-basket-of-fire-f1.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat'),
    'sorte-chili-basket-of-fire-f1.wuchshoehe_max_mm#1': ('300', '(A) Umrechnung: ca. 30 cm = 300 mm (Plan 290 A3)'),
    'sorte-chili-prairie-fire.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat'),
    'sorte-nuesslisalat-dunkelgruener-vollherziger-2.wuchsform#1': ('rosette', 'einziger geprüfter Kandidat'),
    'sorte-pak-choi-misome.wuchsform#1': ('rosette', 'einziger geprüfter Kandidat («Blätterkranz», P48); gleich der Art'),
    'sorte-schnittlauch-twiggy.wuchsform#1': ('aufrecht', 'einziger geprüfter Kandidat (Katalog des Lieferanten)'),
    'sorte-basilikum-pourpre.wuchsform#1': ('buschig', 'einziger geprüfter Kandidat'),
}
NICHT = {'sorte-tomate-ampelo-gelb-f1.wuchsform#2': 'nicht gewählt, freigegeben ist sorte-tomate-ampelo-gelb-f1.wuchsform#1 (K-tomate-24)'}
SORTEN_DATEI = 'data/stammdaten/sorten.csv'
katalog = {}  # g -> (rows, kopf)
sorten_neu = {}  # sorte_zeile_id -> {feld: wert, katalog_quelle}
for g in GRUPPEN:
    p = f'{K}/teile/{g}/sorte_katalog.csv'
    rows, kopf = lesen(p)
    if not kopf:
        continue
    katalog[g] = (rows, kopf)
    for r in rows:
        kid = r['kandidat_id']
        if kid in SORTE and r['status'] == 'geprueft':
            wert, grund = SORTE[kid]
            r['status'] = 'freigegeben'
            r['notiz_tim'] = notiz(RN + f'Katalogwert der Sorte (Konzept 9.1, Klasse C, Vermerk Katalog): {grund}')
            s = sorten_neu.setdefault(r['sorte_zeile_id'], {})
            s[r['feld']] = wert
            assert s.setdefault('katalog_quelle', r['quelle_id']) == r['quelle_id'], kid
            LOG.append(('SORTE', kid, wert))
        elif kid in NICHT and r['status'] == 'geprueft':
            r['status'] = 'verworfen'
            r['notiz_tim'] = notiz(RN + NICHT[kid])
        elif kid in SORTE:
            LOG.append(('UEBERSPRUNGEN', kid, r['status']))
# Katalogquellen freigeben (uebertrag() kennt nur Quellen aus art, profilwert und saatempfehlung)
katalog_quellen = {s['katalog_quelle'] for s in sorten_neu.values()}
for g in GRUPPEN:
    for r in b.d[(g, 'quelle')]:
        if r['quelle_id'] in katalog_quellen and r['status'] in OK:
            r['status'] = 'freigegeben'
            r['freigegeben_am'] = HEUTE
            r['notiz_tim'] = notiz(RN + 'Katalogquelle freigegebener Sortenwerte (sorten.csv, katalog_quelle)')
            katalog_quellen.discard(r['quelle_id'])
for q in sorted(katalog_quellen):
    LOG.append(('QUELLE_FEHLT', q))

if '--schreiben' in sys.argv:
    uebertrag(b, LOG)
    for g, (rows, kopf) in katalog.items():
        schreiben(f'{K}/teile/{g}/sorte_katalog.csv', rows, kopf)
    srows, skopf = lesen(SORTEN_DATEI)
    for r in srows:
        for feld, wert in sorten_neu.get(r['zeile_id'], {}).items():
            r[feld] = wert
    fehlt = set(sorten_neu) - {r['zeile_id'] for r in srows}
    assert not fehlt, fehlt
    schreiben(SORTEN_DATEI, srows, skopf)
for x in LOG:
    print(*x)
