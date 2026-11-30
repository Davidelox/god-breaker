// Idioma del juego: inglés (por defecto) o español.
// Los textos se escriben en inglés en el código y se traducen con t(): la clave es el propio texto
// inglés, con {0}, {1}… para los valores que cambian. Las traducciones están en data/es.js.
// El idioma se guarda en los ajustes (save.settings.lang); al cambiarlo se reinicia la escena.
import { ES, ES_PATTERNS, ES_GOD_OF } from './data/es.js';

export const LANGS = ['en', 'es'];
let lang = 'en';

export function setLang(l) {
  lang = LANGS.includes(l) ? l : 'en';
}

export const getLang = () => lang;

const fill = (s, args) => (args.length ? s.replace(/\{(\d)\}/g, (_, i) => String(args[i] ?? '')) : s);

/** Traduce un texto inglés al idioma actual (si no hay traducción, se queda en inglés). */
export function t(en, ...args) {
  if (lang !== 'es' || en == null) return fill(en ?? '', args);
  let out = ES[en];
  if (out == null) {
    // Textos con números que vienen de los datos (p. ej. títulos de misiones)
    for (const [re, rep] of ES_PATTERNS) {
      if (re.test(en)) {
        out = en.replace(re, rep);
        break;
      }
    }
  }
  // Press Start 2P cubre Latin-1 (Á É Í Ó Ú Ñ ¡ ¿ incluidos): las mayúsculas llevan su tilde
  return fill(out ?? en, args);
}

/** «Dios nórdico» / «Norse god»: el dios de una mitología (origin = id de origen). */
export function godOf(origin, pantheonName) {
  return lang === 'es' ? ES_GOD_OF[origin] ?? `Dios ${pantheonName}` : `${pantheonName} god`;
}

/**
 * Texto todo en mayúsculas sin tildes de vocal (Ñ, ¡ y ¿ se quedan): a 8 px la fuente pixel dibuja
 * É, Ó… casi como minúsculas («RéCORD», «COLECCIóN»). Los textos con minúsculas no se tocan.
 */
export function capsText(s) {
  if (typeof s !== 'string' || s !== s.toUpperCase()) return s;
  return s.replace(/[ÁÉÍÓÚÜ]/g, (c) => 'AEIOUU'['ÁÉÍÓÚÜ'.indexOf(c)]);
}

/** Idioma del dispositivo para una instalación nueva: español si el sistema está en español; si no, inglés. */
export function deviceLang(nav = globalThis.navigator) {
  return /^es([-_]|$)/i.test(nav?.language ?? '') ? 'es' : 'en';
}
