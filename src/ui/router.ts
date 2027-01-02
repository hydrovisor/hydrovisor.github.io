// Hash-Router: Erstaufruf und jeder hashchange werten dieselbe Funktion aus (docs/spec/04_architektur.md Abschnitt 3)
import { useSyncExternalStore } from 'react';
import type { Sitzungszustand } from '../anmeldung/sitzung.ts';

export type Route =
  | { name: 'heute' }
  | { name: 'info' }
  | { name: 'anmelden' }
  | { name: 'muster' }
  | { name: 'schreibprobe' }
  | { name: 'push' }
  | { name: 'messen'; code: string; zeile?: 3 | 14 | 17; nachmessen?: string }
  | { name: 'ansatz'; code: string }
  | { name: 'gefaess'; code: string }
  | { name: 'gefaess-aendern'; code: string; teil?: 'deckel' }
  | { name: 'gefaess-neu'; kuerzel?: string; rolle?: 'gefaess' | 'anzuchtort' | 'messstelle' }
  | { name: 'pruefen'; code: string; scan?: true }
  | { name: 'etikett'; code: string }
  | { name: 'etiketten'; kuerzel?: string; codes?: string[] }
  | {
      name: 'druck-etiketten';
      kuerzel: string;
      codes: string[];
      start: number;
      versatzX: number;
      versatzY: number;
      test: boolean;
    }
  // Plan 23 (A3): Box ohne von = Scan; von=gefaess aus der Maske Gefäss. Plan 388 (Entscheid 0058): sorte = vorgewählte
  // Sorte (Start in Schritt 2), wuerfel = in der Box gewählte Würfelnummern (nur mit box). Plan 390: loecher = im
  // Gefäss gewählte Löcher (nur mit ziel)
  | {
      name: 'saeen';
      box?: string;
      ziel?: string;
      sorte?: string;
      von?: 'gefaess';
      wuerfel?: number[];
      loecher?: number[];
    }
  // Plan 24: Keimung prüfen je Satz (04 Abschnitt 3)
  | { name: 'keimung'; satz: string }
  // Plan 227: Keimung prüfen je Anzuchtbox, Code der Box wie #/gefaess/<code>
  | { name: 'keimung-box'; code: string }
  // von: 'ernte' zeigt in der Pflanze «Zurück» in den Erntekalender (Plan 232 A15)
  | { name: 'pflanze'; pflanzung: string; von?: 'ernte' }
  // Plan 232: Erntekalender (UC15, Entscheid 0026), Auswahl eines Satzes im Pfad
  | { name: 'ernte'; satz?: string }
  | { name: 'umsetzen'; satz: string; wie?: 'geplant' }
  | { name: 'verschieben'; topf: string }
  | { name: 'anlage'; kuerzel?: string }
  | { name: 'anlage-neu' }
  // Entscheid 0025 (Plan 212): Hauptseiten der Leiste unten. Plan 416 (Entscheid 0066): kuerzel = gezeigte Anlage
  // Plan 401: anzucht = Kürzel der Anlage, deren Anzuchtboxen beim Öffnen im Bild stehen («Weiter säen»)
  | { name: 'anlagen'; kuerzel?: string; anzucht?: string }
  | { name: 'mehr' }
  | { name: 'vorlagen' }
  | { name: 'einstellungen' }
  // Plan 37: Sorten (Schreibtisch); seit Entscheid 0025 unter #/saatgut, #/sorten gilt weiter
  | { name: 'sorten' }
  | { name: 'sorte-neu' }
  | { name: 'sorte'; sorte: string }
  | { name: 'notfallblatt'; kuerzel?: string }
  // Plan 30: Rundgang je Anlage, Stromausfall erfassen
  | { name: 'rundgang'; kuerzel: string }
  // Plan 225: Kurzprüfung eines Orts und Nachfüllen Kratky aus Heute und Gefäss; «von» führt zurück zum Gefäss
  | { name: 'kurzpruefung'; code: string; von?: 'gefaess' }
  | { name: 'nachfuellen'; code: string; von?: 'gefaess' }
  | { name: 'stromausfall' };

const KUERZEL = /^[A-Z]{1,3}$/;
const CODE = /^[A-Z]{1,3}-[A-Za-z0-9.]+$/;
/** Topf-Code: Kürzel der Anlage und Topfkennung, etwa «R-2.3.1» */
const TOPF = /^[A-Z]{1,3}-[0-9]+\.[0-9]+\.[0-9]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** «3,4» → [3, 4] (Plan 388 A9, Plan 390 A3): Würfel- oder Lochnummern 1 bis 100 ohne Doppel; sonst nichts. Raster und
 * Lochbild prüft die Maske. */
function nummernAus(text: string | null): number[] | undefined {
  if (!text || !/^\d{1,3}(,\d{1,3})*$/.test(text)) return undefined;
  const nummern = text.split(',').map(Number);
  const gueltig = nummern.every((n) => n >= 1 && n <= 100) && new Set(nummern).size === nummern.length;
  return gueltig ? nummern.sort((a, b) => a - b) : undefined;
}

/** Druckversatz in mm: −5.0 bis +5.0, sonst 0 (Plan 22 A6) */
function versatzAus(wert: string | null): number {
  const w = Number(wert ?? '0');
  return Number.isFinite(w) && Math.abs(w) <= 5 ? Math.round(w * 10) / 10 : 0;
}

/** Unbekannte oder leere Route → Heute */
export function routeAusHash(hash: string): Route {
  const [pfad = '', abfrage = ''] = hash.replace(/^#/, '').split('?');
  const etikett = /^\/e\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (etikett?.[1]) return { name: 'etikett', code: decodeURIComponent(etikett[1]) };
  const keimbox = /^\/keimung\/box\/([^/]+)$/.exec(pfad);
  if (keimbox?.[1])
    return CODE.test(keimbox[1]) ? { name: 'keimung-box', code: keimbox[1] } : { name: 'heute' };
  const keimung = /^\/keimung\/([^/]+)$/.exec(pfad);
  if (keimung?.[1]) return UUID.test(keimung[1]) ? { name: 'keimung', satz: keimung[1] } : { name: 'heute' };
  // Plan 35: Pflanzenansicht (Phasen) je Pflanzung
  const pflanze = /^\/pflanze\/([^/]+)$/.exec(pfad);
  if (pflanze?.[1])
    return UUID.test(pflanze[1])
      ? new URLSearchParams(abfrage).get('von') === 'ernte'
        ? { name: 'pflanze', pflanzung: pflanze[1], von: 'ernte' }
        : { name: 'pflanze', pflanzung: pflanze[1] }
      : { name: 'heute' };
  // Plan 232: Erntekalender, #/ernte/<satz> mit Auswahl; ungültige Auswahl zeigt den Kalender ohne Feld
  if (pfad === '/ernte') return { name: 'ernte' };
  const ernte = /^\/ernte\/([^/]+)$/.exec(pfad);
  if (ernte?.[1]) return UUID.test(ernte[1]) ? { name: 'ernte', satz: ernte[1] } : { name: 'ernte' };
  // Plan 33: Umsetzen je Satz, Verschieben je Topf (Kürzel und Topfkennung)
  const umsetzen = /^\/umsetzen\/([^/]+)$/.exec(pfad);
  if (umsetzen?.[1]) {
    if (!UUID.test(umsetzen[1])) return { name: 'heute' };
    return new URLSearchParams(abfrage).get('wie') === 'geplant'
      ? { name: 'umsetzen', satz: umsetzen[1], wie: 'geplant' }
      : { name: 'umsetzen', satz: umsetzen[1] };
  }
  const verschieben = /^\/verschieben\/([^/]+)$/.exec(pfad);
  if (verschieben?.[1])
    return TOPF.test(verschieben[1]) ? { name: 'verschieben', topf: verschieben[1] } : { name: 'heute' };
  if (pfad === '/saeen') {
    const p = new URLSearchParams(abfrage);
    const box = p.get('box');
    const ziel = p.get('ziel');
    const sorte = p.get('sorte');
    const wuerfel = box && CODE.test(box) ? nummernAus(p.get('wuerfel')) : undefined;
    const loecher = ziel && CODE.test(ziel) ? nummernAus(p.get('loecher')) : undefined;
    return {
      name: 'saeen',
      ...(box && CODE.test(box) ? { box } : {}),
      ...(ziel && CODE.test(ziel) ? { ziel } : {}),
      ...(sorte && UUID.test(sorte) ? { sorte } : {}),
      ...(p.get('von') === 'gefaess' ? { von: 'gefaess' as const } : {}),
      ...(wuerfel ? { wuerfel } : {}),
      ...(loecher ? { loecher } : {}),
    };
  }
  if (pfad === '/etiketten') {
    const p = new URLSearchParams(abfrage);
    const kuerzel = p.get('a');
    const codes = p.getAll('code').filter((c) => CODE.test(c));
    return {
      name: 'etiketten',
      ...(kuerzel && KUERZEL.test(kuerzel) ? { kuerzel } : {}),
      ...(codes.length > 0 ? { codes } : {}),
    };
  }
  if (pfad === '/druck/etiketten') {
    const p = new URLSearchParams(abfrage);
    const kuerzel = p.get('a') ?? '';
    const start = Number(p.get('start') ?? '1');
    return {
      name: 'druck-etiketten',
      kuerzel: KUERZEL.test(kuerzel) ? kuerzel : '',
      codes: p.getAll('code').filter((c) => CODE.test(c)),
      start: Number.isInteger(start) && start >= 1 && start <= 21 ? start : 1,
      versatzX: versatzAus(p.get('x')),
      versatzY: versatzAus(p.get('y')),
      test: p.get('test') === '1',
    };
  }
  const messen = /^\/messen\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (messen?.[1]) {
    // Messung im Ablauf (Plan 29): Zeile 3, 14 oder 17 der Abhakliste bzw. Nachmessen einer pH-Korrektur
    const p = new URLSearchParams(abfrage);
    const zeile = Number(p.get('zeile'));
    const nachmessen = p.get('nachmessen');
    return {
      name: 'messen',
      code: decodeURIComponent(messen[1]),
      ...(zeile === 3 || zeile === 14 || zeile === 17 ? { zeile } : {}),
      ...(nachmessen && UUID.test(nachmessen) ? { nachmessen } : {}),
    };
  }
  const amOrt = /^\/(kurzpruefung|nachfuellen)\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (amOrt?.[1] && amOrt[2]) {
    const code = decodeURIComponent(amOrt[2]);
    if (!CODE.test(code)) return { name: 'heute' };
    const name = amOrt[1] === 'kurzpruefung' ? 'kurzpruefung' : 'nachfuellen';
    return new URLSearchParams(abfrage).get('von') === 'gefaess'
      ? { name, code, von: 'gefaess' }
      : { name, code };
  }
  const ansatz = /^\/ansatz\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (ansatz?.[1]) return { name: 'ansatz', code: decodeURIComponent(ansatz[1]) };
  const aendern = /^\/gefaess\/([A-Za-z0-9.-]+)\/aendern$/.exec(pfad);
  if (aendern?.[1]) {
    const teil = new URLSearchParams(abfrage).get('teil');
    return teil === 'deckel'
      ? { name: 'gefaess-aendern', code: decodeURIComponent(aendern[1]), teil }
      : { name: 'gefaess-aendern', code: decodeURIComponent(aendern[1]) };
  }
  const pruefen = /^\/pruefen\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (pruefen?.[1])
    return new URLSearchParams(abfrage).get('scan') === '1'
      ? { name: 'pruefen', code: decodeURIComponent(pruefen[1]), scan: true }
      : { name: 'pruefen', code: decodeURIComponent(pruefen[1]) };
  if (pfad === '/gefaess-neu') {
    const p = new URLSearchParams(abfrage);
    const kuerzel = p.get('a');
    const rolle = p.get('rolle');
    return {
      name: 'gefaess-neu',
      ...(kuerzel && KUERZEL.test(kuerzel) ? { kuerzel } : {}),
      ...(rolle === 'gefaess' || rolle === 'anzuchtort' || rolle === 'messstelle' ? { rolle } : {}),
    };
  }
  const gefaess = /^\/gefaess\/([A-Za-z0-9.-]+)$/.exec(pfad);
  if (gefaess?.[1]) return { name: 'gefaess', code: decodeURIComponent(gefaess[1]) };
  if (pfad === '/saatgut' || pfad === '/sorten') return { name: 'sorten' };
  if (pfad === '/sorten/neu') return { name: 'sorte-neu' };
  const sorte = /^\/sorten\/([^/]+)$/.exec(pfad);
  if (sorte?.[1]) return UUID.test(sorte[1]) ? { name: 'sorte', sorte: sorte[1] } : { name: 'sorten' };
  if (pfad === '/anlage/neu') return { name: 'anlage-neu' };
  if (pfad === '/anlagen') {
    const p = new URLSearchParams(abfrage);
    const kuerzel = p.get('a');
    const anzucht = p.get('anzucht');
    return {
      name: 'anlagen',
      ...(kuerzel && KUERZEL.test(kuerzel) ? { kuerzel } : {}),
      ...(anzucht && KUERZEL.test(anzucht) ? { anzucht } : {}),
    };
  }
  if (pfad === '/anlage') {
    const kuerzel = new URLSearchParams(abfrage).get('a');
    return kuerzel && KUERZEL.test(kuerzel) ? { name: 'anlage', kuerzel } : { name: 'anlage' };
  }
  // die Maske «Kalibrieren» gibt es seit Entscheid 0053 nicht mehr; alte Links öffnen Heute
  if (pfad === '/kalibrieren') return { name: 'heute' };
  const rundgang = /^\/rundgang\/([A-Z]{1,3})$/.exec(pfad);
  if (rundgang?.[1]) return { name: 'rundgang', kuerzel: rundgang[1] };
  if (pfad === '/stromausfall') return { name: 'stromausfall' };
  if (pfad === '/notfallblatt') {
    const kuerzel = new URLSearchParams(abfrage).get('a');
    return kuerzel && KUERZEL.test(kuerzel) ? { name: 'notfallblatt', kuerzel } : { name: 'notfallblatt' };
  }
  switch (pfad) {
    case '/einstellungen':
      return { name: 'einstellungen' };
    case '/info':
      return { name: 'info' };
    case '/anmelden':
      return { name: 'anmelden' };
    case '/muster':
      return { name: 'muster' };
    case '/schreibprobe':
      return { name: 'schreibprobe' };
    case '/push':
      return { name: 'push' };
    case '/vorlagen':
      return { name: 'vorlagen' };
    case '/mehr':
      return { name: 'mehr' };
    default:
      return { name: 'heute' };
  }
}

/** wechselt zur Maske (ausserhalb der Komponenten, damit der React-Compiler keine globale Änderung sieht) */
export function oeffnen(route: Route): void {
  window.location.hash = hashZu(route);
}

/** wechselt ohne Eintrag im Verlauf: «Zurück» führt zur Maske davor (Plan 416) */
export function ersetzen(route: Route): void {
  window.location.replace(hashZu(route));
}

export function hashZu(route: Route): string {
  if (route.name === 'messen') {
    if (route.zeile) return `#/messen/${route.code}?zeile=${String(route.zeile)}`;
    if (route.nachmessen) return `#/messen/${route.code}?nachmessen=${route.nachmessen}`;
    return `#/messen/${route.code}`;
  }
  if (route.name === 'ansatz') return `#/ansatz/${route.code}`;
  if (route.name === 'kurzpruefung' || route.name === 'nachfuellen')
    return `#/${route.name}/${route.code}${route.von ? '?von=gefaess' : ''}`;
  if (route.name === 'gefaess') return `#/gefaess/${route.code}`;
  if (route.name === 'gefaess-aendern')
    return `#/gefaess/${route.code}/aendern${route.teil ? `?teil=${route.teil}` : ''}`;
  if (route.name === 'pruefen') return `#/pruefen/${route.code}${route.scan ? '?scan=1' : ''}`;
  if (route.name === 'etikett') return `#/e/${route.code}`;
  if (route.name === 'sorten') return '#/saatgut';
  if (route.name === 'anlagen') {
    const teile = [
      route.kuerzel ? `a=${route.kuerzel}` : '',
      route.anzucht ? `anzucht=${route.anzucht}` : '',
    ].filter(Boolean);
    return teile.length > 0 ? `#/anlagen?${teile.join('&')}` : '#/anlagen';
  }
  if (route.name === 'sorte-neu') return '#/sorten/neu';
  if (route.name === 'sorte') return `#/sorten/${route.sorte}`;
  if (route.name === 'keimung') return `#/keimung/${route.satz}`;
  if (route.name === 'keimung-box') return `#/keimung/box/${route.code}`;
  if (route.name === 'pflanze')
    return route.von === 'ernte' ? `#/pflanze/${route.pflanzung}?von=ernte` : `#/pflanze/${route.pflanzung}`;
  if (route.name === 'ernte') return route.satz ? `#/ernte/${route.satz}` : '#/ernte';
  if (route.name === 'umsetzen') return `#/umsetzen/${route.satz}${route.wie ? `?wie=${route.wie}` : ''}`;
  if (route.name === 'verschieben') return `#/verschieben/${route.topf}`;
  if (route.name === 'saeen') {
    const teile = [
      route.box ? `box=${route.box}` : '',
      route.ziel ? `ziel=${route.ziel}` : '',
      route.sorte ? `sorte=${route.sorte}` : '',
      route.von ? `von=${route.von}` : '',
      route.box && route.wuerfel?.length
        ? `wuerfel=${[...route.wuerfel].sort((a, b) => a - b).join(',')}`
        : '',
      route.ziel && route.loecher?.length
        ? `loecher=${[...route.loecher].sort((a, b) => a - b).join(',')}`
        : '',
    ].filter(Boolean);
    return teile.length > 0 ? `#/saeen?${teile.join('&')}` : '#/saeen';
  }
  if (route.name === 'etiketten') {
    const p = new URLSearchParams();
    if (route.kuerzel) p.set('a', route.kuerzel);
    for (const c of route.codes ?? []) p.append('code', c);
    const q = p.toString();
    return `#/etiketten${q ? `?${q}` : ''}`;
  }
  if (route.name === 'druck-etiketten') {
    const p = new URLSearchParams();
    p.set('a', route.kuerzel);
    for (const c of route.codes) p.append('code', c);
    p.set('start', String(route.start));
    p.set('x', String(route.versatzX));
    p.set('y', String(route.versatzY));
    if (route.test) p.set('test', '1');
    return `#/druck/etiketten?${p.toString()}`;
  }
  if (route.name === 'gefaess-neu') {
    const p = new URLSearchParams();
    if (route.kuerzel) p.set('a', route.kuerzel);
    if (route.rolle) p.set('rolle', route.rolle);
    const q = p.toString();
    return `#/gefaess-neu${q ? `?${q}` : ''}`;
  }
  if (route.name === 'anlage-neu') return '#/anlage/neu';
  if (route.name === 'rundgang') return `#/rundgang/${route.kuerzel}`;
  if (route.name === 'notfallblatt' && route.kuerzel) return `#/notfallblatt?a=${route.kuerzel}`;
  if (route.name === 'anlage' && route.kuerzel) return `#/anlage?a=${route.kuerzel}`;
  return `#/${route.name}`;
}

/**
 * Welche Maske erscheint? Ohne Sitzung jede Route ausser Info und Musterseite → Anmeldung (beide zeigen keine Daten,
 * Plan 8 A2, Plan 17 A3);
 * mit Sitzung führt die Anmeldung nach Heute.
 */
export function maskeFuer(route: Route, sitzung: Sitzungszustand): Route {
  if (sitzung === 'abgemeldet')
    return route.name === 'info' || route.name === 'muster' ? route : { name: 'anmelden' };
  return route.name === 'anmelden' ? { name: 'heute' } : route;
}

/**
 * Fortsetzen (Plan 29 A18): #/e/<code> und #/ansatz/<code> mit offenem Wechsel an diesem Platz führen zur Abhakliste,
 * vor der offenen Prüfung; sonst bleibt die Route.
 */
export function fortsetzenZiel(route: Route, offeneWechsel: readonly string[]): Route {
  if ((route.name === 'etikett' || route.name === 'ansatz') && offeneWechsel.includes(route.code))
    return { name: 'ansatz', code: route.code };
  return route;
}

/**
 * Alte Adressen, die der Rahmen ohne neuen Eintrag im Verlauf ersetzt: #/sorten durch #/saatgut (Entscheid 0025, Plan
 * 212 A6), #/kalibrieren durch #/heute (Entscheid 0053); sonst undefined.
 */
export function weiterleitung(hash: string): string | undefined {
  if (/^#\/sorten\/?(\?.*)?$/.test(hash)) return '#/saatgut';
  return /^#\/kalibrieren\/?(\?.*)?$/.test(hash) ? '#/heute' : undefined;
}

/** ersetzt eine alte Adresse ohne Eintrag im Verlauf (ausserhalb der Komponenten wie oeffnen) */
export function weiterleiten(): void {
  const ziel = weiterleitung(window.location.hash);
  if (ziel) window.location.replace(ziel);
}

function abonnieren(melden: () => void): () => void {
  window.addEventListener('hashchange', melden);
  return () => window.removeEventListener('hashchange', melden);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(abonnieren, () => window.location.hash);
  return routeAusHash(hash);
}
