# Fristbalken

Balken für eine Frist in Tagen, zuerst für das Alter der Nährlösung in der Maske «Gefäss» (Issue #343): «Lösung · Tag 12 von 14» mit der Marke «Wechsel in 2 Tagen». Nur Anzeige; Tag, Frist und Marke rechnet die Domäne (`src/domain/anlage/gefaesskopf.ts`, `fristAnzeige()`).

- **Kopf** (`hv-frist-kopf`): links der Titel (`hv-frist-titel`, Stil `small` fett, Ziffern tabellarisch), rechts die Marke. Bei Platzmangel bricht die Marke unter den Titel um.
- **Marke** (`hv-badge hv-frist-marke`): immer Symbol und Wort, nie Farbe allein. Uhr (Lucide `clock`) mit «Wechsel in 9 Tagen» neutral (`hv-badge-neutral`), ab 3 Tagen Rest im Ton `warn` (`hv-badge-warn`); ist die Frist erreicht, das Warndreieck aus `StatusBadge` mit «Wechsel fällig».
- **Balken** (`hv-frist-balken`, `aria-hidden`): Höhe 14 dp, Radius `radius-full`, Grund `gauge-track`. Bis 31 Tage je Tag ein Feld (`hv-frist-feld`) mit 2 dp Abstand; vergangene Tage in `brand` (`hv-frist-feld-voll`), vergangene Tage in der Vorwarnzeit und alle Felder nach Ablauf in `status-warn` (`hv-frist-feld-warn`), kommende Tage leer. Längere Fristen zeichnet der Baustein als zwei Abschnitte im Verhältnis vergangen zu offen.
- Ohne Länge der Frist (Kratky ohne Wechselintervall) zeigt der Baustein nur den Titel («Lösung · Tag 12»), ohne Balken und ohne Marke. Ein Gefäss ohne Lösung zeigt keinen Fristbalken (Ausnahme: Form «Schmal» mit `leer`).
- Der Titel nennt Tag und Frist als Text; der Balken trägt keine eigene Information für Screenreader.
- **Schmal** (`hv-frist-balken hv-frist-schmal`, Prop `schmal`; Feld im Regalbild der Maske «Anlage», Entscheid 0046): nur der Balken ohne Kopf, 6 dp hoch, Abstand der Felder 1 dp, `aria-hidden`; Tag und Frist nennt der zugängliche Name der Umgebung. Der Zustand steht als Form und in `data-frist`: `laeuft` wie oben (ohne Länge der Frist ein volles Feld), `faellig` (Frist erreicht) 8 dp hoch mit Rand `status-danger` und Schraffur statt Feldern, `leer` (Prop `leer`, keine Lösung) als hohle Spur mit gestricheltem Rand `line-control`.
- Props: `titel`, `tag` (vergangene Tage), `von` (Länge der Frist), `warnAb` (erster Tag der Vorwarnzeit, 1 = erster Tag), `marke` (`{ ton: 'neutral' | 'warn', symbol: 'uhr' | 'warn', text }`), `schmal`, `leer`.
- Nachbau in `src/ui/bausteine/Fristbalken.tsx`.
