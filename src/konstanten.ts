// Konstanten der App (docs/spec/04_architektur.md Abschnitt 2); Version und Commit setzt der Build ein.
export { BASIS_URL, SCOPE, START_URL } from './adressen.ts';

export const APP_VERSION: string = __APP_VERSION__;
export const APP_COMMIT: string = __APP_COMMIT__;
/** Bauzeit in ms */
export const APP_GEBAUT: number = __APP_GEBAUT__;
