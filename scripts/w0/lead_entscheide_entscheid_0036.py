# W0-Nachführung nach Tims Antworten zur Passungsmatrix (Issue #292, Entscheid 0036 vom 28.11.2026; Fragen aus #290).
# Tim im Chat: «1. lassen, 2. weiter mit Sollwerten bewerten. 3. geschnittene Kulturen ausnehmen, 4. ja, Führe alle
# weiteren Schritte nun eigenständig aus.»
# Aufruf im Repository-Wurzelordner (genau einmal mit --schreiben; danach nie erneut, eigen() legt sonst doppelt an):
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_entscheid_0036.py              Trockenlauf
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_entscheid_0036.py --schreiben  Übertrag
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w0lib import *  # noqa: F401,F403,E402

b = Bestand()
LOG = []
RN = 'Entscheid 0036 (#292), '
TIM = 'Tims Entscheid vom 28.11.2026 im Chat («geschnittene Kulturen ausnehmen», Entscheid 0036)'

# ---------------- Frage 3: geschnittene Kulturen sind von der Höhenregel ausgenommen ----------------
# R3.2 nimmt «Dauerkultur Blatt mit Höhenbegrenzung (art_kulturform.entspitzen)» von der Höhenregel aus. Petersilie und
# Schnittlauch werden als Dauerkultur Blatt laufend geschnitten. Das Feld stützt sich auf Tims Entscheid; Quelle, Kurzzitat
# und Klasse sind die der freigegebenen Zeile zum Ernteintervall derselben Kulturform, die den regelmässigen Schnitt belegt
# (Muster Korrektur C vom 28.11.2026, #277).
for a, basis, schnitt in (
        ('petroselinum_crispum', 'ak.petroselinum_crispum.dauerkultur_blatt.ernteintervall_d#3',
         'wöchentlicher Schnitt am Stielgrund, sobald Stiele länger als 6 bis 8 Zoll sind'),
        ('allium_schoenoprasum', 'ak.allium_schoenoprasum.dauerkultur_blatt.ernteintervall_d#2',
         'Schnitt der meisten Halme bis auf ein bis zwei Zoll, Nachwuchs in zwei bis drei Wochen')):
    zid = f'ak.{a}.dauerkultur_blatt.entspitzen'
    _, _, r = finde(b, basis)
    assert r['status'] == 'freigegeben' and frei(b, zid) is None, (basis, r['status'])
    neu = eigen(b, zid, basis,
                dict(art_id=a, kulturform='dauerkultur_blatt', feld='entspitzen', wert='ja', konflikt_id='',
                     fundstelle=f'{r["fundstelle"]}; Ableitung des Lead 28.11.2026 (#292): Die Quelle belegt den '
                     f'regelmässigen Schnitt ({schnitt}); dass die Kultur damit als «mit Höhenbegrenzung» gilt (R3.2), '
                     f'stützt sich auf {TIM}, nicht auf die Quelle'),
                RN + f'{TIM}: Dauerkultur Blatt mit Höhenbegrenzung durch den Schnitt, von der Höhenregel R3.2 '
                f'ausgenommen; Quelle, Kurzzitat und Klasse der Zeile {basis} ({schnitt}); die Wuchshöhe der Art bleibt')
    neu['konflikt_id'] = ''
    # freigeben() lässt die Basis unberührt (andere zeile_id); sie bleibt freigegeben
    assert finde(b, basis)[2]['status'] == 'freigegeben'
    LOG.append(('EIGEN', zid, neu['kandidat_id'], 'ja'))

# ---------------- Frage 1: EC Tomate im Wachstum bleibt 1.2 bis 1.4 (K-tomate-21) ----------------
for nr in ('#9', '#11'):
    _, _, r = finde(b, f'pw.solanum_lycopersicum.wachstum.ec{nr}')
    assert r['status'] == 'geprueft', r['status']
    r['status'] = 'verworfen'
    r['notiz_tim'] = notiz(RN + 'K-tomate-21, nicht gewählt: Tims Entscheid vom 28.11.2026 im Chat («1. lassen»): '
                           'freigegeben bleibt 1.2 bis 1.4 (A, gesamt; Konzept 9.3 Regel 1), kein eigener Wert aus '
                           'diesem Einzelwert der Klasse B1')
    LOG.append(('NICHT_GEWAEHLT', r['kandidat_id']))

if '--schreiben' in sys.argv:
    uebertrag(b, LOG)
for x in LOG:
    print(*x)
