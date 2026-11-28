# W0-Nachbesserung nach dem Urteil des Prüfers (Issue #292, Runde 1, Befund 1): drei Konflikte zu Lichtstunden trugen noch
# Kandidaten im Status «geprueft» ohne Entscheid (K-basilikum-09, K-petersilie-04, K-petersilie-09). Der Lead entscheidet sie
# nach Entscheid 0018: keiner wird gewählt, es entsteht keine freigegebene Zeile. `freigegeben/` bleibt unverändert.
# Aufruf im Repository-Wurzelordner (genau einmal mit --schreiben):
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_entscheid_0036_nachbesserung.py              Trockenlauf
#   W0_HEUTE=2026-11-28 python -X utf8 scripts/w0/lead_entscheide_entscheid_0036_nachbesserung.py --schreiben  Übertrag
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from w0lib import *  # noqa: F401,F403,E402

b = Bestand()
LOG = []
RN = 'Entscheid 0036 (#292), Nachbesserung, '
OHNE = ('keine freigegebene Zeile, Lichtstunden sind in dieser Phase keine Pflichtgrösse (R1.4); die Passung führt '
        '«Licht und Schossen» für diese Phase weiter als nicht geprüft')

ENTSCHEIDE = (
    ('pw.ocimum_basilicum.anzucht.licht_h#1',
     'K-basilikum-09, nicht gewählt: Einzelwert 16 h als Versuchsbedingung der Wachstumskammer (Klasse A), keine '
     'Empfehlung und kein Bereich; wie die Einzelwerte aus Versuchseinstellungen der früheren Runden (K-spinat-07, '
     'K-salat-06) kein eigener Wert daraus; einziger geprüfter Kandidat, ' + OHNE),
    ('pw.petroselinum_crispum.wachstum.licht_h#1',
     'K-petersilie-04, nicht gewählt: Einzelwert 16 h als Versuchseinstellung (Tagverlängerung im Gewächshaus, Klasse B1), '
     'keine Empfehlung und kein Bereich (wie K-spinat-07); der zweite Kandidat #3 ist ebenfalls nicht gewählt, ' + OHNE),
    ('pw.petroselinum_crispum.wachstum.licht_h#3',
     'K-petersilie-04, nicht gewählt: Zielwert 18 h mit Minimum 14 ohne Höchstwert (Klasse B2), Sammelangabe für alle '
     'Kräuter des Leitfadens (Fachkritik P36); dieselbe Angabe ist für Schnittlauch nicht gewählt (K-schnittlauch-02); '
     'der zweite Kandidat #1 ist ebenfalls nicht gewählt, ' + OHNE),
    ('pw.petroselinum_crispum.keimung.licht_h#1',
     'K-petersilie-09, nicht gewählt: Einzelwert 10 h als Beleuchtung der Keimung im Laborversuch (Klasse B1), keine '
     'Empfehlung und kein Bereich; die Keimart «licht» bleibt freigegeben (K-petersilie-07); einziger geprüfter '
     'Kandidat, ' + OHNE),
)

for kid, grund in ENTSCHEIDE:
    _, _, r = finde(b, kid)
    assert r['status'] == 'geprueft', (kid, r['status'])
    assert frei(b, r['zeile_id']) is None, kid
    r['status'] = 'verworfen'
    r['notiz_tim'] = notiz(RN + grund)
    LOG.append(('NICHT_GEWAEHLT', r['kandidat_id']))

if '--schreiben' in sys.argv:
    uebertrag(b, LOG)
for x in LOG:
    print(*x)
