// Ataque vertical en las paredes: un orbe que tras golpear la esquina de un bloque sale casi vertical
// (marca `cornerVertical`) y sigue casi vertical hasta una pared lateral, con probabilidad
// WALL_VERTICAL_CHANCE pasa a vertical recta. El Ataque vertical llega después: cuando ese orbe ha
// rebotado 4 o 5 veces en vertical (en vez de las 6 normales).
import { WALL_VERTICAL_MIN, WALL_VERTICAL_CHANCE, BALL_SPEED } from '../config.js';

/** ¿La trayectoria es al menos WALL_VERTICAL_MIN (95 %) vertical? */
export function isNearVertical(vx, vy) {
  const len = Math.hypot(vx, vy);
  return len > 0 && Math.abs(vy) / len >= WALL_VERTICAL_MIN;
}

/**
 * Devuelve { vx, vy } nuevos si el orbe queda en vertical recta, o null si rebota con normalidad.
 * Solo actúa con la marca `cornerVertical` puesta y la trayectoria aún casi vertical. `rnd` en [0,1).
 */
export function wallVerticalLock(vx, vy, marked, rnd = Math.random(), chance = WALL_VERTICAL_CHANCE) {
  if (!marked || !isNearVertical(vx, vy)) return null;
  if (rnd >= chance) return null;
  return { vx: 0, vy: (vy < 0 ? -1 : 1) * BALL_SPEED };
}

/** Rebotes verticales que necesita un orbe que pasa a vertical por la pared: 4 o 5 (50/50). `rnd` en [0,1). */
export function wallVerticalAttackAt(rnd = Math.random()) {
  return rnd < 0.5 ? 4 : 5;
}

/** ¿Toca el Ataque vertical? `attackAt` es el umbral propio del orbe (null/undefined: el `normal`). */
export function verticalAttackDue(bounces, attackAt, normal) {
  return bounces >= (attackAt ?? normal);
}
