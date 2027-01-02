# Reiterband

Gleichartige Ansichten nebeneinander: waagrecht wischen oder den Reiter antippen (Plan 416, Entscheid 0066). Steht in «Anlagen» ab zwei Anlagen. Mit einer Ansicht zeigt die Maske den Inhalt ohne Band.

- **Nur für Ansichten.** Kein Wechsel speichert etwas oder verwirft eine Eingabe. Nicht für Filter (`Segmente`), nicht für Schritte eines Ablaufs, nicht für die Hauptseiten (`Tabbar`). Je Maske hat Wischen eine Bedeutung.
- **Reiter** (`hv-reiter`, `role="tablist"` mit Namen; je Ansicht `role="tab"` mit `aria-selected`): gleich breite Textreiter ohne Rahmen, 56 dp hoch, haften beim Scrollen oben. Erste Zeile der Name (Stil `label`), gewählt `ink` und fett, sonst `ink-muted`; zweite Zeile der Stand (Stil `caption`), bei Überfälligem `status-danger`, das Wort trägt den Zustand. Ab drei Reitern steht das Kürzel statt des Namens; der zugängliche Name nennt beides.
- **Strich** (`hv-reiter-strich`, 3 px `brand`): liegt unter dem gewählten Reiter und folgt dem Finger.
- **Band** (`hv-reiterband-band`): natives Scrollen mit `scroll-snap` wie im `Tuetenfoto`, `overscroll-behavior-x: contain`. Die Karten halten den Seitenrand frei.
- **Höhe:** folgt der gezeigten Ansicht, zwischen zwei Ansichten anteilig. Haften die Reiter oben, beginnt die neue Ansicht direkt darunter.
- **Verborgene Ansichten** sind `inert`: nicht antippbar, nicht fokussierbar, nicht vorgelesen.
- **Tastatur:** Pfeil links und rechts, Pos1 und Ende auf den Reitern. Mit `prefers-reduced-motion` ohne Bewegung.
- **Adresse:** Die Maske hält die gezeigte Ansicht in der Adresse, ohne Eintrag im Verlauf (`ersetzen()` im Router).
- Props: `label`, `seiten` (`schluessel`, `name`, `stand`, `warnt`, `titel`, `inhalt`), `gezeigt`, `onWechsel(schluessel)` nach dem Einrasten.
