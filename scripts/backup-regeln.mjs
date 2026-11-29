// Backup-Regeln (I0-11, Issue #16, Plan 16 «Schnittstellen»; Konzept 11.7): reine Funktionen für die Storage-Kopie
// (backup-storage.mjs), die Wiederherstellungsprobe (wiederherstellungsprobe.mjs) und die Einrichtung
// (backup-einrichten.mjs). Ohne Ein- und Ausgabe und ohne npm-Abhängigkeit, weil backup.yml kein npm ci ausführt.
// Typen: backup-regeln.d.mts. Die Uhr ist nur in speicherToken ein Parameter; sonst kein zeitabhängiger Code.
import { createHash, createHmac, pbkdf2Sync } from 'node:crypto';

/** Bezeichner einer Tabelle in public; alles andere wird nie in SQL eingesetzt */
const BEZEICHNER = /^[a-z_][a-z0-9_]*$/;

/**
 * Untergrenze der Fotos im Bucket saattueten (#219, Plan 207 A16): verschiedene Pfade aus ki_feldprotokoll.fotopfad
 * und tuetenfoto.pfad, auch stornierte Zeilen (die App löscht keine Datei, 8.1 Regel 3). backup.yml liest die
 * Konstante mit node -e; 11_backup.test.sql führt denselben Text aus. Ohne Anführungszeichen, $, ` und \.
 */
export const FOTO_ZAEHLUNG_SQL =
  'select count(*) from (select fotopfad as pfad from public.ki_feldprotokoll where fotopfad is not null ' +
  'union select pfad from public.tuetenfoto) as fotos';

/** Marke der Zählung in der Ausnahme, die die Probe immer zurückrollt */
export const PROBE_MARKE = 'HV_PROBE';

function bezeichnerPruefen(name) {
  if (!BEZEICHNER.test(name)) throw new Error(`Ungültiger Tabellenname: ${JSON.stringify(name)}`);
  return name;
}

function sha256Hex(daten) {
  return createHash('sha256').update(daten).digest('hex');
}

function base64url(daten) {
  return Buffer.from(daten).toString('base64url');
}

// ---------------------------------------------------------------------
// Storage (Bucket saattueten, {sorte_id}/{uuid}.jpg)
// ---------------------------------------------------------------------

/**
 * Antwort von POST /storage/v1/object/list/<bucket> in Dateien und Ordner trennen. Ordner haben id null.
 * @param {{name: string; id: string | null; metadata: {size: number} | null}[]} eintraege
 * @param {string} praefix Ordner der Abfrage, leer für die Wurzel
 */
export function listeAufloesen(eintraege, praefix) {
  const dateien = [];
  const ordner = [];
  for (const eintrag of eintraege) {
    // Kein Pfadtrenner (auch \ für Windows) und kein . oder ..: der Name wird ein Pfad unter dem Zielordner
    if (!eintrag.name || /[/\\]/.test(eintrag.name) || eintrag.name === '.' || eintrag.name === '..')
      throw new Error(`Ungültiger Name in der Storage-Liste: ${JSON.stringify(eintrag.name)}`);
    const pfad = praefix ? `${praefix}/${eintrag.name}` : eintrag.name;
    if (eintrag.id === null) ordner.push(pfad);
    else dateien.push({ pfad, bytes: Number(eintrag.metadata?.size ?? 0) });
  }
  return { dateien, ordner };
}

/** Zeile des Manifests «pfad;bytes;sha256» */
export function manifestZeile(pfad, bytes, sha256) {
  if (/[;\r\n]/.test(pfad)) throw new Error(`Pfad mit ; oder Zeilenumbruch: ${JSON.stringify(pfad)}`);
  if (!Number.isSafeInteger(bytes) || bytes < 0) throw new Error(`Ungültige Grösse: ${bytes}`);
  if (!/^[0-9a-f]{64}$/.test(sha256)) throw new Error(`Ungültiger SHA-256: ${sha256}`);
  return `${pfad};${bytes};${sha256}`;
}

/**
 * Manifest gegen die Dateien aus dem Archiv prüfen (Anzahl, Bytes, SHA-256).
 * @param {string} manifest
 * @param {Map<string, Uint8Array>} dateien Pfad relativ zum Bucket
 */
export function manifestPruefen(manifest, dateien) {
  const fehlend = [];
  const abweichend = [];
  for (const roh of manifest.split(/\r?\n/)) {
    const zeile = roh.trim();
    if (!zeile) continue;
    const teile = zeile.split(';');
    if (teile.length !== 3) throw new Error(`Ungültige Manifestzeile: ${JSON.stringify(zeile)}`);
    const [pfad, bytes, sha] = teile;
    const inhalt = dateien.get(pfad);
    if (!inhalt) fehlend.push(pfad);
    else if (inhalt.length !== Number(bytes) || sha256Hex(inhalt) !== sha) abweichend.push(pfad);
  }
  return { ok: fehlend.length === 0 && abweichend.length === 0, fehlend, abweichend };
}

// ---------------------------------------------------------------------
// Wiederherstellungsprobe
// ---------------------------------------------------------------------

/** zaehlung.csv («tabelle;zeilen», Kopfzeile und Leerzeilen erlaubt) als Map */
export function zaehlungLesen(csv) {
  const zaehlung = new Map();
  for (const roh of csv.split(/\r?\n/)) {
    const zeile = roh.trim();
    if (!zeile || zeile === 'tabelle;zeilen') continue;
    const teile = zeile.split(';');
    if (teile.length !== 2 || !BEZEICHNER.test(teile[0]) || !/^\d+$/.test(teile[1]))
      throw new Error(`Ungültige Zeile in zaehlung.csv: ${JSON.stringify(zeile)}`);
    zaehlung.set(teile[0], Number(teile[1]));
  }
  return zaehlung;
}

/**
 * psql-Befehle \restrict und \unrestrict (pg_dump 17.6+) entfernen. Andere psql-Befehle und COPY … FROM stdin kennt
 * die Management-API nicht; dann bricht die Probe ab, statt still weniger einzuspielen. Zeilen mit
 * pg_catalog.setval(…) fallen weg: setval ist nicht transaktional und bliebe trotz HV_PROBE im Ziel (Prüfer
 * Fachlogik, Runde 1); die Zählung hängt nicht davon ab.
 */
export function dumpBereinigen(sql) {
  const zeilen = sql.split('\n');
  const behalten = [];
  for (const zeile of zeilen) {
    if (/^\s*\\(restrict|unrestrict)(\s|$)/.test(zeile)) continue;
    if (/^\s*SELECT\s+pg_catalog\.setval\(/i.test(zeile)) continue;
    if (/^\s*\\/.test(zeile)) throw new Error(`psql-Befehl im Dump: ${zeile.slice(0, 40)}`);
    if (/^\s*COPY\s.*\bFROM\s+stdin\b/i.test(zeile))
      throw new Error('COPY … FROM stdin im Dump; die Daten müssen als INSERT gesichert sein');
    behalten.push(zeile);
  }
  return behalten.join('\n');
}

/**
 * Probe als ein Text, der als eine einzige (implizite) Transaktion läuft: Trigger und Fremdschlüssel aus, alle
 * Basistabellen in public leeren, Daten einspielen, je Tabelle zählen und immer mit HV_PROBE abbrechen. Die
 * Ausnahme rollt alles zurück; der Text enthält kein begin und kein commit.
 * @param {string} daten bereinigter Daten-Dump
 * @param {string[]} tabellen alle Basistabellen in public des Ziels
 */
export function probeSql(daten, tabellen) {
  if (tabellen.length === 0) throw new Error('Keine Tabellen für die Probe');
  const namen = tabellen.map(bezeichnerPruefen);
  // Ein Transaktionsbefehl im Dump würde die Probe festschreiben; geprüft je Zeile, damit Text in Werten nicht stört
  if (/^\s*(begin|commit|rollback|end|start\s+transaction|end\s+transaction|abort)\s*(;|$)/im.test(daten))
    throw new Error('Transaktionsbefehl im Dump');
  const zaehlen = namen
    .map((t) => `  select count(*) into n from public.${t}; z := z || jsonb_build_object('${t}', n);`)
    .join('\n');
  return [
    // In hosted Supabase darf postgres session_replication_role nicht setzen (hydrovisor-dev, 42501). Rückfall in
    // derselben Transaktion: eigene Trigger aus, Fremdschlüssel aufgeschoben (nie geprüft, weil nie festgeschrieben).
    // postgres besitzt alle Tabellen in public; HV_PROBE rollt auch diese Änderungen zurück.
    'do $hv_vorbereitung$',
    'declare',
    '  r record;',
    'begin',
    '  begin',
    "    set local session_replication_role = 'replica';",
    '  exception when insufficient_privilege then',
    '    for r in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace',
    "             where n.nspname = 'public' and c.relkind in ('r', 'p') loop",
    "      execute format('alter table public.%I disable trigger user', r.relname);",
    '    end loop;',
    '    for r in select c.relname, k.conname from pg_constraint k join pg_class c on c.oid = k.conrelid',
    '             join pg_namespace n on n.oid = c.relnamespace',
    "             where n.nspname = 'public' and k.contype = 'f' and not k.condeferrable loop",
    "      execute format('alter table public.%I alter constraint %I deferrable initially deferred', r.relname, r.conname);",
    '    end loop;',
    '  end;',
    'end $hv_vorbereitung$;',
    'set constraints all deferred;',
    `truncate table ${namen.map((t) => `public.${t}`).join(', ')};`,
    daten,
    ';',
    'do $hv_probe$',
    'declare',
    "  z jsonb := '{}'::jsonb;",
    '  n bigint;',
    'begin',
    zaehlen,
    `  raise exception '${PROBE_MARKE} %', z::text;`,
    'end $hv_probe$;',
    '',
  ].join('\n');
}

/** Zählung aus der Fehlermeldung der Probe; null, wenn die Marke fehlt (anderer Fehler) */
export function probeErgebnisLesen(fehlermeldung) {
  const treffer = new RegExp(`${PROBE_MARKE} (\\{[^\\n]*\\})`).exec(fehlermeldung ?? '');
  if (!treffer) return null;
  let objekt;
  try {
    objekt = JSON.parse(treffer[1]);
  } catch {
    return null;
  }
  const ergebnis = new Map();
  for (const [tabelle, zeilen] of Object.entries(objekt)) {
    if (!BEZEICHNER.test(tabelle) || !Number.isSafeInteger(zeilen) || zeilen < 0) return null;
    ergebnis.set(tabelle, zeilen);
  }
  return ergebnis;
}

/**
 * zaehlung.csv gegen die Zählung im Ziel. Tabellen nur im Ziel zählen nicht; fehlt eine Tabelle im Ziel, ist ist null.
 * @param {Map<string, number>} erwartet
 * @param {Map<string, number>} ist
 */
export function vergleichen(erwartet, ist) {
  let gleich = 0;
  const abweichungen = [];
  for (const [tabelle, zeilen] of erwartet) {
    const wert = ist.has(tabelle) ? ist.get(tabelle) : null;
    if (wert === zeilen) gleich += 1;
    else abweichungen.push({ tabelle, erwartet: zeilen, ist: wert });
  }
  return { gleich, abweichungen };
}

/**
 * Bericht der Probe: nur Stand, Tabellennamen, Zahlen, Storage-Ergebnis und Migrationsstand, nie Datenzeilen.
 * @param {string} stand
 * @param {{gleich: number; abweichungen: {tabelle: string; erwartet: number; ist: number | null}[]}} vergleich
 * @param {{dateien: number; ok: boolean} | null} storage null: Storage nicht gesichert
 * @param {{gleich: boolean; nurBackup: string[]; nurDev: string[]}} migrationen
 */
export function berichtMarkdown(stand, vergleich, storage, migrationen) {
  const gesamt = vergleich.gleich + vergleich.abweichungen.length;
  const tabellenOk = vergleich.abweichungen.length === 0;
  const storageText =
    storage === null
      ? 'nicht gesichert (kein Storage-Token)'
      : storage.ok
        ? `${storage.dateien} Dateien vollständig`
        : `${storage.dateien} Dateien im Manifest, unvollständig oder abweichend`;
  const migrationText = migrationen.gleich
    ? 'gleich'
    : [
        migrationen.nurBackup.length ? `fehlt in dev: ${migrationen.nurBackup.join(', ')}` : '',
        migrationen.nurDev.length ? `nur in dev: ${migrationen.nurDev.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('; ');
  const bestanden = tabellenOk && (storage === null || storage.ok) && migrationen.nurBackup.length === 0;
  const zeilen = [
    `# Wiederherstellungsprobe ${stand}`,
    '',
    '| Prüfung | Ergebnis |',
    '|---|---|',
    `| Zählvergleich | ${vergleich.gleich} von ${gesamt} Tabellen gleich |`,
    `| Storage-Manifest | ${storageText} |`,
    `| Migrationsstand | ${migrationText} |`,
    `| Urteil | ${bestanden ? 'bestanden' : 'nicht bestanden'} |`,
    '',
  ];
  if (!tabellenOk) {
    zeilen.push('## Abweichungen', '', '| Tabelle | erwartet | in dev |', '|---|---|---|');
    for (const a of vergleich.abweichungen)
      zeilen.push(`| ${a.tabelle} | ${a.erwartet} | ${a.ist === null ? 'fehlt' : a.ist} |`);
    zeilen.push('');
  }
  if (storage === null) zeilen.push('Storage nicht gesichert: Der Stand enthält keine Tütenfotos.', '');
  return zeilen.join('\n');
}

/**
 * tar-Archiv im Speicher lesen (ustar mit Präfix, GNU-Langnamen «L», pax «x»); nur reguläre Dateien. Das Präfix gilt
 * nur bei Magic «ustar\0», im GNU-Format steht an derselben Stelle atime (Prüfer Fachlogik, Runde 1).
 * @param {Uint8Array} daten
 * @returns {Map<string, Uint8Array>}
 */
export function tarLesen(daten) {
  const dateien = new Map();
  const text = (von, laenge) => {
    const teil = daten.subarray(von, von + laenge);
    const ende = teil.indexOf(0);
    return Buffer.from(ende >= 0 ? teil.subarray(0, ende) : teil).toString('utf8');
  };
  let pos = 0;
  let langname = null;
  while (pos + 512 <= daten.length) {
    if (daten.subarray(pos, pos + 512).every((b) => b === 0)) break;
    const groesse = parseInt(text(pos + 124, 12).trim() || '0', 8);
    if (!Number.isSafeInteger(groesse) || groesse < 0) throw new Error('Ungültiger tar-Kopf');
    const typ = String.fromCharCode(daten[pos + 156] || 48);
    const ustar = Buffer.from(daten.subarray(pos + 257, pos + 263)).toString('latin1') === 'ustar\0';
    const praefix = ustar ? text(pos + 345, 155) : '';
    let name = text(pos, 100);
    if (praefix) name = `${praefix}/${name}`;
    const inhalt = daten.subarray(pos + 512, pos + 512 + groesse);
    pos += 512 + Math.ceil(groesse / 512) * 512;
    if (typ === 'L') {
      langname = Buffer.from(inhalt).toString('utf8').replace(/\0+$/, '');
      continue;
    }
    if (typ === 'x') {
      const pfad = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(Buffer.from(inhalt).toString('utf8'));
      if (pfad) langname = pfad[1];
      continue;
    }
    if (typ === 'g') continue;
    if (langname) {
      name = langname;
      langname = null;
    }
    if (typ === '0' || typ === '\0') dateien.set(name.replace(/^\.\//, ''), new Uint8Array(inhalt));
  }
  return dateien;
}

/**
 * Erste Zeile einer Fehlermeldung für die Konsole: ohne DETAIL und mit geschwärzten Werten in Anführungszeichen,
 * ausser Bezeichnern (Tabelle, Constraint). So erscheint kein Wert aus der Produktion (Prüfer Sicherheit, Runde 1).
 */
export function meldungKuerzen(text) {
  const erste = String(text ?? '').split(/\n|DETAIL/)[0];
  return erste.replace(/"([^"]*)"/g, (ganz, innen) => (BEZEICHNER.test(innen) ? ganz : '"…"')).slice(0, 300);
}

// ---------------------------------------------------------------------
// Einrichtung
// ---------------------------------------------------------------------

/**
 * SCRAM-SHA-256-Verifier wie PostgreSQL (RFC 5802/7677): «SCRAM-SHA-256$<iter>:<salz>$<StoredKey>:<ServerKey>».
 * Das Passwort ist ASCII (Zufallswert), SASLprep entfällt.
 */
export function scramVerifier(passwort, salz, iterationen) {
  const gesalzen = pbkdf2Sync(Buffer.from(passwort, 'utf8'), Buffer.from(salz), iterationen, 32, 'sha256');
  const clientKey = createHmac('sha256', gesalzen).update('Client Key').digest();
  const storedKey = createHash('sha256').update(clientKey).digest();
  const serverKey = createHmac('sha256', gesalzen).update('Server Key').digest();
  const b64 = (d) => Buffer.from(d).toString('base64');
  return `SCRAM-SHA-256$${iterationen}:${b64(salz)}$${b64(storedKey)}:${b64(serverKey)}`;
}

/** HS256-JWT für den Storage-Dienst mit der Rolle backup_speicher_leser (nur Bucket saattueten) */
export function speicherToken(geheimnis, jetzt, ablauf) {
  if (!geheimnis) throw new Error('JWT-Geheimnis fehlt');
  const iat = Math.floor(jetzt.getTime() / 1000);
  const exp = Math.floor(ablauf.getTime() / 1000);
  if (!(exp > iat)) throw new Error('Ablauf liegt nicht nach jetzt');
  const kopf = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nutzlast = base64url(JSON.stringify({ role: 'backup_speicher_leser', iss: 'supabase', iat, exp }));
  const signatur = createHmac('sha256', geheimnis).update(`${kopf}.${nutzlast}`).digest('base64url');
  return `${kopf}.${nutzlast}.${signatur}`;
}

// ---------------------------------------------------------------------
// Storage über die S3-Schnittstelle (Issue #69, Entscheid 0013): nur ListObjectsV2 und GetObject
// ---------------------------------------------------------------------

/** RFC 3986 wie AWS SigV4 (unreservierte Zeichen bleiben) */
export function s3Kodieren(text) {
  return encodeURIComponent(text).replace(
    /[!'()*]/g,
    (z) => `%${z.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** Leerer Körper: SHA-256 der leeren Zeichenkette */
export const LEER_SHA256 = sha256Hex('');

/**
 * AWS Signature Version 4 für einen Request ohne Körper. Liefert die Header inklusive Authorization.
 * @param {{ methode: string; url: string; region: string; dienst: string; zugangId: string; geheimnis: string;
 *           jetzt: Date; header?: Record<string, string>; inhaltHash?: string }} e
 */
export function sigV4(e) {
  const u = new URL(e.url);
  const zeit = e.jetzt
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  const tag = zeit.slice(0, 8);
  const header = { host: u.host, 'x-amz-date': zeit, ...(e.header ?? {}) };
  const namen = Object.keys(header)
    .map((n) => n.toLowerCase())
    .sort();
  const klein = Object.fromEntries(
    Object.entries(header).map(([n, w]) => [n.toLowerCase(), String(w).trim()]),
  );
  const pfad =
    u.pathname
      .split('/')
      .map((s) => s3Kodieren(decodeURIComponent(s)))
      .join('/') || '/';
  const abfrage = [...u.searchParams.entries()]
    .map(([k, w]) => [s3Kodieren(k), s3Kodieren(w)])
    .sort(([a, x], [b, y]) => (a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0))
    .map(([k, w]) => `${k}=${w}`)
    .join('&');
  const kanonisch = [
    e.methode,
    pfad,
    abfrage,
    namen.map((n) => `${n}:${klein[n]}\n`).join(''),
    namen.join(';'),
    e.inhaltHash ?? LEER_SHA256,
  ].join('\n');
  const bereich = `${tag}/${e.region}/${e.dienst}/aws4_request`;
  const zuSignieren = ['AWS4-HMAC-SHA256', zeit, bereich, sha256Hex(kanonisch)].join('\n');
  const hmac = (schluessel, daten) => createHmac('sha256', schluessel).update(daten).digest();
  const k = hmac(hmac(hmac(hmac(`AWS4${e.geheimnis}`, tag), e.region), e.dienst), 'aws4_request');
  const signatur = createHmac('sha256', k).update(zuSignieren).digest('hex');
  return {
    ...header,
    authorization: `AWS4-HMAC-SHA256 Credential=${e.zugangId}/${bereich}, SignedHeaders=${namen.join(';')}, Signature=${signatur}`,
  };
}

function xmlText(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Antwort von ListObjectsV2 lesen: Schlüssel mit Grösse und Fortsetzung. Ein Schlüssel muss <ordner>/<datei> mit
 * sicheren Namen sein (kein Pfadtrenner \, kein . oder ..), sonst Fehler wie listeAufloesen.
 * @param {string} xml
 */
export function s3ListeLesen(xml) {
  if (!/<ListBucketResult[\s>]/.test(xml)) throw new Error('Keine ListBucketResult-Antwort');
  const dateien = [];
  for (const [, inhalt] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const pfad = xmlText(/<Key>([\s\S]*?)<\/Key>/.exec(inhalt)?.[1] ?? '');
    const bytes = Number(/<Size>(\d+)<\/Size>/.exec(inhalt)?.[1] ?? NaN);
    const teile = pfad.split('/');
    if (!pfad || teile.some((t) => !t || t === '.' || t === '..' || t.includes('\\')))
      throw new Error(`Ungültiger Schlüssel in der S3-Liste: ${JSON.stringify(pfad)}`);
    if (!Number.isSafeInteger(bytes) || bytes < 0) throw new Error(`Ungültige Grösse für ${pfad}`);
    if (pfad.endsWith('.emptyFolderPlaceholder')) continue;
    dateien.push({ pfad, bytes });
  }
  const weiter = /<IsTruncated>true<\/IsTruncated>/.test(xml)
    ? xmlText(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml)?.[1] ?? '') || null
    : null;
  if (/<IsTruncated>true<\/IsTruncated>/.test(xml) && !weiter) throw new Error('Fortsetzung ohne Token');
  return { dateien, weiter };
}

/**
 * S3-Adresse mit kodiertem Pfad und sortierter, kodierter Query. Gesendet wird genau diese Zeichenkette; sigV4 kommt
 * für sie auf dieselbe kanonische Form (Prüfer Sicherheit, Befund 3).
 * @param {string} basis z. B. https://<ref>.supabase.co/storage/v1/s3
 * @param {string[]} segmente Bucket und Teile des Schlüssels
 * @param {Record<string, string>} [abfrage]
 */
export function s3Url(basis, segmente, abfrage = {}) {
  const pfad = segmente.map(s3Kodieren).join('/');
  const q = Object.entries(abfrage)
    .map(([k, w]) => [s3Kodieren(k), s3Kodieren(w)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, w]) => `${k}=${w}`)
    .join('&');
  return `${basis.replace(/\/+$/, '')}/${pfad}${q ? `?${q}` : ''}`;
}

/**
 * Geheimnis aus einer verdeckten Eingabe auswählen (#310): Eingefügter Text kann unvollständig, doppelt, mit
 * Leerzeichen, Zeilenumbrüchen oder Steuerfolgen des Terminals (Bracketed Paste) ankommen. Übernommen wird der erste
 * vollständige Kandidat: age-Identität mit genau 58 Zeichen nach «AGE-SECRET-KEY-1», Supabase-Token mit genau
 * 40 Hex-Zeichen nach «sbp_» (oder «sbp_oauth_», «sbp_v0_»). Ein Kandidat endet vor dem nächsten Präfix, damit ein
 * unvollständiges erstes Exemplar nicht in das zweite hineinreicht. Ohne Treffer bleibt die Auswahl leer.
 * @param {string} text Rohe Eingabe
 * @param {'age' | 'sbp'} art age-Identität oder Supabase Personal Access Token
 */
export function geheimnisAuswaehlen(text, art) {
  const roh = String(text ?? '');
  const [muster, laenge, praefix] =
    art === 'age'
      ? [/AGE-SECRET-KEY-1([0-9A-Z]*?)(?=AGE-SECRET-KEY-|[^0-9A-Z]|$)/g, 58, 'AGE-SECRET-KEY-1']
      : [/sbp_((?:oauth_|v0_)?)([0-9a-f]+?)(?=sbp_|[^0-9a-f]|$)/g, 40, 'sbp_'];
  for (const treffer of roh.matchAll(muster)) {
    if (art === 'age' && treffer[1].length === laenge) return praefix + treffer[1];
    if (art === 'sbp' && treffer[2].length === laenge) return praefix + treffer[1] + treffer[2];
  }
  return '';
}

/**
 * Geheimnisse in Meldungen schwärzen (#310): age-Identitäten und Supabase-Tokens, bevor eine Fehlermeldung auf die
 * Konsole geht (Bibliotheken wie @scure/base nennen den ganzen Schlüssel in «Invalid checksum in …»).
 * @param {string} text
 */
export function geheimnisseSchwaerzen(text) {
  return String(text ?? '')
    .replace(/AGE-SECRET-KEY-[0-9A-Za-z-]*/gi, 'AGE-SECRET-KEY-…')
    .replace(/sbp_[0-9A-Za-z_]*/g, 'sbp_…');
}

/** Ruhezeit nach Enter, in der die verdeckte Eingabe weitere Eingabe verwirft (#310) */
export const RUHE_MS = 300;

/** Rückmeldung, wenn Enter ohne gültigen Wert kommt (#310) */
export const HINWEIS_UNGUELTIG = 'Noch kein gültiger Wert erkannt; neu einfügen und Enter, oder Ctrl+C: ';

/**
 * Verdeckte Eingabe ohne Echo (#310). Ein- und Ausgabe sind übergeben, damit die Logik ohne Konsole prüfbar ist.
 * Einfügen ist erlaubt; Ctrl-V liest die Zwischenablage nur, wenn das Terminal noch keinen Text geliefert hat (sonst
 * käme der Text doppelt). Mit «vollstaendig» endet die Eingabe bei Enter erst, wenn sie einen gültigen Wert enthält;
 * so übersteht ein eingefügter Text mit Kopfzeile (z. B. «# created: …») den ersten Zeilenumbruch. Nach dem Ende
 * verwirft sie weitere Eingabe, bis sie «ruheMs» ruht, und gibt erst dann die Konsole zurück, damit ein eingefügter
 * Rest nicht als Befehl in der Shell landet. Endet ein Block mit Enter ohne gültigen Wert, zeigt sie HINWEIS_UNGUELTIG.
 * Ctrl+C räumt auf und ruft «abbrechen», das den Prozess beenden muss (das Promise löst danach nicht mehr auf); das
 * Ende der Eingabe (EOF) löst mit leerem Wert auf.
 * @param {{ein: any, aus: {write: (t: string) => void}, frage: string, zwischenablageLesen?: () => string,
 *   zwischenablageLeeren?: () => void, abbrechen: () => void, vollstaendig?: (wert: string) => boolean,
 *   ruheMs?: number}} o
 * @returns {Promise<string>} rohe Eingabe; das Geheimnis wählt «geheimnisAuswaehlen»
 */
export function verdecktLesen(o) {
  const { ein, aus, frage, abbrechen } = o;
  const lesenAblage = o.zwischenablageLesen ?? (() => '');
  const leerenAblage = o.zwischenablageLeeren ?? (() => {});
  const vollstaendig = o.vollstaendig ?? (() => true);
  const ruheMs = o.ruheMs ?? RUHE_MS;
  return new Promise((aufloesen) => {
    aus.write(frage);
    let wert = '';
    let ruhe;
    let fertig = false;
    const freigeben = () => {
      clearTimeout(ruhe);
      ein.off('data', lesen);
      ein.off('data', verwerfen);
      ein.off('end', amEnde);
      ein.setRawMode(false);
      ein.pause();
      leerenAblage();
    };
    const abschliessen = (ergebnis) => {
      if (fertig) return;
      fertig = true;
      freigeben();
      aufloesen(ergebnis);
    };
    const verwerfen = (teil) => {
      if (teil !== undefined && String(teil).includes('\u0003')) {
        fertig = true;
        freigeben();
        aus.write('\nAbgebrochen.\n');
        abbrechen();
        return;
      }
      clearTimeout(ruhe);
      ruhe = setTimeout(() => abschliessen(wert), ruheMs);
    };
    const amEnde = () => abschliessen('');
    const lesen = (teil) => {
      let enterOhneWert = false;
      for (const z of String(teil)) {
        if (z === '\r' || z === '\n') {
          if (!vollstaendig(wert)) {
            enterOhneWert = true;
            continue;
          }
          ein.off('data', lesen);
          aus.write('\n');
          ein.on('data', verwerfen);
          verwerfen();
          return;
        }
        if (z === '\u0003') {
          fertig = true;
          freigeben();
          aus.write('\nAbgebrochen.\n');
          abbrechen();
          return;
        }
        if (z === '\u007f' || z === '\b') {
          if (wert) aus.write('\b \b');
          wert = wert.slice(0, -1);
        } else if (z === '\u0016') {
          if (wert) continue;
          const eingefuegt = lesenAblage();
          wert += eingefuegt;
          aus.write('*'.repeat(eingefuegt.length));
        } else if (z >= ' ') {
          wert += z;
          aus.write('*');
        }
      }
      if (enterOhneWert) aus.write(`\n${HINWEIS_UNGUELTIG}`);
    };
    ein.setRawMode(true);
    ein.resume();
    ein.setEncoding('utf8');
    ein.on('data', lesen);
    ein.once('end', amEnde);
  });
}
