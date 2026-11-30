// Guardado automático de la partida en curso (aparte del guardado principal).
// Se guarda al empezar cada turno, con los orbes quietos: al volver se sigue desde ese turno.
// Se borra al perder o al empezar una partida nueva.
import { logError } from './errors.js';
import { COLS, GOD_W, GOD_H, MAX_AD_USES, DIFFICULTY_SWING } from '../config.js';
import { AD_MAX_SPELLS } from '../data/specials.js';

export const RUN_KEY = 'godbreaker.run';
export const RUN_VERSION = 1;

// Almacén de la partida: por defecto localStorage; en modo solo lectura (guardado de una versión
// más nueva) se cambia por uno en memoria para no escribir ni borrar la partida guardada.
let runStorage = null;
export const setRunStorage = (storage) => {
  runStorage = storage;
};
const store = () => runStorage ?? globalThis.localStorage;

const num = (n, def = 0) => (Number.isFinite(n) ? n : def);
const int = (n, def = 0) => Math.max(0, Math.floor(num(n, def)));

/** Factor de dificultad de la partida nueva: uniforme en [1 - SWING, 1 + SWING]. Con SWING 0 no gasta azar. */
export const rollDifficulty = (rnd = Math.random, swing = DIFFICULTY_SWING) => (swing > 0 ? 1 + swing * (2 * rnd() - 1) : 1);
/** Factor guardado: 1 si falta o no es un número; acotado al rango válido. */
export const sanitizeDifficulty = (n, swing = DIFFICULTY_SWING) => (Number.isFinite(n) ? Math.min(1 + swing, Math.max(1 - swing, n)) : 1);

/** Anuncios de la partida: max = MAX por anuncio ya usados, pending = hechizo pagado sin lanzar, cont = continuar ya usado. */
export const defaultAds = () => ({ max: 0, pending: null, cont: false });
export const sanitizeAds = (raw) => ({
  max: Math.min(MAX_AD_USES, int(raw?.max)),
  pending: AD_MAX_SPELLS.includes(raw?.pending) ? raw.pending : null,
  cont: raw?.cont === true
});

/**
 * Comprueba y corrige una partida guardada. Devuelve null si no vale (versión distinta,
 * formato roto o sin bloques válidos que colocar).
 * @param {object} raw
 * @param {(id:number)=>boolean} [validId] dice si existe una criatura con ese id
 */
export function sanitizeRun(raw, validId = () => true) {
  if (!raw || typeof raw !== 'object' || raw.v !== RUN_VERSION) return null;
  const turn = int(raw.turn);
  if (turn < 1) return null;
  const blocks = (Array.isArray(raw.blocks) ? raw.blocks : [])
    .filter((b) => b && Number.isInteger(b.col) && Number.isInteger(b.row) && num(b.hp) > 0)
    .filter((b) => b.id == null || validId(b.id))
    .map((b) => {
      const kind = ['plain', 'creature', 'boss'].includes(b.kind) ? b.kind : 'plain';
      // Los dioses ocupan GOD_W x GOD_H (las partidas de antes los guardaban de 2x2)
      const boss = kind === 'boss';
      return {
        col: boss ? Math.min(b.col, COLS - GOD_W) : b.col,
        row: b.row,
        w: boss ? GOD_W : 1,
        h: boss ? GOD_H : 1,
        kind,
        id: b.id ?? null,
        hp: num(b.hp),
        maxHp: Math.max(num(b.hp), num(b.maxHp, b.hp)),
        shiny: b.shiny === true
      };
    })
    .filter((b) => b.kind === 'plain' || b.id != null);
  const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);
  return {
    v: RUN_VERSION,
    turn,
    score: int(raw.score),
    ballCount: Math.max(1, int(raw.ballCount, 1)),
    pickupCooldown: int(raw.pickupCooldown),
    legendBag: (Array.isArray(raw.legendBag) ? raw.legendBag : []).filter((id) => validId(id)),
    energy: int(raw.energy),
    powers: strings(raw.powers).slice(0, 2),
    balls: { super: int(raw.balls?.super), ultra: int(raw.balls?.ultra) },
    selectedBall: ['normal', 'super', 'ultra'].includes(raw.selectedBall) ? raw.selectedBall : 'normal',
    shinyMeter: int(raw.shinyMeter),
    shinyBoostTurns: int(raw.shinyBoostTurns),
    bossPending: raw.bossPending === true,
    extraLife: raw.extraLife === true,
    ads: sanitizeAds(raw.ads),
    diff: sanitizeDifficulty(raw.diff),
    defeated: raw.defeated === true, // derrota ya ocurrida (oferta de continuar pendiente): al volver no se repite el turno
    launchX: num(raw.launchX, null),
    weather: int(raw.weather),
    // Tema del tablero (origen mitológico); las partidas de antes usaban greek / egypt / norse
    stage: { greek: 'griega', egypt: 'egipcia', norse: 'nordica' }[raw.stage] ?? (typeof raw.stage === 'string' ? raw.stage : 'griega'),
    runStats: {
      ...Object.fromEntries(['blocks', 'beasts', 'gods', 'spells', 'adSpells', 'bestShot', 'clears'].map((k) => [k, int(raw.runStats?.[k])])),
      combos: strings(raw.runStats?.combos)
    },
    runCaptures: (Array.isArray(raw.runCaptures) ? raw.runCaptures : [])
      .filter((c) => c && validId(c.id))
      .map((c) => ({ id: c.id, shiny: c.shiny === true })),
    blocks,
    pickups: (Array.isArray(raw.pickups) ? raw.pickups : [])
      .filter((p) => p && Number.isInteger(p.col) && Number.isInteger(p.row))
      .map((p) => ({ col: p.col, row: p.row }))
  };
}

export function loadRun(storage = store(), validId) {
  try {
    const text = storage?.getItem(RUN_KEY);
    if (!text) return null;
    const run = sanitizeRun(JSON.parse(text), validId);
    if (!run) storage.removeItem(RUN_KEY);
    return run;
  } catch (err) {
    logError('run-load', err);
    try {
      storage?.removeItem(RUN_KEY);
    } catch {
      /* ignorado */
    }
    return null;
  }
}

export function saveRun(run, storage = store()) {
  try {
    storage?.setItem(RUN_KEY, JSON.stringify({ ...run, v: RUN_VERSION }));
    return true;
  } catch (err) {
    logError('run-save', err);
    return false;
  }
}

export function clearRun(storage = store()) {
  try {
    storage?.removeItem(RUN_KEY);
  } catch {
    /* ignorado */
  }
}

/** ¿Hay una partida guardada a medias? (mientras la haya, las misiones de orígenes esperan) */
export const hasRun = (storage = store()) => loadRun(storage) !== null;

/**
 * Pone al día la foto del turno tras resolver un bloque con captura (salga bien o no): el bloque
 * ya no vuelve a salir al continuar y la captura no se repite. Sin foto (derrota) no hace nada.
 * `points` son los puntos que la captura dio ya en la partida: se suman a la foto una sola vez.
 */
export function settleTurnSnap(snap, blk, capture, storage = store(), points = 0) {
  if (!snap) return false;
  const i = snap.blocks.findIndex((b) => b.col === blk.col && b.row === blk.row && b.kind === blk.kind && b.id === (blk.creature?.id ?? null));
  if (i >= 0) snap.blocks.splice(i, 1);
  if (capture) snap.runCaptures.push(capture);
  if (points > 0) snap.score += points; // los puntos de la captura (la foto guarda el score del inicio del turno)
  return saveRun(snap, storage);
}

/** Foto de la partida tras ganar la tirada de continuar: sin los bloques de las 3 filas de abajo (y la de la derrota) ni `defeated`. */
export const reviveRun = (snap, rows) => {
  const { defeated, ...rest } = snap;
  return { ...rest, blocks: snap.blocks.filter((b) => b.row + b.h - 1 < rows - 4) };
};
